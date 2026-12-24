import type { ActionType } from '../../engine/BlockType';
import { degrees } from '../../engine/Dir';
import { type Level, TILE } from '../../engine/Level';
import type { Outcome } from '../../engine/Outcome';
import type { World } from '../../engine/World';
import { fitCanvas } from '../canvas';
import { animate, reducedMotion } from '../motion';
import { MAP_FONT, MapPainter } from './MapPainter';

/** Razmak između polja i ruba karte. */
const PADDING = 8;

interface Track {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Sve što se na karti mijenja dok se program izvodi. */
interface Scene {
  x: number;
  y: number;
  angle: number;
  scale: number;
  alpha: number;
  crystals: boolean[][];
  remaining: number;
  /** Kristal koji se upravo uzima. */
  pick: { x: number; y: number; scale: number; alpha: number } | null;
  tracks: Track[];
  /** Trag koji nastaje dok Rovko vozi. */
  liveTrack: Track | null;
  flash: { x: number; y: number; alpha: number } | null;
  /** Vodoravni pomak cijele karte pri sudaru, u pikselima. */
  shake: number;
  basePulse: number;
}

/** Opis animacije: što nacrtati za t od 0 do 1 i koliko je puta dulja od običnog koraka. */
interface Animation {
  frame: (t: number) => void;
  length: number;
}

/**
 * Karta misije s animiranim Rovkom.
 * Nepomični dio (tlo, stijene, krateri, oznake) crta se jednom na zasebno platno,
 * a u svakom kadru se crtaju samo tragovi, kristali, baza i Rovko.
 */
export class MapView {
  readonly element = document.createElement('div');
  private readonly canvas = document.createElement('canvas');
  private readonly context = this.canvas.getContext('2d')!;
  private readonly painter = new MapPainter(this.context);
  private readonly terrain = document.createElement('canvas');
  private readonly terrainContext = this.terrain.getContext('2d')!;
  /** Tlo s tragovima završenih vožnji, da se ne crtaju iznova u svakom kadru. */
  private readonly ground = document.createElement('canvas');
  private readonly groundContext = this.ground.getContext('2d')!;
  private readonly groundPainter = new MapPainter(this.groundContext);

  private level: Level;
  private scene: Scene;
  private width = 0;
  private height = 0;
  private cell = 0;
  /** Gornji lijevi kut polja (0, 0). */
  private left = 0;
  private top = 0;

  private stopStep = () => {};
  private stopCelebration = () => {};

  constructor(world: World) {
    this.element.className = 'map';
    this.canvas.setAttribute('role', 'img');
    this.element.append(this.canvas);
    this.level = world.level;
    this.canvas.setAttribute('aria-label', this.level.title);
    this.element.style.setProperty('--aspect', `${this.level.width} / ${this.level.height}`);
    this.scene = startScene(world);

    new ResizeObserver(() => this.resize()).observe(this.element);
    // Broj u bazi se crta ponovno kad se font učita.
    const redraw = () => this.draw();
    document.fonts.load(`800 20px ${MAP_FONT}`).then(redraw, redraw);
  }

  /** Vraća kartu u početno stanje svijeta iste misije. Tlo ostaje jer je njegovo crtanje sporo. */
  reset(world: World): void {
    this.cancel();
    this.scene = startScene(world);
    this.buildGround();
    this.draw();
  }

  /** Prekida animaciju. Funkcija done prekinutog koraka neće biti pozvana. */
  cancel(): void {
    this.stopStep();
    this.stopCelebration();
  }

  /** Animira jednu akciju koju je svijet već izvršio i na kraju poziva done(). */
  play(action: ActionType, outcome: Outcome, world: World, duration: number, done: () => void): void {
    this.cancel();
    const { frame, length } = this.animationFor(action, outcome, world);

    if (reducedMotion()) {
      frame(1);
      this.settle(action, outcome, world);
      const timer = setTimeout(done, duration);
      this.stopStep = () => clearTimeout(timer);
      return;
    }

    this.stopStep = animate(
      duration * length,
      (t) => {
        frame(t);
        this.draw();
      },
      () => {
        this.settle(action, outcome, world);
        done();
      },
    );
  }

  // ------------------------------------------------------------ mjere

  private resize(): void {
    this.width = this.element.clientWidth;
    this.height = this.element.clientHeight;
    this.buildTerrain();
    this.buildGround();
    this.draw();
  }

  private centerX(x: number): number {
    return this.left + (x + 0.5) * this.cell;
  }

  private centerY(y: number): number {
    return this.top + (y + 0.5) * this.cell;
  }

  // ------------------------------------------------------------ crtanje

