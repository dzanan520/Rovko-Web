import { LocalRepository } from './data/LocalRepository';
import type { Repository } from './data/Repository';
import { strings } from './ui/strings';

const repository: Repository = new LocalRepository();

// Privremeni prikaz za fazu 1: potvrđuje da se misije učitavaju. Ekrani dolaze u fazama 2 do 4.
const pack = await repository.loadLevels();
const title = document.createElement('h1');
title.textContent = `${strings.appName}: ${strings.levelsTitle}`;
const list = document.createElement('ol');
for (const level of pack.levels) {
  const item = document.createElement('li');
  item.textContent = level.title;
  list.append(item);
}
document.querySelector('main')!.append(title, list);
