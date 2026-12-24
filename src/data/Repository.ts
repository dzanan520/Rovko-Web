import type { LevelPack } from '../engine/LevelPack';

export interface LevelProgress {
  /** 0 znači da misija još nije riješena. */
  stars: number;
  bestBlocks: number | null;
  bestSteps: number | null;
  /** Zadnji program u tekstualnom zapisu (vidi ProgramCodec). */
  program: string | null;
}

export interface Settings {
  sound: boolean;
  speed: 1 | 2 | 3;
  /** Otključane su sve misije (za prezentaciju). */
  unlockAll: boolean;
}

/**
 * Jedino mjesto kroz koje igra čita i sprema podatke.
 * Metode su asinkrone da se localStorage kasnije može zamijeniti bazom
 * bez promjena u ostatku koda.
 */
export interface Repository {
  loadLevels(): Promise<LevelPack>;
  /** Napredak po broju misije. Misije bez zapisa nisu u mapi. */
  loadProgress(): Promise<Map<number, LevelProgress>>;
  saveProgram(levelId: number, program: string): Promise<void>;
  /** Sprema pobjedu, ali zadržava najbolje dosadašnje rezultate. */
  recordWin(levelId: number, stars: number, blocks: number, steps: number): Promise<void>;
  loadSettings(): Promise<Settings>;
  saveSettings(settings: Settings): Promise<void>;
}
