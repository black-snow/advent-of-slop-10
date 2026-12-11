import { KEY_BY_CODE } from './roster.js';
import type { KeyDef } from './types.js';

// Everything the page can ask the input layer to do.
export interface InputHandlers {
  noteOn(key: KeyDef): void;
  noteOff(key: KeyDef): void;
  togglePlay(): void;
  mute(lane: number): void;
  record(lane: number): void;
}

// True when the event came from a field, so we do not steal its keys.
const inField = (target: EventTarget | null): boolean => {
  const el = target instanceof HTMLElement ? target : null;
  return el !== null && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
};

// Global keyboard control. Instrument keys play notes; Space plays/stops the loops;
// number keys mute a lane, Shift+number records it.
export class KeyboardInput {
  private readonly handlers: InputHandlers;
  private readonly held = new Set<string>();

  constructor(handlers: InputHandlers) {
    this.handlers = handlers;
    window.addEventListener('keydown', (e) => this.onDown(e));
    window.addEventListener('keyup', (e) => this.onUp(e));
    // A key released while the window is away would otherwise stick on.
    window.addEventListener('blur', () => this.releaseAll());
  }

  private onDown(e: KeyboardEvent): void {
    if (inField(e.target)) return;

    const key = KEY_BY_CODE.get(e.code);
    if (key !== undefined) {
      e.preventDefault();
      if (e.repeat || this.held.has(key.code)) return;
      this.held.add(key.code);
      this.handlers.noteOn(key);
      return;
    }

    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) this.handlers.togglePlay();
      return;
    }

    if (e.code.startsWith('Digit')) {
      const lane = Number(e.code.slice(5)) - 1;
      if (lane < 0 || lane > 2) return;
      e.preventDefault();
      if (e.repeat) return;
      if (e.shiftKey) this.handlers.record(lane);
      else this.handlers.mute(lane);
    }
  }

  private onUp(e: KeyboardEvent): void {
    const key = KEY_BY_CODE.get(e.code);
    if (key === undefined) return;
    if (!this.held.delete(key.code)) return;
    this.handlers.noteOff(key);
  }

  private releaseAll(): void {
    for (const code of this.held) {
      const key = KEY_BY_CODE.get(code);
      if (key !== undefined) this.handlers.noteOff(key);
    }
    this.held.clear();
  }
}

// Press-and-hold on an on-screen key card. Capture keeps the note held if the
// pointer slides off, and the guard stops a double release.
export function attachPointer(card: HTMLElement, key: KeyDef, handlers: InputHandlers): void {
  let active = false;
  const end = (): void => {
    if (!active) return;
    active = false;
    handlers.noteOff(key);
  };
  card.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (active) return;
    active = true;
    card.setPointerCapture(e.pointerId);
    handlers.noteOn(key);
  });
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', end);
  card.addEventListener('lostpointercapture', end);
}