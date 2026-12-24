import { currentMission, type MissionStatus, missionStatuses } from '../data/missions';
import type { LevelProgress, Repository, Settings } from '../data/Repository';
import type { LevelPack } from '../engine/LevelPack';
import { iconButton, setIconButton } from './controls';
import { GameScreen } from './screens/GameScreen';
import { HelpScreen } from './screens/HelpScreen';
import { LevelsScreen } from './screens/LevelsScreen';
import { PATHS, type Screen } from './screens/Screen';
import { TitleScreen } from './screens/TitleScreen';
import { playSound, setSoundEnabled } from './sound';
import { strings } from './strings';

/** Povezuje ekrane, adresu u pregledniku i spremljene podatke. */
export class App {
  readonly repository: Repository;
  readonly pack: LevelPack;
  readonly settings: Settings;
  private readonly root: HTMLElement;
  private screen: Screen | null = null;
  private renders = 0;

  constructor(root: HTMLElement, repository: Repository, pack: LevelPack, settings: Settings) {
    this.root = root;
    this.repository = repository;
    this.pack = pack;
    this.settings = settings;
    setSoundEnabled(settings.sound);
    // Tipke Natrag i Naprijed u pregledniku te ručno promijenjena adresa.
    window.addEventListener('popstate', () => void this.render());
  }

  // ------------------------------------------------------------ kretanje među ekranima

  /** Otvara ekran. Zapis inApp znači da se tipkom Natrag vraća unutar igre. */
  open(path: string): void {
    history.pushState({ inApp: true }, '', path);
    void this.render();
  }

  /** Otvara ekran umjesto trenutnog, pa se tipkom Natrag na trenutni ne može vratiti. */
  replace(path: string): void {
    history.replaceState(history.state, '', path);
    void this.render();
  }

  /** Vraća se na prethodni ekran, a ako je igra otvorena izravno na ovom, na parent. */
  back(parent: string): void {
    if (history.state?.inApp) history.back();
    else this.replace(parent);
  }

  async render(): Promise<void> {
    const id = ++this.renders;
    const progress = await this.repository.loadProgress();
    if (id !== this.renders) return; // u međuvremenu je otvoren drugi ekran
    this.screen?.destroy?.();
    this.screen = this.createScreen(progress);
    this.root.replaceChildren(this.screen.element);
    document.title = this.screen.title;
    // Čitač ekrana nakon promjene kreće od naslova novog ekrana.
    this.root.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    this.screen.shown?.();
  }

  private createScreen(progress: Map<number, LevelProgress>): Screen {
    const missions = this.missions(progress);
    const path = location.hash;
    if (path === PATHS.levels) return new LevelsScreen(this, missions);
    if (path === PATHS.help) return new HelpScreen(this);
    const mission = missions.find(({ level }) => path === PATHS.level(level.id));
    if (mission?.unlocked) {
      return new GameScreen(this, mission.level, progress.get(mission.level.id)?.program ?? null);
    }
    if (mission) {
      history.replaceState(history.state, '', PATHS.levels);
      return new LevelsScreen(this, missions);
    }
    return new TitleScreen(this, missions, currentMission(missions));
  }

  missions(progress: Map<number, LevelProgress>): MissionStatus[] {
    return missionStatuses(this.pack, progress, this.settings.unlockAll);
  }

  // ------------------------------------------------------------ postavke

  /** Mijenja postavke i odmah ih sprema. */
  changeSettings(change: Partial<Settings>): void {
    Object.assign(this.settings, change);
    setSoundEnabled(this.settings.sound);
    void this.repository.saveSettings(this.settings);
  }

  createSoundButton(): HTMLButtonElement {
    const update = () => {
      const { sound } = this.settings;
      setIconButton(button, sound ? 'sound-on' : 'sound-off', sound ? strings.soundOff : strings.soundOn);
    };
    const button = iconButton('sound-on', strings.soundOff, () => {
      this.changeSettings({ sound: !this.settings.sound });
      update();
      playSound('tap');
    });
    update();
    return button;
  }
}
