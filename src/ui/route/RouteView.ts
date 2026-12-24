import type { MissionStatus } from '../../data/missions';
import type { Chapter } from '../../engine/LevelPack';
import { fitCanvas, seededRandom, uiScale, withAlpha } from '../canvas';
import { box, textElement } from '../controls';
import { icon } from '../icons';
import { MapPainter } from '../map/MapPainter';
import { strings } from '../strings';
import { NODE_RADIUS, pointOn, routeLayout, type RouteLayout, type Segment } from './routeLayout';

/**
 * Popis misija kao Rovkova ruta po Marsu. Tlo, ruta i Rovko crtaju se na Canvasu, a misije su
 * pravi HTML gumbi iznad njega, pa rade i tipkovnica i čitač ekrana.
 */
export class RouteView {
  readonly element = document.createElement('div');
  private readonly canvas = document.createElement('canvas');
  private readonly context = this.canvas.getContext('2d')!;
  private readonly painter = new MapPainter(this.context);
  private readonly signs: HTMLElement[];
  private nodes: HTMLButtonElement[] = [];
  private missions: MissionStatus[] = [];
  private current: MissionStatus | undefined;
  private readonly onTap: (mission: MissionStatus) => void;

  constructor(chapters: readonly Chapter[], onTap: (mission: MissionStatus) => void) {
    this.onTap = onTap;
    this.element.className = 'route';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.signs = chapters.map((chapter, i) =>
      box('sign',
        textElement('span', 'sign-number', String(i + 1)),
        box('sign-text',
          textElement('h2', '', chapter.title),
          textElement('p', '', chapter.concept))));
  }

  setData(missions: MissionStatus[], current: MissionStatus | undefined): void {
    this.missions = missions;
    this.current = current;
    this.nodes = missions.map((mission) => this.createNode(mission));
    // Redoslijed u dokumentu: ploča poglavlja pa njegove misije, da se tako i čitaju.
    const ordered = this.signs.flatMap((sign, chapter) => [
      sign, ...this.nodes.filter((_, i) => missions[i].level.chapter === chapter),
    ]);
    this.element.replaceChildren(this.canvas, ...ordered);
    this.layout();
  }

  private createNode(mission: MissionStatus): HTMLButtonElement {
    const { level, stars, unlocked } = mission;
    const button = textElement('button', 'node');
    button.type = 'button';
    button.title = level.title;
    let state = '';
    if (!unlocked) {
      button.classList.add('locked');
      // Nije disabled jer dodir objašnjava što treba riješiti prije nje.
      button.setAttribute('aria-disabled', 'true');
      button.append(icon('lock'));
      state = strings.missionLocked;
    } else {
      button.append(String(level.id));
    }
    if (stars > 0) {
      button.classList.add('solved');
      state = strings.missionStars(stars);
      const row = box('node-stars', icon('star'), icon('star'), icon('star'));
      [...row.children].forEach((star, i) => star.classList.toggle('earned', i < stars));
      button.append(row);
    }
    button.classList.toggle('current', mission === this.current);
    button.ariaLabel = [strings.missionNumber(level.id), level.title, state].filter(Boolean).join(', ');
    button.addEventListener('click', () => this.onTap(mission));
    return button;
  }

  /** Raspoređuje misije i crta rutu. Poziva se i kad se promijeni veličina prozora. */
  layout(): void {
    // Raspored se računa u običnoj veličini, a rem ga poveća na velikim ekranima.
    const scale = uiScale();
    const width = this.element.clientWidth / scale;
    const available = (this.element.parentElement?.clientHeight ?? 0) / scale;
    if (width === 0) return;
    const layout = routeLayout(this.missions.map((m) => m.level.chapter), width, available);

    this.element.style.height = rem(layout.height);
    this.signs.forEach((sign, i) => {
      const { x, y, width: w, height: h } = layout.signs[i];
      sign.style.cssText = `left:${rem(x)};top:${rem(y)};width:${rem(w)};height:${rem(h)}`;
    });
    this.nodes.forEach((node, i) => {
      const { x, y } = layout.nodes[i];
      node.style.cssText = `left:${rem(x - NODE_RADIUS)};top:${rem(y - NODE_RADIUS)}`;
    });
    this.draw(width, layout);
  }

  scrollToCurrent(): void {
    const { current } = this;
    if (current) this.nodes[this.missions.indexOf(current)].scrollIntoView({ block: 'center' });
  }

  // ------------------------------------------------------------ crtanje

  private draw(width: number, layout: RouteLayout): void {
    const { context: c, painter } = this;
    // Ruta je na mobitelu vrlo visoka, pa je oštrina ograničena da slika ne zauzme previše memorije.
    fitCanvas(c, width, layout.height, Math.min(devicePixelRatio, 2) * uiScale());
    c.fillStyle = painter.colors.ground;
    c.fillRect(0, 0, width, layout.height);
    this.drawDecor(width, layout);
    layout.segments.forEach((segment, i) => this.drawSegment(segment, this.missions[i + 1].unlocked));
    if (this.current) {
      const { x, y } = layout.roverAt(this.missions.indexOf(this.current));
      painter.rover(x, y, 46, 0);
    }
  }

  /** Riješeni dio rute ima tragove kotača, a ostatak je isprekidana planirana linija. */
  private drawSegment([a, b, c, d]: Segment, driven: boolean): void {
    const { context, painter } = this;
    const stroke = (color: string, width: number, dash: number[], cap: CanvasLineCap) => {
      context.strokeStyle = color;
      context.lineWidth = width;
      context.setLineDash(dash);
      context.lineCap = cap;
      context.stroke();
    };
    context.beginPath();
    context.moveTo(a.x, a.y);
    context.bezierCurveTo(b.x, b.y, c.x, c.y, d.x, d.y);
    const { groundAlt, groundDark } = painter.colors;
    if (driven) {
      stroke(groundAlt, 30, [], 'round');
      stroke(withAlpha(groundDark, 150), 22, [5, 5], 'butt');
      stroke(groundAlt, 9, [], 'butt'); // razmak između lijevog i desnog traga
    } else {
      stroke(withAlpha(groundDark, 140), 4, [2, 10], 'round');
    }
    context.setLineDash([]);
  }

  /** Stijene, krateri i kamenčići na mjestima gdje nema rute ni ploča. */
  private drawDecor(width: number, layout: RouteLayout): void {
    const { painter } = this;
    const random = seededRandom(42);
    const route = layout.segments.flatMap((s) => [0, 0.25, 0.5, 0.75, 1].map((t) => pointOn(s, t)));
    if (this.current) route.push(layout.roverAt(this.missions.indexOf(this.current)));
    const step = 72;
    let seed = 0;
    for (let top = 0; top < layout.height; top += step) {
      for (let left = 0; left < width; left += step) {
        const x = left + random() * step;
        const y = top + random() * step;
        const size = 24 + 18 * random();
        const kind = random();
        seed++;
        const free = route.every((p) => Math.hypot(p.x - x, p.y - y) > 62 + size / 2)
          && layout.signs.every((s) =>
            x < s.x - size || x > s.x + s.width + size || y < s.y - size || y > s.y + s.height + size);
        if (!free) continue;
        if (kind < 0.22) painter.rock(x, y, size, seed);
        else if (kind < 0.32) painter.crater(x, y, size);
        else painter.pebbles(x - size, y - size, size * 2, seed);
      }
    }
  }
}

function rem(pixels: number): string {
  return `${pixels / 10}rem`;
}
