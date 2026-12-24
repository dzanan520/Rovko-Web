import type { Settings } from '../data/Repository';
import { isAction } from '../engine/BlockType';
import { type Active, Interpreter, type Step } from '../engine/Interpreter';
import type { Program } from '../engine/Program';
import type { World } from '../engine/World';
import type { MapView } from './map/MapView';

/** Trajanje jednog koraka i stanke nakon njega u milisekundama, za svaku brzinu. */
const STEP_MS = { 1: 480, 2: 260, 3: 130 };
const GAP_MS = { 1: 90, 2: 50, 3: 25 };

export interface RunnerListener {
  /** Interpreter je izvršio korak, a animacija tek počinje. */
  onStep(step: Step, containers: Active[]): void;
  /** Program je završio: pobjedom, greškom ili zato što više nema blokova. */
  onEnd(step: Step, world: World): void;
}

/**
 * Vodi izvođenje programa: traži od interpretera korak po korak, a svaki sljedeći
 * tek kad karta završi animaciju prethodnog.
 */
export class ProgramRunner {
  private readonly map: MapView;
  private readonly settings: Settings;
  private readonly listener: RunnerListener;
  private interpreter: Interpreter | null = null;
  private world: World | null = null;
  /** true: izvodi se bez prekida. false: čeka gumb Korak. */
  private auto = false;
  private animating = false;
  private timer = 0;

  constructor(map: MapView, settings: Settings, listener: RunnerListener) {
    this.map = map;
    this.settings = settings;
    this.listener = listener;
  }

  /** Je li program pokrenut (izvodi se ili čeka sljedeći korak). */
  get active(): boolean {
    return this.interpreter !== null;
  }

  /** Izvodi li se program bez prekida. */
  get running(): boolean {
    return this.active && this.auto;
  }

  /** Priprema izvođenje od početka. Prvi korak počinje tek s run() ili step(). */
  start(program: Program, world: World): void {
    this.world = world;
    this.interpreter = new Interpreter(program, world);
  }

  run(): void {
    this.auto = true;
    if (!this.animating) this.next();
  }

  /** Izvršava jedan korak, a ako se program izvodi, samo ga zaustavlja na mjestu. */
  step(): void {
    const pause = this.auto;
    this.auto = false;
    clearTimeout(this.timer);
    if (!pause && !this.animating) this.next();
  }

  stop(): void {
    clearTimeout(this.timer);
    this.map.cancel();
    this.interpreter = null;
    this.auto = false;
    this.animating = false;
  }

  private next(): void {
    const { interpreter, world } = this;
    if (!interpreter || !world) return;
    const step = interpreter.step();
    this.listener.onStep(step, interpreter.activeContainers());

    const action = step.block?.type;
    if (!action || !isAction(action)) {
      this.end(step, world);
      return;
    }
    this.animating = true;
    const { speed } = this.settings;
    this.map.play(action, step.outcome, world, STEP_MS[speed], () => {
      this.animating = false;
      if (step.outcome !== 'OK') this.end(step, world);
      else if (this.auto) this.timer = window.setTimeout(() => this.next(), GAP_MS[speed]);
    });
  }

  private end(step: Step, world: World): void {
    this.interpreter = null;
    this.auto = false;
    this.listener.onEnd(step, world);
  }
}
