// How often each character moves its body: the near ones every frame, the ones further off less often,
// the ones far away or behind you not at all until you can see them. How far each step reaches follows
// the graphics level (see QualityManager), a step lower while the game is struggling, so a weak
// device spends its time on what you look at. Nothing jumps: the time skipped is caught up.

import * as THREE from 'three';

// [every frame up to, every 2nd up to, every 4th up to] (past the last: still); first: the near ones' own rate
const RANGE = {
  rescue: { first: 3, r: [40, 70, 110] },
  lite: { first: 2, r: [60, 110, 200] },
  low: { first: 2, r: [110, 220, 380] },
  medium: { first: 1, r: [160, 340, 640] },
  high: { first: 1, r: [320, 700, 1400] },
  ultra: { first: 1, r: [700, 1400, Infinity] },
};
const ORDER = ['rescue', 'lite', 'low', 'medium', 'high', 'ultra'];
const BEHIND = 45;      // (someone this near still moves behind you: the camera may swing round)
const MAX_STEP = 0.12;  // the longest time caught up at once, seconds

const _f = new THREE.Vector3();
const state = new WeakMap();
let lod = RANGE.high, cx = 0, cz = 0, fx = 0, fz = -1, seq = 0;

// once a frame, before anything asks
export function animFrame(camera, level, struggling) {
  let i = Math.max(0, ORDER.indexOf(level));
  if (struggling && i > 0) i--;
  lod = RANGE[ORDER[i]];
  cx = camera.position.x; cz = camera.position.z;
  camera.getWorldDirection(_f);
  const l = Math.hypot(_f.x, _f.z);
  if (l > 0.2) { fx = _f.x / l; fz = _f.z / l; } else { fx = fz = 0; }   // (looking straight down: nothing is behind)
}

// the time (seconds) thing `o` at x, z should move on by now; 0: not this frame
export function animStep(o, x, z, dt) {
  let s = state.get(o);
  if (!s) state.set(o, s = { n: seq++ % 4, t: 0 });   // (they take turns: never all in one frame)
  s.n++;
  s.t = Math.min(MAX_STEP, s.t + dt);
  const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz), [a, b, c] = lod.r;
  if (d > c || (d > BEHIND && dx * fx + dz * fz < -0.2 * d)) return 0;
  const every = d < a ? lod.first : d < b ? Math.max(2, lod.first) : 4;
  if (s.n % every) return 0;
  const t = s.t;
  s.t = 0;
  return t;
}
