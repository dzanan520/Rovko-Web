/** Jedan ekran igre (u Android verziji: Activity). */
export interface Screen {
  readonly element: HTMLElement;
  /** Naslov kartice preglednika. */
  readonly title: string;
  /** Poziva se kad je ekran već u dokumentu i zna svoju veličinu. */
  shown?(): void;
  /** Zaustavlja animacije i tajmere prije odlaska s ekrana. */
  destroy?(): void;
}

/** Adrese ekrana. Dio iza znaka # ne šalje se poslužitelju, pa radi i na GitHub Pages. */
export const PATHS = {
  title: '#/',
  levels: '#/misije',
  help: '#/upute',
  level: (id: number) => `#/misija/${id}`,
};

/** Naslov ekrana. Fokus na njega postavlja se iz koda, a tipka Tab ga preskače. */
export function screenHeading(text: string, className: string): HTMLHeadingElement {
  const heading = document.createElement('h1');
  heading.className = className;
  heading.tabIndex = -1;
  heading.textContent = text;
  return heading;
}
