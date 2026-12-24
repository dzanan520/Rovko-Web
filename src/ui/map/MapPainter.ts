export const MAP_FONT = '"Bricolage Grotesque"';

/** Canvas ne poznaje CSS varijable, pa se boje iz colors.css pročitaju ovdje. */
function readColors() {
  const css = getComputedStyle(document.documentElement);
  const color = (name: string) => css.getPropertyValue(`--${name}`).trim();
  return {
    ground: color('ground'),
    groundAlt: color('ground-alt'),
    groundOut: color('ground-out'),
    groundDark: color('ground-dark'),
    rock: color('rock'),
    rockLight: color('rock-light'),
    rockDark: color('rock-dark'),
    rim: color('crater-rim'),
    hole: color('crater-hole'),
    mint: color('mint'),
    mintDeep: color('mint-deep'),
    sun: color('sun'),
    bone: color('bone'),
    boneDim: color('bone-dim'),
    ink: color('ink'),
    dusk: color('dusk'),
    coral: color('coral'),
    panel: color('panel-blue'),
    panelLine: color('panel-line'),
    wheel: color('wheel'),
  };
}

/** Boji #RRGGBB dodaje prozirnost od 0 do 255 (kao Ui.withAlpha u Javi). */
function withAlpha(color: string, alpha: number): string {
  const value = Math.round(Math.max(0, Math.min(255, alpha)));
  return color + value.toString(16).padStart(2, '0');
}

/**
 * Generator slučajnih brojeva od 0 do 1 (algoritam mulberry32). Za isti seed uvijek daje
 * isti niz, pa se kamenčići ne mijenjaju pri svakom crtanju. Math.random() to ne može.
 */
function seededRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Point = [number, number];

/**
 * Crta dijelove karte: tlo, stijene, kratere, kristale, oznake, bazu i Rovka.
 * Koriste ga karta misije, popis misija i upute, pa sve izgleda jednako.
 * Sve mjere su relativne u odnosu na veličinu jednog polja (s).
 */
export class MapPainter {
  readonly colors = readColors();
  private readonly c: CanvasRenderingContext2D;

  constructor(context: CanvasRenderingContext2D) {
    this.c = context;
    this.c.lineCap = 'round';
    this.c.lineJoin = 'round';
  }

  // ------------------------------------------------------------ tlo

  /** Sitni kamenčići na tlu, uvijek isti za isto polje. */
  pebbles(left: number, top: number, s: number, seed: number): void {
    const random = seededRandom(seed);
    const n = 2 + Math.floor(random() * 3);
    for (let i = 0; i < n; i++) {
      const x = left + s * (0.15 + 0.7 * random());
      const y = top + s * (0.15 + 0.7 * random());
      this.circle(x, y, s * (0.018 + 0.022 * random()));
      this.fill(withAlpha(this.colors.groundDark, 90));
    }
  }

  gridLine(x1: number, y1: number, x2: number, y2: number): void {
    this.line(x1, y1, x2, y2);
    this.stroke(withAlpha(this.colors.groundDark, 55), 1);
  }

  rock(cx: number, cy: number, s: number, seed: number): void {
    const random = seededRandom(seed);
    const points: Point[] = [];
    for (let i = 0; i < 7; i++) {
      const angle = (Math.PI * 2 * i) / 7 + random() * 0.35;
      const radius = s * (0.3 + 0.08 * random());
      points.push([Math.cos(angle) * radius, Math.sin(angle) * radius * 0.82]);
    }
    // sjena
    this.oval(cx - s * 0.36, cy + s * 0.06, cx + s * 0.4, cy + s * 0.4);
    this.fill(withAlpha(this.colors.rockDark, 70));
    // tijelo
    this.polygon(points, cx, cy + s * 0.02, 1);
    this.fill(this.colors.rock);
    this.stroke(this.colors.rockDark, s * 0.035);
    // osvijetljena ploha
    this.polygon(points, cx - s * 0.06, cy - s * 0.06, 0.55);
    this.fill(this.colors.rockLight);
  }

  crater(cx: number, cy: number, s: number): void {
    this.oval(cx - s * 0.4, cy - s * 0.34, cx + s * 0.4, cy + s * 0.36);
    this.fill(this.colors.rim);
    this.oval(cx - s * 0.3, cy - s * 0.24, cx + s * 0.3, cy + s * 0.26);
    this.fill(this.colors.hole);
    this.oval(cx - s * 0.3, cy - s * 0.24, cx + s * 0.3, cy + s * 0.12);
    this.fill(withAlpha(this.colors.rockDark, 120));
    this.oval(cx - s * 0.22, cy - s * 0.06, cx + s * 0.22, cy + s * 0.24);
    this.fill(this.colors.hole);
  }

