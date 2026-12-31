// The track's wall: for the last 10 seconds before the time changes (day, snow, night) a giant slab
// drops from the sky over the alley opening (and at every stage) and lands with a thud, counting down
// the seconds. Going into night it is black, with a crescent moon among dark clouds; into day, sky
// blue, with a shining sun among white clouds; into the snow, icy blue, with a big snowflake over
// snowy hills and pines. When the change comes it lifts back up into the sky and fades. While it is
// down it blocks the track (physics box).
// One wall drops at the start of every stage of the track, all at the same moment (each shows the
// same face), and they all count down and lift together.

import * as THREE from 'three';
import { canvasTexture, FONT_TITLE } from '../util/canvasText.js';
import { WORLD } from '../../shared/gameData.js';
import { trackY } from '../util/trackHeight.js';

const W = WORLD.alleyHalf * 2 + 22; // a little wider than the opening, it overlaps the brick wall
const H = 56;
const T = 3;
const DROP_FROM = 140;
const DROP_TIME = 0.75;
const LIFT_TIME = 0.9;

function drawMoon(g, cx, cy, r) {
  // crescent: a full disc with a second disc cut out of it (drawn on its own canvas)
  const c = document.createElement('canvas');
  c.width = c.height = Math.ceil(r * 2.6);
  const m = c.getContext('2d');
  const o = c.width / 2;
  const grad = m.createRadialGradient(o - r * 0.3, o - r * 0.3, r * 0.1, o, o, r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(1, '#d9d6ec');
  m.fillStyle = grad;
  m.beginPath();
  m.arc(o, o, r, 0, Math.PI * 2);
  m.fill();
  m.globalCompositeOperation = 'destination-out';
  m.beginPath();
  m.arc(o + r * 0.48, o - r * 0.28, r * 0.86, 0, Math.PI * 2);
  m.fill();
  g.save();
  g.shadowColor = 'rgba(210,210,255,0.9)';
  g.shadowBlur = r * 0.35;
  g.drawImage(c, cx - o, cy - o);
  g.restore();
}

// a round sun with rays and a soft glow
function drawSun(g, cx, cy, r) {
  g.save();
  g.shadowColor = 'rgba(255, 230, 120, 0.95)';
  g.shadowBlur = r * 0.8;
  g.fillStyle = '#ffd23a';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a - 0.12) * r * 1.15, cy + Math.sin(a - 0.12) * r * 1.15);
    g.lineTo(cx + Math.cos(a) * r * 1.7, cy + Math.sin(a) * r * 1.7);
    g.lineTo(cx + Math.cos(a + 0.12) * r * 1.15, cy + Math.sin(a + 0.12) * r * 1.15);
    g.closePath();
    g.fill();
  }
  const grad = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  grad.addColorStop(0, '#fff8c8');
  grad.addColorStop(1, '#ffcf1a');
  g.fillStyle = grad;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  g.restore();
}

function drawCloud(g, x, y, s, fill) {
  g.fillStyle = fill;
  g.beginPath();
  for (const [dx, dy, r] of [[-1.1, 0.2, 0.55], [-0.45, -0.25, 0.75], [0.35, -0.35, 0.85], [1.05, 0.05, 0.6], [0, 0.3, 0.7]]) {
    g.moveTo(x + dx * s + r * s, y + dy * s);
    g.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
  }
  g.fill();
}

// a six-armed ice crystal
function drawSnowflake(g, cx, cy, r) {
  g.save();
  g.translate(cx, cy);
  g.lineCap = 'round';
  g.shadowColor = 'rgba(255,255,255,0.9)';
  for (const [width, color, glow] of [[r * 0.17, '#4a96dc', r * 0.4], [r * 0.09, '#ffffff', 0]]) {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.shadowBlur = glow;
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
      g.moveTo(0, 0); g.lineTo(c * r, s * r);
      for (const [at, len] of [[0.42, 0.26], [0.7, 0.24]]) for (const side of [-1, 1]) {
        const b = a + side * Math.PI / 4;
        g.moveTo(c * r * at, s * r * at);
        g.lineTo(c * r * at + Math.cos(b) * r * len, s * r * at + Math.sin(b) * r * len);
      }
    }
    g.stroke();
  }
  g.restore();
}

