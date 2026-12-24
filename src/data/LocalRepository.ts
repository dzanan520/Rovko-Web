import { LevelPack } from '../engine/LevelPack';
import levelsJson from './levels.json';
import type { LevelProgress, Repository, Settings } from './Repository';

export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>;

const PROGRESS_KEY = 'rovko.progress';
const SETTINGS_KEY = 'rovko.settings';

/** Sprema podatke u localStorage kao JSON. */
export class LocalRepository implements Repository {
  private readonly storage: KeyValueStorage;

  constructor(storage: KeyValueStorage = browserStorage()) {
    this.storage = storage;
  }

  async loadLevels(): Promise<LevelPack> {
    return LevelPack.parse(levelsJson);
  }

  async loadProgress(): Promise<Map<number, LevelProgress>> {
    return this.readProgress();
  }

  async saveProgram(levelId: number, program: string): Promise<void> {
    this.updateLevel(levelId, (old) => ({ ...old, program }));
  }

  async recordWin(levelId: number, stars: number, blocks: number, steps: number): Promise<void> {
    this.updateLevel(levelId, (old) => ({
      ...old,
      stars: Math.max(old.stars, stars),
      bestBlocks: Math.min(old.bestBlocks ?? blocks, blocks),
      bestSteps: Math.min(old.bestSteps ?? steps, steps),
    }));
  }

  async loadSettings(): Promise<Settings> {
    const saved = this.read(SETTINGS_KEY);
    return {
      sound: saved.sound !== false,
      speed: saved.speed === 2 || saved.speed === 3 ? saved.speed : 1,
      unlockAll: saved.unlockAll === true,
    };
  }

  async saveSettings(settings: Settings): Promise<void> {
    this.storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }

  private updateLevel(levelId: number, change: (old: LevelProgress) => LevelProgress): void {
    const progress = this.readProgress();
    progress.set(levelId, change(progress.get(levelId) ?? toProgress({})));
    this.storage.setItem(PROGRESS_KEY, JSON.stringify(Object.fromEntries(progress)));
  }

  private readProgress(): Map<number, LevelProgress> {
    const progress = new Map<number, LevelProgress>();
    for (const [key, value] of Object.entries(this.read(PROGRESS_KEY))) {
      const id = Number(key);
      if (Number.isInteger(id) && isObject(value)) progress.set(id, toProgress(value));
    }
    return progress;
  }

  /** Spremljeni tekst korisnik može promijeniti ili oštetiti, pa mu se ne vjeruje. */
  private read(key: string): Record<string, unknown> {
    try {
      const value: unknown = JSON.parse(this.storage.getItem(key) ?? '{}');
      return isObject(value) ? value : {};
    } catch {
      return {};
    }
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Zadržava samo ispravna polja, a ostalima daje početnu vrijednost. */
function toProgress(saved: Record<string, unknown>): LevelProgress {
  const { stars, bestBlocks, bestSteps, program } = saved;
  return {
    stars: stars === 1 || stars === 2 || stars === 3 ? stars : 0,
    bestBlocks: typeof bestBlocks === 'number' ? bestBlocks : null,
    bestSteps: typeof bestSteps === 'number' ? bestSteps : null,
    program: typeof program === 'string' ? program : null,
  };
}

/** Kad preglednik zabrani localStorage, igra radi dalje, ali napredak traje do zatvaranja stranice. */
function browserStorage(): KeyValueStorage {
  try {
    localStorage.getItem(PROGRESS_KEY);
    return localStorage;
  } catch {
    return memoryStorage();
  }
}

export function memoryStorage(): KeyValueStorage {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  };
}
