/** One flame: middle, base, half width, height. The view is about 1.6 units high, with 0 in the centre. */
type Flame = [x: number, base: number, halfWidth: number, height: number];

type Look = {
  flames: Flame[];
  /** Distance between printed dots, in pixels. */
  dot: number;
  /** View shape (width / height) the flames were drawn for. Wider views push them to the right edge. */
  hug?: number;
  /** How much of the height, from the bottom up, the dots take to grow to full size. */
  fade?: number;
  /** Same as `hug`, but wider views stretch the row of flames to both edges. */
  span?: number;
};

export type SceneName = 'hero' | 'projects' | 'footer';

/** Must match the `desk` breakpoint in globals.css. */
const DESK = 900;
export const ZOOM = 0.8;

const scenes: Record<SceneName, { startAt: number; lean: number; desk: Look; phone: Look }> = {
  hero: {
    startAt: 63,
    lean: 0,
    desk: { dot: 13.2, fade: 0.36, hug: 0.966, flames: [[0.48, -0.92, 0.6, 1.42], [0.16, -0.88, 0.36, 1.1], [0.82, -0.88, 0.36, 1.22], [-0.06, -0.84, 0.24, 0.74]] },
    phone: { dot: 9, fade: 0.36, hug: 0.64, flames: [[0.2, -0.92, 0.56, 1.5], [-0.1, -0.88, 0.3, 1.02], [0.46, -0.88, 0.3, 1.2], [-0.27, -0.84, 0.18, 0.62]] },
  },
  projects: {
    startAt: 71,
    lean: 1.3,
    desk: { dot: 9.1, flames: [[0, -0.6, 0.38, 1.42], [0.11, -0.54, 0.25, 0.98], [-0.11, -0.54, 0.24, 0.8]] },
    phone: { dot: 7, flames: [[0, -0.6, 0.38, 1.42], [0.11, -0.54, 0.25, 0.98], [-0.11, -0.54, 0.24, 0.8]] },
  },
  footer: {
    startAt: 58,
    lean: 0,
    desk: {
      dot: 9.5,
      span: 1.6,
      flames: [[-1.2, -0.96, 0.26, 1.05], [-0.88, -0.96, 0.22, 0.72], [-0.58, -0.96, 0.27, 1.3], [-0.24, -0.96, 0.23, 0.8], [0.08, -0.96, 0.27, 1.12], [0.4, -0.96, 0.22, 0.74], [0.72, -0.96, 0.28, 1.42], [1.02, -0.96, 0.22, 0.82], [1.28, -0.96, 0.24, 1.1]],
    },
    phone: { dot: 7.5, span: 0.77, flames: [[-0.52, -0.96, 0.24, 1], [-0.25, -0.96, 0.25, 1.4], [0.03, -0.96, 0.2, 0.8], [0.27, -0.96, 0.25, 1.2], [0.55, -0.96, 0.22, 0.9]] },
  },
};

/** The flames for a view of this shape, moved or stretched so they still reach the edges. */
export function sceneFor(name: SceneName, aspect: number) {
  const { startAt, lean, desk, phone } = scenes[name];
  const { flames, dot, hug, span, fade = 0 } = window.innerWidth < DESK ? phone : desk;
  const shift = hug ? Math.max(0, aspect - hug) * ZOOM : 0;
  const stretch = span ? Math.max(1, aspect / span) : 1;
  return { startAt, lean, dot, fade, flames: flames.map(([x, base, w, h]): Flame => [x * stretch + shift, base, w * stretch, h]) };
}
