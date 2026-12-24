import type { Level } from '../engine/Level';
import { box, textButton, textElement } from './controls';
import { icon } from './icons';
import { playSound } from './sound';
import { strings } from './strings';

export interface Result {
  level: Level;
  /** Je li ovo zadnja misija. */
  last: boolean;
  stars: number;
  blocks: number;
  steps: number;
}

/** Zvjezdice se pojavljuju jedna po jedna (isto trajanje je u result.css). */
const FIRST_STAR_MS = 250;
const NEXT_STAR_MS = 400;

/** Ploča s rezultatom. Zatvaranje bez odabira (Escape, klik izvan) znači „Poboljšaj rješenje”. */
export function showResultDialog(
  result: Result, onNext: () => void, onImprove: () => void,
): HTMLDialogElement {
  const { level, last, stars, blocks, steps } = result;
  const dialog = document.createElement('dialog');
  dialog.className = 'result-dialog';
  const title = textElement('h2', 'heading', last ? strings.resultTitleLast : strings.resultTitle);
  title.id = 'result-title';
  dialog.setAttribute('aria-labelledby', title.id);

  const timers: number[] = [];
  const starRow = box('result-stars');
  starRow.setAttribute('role', 'img');
  starRow.ariaLabel = strings.missionStars(stars);
  for (let i = 0; i < 3; i++) {
    const place = box('result-star', icon('star-outline'));
    if (i < stars) {
      const delay = FIRST_STAR_MS + i * NEXT_STAR_MS;
      const star = icon('star');
      star.style.animationDelay = `${delay}ms`;
      place.append(star);
      timers.push(window.setTimeout(() => playSound('star', 0.8), delay));
    }
    starRow.append(place);
  }

  let next = false;
  dialog.append(
    title,
    textElement('p', 'small', `${strings.missionNumber(level.id)}, ${level.title}`),
    starRow,
    row(true, strings.resultSolved),
    row(blocks <= level.parBlocks, strings.resultBlocks(blocks, level.parBlocks)),
    row(steps <= level.parSteps, strings.resultSteps(steps, level.parSteps)),
    textButton(last ? strings.toMissions : strings.nextLevel, 'primary', () => {
      next = true;
      dialog.close();
    }),
    textButton(strings.improve, 'ghost', () => dialog.close()),
  );
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    timers.forEach(clearTimeout);
    dialog.remove();
    if (next) onNext();
    else onImprove();
  });
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

function row(earned: boolean, text: string): HTMLElement {
  return box(earned ? 'result-row earned' : 'result-row', icon(earned ? 'star' : 'star-outline'), text);
}
