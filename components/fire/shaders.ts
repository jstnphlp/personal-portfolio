// The fire is a small gas simulation that runs on the graphics card.
// Every program below is a WebGL 2 fragment shader and starts with `head`.

export const quad = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

export const head = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform float asp, time, zoom; uniform vec2 mid; uniform sampler2D heat, vel, aux; uniform float rows, turn, fade;
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1,0)), f.x), mix(h1(i + vec2(0,1)), h1(i + vec2(1,1)), f.x), f.y); }
#define S(a,b,x) smoothstep(a,b,x)
#define P ((uv * 2. - 1.) * vec2(asp, 1.) * zoom + mid)
// Each flame is a round-bottomed shape that narrows to a swaying tip. x, base, half width, height.
uniform vec4 fire[9]; uniform int fires; uniform float lean;
// For a point: how far across its nearest flame (1 is the edge), how far up, distance from the middle, and how fast the sides close.
vec4 shape(vec2 p){ vec4 sum = vec4(0.); float tot = 0.;
  for (int i = 0; i < 9; i++) { if (i >= fires) break; vec4 f = fire[i]; float k = float(i), H = f.w * (.86 + .2 * n(vec2(time * .9, k * 7.3))), u = (p.y - f.y) / H, q = clamp(u, 0., 1.);
    float c = f.x * (1. + lean * pow(q, 1.3)) + H * .15 * (sin(q * 4.2 - time * 1.5 + k * 2.1) + .35 * sin(q * 9. - time * 2.9 + k)) * pow(q, 1.4), w = f.z * sqrt(8.6 * q * pow(1. - q, 2.6) + .0003), a = abs(p.x - c) / w + 14. * max(u - 1., 0.) + 45. * max(-u, 0.);
    float g = exp(-min(a, 12.) / .06); tot += g; sum += g * vec4(0., u, p.x - c, clamp(.5 * (1. / max(q, .06) - 2.6 / max(1. - q, .1)) / H, -4., 4.)); }
  sum /= max(tot, 1e-30); sum.x = -.06 * log(max(tot, 1e-30)); return sum; }
#define V4(at,e) (.25 * (texture(vel, at + vec2(e.x, 0.)).xy + texture(vel, at - vec2(e.x, 0.)).xy + texture(vel, at + vec2(0., e.y)).xy + texture(vel, at - vec2(0., e.y)).xy))
#define L(x,l) textureLod(heat, x, l)
`;

export const passes = {
  // Carry the air along with itself, lift it where it is hot, and let small eddies grow.
  move: `uniform float rise, swirl, dt; uniform vec4 hand; uniform vec2 px;
