import type { Block } from './Block';
import { isAction } from './BlockType';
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
 * Zato izvođenje može stati nakon svake akcije i poslije nastaviti točno ondje gdje je stalo.
 * Objašnjenje i pravila: docs/interpreter.md. Testovi: tests/interpreter.test.ts.
 */
export class Interpreter {
  private readonly program: Program;
  private readonly world: World;
  /** Zadnji okvir u nizu je vrh stoga: lista koja se upravo izvršava. */
  private readonly stack: Frame[] = [];
  /** Ishod kojim je program završio ili null dok još traje. */
  private finished: Outcome | null = null;
  /** Broj kontrolnih provjera od zadnje akcije. */
  private idle = 0;

  constructor(program: Program, world: World) {
    this.program = program;
    this.world = world;
    this.push(program.main, null);
  }

  /** Je li program završio (pobjedom, greškom ili zato što je došao do kraja). */
  isFinished(): boolean {
    return this.finished !== null;
  }

  /**
   * Izvršava program do sljedeće akcije (ili do kraja) i vraća što se dogodilo.
   * Kontrolni blokovi (Ponovi, Ako, Dok, F1) ne troše korake.
   */
  step(): Step {
    if (this.finished) return { block: null, outcome: this.finished };

    while (this.stack.length > 0) {
      const frame = this.stack[this.stack.length - 1];
      const atEnd = frame.pc >= frame.list.length;

      if (!atEnd) {
        // pc se pomiče prije izvršavanja, pa nakon povratka iz spremnika pokazuje na blok iza njega.
        const block = frame.list[frame.pc++];
        if (isAction(block.type)) {
          this.idle = 0;
          return this.result(block, this.world.act(block.type));
        }
        const error = this.enter(block);
        if (error) return this.result(block, error);
      } else if (this.nextRound(frame)) {
        if (this.tooIdle()) return this.result(frame.owner, 'LOOP');
        frame.pc = 0;
      } else {
        this.stack.pop();
      }
    }
    return this.result(null, 'END');
  }

  /** Spremnici koji se trenutno izvršavaju, od vanjskog prema unutarnjem. */
  activeContainers(): Active[] {
    return this.stack.flatMap(({ owner, remaining }) => {
      if (!owner) return [];
      return [{ block: owner, round: owner.type === 'REPEAT' ? owner.count - remaining + 1 : 0 }];
    });
  }

  /** Ulazi u spremnik ili u F1: na stog stavlja novi okvir. Vraća grešku ili null. */
  private enter(block: Block): Outcome | null {
    if (this.tooIdle()) return 'LOOP';
    switch (block.type) {
      case 'REPEAT':
        this.push(block.body, block, block.count);
        break;
      case 'IF':
      case 'IFELSE':
        // Blok Ako nema granu „inače”, pa mu je elseBody uvijek prazan.
        this.push(this.world.test(block.cond) ? block.body : block.elseBody, block);
        break;
      case 'WHILE':
        if (this.world.test(block.cond)) this.push(block.body, block);
        break;
      case 'CALL':
        // Dubina je broj poziva F1 koji još nisu završili.
        if (this.stack.filter((f) => f.owner?.type === 'CALL').length >= MAX_DEPTH) return 'DEPTH';
        this.push(this.program.f1, block);
        break;
    }
    return null;
  }

  /** Lista je izvršena do kraja. Počinje li petlja kojoj pripada novi krug? */
  private nextRound(frame: Frame): boolean {
    const { owner } = frame;
    if (owner?.type === 'REPEAT') return --frame.remaining > 0;
    if (owner?.type === 'WHILE') return this.world.test(owner.cond);
    return false;
  }

  private push(list: Block[], owner: Block | null, remaining = 0): void {
    this.stack.push({ list, owner, pc: 0, remaining });
  }

  /** Broji provjeru bez akcije. Previše njih zaredom znači da se program vrti u krug. */
  private tooIdle(): boolean {
    return ++this.idle > MAX_IDLE;
  }

  /** Sve osim OK završava program. */
  private result(block: Block | null, outcome: Outcome): Step {
    if (outcome !== 'OK') this.finished = outcome;
    return { block, outcome };
  }
}
