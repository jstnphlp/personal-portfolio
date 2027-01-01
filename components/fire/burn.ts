import { buildProgram, coverWithTriangle } from './engine';
import { head } from './shaders';
import { tints, type Tint } from './tints';

/** How long a picture takes to burn, in milliseconds. */
const LENGTH = 1300;
const DOT = 9;

// Fire climbs the picture. Above the fire is the old picture, scorched where the flames touch it. Below it is the new one.
// Distances are in picture heights, measured from the bottom left corner of the picture.
const burning = `uniform vec4 box; uniform vec2 has; uniform float way, line; uniform vec3 hot; uniform sampler2D before, after;
float ridge(vec2 p){ float r = 1. - abs(2. * n(p) - 1.); return r * r; }
// Long pointed tongues that sway and climb.
float licks(vec2 q){ q.x += .3 * (n(q * vec2(2.2, 2.) + 11.) - .5) + .09 * (n(q * vec2(7., 5.5)) - .5); return .6 * ridge(q * vec2(3.6, .8)) + .4 * ridge(q * vec2(8.5, 1.9) + 4.); }
float edge(float x){ return mix(-.12, 1.1, way) + .1 * (n(vec2(x * 2.6, 3. + way * 2.)) - .5) + .035 * (n(vec2(x * 13., way * 5.)) - .5); }
vec4 over(vec4 top, vec4 under){ return top + under * (1. - top.a); }
void main(){
  vec2 at = (uv - box.xy) / box.zw, c = at * vec2(asp, 1.); float ahead = c.y - edge(c.x), px = fwidth(c.y);
  float inside = step(0., min(min(at.x, at.y), min(1. - at.x, 1. - at.y)));
  vec3 old = texture(before, at).rgb; old = mix(old, deep * .35, S(.1, .0, ahead + .05 * n(c * 22.))) ;
  vec4 page = mix(vec4(texture(after, at).rgb, 1.) * has.y, vec4(old, 1.) * has.x, S(-px, px, ahead)) * inside;
  // Two rows of flames stand on the burning edge: a pale one behind and a darker one in front.
  float power = S(0., .12, way) * S(1., .8, way), sides = S(-.03, .06, c.x) * S(asp + .03, asp - .06, c.x);
  vec2 rim = min(at, 1. - at) * vec2(asp, 1.); page.rgb = mix(page.rgb, deep, .2 * step(min(rim.x, rim.y), line) * page.a);
  for (float k = 0.; k < 2.; k++) {
    mat2 R = mat2(.866, .5, -.5, .866); float size = mix(.75, 1., k); vec2 p = R * c * rows / size, cen = floor(p) + .5, d = transpose(R) * cen / rows * size;
    float up = d.y - edge(d.x) + .03, tall = mix(.42, .25, k) * mix(.45, 1., power) * mix(.7, 1.15, n(vec2(d.x * 1.7 + k * 9., time * 1.5)));
    float heat = (1. - up / tall + 1.7 * (licks(vec2(d.x + k * 7.3, d.y * .9 - time * 1.5)) - .42)) * S(-.045, .03, up) * sides * power;
    float w = px * rows / size, r = .76 * S(.05, .5, heat), a = S(w, -w, length(p - cen) - r) * step(.03, r);
    vec3 tone = k < 1. ? mix(hot, lit, S(.35, 1., heat)) : mix(mix(lit, deep, S(.1, .6, heat)), hot, S(.9, 1.35, heat));
    page = over(vec4(tone, 1.) * a, page);
  }
  o = page; }`;

type Media = HTMLImageElement | HTMLVideoElement;

export type Burner = {
  /** Burns `before` away to show `after`. Either can be null for blank paper. */
  burn: (before: Media | null, after: Media | null, tint: Tint, onDone: () => void) => void;
  stop: () => void;
};

/** Burns pictures on `canvas`, which reaches past `frame` on every side so the flames have room. Returns null if this browser cannot draw it. */
export function createBurner(canvas: HTMLCanvasElement, frame: HTMLElement): Burner | null {
  const context = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
  const built = context && buildProgram(context, head + burning);
  if (!context || !built) return null;
  const gl = context;
  const { program, at } = built;
  coverWithTriangle(gl);
  gl.useProgram(program);
  const textures = (['before', 'after'] as const).map((name, unit) => {
    gl.uniform1i(at(name), unit);
    return gl.createTexture();
  });
  const crop = document.createElement('canvas');
  let request = 0;

  /** Copies a picture to the graphics card, cropped the way the page shows it. */
  function load(unit: number, picture: Media | null) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
    const pen = crop.getContext('2d');
    if (pen && picture) {
      const { width, height } = crop;
      const [fullWidth, fullHeight] = picture instanceof HTMLVideoElement ? [picture.videoWidth, picture.videoHeight] : [picture.naturalWidth, picture.naturalHeight];
      const scale = Math.max(width / fullWidth, height / fullHeight);
      const [x, y] = getComputedStyle(picture).objectPosition.split(' ').map((part) => parseFloat(part) / 100);
      const w = fullWidth * scale;
      const h = fullHeight * scale;
      pen.drawImage(picture, (width - w) * x, (height - h) * y, w, h);
    }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, crop);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  return {
    burn(before, after, tint, onDone) {
      cancelAnimationFrame(request);
      const outer = canvas.getBoundingClientRect();
      const inner = frame.getBoundingClientRect();
      const density = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2e6 / (outer.width * outer.height)));
      canvas.width = Math.round(outer.width * density);
      canvas.height = Math.round(outer.height * density);
      crop.width = Math.round(inner.width * density);
      crop.height = Math.round(inner.height * density);
      gl.viewport(0, 0, canvas.width, canvas.height);
      load(0, before);
      load(1, after);
      gl.uniform4f(at('box'), (inner.left - outer.left) / outer.width, (outer.bottom - inner.bottom) / outer.height, inner.width / outer.width, inner.height / outer.height);
      gl.uniform2f(at('has'), before ? 1 : 0, after ? 1 : 0);
      gl.uniform1f(at('line'), 1 / inner.height);
      gl.uniform1f(at('asp'), inner.width / inner.height);
      gl.uniform1f(at('rows'), inner.height / DOT);
      gl.uniform3fv(at('lit'), tints[tint].lit);
      gl.uniform3fv(at('deep'), tints[tint].deep);
      gl.uniform3fv(at('hot'), tints[tint].hot);

      let from = 0;
      const draw = (now: number) => {
        from ||= now;
        const way = Math.min(1, (now - from) / LENGTH);
        gl.uniform1f(at('way'), way);
        gl.uniform1f(at('time'), (now / 1000) % 600);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (way < 1) request = requestAnimationFrame(draw);
        else onDone();
      };
      // Draws at once, so the page never shows a gap between the picture and its copy.
      draw(performance.now());
    },
    stop() {
      cancelAnimationFrame(request);
    },
  };
}
