import './ui/styles/base.css';
import { LocalRepository } from './data/LocalRepository';
import type { Repository } from './data/Repository';
import type { ActionType } from './engine/BlockType';
import { World } from './engine/World';
import { MapView } from './ui/map/MapView';
import { strings } from './ui/strings';

const repository: Repository = new LocalRepository();

// Privremena proba karte za fazu 2: Rovko se vozi gumbima, bez programa i interpretera.
// U fazi 4 zamjenjuju je pravi ekrani.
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
  element.textContent = label;
  element.addEventListener('click', onClick);
  return element;
}

const select = document.createElement('select');
select.ariaLabel = strings.levelsTitle;
for (const level of pack.levels) select.append(new Option(`${level.id}. ${level.title}`, String(level.id)));
select.addEventListener('change', () => {
  world = new World(pack.byId(Number(select.value))!);
  reset();
});

const actions = Object.entries(strings.actions) as [ActionType, string][];
document.querySelector('main')!.append(
  select,
  map.element,
  ...actions.map(([action, label]) => button(label, () => act(action))),
  button(strings.reset, reset),
);
