import { ANIMALS } from './roster.js';
import type { AudioEngine } from './audio.js';
import type { AnimalId, KeyDef, LaneState, NoteEvent } from './types.js';

// A lane's live state.
interface Lane {
  state: LaneState;
  muted: boolean;
  notes: NoteEvent[];
  length: number; // loop length in seconds, 0 until recorded
  anchor: number; // AudioContext time of loop phase zero
  recordAnchor: number; // AudioContext time the current fresh recording started
  captureBase: number; // time reference for notes being captured
  captureMod: boolean; // wrap captured times modulo length (overdub)
  scheduledThrough: number; // last loop cycle the scheduler has handled
}

// A note held down while a lane records.
interface PendingNote {
  animal: AnimalId;
  freq: number;
  start: number;
  time: number; // position within the loop, resolved at note-on
  laneIndex: number;
}

const MIN_LENGTH = 0.25;
const LOOKAHEAD = 0.12; // seconds of notes scheduled ahead
const TICK_MS = 25;

const mod = (a: number, n: number): number => ((a % n) + n) % n;

const freshLane = (): Lane => ({
  state: 'idle',
  muted: false,
  notes: [],
  length: 0,
  anchor: 0,
  recordAnchor: 0,
  captureBase: 0,
  captureMod: false,
  scheduledThrough: -1,
});

// Three tape looper lanes. Record a pass, it becomes a loop; record again over a loop to
// overdub. Mute silences a lane. The scheduler replays every looping lane on its own cycle.
export class LoopEngine {
  private readonly engine: AudioEngine;
  private readonly lanes: Lane[] = [freshLane(), freshLane(), freshLane()];
  private readonly pending = new Map<string, PendingNote>();
  private running = false;
  private timer: number | null = null;

  // Set by the UI to redraw when a lane changes.
  onChange: (() => void) | null = null;

  constructor(engine: AudioEngine) {
    this.engine = engine;
  }

  // ---- transport -------------------------------------------------------------

  get isPlaying(): boolean {
    return this.running;
  }

  togglePlay(): void {
    if (this.running) this.stop();
    else this.start();
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.timer = window.setInterval(() => this.tick(), TICK_MS);
    this.emit();
  }

  stop(): void {
    if (!this.running) return;
    this.running = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.emit();
  }

  private ensureRunning(): void {
    if (!this.running) this.start();
  }

  // ---- lane controls ---------------------------------------------------------

  laneState(i: number): LaneState {
    return this.lanes[i]?.state ?? 'idle';
  }

  laneMuted(i: number): boolean {
    return this.lanes[i]?.muted ?? false;
  }

  laneNoteCount(i: number): number {
    return this.lanes[i]?.notes.length ?? 0;
  }

  // Loop phase 0..1, for the progress ring.
  progress(i: number): number {
    const lane = this.lanes[i];
    if (!lane || lane.state !== 'looping' || lane.length <= 0) return 0;
    return mod(this.engine.now - lane.anchor, lane.length) / lane.length;
  }

  toggleMute(i: number): void {
    const lane = this.lanes[i];
    if (!lane) return;
    lane.muted = !lane.muted;
    this.emit();
  }

  clear(i: number): void {
    const lane = this.lanes[i];
    if (!lane) return;
    this.lanes[i] = freshLane();
    this.emit();
  }

  clearAll(): void {
    for (let i = 0; i < this.lanes.length; i++) this.lanes[i] = freshLane();
    this.pending.clear();
    this.emit();
  }

  // Record / overdub toggle for one lane.
  record(i: number): void {
    const lane = this.lanes[i];
    if (!lane) return;
    const now = this.engine.now;

    // Only one lane records at a time: settle any other armed lane first.
    for (let j = 0; j < this.lanes.length; j++) {
      const other = this.lanes[j];
      if (other && j !== i && (other.state === 'recording' || other.state === 'overdub')) {
        this.settle(other, now);
      }
    }

    switch (lane.state) {
      case 'idle':
        lane.notes = [];
        lane.state = 'recording';
        lane.recordAnchor = now;
        lane.captureBase = now;
        lane.captureMod = false;
        break;
      case 'recording':
      case 'overdub':
        this.settle(lane, now);
        break;
      case 'looping':
        lane.state = 'overdub';
        lane.captureBase = lane.anchor;
        lane.captureMod = true;
        break;
    }
    this.ensureRunning();
    this.emit();
  }

  // Turn a recording/overdub lane into a stable looping lane (or back to idle).
  private settle(lane: Lane, now: number): void {
    this.finalizeAllPending(now);
    if (lane.state === 'recording') {
      if (lane.notes.length > 0) {
        lane.length = Math.max(now - lane.recordAnchor, MIN_LENGTH);
        lane.anchor = lane.recordAnchor;
        lane.state = 'looping';
        lane.scheduledThrough = -1;
      } else {
        lane.state = 'idle';
      }
    } else if (lane.state === 'overdub') {
      lane.state = 'looping';
    }
  }

  // ---- note capture ----------------------------------------------------------

  private recordingLane(): Lane | undefined {
    return this.lanes.find((l) => l.state === 'recording' || l.state === 'overdub');
  }

  noteOn(key: KeyDef): void {
    const lane = this.recordingLane();
    if (!lane) return;
    const now = this.engine.now;
    // A repeat press on the same key settles the earlier held note first.
    this.finalize(key.code, now);
    const laneIndex = this.lanes.indexOf(lane);
    const time = lane.captureMod
      ? mod(now - lane.captureBase, lane.length)
      : now - lane.captureBase;
    this.pending.set(key.code, {
      animal: key.animal,
      freq: key.freq,
      start: now,
      time,
      laneIndex,
    });
  }

  noteOff(key: KeyDef): void {
    this.finalize(key.code, this.engine.now);
  }

  private finalize(code: string, now: number): void {
    const p = this.pending.get(code);
    if (!p) return;
    this.pending.delete(code);
    const lane = this.lanes[p.laneIndex];
    if (!lane) return;
    const dur = Math.max(0.03, now - p.start);
    lane.notes.push({ animal: p.animal, freq: p.freq, time: p.time, dur });
  }

  private finalizeAllPending(now: number): void {
    for (const code of [...this.pending.keys()]) this.finalize(code, now);
  }

  // ---- scheduler -------------------------------------------------------------

  private tick(): void {
    const now = this.engine.now;
    const horizon = now + LOOKAHEAD;
    for (const lane of this.lanes) {
      if (!lane || lane.muted || lane.state !== 'looping' || lane.length <= 0 || lane.notes.length === 0) {
        continue;
      }
      const { anchor, length } = lane;
      const cNow = Math.max(0, Math.floor((now - anchor) / length));
      const cHor = Math.max(0, Math.floor((horizon - anchor) / length));
      for (let c = cNow; c <= cHor; c++) {
        if (c <= lane.scheduledThrough) continue;
        for (const note of lane.notes) {
          const at = anchor + c * length + note.time;
          if (at < now - 0.01) continue;
          const voice = this.engine.synth.startVoice(ANIMALS[note.animal].spec, note.freq, at);
          voice.stop(at + note.dur);
        }
        lane.scheduledThrough = c;
      }
    }
  }

  private emit(): void {
    this.onChange?.();
  }
}