void main(){ vec2 v = texture(vel, uv - dt * texture(vel, uv).xy / (vec2(2. * asp, 2.) * zoom)).xy, p = P; v = mix(v, V4(uv, px), .14); float t = textureLod(heat, uv, 0.).r;
  float l = texture(aux, uv - vec2(px.x, 0)).r, r = texture(aux, uv + vec2(px.x, 0)).r, d = texture(aux, uv - vec2(0, px.y)).r, u = texture(aux, uv + vec2(0, px.y)).r, m = texture(aux, uv).r;
  vec2 g = vec2(abs(u) - abs(d), abs(r) - abs(l)); g /= length(g) + .6; v += dt * swirl * .05 * clamp(m, -24., 24.) * vec2(g.x, -g.y);
  v.y += dt * rise * t; v.x += dt * t * 7. * (.7 * n(vec2(p.x * 2.6, p.y * 2.6 - time * 1.9)) + .8 * n(vec2(p.x * 6. + 9., p.y * 6. - time * 3.4)) - .75);
  float up = S(-.4, .45, p.y); v += dt * 2.6 * S(.0, .4, t) * (vec2(0., 1.2 + .5 * up) - v) * vec2(.5, .6);
  v += hand.zw * exp(-dot(p - hand.xy, p - hand.xy) * 34.) * dt * 9.; v *= 1. - dt * mix(3.2, .4, S(.0, .25, t)); o = vec4(v, 0., 1.); }`,
  curl: `uniform vec2 px; void main(){ o = vec4((texture(vel, uv + vec2(px.x, 0)).y - texture(vel, uv - vec2(px.x, 0)).y - texture(vel, uv + vec2(0, px.y)).x + texture(vel, uv - vec2(0, px.y)).x) * .25 / px.y, 0., 0., 1.); }`,
  // Burning gas expands, which is what makes the tongues billow.
  div: `uniform vec2 px; void main(){ float d = (texture(vel, uv + vec2(px.x, 0)).x - texture(vel, uv - vec2(px.x, 0)).x + texture(vel, uv + vec2(0, px.y)).y - texture(vel, uv - vec2(0, px.y)).y) * .5; o = vec4(d - S(.6, 1., textureLod(heat, uv, 0.).r) * S(-.15, -.5, P.y) * 5. * px.y * zoom, 0., 0., 1.); }`,
  press: `uniform vec2 px; void main(){ o = vec4((texture(vel, uv + vec2(px.x, 0)).r + texture(vel, uv - vec2(px.x, 0)).r + texture(vel, uv + vec2(0, px.y)).r + texture(vel, uv - vec2(0, px.y)).r - texture(aux, uv).r) * .25, 0., 0., 1.); }`,
  fix: `uniform vec2 px; void main(){ vec2 v = texture(vel, uv).xy - .5 * vec2(texture(aux, uv + vec2(px.x, 0)).r - texture(aux, uv - vec2(px.x, 0)).r, texture(aux, uv + vec2(0, px.y)).r - texture(aux, uv - vec2(0, px.y)).r); vec2 b = S(vec2(0.), vec2(.03), uv) * S(vec2(0.), vec2(.03), 1. - uv); o = vec4(v * b.x * b.y, 0., 1.); }`,
  // r is heat, g is which strand of the fire this is, b is its age.
  burn: `uniform float cool, width, tongue, dt; uniform vec4 hand; uniform float press;
void main(){ vec2 p = P; vec4 f = shape(p); vec2 e1 = 1.5 / vec2(textureSize(vel, 0));
  vec2 flow = V4(uv, e1) * vec2(.9, .7) + vec2(f.z * f.w, .5) * S(2.2, .9, f.x);
  vec4 q = textureLod(heat, uv - dt * flow / (vec2(2. * asp, 2.) * zoom), 0.);
  float id = q.r > .004 ? q.g / q.r : 0., age = q.b + dt, t = q.r;
  t = max(0., t - dt * cool * max(.5, .95 + tongue * 2.4 * (n(vec2(id * 5.5 + p.x * 1.5, time * .7)) - .42)) * (.5 + n(p * vec2(8., 4.) - vec2(0., time * 2.4))) * (.55 + 18. * S(.92, 1.3, f.x) + 1.3 * S(.55, 1., f.y)));
  float e = S(1.02, .35, f.x) * S(.66, .18, f.y) * (.72 + .4 * n(vec2(p.x * 7. + 3., p.y * 5. - time * 2.8))); e = max(e, press * S(.16, .0, length(p - hand.xy)));
  float b = .22 * S(0., .3, e); id = mix(id, .5 + .5 * clamp(f.x * sign(f.z), -1., 1.), q.r < .02 ? 1. : b); age *= 1. - b; t = max(t, mix(t, e, .3));
  o = vec4(t, id * t, age, 1.); }`,
  show: `void main(){
  mat2 R = mat2(.866, .5, -.5, .866); vec2 p = R * (uv * vec2(asp, 1.)) * rows, cen = floor(p) + .5, fr = p - cen;
  vec2 cu = (transpose(R) * cen / rows) / vec2(asp, 1.); float t = L(cu, max(0., log2(460. / rows) - 1.)).r;
  // Dots grow with the heat, then shrink again where the fire is hottest, so the paper shines through.
  // With fade, they also shrink to nothing toward the bottom, so the fire never ends in a straight line.
  float d = S(.02, .42, t) * (1. - .72 * S(.48, .98, t)) * .50 * turn * S(0., max(fade, 1e-4), cu.y), w = fwidth(p.x) * .75, a = S(w, -w, length(fr) - d) * step(.05, d);
  o = vec4(mix(vec3(.16,.32,1.), vec3(.05,.12,.94), S(.1, .4, t)) * a, a);
   }`
};

export type Pass = keyof typeof passes;