// a snowy pine, its foot at (x, y)
function drawPine(g, x, y, s) {
  g.fillStyle = '#6a4a34';
  g.fillRect(x - s * 0.06, y - s * 0.15, s * 0.12, s * 0.3);
  for (const [up, half] of [[0.1, 0.42], [0.42, 0.33], [0.72, 0.23]]) {
    const b = y - s * up, tri = (h0, hw, dy) => { g.beginPath(); g.moveTo(x - hw, b - dy); g.lineTo(x, b - h0); g.lineTo(x + hw, b - dy); g.fill(); };
    g.fillStyle = '#2f7f78'; tri(s * 0.52, s * half, 0);
    g.fillStyle = '#ffffff'; tri(s * 0.52, s * half * 0.6, s * 0.2);
  }
}

export class NightWall {
  // zs: where each wall stands (the start of each stage; the first is the alley opening)
  constructor(scene, physics, zs = [WORLD.wallZ]) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1280;
    this.canvas.height = Math.round(1280 * (H / W));
    this.ctx = this.canvas.getContext('2d');
    this.texture = canvasTexture(this.canvas);

    this.faceMat = new THREE.MeshBasicMaterial({ map: this.texture, transparent: true, fog: false });
    this.bodyMat = new THREE.MeshBasicMaterial({ color: '#050507', transparent: true, fog: false });
    const bodyGeo = new THREE.BoxGeometry(W, H, T);
    const faceGeo = new THREE.PlaneGeometry(W, H);
    // the walls move together: one group holds them all and rises / falls as one
    this.group = new THREE.Group();
    this.group.position.set(0, DROP_FROM, 0);
    this.group.visible = false;
    scene.add(this.group);
    const dustMat = new THREE.MeshBasicMaterial({ color: '#222228', transparent: true, opacity: 0, depthWrite: false });
    const ringGeo = new THREE.RingGeometry(2, 6, 40);
    this.dusts = [];
    this.blocks = [];
    for (const z of zs) {
      const body = new THREE.Mesh(bodyGeo, this.bodyMat);
      body.position.set(0, trackY(z + 1) + H / 2, z + 1);
      const face = new THREE.Mesh(faceGeo, this.faceMat);
      face.position.set(0, trackY(z + 1) + H / 2, z + 1 + T / 2 + 0.05);
      this.group.add(body, face);
      // a soft dust ring where it lands
      const dust = new THREE.Mesh(ringGeo, dustMat);
      dust.rotation.x = -Math.PI / 2;
      dust.position.set(0, trackY(z + 6) + 0.15, z + 6);
      dust.scale.set(W / 8, 1.2, 1);
      scene.add(dust);
      this.dusts.push(dust);
      const block = { minX: -W / 2, maxX: W / 2, minZ: z - T, maxZ: z + T, top: Infinity, off: true };
      physics.boxes.push(block);
      this.blocks.push(block);
    }
    this.dust = { material: dustMat };

