import type { Active, Step } from '../../engine/Interpreter';
import type { Level } from '../../engine/Level';
import { Program } from '../../engine/Program';
import { decode, encode } from '../../engine/ProgramCodec';
import { countStars } from '../../engine/stars';
import { World } from '../../engine/World';
import type { App } from '../App';
import { box, iconButton, setButton, textButton, textElement } from '../controls';
import { EditorPanel } from '../editor/EditorPanel';
import { MapView } from '../map/MapView';
import { ProgramRunner, type RunnerListener } from '../ProgramRunner';
import { showResultDialog } from '../ResultDialog';
import { playSound } from '../sound';
import { failMessage, strings } from '../strings';
import { PATHS, type Screen, screenHeading } from './Screen';

/** Stanka prije ploče s rezultatom, da se vidi proslava na karti. */
const RESULT_DELAY_MS = 1000;

/** Ekran misije: karta, upravljanje izvođenjem i editor programa. */
export class GameScreen implements Screen, RunnerListener {
  readonly element: HTMLElement;
  readonly title: string;
  private readonly app: App;
  private readonly level: Level;
  private readonly program: Program;
  private readonly map: MapView;
  private readonly editor: EditorPanel;
  private readonly runner: ProgramRunner;

  private readonly runButton = textButton(strings.run, 'primary', () => this.onRun(), 'play');
  private readonly speedButton = textButton('', 'icon-button speed', () => this.onSpeed());
  private readonly brief: HTMLElement;
  private readonly failText = textElement('p', '');
  private readonly failBanner: HTMLElement;
  /** Karta više ne prikazuje početno stanje misije. */
  private mapDirty = false;
  private resultTimer = 0;
  private resultDialog: HTMLDialogElement | null = null;

  constructor(app: App, level: Level, savedProgram: string | null) {
    this.app = app;
    this.level = level;
    this.title = `${level.title} - ${strings.appName}`;
    this.program = loadProgram(savedProgram);
    this.map = new MapView(new World(level));
    this.runner = new ProgramRunner(this.map, app.settings, this);
    this.editor = new EditorPanel(level, this.program, () => this.onProgramChanged());

    this.brief = textElement('p', 'brief', level.brief);
    const reset = () => {
      playSound('tap');
      this.stop();
    };
    this.failText.setAttribute('role', 'alert'); // čitač ekrana odmah čita poruku
    this.failBanner = box('fail', this.failText, textButton(strings.retry, 'fail-button', reset));
    this.failBanner.hidden = true;

    this.element = box('game',
      box('game-side',
        box('top-bar',
          iconButton('back', strings.back, () => app.back(PATHS.levels)),
          box('mission-title',
            textElement('p', 'small', strings.missionNumber(level.id)),
            screenHeading(level.title, 'subheading')),
          app.createSoundButton()),
        box('message', this.brief, this.failBanner),
        this.map.element,
        box('game-controls',
          this.runButton,
          textButton(strings.step, 'ghost', () => this.onStepButton(), 'step'),
          iconButton('reset', strings.reset, reset),
          this.speedButton)),
      this.editor.element);
    this.updateControls();
  }

  destroy(): void {
    this.runner.stop();
    clearTimeout(this.resultTimer);
    this.resultDialog?.remove();
  }

  // ------------------------------------------------------------ gumbi

  private onRun(): void {
    playSound('tap', 0.5);
    if (this.runner.running) {
      this.stop();
      return;
    }
    if (!this.runner.active && !this.start()) return;
    this.runner.run();
    this.updateControls();
  }

  private onStepButton(): void {
    playSound('tap', 0.5);
    if (!this.runner.active && !this.start()) return;
    this.runner.step();
    this.updateControls();
  }

  private onSpeed(): void {
    const { speed } = this.app.settings;
    this.app.changeSettings({ speed: speed === 3 ? 1 : speed === 2 ? 3 : 2 });
    this.updateControls();
    playSound('tap');
  }

