import './style.css';
import { AudioEngine } from './audio.js';
import type { Voice } from './audio.js';
import { LoopEngine } from './looper.js';
import { KeyboardInput } from './input.js';
import { UI } from './ui.js';
import type { UiHandlers } from './ui.js';
import { ANIMALS } from './roster.js';
import type { KeyDef } from './types.js';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

const engine = new AudioEngine();
const looper = new LoopEngine(engine);

// Live voices, keyed by the keyboard code that triggered them.
const live = new Map<string, Voice>();

const play = (key: KeyDef): void => {
  engine.resume();
  // A repeat trigger on the same key settles the earlier voice first.
  const prev = live.get(key.code);
  if (prev !== undefined) prev.stop(engine.now);
  live.set(key.code, engine.synth.startVoice(ANIMALS[key.animal].spec, key.freq, engine.now));
  looper.noteOn(key);
  ui.setPressed(key.code, true);
};

const stop = (key: KeyDef): void => {
  const voice = live.get(key.code);
  if (voice !== undefined) {
    voice.stop(engine.now);
    live.delete(key.code);
  }
  looper.noteOff(key);
  ui.setPressed(key.code, false);
};

// The UI is built after these handlers, but they only run once it exists.
const handlers: UiHandlers = {
  noteOn: play,
  noteOff: stop,
  togglePlay: () => {
    engine.resume();
    looper.togglePlay();
  },
  mute: (lane) => looper.toggleMute(lane),
  record: (lane) => {
    engine.resume();
    looper.record(lane);
  },
  clearLane: (lane) => looper.clear(lane),
  clearAll: () => looper.clearAll(),
  setDrive: (on) => engine.setDrive(on),
  setReverb: (on) => engine.setReverb(on),
};

const ui = new UI(app, handlers, looper);
new KeyboardInput(handlers);