  private buildTerrain(): void {
    if (this.width === 0 || this.height === 0) return;
    const { level, width, height } = this;
    this.cell = Math.min(
      (width - 2 * PADDING) / level.width,
      (height - 2 * PADDING) / level.height,
    );
    this.left = (width - this.cell * level.width) / 2;
    this.top = (height - this.cell * level.height) / 2;

    fitCanvas(this.context, width, height);
    fitCanvas(this.terrainContext, width, height);
    fitCanvas(this.groundContext, width, height);
    const c = this.terrainContext;
    const painter = new MapPainter(c);
    const { cell, left, top } = this;

    c.fillStyle = painter.colors.groundOut;
    c.fillRect(0, 0, width, height);

    // Tlo se nastavlja i izvan polja, sve do ruba platna.
    const extraX = Math.ceil(left / cell);
    const extraY = Math.ceil(top / cell);
    for (let y = -extraY; y < level.height + extraY; y++) {
      for (let x = -extraX; x < level.width + extraX; x++) {
        if (level.inside(x, y)) {
          c.fillStyle = (x + y) % 2 === 0 ? painter.colors.ground : painter.colors.groundAlt;
          c.fillRect(left + x * cell, top + y * cell, cell, cell);
        }
        painter.pebbles(left + x * cell, top + y * cell, cell, level.id * 1000 + y * 37 + x);
      }
    }

    const right = left + level.width * cell;
    const bottom = top + level.height * cell;
    for (let x = 0; x <= level.width; x++) painter.gridLine(left + x * cell, top, left + x * cell, bottom);
    for (let y = 0; y <= level.height; y++) painter.gridLine(left, top + y * cell, right, top + y * cell);

    for (let y = 0; y < level.height; y++) {
      for (let x = 0; x < level.width; x++) {
        const cx = this.centerX(x);
        const cy = this.centerY(y);
        switch (level.tile(x, y)) {
          case TILE.ROCK: painter.rock(cx, cy, cell, level.id * 100 + y * 17 + x); break;
          case TILE.CRATER: painter.crater(cx, cy, cell); break;
          case TILE.MARK: painter.mark(cx, cy, cell); break;
        }
      }
    }
  }

  private buildGround(): void {
    if (this.cell === 0) return;
    this.groundContext.drawImage(this.terrain, 0, 0, this.width, this.height);
    for (const track of this.scene.tracks) this.drawTrack(this.groundPainter, track);
  }

  private drawTrack(painter: MapPainter, { x1, y1, x2, y2 }: Track): void {
    painter.tracks(this.centerX(x1), this.centerY(y1), this.centerX(x2), this.centerY(y2), this.cell);
  }

  private draw(): void {
    if (this.cell === 0) return;
    const { scene, painter, cell } = this;
    this.canvas.style.transform = scene.shake === 0 ? '' : `translateX(${scene.shake}px)`;
    this.context.drawImage(this.ground, 0, 0, this.width, this.height);
    if (scene.liveTrack) this.drawTrack(painter, scene.liveTrack);

    const { baseX, baseY } = this.level;
    painter.base(this.centerX(baseX), this.centerY(baseY), cell, scene.remaining, scene.basePulse);

    scene.crystals.forEach((row, y) =>
      row.forEach((present, x) => {
        if (!present) return;
        const { pick } = scene;
        if (pick && pick.x === x && pick.y === y) {
          const lift = (1 - pick.alpha / 255) * cell * 0.35;
          painter.crystal(this.centerX(x), this.centerY(y) - lift, cell, pick.scale, pick.alpha);
        } else {
          painter.crystal(this.centerX(x), this.centerY(y), cell);
        }
      }),
    );

    if (scene.flash) {
      const { x, y, alpha } = scene.flash;
      painter.flash(this.left + x * cell, this.top + y * cell, cell, alpha);
    }

    painter.rover(
      this.centerX(scene.x), this.centerY(scene.y), cell * 0.92,
      scene.angle, scene.scale, scene.alpha,
    );
  }

  // ------------------------------------------------------------ animacije

  private animationFor(action: ActionType, outcome: Outcome, world: World): Animation {
    if (outcome === 'BATTERY') return this.batteryAnimation();
    switch (action) {
      case 'FORWARD':
        if (outcome === 'CRASH_ROCK' || outcome === 'CRASH_EDGE') return this.crashAnimation(world);
        if (outcome === 'FELL') return this.fallAnimation(world);
        return this.driveAnimation(world);
      case 'LEFT': return this.turnAnimation(-90);
      case 'RIGHT': return this.turnAnimation(90);
      case 'PICK': return outcome === 'NO_SAMPLE' ? this.noSampleAnimation() : this.pickAnimation();
    }
  }

  private batteryAnimation(): Animation {
    const { scene } = this;
    return { length: 1, frame: (t) => { scene.alpha = 255 - 140 * t; } };
  }

