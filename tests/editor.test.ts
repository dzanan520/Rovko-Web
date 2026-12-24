import { beforeEach, describe, expect, it } from 'vitest';
import { decode, encode } from '../src/engine/ProgramCodec';
import { blockPath } from '../src/ui/editor/blockShape';
import { EditorModel } from '../src/ui/editor/EditorModel';

function open(code: string, maxBlocks = 99): EditorModel {
  return new EditorModel(decode(code), maxBlocks);
}

describe('dodavanje bloka', () => {
  it('bez odabira ide na kraj programa', () => {
    const model = open('main{F F}');
    model.insert('LEFT');
    expect(encode(model.program)).toBe('main{F F L}');
  });

  it('ide ispod označenog bloka i postaje označen', () => {
    const model = open('main{F F}');
    model.select(model.program.main[0]);
    model.insert('LEFT');
    model.insert('RIGHT');
    expect(encode(model.program)).toBe('main{F L R F}');
    expect(model.selectedBlock?.type).toBe('RIGHT');
  });

  it('nakon spremnika sljedeći blok ide u njega', () => {
    const model = open('main{}');
    model.insert('REPEAT');
    model.insert('FORWARD');
    model.insert('PICK');
    expect(encode(model.program)).toBe('main{rep(3){F P}}');
  });

  it('prazna grana Inače može se odabrati', () => {
    const model = open('main{if(free){F}else{}}');
    model.selectList(model.program.main[0].elseBody);
    model.insert('LEFT');
    expect(encode(model.program)).toBe('main{if(free){F}else{L}}');
  });

  it('kartica F1 mijenja samo F1', () => {
    const model = open('main{C}');
    model.showTab(true);
    model.insert('PICK');
    expect(encode(model.program)).toBe('main{C}f1{P}');
  });

  it('ne prelazi najveći broj blokova', () => {
    const model = open('main{rep(3){F}}', 2);
    expect(model.insert('LEFT')).toBe(false);
    expect(model.dropNew('LEFT', model.root, 0)).toBe(false);
    expect(encode(model.program)).toBe('main{rep(3){F}}');
  });
});

describe('pomicanje strelicama', () => {
  /** Pomiče jedini blok P gore ili dolje i bilježi svaki međukorak. */
  function walk(code: string, delta: 1 | -1, steps: number): string[] {
    const model = open(code);
    const find = (list: typeof model.root): (typeof list)[number] | undefined =>
      list.flatMap((b) => [b, find(b.body), find(b.elseBody)]).find((b) => b?.type === 'PICK');
    model.select(find(model.program.main)!);
    return Array.from({ length: steps }, () => {
      model.moveSelected(delta);
      return encode(model.program);
    });
  }

  it('blok dolje ulazi u spremnik i izlazi iz njega', () => {
    expect(walk('main{P rep(2){F} L}', 1, 5)).toEqual([
      'main{rep(2){P F} L}',
      'main{rep(2){F P} L}',
      'main{rep(2){F} P L}',
      'main{rep(2){F} L P}',
      'main{rep(2){F} L P}',
    ]);
  });

  it('blok gore prolazi istim putem natrag', () => {
    expect(walk('main{rep(2){F} L P}', -1, 5)).toEqual([
      'main{rep(2){F} P L}',
      'main{rep(2){F P} L}',
      'main{rep(2){P F} L}',
      'main{P rep(2){F} L}',
      'main{P rep(2){F} L}',
    ]);
  });

  it('prolazi kroz obje grane bloka Ako / inače', () => {
    const down = ['main{if(free){P}else{}}', 'main{if(free){}else{P}}', 'main{if(free){}else{} P}'];
    expect(walk('main{P if(free){}else{}}', 1, 3)).toEqual(down);
    expect(walk(down[2], -1, 3)).toEqual([down[1], down[0], 'main{P if(free){}else{}}']);
  });
});

describe('brisanje', () => {
  it('označava prethodni blok', () => {
    const model = open('main{F L R}');
    model.delete(model.program.main[1]);
    expect(encode(model.program)).toBe('main{F R}');
    expect(model.selectedBlock).toBe(model.program.main[0]);
  });

  it('nakon zadnjeg bloka u spremniku ostaje odabrano prazno mjesto', () => {
    const model = open('main{rep(3){F}}');
    const [repeat] = model.program.main;
    model.delete(repeat.body[0]);
    expect(model.selectedBlock).toBeNull();
    expect(model.selectedList).toBe(repeat.body);
  });

  it('spremnik se briše sa sadržajem', () => {
    const model = open('main{F rep(3){F L}}');
    model.delete(model.program.main[1]);
    expect(encode(model.program)).toBe('main{F}');
  });

  it('Očisti prazni samo otvorenu karticu', () => {
    const model = open('main{F C}f1{P}');
    model.clear();
    expect(encode(model.program)).toBe('main{}f1{P}');
  });
});

describe('ispuštanje povučenog bloka', () => {
  let model: EditorModel;
  beforeEach(() => {
    model = open('main{F L R rep(3){P}}');
  });

  it('postojeći blok premješta se niže i više u istoj listi', () => {
    const { main } = model.program;
    model.dropExisting(main[0], main, 3);
    expect(encode(model.program)).toBe('main{L R F rep(3){P}}');
    model.dropExisting(main[2], main, 0);
    expect(encode(model.program)).toBe('main{F L R rep(3){P}}');
  });

  it('postojeći blok premješta se u spremnik', () => {
    const { main } = model.program;
    model.dropExisting(main[1], main[3].body, 1);
    expect(encode(model.program)).toBe('main{F R rep(3){P L}}');
  });

  it('spremnik ne može ući sam u sebe', () => {
    const { main } = model.program;
    model.dropExisting(main[3], main[3].body, 0);
    expect(encode(model.program)).toBe('main{F L R rep(3){P}}');
  });

  it('novi blok ide na zadano mjesto', () => {
    expect(model.dropNew('CALL', model.root, 1)).toBe(true);
    expect(encode(model.program)).toBe('main{F C L R rep(3){P}}');
  });
});

it('izbočina bloka ima isti položaj i širinu kao utor sljedećeg', () => {
  const path = blockPath(100, 52, { notchX: 14, tabX: 14 });
  expect(path).toContain('L14 0 L18 6 L28 6 L32 0'); // utor na vrhu
  expect(path).toContain('L32 46 L28 52 L18 52 L14 46'); // izbočina na dnu
});
