import { CONDS } from '../../engine/Cond';
import type { App } from '../App';
import { fitCanvas, uiScale } from '../canvas';
import { box, iconButton, textElement } from '../controls';
import { SHAPES } from '../editor/blockShape';
import { blockIcon, createFace, PALETTE_ORDER, paletteLabel, setBlockColor } from '../editor/blockView';
import { MapPainter } from '../map/MapPainter';
import { strings } from '../strings';
import { PATHS, type Screen, screenHeading } from './Screen';

const { help } = strings;
const LEGEND_SIZE = 48;

/** Upute: cilj, legenda karte, blokovi, uvjeti i zvjezdice. Blokovi su isti kao u igri. */
export class HelpScreen implements Screen {
  readonly element: HTMLElement;
  readonly title = `${strings.howTo} - ${strings.appName}`;

  constructor(app: App) {
    const s = LEGEND_SIZE;
    const mid = s / 2;
    this.element = box('help-screen',
      box('top-bar',
        iconButton('back', strings.back, () => app.back(PATHS.title)),
        screenHeading(strings.howTo, 'heading')),
      box('help-columns',
        box('help-column',
          ...section(help.goalTitle, textElement('p', '', help.goal)),
          ...section(help.mapTitle,
            legend(help.rock, (p) => p.rock(mid, mid, s, 3)),
            legend(help.crater, (p) => p.crater(mid, mid, s)),
            legend(help.sample, (p) => p.crystal(mid, mid, s)),
            legend(help.mark, (p) => p.mark(mid, mid, s)),
            legend(help.base, (p) => p.base(mid, mid, s, 2))),
          ...section(help.buildTitle, textElement('p', '', help.build))),
        box('help-column',
          ...section(help.blocksTitle, ...PALETTE_ORDER.map((type) => {
            const face = createFace(SHAPES.block, 'help-block');
            setBlockColor(face, type);
            const label = textElement('span', 'block-button');
            label.append(blockIcon(type), paletteLabel(type));
            face.append(label);
            return box('help-item', face, textElement('p', 'help-note', help.blocks[type]));
          }))),
        box('help-column',
          ...section(help.conditionsTitle, ...CONDS.flatMap((cond) => {
            const { label, desc } = strings.conds[cond];
            return [
              textElement('h3', '', `${strings.blocks.IF} ${label}`),
              textElement('p', 'help-note', desc),
            ];
          })),
          ...section(help.starsTitle, textElement('p', '', help.stars)),
          ...section(help.keyboardTitle, textElement('p', '', help.keyboard)))));
  }
}

function section(title: string, ...content: HTMLElement[]): HTMLElement[] {
  return [textElement('h2', '', title), ...content];
}

/** Malo polje karte i objašnjenje pokraj njega. */
function legend(text: string, draw: (painter: MapPainter) => void): HTMLElement {
  const canvas = document.createElement('canvas');
  canvas.className = 'legend-icon';
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d')!;
  fitCanvas(context, LEGEND_SIZE, LEGEND_SIZE, devicePixelRatio * uiScale());
  const painter = new MapPainter(context);
  // Broj na bazi crta se slovima koja se možda još učitavaju.
  document.fonts.ready.then(() => draw(painter));
  return box('legend', canvas, textElement('p', '', text));
}
