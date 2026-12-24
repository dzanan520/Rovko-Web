/** Smjerovi u redoslijedu kazaljke na satu, pa je "desno" uvijek sljedeći u listi. */
const DIRS = ['N', 'E', 'S', 'W'] as const;

export type Dir = (typeof DIRS)[number];

/** Pomak za jedno polje. Os y raste prema dolje, kao na ekranu. */
export const DELTA: Record<Dir, { dx: number; dy: number }> = {
  N: { dx: 0, dy: -1 },
  E: { dx: 1, dy: 0 },
  S: { dx: 0, dy: 1 },
  W: { dx: -1, dy: 0 },
};

export function turnLeft(dir: Dir): Dir {
  return DIRS[(DIRS.indexOf(dir) + 3) % 4];
}

export function turnRight(dir: Dir): Dir {
  return DIRS[(DIRS.indexOf(dir) + 1) % 4];
}

/** Kut u stupnjevima u smjeru kazaljke na satu, gdje je 0 sjever (gore). */
export function degrees(dir: Dir): number {
  return DIRS.indexOf(dir) * 90;
}

export function parseDir(text: string): Dir {
  const dir = DIRS.find((d) => d === text);
  if (!dir) throw new Error(`Nepoznat smjer: ${text}`);
  return dir;
}
