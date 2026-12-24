const TOAST_MS = 2500;

const element = document.createElement('p');
element.className = 'toast';
element.setAttribute('role', 'status');
document.body.append(element);
let timer = 0;

/** Kratka poruka pri dnu ekrana (kao Toast na Androidu). */
export function showToast(text: string): void {
  element.textContent = text;
  clearTimeout(timer);
  timer = window.setTimeout(() => { element.textContent = ''; }, TOAST_MS);
}