  /** Priprema novo izvođenje. Vraća false ako se nema što izvesti. */
  private start(): boolean {
    if (this.program.main.length === 0) {
      this.editor.hint(strings.hintEmptyProgram);
      playSound('error');
      return false;
    }
    this.stop();
    const f1Missing = this.program.uses('CALL') && this.program.f1.length === 0;
    this.editor.hint(f1Missing ? strings.hintF1Empty : ''); // ranija poruka više ne vrijedi
    this.editor.clearSelection();
    this.editor.setLocked(true);
    this.mapDirty = true;
    const world = new World(this.level);
    this.map.reset(world);
    this.runner.start(this.program, world);
    return true;
  }

  /** Zaustavlja izvođenje i vraća Rovka na početak. */
  private stop(): void {
    this.runner.stop();
    clearTimeout(this.resultTimer);
    this.editor.setLocked(false);
    this.editor.clearRun();
    this.map.reset(new World(this.level));
    this.mapDirty = false;
    this.showFail(null);
    this.updateControls();
  }

  private updateControls(): void {
    const { running } = this.runner;
    setButton(this.runButton, running ? strings.stop : strings.run, running ? 'stop' : 'play');
    const { speed } = this.app.settings;
    this.speedButton.textContent = strings.speedValue(speed);
    this.speedButton.ariaLabel = strings.speed(speed);
    this.speedButton.title = strings.speed(speed);
  }

  // ------------------------------------------------------------ RunnerListener

  onStep(step: Step, containers: Active[]): void {
    this.editor.showRun(step.block, containers);
    playStepSound(step);
  }

  onEnd(step: Step, world: World): void {
    this.editor.setLocked(false);
    this.editor.clearRun();
    if (step.outcome === 'WIN') {
      this.onWin(world.steps);
    } else {
      if (step.block) this.editor.showError(step.block);
      this.showFail(failMessage(step.outcome, world.samplesLeft));
    }
    this.updateControls();
  }

  private onWin(steps: number): void {
    const { app, level } = this;
    const blocks = this.program.countBlocks();
    const stars = countStars(level, blocks, steps);
    void app.repository.recordWin(level.id, stars, blocks, steps);
    playSound('win');
    const next = app.pack.levels[app.pack.levels.indexOf(level) + 1];
    this.resultTimer = window.setTimeout(() => {
      this.resultDialog = showResultDialog(
        { level, last: !next, stars, blocks, steps },
        // Tipka Natrag iz sljedeće misije vodi na popis, a ne na ovu misiju.
        () => (next ? app.replace(PATHS.level(next.id)) : app.back(PATHS.levels)),
        () => this.stop(),
      );
    }, RESULT_DELAY_MS);
  }

  // ------------------------------------------------------------ program i poruke

  private onProgramChanged(): void {
    void this.app.repository.saveProgram(this.level.id, encode(this.program));
    // Nakon izmjene stari rezultat više ne vrijedi, pa se Rovko vraća na početak.
    if (this.mapDirty) this.stop();
  }

  /** Poruka o grešci dolazi na mjesto opisa misije. */
  private showFail(message: string | null): void {
    this.failBanner.hidden = message === null;
    this.failText.textContent = message;
    this.brief.style.visibility = message === null ? '' : 'hidden';
  }
}

function loadProgram(saved: string | null): Program {
  if (saved === null) return new Program();
  try {
    return decode(saved);
  } catch {
    return new Program(); // spremljeni program je oštećen, kreće se ispočetka
  }
}

function playStepSound({ block, outcome }: Step): void {
  switch (outcome) {
    case 'CRASH_ROCK':
    case 'CRASH_EDGE':
    case 'FELL':
      playSound('crash');
      return;
    case 'NO_SAMPLE':
    case 'BATTERY':
    case 'LOOP':
    case 'DEPTH':
    case 'END':
      playSound('error');
      return;
  }
  switch (block?.type) {
    case 'FORWARD': playSound('move', 0.7); break;
    case 'LEFT':
    case 'RIGHT': playSound('turn', 0.6); break;
    case 'PICK': playSound('pick'); break;
  }
}
