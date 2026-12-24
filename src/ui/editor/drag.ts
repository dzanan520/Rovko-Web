import type { Block } from '../../engine/Block';
import type { BlockType } from '../../engine/BlockType';

/** Što se povlači: novi blok iz trake ili postojeći blok iz programa. */
export type Payload = { type: BlockType } | { block: Block };

export interface DragHost {
  canDrag(): boolean;
  onDragStart(payload: Payload): void;
  /** Poziva se u svakom kadru dok traje povlačenje. */
  onDragOver(payload: Payload, x: number, y: number): void;
  onDrop(payload: Payload, x: number, y: number): void;
  /** Povlačenje je završilo, ispuštanjem ili prekidom. */
  onDragEnd(payload: Payload): void;
}

/** Koliko se miš mora pomaknuti da klik postane povlačenje. */
const MOUSE_DISTANCE = 5;
/** Prst je manje miran od miša. */
const TOUCH_DISTANCE = 10;
/** Koliko dugo treba držati prst na bloku. Kraći pokret pomiče sadržaj. */
const HOLD_MS = 300;

interface Press {
  element: HTMLElement;
  payload: Payload;
  pointerId: number;
  touch: boolean;
  startX: number;
  startY: number;
  x: number;
  y: number;
  timer: number;
  /** Kopija bloka koja prati pokazivač. Postoji tek kad povlačenje počne. */
  ghost: HTMLElement | null;
}

/**
 * Povlačenje blokova mišem, olovkom i prstom preko Pointer Events.
 * Miš povlači odmah. Prst mora kratko držati blok jer se običnim pokretom pomiče sadržaj,
 * a iz trake se blok može i izvući prema gore.
 */
export class DragController {
  private readonly host: DragHost;
  private press: Press | null = null;

  constructor(root: HTMLElement, host: DragHost) {
    this.host = host;
    // Pointer Events ne mogu zaustaviti pomicanje stranice nakon što prst već dodirne ekran,
    // a touchmove može. passive: false znači da smijemo pozvati preventDefault().
    root.addEventListener(
      'touchmove',
      (e) => { if (this.press?.ghost) e.preventDefault(); },
      { passive: false },
    );
    // Dugi pritisak na mobitelu inače otvara izbornik preglednika.
    root.addEventListener('contextmenu', (e) => { if (this.press?.touch) e.preventDefault(); });
  }

  attach(element: HTMLElement, payload: Payload): void {
    element.addEventListener('pointerdown', (e) => {
      if (this.press || !e.isPrimary || e.button !== 0) return;
      if ((e.target as Element).closest('.chip') || !this.host.canDrag()) return;
      const touch = e.pointerType === 'touch';
      this.press = {
        element, payload, touch,
        pointerId: e.pointerId,
        startX: e.clientX, startY: e.clientY,
        x: e.clientX, y: e.clientY,
        timer: touch ? window.setTimeout(this.begin, HOLD_MS) : 0,
        ghost: null,
      };
      window.addEventListener('pointermove', this.move);
      window.addEventListener('pointerup', this.up);
      window.addEventListener('pointercancel', this.finish);
      window.addEventListener('keydown', this.key);
    });
  }

  private readonly move = (e: PointerEvent): void => {
    const { press } = this;
    if (!press || e.pointerId !== press.pointerId) return;
    press.x = e.clientX;
    press.y = e.clientY;
    if (press.ghost) return;

    const dx = Math.abs(press.x - press.startX);
    const dy = Math.abs(press.y - press.startY);
    if (!press.touch) {
      if (Math.max(dx, dy) > MOUSE_DISTANCE) this.begin();
    } else if (Math.max(dx, dy) > TOUCH_DISTANCE) {
      // Traka se pomiče samo vodoravno, pa okomit pokret znači izvlačenje bloka.
      if ('type' in press.payload && dy > dx) this.begin();
      else this.finish();
    }
  };

  private readonly begin = (): void => {
    const { press } = this;
    if (!press) return;
    clearTimeout(press.timer);
    // Nakon ovoga događaji stižu i kad pokazivač izađe iz prozora.
    press.element.setPointerCapture(press.pointerId);
    const box = press.element.getBoundingClientRect();
    const ghost = press.element.cloneNode(true) as HTMLElement;
    ghost.classList.add('dragged-copy');
    ghost.style.cssText += `width:${box.width}px;height:${box.height}px;`
      + `left:${box.left - press.startX}px;top:${box.top - press.startY}px;`
      + `--block:${getComputedStyle(press.element).getPropertyValue('--block')}`;
    document.body.append(ghost);
    press.ghost = ghost;
    this.host.onDragStart(press.payload);
    this.frame();
  };

  private readonly frame = (): void => {
    const { press } = this;
    if (!press?.ghost) return;
    press.ghost.style.transform = `translate(${press.x}px, ${press.y}px)`;
    this.host.onDragOver(press.payload, press.x, press.y);
    requestAnimationFrame(this.frame);
  };

  private readonly up = (e: PointerEvent): void => {
    const { press } = this;
    if (!press || e.pointerId !== press.pointerId) return;
    if (press.ghost) {
      ignoreNextClick();
      this.host.onDrop(press.payload, e.clientX, e.clientY);
    }
    this.finish();
  };

  private readonly key = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && this.press?.ghost) {
      ignoreNextClick();
      this.finish();
    }
  };

  private readonly finish = (): void => {
    const { press } = this;
    if (!press) return;
    this.press = null;
    clearTimeout(press.timer);
    window.removeEventListener('pointermove', this.move);
    window.removeEventListener('pointerup', this.up);
    window.removeEventListener('pointercancel', this.finish);
    window.removeEventListener('keydown', this.key);
    if (press.ghost) {
      press.ghost.remove();
      this.host.onDragEnd(press.payload);
    }
  };
}

/** Preglednik nakon ispuštanja javi i klik, koji bi blok iz trake dodao još jednom. */
function ignoreNextClick(): void {
  const stop = (e: MouseEvent) => {
    if (e.detail === 0) return; // klik s tipkovnice nije posljedica povlačenja
    e.stopPropagation();
    e.preventDefault();
  };
  window.addEventListener('click', stop, { capture: true });
  setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 50);
}
