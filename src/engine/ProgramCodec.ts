import { Block, MAX_REPEAT, MIN_REPEAT } from './Block';
import { parseCond } from './Cond';
import { Program } from './Program';

/**
 * Pretvara program u kratki tekst i natrag. Tako se program sprema.
 *
 * Primjer: main{F rep(3){F R} while(nobase){if(free){F}else{L}}}f1{P}
 *
 * F L R P C          naprijed, lijevo, desno, uzmi, pozovi F1
 * rep(N){...}        ponovi N puta
 * if(c){...}         ako
 * if(c){...}else{..} ako / inače
 * while(c){...}      dok
 */

// ------------------------------------------------------------ zapis

export function encode(program: Program): string {
  const f1 = program.f1.length > 0 ? 'f1' + writeList(program.f1) : '';
  return 'main' + writeList(program.main) + f1;
}

function writeList(list: Block[]): string {
  return '{' + list.map(writeBlock).join(' ') + '}';
}

function writeBlock(b: Block): string {
  switch (b.type) {
    case 'FORWARD': return 'F';
    case 'LEFT': return 'L';
    case 'RIGHT': return 'R';
    case 'PICK': return 'P';
    case 'CALL': return 'C';
    case 'REPEAT': return `rep(${b.count})` + writeList(b.body);
    case 'IF': return `if(${b.cond})` + writeList(b.body);
    case 'IFELSE': return `if(${b.cond})` + writeList(b.body) + 'else' + writeList(b.elseBody);
    case 'WHILE': return `while(${b.cond})` + writeList(b.body);
  }
}

// ------------------------------------------------------------ čitanje

/** Čita program iz teksta. Ako je zapis neispravan, baca grešku. */
export function decode(text: string): Program {
  const parser = new Parser(tokenize(text));
  const program = new Program();
  parser.expect('main');
  parser.list(program.main);
  if (parser.peek() === 'f1') {
    parser.next();
    parser.list(program.f1);
  }
  if (parser.peek() !== undefined) throw new Error('Višak teksta u programu');
  return program;
}

/** Dijeli tekst na dijelove: riječi (main, F, f1), brojeve i pojedine znakove. */
function tokenize(text: string): string[] {
  return text.match(/[a-z][a-z0-9]*|[0-9]+|\S/gi) ?? [];
}

/** Čita dijelove redom. Za svaki spremnik metoda block() poziva list(), a ona opet block(). */
class Parser {
  private readonly tokens: string[];
  private i = 0;

  constructor(tokens: string[]) {
    this.tokens = tokens;
  }

  peek(): string | undefined {
    return this.tokens[this.i];
  }

  next(): string {
    const token = this.peek();
    if (token === undefined) throw new Error('Program je prekratak');
    this.i++;
    return token;
  }

  expect(expected: string): void {
    const token = this.next();
    if (token !== expected) throw new Error(`Očekivano ${expected}, a pronađeno ${token}`);
  }

  list(into: Block[]): void {
    this.expect('{');
    while (this.peek() !== '}') into.push(this.block());
    this.expect('}');
  }

  private block(): Block {
    const token = this.next();
    switch (token) {
      case 'F': return new Block('FORWARD');
      case 'L': return new Block('LEFT');
      case 'R': return new Block('RIGHT');
      case 'P': return new Block('PICK');
      case 'C': return new Block('CALL');
      case 'rep': {
        const block = new Block('REPEAT');
        const count = Number(this.argument());
        if (!Number.isInteger(count)) throw new Error('Broj ponavljanja nije broj');
        block.count = Math.max(MIN_REPEAT, Math.min(MAX_REPEAT, count));
        this.list(block.body);
        return block;
      }
      case 'if': {
        const cond = parseCond(this.argument());
        // Tek nakon tijela znamo postoji li "else", dakle i koja je vrsta bloka.
        const body: Block[] = [];
        this.list(body);
        const hasElse = this.peek() === 'else';
        const block = new Block(hasElse ? 'IFELSE' : 'IF');
        block.cond = cond;
        block.body.push(...body);
        if (hasElse) {
          this.next();
          this.list(block.elseBody);
        }
        return block;
      }
      case 'while': {
        const block = new Block('WHILE');
        block.cond = parseCond(this.argument());
        this.list(block.body);
        return block;
      }
      default:
        throw new Error(`Nepoznat blok: ${token}`);
    }
  }

  /** Tekst u zagradama: (3) ili (free). */
  private argument(): string {
    this.expect('(');
    const value = this.next();
    this.expect(')');
    return value;
  }
}
