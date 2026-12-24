import { beforeEach, describe, expect, it } from 'vitest';
import { LocalRepository, memoryStorage, type KeyValueStorage } from '../src/data/LocalRepository';

let storage: KeyValueStorage;
let repo: LocalRepository;

beforeEach(() => {
  storage = memoryStorage();
  repo = new LocalRepository(storage);
});

describe('napredak', () => {
  it('na početku je prazan', async () => {
    expect((await repo.loadProgress()).size).toBe(0);
  });

  it('ostaje spremljen i nakon ponovnog otvaranja', async () => {
    await repo.saveProgram(3, 'main{F P}');
    await repo.recordWin(3, 2, 6, 5);
    const progress = await new LocalRepository(storage).loadProgress();
    expect(progress.get(3)).toEqual({ stars: 2, bestBlocks: 6, bestSteps: 5, program: 'main{F P}' });
  });

  it('pamti najbolji rezultat, svaki podatak zasebno', async () => {
    await repo.recordWin(1, 2, 4, 9);
    await repo.recordWin(1, 1, 6, 7);
    expect((await repo.loadProgress()).get(1)).toMatchObject({ stars: 2, bestBlocks: 4, bestSteps: 7 });
  });

  it('spremanje programa ne briše zvjezdice', async () => {
    await repo.recordWin(1, 3, 4, 4);
    await repo.saveProgram(1, 'main{L}');
    expect((await repo.loadProgress()).get(1)).toMatchObject({ stars: 3, program: 'main{L}' });
  });

  it('misije se ne miješaju', async () => {
    await repo.saveProgram(1, 'main{F}');
    await repo.saveProgram(12, 'main{L}');
    const progress = await repo.loadProgress();
    expect(progress.get(1)?.program).toBe('main{F}');
    expect(progress.get(12)?.program).toBe('main{L}');
  });

  it.each(['nije json', 'null', '[]', '{"1":null}', '{"x":{"stars":3}}'])(
    'oštećen zapis %s ne ruši igru',
    async (text) => {
      storage.setItem('rovko.progress', text);
      expect((await repo.loadProgress()).size).toBe(0);
    },
  );

  it('neispravna polja zamjenjuje početnima', async () => {
    storage.setItem('rovko.progress', '{"1":{"stars":99,"bestBlocks":"a","program":5}}');
    expect((await repo.loadProgress()).get(1)).toEqual({
      stars: 0,
      bestBlocks: null,
      bestSteps: null,
      program: null,
    });
  });
});

describe('postavke', () => {
  it('imaju iste početne vrijednosti kao Android verzija', async () => {
    expect(await repo.loadSettings()).toEqual({ sound: true, speed: 1, unlockAll: false });
  });

  it('spremaju se', async () => {
    await repo.saveSettings({ sound: false, speed: 3, unlockAll: true });
    expect(await new LocalRepository(storage).loadSettings()).toEqual({
      sound: false,
      speed: 3,
      unlockAll: true,
    });
  });

  it('nepoznatu brzinu zamjenjuje prvom', async () => {
    storage.setItem('rovko.settings', '{"sound":false,"speed":7}');
    expect(await repo.loadSettings()).toEqual({ sound: false, speed: 1, unlockAll: false });
  });
});

it('misije se učitavaju kroz isto sučelje', async () => {
  expect((await repo.loadLevels()).levels).toHaveLength(20);
});
