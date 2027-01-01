// A crackling fire, typewriter keys and a whoosh of flame. See public/sound/CREDITS.txt for where they come from.
// Sound starts off, because browsers only allow it after the visitor clicks something.
// The files are only downloaded when the visitor turns sound on.

type Listener = () => void;
type Studio = { context: AudioContext; out: GainNode; keys: AudioBuffer | null; whoosh: AudioBuffer | null };

/** fire.mp3 is a 24 second loop with half a second of itself added at each end, so the join is never heard. */
const FIRE_LOOP = { loopStart: 0.25, loopEnd: 24.25 };
/** typewriter.wav holds this many key strikes, one after another, each this many seconds long. */
const KEYS = 5;
const KEY_LENGTH = 0.15;
/** Seconds between key strikes, so fast typing does not turn into a buzz. */
const KEY_GAP = 0.07;

let on = false;
let studio: Studio | null = null;
let lastKey = 0;
let lastStrike = -1;
const listeners = new Set<Listener>();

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

/** Strikes one typewriter key. Does nothing while sound is off. */
export function typeKey(character: string) {
  if (!on || !studio?.keys) return;
  const { context, out, keys } = studio;
  if (context.currentTime - lastKey < KEY_GAP) return;
  lastKey = context.currentTime;

  // Never the same strike twice in a row, and each a little different in pitch and weight.
  const strike = (lastStrike + 1 + Math.floor(Math.random() * (KEYS - 1))) % KEYS;
  lastStrike = strike;
  const space = character === ' ';
  const source = new AudioBufferSourceNode(context, { buffer: keys, playbackRate: (space ? 0.8 : 1) * (0.94 + Math.random() * 0.12) });
  const level = new GainNode(context, { gain: (space ? 0.24 : 0.38) + Math.random() * 0.12 });
  source.connect(level).connect(out);
  source.start(0, strike * KEY_LENGTH, KEY_LENGTH);
}

/** How far into whoosh.mp3 it is loudest, in seconds. */
const WHOOSH_PEAK = 0.62;

/** The rush of the flames that sweep between projects. It is loudest when they cover the screen, `coveredAt` of the way through, and crosses from left to right with them. */
export function whoosh(seconds: number, coveredAt: number) {
  if (!on || !studio?.whoosh) return;
  const { context, out, whoosh: buffer } = studio;
  const rate = 0.87 + Math.random() * 0.06;
  const source = new AudioBufferSourceNode(context, { buffer, playbackRate: rate });
  const volume = new GainNode(context, { gain: 0 });
  volume.gain.linearRampToValueAtTime(0.7, context.currentTime + 0.05);
  const side = new StereoPannerNode(context, { pan: -0.8 });
  side.pan.linearRampToValueAtTime(0.8, context.currentTime + seconds);
  source.connect(volume).connect(side).connect(out);
  source.start(0, Math.max(0, WHOOSH_PEAK - seconds * coveredAt * rate));
}

function open(): Studio {
  const context = new AudioContext();
  const out = new GainNode(context, { gain: 0 });
  out.connect(new DynamicsCompressorNode(context, { threshold: -10 })).connect(context.destination);
  const made: Studio = { context, out, keys: null, whoosh: null };

  const load = async (file: string) => context.decodeAudioData(await (await fetch(`/sound/${file}`)).arrayBuffer());
  load('typewriter.wav').then((keys) => {
    made.keys = keys;
  }, console.error);
  load('whoosh.mp3').then((whoosh) => {
    made.whoosh = whoosh;
  }, console.error);
  load('fire.mp3').then((buffer) => {
    const fire = new AudioBufferSourceNode(context, { buffer, loop: true, ...FIRE_LOOP });
    fire.connect(new GainNode(context, { gain: 1.5 })).connect(out);
    fire.start(0, FIRE_LOOP.loopStart);
  }, console.error);

  document.addEventListener('visibilitychange', () => {
    void (document.hidden || !on ? context.suspend() : context.resume());
  });
  return made;
}
