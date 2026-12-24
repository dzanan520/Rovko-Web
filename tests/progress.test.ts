import { describe, expect, it } from 'vitest';
import levelsJson from '../src/data/levels.json';
import { currentMission, missionStatuses, totalStars } from '../src/data/missions';
import type { LevelProgress } from '../src/data/Repository';
import { LevelPack } from '../src/engine/LevelPack';
import { failMessage } from '../src/ui/strings';

const pack = LevelPack.parse(levelsJson);

function statuses(stars: Record<number, number>, unlockAll = false) {
  const progress = new Map<number, LevelProgress>(
    Object.entries(stars).map(([id, n]) => [
      Number(id), { stars: n, bestBlocks: null, bestSteps: null, program: null },
    ]),
  );
  return missionStatuses(pack, progress, unlockAll);
}

describe('otključavanje misija', () => {
  const unlocked = (list: ReturnType<typeof statuses>) =>
    list.filter((m) => m.unlocked).map((m) => m.level.id);

  it('na početku je otključana samo prva misija', () => {
    expect(unlocked(statuses({}))).toEqual([1]);
  });

  it('riješena misija otključava sljedeću, a samo spremljen program ne', () => {
    const list = statuses({ 1: 2, 2: 1, 3: 0 });
    expect(unlocked(list)).toEqual([1, 2, 3]);
    expect(currentMission(list)?.level.id).toBe(3);
    expect(totalStars(list)).toBe(3);
  });

  it('za prezentaciju se mogu otključati sve', () => {
    expect(unlocked(statuses({}, true))).toHaveLength(20);
  });

  it('kad su sve riješene, nema trenutne misije', () => {
    const all = Object.fromEntries(pack.levels.map((level) => [level.id, 3]));
    expect(currentMission(statuses(all))).toBeUndefined();
  });
});

it('poruka o preostalim kristalima ima ispravnu množinu', () => {
  const ending = (n: number) => failMessage('END', n).split(', a ')[1];
  expect(ending(1)).toBe('ostao je još 1 kristal.');
  expect(ending(3)).toBe('ostala su još 3 kristala.');
  expect(ending(5)).toBe('ostalo je još 5 kristala.');
  expect(ending(11)).toBe('ostalo je još 11 kristala.');
  expect(ending(21)).toBe('ostao je još 21 kristal.');
});
