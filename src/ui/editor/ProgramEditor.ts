import type { Block } from '../../engine/Block';
import { isContainer } from '../../engine/BlockType';
import type { Active } from '../../engine/Interpreter';
import { icon } from '../icons';
import { reducedMotion } from '../motion';
import { strings } from '../strings';
import { SHAPES } from './blockShape';
import { createBlockButton, createFace, setBlockColor } from './blockView';
import type { DragController } from './drag';
import type { EditorModel } from './EditorModel';

export interface EditorListener {
  /** Program se promijenio. */
  onChanged(): void;
  onSelectionChanged(): void;
  onConditionTap(block: Block): void;
  /** Korisnik je pokušao mijenjati program dok se izvodi. */
  onLockedTap(): void;
}

/** Mjesto na koje bi povučeni blok pao i crta koja ga pokazuje. */
export interface DropTarget {
  list: Block[];
  index: number;
  mark: HTMLElement;
  markClass: 'mark-top' | 'mark-bottom' | 'hot';
}

/** Elementi jednog nacrtanog bloka. */
interface BlockView {
  item: HTMLElement;
  /** Cijeli blok ili zaglavlje spremnika. */
  face: HTMLElement;
  /** Zadnji dio bloka: kod spremnika podnožje, inače isto što i face. */
  end: HTMLElement;
  button: HTMLButtonElement;
  /** Broj ponavljanja ili uvjet. */
  chip: HTMLButtonElement | null;
}

/** Koliko blizu ruba povučeni blok pokreće pomicanje programa. */
const SCROLL_EDGE = 56;
const SCROLL_STEP = 8;

/**
 * Radni stol na kojem se slaže program.
 *
 * Nakon svake promjene program (stablo blokova) se iznova pretvara u ugniježđene HTML liste.
 * Spremnici imaju zaglavlje, lijevi „kralježak”, tijelo s djecom i podnožje.
 */
export class ProgramEditor {
  readonly element = document.createElement('div');
  /** Dok se program izvodi, blokovi se ne mogu mijenjati. */
  locked = false;
  private readonly desk = document.createElement('div');
  private readonly model: EditorModel;
  private readonly drag: DragController;
  private readonly listener: EditorListener;

  private readonly views = new Map<number, BlockView>();
  private readonly placeholders = new Map<Block[], HTMLButtonElement>();
  /** Za svaki element: kamo pada blok ispušten na njegovu gornju ili donju polovicu. */
  private readonly targets = new Map<Element, (top: boolean) => DropTarget>();
  private marked: DropTarget | null = null;

  private activeId: number | null = null;
  private errorId: number | null = null;
  /** Spremnici koji se izvršavaju i njihov trenutni krug. */
  private rounds = new Map<number, number>();

  constructor(model: EditorModel, drag: DragController, listener: EditorListener) {
    this.model = model;
    this.drag = drag;
    this.listener = listener;
    this.element.className = 'editor';
    this.desk.className = 'desk';
    this.element.append(this.desk);
    this.desk.addEventListener('click', (e) => {
      if (e.target === this.desk && !this.locked) this.clearSelection();
    });
    this.desk.addEventListener('keydown', (e) => this.onKey(e));
    this.rebuild();
  }

  // ------------------------------------------------------------ gradnja

  /** Ponovno crta program. Fokus ostaje na označenom bloku ako je bio u editoru. */
  rebuild(): void {
    const hadFocus = this.desk.contains(document.activeElement);
    this.views.clear();
    this.placeholders.clear();
    this.targets.clear();
    this.marked = null;

    const { root } = this.model;
    if (root.length === 0) {
      const text = this.model.showsF1 ? strings.editorEmptyF1 : strings.editorEmpty;
      this.desk.replaceChildren(this.placeholder(root, text, 'placeholder big'));
    } else {
      this.desk.replaceChildren(this.renderList(root));
    }
    this.targets.set(this.desk, () => this.endOf(root));
    this.applyStates();
    if (hadFocus) this.focusSelection();
  }

  private renderList(list: Block[]): HTMLElement {
    const ol = document.createElement('ol');
    ol.className = 'blocks';
    ol.append(...list.map((block) => this.renderBlock(block, list)));
    return ol;
  }

