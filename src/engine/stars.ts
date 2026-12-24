import type { Level } from './Level';

/** Zvjezdice za riješenu misiju: rješenje, broj blokova i broj koraka. */
export function countStars(level: Level, blocks: number, steps: number): number {
  let stars = 1;
  if (blocks <= level.parBlocks) stars++;
  if (steps <= level.parSteps) stars++;
  return stars;
}
