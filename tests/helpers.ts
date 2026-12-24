import { BLOCK_TYPES } from '../src/engine/BlockType';
import { Interpreter, type Step } from '../src/engine/Interpreter';
import { Level } from '../src/engine/Level';
import { decode } from '../src/engine/ProgramCodec';
import { World } from '../src/engine/World';

/** Mala karta za test. Rovko na početku gleda prema istoku (desno). */
export function line(...map: string[]): Level {
  return new Level({
    id: 0,
    chapter: 0,
    title: 'test',
    brief: '',
    map,
    dir: 'E',
    maxBlocks: 99,
    parBlocks: 1,
    parSteps: 1,
    allowed: [...BLOCK_TYPES],
    f1: true,
  });
}

/** Izvršava program do kraja i vraća zadnji korak te stanje svijeta. */
export function run(level: Level, code: string): { last: Step; world: World; interpreter: Interpreter } {
  const world = new World(level);
  const interpreter = new Interpreter(decode(code), world);
  // Baterija zaustavlja svaki program nakon 300 koraka, pa ispravan interpreter
  // nikad ne treba 1000 poziva. Granica čuva test od beskonačnog vrćenja.
  for (let i = 0; i < 1000; i++) {
    const last = interpreter.step();
    if (last.outcome !== 'OK') return { last, world, interpreter };
  }
  throw new Error('Program se ne zaustavlja: step() je 1000 puta vratio OK');
}