  private renderBlock(block: Block, parent: Block[]): HTMLElement {
    const item = document.createElement('li');
    setBlockColor(item, block.type);
    const button = createBlockButton(block.type, strings.blocks[block.type]);
    button.classList.add('stop');

    const container = isContainer(block.type);
    const face = container
      ? createFace(SHAPES.header, 'header')
      : createFace(SHAPES.block, 'simple');
    const chip = container ? this.chip(block) : null;
    face.append(button);
    if (chip) face.append(chip);
    this.attach(face, block);
    item.append(face);

    const above = (): DropTarget => ({
      list: parent, index: parent.indexOf(block), mark: face, markClass: 'mark-top',
    });
    const below = (mark: HTMLElement): DropTarget => ({
      list: parent, index: parent.indexOf(block) + 1, mark, markClass: 'mark-bottom',
    });

    if (!container) {
      this.targets.set(face, (top) => (top ? above() : below(face)));
      this.views.set(block.id, { item, face, end: face, button, chip });
      return item;
    }

    this.targets.set(face, (top) => (top ? above() : startOf(block.body, face)));
    item.append(this.renderBody(block.body));

    let last = block.body;
    if (block.type === 'IFELSE') {
      const bar = createFace(SHAPES.else, 'else');
      bar.append(strings.else);
      this.attach(bar, block);
      this.targets.set(bar, (top) =>
        top
          ? { list: block.body, index: block.body.length, mark: bar, markClass: 'mark-top' }
          : startOf(block.elseBody, bar));
      item.append(bar, this.renderBody(block.elseBody));
      last = block.elseBody;
    }

    const footer = createFace(SHAPES.footer, 'footer');
    this.attach(footer, block);
    this.targets.set(footer, (top) =>
      top ? { list: last, index: last.length, mark: footer, markClass: 'mark-top' } : below(footer));
    item.append(footer);
    this.views.set(block.id, { item, face, end: footer, button, chip });
    return item;
  }

  /** Tijelo spremnika: obojeni kralježak lijevo, djeca desno. */
  private renderBody(list: Block[]): HTMLElement {
    const body = document.createElement('div');
    body.className = 'body';
    body.append(
      list.length > 0
        ? this.renderList(list)
        : this.placeholder(list, strings.placeholderInside, 'placeholder'),
    );
    this.targets.set(body, () => this.endOf(list));
    return body;
  }

