/** Uvjeti koje Rovko može provjeriti. Isti kodovi pišu se u tekstualnom zapisu programa. */
export const CONDS = [
  'free',    // ispred nema stijene, kratera ni ruba karte
  'blocked', // suprotno od free
  'left',    // polje lijevo je slobodno
  'right',   // polje desno je slobodno
  'mark',    // Rovko stoji na žutoj oznaci
  'sample',  // na polju je uzorak
  'nobase',  // Rovko nije u bazi
] as const;

export type Cond = (typeof CONDS)[number];

export function parseCond(code: string): Cond {
  const cond = CONDS.find((c) => c === code);
  if (!cond) throw new Error(`Nepoznat uvjet: ${code}`);
  return cond;
}
