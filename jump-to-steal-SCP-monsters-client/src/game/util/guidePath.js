// The guide arrows' route: a walkable way from the player towards a target that goes round
// everything solid (walls, rocks, trees, stalls, glass stages, hero tubes...) instead of through it.
//
// A small grid is laid over the ground between the two (a window of up to WINDOW units ahead: the
// arrows only show the first stretch of the way, and the route is planned again a few times a
// second as the player moves). Every collider of the physics world that stands in the way at that
// height (PhysicsWorld boxes and circles, grown by the player's width) blocks its cells, and cells
// close beside one cost more, so the way keeps a good arrow's width off things wherever there is room.
// A* finds the cheapest way through the free cells, the corners are pulled straight wherever there is a
// clear line, and then rounded. A goal that cannot be reached: the way to the nearest place to it,
// never a line through a wall.
// Track steps are not obstacles (they are jumped up), raised floors you can stand on neither.

const CELL = 2.5;      // grid cell size
const CLEAR = 1.7;     // room kept round obstacles (the player's half-width and a little more)
const BESIDE = 6;      // cells this near an obstacle cost more (the arrows are ~9 wide)
const BESIDE_COST = 2.5;
const WINDOW = 280;    // how far ahead the route is planned
const MARGINS = [35, 110];   // grid room round the straight line, to go round big things (the wide one only when the first finds no way)
const MAX_CELLS = 60000;

// The route as [{ x, z }, ...] from `from` to `to` (or to a point WINDOW along the way when `to` is
// further): far = true then. groundAt(x, z): the ground's height there (for which colliders stand in
// the way); floorY > 0: on an upper floor of a frame (everything compared with that floor).
// avoid: [{ x, z, r }] more to go round that is not solid (the machines in front of the plots); one that
// `from` or `to` is on is left out. hides(x, z): something not solid stands there that would cover the
// arrows (flowers): gone round where there is a way.
export function planPath(physics, from, to, opts = {}) {
  let near = null;
  for (const margin of MARGINS) {
    const r = plan(physics, from, to, margin, opts);
    if (r.reached) return r;
    near = r;
  }
  return near;
}

