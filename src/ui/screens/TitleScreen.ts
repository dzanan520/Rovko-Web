import { type MissionStatus, totalStars } from '../../data/missions';
import type { App } from '../App';
import { box, textButton, textElement } from '../controls';
import { icon } from '../icons';
import { playSound } from '../sound';
import { strings } from '../strings';
import { TitleScene } from '../TitleScene';
import { PATHS, type Screen, screenHeading } from './Screen';

/** Naslovni ekran. */
export class TitleScreen implements Screen {
  readonly element: HTMLElement;
  readonly title = strings.appName;
  private readonly scene = new TitleScene();

  constructor(app: App, missions: MissionStatus[], next: MissionStatus | undefined) {
    const open = (path: string) => () => {
      playSound('tap');
      app.open(path);
    };
    this.element = box('title-screen',
      this.scene.element,
      box('title-content',
        box('title-top', app.createSoundButton()),
        screenHeading(strings.appName, 'display'),
        textElement('p', 'tagline', strings.tagline),
        textButton(strings.play, 'primary', open(PATHS.levels), 'play'),
        textButton(strings.howTo, 'ghost', open(PATHS.help)),
        textElement('p', 'small', next
          ? strings.nextMission(next.level.id, next.level.title)
          : strings.allMissionsDone),
        box('star-count', icon('star'),
          strings.starsProgress(totalStars(missions), app.pack.maxStars()))));
  }

  destroy(): void {
    this.scene.destroy();
  }
}
