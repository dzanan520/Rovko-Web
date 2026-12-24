/** Pomoćne funkcije za crtanje na Canvasu. */

/**
 * Platno dobiva onoliko piksela koliko ih zaslon stvarno ima, inače bi slika bila mutna.
 * Nakon toga se crta u običnim CSS pikselima.
 */
export function fitCanvas(
  context: CanvasRenderingContext2D, width: number, height: number, ratio = devicePixelRatio,
): void {
  const { canvas } = context;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
}

let scale: number | null = null;

/** Koliko je sučelje povećano na velikom ekranu, npr. 1 ili 1.4 (vidi html u base.css). */
export function uiScale(): number {
  if (scale === null) {
    // Čitanje stila je sporo, a mjerilo se mijenja samo s veličinom prozora.
    scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10;
    window.addEventListener('resize', () => { scale = null; }, { once: true });
  }
  return scale;
}

/** Vrijednost CSS varijable iz colors.css. Canvas ne poznaje CSS varijable. */
export function cssColor(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
}

/** Boji #RRGGBB dodaje prozirnost od 0 do 255 (kao Ui.withAlpha u Javi). */
export function withAlpha(color: string, alpha: number): string {
  const value = Math.round(Math.max(0, Math.min(255, alpha)));
  return color + value.toString(16).padStart(2, '0');
}

/**
 * Generator slučajnih brojeva od 0 do 1 (algoritam mulberry32). Za isti seed uvijek daje
 * isti niz, pa se kamenčići ne mijenjaju pri svakom crtanju. Math.random() to ne može.
 */
export function seededRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