function plan(physics, from, to, MARGIN, { floorY = 0, groundAt = null, avoid = null, hides = null } = {}) {
  const dx = to.x - from.x, dz = to.z - from.z;
  const dist = Math.hypot(dx, dz);
  const far = dist > WINDOW;
  const k = far ? WINDOW / dist : 1;
  const gx = from.x + dx * k, gz = from.z + dz * k;
  const straight = { points: [{ x: from.x, z: from.z }, { x: gx, z: gz }], far, reached: true };
  if (!physics || dist < 1) return straight;

  let x0 = Math.min(from.x, gx) - MARGIN, x1 = Math.max(from.x, gx) + MARGIN;
  let z0 = Math.min(from.z, gz) - MARGIN, z1 = Math.max(from.z, gz) + MARGIN;
  const W = Math.ceil((x1 - x0) / CELL) + 1, H = Math.ceil((z1 - z0) / CELL) + 1;
  if (W * H > MAX_CELLS) return straight;
  x1 = x0 + (W - 1) * CELL; z1 = z0 + (H - 1) * CELL;
  const blocked = new Uint8Array(W * H), beside = new Uint8Array(W * H);
  const ci = (x) => Math.round((x - x0) / CELL), cj = (z) => Math.round((z - z0) / CELL);
  const ground = (x, z) => (floorY > 0 ? floorY : groundAt ? groundAt(x, z) : 0);
  // does a collider spanning [bottom, top] stand in the way of someone walking at height y?
  const inWay = (bottom, top, y) => !(top !== undefined && top <= y + 2.2) && !(bottom !== undefined && bottom > y + 4);

  for (const b of physics.boxes) {
    if (b.off || b.maxX < x0 - BESIDE || b.minX > x1 + BESIDE || b.maxZ < z0 - BESIDE || b.minZ > z1 + BESIDE) continue;
    if (!inWay(b.bottom, b.top, ground((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2))) continue;
    for (const [grid, c] of [[blocked, CLEAR], [beside, BESIDE]]) {
      const i0 = Math.max(0, Math.ceil((b.minX - c - x0) / CELL)), i1 = Math.min(W - 1, Math.floor((b.maxX + c - x0) / CELL));
      const j0 = Math.max(0, Math.ceil((b.minZ - c - z0) / CELL)), j1 = Math.min(H - 1, Math.floor((b.maxZ + c - z0) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) grid[j * W + i] = 1;
    }
  }
  const on = (c, p) => Math.hypot(c.x - p.x, c.z - p.z) < c.r + 2;
  const more = (avoid || []).filter((c) => !on(c, from) && !on(c, to)).map((c) => ({ ...c, active: true }));
  for (const c of [...physics.circles, ...more]) {
    if (!c.active) continue;
    const R = c.r + BESIDE, near = (c.r + CLEAR) ** 2;
    if (c.x + R < x0 || c.x - R > x1 || c.z + R < z0 || c.z - R > z1) continue;
    if (!inWay(c.bottom, c.top, ground(c.x, c.z))) continue;
    const i0 = Math.max(0, Math.ceil((c.x - R - x0) / CELL)), i1 = Math.min(W - 1, Math.floor((c.x + R - x0) / CELL));
    const j0 = Math.max(0, Math.ceil((c.z - R - z0) / CELL)), j1 = Math.min(H - 1, Math.floor((c.z + R - z0) / CELL));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const px = x0 + i * CELL - c.x, pz = z0 + j * CELL - c.z;
        const d2 = px * px + pz * pz;
        if (d2 <= R * R) beside[j * W + i] = 1;
        if (d2 <= near) blocked[j * W + i] = 1;
      }
    }
  }

  if (hides && !floorY) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (hides(x0 + i * CELL, z0 + j * CELL)) beside[j * W + i] = 3;

  const clampI = (v, n) => Math.max(0, Math.min(n - 1, v));
  const start = clampI(cj(from.z), H) * W + clampI(ci(from.x), W);
  blocked[start] = 0;   // (where the player stands is free, even brushing something)
  // the goal: its cell, or the nearest free cell round it (the target itself may be solid: a glass
  // stage, a nest)
  let goal = clampI(cj(gz), H) * W + clampI(ci(gx), W);
  let goalExact = !blocked[goal];
  if (!goalExact) {
    const gi = goal % W, gj = (goal / W) | 0;
    let found = -1;
    for (let r = 1; r < 14 && found < 0; r++) {
      let bd = Infinity;
      for (let j = gj - r; j <= gj + r; j++) {
        for (let i = gi - r; i <= gi + r; i++) {
          if (i < 0 || j < 0 || i >= W || j >= H || (Math.abs(i - gi) !== r && Math.abs(j - gj) !== r)) continue;
          const n = j * W + i;
          if (blocked[n]) continue;
          const d = (i - gi) ** 2 + (j - gj) ** 2;
          if (d < bd) { bd = d; found = n; }
        }
      }
    }
    if (found < 0) return { ...straight, points: straight.points.slice(0, 1), reached: false };
    goal = found;
  }

  const { cells, reached } = astar(blocked, beside, W, H, start, goal);
  if (!reached) goalExact = false;
  // pull the corners straight: keep a corner only where the straight line past it is blocked, or runs
  // closer along things than the way found does
  const sum = [0];
  for (let i = 0; i < cells.length; i++) sum.push(sum[i] + beside[cells[i]]);
  const clear = (ia, ib) => {
    const a = cells[ia], b = cells[ib];
    let tight = 0;
    const ax = a % W, az = (a / W) | 0, bx = b % W, bz = (b / W) | 0;
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 2);
    for (let s = 1; s < n; s++) {
      const t = s / n;
      const i = Math.round(ax + (bx - ax) * t), j = Math.round(az + (bz - az) * t);
      if (blocked[j * W + i]) return false;
      tight += beside[j * W + i];
    }
    return tight / 2 <= sum[ib + 1] - sum[ia] + 1;
  };
  const keep = [cells[0]];
  let a = 0;
  while (a < cells.length - 1) {
    let b = cells.length - 1;
    while (b > a + 1 && !clear(a, b)) b--;
    keep.push(cells[b]);
    a = b;
  }
  const points = keep.map((n) => ({ x: x0 + (n % W) * CELL, z: z0 + ((n / W) | 0) * CELL }));
  points[0] = { x: from.x, z: from.z };
  if (goalExact) points[points.length - 1] = { x: gx, z: gz };
  return { points: rounded(points), far, reached };
}

