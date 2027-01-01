import { whoosh } from '@/lib/sound';
import { buildProgram, coverWithTriangle } from './engine';
import { head } from './shaders';
import { tints, type Tint } from './tints';

/** How long the flames take to cross the screen, in milliseconds. */
const LENGTH = 850;
/** The part of the way through at which the whole screen is covered. */
const COVERED = 0.5;
const DOT = 15;

// A wall of flame that sweeps from left to right. It is a row of sheets of fire, each one in front of the last.
// Every sheet has pale, pointed tongues and a dark body, so the next tongues stand out against it.
const wall = `uniform float way; uniform vec3 hot;
float ridge(vec2 p){ float r = 1. - abs(2. * n(p) - 1.); return r * r; }
// Long pointed tongues that sway. q.x runs along them and q.y across.
float licks(vec2 q){ q *= mix(1.5, 1., S(.4, 1.3, asp)); q.y += .3 * (n(q * vec2(2., 2.2) + 11.) - .5) + .09 * (n(q * vec2(5.5, 7.)) - .5); return .6 * ridge(q * vec2(.8, 3.2)) + .4 * ridge(q * vec2(1.9, 7.5) + 4.); }
const float GAP = .56;
void main(){
  float reach = .36 + .1 * min(asp, 2.), wide = asp + 2. * reach + .6, front = mix(-reach - .25, 2. * wide - reach - .25, way), tail = front - wide;
  vec4 ink = vec4(0.); float px = fwidth(uv.y) * rows;
  float first = floor((front - uv.x * asp - .5 * (uv.y - .5) + reach * .9) / GAP);
  // From far to near. Sheets further back than these are hidden, and sheets further forward are not here yet.
  for (float k = max(0., first - 3.); k <= first; k++) {
    float near = mod(k, 2.), size = mix(.7, 1.05, near), seed = k * 7.3, edge = px / size;
    mat2 R = mat2(.866, .5, -.5, .866); vec2 p = R * (uv * vec2(asp, 1.)) * rows / size, cen = floor(p) + .5, c = transpose(R) * cen / rows * size;
    // Both ends slope so that the tongues, which bend upward, leave them as they would a real fire.
    float ahead = front - k * GAP - c.x - .5 * (c.y - .5), behind = c.x - .5 * (c.y - .5) - tail - .3 * near;
    float a = licks(vec2(-ahead * .9 - time * 1.3, c.y + .62 * ahead + seed)), b = licks(vec2(-behind * .9 - time * 1.3, c.y + .62 * behind + near * 5.3 + 31.));
    float heat = min(ahead / reach + 1.5 * (a - .42), behind / reach + 1.5 * (b - .42));
    float dot_ = .76 * S(0., .5, heat), cover = S(edge, -edge, length(p - cen) - dot_) * step(.02, dot_);
    vec3 tone = mix(mix(hot, lit, S(.15, .6, heat)), deep, S(.5, 1.25, heat)) * (1. - .3 * S(1.2, 2.2, heat));
    ink = mix(ink, vec4(tone, 1.), cover);
  }
  o = ink; }`;

export type Swoosh = { play: (tint: Tint, onCovered: () => void) => void; stop: () => void };

/** Prepares a flame that sweeps over the whole screen. Returns null if this browser cannot draw it. */
export function createSwoosh(): Swoosh | null {
  const canvas = document.createElement('canvas');
  canvas.className = 'swoosh';
  const context = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
  const built = context && buildProgram(context, head + wall);
  if (!context || !built) return null;
  const gl = context;
  const { program, at } = built;
  coverWithTriangle(gl);
  gl.useProgram(program);

  type Run = { tint: Tint; onCovered: () => void };
  let now: (Run & { from: number; covered: boolean }) | null = null;
  let next: Run | null = null;
  let frame = 0;

  function begin(run: Run) {
    // About a million pixels at most, so that large screens stay smooth.
    const density = Math.min(1.5, window.devicePixelRatio || 1, Math.sqrt(1.1e6 / (window.innerWidth * window.innerHeight)));
    canvas.width = Math.round(window.innerWidth * density);
    canvas.height = Math.round(window.innerHeight * density);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(at('asp'), window.innerWidth / window.innerHeight);
    gl.uniform1f(at('rows'), window.innerHeight / DOT);
    now = { ...run, from: 0, covered: false };
    document.body.append(canvas);
    whoosh(LENGTH / 1000);
    frame = requestAnimationFrame(draw);
  }

  function draw(time: number) {
    if (!now) return;
    now.from ||= time;
    const way = (time - now.from) / LENGTH;
    if (way >= COVERED && !now.covered) {
      now.covered = true;
      now.onCovered();
    }
    if (way >= 1) {
      canvas.remove();
      now = null;
      if (next) {
        const run = next;
        next = null;
        begin(run);
      }
      return;
    }
    gl.uniform1f(at('way'), way);
    gl.uniform1f(at('time'), time / 1000 % 600);
    gl.uniform3fv(at('lit'), tints[now.tint].lit);
    gl.uniform3fv(at('hot'), tints[now.tint].hot);
    gl.uniform3fv(at('deep'), tints[now.tint].deep);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frame = requestAnimationFrame(draw);
  }

  return {
    play(tint, onCovered) {
      const run = { tint, onCovered };
      // A quick second click takes over while the flames are still rising, or waits for them to pass.
      if (!now) begin(run);
      else if (!now.covered) Object.assign(now, run);
      else next = run;
    },
    stop() {
      cancelAnimationFrame(frame);
      canvas.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
