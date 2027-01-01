import { whoosh } from '@/lib/sound';
import { buildProgram, coverWithTriangle } from './engine';
import { head } from './shaders';
import { tints, type Tint } from './tints';

/** How long the flames take to cross the screen, in milliseconds. */
const LENGTH = 1300;
/** The part of the way through at which the whole screen is covered. */
const COVERED = 0.5;
const DOT = 15;

// A wall of flame that climbs the screen on a slant. Its front and tail break into tongues and dots.
const wall = `uniform float way;
float waves(vec2 p){ return .6 * n(p) + .28 * n(p * 2.1 + 7.) + .12 * n(p * 4.3 + 3.); }
void main(){
  mat2 R = mat2(.866, .5, -.5, .866); vec2 p = R * (uv * vec2(asp, 1.)) * rows, cen = floor(p) + .5, c = transpose(R) * cen / rows;
  float front = mix(-.5, 4.15, way) + .36 * (c.x / asp - .5), tail = front - 2.7;
  float tongues = 1.1 * (waves(vec2(c.x * 3.4, c.y * .9 - time * 2.6)) - .5), ash = 1.1 * (waves(vec2(c.x * 3. + 20., c.y * .8 - time * 2.)) - .5);
  float heat = S(0., .34, front + tongues * .55 - c.y) * S(0., .34, c.y - tail - ash * .55);
  float edge = fwidth(p.x) * .75, far = length(p - cen), a = S(edge, -edge, far - heat * .74) * step(.02, heat);
  // Inside the wall, lighter dots follow the rising strands.
  float strand = waves(vec2(c.x * 5., c.y * 1.3 - time * 3.2)), glow = S(edge, -edge, far - .46 * S(.5, .78, strand) * heat);
  o = vec4(mix(deep, lit, glow) * a, a); }`;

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
    const density = Math.min(1.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(window.innerWidth * density);
    canvas.height = Math.round(window.innerHeight * density);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(at('asp'), window.innerWidth / window.innerHeight);
    gl.uniform1f(at('rows'), window.innerHeight / DOT);
    now = { ...run, from: 0, covered: false };
    document.body.append(canvas);
    whoosh();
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
