import { type Block, countAll } from './Block';
import type { BlockType } from './BlockType';

/** Cijeli program: glavni dio i funkcija F1. */
export class Program {
  readonly main: Block[] = [];
  readonly f1: Block[] = [];

  countBlocks(): number {
    return countAll(this.main) + countAll(this.f1);
  }

  /** Lista u kojoj se blok nalazi ili null ako ga nema u programu. */
  parentOf(target: Block): Block[] | null {
    return parentIn(this.main, target) ?? parentIn(this.f1, target);
  }

  isInF1(block: Block): boolean {
    return parentIn(this.f1, block) !== null;
  }

  /** Spremnik kojem pripada lista (null za glavni program i F1). */
  ownerOf(list: Block[]): Block | null {
    return ownerIn(this.main, list) ?? ownerIn(this.f1, list);
  }

  /** Postoji li u programu blok zadane vrste. */
  uses(type: BlockType): boolean {
    return usesIn(this.main, type) || usesIn(this.f1, type);
  }
}

function parentIn(list: Block[], target: Block): Block[] | null {
  if (list.includes(target)) return list;
  for (const block of list) {
    const found = parentIn(block.body, target) ?? parentIn(block.elseBody, target);
    if (found) return found;
  }
  return null;
}

function ownerIn(scope: Block[], list: Block[]): Block | null {
  for (const block of scope) {
    if (block.body === list || block.elseBody === list) return block;
    const found = ownerIn(block.body, list) ?? ownerIn(block.elseBody, list);
    if (found) return found;
  }
  return null;
}

function usesIn(list: Block[], type: BlockType): boolean {
  return list.some((b) => b.type === type || usesIn(b.body, type) || usesIn(b.elseBody, type));
}
