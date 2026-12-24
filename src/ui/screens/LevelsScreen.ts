import { currentMission, type MissionStatus, totalStars } from '../../data/missions';
import type { App } from '../App';
import { box, iconButton } from '../controls';
import { icon } from '../icons';
import { RouteView } from '../route/RouteView';
import { playSound } from '../sound';
import { strings } from '../strings';
import { showToast } from '../toast';
import { PATHS, type Screen, screenHeading } from './Screen';

const HOLD_MS = 600;

/**
 * Popis misija kao ruta po Marsu. Dugi pritisak na broj zvjezdica otključava
 * sve misije (korisno za prezentaciju).
 */
export class LevelsScreen implements Screen {
  readonly element: HTMLElement;
  readonly title = `${strings.levelsTitle} - ${strings.appName}`;
  private readonly app: App;
  private readonly route: RouteView;
  private readonly stars = box('star-count star-chip');
  private readonly observer: ResizeObserver;

  constructor(app: App, missions: MissionStatus[]) {
    this.app = app;
    this.route = new RouteView(app.pack.chapters, (mission) => this.onTap(mission));
    const scroll = box('route-scroll', this.route.element);
    this.element = box('levels-screen',
      box('top-bar',
        iconButton('back', strings.back, () => app.back(PATHS.title)),
        screenHeading(strings.levelsTitle, 'heading'),
        this.stars),
      scroll);
    this.show(missions);
    this.watchHold();
    this.observer = new ResizeObserver(() => this.route.layout());
    this.observer.observe(scroll);
  }

  shown(): void {
    this.route.layout();
    this.route.scrollToCurrent();
  }

  destroy(): void {
    this.observer.disconnect();
  }

  private show(missions: MissionStatus[]): void {
    this.stars.replaceChildren(
      icon('star'), strings.starsProgress(totalStars(missions), this.app.pack.maxStars()),
    );
    this.route.setData(missions, currentMission(missions));
  }

  private onTap({ level, unlocked }: MissionStatus): void {
    if (!unlocked) {
      playSound('error');
      showToast(strings.levelsLocked(level.id - 1));
      return;
    }
    playSound('tap');
    this.app.open(PATHS.level(level.id));
  }

  private watchHold(): void {
    let timer = 0;
    this.stars.addEventListener('pointerdown', () => {
      timer = window.setTimeout(() => void this.toggleUnlockAll(), HOLD_MS);
    });
    for (const type of ['pointerup', 'pointerleave', 'pointercancel']) {
      this.stars.addEventListener(type, () => clearTimeout(timer));
    }
    this.stars.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private async toggleUnlockAll(): Promise<void> {
    const unlockAll = !this.app.settings.unlockAll;
    this.app.changeSettings({ unlockAll });
    showToast(unlockAll ? strings.demoUnlocked : strings.demoLocked);
    this.show(this.app.missions(await this.app.repository.loadProgress()));
  }
}
