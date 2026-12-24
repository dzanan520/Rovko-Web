import './ui/styles/base.css';
import { LocalRepository } from './data/LocalRepository';
import { App } from './ui/App';
import { loadSounds } from './ui/sound';

const repository = new LocalRepository();
const [pack, settings] = await Promise.all([repository.loadLevels(), repository.loadSettings()]);
loadSounds();
await new App(document.querySelector('main')!, repository, pack, settings).render();
