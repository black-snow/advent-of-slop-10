import { ANIMAL_SVG } from './animals.js';
import { ANIMALS, keysOf } from './roster.js';
import { attachPointer } from './input.js';
import type { InputHandlers } from './input.js';
import type { LoopEngine } from './looper.js';
import type { KeyDef, LaneState } from './types.js';

// Input plus the transport and effect controls the UI also needs.
export interface UiHandlers extends InputHandlers {
  clearLane(lane: number): void;
  clearAll(): void;
  setDrive(on: boolean): void;
  setReverb(on: boolean): void;
}

const STATE_LABEL: Record<LaneState, string> = {
  idle: 'idle',
  recording: 'recording…',
  looping: 'looping',
  overdub: 'overdub…',
};

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = ''): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  if (className !== '') node.className = className;
  return node;
};

interface LaneEls {
  root: HTMLElement;
  state: HTMLElement;
  notes: HTMLElement;
  recBtn: HTMLButtonElement;
  muteBtn: HTMLButtonElement;
  fill: HTMLElement;
}

export class UI {
  private readonly root: HTMLElement;
  private readonly handlers: UiHandlers;
  private readonly looper: LoopEngine;

  private readonly cards = new Map<string, HTMLElement>();
  private readonly laneEls: LaneEls[] = [];
  private readonly fxBtns: Record<'reverb' | 'drive', HTMLButtonElement>;
  private playBtn!: HTMLButtonElement;
  private reverbOn = false;
  private driveOn = false;

  constructor(root: HTMLElement, handlers: UiHandlers, looper: LoopEngine) {
    this.root = root;
    this.handlers = handlers;
    this.looper = looper;
    this.fxBtns = { reverb: el('button'), drive: el('button') };
    this.build();
    this.animate();
  }

  // ---- build -----------------------------------------------------------------

  private build(): void {
    this.root.append(this.buildHeader(), this.buildKeybed(), this.buildTransport(), this.buildFooter());
    this.looper.onChange = () => this.refresh();
    this.refresh();
  }

  private buildHeader(): HTMLElement {
    const head = el('header', 'head');
    const title = el('h1', 'title');
    title.textContent = 'PIGHESTRA';
    const tag = el('p', 'tagline');
    tag.textContent = 'The squeaky-toy orchestra. Hold a key and it sustains — the longer you hold, the longer it squeaks.';
    head.append(title, tag);
    return head;
  }

  private buildKeyCard(key: KeyDef, pigIndex: number): HTMLElement {
    const card = el('button', 'key');
    card.type = 'button';
    card.dataset.code = key.code;
    card.dataset.group = key.group;
    card.style.setProperty('--tint', ANIMALS[key.animal].color);
    // Lower pigs are drawn a touch bigger, so the run reads low to high.
    if (key.group === 'pig') card.style.setProperty('--art-scale', String(1.2 - pigIndex * 0.075));

    const art = el('span', 'key-art');
    art.innerHTML = ANIMAL_SVG[key.animal];
    const cap = el('span', 'key-cap');
    cap.textContent = key.label;
    const note = el('span', 'key-note');
    note.textContent = key.note;
    card.append(art, cap, note);
    card.setAttribute('aria-label', `${key.animal}, ${key.note}, key ${key.label}`);
    attachPointer(card, key, this.handlers);
    this.cards.set(key.code, card);
    return card;
  }

  private buildKeybed(): HTMLElement {
    const bed = el('section', 'keybed');

    const pigGroup = el('div', 'group');
    const pigLabel = el('h2', 'group-label');
    pigLabel.textContent = 'Pigs — the lead, five pitches';
    const pigs = el('div', 'keys');
    keysOf('pig').forEach((key, i) => pigs.append(this.buildKeyCard(key, i)));
    pigGroup.append(pigLabel, pigs);

    const animalGroup = el('div', 'group');
    const animalLabel = el('h2', 'group-label');
    animalLabel.textContent = 'Farm & friends — one squeak each';
    const animals = el('div', 'keys');
    for (const key of keysOf('animal')) animals.append(this.buildKeyCard(key, 0));
    animalGroup.append(animalLabel, animals);

    bed.append(pigGroup, animalGroup);
    return bed;
  }

