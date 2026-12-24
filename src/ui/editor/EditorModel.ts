import { Block } from '../../engine/Block';
import { type BlockType, isContainer } from '../../engine/BlockType';
import type { Program } from '../../engine/Program';

/**
 * Stanje editora i sve promjene programa. Ne zna ništa o DOM-u, pa se može testirati.
 *
 * Odabran je ili jedan blok (novi blok ide ispod njega) ili prazna lista (novi blok ide
 * u nju) ili ništa (novi blok ide na kraj programa).
 */
export class EditorModel {
  readonly program: Program;
  readonly maxBlocks: number;
  showsF1 = false;
  selectedBlock: Block | null = null;
  selectedList: Block[] | null = null;

  constructor(program: Program, maxBlocks: number) {
    this.program = program;
    this.maxBlocks = maxBlocks;
  }

  /** Lista otvorene kartice. */
  get root(): Block[] {
    return this.showsF1 ? this.program.f1 : this.program.main;
  }

  // ------------------------------------------------------------ odabir

  showTab(f1: boolean): void {
    if (this.showsF1 === f1) return;
    this.showsF1 = f1;
    this.select(null);
  }

  select(block: Block | null): void {
    this.selectedBlock = block;
    this.selectedList = null;
  }

  selectList(list: Block[]): void {
    this.selectedBlock = null;
    this.selectedList = list;
  }

  // ------------------------------------------------------------ dodavanje

  /** Dodaje blok ispod označenog. Vraća false ako je dosegnut najveći broj blokova. */
  insert(type: BlockType): boolean {
    if (this.selectedList) return this.addNew(type, this.selectedList, 0);
    const parent = this.selectedBlock && this.program.parentOf(this.selectedBlock);
    if (parent) return this.addNew(type, parent, parent.indexOf(this.selectedBlock!) + 1);
    return this.addNew(type, this.root, this.root.length);
  }

  private addNew(type: BlockType, list: Block[], index: number): boolean {
    if (!this.dropNew(type, list, index)) return false;
    // Nakon spremnika sljedeći blok ide u njega.
    if (isContainer(type)) this.selectList(this.selectedBlock!.body);
    return true;
  }

  /** Dodaje blok na točno mjesto. Vraća false ako je dosegnut najveći broj blokova. */
  dropNew(type: BlockType, list: Block[], index: number): boolean {
    if (this.program.countBlocks() >= this.maxBlocks) return false;
    const block = new Block(type);
    list.splice(index, 0, block);
    this.select(block);
    return true;
  }

  // ------------------------------------------------------------ premještanje i brisanje

  /** Premješta povučeni blok na mjesto index u listi. */
  dropExisting(block: Block, list: Block[], index: number): void {
    if (block.owns(list)) return; // blok ne može ući sam u sebe
    const from = this.program.parentOf(block);
    if (!from) return;
    const old = from.indexOf(block);
    from.splice(old, 1);
    // Kad se blok makne, sve iza njega u istoj listi pomakne se za jedno mjesto.
    if (from === list && old < index) index--;
    list.splice(index, 0, block);
    this.select(block);
  }

  /**
   * Pomiče označeni blok za jedno mjesto gore (-1) ili dolje (1), kao da ide kroz
   * napisan program red po red: na spremnik ne preskače, nego ulazi u njega.
   */
  moveSelected(delta: 1 | -1): void {
    const block = this.selectedBlock;
    const list = block && this.program.parentOf(block);
    if (!block || !list) return;
    const place = this.nextPlace(list, list.indexOf(block), delta);
    if (!place) return;
    list.splice(list.indexOf(block), 1);
    place.list.splice(place.index, 0, block);
  }

  /** Mjesto na koje blok prelazi. Indeks vrijedi nakon što se blok makne sa starog mjesta. */
  private nextPlace(list: Block[], i: number, delta: 1 | -1): { list: Block[]; index: number } | null {
    const neighbour = list[i + delta];
    if (neighbour) {
      if (!isContainer(neighbour.type)) return { list, index: i + delta };
      if (delta > 0) return { list: neighbour.body, index: 0 };
      const last = neighbour.type === 'IFELSE' ? neighbour.elseBody : neighbour.body;
      return { list: last, index: last.length };
    }
    // Na rubu liste blok prelazi u drugu granu ili izlazi iz spremnika.
    const owner = this.program.ownerOf(list);
    if (!owner) return null;
    if (owner.type === 'IFELSE') {
      if (delta > 0 && list === owner.body) return { list: owner.elseBody, index: 0 };
      if (delta < 0 && list === owner.elseBody) return { list: owner.body, index: owner.body.length };
    }
    const outer = this.program.parentOf(owner)!;
    return { list: outer, index: outer.indexOf(owner) + (delta > 0 ? 1 : 0) };
  }

  /** Briše blok i označava onaj prije njega. */
  delete(block: Block): void {
    const list = this.program.parentOf(block);
    if (!list) return;
    const i = list.indexOf(block);
    list.splice(i, 1);
    if (list.length > 0) this.select(list[Math.max(0, i - 1)]);
    else if (this.program.ownerOf(list)) this.selectList(list);
    else this.select(null);
  }

  /** Briše sve blokove na otvorenoj kartici. */
  clear(): void {
    this.root.length = 0;
    this.select(null);
  }
}
