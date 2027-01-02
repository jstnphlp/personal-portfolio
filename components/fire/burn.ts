import { buildProgram, coverWithTriangle } from './engine';
import { head } from './shaders';
import { tints, type Tint } from './tints';

/** How long a picture takes to burn, in milliseconds. */
const LENGTH = 1700;
/** How long the dots of a new picture take to sharpen into it. */
const SHARPEN = 1500;
const DOT = 7;

// Every picture is printed in the site's blue. `sharp` goes from 0, flat dots like the flames, to 1, the clear picture.
// Each dot grows until it touches its neighbours, and the picture comes through it. At the edges the dots stay and thin out into the page.
const printing = `uniform vec4 box; uniform float cell;
float slope(){ return length(vec2(1. / asp, 1.)); }
float light(vec3 c){ return clamp((dot(c, vec3(.25, .6, .15)) - .03) / .965, 0., 1.); }
// Small text is darker than what surrounds it. Darkening it a little more keeps it easy to read.
vec3 ink(vec3 c, vec3 around){
  float l = light(c); l = max(0., l - .7 * max(0., light(around) - l) * S(.35, .55, l)); vec3 dark = vec3(.03, .07, .5), mid = vec3(.1, .22, 1.), pale = vec3(.76, .82, 1.);
  return l < .3 ? mix(dark, mid, l / .3) : l < .62 ? mix(mid, pale, (l - .3) / .32) : mix(pale, vec3(1.), pow((l - .62) / .38, 2.5));
}
vec4 printed(sampler2D picture, vec2 at, float sharp, float px){
  mat2 R = mat2(.866, .5, -.5, .866); vec2 size = vec2(asp, 1.), p = R * (at * size) * rows, cen = floor(p) + .5, d = transpose(R) * cen / rows;
  float clear = S(0., .45, sharp * 1.45 - (d.x / asp + d.y) * .5), rim = min(min(d.x, asp - d.x), min(d.y, 1. - d.y)) * rows;
  float edge = S(-2.3, 1.6, rim + 2.2 * (n(d * 9.) - .5));
  float dark = 1. - light(textureLod(picture, clamp(d / size, 0., 1.), cell).rgb);
  float r = mix(.8 * sqrt(S(.02, .9, dark)), .8, clear) * edge, w = px * rows, a = S(w, -w, length(p - cen) - r) * step(.03, r);
  return vec4(mix(mix(lit, deep, S(.2, .7, dark)), ink(texture(picture, clamp(at, 0., 1.), -.7).rgb, textureLod(picture, clamp(at, 0., 1.), cell + .6).rgb), clear), 1.) * a;
}
`;
const showing = `uniform sampler2D after; uniform float sharp;
void main(){ vec2 at = (uv - box.xy) / box.zw; o = printed(after, at, sharp, fwidth(at.y)); }`;

