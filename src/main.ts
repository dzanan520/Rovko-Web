import './ui/styles/base.css';
import { LocalRepository } from './data/LocalRepository';
import type { Repository } from './data/Repository';
import type { ActionType } from './engine/BlockType';
import type { Level } from './engine/Level';
import { Program } from './engine/Program';
import { World } from './engine/World';
import { EditorPanel } from './ui/editor/EditorPanel';
import { MapView } from './ui/map/MapView';
import { strings } from './ui/strings';

const repository: Repository = new LocalRepository();

// Privremena proba karte i editora. Rovka zasad voze gumbi, a ne složeni program,
// jer izvođenje čeka interpreter. U fazi 4 zamjenjuju je pravi ekrani.
const pack = await repository.loadLevels();
let world = new World(pack.levels[0]);
let finished = false;
let busy = false;
const map = new MapView(world);

function reset(): void {
  world = new World(world.level);
  finished = false;
  busy = false;
  map.reset(world);
}

function act(action: ActionType): void {
  if (busy || finished) return;
  const outcome = world.act(action);
  finished = outcome !== 'OK';
  busy = true;
  map.play(action, outcome, world, 480, () => { busy = false; });
}

function button(label: string, onClick: () => void): HTMLButtonElement {
  const element = document.createElement('button');
  element.className = 'chip-button';
  element.textContent = label;
  element.addEventListener('click', onClick);
  return element;
}

const select = document.createElement('select');
select.className = 'chip-button';
select.ariaLabel = strings.levelsTitle;
for (const level of pack.levels) select.append(new Option(`${level.id}. ${level.title}`, String(level.id)));
select.addEventListener('change', () => open(pack.byId(Number(select.value))!));

const drive = document.createElement('div');
drive.style.cssText = 'display: flex; gap: 6px; overflow-x: auto';
for (const action of ['FORWARD', 'LEFT', 'RIGHT', 'PICK'] as const) {
  drive.append(button(strings.blocks[action], () => act(action)));
}
drive.append(button(strings.reset, reset));

const side = document.createElement('div');
side.className = 'game-map';
side.append(select, map.element, drive);
const game = document.querySelector('main')!;
game.className = 'game';

function open(level: Level): void {
  world = new World(level);
  reset();
  game.replaceChildren(side, new EditorPanel(level, new Program(), () => {}).element);
}
open(pack.levels[0]);
