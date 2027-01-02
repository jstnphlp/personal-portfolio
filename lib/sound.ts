// A crackling fire, typewriter keys, a click and a picture burning up. See public/sound/CREDITS.txt for where they come from.
// Sound starts off, because browsers only allow it after the visitor clicks something.
// The files are only downloaded when the visitor turns sound on.

type Listener = () => void;
type Studio = { context: AudioContext; out: GainNode; keys: AudioBuffer | null; click: AudioBuffer | null; burn: AudioBuffer | null };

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
let lastBurn: GainNode | null = null;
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

/** One press of a button. Does nothing while sound is off. */
export function click() {
  if (!on || !studio?.click) return;
  const { context, out, click: buffer } = studio;
  const source = new AudioBufferSourceNode(context, { buffer, playbackRate: 0.97 + Math.random() * 0.06 });
  source.connect(new GainNode(context, { gain: 0.5 })).connect(out);
  source.start();
}

/** A picture burning up, moving from left to right with the flames for this many seconds. Does nothing while sound is off. */
export function burnUp(seconds: number) {
  if (!on || !studio?.burn) return;
  const { context, out, burn: buffer } = studio;
  const now = context.currentTime;
  lastBurn?.gain.setTargetAtTime(0, now, 0.06);
  const source = new AudioBufferSourceNode(context, { buffer, playbackRate: 0.97 + Math.random() * 0.06 });
  const side = new StereoPannerNode(context, { pan: -0.6 });
  side.pan.setValueAtTime(-0.6, now);
  side.pan.linearRampToValueAtTime(0.6, now + seconds);
  lastBurn = new GainNode(context, { gain: 0.8 });
  source.connect(side).connect(lastBurn).connect(out);
  source.start();
}

function open(): Studio {
  const context = new AudioContext();
  const out = new GainNode(context, { gain: 0 });
  out.connect(new DynamicsCompressorNode(context, { threshold: -10 })).connect(context.destination);
  const made: Studio = { context, out, keys: null, click: null, burn: null };

  const load = async (file: string) => context.decodeAudioData(await (await fetch(`/sound/${file}`)).arrayBuffer());
  load('typewriter.wav').then((keys) => {
    made.keys = keys;
  }, console.error);
  load('click.wav').then((buffer) => {
    made.click = buffer;
  }, console.error);
  load('burn.mp3').then((buffer) => {
    made.burn = buffer;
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
