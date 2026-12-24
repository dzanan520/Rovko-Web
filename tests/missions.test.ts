import { describe, expect, it } from 'vitest';
import levelsJson from '../src/data/levels.json';
import { LevelPack } from '../src/engine/LevelPack';
import { decode } from '../src/engine/ProgramCodec';
import { countStars } from '../src/engine/stars';
import { run } from './helpers';
import solutions from './solutions.json';

const pack = LevelPack.parse(levelsJson);

describe('misije', () => {
  it('ima ih 20, svaka ima rješenje', () => {
    expect(pack.levels).toHaveLength(20);
    expect(solutions).toHaveLength(20);
    expect(pack.maxStars()).toBe(60);
  });

  it.each(pack.levels.map((level, i) => ({ level, code: solutions[i], name: `${level.id}. ${level.title}` })))(
    '$name',
    ({ level, code }) => {
      const { last, world } = run(level, code);
      const blocks = decode(code).countBlocks();
      expect(last.outcome).toBe('WIN');
      expect(world.steps).toBe(level.parSteps);
      expect(blocks).toBe(level.parBlocks);
      expect(blocks).toBeLessThanOrEqual(level.maxBlocks);
      expect(countStars(level, blocks, world.steps)).toBe(3);
    },
  );
});
