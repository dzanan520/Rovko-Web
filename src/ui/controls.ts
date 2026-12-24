import { icon } from './icons';

/** Gumb s tekstom i, po želji, ikonom ispred teksta. */
export function textButton(
  label: string, className: string, onClick: () => void, iconName?: string,
): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  setButton(button, label, iconName);
  button.addEventListener('click', onClick);
  return button;
}

export function setButton(button: HTMLButtonElement, label: string, iconName?: string): void {
  button.replaceChildren(...(iconName ? [icon(iconName)] : []), label);
}

/** Okrugli gumb samo s ikonom. Naziv čita čitač ekrana, a vidi se i kao oblačić. */
export function iconButton(name: string, label: string, onClick: () => void): HTMLButtonElement {
  const button = textButton('', 'icon-button', onClick);
  setIconButton(button, name, label);
  return button;
}

export function setIconButton(button: HTMLButtonElement, name: string, label: string): void {
  button.ariaLabel = label;
  button.title = label;
  button.replaceChildren(icon(name));
}

/** Element s klasom i tekstom. */
export function textElement<K extends keyof HTMLElementTagNameMap>(
  tag: K, className: string, text = '',
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

/** Okvir koji slaže zadane elemente. */
export function box(className: string, ...children: (Node | string)[]): HTMLDivElement {
  const element = document.createElement('div');
  element.className = className;
  element.append(...children);
  return element;
}
