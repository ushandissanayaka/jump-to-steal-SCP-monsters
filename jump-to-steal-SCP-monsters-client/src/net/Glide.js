// Where another player is drawn, whatever the signal does. The room says where they are a few times a
// second, evenly on a good signal, in bursts and with holes on a bad one. They are drawn a moment in the
// past (as short as the signal allows: about 0.15 s when it is good, up to 0.7 s when it is bad), moving
// evenly from one place we know to the next; in a hole they run on for a moment, then wait. So they glide:
// they never stutter and never jump.

const MIN_DELAY = 0.13, MAX_DELAY = 0.7;   // seconds
const SPEED_OVER = 0.4;
const RUN_ON = 0.4;                        // how long they run on when nothing new comes
const KEEP = 12;
const TELEPORT = 60, TELEPORT_SPEED = 400; // (this far, this fast: through a portal, back at the base...)

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const turn = (a, b, k) => { const d = b - a; return a + Math.atan2(Math.sin(d), Math.cos(d)) * k; };

export class Glide {
  constructor(x, y, z, ry = 0) {
    this.snaps = [{ t: 0, x, y, z, ry, still: true }];
    this.clock = 0;
    this.gap = 0.1;      // how often news comes, and how unevenly
    this.uneven = 0.02;
    this.delay = 0.16;
    this.out = { x, y, z, ry, jumped: false };
  }

  // dt: seconds since the last frame; s: what the room says now; still: they stand (no running on)
  step(dt, s, still) {
    this.clock += dt;
    const now = this.clock, snaps = this.snaps, out = this.out;
    let last = snaps[snaps.length - 1];
    out.jumped = false;
    if (s.x !== last.x || s.y !== last.y || s.z !== last.z || (s.ry || 0) !== last.ry || still !== last.still) {
      const gap = Math.max(1e-3, now - last.t), d = Math.hypot(s.x - last.x, s.y - last.y, s.z - last.z);
      const next = { t: now, x: s.x, y: s.y, z: s.z, ry: s.ry || 0, still };
      if (d > TELEPORT && d / gap > TELEPORT_SPEED) {
        snaps.length = 0;
        Object.assign(out, next, { jumped: true });
      } else if (last.still && gap > this.gap * 1.5) {
        // (they stood for a while and set off just now: not a slow slide over all that time)
        snaps.push({ ...last, t: now - this.gap });
      } else if (gap < 1.5) {
        this.uneven += (Math.abs(gap - this.gap) - this.uneven) * 0.15;
        this.gap += (clamp(gap, 0.05, 0.6) - this.gap) * 0.12;
      }
      snaps.push(next);
      if (snaps.length > KEEP) snaps.shift();
      last = next;
    }
    // (the delay changes slowly, so their time never stands still or runs back)
    const want = clamp(this.gap * 1.2 + this.uneven * 2.6, MIN_DELAY, MAX_DELAY);
    this.delay += clamp(want - this.delay, -0.1 * dt, 0.35 * dt);
    const t = now - this.delay;
    let x, y, z, ry;
    if (t >= last.t) {
      ({ x, y, z, ry } = last);
      // (their speed over the last moments, not between two pieces of news that came in one burst)
      let i = snaps.length - 1;
      while (i > 0 && last.t - snaps[i].t < SPEED_OVER) i--;
      const from = snaps[i];
      if (from !== last && !last.still) {
        const s = Math.min(t - last.t, RUN_ON), k = (s - (s * s) / (2 * RUN_ON)) / Math.max(SPEED_OVER, last.t - from.t);   // (slowing down)
        x += (last.x - from.x) * k;
        z += (last.z - from.z) * k;
      }
    } else {
      let i = snaps.length - 1;
      while (i > 0 && snaps[i - 1].t > t) i--;
      const b = snaps[i], a = snaps[i - 1] || b, k = b.t > a.t ? clamp((t - a.t) / (b.t - a.t), 0, 1) : 1;
      x = a.x + (b.x - a.x) * k; y = a.y + (b.y - a.y) * k; z = a.z + (b.z - a.z) * k; ry = turn(a.ry, b.ry, k);
    }
    // (a last soft step takes the edge off a correction after a hole)
    const e = out.jumped ? 1 : 1 - Math.exp(-dt * 14);
    out.x += (x - out.x) * e; out.y += (y - out.y) * e; out.z += (z - out.z) * e; out.ry = turn(out.ry, ry, e);
    return out;
  }
}