  /** Žuta oznaka. Tamni rub (nema ga na Androidu) čini je vidljivom na svijetlom tlu. */
  mark(cx: number, cy: number, s: number): void {
    const k = s * 0.2;
    this.c.beginPath();
    this.c.moveTo(cx - k, cy - k);
    this.c.lineTo(cx + k, cy + k);
    this.c.moveTo(cx - k, cy + k);
    this.c.lineTo(cx + k, cy - k);
    this.stroke(this.colors.rockDark, s * 0.16);
    this.stroke(this.colors.sun, s * 0.1);
  }

  // ------------------------------------------------------------ kristal i baza

  /** Kristal (uzorak). scale i alpha služe za animaciju uzimanja. */
  crystal(cx: number, cy: number, s: number, scale = 1, alpha = 255): void {
    if (alpha <= 0 || scale <= 0) return;
    this.c.save();
    this.c.translate(cx, cy);
    this.c.scale(scale, scale);
    this.circle(0, s * 0.02, s * 0.36);
    this.fill(withAlpha(this.colors.mint, (alpha * 45) / 255));
    this.shard(-s * 0.15, s * 0.07, s * 0.6, -18, alpha);
    this.shard(s * 0.15, s * 0.09, s * 0.55, 20, alpha);
    this.shard(0, 0, s, 0, alpha);
    this.c.restore();
  }

  private shard(x: number, y: number, s: number, degrees: number, alpha: number): void {
    this.c.save();
    this.c.translate(x, y);
    this.c.rotate(radians(degrees));
    const top: Point = [0, -s * 0.3];
    const left: Point = [-s * 0.12, -s * 0.06];
    const outline: Point[] = [top, [s * 0.12, -s * 0.06], [0, s * 0.2], left];
    this.polygon(outline);
    this.fill(withAlpha(this.colors.mint, alpha));
    this.polygon([top, left, [0, -s * 0.02]]);
    this.fill(withAlpha('#DDF8EF', alpha));
    this.polygon(outline);
    this.stroke(withAlpha(this.colors.mintDeep, alpha), s * 0.025 + 1);
    this.c.restore();
  }

  /**
   * Baza: tamna platforma. Dok ima kristala, u sredini piše koliko ih je ostalo,
   * a kad su svi skupljeni, zasvijetli žuto (pulse od 0 do 1 je val koji se širi).
   */
  base(cx: number, cy: number, s: number, remaining: number, pulse = 0): void {
    const ready = remaining === 0;
    if (ready && pulse > 0) {
      this.circle(cx, cy, s * (0.4 + 0.35 * pulse));
      this.stroke(withAlpha(this.colors.sun, 200 * (1 - pulse)), s * 0.06);
    }
    this.circle(cx + s * 0.03, cy + s * 0.05, s * 0.41);
    this.fill(withAlpha(this.colors.rockDark, 60));
    this.circle(cx, cy, s * 0.4);
    this.fill(this.colors.dusk);
    this.stroke(this.colors.bone, s * 0.035);
    if (ready) {
      this.circle(cx, cy, s * 0.28);
      this.stroke(this.colors.sun, s * 0.06);
      this.circle(cx, cy, s * 0.12);
      this.fill(this.colors.sun);
    } else {
      this.c.setLineDash([5, 4]);
      this.circle(cx, cy, s * 0.28);
      this.stroke(this.colors.boneDim, s * 0.035);
      this.c.setLineDash([]);
      this.c.font = `800 ${s * 0.3}px ${MAP_FONT}`;
      this.c.textAlign = 'center';
      this.c.fillStyle = this.colors.bone;
      const text = String(remaining);
      const size = this.c.measureText(text);
      const offset = (size.actualBoundingBoxAscent - size.actualBoundingBoxDescent) / 2;
      this.c.fillText(text, cx, cy + offset);
    }
  }

  // ------------------------------------------------------------ Rovko

