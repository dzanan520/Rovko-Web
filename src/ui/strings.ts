import type { BlockType } from '../engine/BlockType';
import type { Cond } from '../engine/Cond';
import type { Outcome } from '../engine/Outcome';
import { MAX_STEPS } from '../engine/World';

/** Svi tekstovi igre na jednom mjestu (u Android verziji: res/values/strings.xml). */
export const strings = {
  appName: 'Rovko',

  // Naslovni ekran
  tagline: 'Programiraj rover i provezi ga kroz Mars.',
  play: 'Igraj',
  howTo: 'Kako se igra',
  nextMission: (id: number, title: string) => `Sljedeća je misija ${id}: ${title}`,
  allMissionsDone: 'Sve misije su riješene. Skupi još zvjezdica!',
  starsProgress: (n: number, max: number) => `${n} od ${max} zvjezdica`,
  soundOff: 'Isključi zvuk',
  soundOn: 'Uključi zvuk',
  back: 'Natrag',

  // Popis misija
  levelsTitle: 'Misije',
  missionNumber: (id: number) => `Misija ${id}`,
  missionLocked: 'zaključana',
  missionStars: (n: number) => `zvjezdica: ${n} od 3`,
  levelsLocked: (id: number) => `Najprije riješi misiju ${id}.`,
  demoUnlocked: 'Sve misije su otključane.',
  demoLocked: 'Misije se ponovno otključavaju redom.',

  // Igra
  run: 'Pokreni',
  stop: 'Zaustavi',
  step: 'Korak',
  speed: (n: number) => `Brzina izvođenja: ${n}`,
  speedValue: (n: number) => `${n}×`,
  retry: 'Vrati Rovka',
  reset: 'Vrati Rovka na početak',
  tabMain: 'Glavni',
  tabF1: 'F1',
  blocksCount: (n: number, max: number) => `Blokova: ${n}\u00a0od\u00a0${max}`,
  clear: 'Očisti',
  moveUp: 'Pomakni blok gore',
  moveDown: 'Pomakni blok dolje',
  deleteBlock: 'Obriši označeni blok',

  hintEmptyProgram: 'Program je prazan. Dodirni blok u traci na dnu.',
  hintF1Empty: 'F1 je prazna. Otvori karticu F1 i složi što funkcija radi.',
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

  // Rezultat
  resultTitle: 'Misija uspjela',
  resultTitleLast: 'Sve misije su gotove',
  resultSolved: 'Rovko je u bazi sa svim kristalima',
  resultBlocks: (n: number, par: number) => `Blokova: ${n}, cilj je ${par} ili manje`,
  resultSteps: (n: number, par: number) => `Koraka: ${n}, cilj je ${par} ili manje`,
  nextLevel: 'Sljedeća misija',
  improve: 'Poboljšaj rješenje',
  toMissions: 'Natrag na misije',

  // Upute
  help: {
    goalTitle: 'Cilj',
    goal: 'Svaka misija je mala karta Marsa. Složi program od blokova koji će Rovka dovesti do baze. Ako na karti ima kristala, Rovko ih mora sve pokupiti prije nego što uđe u bazu.',
    mapTitle: 'Na karti',
    rock: 'Stijena. U nju se ne može voziti.',
    crater: 'Krater. Rovko u njega upadne.',
    sample: 'Kristal. Uzorak koji treba pokupiti.',
    mark: 'Žuta oznaka. Rovko je prepoznaje uvjetom.',
    base: 'Baza. Broj u sredini kaže koliko je kristala ostalo.',
    buildTitle: 'Slaganje programa',
    build: 'Klikni ili dodirni blok u traci na dnu i on se dodaje ispod označenog bloka. Možeš ga i dovući na točno mjesto: mišem odmah, a prstom ga najprije kratko zadrži. Klikni ili dodirni blok u programu da ga označiš, a zatim ga strelicama pomakni ili obriši. Blok možeš obrisati i tako da ga dovučeš natrag u traku.',
    keyboardTitle: 'Tipkovnica',
    keyboard: 'Tipkom Tab dođi do programa. Strelicama gore i dolje biraš blok, a uz tipku Alt ga pomičeš. Tipka Delete briše označeni blok. Broj ponavljanja i uvjet mijenjaš tako da s označenog bloka pritisneš Tab pa Enter.',
    blocksTitle: 'Blokovi',
    blocks: {
      FORWARD: 'Pomiče Rovka jedno polje naprijed.',
      LEFT: 'Okreće Rovka ulijevo, a on ostaje na istom polju.',
      RIGHT: 'Okreće Rovka udesno, a on ostaje na istom polju.',
      PICK: 'Uzima kristal s polja na kojem Rovko stoji.',
      REPEAT: 'Ponavlja blokove unutar sebe zadani broj puta. Klikni ili dodirni broj da ga promijeniš.',
      IF: 'Izvršava blokove unutar sebe samo ako uvjet vrijedi. Klikni ili dodirni uvjet da ga promijeniš.',
      IFELSE: 'Ako uvjet vrijedi, izvršava gornji dio, a inače donji.',
      WHILE: 'Ponavlja blokove unutar sebe sve dok uvjet vrijedi.',
      CALL: 'Poziva funkciju F1. Što F1 radi, slažeš na kartici F1. F1 smije pozvati i samu sebe.',
    } satisfies Record<BlockType, string>,
    conditionsTitle: 'Uvjeti',
    starsTitle: 'Zvjezdice',
    stars: 'Prvu zvjezdicu dobivaš kad riješiš misiju. Drugu dobivaš ako program nema više blokova od zadanog cilja, a treću ako Rovko stigne u bazu u najviše zadanih koraka. Koraci su samo akcije: vožnja, okretanje i uzimanje kristala.',
  },
};

/** Poruka kad misija nije uspjela. */
export function failMessage(outcome: Outcome, samplesLeft: number): string {
  switch (outcome) {
    case 'CRASH_ROCK': return 'Rovko je udario u stijenu. Okreni ga prije nje ili je zaobiđi.';
    case 'CRASH_EDGE': return 'Rovko bi sišao s karte. Provjeri kamo gleda prije bloka Naprijed.';
    case 'FELL': return 'Rovko je upao u krater. Uvjet „je put slobodan” prepoznaje kratere.';
    case 'NO_SAMPLE': return 'Na ovom polju nema kristala. Blok Uzmi radi samo na kristalu.';
    case 'BATTERY': return `Baterija je prazna nakon ${MAX_STEPS} koraka. Program se vjerojatno vrti u krug.`;
    case 'LOOP': return 'Program se vrti u krug, a Rovko stoji. Provjeri uvjet u bloku Dok.';
    case 'DEPTH': return 'F1 previše puta poziva samu sebe. Dodaj uvjet koji zaustavlja pozivanje.';
    default: return samplesLeft === 0
      ? 'Program je gotov, ali Rovko nije u bazi.'
      : `Program je gotov, a ${samplesRemain(samplesLeft)}.`;
  }
}

/** Hrvatski ima tri oblika: 1 kristal, 2 kristala, 5 kristala (i 21 kristal, ali 11 kristala). */
function samplesRemain(n: number): string {
  switch (new Intl.PluralRules('hr').select(n)) {
    case 'one': return `ostao je još ${n} kristal`;
    case 'few': return `ostala su još ${n} kristala`;
    default: return `ostalo je još ${n} kristala`;
  }
}