    this.state = 'up';   // up | dropping | down | lifting
    this.t = 0;
    this.mode = '';      // what is drawn: 'night:7'
    this.onLand = null;
  }

  draw(kind, n) {
    const key = `${kind}:${n}`;
    if (key === this.mode) return;
    this.mode = key;
    const g = this.ctx;
    const { width: w, height: h } = this.canvas;
    g.clearRect(0, 0, w, h);
    if (kind === 'day') {
      // sky blue, a sun among white clouds, the seconds until day
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#4aa8ff');
      bg.addColorStop(1, '#bfe6ff');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      drawSun(g, w * 0.4, h * 0.42, h * 0.17);
      drawCloud(g, w * 0.45, h * 0.66, h * 0.1, '#ffffff');
      drawCloud(g, w * 0.31, h * 0.7, h * 0.07, '#eef6ff');
      drawCloud(g, w * 0.16, h * 0.3, h * 0.055, 'rgba(255,255,255,0.85)');
      drawCloud(g, w * 0.84, h * 0.24, h * 0.06, 'rgba(255,255,255,0.85)');
      g.save();
      g.font = `${Math.round(h * 0.3)}px ${FONT_TITLE}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.transform(1, 0, -0.15, 1, 0, 0);
      g.lineWidth = 14;
      g.strokeStyle = '#1a3a7a';
      g.strokeText(String(n), w * 0.7 + h * 0.08, h * 0.5);
      g.fillStyle = '#ffffff';
      g.fillText(String(n), w * 0.7 + h * 0.08, h * 0.5);
      g.restore();
      g.font = `${Math.round(h * 0.07)}px ${FONT_TITLE}`;
      g.textAlign = 'center';
      g.lineWidth = 8;
      g.strokeStyle = '#1a3a7a';
      g.strokeText('DAY IS COMING!', w / 2, h * 0.88);
      g.fillStyle = '#ffe14a';
      g.fillText('DAY IS COMING!', w / 2, h * 0.88);
    } else if (kind === 'night') {
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#000000');
      bg.addColorStop(1, '#0b0a14');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      // faint stars
      let s = 17;
      const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 70; i++) g.fillRect(rnd() * w, rnd() * h * 0.7, 2 + rnd() * 2, 2 + rnd() * 2);
      drawMoon(g, w * 0.42, h * 0.5, h * 0.2);
      drawCloud(g, w * 0.43, h * 0.7, h * 0.09, '#2a2833');
      drawCloud(g, w * 0.33, h * 0.74, h * 0.06, '#1d1c25');
      drawCloud(g, w * 0.55, h * 0.74, h * 0.065, '#24222d');
      // the seconds of night left, huge and ghostly
      g.save();
      g.font = `${Math.round(h * 0.26)}px ${FONT_TITLE}`;
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.transform(1, 0, -0.18, 1, 0, 0);
      g.fillStyle = 'rgba(120,118,140,0.55)';
      g.fillText(String(n), w * 0.6 + h * 0.1, h * 0.52); // the seconds left (10, 9, 8 ...)
      g.restore();
      g.font = `${Math.round(h * 0.07)}px ${FONT_TITLE}`;
      g.textAlign = 'center';
      g.fillStyle = 'rgba(190,190,230,0.85)';
      g.fillText('NIGHT IS COMING...', w / 2, h * 0.9);
      // (no white rings painted here: they looked like the guardians' glowing rings seen through the wall)
    } else {
      // snow: an icy sky with falling flakes, a big snowflake, snowy hills with pines, the seconds left
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#3f86cf');
      bg.addColorStop(0.65, '#a9d8f5');
      bg.addColorStop(1, '#e9f7ff');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      let s = 29;
      const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      g.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 110; i++) { const r = 2 + rnd() * rnd() * 7; g.beginPath(); g.arc(rnd() * w, rnd() * h * 0.85, r, 0, Math.PI * 2); g.fill(); }
      const hill = (y, a, k, fill) => {
        g.fillStyle = fill;
        g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * k + a) * h * 0.045);
        g.lineTo(w, h); g.fill();
      };
      hill(h * 0.72, 0.6, 0.006, '#c5e2f6');
      for (const [x, y, z] of [[0.06, 0.8, 0.9], [0.13, 0.77, 1.25], [0.21, 0.8, 0.8], [0.8, 0.79, 0.85], [0.88, 0.77, 1.3], [0.95, 0.8, 0.95]]) drawPine(g, w * x, h * y, h * 0.16 * z);
      hill(h * 0.8, 2.4, 0.0045, '#ffffff');
      drawSnowflake(g, w * 0.38, h * 0.4, h * 0.24);
      g.save();
      g.font = `${Math.round(h * 0.3)}px ${FONT_TITLE}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.transform(1, 0, -0.15, 1, 0, 0);
      g.lineWidth = 14;
      g.strokeStyle = '#1a4a8a';
      g.strokeText(String(n), w * 0.62 + h * 0.08, h * 0.42);
      g.fillStyle = '#ffffff';
      g.fillText(String(n), w * 0.62 + h * 0.08, h * 0.42);
      g.restore();
      g.font = `${Math.round(h * 0.07)}px ${FONT_TITLE}`;
      g.textAlign = 'center';
      g.lineWidth = 8;
      g.strokeStyle = '#1a4a8a';
      g.strokeText('SNOW IS COMING!', w / 2, h * 0.92);
      g.fillStyle = '#dff6ff';
      g.fillText('SNOW IS COMING!', w / 2, h * 0.92);
    }
    this.texture.needsUpdate = true;
  }

  // what is coming ('day', 'snow' or 'night') and the seconds left (the wall drops if it is not down)
  showChange(kind, left) {
    this.draw(kind, left);
    this.bodyMat.color.set({ day: '#2a6ad8', snow: '#8cc4ec', night: '#050507' }[kind]);
    if (this.state === 'up' || this.state === 'lifting') {
      this.state = 'dropping';
      this.t = 0;
      this.group.visible = true;
      this.setOpacity(1);
      this.setBlocked(true);
    }
  }

  setBlocked(on) { for (const b of this.blocks) b.off = !on; }

  lift() {
    if (this.state === 'up' || this.state === 'lifting') return;
    this.state = 'lifting';
    this.t = 0;
    this.setBlocked(false);
  }

  setOpacity(o) {
    this.faceMat.opacity = o;
    this.bodyMat.opacity = o;
    // fully down the slab is solid (drawn with the walls, not with the see-through things), so the
    // guardians' glowing rings and lights behind it can never show through it
    const see = o < 0.999;
    if (this.bodyMat.transparent !== see) { this.bodyMat.transparent = see; this.bodyMat.needsUpdate = true; }
  }

  // dt is ignored: the wall runs on real time, so it drops just as fast on a slow device
  update() {
    const now = performance.now() / 1000;
    const dt = Math.min(0.5, now - (this.last ?? now));
    this.last = now;
    const d = this.dust.material;
    for (const r of this.dusts) r.visible = d.opacity > 0.004;   // (nothing to see: nothing drawn)
    if (d.opacity > 0) {
      d.opacity = Math.max(0, d.opacity - dt * 0.9);
      for (const r of this.dusts) { r.scale.x += dt * 4; r.scale.y += dt * 4; }
    }
    if (this.state === 'dropping') {
      this.t += dt;
      const k = Math.min(1, this.t / DROP_TIME);
      this.group.position.y = DROP_FROM * (1 - k * k); // falls faster and faster
      if (k >= 1) {
        this.state = 'down';
        this.t = 0;
        this.group.position.y = 0;
        d.opacity = 0.75;
        for (const r of this.dusts) r.scale.set(W / 8, 1.2, 1);
        this.onLand?.();
      }
    } else if (this.state === 'down') {
      // a small squash-bounce right after landing
      this.t += dt;
      this.group.position.y = this.t < 0.35 ? Math.abs(Math.sin(this.t * 18)) * 1.6 * (1 - this.t / 0.35) : 0;
    } else if (this.state === 'lifting') {
      this.t += dt;
      const k = Math.min(1, this.t / LIFT_TIME);
      this.group.position.y = DROP_FROM * k * k;
      this.setOpacity(0.9 * (1 - k));
      if (k >= 1) {
        this.state = 'up';
        this.group.visible = false;
      }
    }
  }
}
