import { cssColor, fitCanvas, seededRandom, withAlpha } from './canvas';
import { animate, reducedMotion } from './motion';

interface Dust {
  x: number;
  y: number;
  radius: number;
  /** Od 1 (tek nastala) do 0 (nestala). */
  life: number;
}

const DRIVE_MS = 2100;

/**
 * Naslovna ilustracija: plavi sumrak na Marsu (na Marsu je zalazak sunca stvarno plav),
 * dva mala mjeseca i Rovko koji se doveze slijeva i stane.
 */
export class TitleScene {
  readonly element = document.createElement('canvas');
  private readonly c = this.element.getContext('2d')!;
  private readonly colors = {
    dusk: cssColor('dusk'),
    glow: cssColor('dusk-glow'),
    bone: cssColor('bone'),
    ink: cssColor('ink'),
    sun: cssColor('sun'),
    panel: cssColor('panel-blue'),
    panelLine: cssColor('panel-line'),
    wheel: cssColor('wheel'),
    hills: cssColor('hills-night'),
    ground: cssColor('ground-night'),
  };

  private width = 0;
  private height = 0;
  private groundY = 0;
  /** Duljina Rovka. Sve njegove mjere su relativne prema njoj. */
  private size = 0;
  /** Koliki je dio puta Rovko prošao, od 0 do 1. */
  private progress = 0;
  private wheelAngle = 0;
  private dust: Dust[] = [];
  private stopDrive = () => {};
  private readonly observer = new ResizeObserver(() => this.resize());

  constructor() {
    this.element.className = 'title-scene';
    this.element.setAttribute('aria-hidden', 'true');
    this.observer.observe(this.element);
    if (reducedMotion()) this.progress = 1;
    else this.drive();
  }

  destroy(): void {
    this.stopDrive();
    this.observer.disconnect();
  }

  private resize(): void {
    this.width = this.element.clientWidth;
    this.height = this.element.clientHeight;
    this.groundY = this.height * 0.8;
    this.size = Math.min(this.width * 0.46, Math.max(210, this.height * 0.34));
    fitCanvas(this.c, this.width, this.height);
    this.draw();
  }

  private get roverX(): number {
    return -this.size + (this.width * 0.68 + this.size) * this.progress;
  }

  private drive(): void {
    let last = 0;
    this.stopDrive = animate(
      DRIVE_MS,
      (t) => {
        const before = this.roverX;
        this.progress = 1 - (1 - t) ** 3.2; // brzo krene, lagano stane
        const moved = this.roverX - before;
        if (this.size > 0) this.wheelAngle += moved / (this.size * 0.1);
        this.moveDust(((t - last) * DRIVE_MS) / 1000, moved);
        last = t;
        this.draw();
      },
      () => {
        this.dust = [];
        this.draw();
      },
    );
  }

  private moveDust(seconds: number, moved: number): void {
    const { size } = this;
    for (const d of this.dust) {
      d.life -= seconds * 1.4;
      d.x -= seconds * size * 0.15;
      d.y -= seconds * size * 0.08;
      d.radius += seconds * size * 0.08;
    }
    this.dust = this.dust.filter((d) => d.life > 0);
    if (moved > 0.5 && this.dust.length < 18) {
      this.dust.push({
        x: this.roverX - size * (0.4 + Math.random() * 0.1),
        y: this.groundY - size * 0.03,
        radius: size * 0.03,
        life: 1,
      });
    }
  }

  // ------------------------------------------------------------ krajolik

  private draw(): void {
    const { c, width: w, height: h, colors, groundY } = this;
    if (w === 0) return;
    c.fillStyle = colors.dusk;
    c.fillRect(0, 0, w, h);
    const sunX = w * 0.8;
    const sunY = h * 0.6;
    const glow = c.createRadialGradient(sunX, sunY, 0, sunX, sunY, w * 0.75);
    glow.addColorStop(0, withAlpha(colors.glow, 150));
    glow.addColorStop(0.45, withAlpha(colors.glow, 40));
    glow.addColorStop(1, withAlpha(colors.glow, 0));
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h);

    const random = seededRandom(5);
    for (let i = 0; i < 46; i++) {
      const x = random() * w;
      const y = random() * h * 0.55;
      const a = random();
      this.circle(x, y, 0.6 + 1.1 * a, withAlpha(colors.bone, 60 + 150 * a));
    }
    // Fobos i Dejmos
    this.oval(w * 0.16, h * 0.14, w * 0.16 + 11, h * 0.14 + 8, '#C9B8A8');
    this.circle(w * 0.58, h * 0.09, 3, '#B8A898');
    // sunce na obzoru
    this.circle(sunX, sunY, 9, '#EAF3FA');

    c.beginPath();
    c.moveTo(0, h * 0.7);
    c.bezierCurveTo(w * 0.18, h * 0.64, w * 0.3, h * 0.69, w * 0.48, h * 0.665);
    c.bezierCurveTo(w * 0.66, h * 0.64, w * 0.8, h * 0.6, w, h * 0.66);
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.fillStyle = colors.hills;
    c.fill();

    c.beginPath();
    c.moveTo(0, groundY + h * 0.01);
    c.bezierCurveTo(w * 0.3, groundY - h * 0.012, w * 0.7, groundY + h * 0.006, w, groundY - h * 0.004);
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.fillStyle = colors.ground;
    c.fill();

