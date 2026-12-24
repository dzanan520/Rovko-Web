import type { ActionType } from './BlockType';
import type { Cond } from './Cond';
import { DELTA, type Dir, turnLeft, turnRight } from './Dir';
import { type Level, TILE } from './Level';
import type { Outcome } from './Outcome';

export const MAX_STEPS = 300;

/** Stanje misije dok se program izvršava: gdje je Rovko i koji su uzorci ostali. */
export class World {
  readonly level: Level;
  x: number;
  y: number;
  dir: Dir;
  steps = 0;
  samplesLeft: number;
  /** Polje u koje je Rovko pokušao ući kad je udario (za animaciju). */
  hitX = -1;
  hitY = -1;
  private readonly samples: boolean[][] = [];

  constructor(level: Level) {
    this.level = level;
    this.x = level.startX;
    this.y = level.startY;
    this.dir = level.startDir;
    this.samplesLeft = level.sampleCount;
    for (let y = 0; y < level.height; y++) {
      this.samples[y] = [];
      for (let x = 0; x < level.width; x++) {
        this.samples[y][x] = level.tile(x, y) === TILE.SAMPLE;
      }
    }
  }

  hasSample(x: number, y: number): boolean {
    return this.level.inside(x, y) && this.samples[y][x];
  }

  atBase(): boolean {
    return this.x === this.level.baseX && this.y === this.level.baseY;
  }

  /** Može li Rovko sigurno voziti u smjeru dir (nema ruba, stijene ni kratera). */
  isFree(dir: Dir): boolean {
    // Izvan karte tile() vraća stijenu, pa rub ne treba posebno provjeravati.
    const tile = this.level.tile(this.x + DELTA[dir].dx, this.y + DELTA[dir].dy);
    return tile !== TILE.ROCK && tile !== TILE.CRATER;
  }

  test(cond: Cond): boolean {
    switch (cond) {
      case 'free': return this.isFree(this.dir);
      case 'blocked': return !this.isFree(this.dir);
      case 'left': return this.isFree(turnLeft(this.dir));
      case 'right': return this.isFree(turnRight(this.dir));
      case 'mark': return this.level.tile(this.x, this.y) === TILE.MARK;
      case 'sample': return this.hasSample(this.x, this.y);
      case 'nobase': return !this.atBase();
    }
  }

  /** Izvršava jednu akciju i javlja ishod. */
  act(action: ActionType): Outcome {
    this.steps++;
    if (this.steps > MAX_STEPS) return 'BATTERY';
    switch (action) {
      case 'FORWARD': {
        const nx = this.x + DELTA[this.dir].dx;
        const ny = this.y + DELTA[this.dir].dy;
        const tile = this.level.tile(nx, ny);
        if (tile === TILE.ROCK) {
          this.hitX = nx;
          this.hitY = ny;
          return this.level.inside(nx, ny) ? 'CRASH_ROCK' : 'CRASH_EDGE';
        }
        this.x = nx;
        this.y = ny;
        if (tile === TILE.CRATER) return 'FELL';
        break;
      }
      case 'LEFT':
        this.dir = turnLeft(this.dir);
        break;
      case 'RIGHT':
        this.dir = turnRight(this.dir);
        break;
      case 'PICK':
        if (!this.hasSample(this.x, this.y)) return 'NO_SAMPLE';
        this.samples[this.y][this.x] = false;
        this.samplesLeft--;
        break;
    }
    return this.atBase() && this.samplesLeft === 0 ? 'WIN' : 'OK';
  }
}
