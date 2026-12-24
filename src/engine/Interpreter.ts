import type { Block } from './Block';
import type { Outcome } from './Outcome';
import type { Program } from './Program';
import type { World } from './World';

/** Koliko se kontrolnih provjera smije dogoditi zaredom bez ijedne akcije. */
export const MAX_IDLE = 2000;
/** Koliko duboko F1 smije pozivati samu sebe. */
export const MAX_DEPTH = 40;

/** Rezultat jednog poziva step(). */
export interface Step {
  /** Izvršena akcija ili blok koji je uzrokovao grešku. Na kraju programa je null. */
  block: Block | null;
  outcome: Outcome;
}

/** Spremnik koji se upravo izvršava (za prikaz u editoru). */
export interface Active {
  block: Block;
  /** Za Ponovi: koji je krug (1..count). Za ostale 0. */
  round: number;
}

/** Jedan okvir na stogu: lista koja se izvršava i mjesto na kojem smo stali. */
export interface Frame {
  list: Block[];
  /** Spremnik ili poziv F1 kojem lista pripada. Za glavni program je null. */
  owner: Block | null;
  /** Indeks sljedećeg bloka u listi. */
  pc: number;
  /** Za Ponovi: koliko je krugova još ostalo, računajući i trenutni. */
  remaining: number;
}

/**
 * Izvršava program korak po korak, s vlastitim stogom okvira umjesto rekurzije.
 * Objašnjenje i pravila: docs/interpreter.md. Testovi: tests/interpreter.test.ts.
 */
export class Interpreter {
  private readonly program: Program;
  private readonly world: World;

  constructor(program: Program, world: World) {
    this.program = program;
    this.world = world;
  }

  /** Je li program završio (pobjedom, greškom ili zato što je došao do kraja). */
  isFinished(): boolean {
    throw new Error('Interpreter.isFinished() još nije napisan');
  }

  /**
   * Izvršava program do sljedeće akcije (ili do kraja) i vraća što se dogodilo.
   * Kontrolni blokovi (Ponovi, Ako, Dok, F1) ne troše korake.
   */
  step(): Step {
    throw new Error('Interpreter.step() još nije napisan');
  }

  /** Spremnici koji se trenutno izvršavaju, od vanjskog prema unutarnjem. */
  activeContainers(): Active[] {
    throw new Error('Interpreter.activeContainers() još nije napisan');
  }
}