  /** Tragovi kotača između središta dvaju polja. */
  tracks(x1: number, y1: number, x2: number, y2: number, s: number): void {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.hypot(dx, dy);
    if (length < 0.001) return;
    // Okomito na smjer vožnje: jedan trag lijevo, drugi desno.
    const nx = (-dy / length) * s * 0.2;
    const ny = (dx / length) * s * 0.2;
    this.c.save();
    this.c.lineCap = 'butt';
    this.c.setLineDash([s * 0.07, s * 0.06]);
    this.line(x1 + nx, y1 + ny, x2 + nx, y2 + ny);
    this.stroke(withAlpha(this.colors.groundDark, 120), s * 0.06);
    this.line(x1 - nx, y1 - ny, x2 - nx, y2 - ny);
    this.stroke(withAlpha(this.colors.groundDark, 120), s * 0.06);
    this.c.restore();
  }

  /** Rovko odozgo. Kut 0 znači da gleda prema gore (sjever). */
  rover(cx: number, cy: number, s: number, degrees: number, scale = 1, alpha = 255): void {
    if (alpha <= 0) return;
    const { colors } = this;
    this.c.save();
    this.c.translate(cx, cy);
    this.c.rotate(radians(degrees));
    // Od ovdje je širina polja jednaka 1.
    this.c.scale(scale * s, scale * s);
    // sjena
    this.roundRect(-0.3, -0.28, 0.38, 0.42, 0.1);
    this.fill(withAlpha('#000000', (alpha * 50) / 255));
    // kotači
    for (const y of [-0.235, 0, 0.235]) {
      this.roundRect(-0.37, y - 0.085, -0.25, y + 0.085, 0.03);
      this.fill(withAlpha(colors.wheel, alpha));
      this.roundRect(0.25, y - 0.085, 0.37, y + 0.085, 0.03);
      this.fill(withAlpha(colors.wheel, alpha));
    }
    // tijelo
    this.roundRect(-0.29, -0.33, 0.29, 0.33, 0.09);
    this.fill(withAlpha(colors.bone, alpha));
    this.stroke(withAlpha(colors.ink, alpha), 0.045);
    // solarna ploča
    this.roundRect(-0.2, -0.03, 0.2, 0.25, 0.03);
    this.fill(withAlpha(colors.panel, alpha));
    for (const x of [-0.067, 0.067]) {
      this.line(x, -0.03, x, 0.25);
      this.stroke(withAlpha(colors.panelLine, alpha), 0.02);
    }
    this.line(-0.2, 0.11, 0.2, 0.11);
    this.stroke(withAlpha(colors.panelLine, alpha), 0.02);
    // glava s kamerom (prednja strana)
    this.roundRect(-0.15, -0.29, 0.15, -0.12, 0.06);
    this.fill(withAlpha(colors.ink, alpha));
    this.circle(0, -0.205, 0.05);
    this.fill(withAlpha(colors.sun, alpha));
    this.c.restore();
  }

  /** Crveno polje, npr. kad Rovko udari u stijenu. */
  flash(left: number, top: number, s: number, alpha: number): void {
    this.roundRect(left, top, left + s, top + s, s * 0.12);
    this.fill(withAlpha(this.colors.coral, alpha));
  }

  // ------------------------------------------------------------ osnovni oblici

  private fill(color: string): void {
    this.c.fillStyle = color;
    this.c.fill();
  }

  private stroke(color: string, width: number): void {
    this.c.strokeStyle = color;
    this.c.lineWidth = width;
    this.c.stroke();
  }

  private line(x1: number, y1: number, x2: number, y2: number): void {
    this.c.beginPath();
    this.c.moveTo(x1, y1);
    this.c.lineTo(x2, y2);
  }

  private circle(cx: number, cy: number, radius: number): void {
    this.c.beginPath();
    this.c.arc(cx, cy, radius, 0, Math.PI * 2);
  }

  private oval(left: number, top: number, right: number, bottom: number): void {
    this.c.beginPath();
    this.c.ellipse(
      (left + right) / 2, (top + bottom) / 2, (right - left) / 2, (bottom - top) / 2,
      0, 0, Math.PI * 2,
    );
  }

  private roundRect(left: number, top: number, right: number, bottom: number, radius: number): void {
    this.c.beginPath();
    this.c.roundRect(left, top, right - left, bottom - top, radius);
  }

  private polygon(points: Point[], cx = 0, cy = 0, scale = 1): void {
    this.c.beginPath();
    for (const [x, y] of points) this.c.lineTo(cx + x * scale, cy + y * scale);
    this.c.closePath();
  }
}

function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}