    // tragovi kotača iza Rovka
    const dash = this.size * 0.04;
    c.fillStyle = withAlpha('#6B4130', 150);
    for (let x = this.roverX - this.size * 0.36 - dash * 2; x > -dash; x -= dash * 2) {
      c.fillRect(x - dash, groundY + this.size * 0.005, dash, this.size * 0.017);
    }
    for (const d of this.dust) this.circle(d.x, d.y, d.radius, withAlpha('#C79A7E', 110 * d.life));
    this.drawRover(this.roverX, groundY, this.size);
  }

  // ------------------------------------------------------------ Rovko sa strane

  private drawRover(x: number, ground: number, L: number): void {
    const { colors } = this;
    const wheelRadius = L * 0.1;
    const wheelY = ground - wheelRadius;
    const bottom = wheelY - L * 0.17;
    const top = wheelY - L * 0.37;
    const line = L * 0.025;

    this.oval(x - L * 0.5, ground - L * 0.02, x + L * 0.48, ground + L * 0.03, withAlpha('#000000', 55));
    // ovjes
    this.line(x - L * 0.36, wheelY, x - L * 0.18, bottom + L * 0.02, colors.ink, line * 1.2);
    this.line(x - L * 0.18, bottom + L * 0.02, x, wheelY, colors.ink, line * 1.2);
    this.line(x - L * 0.05, bottom + L * 0.01, x + L * 0.36, wheelY, colors.ink, line * 1.2);
    // antena
    this.line(x - L * 0.3, top, x - L * 0.3, top - L * 0.14, colors.ink, line * 1.2);
    this.circle(x - L * 0.3, top - L * 0.16, L * 0.03, colors.bone, line * 0.8);
    // stup kamere
    this.line(x + L * 0.22, top, x + L * 0.22, top - L * 0.26, colors.ink, line * 1.3);
    // tijelo
    this.roundRect(x - L * 0.4, top, x + L * 0.34, bottom, L * 0.04, colors.bone, line);
    this.roundRect(x - L * 0.37, bottom - L * 0.06, x + L * 0.31, bottom - L * 0.03, L * 0.015, '#D6CDC2');
    // solarna ploča
    this.roundRect(
      x - L * 0.47, top - L * 0.045, x + L * 0.3, top + L * 0.005, L * 0.012, colors.panel, line * 0.8,
    );
    for (let i = 1; i < 5; i++) {
      const lx = x - L * 0.47 + i * L * 0.154;
      this.line(lx, top - L * 0.04, lx, top, colors.panelLine, line * 0.4);
    }
    // glava s kamerom
    this.roundRect(x + L * 0.11, top - L * 0.38, x + L * 0.37, top - L * 0.25, L * 0.04, colors.ink);
    this.circle(x + L * 0.315, top - L * 0.315, L * 0.035, colors.sun);
    this.circle(x + L * 0.325, top - L * 0.325, L * 0.011, '#FFF3C8');
    // kotači
    for (const i of [-1, 0, 1]) this.drawWheel(x + i * L * 0.36, wheelY, wheelRadius, line);
  }

  private drawWheel(cx: number, cy: number, radius: number, line: number): void {
    const { colors } = this;
    this.circle(cx, cy, radius, colors.wheel);
    this.circle(cx, cy, radius * 0.38, colors.bone);
    for (let k = 0; k < 3; k++) {
      const a = this.wheelAngle + (k * Math.PI * 2) / 3;
      const r = radius * 0.82;
      this.line(cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r, colors.bone, line * 0.7);
    }
    this.circle(cx, cy, radius * 0.14, colors.ink);
  }

  // ------------------------------------------------------------ osnovni oblici

  /** Ispunjava oblik, a ako je zadana debljina, dodaje i tamni obrub. */
  private paint(fill: string, outline: number): void {
    this.c.fillStyle = fill;
    this.c.fill();
    if (outline === 0) return;
    this.c.strokeStyle = this.colors.ink;
    this.c.lineWidth = outline;
    this.c.stroke();
  }

  private circle(cx: number, cy: number, radius: number, fill: string, outline = 0): void {
    this.c.beginPath();
    this.c.arc(cx, cy, radius, 0, Math.PI * 2);
    this.paint(fill, outline);
  }

  private oval(left: number, top: number, right: number, bottom: number, fill: string): void {
    this.c.beginPath();
    this.c.ellipse(
      (left + right) / 2, (top + bottom) / 2, (right - left) / 2, (bottom - top) / 2,
      0, 0, Math.PI * 2,
    );
    this.paint(fill, 0);
  }

  private roundRect(
    left: number, top: number, right: number, bottom: number,
    radius: number, fill: string, outline = 0,
  ): void {
    this.c.beginPath();
    this.c.roundRect(left, top, right - left, bottom - top, radius);
    this.paint(fill, outline);
  }

  private line(x1: number, y1: number, x2: number, y2: number, color: string, width: number): void {
    this.c.beginPath();
    this.c.moveTo(x1, y1);
    this.c.lineTo(x2, y2);
    this.c.lineCap = 'round';
    this.c.strokeStyle = color;
    this.c.lineWidth = width;
    this.c.stroke();
  }
}