  private driveAnimation(world: World): Animation {
    const { scene } = this;
    const { x, y } = scene;
    const track: Track = { x1: x, y1: y, x2: x, y2: y };
    scene.liveTrack = track;
    return {
      length: 1,
      frame: (t) => {
        scene.x = track.x2 = mix(x, world.x, ease(t));
        scene.y = track.y2 = mix(y, world.y, ease(t));
      },
    };
  }

  /** Rovko se zaleti prema prepreci, odbije se, a karta se zatrese. */
  private crashAnimation(world: World): Animation {
    const { scene } = this;
    const { x, y } = scene;
    return {
      length: 1.5,
      frame: (t) => {
        const bump = t < 0.35 ? t / 0.35 : Math.max(0, 1 - (t - 0.35) / 0.4);
        scene.x = mix(x, world.hitX, 0.3 * bump);
        scene.y = mix(y, world.hitY, 0.3 * bump);
        if (t <= 0.3) return;
        const k = (t - 0.3) / 0.7;
        scene.shake = Math.sin(k * Math.PI * 7) * (1 - k) * 6;
        if (this.level.inside(world.hitX, world.hitY)) {
          scene.flash = { x: world.hitX, y: world.hitY, alpha: 170 * (1 - k) };
        }
      },
    };
  }

  /** Rovko doveze do kratera, a zatim se u njemu smanji i nestane. */
  private fallAnimation(world: World): Animation {
    const { scene } = this;
    const { angle } = scene;
    const drive = this.driveAnimation(world);
    return {
      length: 2,
      frame: (t) => {
        drive.frame(Math.min(1, t / 0.45));
        if (t <= 0.45) return;
        const k = (t - 0.45) / 0.55;
        scene.scale = 1 - 0.75 * k;
        scene.alpha = 255 * (1 - k);
        scene.angle = angle + 220 * k;
      },
    };
  }

  private turnAnimation(by: number): Animation {
    const { scene } = this;
    const { angle } = scene;
    return { length: 1, frame: (t) => { scene.angle = angle + by * ease(t); } };
  }

  /** Kristal se poveća, a zatim se diže i nestaje. */
  private pickAnimation(): Animation {
    const { scene } = this;
    const pick = { x: scene.x, y: scene.y, scale: 1, alpha: 255 };
    scene.pick = pick;
    return {
      length: 1,
      frame: (t) => {
        const k = Math.max(0, (t - 0.3) / 0.7);
        pick.scale = t < 0.3 ? 1 + 0.35 * (t / 0.3) : 1.35 - 1.15 * k;
        pick.alpha = 255 * (1 - k);
      },
    };
  }

  /** Rovko „odmahne glavom” jer na polju nema kristala. */
  private noSampleAnimation(): Animation {
    const { scene } = this;
    const { x, y, angle } = scene;
    return {
      length: 1.3,
      frame: (t) => {
        scene.angle = angle + Math.sin(t * Math.PI * 4) * 12 * (1 - t);
        scene.flash = { x, y, alpha: 150 * Math.sin(t * Math.PI) };
      },
    };
  }

  /** Nakon animacije slika se izjednači sa stanjem svijeta. */
  private settle(action: ActionType, outcome: Outcome, world: World): void {
    const { scene } = this;
    scene.x = world.x;
    scene.y = world.y;
    if (scene.liveTrack) {
      scene.tracks.push(scene.liveTrack);
      this.drawTrack(this.groundPainter, scene.liveTrack);
    }
    scene.liveTrack = null;
    if (action === 'PICK') scene.crystals[world.y][world.x] = world.hasSample(world.x, world.y);
    scene.pick = null;
    scene.remaining = world.samplesLeft;
    scene.shake = 0;
    scene.flash = null;
    this.draw();
    if (outcome === 'WIN' && !reducedMotion()) this.celebrate();
  }

  /** Baza zasvijetli valovima, a Rovko poskoči. */
  private celebrate(): void {
    const { scene } = this;
    this.stopCelebration = animate(
      1800,
      (t) => {
        const wave = 3 * (1 - (1 - t) ** 1.2);
        scene.basePulse = wave % 1;
        scene.scale = 1 + (wave < 0.5 ? 0.18 * Math.sin((wave / 0.5) * Math.PI) : 0);
        this.draw();
      },
      () => {},
    );
  }
}

function startScene(world: World): Scene {
  const { level } = world;
  return {
    x: world.x,
    y: world.y,
    angle: degrees(world.dir),
    scale: 1,
    alpha: 255,
    crystals: Array.from({ length: level.height }, (_, y) =>
      Array.from({ length: level.width }, (_, x) => world.hasSample(x, y)),
    ),
    remaining: world.samplesLeft,
    pick: null,
    tracks: [],
    liveTrack: null,
    flash: null,
    shake: 0,
    basePulse: 0,
  };
}

/** Vrijednost između a i b: za t = 0 je a, za t = 1 je b. */
function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Lagano ubrzava na početku i usporava na kraju. */
function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}
