import type { ActionType } from '../engine/BlockType';

/** Svi tekstovi igre na jednom mjestu (u Android verziji: res/values/strings.xml). */
export const strings = {
  appName: 'Rovko',
  levelsTitle: 'Misije',
  reset: 'Vrati Rovka na početak',
  actions: {
    FORWARD: 'Naprijed',
    LEFT: 'Lijevo',
    RIGHT: 'Desno',
    PICK: 'Uzmi uzorak',
  } satisfies Record<ActionType, string>,
};