// The picture burns like paper, from its bottom left corner to its top right one.
// Every spot has its own moment to burn, so the edge is ragged and holes open ahead of it. Before a spot goes, it scorches, curls, chars and glows.
// Distances are in picture heights, measured from the bottom left corner of the picture.
const burning = `uniform vec2 has; uniform float way, was; uniform vec3 hot; uniform sampler2D before, after;
float ridge(vec2 p){ float r = 1. - abs(2. * n(p) - 1.); return r * r; }
// Long pointed tongues that sway and climb.
float licks(vec2 q){ q.x += .3 * (n(q * vec2(2.2, 2.) + 11.) - .5) + .09 * (n(q * vec2(7., 5.5)) - .5); return .6 * ridge(q * vec2(3.6, .8)) + .4 * ridge(q * vec2(8.5, 1.9) + 4.); }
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
  vec4 sheet = printed(before, at + bend, was, px) * has.x; vec3 old = sheet.rgb / max(sheet.a, .001); float grain = n(c * 34.) * .6 + n(c * 90.) * .4;
  old *= mix(vec3(1.), vec3(.74, .5, .3), S(.3, .1, l + .1 * (grain - .5)));
  old = mix(old, vec3(.07, .045, .04), S(.15, .045, l + .07 * (grain - .5)));
  // Sparks crawl through the char, and the very edge glows.
  float ember = S(.075, .01, l) * S(.52, .8, n(c * 48. + time * 1.5)); old = mix(old, mix(lit, hot, ember), ember * .9);
  float glow = S(.03, .004, l); old = mix(old, mix(lit, mix(hot, vec3(1.), .45), S(.014, .0, l)), glow);
  // The new picture lies underneath, in the shadow of the old one.
  vec4 fresh = over(printed(after, at, 0., px) * has.y, vec4(0., 0., .05, .3) * has.x * S(-.07, .0, l) * inside);
  vec4 paper = mix(vec4(old, 1.) * sheet.a, vec4(mix(lit, hot, .6), 1.) * glow * inside, 1. - has.x);
  vec4 page = mix(fresh, paper, S(-px, px, l));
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
  /** Burns `before` away to show `after` in dots, which then sharpen. Either can be null for blank paper. Calls `onDone` when the fire is out. */
  burn: (before: Media | null, after: Media | null, tint: Tint, onDone: () => void) => void;
  stop: () => void;
};

const isVideo = (picture: Media | null) => picture instanceof HTMLVideoElement;

/** Prints and burns pictures on `canvas`, which reaches past `frame` on every side so the flames have room. Returns null if this browser cannot draw it. */
export function createBurner(canvas: HTMLCanvasElement, frame: HTMLElement): Burner | null {
  const context = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
  const fire = context && buildProgram(context, head + printing + burning);
  const press = context && buildProgram(context, head + printing + showing);
  if (!context || !fire || !press) return null;
  const gl = context;
  coverWithTriangle(gl);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const textures = [gl.createTexture(), gl.createTexture()];
  const crop = document.createElement('canvas');
  let request = 0;
  let sharp = 1;

  /** Copies a picture to the graphics card. Recordings already have the shape of the frame. Images are cropped the way the page shows them. */
  function load(unit: number, picture: Media | null) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
    const pen = crop.getContext('2d');
    if (pen && picture instanceof HTMLImageElement) {
      const { width, height } = crop;
      const scale = Math.max(width / picture.naturalWidth, height / picture.naturalHeight);
      const [x, y] = getComputedStyle(picture).objectPosition.split(' ').map((part) => parseFloat(part) / 100);
      const w = picture.naturalWidth * scale;
      const h = picture.naturalHeight * scale;
      pen.drawImage(picture, (width - w) * x, (height - h) * y, w, h);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture instanceof HTMLVideoElement ? picture : crop);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /** Fits the drawing to the page with at most `most` pixels, and gets a program ready to draw. */
  function prepare({ program, at }: NonNullable<typeof fire>, most: number, tint: Tint, picture: Media | null) {
    const outer = canvas.getBoundingClientRect();
    const inner = frame.getBoundingClientRect();
    const density = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(most / (outer.width * outer.height)));
    canvas.width = Math.round(outer.width * density);
    canvas.height = Math.round(outer.height * density);
    crop.width = Math.round(inner.width * density);
    crop.height = Math.round(inner.height * density);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(program);
    gl.uniform1i(at('before'), 0);
    gl.uniform1i(at('after'), 1);
    gl.uniform4f(at('box'), (inner.left - outer.left) / outer.width, (outer.bottom - inner.bottom) / outer.height, inner.width / outer.width, inner.height / outer.height);
    gl.uniform1f(at('asp'), inner.width / inner.height);
    gl.uniform1f(at('rows'), inner.height / DOT);
    // How far to shrink a picture so that one of its pixels covers a dot.
    const height = picture instanceof HTMLVideoElement ? picture.videoHeight : crop.height;
    gl.uniform1f(at('cell'), Math.log2(Math.max(1, (height * DOT) / inner.height)));
    gl.uniform3fv(at('lit'), tints[tint].lit);
    gl.uniform3fv(at('deep'), tints[tint].deep);
    gl.uniform3fv(at('hot'), tints[tint].hot);
  }

  /** Sharpens the picture that just arrived, then keeps up with it if it moves. */
  const show = (picture: Media, tint: Tint) => {
    let from = 0;
    let drawn = '';
    let size = '';
    const draw = (now: number) => {
      from ||= now;
      sharp = Math.min(1, (now - from) / SHARPEN);
      const { clientWidth, clientHeight } = canvas;
      const time = picture instanceof HTMLVideoElement ? picture.currentTime : 0;
      const state = [sharp, time, clientWidth, clientHeight].join();
      const { top, bottom } = frame.getBoundingClientRect();
      if (state !== drawn && clientWidth && bottom > 0 && top < window.innerHeight) {
        drawn = state;
        const fits = `${clientWidth},${clientHeight}`;
        const resized = fits !== size;
        size = fits;
        if (resized) prepare(press, 4e6, tint, picture);
        if (resized || isVideo(picture)) load(1, picture);
        gl.uniform1f(press.at('sharp'), sharp);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      request = requestAnimationFrame(draw);
    };
    draw(performance.now());
  };

  return {
    burn(before, after, tint, onDone) {
      cancelAnimationFrame(request);
      prepare(fire, 1.3e6, tint, after ?? before);
      load(0, before);
      load(1, after);
      gl.uniform2f(fire.at('has'), before ? 1 : 0, after ? 1 : 0);
      gl.uniform1f(fire.at('was'), sharp);
      let from = 0;
      const draw = (now: number) => {
        from ||= now;
        const way = Math.min(1, (now - from) / LENGTH);
        gl.uniform1f(fire.at('way'), way);
        gl.uniform1f(fire.at('time'), (now / 1000) % 600);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (way < 1) {
          request = requestAnimationFrame(draw);
          return;
        }
        onDone();
        if (after) show(after, tint);
      };
      // Draws at once, so the page never shows a gap between two pictures.
      draw(performance.now());
      sharp = 0;
    },
    stop() {
      cancelAnimationFrame(request);
    },
  };
}
