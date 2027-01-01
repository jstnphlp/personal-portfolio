// Every sound is made in the browser, so there are no audio files to load.
// Sound starts off, because browsers only allow it after the visitor clicks something.

type Listener = () => void;

let on = false;
let studio: Studio | null = null;
const listeners = new Set<Listener>();

type Studio = { context: AudioContext; out: GainNode; noise: AudioBuffer };

export const isSoundOn = () => on;

export function onSoundChange(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function toggleSound() {
  on = !on;
  if (on) studio ??= open();
  if (studio) {
    const { context, out } = studio;
    void context.resume();
    out.gain.cancelScheduledValues(context.currentTime);
    out.gain.setTargetAtTime(on ? 1 : 0, context.currentTime, on ? 0.5 : 0.12);
  }
  listeners.forEach((listener) => listener());
}

/** One typewriter key. Does nothing while sound is off. */
export function typeKey(character: string) {
  if (!on || !studio) return;
  const space = character === ' ';
  burst(studio, { pitch: space ? 1300 : 2300 + Math.random() * 1100, width: 1.4, length: 0.03, volume: space ? 0.16 : 0.24 });
  burst(studio, { pitch: space ? 150 : 230, width: 1.2, length: 0.05, volume: 0.3 });
}

function open(): Studio {
  const context = new AudioContext();
  const out = context.createGain();
  out.gain.value = 0;
  const limiter = context.createDynamicsCompressor();
  out.connect(limiter).connect(context.destination);
  const made = { context, out, noise: whiteNoise(context) };

  // The body of the fire: a low roar and a little air, both slowly swelling.
  layer(made, { type: 'lowpass', pitch: 190, volume: 0.5, sway: 0.16, every: 7 });
  layer(made, { type: 'bandpass', pitch: 720, volume: 0.05, sway: 0.025, every: 4.3 });
  crackle(made);

  document.addEventListener('visibilitychange', () => {
    void (document.hidden || !on ? context.suspend() : context.resume());
  });
  return made;
}

/** Small pops at uneven times, like wood burning. */
function crackle(made: Studio) {
  if (on && !document.hidden) {
    const pops = Math.random() < 0.18 ? 3 : 1;
    for (let i = 0; i < pops; i++) {
      const loud = Math.random() ** 3;
      burst(made, { pitch: 900 + Math.random() * 3200, width: 2.5, length: 0.008 + loud * 0.035, volume: 0.07 + loud * 0.4, wait: i * (0.02 + Math.random() * 0.05) });
    }
  }
  window.setTimeout(() => crackle(made), 40 + Math.random() ** 2 * 620);
}

function burst({ context, out, noise }: Studio, { pitch, width, length, volume, wait = 0 }: { pitch: number; width: number; length: number; volume: number; wait?: number }) {
  const start = context.currentTime + wait;
  const source = new AudioBufferSourceNode(context, { buffer: noise });
  const filter = new BiquadFilterNode(context, { type: 'bandpass', frequency: pitch, Q: width });
  const level = new GainNode(context, { gain: volume });
  level.gain.setValueAtTime(volume, start);
  level.gain.exponentialRampToValueAtTime(0.0001, start + length);
  source.connect(filter).connect(level).connect(out);
  source.start(start, Math.random() * (noise.duration - 1), length);
}

function layer({ context, out, noise }: Studio, { type, pitch, volume, sway, every }: { type: BiquadFilterType; pitch: number; volume: number; sway: number; every: number }) {
  const source = new AudioBufferSourceNode(context, { buffer: noise, loop: true });
  const filter = new BiquadFilterNode(context, { type, frequency: pitch, Q: 0.6 });
  const level = new GainNode(context, { gain: volume });
  const swell = new OscillatorNode(context, { frequency: 1 / every });
  const depth = new GainNode(context, { gain: sway });
  swell.connect(depth).connect(level.gain);
  source.connect(filter).connect(level).connect(out);
  source.start();
  swell.start();
}

function whiteNoise(context: AudioContext) {
  const buffer = context.createBuffer(1, context.sampleRate * 6, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}
