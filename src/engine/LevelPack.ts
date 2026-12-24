import { Level, type LevelJson } from './Level';

export interface Chapter {
  title: string;
  concept: string;
}

/** Sadržaj datoteke levels.json. */
export interface LevelPackJson {
  chapters: Chapter[];
  levels: LevelJson[];
}

/** Sva poglavlja i misije. */
export class LevelPack {
  readonly chapters: readonly Chapter[];
  readonly levels: readonly Level[];

  private constructor(chapters: Chapter[], levels: Level[]) {
    this.chapters = chapters;
    this.levels = levels;
  }

  static parse(json: LevelPackJson): LevelPack {
    return new LevelPack(json.chapters, json.levels.map((level) => new Level(level)));
  }

  byId(id: number): Level | undefined {
    return this.levels.find((level) => level.id === id);
  }

  maxStars(): number {
    return this.levels.length * 3;
  }
}
