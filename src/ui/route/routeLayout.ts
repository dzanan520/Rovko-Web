export interface Point {
  x: number;
  y: number;
}

/** Krivulja između dviju misija: početak, dvije kontrolne točke i kraj. */
export type Segment = [Point, Point, Point, Point];

export interface RouteLayout {
  height: number;
  /** Ploče s nazivima poglavlja. */
  signs: { x: number; y: number; width: number; height: number }[];
  /** Središta krugova s brojevima misija. */
  nodes: Point[];
  segments: Segment[];
  /** Mjesto na kojem Rovko čeka pokraj misije i. */
  roverAt(i: number): Point;
}

export const NODE_RADIUS = 30;
/** Od ove širine ruta ide u redovima, po jedan red za svako poglavlje. */
const WIDE = 900;

/** Raspored rute za zadanu širinu. chapters su redni brojevi poglavlja za svaku misiju. */
export function routeLayout(chapters: number[], width: number, minHeight: number): RouteLayout {
  return width < WIDE ? verticalRoute(chapters, width) : rowRoute(chapters, width, minHeight);
}

/** Mobitel: vijugava ruta odozgo prema dolje, kao RouteView na Androidu. */
function verticalRoute(chapters: number[], width: number): RouteLayout {
  const spacing = 108;
  const signHeight = 104;
  const margin = 20;
  const amplitude = Math.min(width * 0.26, 120);
  const signs: RouteLayout['signs'] = [];
  const nodes: Point[] = [];
  let y = 28;
  chapters.forEach((chapter, i) => {
    if (chapter !== chapters[i - 1]) {
      signs.push({ x: margin, y: y + 8, width: width - 2 * margin, height: signHeight - 22 });
      y += signHeight;
    }
    nodes.push({ x: width / 2 + amplitude * Math.sin(i * 1.15 + 0.5), y: y + spacing / 2 });
    y += spacing;
  });
  return {
    height: y + 72,
    signs,
    nodes,
    segments: connect(nodes, (a, b) => {
      const half = (b.y - a.y) / 2;
      return [{ x: a.x, y: a.y + half }, { x: b.x, y: b.y - half }];
    }),
    roverAt: (i) => {
      const side = nodes[i].x > width / 2 ? -1 : 1;
      return { x: nodes[i].x + side * (NODE_RADIUS + 30), y: nodes[i].y + 4 };
    },
  };
}

/**
 * Računalo: svako poglavlje je jedan red, s pločom lijevo. Svaki drugi red ide zdesna
 * nalijevo, pa se ruta nastavlja iz reda u red kao zmija.
 */
function rowRoute(chapters: number[], width: number, minHeight: number): RouteLayout {
  const rows = [...new Set(chapters)];
  const margin = 24;
  const rowHeight = Math.max(136, (minHeight - 2 * margin) / rows.length);
  const signWidth = Math.min(360, width * 0.3);
  const left = margin + signWidth + 100;
  const right = width - 110;
  const nodes = chapters.map((chapter, i) => {
    const row = rows.indexOf(chapter);
    const inRow = chapters.filter((c) => c === chapter).length;
    const column = i - chapters.indexOf(chapter);
    const t = inRow > 1 ? column / (inRow - 1) : 0.5;
    return {
      x: row % 2 === 0 ? left + (right - left) * t : right - (right - left) * t,
      y: margin + rowHeight * (row + 0.5) + Math.sin(i * 1.9) * rowHeight * 0.1,
    };
  });
  return {
    height: 2 * margin + rowHeight * rows.length,
    signs: rows.map((_, row) => ({
      x: margin, y: margin + rowHeight * (row + 0.5) - 48, width: signWidth, height: 96,
    })),
    nodes,
    segments: connect(nodes, (a, b, i) => {
      if (chapters[i] === chapters[i + 1]) {
        const half = (b.x - a.x) / 2;
        return [{ x: a.x + half, y: a.y }, { x: b.x - half, y: b.y }];
      }
      // Prijelaz u sljedeći red zaobljen je prema van.
      const bulge = a.x > width / 2 ? 90 : -90;
      return [{ x: a.x + bulge, y: a.y }, { x: b.x + bulge, y: b.y }];
    }),
    roverAt: (i) => ({ x: nodes[i].x + 46, y: nodes[i].y - 38 }),
  };
}

function connect(
  nodes: Point[], controls: (a: Point, b: Point, i: number) => [Point, Point],
): Segment[] {
  return nodes.slice(1).map((b, i) => {
    const a = nodes[i];
    const [c1, c2] = controls(a, b, i);
    return [a, c1, c2, b];
  });
}

/** Točka na krivulji za t od 0 do 1 (formula za kubičnu Bézierovu krivulju). */
export function pointOn([a, b, c, d]: Segment, t: number): Point {
  const u = 1 - t;
  const mix = (key: 'x' | 'y') =>
    u ** 3 * a[key] + 3 * u ** 2 * t * b[key] + 3 * u * t ** 2 * c[key] + t ** 3 * d[key];
  return { x: mix('x'), y: mix('y') };
}
