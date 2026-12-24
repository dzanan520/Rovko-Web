import { type BlockType, isBlockType } from './BlockType';
import { type Dir, parseDir } from './Dir';

/** Znakovi kojima se crta karta u levels.json. */
export const TILE = {
  GROUND: '.',
  ROCK: '#',
  CRATER: 'O',
  SAMPLE: '*',
  MARK: 'x',
  BASE: 'B',
  START: 'S', // ako ga nema, Rovko kreće iz baze
} as const;

/** Misija kako je zapisana u levels.json. */
export interface LevelJson {
  id: number;
  chapter: number;
  title: string;
  brief: string;
  map: string[];
  dir: string;
  maxBlocks: number;
  parBlocks: number;
  parSteps: number;
  allowed: string[];
  f1: boolean;
}

/** Jedna misija, provjerena i spremna za igru. */
export class Level {
  readonly id: number;
  readonly chapter: number;
  readonly title: string;
  readonly brief: string;
  readonly startDir: Dir;
  /** Najveći dopušteni broj blokova. */
  readonly maxBlocks: number;
  /** Cilj za drugu zvjezdicu. */
  readonly parBlocks: number;
  /** Cilj za treću zvjezdicu. */
  readonly parSteps: number;
  readonly allowed: ReadonlySet<BlockType>;
  /** Ima li misija funkciju F1. */
  readonly f1: boolean;

  readonly width: number;
  readonly height: number;
  readonly startX: number;
  readonly startY: number;
  readonly baseX: number;
  readonly baseY: number;
  readonly sampleCount: number;
  private readonly rows: readonly string[];

  constructor(json: LevelJson) {
    this.id = json.id;
    this.chapter = json.chapter;
    this.title = json.title;
    this.brief = json.brief;
    this.startDir = parseDir(json.dir);
    this.maxBlocks = json.maxBlocks;
    this.parBlocks = json.parBlocks;
    this.parSteps = json.parSteps;
    this.f1 = json.f1;
    this.allowed = new Set(
      json.allowed.map((name) => {
        if (!isBlockType(name)) throw new Error(`Misija ${json.id}: nepoznat blok ${name}`);
        return name;
      }),
    );

    this.rows = json.map;
    this.height = json.map.length;
    this.width = json.map[0]?.length ?? 0;
    if (json.map.some((row) => row.length !== this.width)) {
      throw new Error(`Misija ${json.id}: redovi karte nisu iste duljine`);
    }

    const base = this.find(TILE.BASE);
    if (!base) throw new Error(`Misija ${json.id} nema bazu`);
    const start = this.find(TILE.START) ?? base;
    this.baseX = base.x;
    this.baseY = base.y;
    this.startX = start.x;
    this.startY = start.y;
    this.sampleCount = json.map.join('').split(TILE.SAMPLE).length - 1;
  }

  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  /** Znak na polju (izvan karte vraća stijenu). */
  tile(x: number, y: number): string {
    return this.inside(x, y) ? this.rows[y][x] : TILE.ROCK;
  }

  private find(tile: string): { x: number; y: number } | null {
    const y = this.rows.findIndex((row) => row.includes(tile));
    return y < 0 ? null : { x: this.rows[y].indexOf(tile), y };
  }
}
