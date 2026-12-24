/** Sve vrste blokova. Ista imena koristi i levels.json (polje "allowed"). */
export const BLOCK_TYPES = [
  'FORWARD', 'LEFT', 'RIGHT', 'PICK', 'CALL', 'REPEAT', 'IF', 'IFELSE', 'WHILE',
] as const;

export type BlockType = (typeof BLOCK_TYPES)[number];

/** Akcija pomiče Rovka ili nešto radi i troši jedan korak. */
export type ActionType = 'FORWARD' | 'LEFT' | 'RIGHT' | 'PICK';

export function isBlockType(text: string): text is BlockType {
  return (BLOCK_TYPES as readonly string[]).includes(text);
}

export function isAction(type: BlockType): type is ActionType {
  return type === 'FORWARD' || type === 'LEFT' || type === 'RIGHT' || type === 'PICK';
}

/** Uvjet imaju blokovi Ako, Ako / inače i Dok. */
export function hasCondition(type: BlockType): boolean {
  return type === 'IF' || type === 'IFELSE' || type === 'WHILE';
}

/** Spremnik u sebi sadrži druge blokove. */
export function isContainer(type: BlockType): boolean {
  return type === 'REPEAT' || hasCondition(type);
}
