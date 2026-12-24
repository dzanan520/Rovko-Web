import { describe, expect, it } from 'vitest';
import { Interpreter } from '../src/engine/Interpreter';
import { decode } from '../src/engine/ProgramCodec';
import { World } from '../src/engine/World';
import { line, run } from './helpers';

function outcome(map: string, code: string) {
  return run(line(map), code).last.outcome;
}

/** Spremnici koji se izvršavaju, zapisani kratko: "REPEAT:2 IF:0". */
function active(interpreter: Interpreter): string {
  return interpreter
    .activeContainers()
    .map((a) => `${a.block.type}:${a.round}`)
    .join(' ');
}

describe('testovi iz EngineTest.java', () => {
  it('ravno do baze', () => {
    expect(outcome('S..B', 'main{F F F}')).toBe('WIN');
  });

  it('udarac u stijenu', () => {
    expect(outcome('S#.B', 'main{F F F}')).toBe('CRASH_ROCK');
  });

  it('izlazak s karte', () => {
    expect(outcome('B.S', 'main{F}')).toBe('CRASH_EDGE');
  });

  it('krater', () => {
    expect(outcome('SO.B', 'main{F}')).toBe('FELL');
  });

  it('baza bez uzoraka nije pobjeda', () => {
    expect(outcome('S*.B', 'main{F F F}')).toBe('END');
    expect(outcome('S*.B', 'main{F P F F}')).toBe('WIN');
  });

  it('prazna petlja je beskonačna', () => {
    expect(outcome('S..B', 'main{while(free){}}')).toBe('LOOP');
  });

  it('baterija se prazni', () => {
    expect(outcome('S..B', 'main{while(nobase){L}}')).toBe('BATTERY');
  });

  it('beskonačna rekurzija', () => {
    expect(outcome('S..B', 'main{C}f1{C}')).toBe('DEPTH');
  });

  it('Ponovi broji krugove', () => {
    const world = new World(line('S..B'));
    const interpreter = new Interpreter(decode('main{rep(3){L}}'), world);
    interpreter.step();
    expect(interpreter.activeContainers()[0].round).toBe(1);
    interpreter.step();
    expect(interpreter.activeContainers()[0].round).toBe(2);
    interpreter.step();
    expect(world.steps).toBe(3);
  });
});

// Očekivane vrijednosti dobivene su pokretanjem Java interpretera iz Android verzije.
describe('jedan poziv step()', () => {
  it('izvršava točno jednu akciju i vraća njezin blok', () => {
    const world = new World(line('S..B'));
    const program = decode('main{F F F}');
    const interpreter = new Interpreter(program, world);
    const step = interpreter.step();
    expect(step.block).toBe(program.main[0]);
    expect(step.outcome).toBe('OK');
    expect(world.steps).toBe(1);
    expect(interpreter.isFinished()).toBe(false);
  });

  it('nakon kraja vraća isti ishod i više ne mijenja svijet', () => {
    const { interpreter, world } = run(line('S..B'), 'main{F F F F}');
    expect(interpreter.isFinished()).toBe(true);
    expect(interpreter.step()).toEqual({ block: null, outcome: 'WIN' });
    expect(world.steps).toBe(3);
  });

  it('na kraju programa nema bloka, a kod greške vraća krivca', () => {
    expect(run(line('S..B'), 'main{F}').last.block).toBeNull();
    expect(run(line('S..B'), 'main{while(free){}}').last.block?.type).toBe('WHILE');
    expect(run(line('S..B'), 'main{C}f1{C}').last.block?.type).toBe('CALL');
    expect(run(line('S..B'), 'main{P}').last).toMatchObject({ outcome: 'NO_SAMPLE' });
  });
});

describe('kontrolni blokovi', () => {
  it('ne troše korake', () => {
    const { last, world } = run(line('S..B'), 'main{rep(3){if(free){F}}}');
    expect(last.outcome).toBe('WIN');
    expect(world.steps).toBe(3);
  });

  it.each(['main{}', 'main{rep(9){}}', 'main{C}'])('%s završi bez ijednog koraka', (code) => {
    const { last, world } = run(line('S..B'), code);
    expect(last.outcome).toBe('END');
    expect(world.steps).toBe(0);
  });

  it('Ako preskače tijelo kad uvjet ne vrijedi', () => {
    expect(outcome('S..B', 'main{if(blocked){L} F F F}')).toBe('WIN');
  });

  it('Ako / inače izvršava samo jednu granu', () => {
    const { last, world } = run(line('S#B'), 'main{if(free){F}else{L R}}');
    expect(last.outcome).toBe('END');
    expect(world.steps).toBe(2);
    expect(outcome('S..B', 'main{if(free){}else{L} F F F}')).toBe('WIN');
  });

  it('Dok provjerava uvjet samo na početku kruga', () => {
    const { last, world } = run(line('S.#B'), 'main{while(free){F F}}');
    expect(last.outcome).toBe('CRASH_ROCK');
    expect(world.steps).toBe(2);
  });

  it('nakon F1 nastavlja iza poziva', () => {
    expect(outcome('S.B', 'main{C F}f1{F}')).toBe('WIN');
  });
});

describe('zaštite', () => {
  it('baterija staje na 301. pokušaju', () => {
    expect(run(line('S..B'), 'main{while(nobase){L}}').world.steps).toBe(301);
  });

  it('dubina 40 je dopuštena, a 41 nije', () => {
    expect(outcome('S' + '.'.repeat(39) + 'B', 'main{C}f1{F C}')).toBe('WIN');
    expect(outcome('S' + '.'.repeat(40) + 'B', 'main{C}f1{F C}')).toBe('DEPTH');
  });

  it('dubina se smanjuje kad F1 završi', () => {
    const { last, world } = run(line('S..B'), 'main{rep(9){rep(9){C}}}f1{L}');
    expect(last.outcome).toBe('END');
    expect(world.steps).toBe(81);
  });

  it('akcija poništava brojač praznih provjera', () => {
    // Ukupno je više od 2000 provjera, ali nikad toliko zaredom bez akcije.
    const { last, world } = run(line('S..B'), 'main{rep(9){rep(9){rep(3){L rep(9){}}}}}');
    expect(last.outcome).toBe('END');
    expect(world.steps).toBe(243);
  });
});

describe('activeContainers()', () => {
  it('navodi spremnike izvana prema unutra', () => {
    const interpreter = new Interpreter(decode('main{rep(2){if(free){F}}}'), new World(line('S..B')));
    interpreter.step();
    expect(active(interpreter)).toBe('REPEAT:1 IF:0');
    interpreter.step();
    expect(active(interpreter)).toBe('REPEAT:2 IF:0');
    interpreter.step();
    expect(active(interpreter)).toBe('');
  });

  it('uključuje i poziv F1', () => {
    const interpreter = new Interpreter(decode('main{C F}f1{F}'), new World(line('S.B')));
    interpreter.step();
    expect(active(interpreter)).toBe('CALL:0');
  });
});
