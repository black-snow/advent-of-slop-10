// The eight squeaky friends, by name.
export type AnimalId =
  | 'pig'
  | 'chicken'
  | 'rat'
  | 'wolf'
  | 'cow'
  | 'cat'
  | 'duck'
  | 'frog';

// How one animal is synthesized. Every field is read by the voice builder in audio.ts.
export interface VoiceSpec {
  readonly osc: OscillatorType; // main oscillator waveform
  readonly detune: number; // cents; a second oscillator at this detune, 0 = none
  readonly sub: number; // sub-oscillator frequency ratio, 0 = none (0.5 = an octave down)
  readonly noise: number; // 0..1 amount of breathy noise
  readonly noiseFreq: number; // noise band centre, Hz
  readonly filterType: BiquadFilterType; // shaping filter
  readonly filter: number; // filter cutoff, Hz
  readonly filterTo: number; // cutoff glide target, Hz, 0 = no glide
  readonly filterTime: number; // cutoff glide time, s
  readonly filterQ: number; // filter resonance
  readonly glide: number; // pitch glide target as a ratio of the note, 0 = none
  readonly glideTime: number; // pitch glide time, s
  readonly lfoFreq: number; // tremolo/warble rate, Hz, 0 = none
  readonly lfoDepth: number; // tremolo depth, 0..1
  readonly attack: number; // envelope attack, s
  readonly release: number; // envelope release, s
  readonly gain: number; // peak level, 0..1
}

// One species: its look and its voice.
export interface AnimalDef {
  readonly id: AnimalId;
  readonly name: string;
  readonly color: string; // primary fill, used for the key card
  readonly accent: string; // secondary fill
  readonly spec: VoiceSpec;
}

// One playable key: an animal at one pitch, bound to one keyboard key.
export interface KeyDef {
  readonly code: string; // KeyboardEvent.code, e.g. 'KeyA'
  readonly label: string; // the key cap shown on the card
  readonly animal: AnimalId;
  readonly freq: number; // pitch in Hz
  readonly note: string; // note name for display, e.g. 'C4'
  readonly group: 'pig' | 'animal'; // the pig section is the melodic lead
}

// A recorded note. `time` is seconds from the lane's anchor, `dur` its length.
export interface NoteEvent {
  readonly animal: AnimalId;
  readonly freq: number;
  readonly time: number;
  readonly dur: number;
}

// What a lane is doing.
export type LaneState = 'idle' | 'recording' | 'looping' | 'overdub';