import type { VoiceSpec } from './types.js';

// One sustained voice. `stop` schedules the release at an AudioContext time.
export interface Voice {
  stop(at: number): void;
}

// Two seconds of white noise, shared by every breathy voice.
const makeNoise = (ctx: AudioContext): AudioBuffer => {
  const len = Math.floor(ctx.sampleRate * 2);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
};

// A soft-clipping curve for the drive.
const makeDriveCurve = (amount: number): Float32Array<ArrayBuffer> => {
  const n = 441;
  const curve = new Float32Array(n);
  const deg = Math.PI / 180;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
};

// A decaying noise impulse for the reverb.
const makeImpulse = (ctx: AudioContext, seconds: number, decay: number): AudioBuffer => {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return buf;
};

// Builds and runs one animal voice: oscillators + noise through a shaped filter, a
// tremolo, and an envelope that sustains while held and releases on stop.
class Synth {
  private readonly ctx: AudioContext;
  private readonly bus: GainNode;
  private readonly noise: AudioBuffer;

  constructor(ctx: AudioContext, bus: GainNode, noise: AudioBuffer) {
    this.ctx = ctx;
    this.bus = bus;
    this.noise = noise;
  }

  startVoice(spec: VoiceSpec, freq: number, when: number): Voice {
    const ctx = this.ctx;
    const chain: AudioNode[] = [];
    const sources: AudioScheduledSourceNode[] = [];

    // Envelope: quick attack up to the peak, then it stays there until stop().
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(spec.gain, when + spec.attack);
    chain.push(env);

    // Shaping filter, optionally gliding to a second cutoff.
    const filter = ctx.createBiquadFilter();
    filter.type = spec.filterType;
    filter.frequency.setValueAtTime(spec.filter, when);
    filter.Q.value = spec.filterQ;
    if (spec.filterTo > 0) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(20, spec.filterTo),
        when + Math.max(spec.filterTime, spec.attack + 0.01),
      );
    }
    // Tremolo stage the LFO wobbles; then filter -> trem -> env -> bus.
    const trem = ctx.createGain();
    trem.gain.value = 1;
    filter.connect(trem);
    trem.connect(env);
    env.connect(this.bus);
    chain.push(filter, trem);

    const glideTo = (osc: OscillatorNode): void => {
      if (spec.glide > 0) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(20, freq * spec.glide),
          when + Math.max(spec.glideTime, 0.02),
        );
      }
    };

    // Main oscillator.
    const osc = ctx.createOscillator();
    osc.type = spec.osc;
    osc.frequency.setValueAtTime(freq, when);
    glideTo(osc);
    osc.connect(filter);
    osc.start(when);
    sources.push(osc);

    // A detuned twin for thickness.
    if (spec.detune > 0) {
      const det = ctx.createOscillator();
      det.type = spec.osc;
      det.frequency.setValueAtTime(freq, when);
      glideTo(det);
      det.detune.value = spec.detune;
      const detGain = ctx.createGain();
      detGain.gain.value = 0.6;
      det.connect(detGain);
      detGain.connect(filter);
      det.start(when);
      sources.push(det);
      chain.push(detGain);
    }

    // A sub oscillator below for body.
    if (spec.sub > 0) {
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(Math.max(20, freq * spec.sub), when);
      const subGain = ctx.createGain();
      subGain.gain.value = 0.5;
      sub.connect(subGain);
      subGain.connect(filter);
      sub.start(when);
      sources.push(sub);
      chain.push(subGain);
    }

    // A breathy noise layer through its own band.
    if (spec.noise > 0) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noise;
      noise.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = spec.noiseFreq;
      band.Q.value = 1;
      const nGain = ctx.createGain();
      nGain.gain.value = spec.noise;
      noise.connect(band);
      band.connect(nGain);
      nGain.connect(filter);
      noise.start(when);
      sources.push(noise);
      chain.push(band, nGain);
    }

    // The warble/tremolo LFO.
    if (spec.lfoFreq > 0) {
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = spec.lfoFreq;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = spec.lfoDepth;
      lfo.connect(lfoGain);
      lfoGain.connect(trem.gain);
      lfo.start(when);
      sources.push(lfo);
      chain.push(lfoGain);
    }

    // When the main oscillator ends, let the whole voice go.
    osc.onended = (): void => {
      for (const node of chain) node.disconnect();
    };

    let stopped = false;
    return {
      stop: (at: number): void => {
        if (stopped) return;
        stopped = true;
        const releaseEnd = at + spec.release;
        const g = env.gain;
        try {
          g.cancelAndHoldAtTime(at);
        } catch {
          g.setValueAtTime(spec.gain, at);
        }
        g.linearRampToValueAtTime(0, releaseEnd);
        const end = releaseEnd + 0.05;
        for (const s of sources) {
          try {
            s.stop(end);
          } catch {
            // already stopped
          }
        }
      },
    };
  }
}

// The whole sound system: the shared context, the master effects chain, and the synth.
export class AudioEngine {
  readonly ctx: AudioContext;
  readonly synth: Synth;

  private readonly bus: GainNode;
  private readonly master: GainNode;
  private readonly dry: GainNode;
  private readonly wet: GainNode;
  private readonly reverbSend: GainNode;

  constructor() {
    const Ctor = window.AudioContext;
    this.ctx = new Ctor();
    const ctx = this.ctx;

    this.bus = ctx.createGain();

    this.master = ctx.createGain();
    this.master.gain.value = 0.9;

    // A gentle limiter so stacked squeaks do not clip harshly.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 20;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.2;

    // Drive: a dry path and a distorted path, crossfaded by setDrive.
    this.dry = ctx.createGain();
    this.wet = ctx.createGain();
    this.dry.gain.value = 1;
    this.wet.gain.value = 0;
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeDriveCurve(40);
    shaper.oversample = '2x';

    // Reverb: a send into a convolver with a generated impulse.
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0;
    const convolver = ctx.createConvolver();
    convolver.buffer = makeImpulse(ctx, 2.2, 2.5);
    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 0.7;

    this.bus.connect(this.dry);
    this.dry.connect(this.master);
    this.bus.connect(shaper);
    shaper.connect(this.wet);
    this.wet.connect(this.master);
    this.bus.connect(this.reverbSend);
    this.reverbSend.connect(convolver);
    convolver.connect(reverbReturn);
    reverbReturn.connect(this.master);

    this.master.connect(limiter);
    limiter.connect(ctx.destination);

    this.synth = new Synth(ctx, this.bus, makeNoise(ctx));
  }

  // Browsers start the context suspended; call this from a user gesture.
  resume(): void {
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  get now(): number {
    return this.ctx.currentTime;
  }

  setDrive(on: boolean): void {
    const t = this.ctx.currentTime;
    this.dry.gain.setTargetAtTime(on ? 0 : 1, t, 0.02);
    this.wet.gain.setTargetAtTime(on ? 1 : 0, t, 0.02);
  }

  setReverb(on: boolean): void {
    this.reverbSend.gain.setTargetAtTime(on ? 0.6 : 0, this.ctx.currentTime, 0.03);
  }
}