// each corner as a short curve (never cutting in more than about 2: the room kept beside things)
function rounded(pts) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const la = Math.hypot(a.x - b.x, a.z - b.z), lc = Math.hypot(c.x - b.x, c.z - b.z);
    const r = Math.min(5, la / 2, lc / 2);
    if (r < 0.5) { out.push(b); continue; }
    const p = { x: b.x + ((a.x - b.x) / la) * r, z: b.z + ((a.z - b.z) / la) * r };
    const q = { x: b.x + ((c.x - b.x) / lc) * r, z: b.z + ((c.z - b.z) / lc) * r };
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const u = 1 - t;
      out.push({ x: u * u * p.x + 2 * u * t * b.x + t * t * q.x, z: u * u * p.z + 2 * u * t * b.z + t * t * q.z });
    }
  }
  if (pts.length > 1) out.push(pts[pts.length - 1]);
  return out;
}

// A* over the grid, 8 ways (no cutting a blocked corner): { cells, reached }, the cells from start to
// goal, or to the nearest cell to it that can be reached
function astar(blocked, beside, W, H, start, goal) {
  const N = W * H;
  const g = new Float32Array(N).fill(Infinity);
  const from = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  const gxI = goal % W, gzI = (goal / W) | 0;
  const h = (n) => { const dx = Math.abs((n % W) - gxI), dz = Math.abs(((n / W) | 0) - gzI); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
  // a binary heap of [f, cell]
  const heapF = [], heapN = [];
  const push = (f, n) => {
    let i = heapF.length;
    heapF.push(f); heapN.push(n);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heapF[p] <= f) break;
      heapF[i] = heapF[p]; heapN[i] = heapN[p]; i = p;
    }
    heapF[i] = f; heapN[i] = n;
  };
  const pop = () => {
    const top = heapN[0];
    const f = heapF.pop(), n = heapN.pop();
    if (heapF.length) {
      let i = 0;
      const len = heapF.length;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i, mf = f;
        if (l < len && heapF[l] < mf) { m = l; mf = heapF[l]; }
        if (r < len && heapF[r] < mf) { m = r; }
        if (m === i) break;
        heapF[i] = heapF[m]; heapN[i] = heapN[m]; i = m;
      }
      heapF[i] = f; heapN[i] = n;
    }
    return top;
  };
  g[start] = 0;
  push(h(start), start);
  let steps = 0, best = start, bestH = h(start);
  while (heapF.length) {
    const cur = pop();
    if (cur === goal) break;
    if (closed[cur]) continue;
    closed[cur] = 1;
    const hc = h(cur);
    if (hc < bestH) { bestH = hc; best = cur; }
    if (++steps > N) break;
    const cx = cur % W, cz = (cur / W) | 0;
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue;
        const nx = cx + dx, nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
        const n = nz * W + nx;
        if (blocked[n] || closed[n]) continue;
        if (dx && dz && (blocked[cz * W + nx] || blocked[nz * W + cx])) continue;
        const ng = g[cur] + (dx && dz ? 1.414 : 1) * (1 + (BESIDE_COST - 1) * beside[n]);
        if (ng < g[n]) { g[n] = ng; from[n] = cur; push(ng + h(n), n); }
      }
    }
  }
  const reached = from[goal] >= 0 || goal === start;
  const out = [];
  for (let n = reached ? goal : best; n >= 0; n = from[n]) { out.push(n); if (n === start) break; }
  return { cells: out.reverse(), reached };
}
