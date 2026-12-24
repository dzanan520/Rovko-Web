import { describe, expect, it } from 'vitest';
import levelsJson from '../src/data/levels.json';
import { Block } from '../src/engine/Block';
import { Level } from '../src/engine/Level';
import { LevelPack } from '../src/engine/LevelPack';
import { decode } from '../src/engine/ProgramCodec';
import { countStars } from '../src/engine/stars';
import { World } from '../src/engine/World';
import { line } from './helpers';

describe('World', () => {
  it('uvjeti opisuju polja oko Rovka', () => {
    const world = new World(line('.#.', 'S*B', '.O.'));
    expect(world.test('free')).toBe(true);
    expect(world.test('blocked')).toBe(false);
    expect(world.test('left')).toBe(true);
    expect(world.test('sample')).toBe(false);
    expect(world.test('nobase')).toBe(true);

    world.act('FORWARD');
    expect(world.test('sample')).toBe(true);
    expect(world.test('left')).toBe(false); // stijena
    expect(world.test('right')).toBe(false); // krater
  });

  it('rub karte nije slobodan, a oznaka se prepoznaje', () => {
    const world = new World(line('BSx'));
    expect(world.test('left')).toBe(false);
    expect(world.test('mark')).toBe(false);
    world.act('FORWARD');
    expect(world.test('mark')).toBe(true);
    expect(world.test('free')).toBe(false);
  });

  it('okretanje i vožnja', () => {
    const world = new World(line('S.', '.B'));
    expect(world.act('RIGHT')).toBe('OK');
    expect(world.dir).toBe('S');
    expect(world.act('FORWARD')).toBe('OK');
    expect(world.act('LEFT')).toBe('OK');
    expect(world.act('FORWARD')).toBe('WIN');
    expect([world.x, world.y, world.steps]).toEqual([1, 1, 4]);
  });

  it('nakon sudara Rovko ostaje na mjestu, a u krater upadne', () => {
    const rock = new World(line('S#B'));
    expect(rock.act('FORWARD')).toBe('CRASH_ROCK');
    expect([rock.x, rock.hitX, rock.hitY]).toEqual([0, 1, 0]);

    const crater = new World(line('SOB'));
    expect(crater.act('FORWARD')).toBe('FELL');
    expect(crater.x).toBe(1);
  });

  it('uzorak se može uzeti samo jednom', () => {
    const world = new World(line('S*.B'));
    expect(world.act('PICK')).toBe('NO_SAMPLE');
    world.act('FORWARD');
    expect(world.samplesLeft).toBe(1);
    expect(world.act('PICK')).toBe('OK');
    expect(world.samplesLeft).toBe(0);
    expect(world.act('PICK')).toBe('NO_SAMPLE');
  });

  it('dopušta 300 koraka, 301. prazni bateriju', () => {
    const world = new World(line('S.B'));
    for (let i = 0; i < 300; i++) expect(world.act('LEFT')).toBe('OK');
    expect(world.act('LEFT')).toBe('BATTERY');
  });
});

describe('Level', () => {
  const valid = levelsJson.levels[0];

  it('bez oznake S Rovko kreće iz baze', () => {
    const level = line('..', '.B');
    expect([level.startX, level.startY]).toEqual([1, 1]);
  });

  it.each([
    ['redovi različite duljine', { map: ['S..', 'B'] }],
    ['nema baze', { map: ['S..'] }],
    ['prazna karta', { map: [] }],
    ['nepoznat smjer', { dir: 'X' }],
    ['nepoznat blok', { allowed: ['JUMP'] }],
  ])('odbija neispravnu misiju: %s', (_name, change) => {
    expect(() => new Level({ ...valid, ...change })).toThrow();
  });

  it('pack nalazi misiju po broju', () => {
    const pack = LevelPack.parse(levelsJson);
    expect(pack.byId(20)?.title).toBe('Rekurzija');
    expect(pack.byId(21)).toBeUndefined();
    expect(pack.chapters).toHaveLength(5);
  });
});

describe('Program', () => {
  const program = decode('main{F rep(4){if(free){F}else{L}}}f1{P}');
  const [, repeat] = program.main;
  const [ifElse] = repeat.body;

  it('broji i ugniježđene blokove i F1', () => {
    expect(program.countBlocks()).toBe(6);
  });

  it('nalazi listu i spremnik kojem blok pripada', () => {
    const left = ifElse.elseBody[0];
    expect(program.parentOf(left)).toBe(ifElse.elseBody);
    expect(program.ownerOf(ifElse.elseBody)).toBe(ifElse);
    expect(program.ownerOf(program.main)).toBeNull();
    expect(program.parentOf(new Block('FORWARD'))).toBeNull();
    expect(program.isInF1(program.f1[0])).toBe(true);
    expect(program.isInF1(left)).toBe(false);
  });

  it('spremnik zna koje su liste u njemu', () => {
    expect(repeat.owns(ifElse.elseBody)).toBe(true);
    expect(repeat.owns(program.main)).toBe(false);
  });

  it('broj ponavljanja ide od 2 do 9 pa ispočetka', () => {
    const block = new Block('REPEAT');
    expect(block.count).toBe(3);
    block.count = 9;
    block.cycleCount();
    expect(block.count).toBe(2);
  });
});

describe('zvjezdice', () => {
  const level = new Level({ ...levelsJson.levels[0], parBlocks: 4, parSteps: 4 });

  it.each([
    [4, 4, 3],
    [3, 3, 3],
    [5, 4, 2],
    [4, 5, 2],
    [5, 5, 1],
  ])('%i blokova i %i koraka daje %i', (blocks, steps, stars) => {
    expect(countStars(level, blocks, steps)).toBe(stars);
  });
});
