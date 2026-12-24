import type { BlockType } from './BlockType';
import type { Cond } from './Cond';

export const MIN_REPEAT = 2;
export const MAX_REPEAT = 9;

let nextId = 1;

/**
 * Jedan blok programa. Program je stablo: spremnici (Ponovi, Ako, Dok)
 * u listama body i elseBody drže svoju djecu.
 */
export class Block {
  /** Jedinstveni broj, služi za označavanje bloka koji se upravo izvršava. */
  readonly id = nextId++;
  readonly type: BlockType;
  /** Broj ponavljanja (samo za REPEAT). */
  count = 3;
  /** Uvjet (samo za IF, IFELSE i WHILE). */
  cond: Cond;
  readonly body: Block[] = [];
  /** Grana "inače" (samo za IFELSE). */
  readonly elseBody: Block[] = [];

  constructor(type: BlockType) {
    this.type = type;
    this.cond = type === 'WHILE' ? 'nobase' : 'free';
  }

  /** Broji ovaj blok i sve blokove unutar njega. */
  countBlocks(): number {
    return 1 + countAll(this.body) + countAll(this.elseBody);
  }

  /** Je li lista dio ovog bloka ili nekog bloka unutar njega. */
  owns(list: Block[]): boolean {
    if (list === this.body || list === this.elseBody) return true;
    return [...this.body, ...this.elseBody].some((child) => child.owns(list));
  }

  cycleCount(): void {
    this.count = this.count >= MAX_REPEAT ? MIN_REPEAT : this.count + 1;
  }
}

export function countAll(list: Block[]): number {
  return list.reduce((sum, block) => sum + block.countBlocks(), 0);
}
