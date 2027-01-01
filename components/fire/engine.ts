import { sceneFor, ZOOM, type SceneName } from './scenes';
import { head, passes, quad, type Pass } from './shaders';
import { tints, type Tint } from './tints';

export type Fire = { reprint: (tint: Tint | null) => void; stop: () => void };

type Target = { texture: WebGLTexture; buffer: WebGLFramebuffer; w: number; h: number };
type Program = { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };
type Targets = { air: Target[]; pressure: Target[]; curl: Target; spread: Target; heat: Target[] };

/** Sizes of the simulation, in cells from top to bottom. */
const AIR_ROWS = 190;
const HEAT_ROWS = 460;
const FRAME = 1 / 60;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** Lights a fire inside `host`. Returns null if this browser cannot draw it. */
export function lightFire(host: HTMLElement, name: SceneName, firstTint: Tint | null, onLost: () => void): Fire | null {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
  if (!context || !(context.getExtension('EXT_color_buffer_float') || context.getExtension('EXT_color_buffer_half_float'))) return null;
  const gl = context;

  const programs = {} as Record<Pass, Program>;
  for (const key of Object.keys(passes) as Pass[]) {
    const built = buildProgram(gl, head + passes[key]);
    if (!built) return null;
    programs[key] = built;
  }

  coverWithTriangle(gl);

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 9, y: 9, vx: 0, vy: 0, press: 0 };
  let scene = sceneFor(name, 1);
  let time = scene.startAt;
  let aspect = 1;
  let targets: Targets | null = null;
  let settling = 0;
  let ink = 0; // 0 is blank paper, 1 is fully printed dots
  let erasing = false;
  let tint = firstTint ?? 'blue';
  let nextTint = firstTint; // null puts the fire out
  let frame = 0;
  let last = 0;
  let resizeTimer = 0;

  function draw(pass: Pass, to: Target | null, textures: Record<string, Target>, values: Record<string, number> = {}) {
    const { program, at } = programs[pass];
    gl.useProgram(program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.buffer : null);
    gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height);
    Object.entries(textures).forEach(([key, target], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, target.texture);
      gl.uniform1i(at(key), i);
    });
    const all = { asp: aspect, time, zoom: ZOOM, dt: FRAME, lean: scene.lean, fade: scene.fade, rows: canvas.clientHeight / scene.dot, turn: ink * ink * (3 - 2 * ink), ...values };
    for (const [key, value] of Object.entries(all)) gl.uniform1f(at(key), value);
    gl.uniform4fv(at('fire'), scene.flames.flat());
    gl.uniform1i(at('fires'), scene.flames.length);
    gl.uniform4f(at('hand'), pointer.x, pointer.y, pointer.vx, pointer.vy);
    if (to) gl.uniform2f(at('px'), 1 / to.w, 1 / to.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Moves the fire forward by one sixtieth of a second. */
  function step({ air, pressure, curl, spread, heat }: Targets) {
    time += FRAME;
    draw('curl', curl, { vel: air[0] });
    draw('move', air[1], { vel: air[0], heat: heat[0], aux: curl }, { rise: 2.6, swirl: 6 });
    air.reverse();
    draw('div', spread, { vel: air[0], heat: heat[0] });
    for (let i = 0; i < 18; i++) {
      draw('press', pressure[1], { vel: pressure[0], aux: spread });
      pressure.reverse();
    }
    draw('fix', air[1], { vel: air[0], aux: pressure[0] });
    air.reverse();
    draw('burn', heat[1], { heat: heat[0], vel: air[0] }, { cool: 1, tongue: 0.8, press: pointer.press });
    heat.reverse();
    pointer.vx *= 0.86;
    pointer.vy *= 0.86;
    pointer.press *= 0.9;
  }

  function steps(count: number, on: Targets) {
    for (let i = 0; i < count; i++) step(on);
  }

  /** Prints the heat as dots. */
  function paint({ heat }: Targets) {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, heat[0].texture);
    gl.generateMipmap(gl.TEXTURE_2D);
    const { program, at } = programs.show;
    gl.useProgram(program);
    gl.uniform3fv(at('lit'), tints[tint].lit);
    gl.uniform3fv(at('deep'), tints[tint].deep);
    draw('show', null, { heat: heat[0] });
  }

  /** Matches the simulation to the size of the canvas. Returns null while the canvas has no size. */
  function fit(): Targets | null {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return null;
    const density = clamp(window.devicePixelRatio || 1, 1, 1.5);
    const w = Math.round(clientWidth * density);
    const h = Math.round(clientHeight * density);
    if (targets && canvas.width === w && canvas.height === h) return targets;

    canvas.width = w;
    canvas.height = h;
    aspect = clientWidth / clientHeight;
    scene = sceneFor(name, aspect);
    if (targets) release(gl, targets);
    const air = () => createTarget(gl, Math.round(AIR_ROWS * aspect), AIR_ROWS);
    const heat = () => createTarget(gl, Math.round(HEAT_ROWS * aspect), HEAT_ROWS, true);
    targets = { air: [air(), air()], pressure: [air(), air()], curl: air(), spread: air(), heat: [heat(), heat()] };
    steps(calm.matches ? 150 : 24, targets);
    settling = 40;
    return targets;
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const passed = now - last;
    if (passed < 15) return;
    last = now;
    const view = canvas.getBoundingClientRect();
    if (view.bottom < 0 || view.top > window.innerHeight) return;
    if (!nextTint && !ink) return;
    const ready = fit();
    if (!ready) return;

    // When the project changes, the dots shrink away and the flame prints again.
    const beat = Math.min(passed, 50) / 1000;
    if (erasing) {
      ink = Math.max(0, ink - beat * 4.5);
      if (!ink) {
        erasing = false;
        if (!nextTint) return paint(ready);
        tint = nextTint;
        steps(30, ready);
      }
    } else ink = Math.min(1, ink + beat * 2.6);

    // Run faster while the fire is catching, and keep its speed on slower screens.
    let count = 1;
    if (settling > 0) {
      settling--;
      count = 3;
    } else if (passed > 25 && passed < 60) count = 2;
    steps(count, ready);
    paint(ready);
  }

  /** With reduced motion on, draws one still picture. Otherwise starts the animation. */
  function start() {
    cancelAnimationFrame(frame);
    if (!calm.matches) {
      frame = requestAnimationFrame(tick);
      return;
    }
    ink = 1;
    const ready = fit();
    if (ready) paint(ready);
  }

  function place(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (((e.clientX - r.left) / r.width) * 2 - 1) * (r.width / r.height) * ZOOM,
      y: (1 - ((e.clientY - r.top) / r.height) * 2) * ZOOM,
    };
  }
  function onMove(e: PointerEvent) {
    const { x, y } = place(e);
    if (pointer.x < 8) {
      pointer.vx = clamp(pointer.vx + (x - pointer.x) * 22, -5, 5);
      pointer.vy = clamp(pointer.vy + (y - pointer.y) * 22, -5, 5);
    }
    Object.assign(pointer, { x, y });
  }
  function onDown(e: PointerEvent) {
    Object.assign(pointer, place(e), { press: 1 });
  }
  // The next touch or visit should not drag the fire across from where the last one ended.
  function onLeave() {
    pointer.x = 9;
  }

  const resize = new ResizeObserver(() => {
    if (!calm.matches) return;
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(start, 150);
  });

  function stop() {
    cancelAnimationFrame(frame);
    window.clearTimeout(resizeTimer);
    resize.disconnect();
    calm.removeEventListener('change', start);
    host.removeEventListener('pointermove', onMove);
    host.removeEventListener('pointerdown', onDown);
    host.removeEventListener('pointerleave', onLeave);
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  function lost() {
    stop();
    onLost();
  }

  canvas.addEventListener('webglcontextlost', lost);
  calm.addEventListener('change', start);
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerdown', onDown);
  host.addEventListener('pointerleave', onLeave);
  host.append(canvas);
  resize.observe(canvas);
  start();

  return {
    reprint(to) {
      nextTint = to;
      if (!calm.matches) {
        erasing = true;
        return;
      }
      if (!to) return;
      tint = to;
      start();
    },
    stop,
  };
}

/** One triangle that covers the whole canvas. */
export function coverWithTriangle(gl: WebGL2RenderingContext) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}

export function buildProgram(gl: WebGL2RenderingContext, fragment: string): Program | null {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, quad], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, 'p');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  const found = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    at(name) {
      if (!found.has(name)) found.set(name, gl.getUniformLocation(program, name));
      return found.get(name) ?? null;
    },
  };
}

function createTarget(gl: WebGL2RenderingContext, w: number, h: number, mipmaps = false): Target {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
  const buffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  return { texture, buffer, w, h };
}

function release(gl: WebGL2RenderingContext, targets: Targets) {
  for (const { texture, buffer } of Object.values(targets).flat()) {
    gl.deleteTexture(texture);
    gl.deleteFramebuffer(buffer);
  }
}
