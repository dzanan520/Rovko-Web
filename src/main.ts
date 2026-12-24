import './ui/styles/base.css';
import { LocalRepository } from './data/LocalRepository';
import { App } from './ui/App';
import { loadSounds } from './ui/sound';

const repository = new LocalRepository();
const [pack, settings] = await Promise.all([repository.loadLevels(), repository.loadSettings()]);
loadSounds();
await new App(document.querySelector('main')!, repository, pack, settings).render();

// U razvoju bi service worker prikazivao stare datoteke, pa se uključuje samo u objavljenoj igri.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((reason) => {
    console.warn('Igra neće raditi bez interneta', reason);
  });
}
