import { buildProgram, coverWithTriangle } from './engine';
import { head } from './shaders';
import { tints, type Tint } from './tints';

/** How long a picture takes to burn, in milliseconds. */
const LENGTH = 1700;
const DOT = 7;

// The picture burns like paper, from its bottom left corner to its top right one.
// Every spot has its own moment to burn, so the edge is ragged and holes open ahead of it. Before a spot goes, it scorches, curls, chars and glows.
// Distances are in picture heights, measured from the bottom left corner of the picture.
const burning = `uniform vec4 box; uniform vec2 has; uniform float way, line; uniform vec3 hot; uniform sampler2D before, after;
float ridge(vec2 p){ float r = 1. - abs(2. * n(p) - 1.); return r * r; }
// Long pointed tongues that sway and climb.
float licks(vec2 q){ q.x += .3 * (n(q * vec2(2.2, 2.) + 11.) - .5) + .09 * (n(q * vec2(7., 5.5)) - .5); return .6 * ridge(q * vec2(3.6, .8)) + .4 * ridge(q * vec2(8.5, 1.9) + 4.); }
float slope(){ return length(vec2(1. / asp, 1.)); }
// How far the fire still has to go before it reaches this spot. Below zero, the spot is gone.
float left(vec2 c){
  float rough = .26 * (n(c * 3.1 + 5.) - .5) + .11 * (n(c * 8.3) - .5) + .05 * (n(c * 21.) - .5) + .022 * (n(c * 55.) - .5);
  float hole = .2 * S(.72, .95, n(c * 4.3 + 40.));
  return (c.x / asp + c.y) / slope() + rough - hole - mix(-.42, 2. / slope() + .32, way);
}
vec4 over(vec4 top, vec4 under){ return top + under * (1. - top.a); }
void main(){
  vec2 at = (uv - box.xy) / box.zw, c = at * vec2(asp, 1.); float l = left(c), px = fwidth(c.y);
  float inside = step(0., min(min(at.x, at.y), min(1. - at.x, 1. - at.y)));
  // The paper buckles in the heat.
  vec2 bend = (vec2(n(c * 7. + 3.), n(c * 7. + 60.)) - .5) * .07 * S(.2, .0, l);
  vec3 old = texture(before, at + bend).rgb; float grain = n(c * 34.) * .6 + n(c * 90.) * .4;
  old *= mix(vec3(1.), vec3(.74, .5, .3), S(.3, .1, l + .1 * (grain - .5)));
  old = mix(old, vec3(.07, .045, .04), S(.15, .045, l + .07 * (grain - .5)));
  // Sparks crawl through the char, and the very edge glows.
  float ember = S(.075, .01, l) * S(.52, .8, n(c * 48. + time * 1.5)); old = mix(old, mix(lit, hot, ember), ember * .9);
  float glow = S(.03, .004, l); old = mix(old, mix(lit, mix(hot, vec3(1.), .45), S(.014, .0, l)), glow);
  // The new picture lies underneath, in the shadow of the old one.
  vec3 fresh = texture(after, at).rgb * (1. - .45 * has.x * S(-.07, .0, l));
  vec4 paper = mix(vec4(old, 1.) * has.x, vec4(mix(lit, hot, .6), 1.) * glow, 1. - has.x);
  vec4 page = mix(vec4(fresh, 1.) * has.y, paper, S(-px, px, l)) * inside;
  vec2 rim = min(at, 1. - at) * vec2(asp, 1.); page.rgb = mix(page.rgb, deep, .2 * step(min(rim.x, rim.y), line) * page.a);
  // Flames stand on the burning edge in clumps, with gaps that show the char. A pale row is behind and a darker one in front.
  float power = S(1., .86, way), near = 0.;
  for (float k = 0.; k < 2.; k++) {
    mat2 R = mat2(.866, .5, -.5, .866); float size = mix(.7, .9, k); vec2 p = R * c * rows / size, cen = floor(p) + .5, d = transpose(R) * cen / rows * size;
    float up = left(d) * slope(), clump = S(.42, .72, n(vec2((d.x - d.y * .6) * 2.9 + k * 13., time * .9 + k * 5.)));
    float tall = mix(.36, .2, k) * clump * power + .001, sides = S(-.02, .03, d.x) * S(asp + .02, asp - .03, d.x) * S(-.03, .0, d.y) * step(d.y - up, 1.02);
    float heat = (1. - up / tall + 1.5 * (licks(vec2(d.x + k * 7.3, d.y * .9 - time * 1.7)) - .42)) * S(-.035, .0, up) * sides * S(.02, .1, tall);
    float w = px * rows / size, r = .76 * S(.05, .6, heat), a = S(w, -w, length(p - cen) - r) * step(.03, r);
    vec3 tone = k < 1. ? mix(hot, lit, S(.5, 1.3, heat)) : mix(mix(hot, lit, S(.1, .45, heat)), deep, S(.45, 1., heat));
    page = over(vec4(tone, 1.) * a, page);
  }
  // Sparks break off and float away.
  for (float k = 0.; k < 2.; k++) {
    vec2 q = c * mix(15., 23., k) - vec2(time * .9 + .5 * sin(c.y * 7. + time * 3. + k), time * mix(6., 9., k)), cell = floor(q); float luck = h1(cell + k * 31.);
    vec2 spot = .25 + .5 * vec2(h1(cell + 7.), h1(cell + 19.)); float l2 = (c.x / asp + c.y) / slope() - mix(-.42, 2. / slope() + .32, way);
    float size = .13 * S(.8, 1., luck) * S(.62, .1, l2) * S(-.16, .02, l2) * power, w = px * mix(15., 23., k);
    float a = S(w, -w, length(q - cell - spot) - size) * step(.02, size); page = over(vec4(mix(lit, hot, luck), 1.) * a, page);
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
      const density = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(1.3e6 / (outer.width * outer.height)));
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
