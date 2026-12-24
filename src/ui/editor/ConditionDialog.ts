import type { Block } from '../../engine/Block';
import { type Cond, CONDS } from '../../engine/Cond';
import { strings } from '../strings';

/**
 * Prozor za odabir uvjeta u blokovima Ako i Dok. Element <dialog> sam zadržava fokus
 * u prozoru i zatvara ga tipkom Escape.
 */
export function showConditionDialog(block: Block, onPicked: (cond: Cond) => void): void {
  const dialog = document.createElement('dialog');
  dialog.className = 'condition-dialog';
  const title = document.createElement('h2');
  title.id = 'condition-title';
  title.textContent = strings.condDialogTitle;
  dialog.setAttribute('aria-labelledby', title.id);
  dialog.append(title);

  for (const cond of CONDS) {
    const { label, desc } = strings.conds[cond];
    const option = document.createElement('button');
    option.type = 'button';
    option.className = 'condition';
    option.autofocus = cond === block.cond;
    if (cond === block.cond) option.setAttribute('aria-current', 'true');
    const name = document.createElement('strong');
    name.textContent = `${strings.blocks[block.type]} ${label}`;
    const description = document.createElement('span');
    description.textContent = desc;
    option.append(name, description);
    option.addEventListener('click', () => {
      dialog.close();
      onPicked(cond);
    });
    dialog.append(option);
  }

  // Klik na zatamnjenu pozadinu stiže kao klik na sam dialog.
  dialog.addEventListener('click', (e) => {
    const box = dialog.getBoundingClientRect();
    const outside = e.clientX < box.left || e.clientX > box.right
      || e.clientY < box.top || e.clientY > box.bottom;
    if (e.target === dialog && outside) dialog.close();
  });
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
}
