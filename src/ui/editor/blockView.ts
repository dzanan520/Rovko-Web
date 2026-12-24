import type { BlockType } from '../../engine/BlockType';
import { icon } from '../icons';
import { strings } from '../strings';
import { createShape, type ShapeOptions } from './blockShape';

/** Redoslijed blokova u traci. */
export const PALETTE_ORDER: readonly BlockType[] = [
  'FORWARD', 'LEFT', 'RIGHT', 'PICK', 'REPEAT', 'IF', 'IFELSE', 'WHILE', 'CALL',
];

const STYLE: Record<BlockType, { color: string; icon: string }> = {
  FORWARD: { color: '--block-move', icon: 'block-forward' },
  LEFT: { color: '--block-move', icon: 'block-left' },
  RIGHT: { color: '--block-move', icon: 'block-right' },
  PICK: { color: '--block-pick', icon: 'block-pick' },
  REPEAT: { color: '--block-repeat', icon: 'block-repeat' },
  IF: { color: '--block-if', icon: 'block-if' },
  IFELSE: { color: '--block-if', icon: 'block-if' },
  WHILE: { color: '--block-while', icon: 'block-while' },
  CALL: { color: '--block-func', icon: 'block-func' },
};

export function setBlockColor(element: HTMLElement, type: BlockType): void {
  element.style.setProperty('--block', `var(${STYLE[type].color})`);
}

export function blockIcon(type: BlockType): SVGElement {
  return icon(STYLE[type].icon);
}

/** Dio bloka: element sa SVG pozadinom u obliku igračke. */
export function createFace(shape: ShapeOptions, className: string): HTMLDivElement {
  const face = document.createElement('div');
  face.className = `face ${className}`;
  face.append(createShape(shape));
  return face;
}

/** Gumb s ikonom i nazivom bloka. */
export function createBlockButton(type: BlockType, label: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'block-button';
  button.append(blockIcon(type), label);
  return button;
}

/** Naziv bloka u traci i uputama. */
export function paletteLabel(type: BlockType): string {
  return type === 'IFELSE' ? strings.paletteIfElse : strings.blocks[type];
}
