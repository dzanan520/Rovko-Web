import type { Block } from '../../engine/Block';
import type { BlockType } from '../../engine/BlockType';
import type { Active } from '../../engine/Interpreter';
import type { Level } from '../../engine/Level';
import type { Program } from '../../engine/Program';
import { icon } from '../icons';
import { reducedMotion } from '../motion';
import { strings } from '../strings';
import { SHAPES } from './blockShape';
import { createBlockButton, createFace, PALETTE_ORDER, paletteLabel, setBlockColor } from './blockView';
import { showConditionDialog } from './ConditionDialog';
import { DragController, type DragHost, type Payload } from './drag';
import { EditorModel } from './EditorModel';
import { type EditorListener, ProgramEditor } from './ProgramEditor';

const HINT_MS = 3600;

/** Donji (na računalu desni) dio igre: kartice, brojač, program i traka s blokovima. */
export class EditorPanel implements EditorListener, DragHost {
  readonly element = document.createElement('section');
  private readonly model: EditorModel;
  private readonly editor: ProgramEditor;
  private readonly drag: DragController;
  private readonly program: Program;
  private readonly onProgramChanged: () => void;

  private readonly tabMain = textButton(strings.tabMain, 'tab', () => this.showTab(false));
  private readonly tabF1 = textButton(strings.tabF1, 'tab', () => this.showTab(true));
  private readonly counter = document.createElement('p');
  private readonly tools = document.createElement('div');
  private readonly clearButton = textButton(strings.clear, 'chip-button', () => this.onClear());
  private readonly hintText = document.createElement('p');
  private readonly palette = document.createElement('div');
  private hintTimer = 0;
  private clearArmed = false;

  constructor(level: Level, program: Program, onProgramChanged: () => void) {
    this.program = program;
    this.onProgramChanged = onProgramChanged;
    this.model = new EditorModel(program, level.maxBlocks);
    this.element.className = 'editor-panel';
    this.drag = new DragController(this.element, this);
    this.editor = new ProgramEditor(this.model, this.drag, this);

    this.element.append(
      this.buildToolbar(level), this.hintText, this.editor.element, this.buildPalette(level),
    );
    this.updateTabs();
    this.updateCounter();
    this.onSelectionChanged();
  }

  // ------------------------------------------------------------ gradnja

  private buildToolbar(level: Level): HTMLElement {
    const bar = document.createElement('div');
    bar.className = 'editor-bar';
    const tabs = document.createElement('div');
    tabs.className = 'tabs';
    tabs.hidden = !level.f1;
    tabs.append(this.tabMain, this.tabF1);

    this.counter.className = 'counter';
    this.tools.className = 'tools';
    this.tools.append(
      iconButton('up', strings.moveUp, () => this.editor.moveSelected(-1)),
      iconButton('down', strings.moveDown, () => this.editor.moveSelected(1)),
      iconButton('delete', strings.deleteBlock, () => this.editor.deleteSelected()),
    );
    this.tools.lastElementChild!.classList.add('danger');

    // Čitač ekrana sam pročita poruku kad se tekst promijeni.
    this.hintText.className = 'hint';
    this.hintText.setAttribute('role', 'status');
    bar.append(tabs, this.counter, this.tools, this.clearButton);
    return bar;
  }

  private buildPalette(level: Level): HTMLElement {
    this.palette.className = 'palette';
    const blocks = document.createElement('div');
    blocks.className = 'palette-blocks';
    blocks.setAttribute('role', 'group');
    blocks.ariaLabel = strings.blocksTitle;
    for (const type of PALETTE_ORDER) {
      if (!level.allowed.has(type)) continue;
      const face = createFace(SHAPES.block, 'palette-block');
      setBlockColor(face, type);
      const button = createBlockButton(type, paletteLabel(type));
      button.addEventListener('click', () => this.insert(type));
      face.append(button);
      this.drag.attach(face, { type });
      blocks.append(face);
    }
    const trash = document.createElement('div');
    trash.className = 'trash';
    trash.append(icon('delete'), strings.trashLabel);
    this.palette.append(blocks, trash);
    return this.palette;
  }

  // ------------------------------------------------------------ izvođenje programa

  setLocked(locked: boolean): void {
    this.editor.locked = locked;
  }

  /** Osvjetljava blok koji se izvršava i po potrebi otvara karticu na kojoj je. */
  showRun(active: Block | null, containers: Active[]): void {
    if (active && !this.editor.isVisible(active)) this.showTab(this.program.isInF1(active));
    this.editor.showRun(active, containers);
  }

