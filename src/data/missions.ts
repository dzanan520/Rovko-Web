import type { Level } from '../engine/Level';
import type { LevelPack } from '../engine/LevelPack';
import type { LevelProgress } from './Repository';

export interface MissionStatus {
  level: Level;
  stars: number;
  unlocked: boolean;
}

/** Stanje svih misija. Misija se otključava kad je prethodna riješena. */
export function missionStatuses(
  pack: LevelPack, progress: ReadonlyMap<number, LevelProgress>, unlockAll: boolean,
): MissionStatus[] {
  const starsOf = (level: Level | undefined) => (level && progress.get(level.id)?.stars) ?? 0;
  return pack.levels.map((level, i) => ({
    level,
    stars: starsOf(level),
    unlocked: unlockAll || i === 0 || starsOf(pack.levels[i - 1]) > 0,
  }));
}

/** Prva otključana misija koja još nije riješena. Ako su sve riješene, nema je. */
export function currentMission(missions: MissionStatus[]): MissionStatus | undefined {
  return missions.find((mission) => mission.unlocked && mission.stars === 0);
}

export function totalStars(missions: MissionStatus[]): number {
  return missions.reduce((sum, mission) => sum + mission.stars, 0);
}