  private buildLane(i: number): LaneEls {
    const root = el('div', 'lane');
    root.dataset.state = 'idle';

    const head = el('div', 'lane-head');
    const num = el('span', 'lane-num');
    num.textContent = String(i + 1);
    const state = el('span', 'lane-state');
    state.textContent = STATE_LABEL.idle;
    head.append(num, state);

    const progress = el('div', 'lane-progress');
    const fill = el('div', 'lane-progress-fill');
    progress.append(fill);

    const controls = el('div', 'lane-controls');
    const recBtn = el('button', 'lane-btn rec');
    recBtn.type = 'button';
    recBtn.textContent = 'Rec';
    recBtn.title = `Record or overdub lane ${i + 1} (Shift+${i + 1})`;
    recBtn.addEventListener('click', () => this.handlers.record(i));
    const muteBtn = el('button', 'lane-btn mute');
    muteBtn.type = 'button';
    muteBtn.textContent = 'Mute';
    muteBtn.title = `Mute lane ${i + 1} (${i + 1})`;
    muteBtn.addEventListener('click', () => this.handlers.mute(i));
    const clearBtn = el('button', 'lane-btn clear');
    clearBtn.type = 'button';
    clearBtn.textContent = 'Clear';
    clearBtn.addEventListener('click', () => this.handlers.clearLane(i));
    controls.append(recBtn, muteBtn, clearBtn);

    const notes = el('div', 'lane-notes');
    notes.textContent = '0 notes';

    root.append(head, progress, controls, notes);
    return { root, state, notes, recBtn, muteBtn, fill };
  }

  private buildTransport(): HTMLElement {
    const wrap = el('section', 'transport');

    const main = el('div', 'transport-main');
    this.playBtn = el('button', 'play');
    this.playBtn.type = 'button';
    this.playBtn.textContent = '▶ Play';
    this.playBtn.addEventListener('click', () => this.handlers.togglePlay());
    const clearAll = el('button', 'clear-all');
    clearAll.type = 'button';
    clearAll.textContent = 'Clear all';
    clearAll.addEventListener('click', () => this.handlers.clearAll());
    main.append(this.playBtn, clearAll);

    const lanes = el('div', 'lanes');
    for (let i = 0; i < 3; i++) {
      const laneEls = this.buildLane(i);
      this.laneEls.push(laneEls);
      lanes.append(laneEls.root);
    }

    const fx = el('div', 'fx');
    const fxLabel = el('span', 'fx-label');
    fxLabel.textContent = 'Effects';
    const reverb = this.fxBtns.reverb;
    reverb.type = 'button';
    reverb.className = 'fx-toggle';
    reverb.textContent = 'Reverb';
    reverb.setAttribute('aria-pressed', 'false');
    reverb.addEventListener('click', () => this.toggleFx('reverb'));
    const drive = this.fxBtns.drive;
    drive.type = 'button';
    drive.className = 'fx-toggle';
    drive.textContent = 'Drive';
    drive.setAttribute('aria-pressed', 'false');
    drive.addEventListener('click', () => this.toggleFx('drive'));
    fx.append(fxLabel, reverb, drive);

    wrap.append(main, lanes, fx);
    return wrap;
  }

  private buildFooter(): HTMLElement {
    const foot = el('footer', 'foot');
    foot.textContent =
      'Keys: A S D F V pigs · B H J K L N U animals · Space play/stop · 1 2 3 mute · Shift+1 2 3 record/overdub';
    return foot;
  }

  // ---- live state ------------------------------------------------------------

  private toggleFx(name: 'reverb' | 'drive'): void {
    if (name === 'reverb') {
      this.reverbOn = !this.reverbOn;
      this.handlers.setReverb(this.reverbOn);
    } else {
      this.driveOn = !this.driveOn;
      this.handlers.setDrive(this.driveOn);
    }
    const on = name === 'reverb' ? this.reverbOn : this.driveOn;
    const btn = this.fxBtns[name];
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', String(on));
  }

  // Highlight a key card while it is held.
  setPressed(code: string, pressed: boolean): void {
    this.cards.get(code)?.classList.toggle('pressed', pressed);
  }

  private refresh(): void {
    this.playBtn.textContent = this.looper.isPlaying ? '⏸ Stop' : '▶ Play';
    this.playBtn.classList.toggle('playing', this.looper.isPlaying);
    for (let i = 0; i < this.laneEls.length; i++) {
      const laneEls = this.laneEls[i];
      if (!laneEls) continue;
      const state = this.looper.laneState(i);
      const muted = this.looper.laneMuted(i);
      laneEls.root.dataset.state = state;
      laneEls.root.classList.toggle('muted', muted);
      laneEls.state.textContent = STATE_LABEL[state];
      laneEls.recBtn.classList.toggle('armed', state === 'recording' || state === 'overdub');
      laneEls.muteBtn.textContent = muted ? 'Unmute' : 'Mute';
      laneEls.notes.textContent = `${this.looper.laneNoteCount(i)} notes`;
    }
  }

  // Sweep the loop progress bars.
  private animate = (): void => {
    for (let i = 0; i < this.laneEls.length; i++) {
      const laneEls = this.laneEls[i];
      if (!laneEls) continue;
      laneEls.fill.style.width = `${(this.looper.progress(i) * 100).toFixed(1)}%`;
    }
    window.requestAnimationFrame(this.animate);
  };
}