  showError(block: Block): void {
    this.editor.showError(block);
  }

  clearRun(): void {
    this.editor.clearRun();
  }

  clearSelection(): void {
    this.editor.clearSelection();
  }

  /** Kratka poruka iznad programa. */
  hint(text: string): void {
    this.clearArmed = false;
    this.hintText.textContent = text;
    clearTimeout(this.hintTimer);
    this.hintTimer = window.setTimeout(() => this.clearHint(), HINT_MS);
  }

  private clearHint(): void {
    this.hintText.textContent = '';
    this.clearArmed = false;
  }

  // ------------------------------------------------------------ radnje

  private showTab(f1: boolean): void {
    this.model.showTab(f1);
    this.updateTabs();
    this.editor.rebuild();
    this.onSelectionChanged();
  }

  private insert(type: BlockType): void {
    if (this.editor.locked) this.onLockedTap();
    else if (this.model.insert(type)) this.editor.changed();
    else this.showLimit();
  }

  /** Briše karticu tek na drugi dodir, da se program ne izgubi slučajno. */
  private onClear(): void {
    if (this.editor.locked) return this.onLockedTap();
    if (this.model.root.length === 0) return;
    if (!this.clearArmed) {
      this.hint(strings.hintClearConfirm);
      this.clearArmed = true;
      return;
    }
    this.clearHint();
    this.model.clear();
    this.editor.changed();
  }

  private showLimit(): void {
    this.hint(strings.hintLimit(this.model.maxBlocks));
    if (reducedMotion()) return;
    const shake = [0, 14, -12, 8, -5, 0].map((x) => ({ transform: `translateX(${x}px)` }));
    this.counter.animate(shake, 380);
  }

  private updateTabs(): void {
    this.tabMain.setAttribute('aria-pressed', String(!this.model.showsF1));
    this.tabF1.setAttribute('aria-pressed', String(this.model.showsF1));
  }

  private updateCounter(): void {
    const n = this.program.countBlocks();
    this.counter.textContent = strings.blocksCount(n, this.model.maxBlocks);
    this.counter.classList.toggle('full', n >= this.model.maxBlocks);
  }

  // ------------------------------------------------------------ EditorListener

  onChanged(): void {
    this.updateCounter();
    this.clearArmed = false;
    this.onProgramChanged();
  }

  onSelectionChanged(): void {
    const selected = this.model.selectedBlock !== null;
    // Gumb koji nestaje ne smije odnijeti fokus sa sobom.
    const focused = document.activeElement;
    if (selected ? focused === this.clearButton : this.tools.contains(focused)) {
      this.editor.focusSelection();
    }
    this.tools.hidden = !selected;
    this.clearButton.hidden = selected;
  }

  onConditionTap(block: Block): void {
    showConditionDialog(block, (cond) => {
      block.cond = cond;
      this.editor.changed();
      this.editor.focusSelection();
    });
  }

  onLockedTap(): void {
    this.hint(strings.hintRunning);
  }

  // ------------------------------------------------------------ DragHost

  canDrag(): boolean {
    return !this.editor.locked;
  }

  onDragStart(payload: Payload): void {
    if (!('block' in payload)) return;
    this.editor.setDragged(payload.block, true);
    this.palette.classList.add('deleting');
  }

  onDragOver(payload: Payload, x: number, y: number): void {
    this.editor.autoScroll(x, y);
    const target = this.editor.targetAt(x, y);
    // Blok ne može ući sam u sebe.
    const allowed = target && !('block' in payload && payload.block.owns(target.list));
    this.editor.showTarget(allowed ? target : null);
  }

  onDrop(payload: Payload, x: number, y: number): void {
    const target = this.editor.targetAt(x, y);
    const onPalette = this.palette.contains(document.elementFromPoint(x, y));
    if ('block' in payload) {
      if (onPalette) this.model.delete(payload.block);
      else if (target) this.model.dropExisting(payload.block, target.list, target.index);
      else return;
    } else {
      if (!target) return;
      if (!this.model.dropNew(payload.type, target.list, target.index)) return this.showLimit();
    }
    this.editor.changed();
  }

  onDragEnd(payload: Payload): void {
    this.editor.showTarget(null);
    this.palette.classList.remove('deleting');
    if ('block' in payload) this.editor.setDragged(payload.block, false);
  }
}

function textButton(label: string, className: string, onClick: () => void): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
}

function iconButton(name: string, label: string, onClick: () => void): HTMLButtonElement {
  const button = textButton('', 'icon-button', onClick);
  button.ariaLabel = label;
  button.title = label;
  button.append(icon(name));
  return button;
}
