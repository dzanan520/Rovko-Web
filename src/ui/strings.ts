import type { BlockType } from '../engine/BlockType';
import type { Cond } from '../engine/Cond';

/** Svi tekstovi igre na jednom mjestu (u Android verziji: res/values/strings.xml). */
export const strings = {
  appName: 'Rovko',
  levelsTitle: 'Misije',

  // Igra
  reset: 'Vrati Rovka na početak',
  tabMain: 'Glavni',
  tabF1: 'F1',
  blocksCount: (n: number, max: number) => `Blokova: ${n}\u00a0od\u00a0${max}`,
  clear: 'Očisti',
  moveUp: 'Pomakni blok gore',
  moveDown: 'Pomakni blok dolje',
  deleteBlock: 'Obriši označeni blok',

  hintLimit: (max: number) => `U ovoj misiji možeš koristiti najviše ${max} blokova.`,
  hintClearConfirm: 'Dodirni Očisti još jednom i svi blokovi na ovoj kartici će nestati.',
  hintRunning: 'Program se izvodi. Zaustavi ga da bi mijenjao blokove.',
  trashLabel: 'Pusti blok ovdje i bit će obrisan',
  editorEmpty: 'Ovdje slažeš program. Dodirni blok u traci ispod ili ga dovuci ovamo.',
  editorEmptyF1: 'Ovdje slažeš funkciju F1. Pozivaš je blokom F1 iz glavnog programa.',
  placeholderInside: 'Ubaci blokove ovdje',

  // Blokovi
  blocksTitle: 'Blokovi',
  blocks: {
    FORWARD: 'Naprijed',
    LEFT: 'Lijevo',
    RIGHT: 'Desno',
    PICK: 'Uzmi uzorak',
    CALL: 'F1',
    REPEAT: 'Ponovi',
    IF: 'Ako',
    IFELSE: 'Ako',
    WHILE: 'Dok',
  } satisfies Record<BlockType, string>,
  /** U traci s blokovima Ako i Ako / inače moraju se razlikovati. */
  paletteIfElse: 'Ako / inače',
  else: 'Inače',
  repeatTimes: (n: number) => `${n}×`,
  repeatRound: (round: number, count: number) => `${round}. od ${count}`,

  // Uvjeti
  condDialogTitle: 'Odaberi uvjet',
  conds: {
    free: { label: 'je put slobodan', desc: 'Ispred nema stijene, kratera ni ruba karte.' },
    blocked: { label: 'je put zatvoren', desc: 'Ispred je stijena, krater ili rub karte.' },
    left: { label: 'je lijevo slobodno', desc: 'Polje s Rovkove lijeve strane je slobodno.' },
    right: { label: 'je desno slobodno', desc: 'Polje s Rovkove desne strane je slobodno.' },
    mark: { label: 'stojiš na oznaci', desc: 'Rovko stoji na žutoj oznaci.' },
    sample: { label: 'ima uzorka', desc: 'Na polju na kojem Rovko stoji je kristal.' },
    nobase: { label: 'nisi u bazi', desc: 'Rovko još nije stigao u bazu.' },
  } satisfies Record<Cond, { label: string; desc: string }>,
};
