import crash from '../assets/sounds/crash.wav';
import error from '../assets/sounds/error.wav';
import move from '../assets/sounds/move.wav';
import pick from '../assets/sounds/pick.wav';
import star from '../assets/sounds/star.wav';
import tap from '../assets/sounds/tap.wav';
import turn from '../assets/sounds/turn.wav';
import win from '../assets/sounds/win.wav';

const FILES = { crash, error, move, pick, star, tap, turn, win };
export type SoundName = keyof typeof FILES;

/**
 * Kratki zvučni efekti (u Android verziji: Sfx). Web Audio drži zvukove dekodirane
 * u memoriji, pa sviraju bez kašnjenja i mogu se preklapati.
 */
const context = new AudioContext();
const sounds = new Map<string, AudioBuffer>();
let enabled = true;

/** Učitava zvukove u pozadini. Igra radi i ako se neki ne učita. */
export function loadSounds(): void {
  for (const [name, url] of Object.entries(FILES)) {
    fetch(url)
      .then((response) => response.arrayBuffer())
      .then((data) => context.decodeAudioData(data))
      .then((sound) => sounds.set(name, sound))
      .catch((reason) => console.warn(`Zvuk ${name} nije učitan`, reason));
  }
}

export function setSoundEnabled(on: boolean): void {
  enabled = on;
}

export function playSound(name: SoundName, volume = 1): void {
  const sound = sounds.get(name);
  if (!enabled || !sound) return;
  // Preglednik ne dopušta zvuk prije prvog dodira stranice, pa je context dotad zaustavljen.
  if (context.state !== 'running') void context.resume();
  const source = context.createBufferSource();
  source.buffer = sound;
  const gain = context.createGain();
  gain.gain.value = volume;
  source.connect(gain).connect(context.destination);
  source.start();
}
