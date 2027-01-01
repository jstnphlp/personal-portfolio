import { whoosh } from '@/lib/sound';
import { buildProgram, coverWithTriangle } from './engine';
import { head } from './shaders';
import { tints, type Tint } from './tints';

/** How long the fireball takes to cross the screen, in milliseconds. */
const LENGTH = 800;
const DOT = 11;
/** fireball.webp holds this many moments of a simulated fireball flying left, one above the other. Brighter is hotter. */
const FRAMES = 20;

/** How far the front of the fireball travels, in screen heights, and where it is when the whole screen is covered. */
const path = (asp: number) => ({ distance: asp + 1.75 * (asp + 1.3), covered: asp + 0.8 });

// A fireball as tall as the screen that flies from left to right and leaves a torn, curling trail.
// It is printed twice: small dark dots behind, and larger bright dots in front.
const fireball = `uniform float front, moment, solid; uniform vec3 hot; uniform sampler2D flames;
float look(vec2 q, float k){ vec2 size = vec2(textureSize(flames, 0)); float tall = size.y / ${FRAMES}., y = clamp(fract(q.y) * tall, .5, tall - .5); return texture(flames, vec2(q.x, (k * tall + y) / size.y)).r; }
// The heat of the fireball, where d is how far this is behind its front.
float burn(float d, float y, float zoom, float slip){ vec2 q = vec2((.5 + d / zoom) / 5.2, y / zoom + slip); float k = min(moment, ${FRAMES - 1}.);
  return d < -.4 * zoom || q.x > 1. ? 0. : mix(look(q, floor(k)), look(q, min(floor(k) + 1., ${FRAMES - 1}.)), fract(k)); }
vec3 sheet(float size, float px){ mat2 R = mat2(.866, .5, -.5, .866); vec2 p = R * (uv * vec2(asp, 1.)) * rows / size, cen = floor(p) + .5; return vec3(transpose(R) * cen / rows * size, length(p - cen)); }
void main(){
  float px = fwidth(uv.y) * rows, zoom = (asp + 1.3) / 2.2;
  vec3 s = sheet(.66, px); float d = front - s.x - .7 * (s.y - .45) * (s.y - .45);
  // The middle is always solid, so the page can change behind it.
  float t = burn(d + .1, 1. - s.y, zoom * .8, .37), body = S(.15, .62, d + .5 * (t - .5)) * S(solid + .6, solid, d - .5 * (t - .5)), r = .88 * max(S(.04, .4, t), body), e = px / .66;
  float a = S(e, -e, s.z - r) * step(.03, r); vec3 ink = mix(deep * .72, mix(deep, lit, .35), S(.2, .8, t));
  s = sheet(1., px); d = front - s.x - .7 * (s.y - .45) * (s.y - .45);
  t = burn(d, s.y, zoom, 0.); r = .76 * S(.1, .5, t); float b = S(px, -px, s.z - r) * step(.03, r);
  ink = mix(ink, mix(mix(deep, lit, S(.15, .5, t)), hot, S(.5, .95, t)), b); a = max(a, b);
  o = vec4(ink * a, a); }`;

export type Swoosh = { play: (tint: Tint, onCovered: () => void) => void; stop: () => void };

/** Prepares a flame that sweeps over the whole screen. Returns null if this browser cannot draw it. */
export function createSwoosh(): Swoosh | null {
  const canvas = document.createElement('canvas');
  canvas.className = 'swoosh';
  const context = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
  const built = context && buildProgram(context, head + fireball);
  if (!context || !built) return null;
  const gl = context;
  const { program, at } = built;
  coverWithTriangle(gl);
  gl.useProgram(program);

  // Until the picture has loaded, projects change without the fireball.
  let ready = false;
  const picture = new Image();
  picture.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    ready = true;
  };
  picture.src = '/fire/fireball.webp';

  type Run = { tint: Tint; onCovered: () => void };
  let now: (Run & { from: number; covered: boolean; distance: number; coveredAt: number }) | null = null;
  let next: Run | null = null;
  let frame = 0;

  function begin(run: Run) {
    // About a million pixels at most, so that large screens stay smooth.
    const density = Math.min(1.5, window.devicePixelRatio || 1, Math.sqrt(1.1e6 / (window.innerWidth * window.innerHeight)));
    canvas.width = Math.round(window.innerWidth * density);
    canvas.height = Math.round(window.innerHeight * density);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const asp = window.innerWidth / window.innerHeight;
    const { distance, covered } = path(asp);
    gl.uniform1f(at('asp'), asp);
    gl.uniform1f(at('solid'), asp + 1.5);
    gl.uniform1f(at('rows'), window.innerHeight / DOT);
    now = { ...run, from: 0, covered: false, distance, coveredAt: covered / distance };
    document.body.append(canvas);
    whoosh(LENGTH / 1000, now.coveredAt);
    frame = requestAnimationFrame(draw);
  }

  function draw(time: number) {
    if (!now) return;
    now.from ||= time;
    const way = (time - now.from) / LENGTH;
    if (way >= now.coveredAt && !now.covered) {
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
    gl.uniform1f(at('front'), way * now.distance);
    gl.uniform1f(at('moment'), way * FRAMES);
    gl.uniform3fv(at('lit'), tints[now.tint].lit);
    gl.uniform3fv(at('hot'), tints[now.tint].hot);
    gl.uniform3fv(at('deep'), tints[now.tint].deep);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frame = requestAnimationFrame(draw);
  }

  return {
    play(tint, onCovered) {
      if (!ready) return onCovered();
      const run = { tint, onCovered };
      // A quick second click takes over before the screen is covered, or waits for them to pass.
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