  /** Isprekidani okvir za prazno mjesto u koje se mogu ubaciti blokovi. */
  private placeholder(list: Block[], text: string, className: string): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `${className} stop`;
    button.textContent = text;
    button.addEventListener('click', () => {
      if (this.locked) return this.listener.onLockedTap();
      this.model.selectList(list);
      this.selectionChanged();
    });
    this.placeholders.set(list, button);
    return button;
  }

  private chip(block: Block): HTMLButtonElement {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.addEventListener('click', () => {
      if (this.locked) return this.listener.onLockedTap();
      this.select(block);
      if (block.type === 'REPEAT') {
        block.cycleCount();
        this.applyStates();
        this.listener.onChanged();
      } else {
        this.listener.onConditionTap(block);
      }
    });
    return chip;
  }

  /** Dodir bilo gdje na dijelu bloka označava blok, a povlačenje ga premješta. */
  private attach(part: HTMLElement, block: Block): void {
    part.addEventListener('click', (e) => {
      if ((e.target as Element).closest('.chip')) return;
      if (this.locked) return this.listener.onLockedTap();
      this.select(block);
    });
    this.drag.attach(part, { block });
  }

  // ------------------------------------------------------------ odabir i tipkovnica

  private select(block: Block): void {
    this.model.select(block);
    this.selectionChanged();
  }

  clearSelection(): void {
    this.model.select(null);
    this.selectionChanged();
  }

  private selectionChanged(): void {
    this.applyStates();
    this.listener.onSelectionChanged();
  }

  private onKey(e: KeyboardEvent): void {
    const stop = (e.target as Element).closest<HTMLElement>('.stop');
    if (!stop) return;
    const delta = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : null;

    if (delta && !e.altKey) {
      const stops = [...this.desk.querySelectorAll<HTMLElement>('.stop')];
      const next = stops[stops.indexOf(stop) + delta];
      next?.focus();
      next?.click();
    } else if (delta || e.key === 'Delete' || e.key === 'Backspace') {
      stop.click(); // tipka vrijedi za blok na kojem je fokus
      if (delta) this.moveSelected(delta);
      else this.deleteSelected();
    } else {
      return;
    }
    e.preventDefault();
  }

  moveSelected(delta: 1 | -1): void {
    if (this.locked) return;
    this.model.moveSelected(delta);
    this.changed();
  }

  deleteSelected(): void {
    if (this.locked || !this.model.selectedBlock) return;
    this.model.delete(this.model.selectedBlock);
    this.changed();
  }

  /** Poziva se nakon svake promjene programa. */
  changed(): void {
    this.rebuild();
    this.listener.onChanged();
    this.listener.onSelectionChanged();
    this.scrollTo(this.selectedElement());
  }

  focusSelection(): void {
    const target = this.selectedElement() ?? this.desk.querySelector<HTMLElement>('.stop');
    target?.focus({ preventScroll: true });
  }

  private selectedElement(): HTMLElement | undefined {
    const { selectedBlock, selectedList } = this.model;
    if (selectedBlock) return this.views.get(selectedBlock.id)?.button;
    return selectedList ? this.placeholders.get(selectedList) : undefined;
  }

  // ------------------------------------------------------------ prikaz izvođenja

  /** Osvjetljava blok koji se upravo izvršava i spremnike oko njega. */
  showRun(active: Block | null, containers: Active[]): void {
    this.activeId = active?.id ?? null;
    this.rounds = new Map(containers.map((c) => [c.block.id, c.round]));
    this.applyStates();
    // Bez glatkog pomicanja jer je program pri brzini 3× brži od njega.
    if (active) this.scrollTo(this.views.get(active.id)?.button, false);
  }

  showError(block: Block): void {
    this.errorId = block.id;
    this.applyStates();
    this.scrollTo(this.views.get(block.id)?.button);
  }

  clearRun(): void {
    this.activeId = null;
    this.errorId = null;
    this.rounds.clear();
    this.applyStates();
  }

  /** Je li blok na otvorenoj kartici. */
  isVisible(block: Block): boolean {
    return this.views.has(block.id);
  }

  /** Usklađuje klase, natpise i redoslijed fokusa sa stanjem, bez ponovne gradnje. */
  private applyStates(): void {
    const { selectedBlock, selectedList } = this.model;
    for (const [id, { face, button, chip }] of this.views) {
      const selected = id === selectedBlock?.id;
      face.classList.toggle('selected', selected);
      face.classList.toggle('running', id === this.activeId || this.rounds.has(id));
      face.classList.toggle('error', id === this.errorId);
      button.setAttribute('aria-pressed', String(selected));
      if (chip) chip.tabIndex = selected ? 0 : -1;
    }
    for (const [list, button] of this.placeholders) {
      button.classList.toggle('selected', list === selectedList);
      button.setAttribute('aria-pressed', String(list === selectedList));
    }
    this.updateChips(this.model.root);

    // Tipkom Tab ulazi se samo na jedan blok, a dalje se ide strelicama.
    const stops = this.desk.querySelectorAll<HTMLElement>('.stop');
    const entry = this.selectedElement() ?? stops[0];
    for (const stop of stops) stop.tabIndex = stop === entry ? 0 : -1;
  }

  private updateChips(list: Block[]): void {
    for (const block of list) {
      const chip = this.views.get(block.id)?.chip;
      const text = this.chipText(block);
      const label = `${strings.blocks[block.type]} ${text}`;
      if (chip && chip.ariaLabel !== label) {
        chip.replaceChildren(text);
        if (block.type !== 'REPEAT') chip.append(icon('chevron-down'));
        chip.ariaLabel = label;
      }
      this.updateChips(block.body);
      this.updateChips(block.elseBody);
    }
  }

  private chipText(block: Block): string {
    if (block.type !== 'REPEAT') return strings.conds[block.cond].label;
    const round = this.rounds.get(block.id);
    return round ? strings.repeatRound(round, block.count) : strings.repeatTimes(block.count);
  }

  private scrollTo(element: HTMLElement | undefined, smooth = true): void {
    element?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: smooth && !reducedMotion() ? 'smooth' : 'auto',
    });
  }

  // ------------------------------------------------------------ mjesta za ispuštanje

  /** Kamo bi pao blok ispušten na zadanoj točki ekrana. */
  targetAt(x: number, y: number): DropTarget | null {
    let element = document.elementFromPoint(x, y);
    while (element && !this.targets.has(element)) element = element.parentElement;
    if (!element) return null;
    const box = element.getBoundingClientRect();
    return this.targets.get(element)!(y < box.top + box.height / 2);
  }

  showTarget(target: DropTarget | null): void {
    this.marked?.mark.classList.remove(this.marked.markClass);
    target?.mark.classList.add(target.markClass);
    this.marked = target;
  }

  setDragged(block: Block, dragged: boolean): void {
    this.views.get(block.id)?.item.classList.toggle('dragged', dragged);
  }

  /** Pomiče program dok se blok drži blizu gornjeg ili donjeg ruba. */
  autoScroll(x: number, y: number): void {
    const box = this.element.getBoundingClientRect();
    if (x < box.left || x > box.right || y < box.top || y > box.bottom) return;
    if (y < box.top + SCROLL_EDGE) this.element.scrollTop -= SCROLL_STEP;
    else if (y > box.bottom - SCROLL_EDGE) this.element.scrollTop += SCROLL_STEP;
  }

  private endOf(list: Block[]): DropTarget {
    const last = list.at(-1);
    return last
      ? { list, index: list.length, mark: this.views.get(last.id)!.end, markClass: 'mark-bottom' }
      : { list, index: 0, mark: this.placeholders.get(list)!, markClass: 'hot' };
  }
}

function startOf(list: Block[], mark: HTMLElement): DropTarget {
  return { list, index: 0, mark, markClass: 'mark-bottom' };
}
