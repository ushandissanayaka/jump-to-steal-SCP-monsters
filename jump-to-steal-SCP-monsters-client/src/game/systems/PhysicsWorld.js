import { WORLD, WORLD2 } from '../../shared/gameData.js';
import { trackY } from '../util/trackHeight.js';

export const GRAVITY = 110;
const EDGE = 2;
const STEP = 2; // how high a floor can be stepped up onto (the treadmill's belt)

// Flat ground in the hub and a staircase on the track (trackY), with the player as a circle
// against boxes and tree trunks. A track step is too high to walk up: it has to be jumped onto.
export class PhysicsWorld {
  constructor() {
    this.boxes = [];   // { minX, maxX, minZ, maxZ, top }
    this.circles = []; // { x, z, r, active }
    this.surfaces = []; // { minX, maxX, minZ, maxZ, height, ry }
  }

  addBox(minX, maxX, minZ, maxZ, top = Infinity) {
    this.boxes.push({
      minX: Math.min(minX, maxX), maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ), maxZ: Math.max(minZ, maxZ), top,
    });
  }

  addCircle(x, z, r) {
    const circle = { x, z, r, active: true };
    this.circles.push(circle);
    return circle;
  }

  // A raised floor the player can step onto, like a treadmill belt. ry = the way to face on it.
  addSurface(minX, maxX, minZ, maxZ, height, ry) {
    this.surfaces.push({
      minX: Math.min(minX, maxX), maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ), maxZ: Math.max(minZ, maxZ), height, ry,
    });
  }

  // the highest floor under (x, z) that is at most a step above y (y: the feet; leave it out for
  // the highest floor there)
  surfaceAt(x, z, y = Infinity) {
    let best = null;
    for (const s of this.nearSurfaces || this.surfaces) {
      if (x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ || s.height > y + STEP) continue;
      if (!best || s.height > best.height) best = s;
    }
    return best;
  }

  // Moves in small sub-steps (at most 0.4 units each), so a fast player on a slow frame can never
  // skip through a thin collider like a fence.
  // Only the colliders this step can reach are checked (a fast player takes many sub-steps, and
  // checking every collider in the world on each of them made frames hitch as Speed grew).
  step(body, dt) {
    const move = Math.hypot(body.vel.x, body.vel.z) * dt;
    const n = Math.min(12, Math.max(1, Math.ceil(move / 0.4)));
    const p = body.pos, reach = move + (body.radius || 1) + 2;
    const x0 = p.x - reach, x1 = p.x + reach, z0 = p.z - reach, z1 = p.z + reach;
    const near = (b) => b.maxX >= x0 && b.minX <= x1 && b.maxZ >= z0 && b.minZ <= z1;
    this.nearBoxes = this.boxes.filter(near);
    this.nearSurfaces = this.surfaces.filter(near);
    this.nearCircles = this.circles.filter((c) => c.x + c.r >= x0 && c.x - c.r <= x1 && c.z + c.r >= z0 && c.z - c.r <= z1);
    for (let i = 0; i < n; i++) this.substep(body, dt / n);
    this.nearBoxes = this.nearSurfaces = this.nearCircles = null;
  }

  substep(body, dt) {
    const p = body.pos;
    const fromY = p.y, fromZ = p.z;
    body.vel.y -= GRAVITY * dt;
    p.x += body.vel.x * dt;
    p.y += body.vel.y * dt;
    p.z += body.vel.z * dt;
    // a track step higher than a step up from where the feet were: walk into it, not onto it
    if (trackY(p.z) > fromY + STEP + 0.01) p.z = fromZ;

    const ground = Math.max(this.surfaceAt(p.x, p.z, p.y)?.height ?? 0, trackY(p.z));
    if (p.y <= ground) {
      p.y = ground;
      body.vel.y = 0;
      body.grounded = true;
    } else {
      body.grounded = false;
    }

    for (const b of this.nearBoxes || this.boxes) {
      if (b.off || p.y >= b.top || (b.bottom !== undefined && p.y < b.bottom)) continue;
      const nx = Math.max(b.minX, Math.min(b.maxX, p.x));
      const nz = Math.max(b.minZ, Math.min(b.maxZ, p.z));
      let dx = p.x - nx;
      let dz = p.z - nz;
      const d = Math.hypot(dx, dz);
      if (d >= body.radius) continue;
      if (d > 1e-5) {
        p.x = nx + (dx / d) * body.radius;
        p.z = nz + (dz / d) * body.radius;
      } else {
        // the center is inside the box: leave by the nearest side
        const left = p.x - b.minX, right = b.maxX - p.x, back = p.z - b.minZ, front = b.maxZ - p.z;
        const least = Math.min(left, right, back, front);
        if (least === left) p.x = b.minX - body.radius;
        else if (least === right) p.x = b.maxX + body.radius;
        else if (least === back) p.z = b.minZ - body.radius;
        else p.z = b.maxZ + body.radius;
      }
    }

    for (const c of this.nearCircles || this.circles) {
      if (!c.active || (c.top !== undefined && p.y >= c.top) || (c.bottom !== undefined && p.y < c.bottom)) continue;   // (a round post only as tall as it is, like a hero's tube)
      const dx = p.x - c.x, dz = p.z - c.z;
      const reach = c.r + body.radius;
      const d = Math.hypot(dx, dz);
      if (d >= reach || d < 1e-5) continue;
      p.x = c.x + (dx / d) * reach;
      p.z = c.z + (dz / d) * reach;
    }

    if (p.x > WORLD2.x / 2) {   // (in World 2: its own edges)
      const h = WORLD2.half - EDGE;
      p.x = Math.max(WORLD2.x - h, Math.min(WORLD2.x + h, p.x));
      p.z = Math.max(WORLD2.z - h, Math.min(WORLD2.z + h, p.z));
      return;
    }
    p.x = Math.max(-WORLD.halfX + EDGE, Math.min(WORLD.halfX - EDGE, p.x));
    p.z = Math.max(WORLD.northZ + EDGE, Math.min(WORLD.southZ - EDGE, p.z));
  }
}
