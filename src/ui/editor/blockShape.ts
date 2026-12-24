import { uiScale } from '../canvas';

/** Mjere bloka u pikselima, iste kao BlockDrawable.Dims u Android verziji. */
const TAB = 6;
const NOTCH_X = 14;
const NOTCH_WIDTH = 18;
const SLOPE = 4;
const RADIUS = 8;
const DEPTH = 4;
const SPINE = 16;

export interface ShapeOptions {
  /** Položaj utora na vrhu. */
  notchX: number;
  /** Položaj izbočine na dnu. */
  tabX: number;
  /** Oštri kutovi ondje gdje se dijelovi spremnika nastavljaju jedan na drugi. */
  sharpTopLeft?: boolean;
  sharpBottomLeft?: boolean;
}

/** Oblici svih dijelova programa. Unutrašnjost spremnika uvučena je za širinu kralješka. */
export const SHAPES = {
  block: { notchX: NOTCH_X, tabX: NOTCH_X },
  header: { notchX: NOTCH_X, tabX: SPINE + NOTCH_X, sharpBottomLeft: true },
  else: {
    notchX: SPINE + NOTCH_X, tabX: SPINE + NOTCH_X, sharpTopLeft: true, sharpBottomLeft: true,
  },
  footer: { notchX: SPINE + NOTCH_X, tabX: NOTCH_X, sharpTopLeft: true },
} satisfies Record<string, ShapeOptions>;

/** Obris bloka: utor na vrhu, izbočina na dnu. Kreće gore lijevo, u smjeru kazaljke na satu. */
export function blockPath(w: number, h: number, options: ShapeOptions): string {
  const { notchX, tabX, sharpTopLeft, sharpBottomLeft } = options;
  const r = RADIUS;
  const bottom = h - TAB; // donji rub lica, ispod njega je samo izbočina
  return [
    sharpTopLeft ? 'M0 0' : `M0 ${r} Q0 0 ${r} 0`,
    `L${notchX} 0`,
    `L${notchX + SLOPE} ${TAB}`,
    `L${notchX + NOTCH_WIDTH - SLOPE} ${TAB}`,
    `L${notchX + NOTCH_WIDTH} 0`,
    `L${w - r} 0 Q${w} 0 ${w} ${r}`,
    `L${w} ${bottom - r} Q${w} ${bottom} ${w - r} ${bottom}`,
    `L${tabX + NOTCH_WIDTH} ${bottom}`,
    `L${tabX + NOTCH_WIDTH - SLOPE} ${h}`,
    `L${tabX + SLOPE} ${h}`,
    `L${tabX} ${bottom}`,
    sharpBottomLeft ? `L0 ${bottom}` : `L${r} ${bottom} Q0 ${bottom} 0 ${bottom - r}`,
    'Z',
  ].join(' ');
}

let nextId = 1;

/**
 * SVG pozadina bloka. Cijeli obris je tamniji, a svijetlo lice je isti obris pomaknut
 * prema gore i odrezan po rubu bloka. Zato blok izgleda debelo, kao igračka.
 * Obris se crta kad preglednik izračuna veličinu bloka i svaki put kad se ona promijeni.
 */
export function createShape(options: ShapeOptions): SVGSVGElement {
  const id = `shape-${nextId++}`;
  const template = document.createElement('template');
  template.innerHTML = `
    <svg class="shape" aria-hidden="true">
      <clipPath id="${id}"><path /></clipPath>
      <g clip-path="url(#${id})">
        <path class="shape-edge" />
        <path class="shape-face" transform="translate(0 ${-DEPTH})" />
      </g>
      <path class="shape-outline" />
    </svg>`;
  const svg = template.content.querySelector('svg')!;
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width === 0) return;
    // Obris se crta u običnoj veličini, a viewBox ga poveća zajedno s ostatkom sučelja.
    const scale = uiScale();
    const width = entry.contentRect.width / scale;
    const height = entry.contentRect.height / scale;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    const d = blockPath(width, height, options);
    for (const path of svg.querySelectorAll('path')) path.setAttribute('d', d);
  }).observe(svg);
  return svg;
}
