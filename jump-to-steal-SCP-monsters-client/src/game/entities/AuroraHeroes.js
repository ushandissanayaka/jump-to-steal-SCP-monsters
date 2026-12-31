// The night's giants: anime fighters made of aurora light, and Chinese dragons swimming through the air.
//
//   round the hub    a ring of them in the sky past the mountains: fighter, dragon, fighter, ...
//   on the track     fighters stand in the sky past the hills down both sides; and two dragons, one on
//                    each side, fly on ahead of you as you run (home again too)
//
// They are out past the walls and the hills, so the peaks stand in front of their feet.
//
// Each wears the colours of a weather: a thunderstorm, the sun, rain, wind, snow, a sunset (see WEATHER).
// They only show at night, and only the few near you, in front of you: there are 12 figures in all
// (6 fighters, 6 dragons), which fade out and move on to the next places as you go. Every picture is
// drawn once on a canvas; a fighter is one quad; a dragon is one strip of about 200 points, and its
// swimming is done in the vertex shader. What is hidden or out of view is not drawn at all.
//
// The pictures are data, coloured in the shader: red = the body (its tone; under 0.3 a soft halo),
// green = its drawn lines (gold, silver...), blue = burning light (eyes, energy, lightning, the pearl).

import * as THREE from 'three';
import { WORLD } from '../../shared/gameData.js';
import { trackY, stageIndexAt } from '../util/trackHeight.js';

const HERO_H = 100, DRAGON_L = 100;        // (drawn at 100 units; every place has its own size)
const W = 576, H = 720, U = 207;           // a fighter's canvas, and one figure unit in pixels

// low / mid / high: the light from the feet up; line: the drawn lines; hot: burning light
const WEATHER = {
  storm: { low: '#2438ff', mid: '#5a7cff', high: '#b06aff', line: '#fff27a', hot: '#fffbd0', flicker: 1 },
  sun: { low: '#ff3a1a', mid: '#ff8a1e', high: '#ffd84a', line: '#fff3b0', hot: '#ffffff', flicker: 0 },
  rain: { low: '#0a5cff', mid: '#18b4ff', high: '#7af0ff', line: '#e4fbff', hot: '#ffffff', flicker: 0 },
  wind: { low: '#00b86a', mid: '#2cf0a0', high: '#c8ff9a', line: '#fff0a0', hot: '#ffffff', flicker: 0 },
  snow: { low: '#3a78ff', mid: '#7ec0ff', high: '#a6dcff', line: '#ffffff', hot: '#e0ffff', flicker: 0 },
  sunset: { low: '#8a2aff', mid: '#ff3a9a', high: '#ffa04a', line: '#ffe27a', hot: '#fff0d0', flicker: 0 },
};

// ---------------------------------------------------------------- drawing
const rgb = (r, g = 0, b = 0) => `rgb(${r | 0},${g | 0},${b | 0})`;
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.lineCap = g.lineJoin = 'round';
  return [c, g];
}

function dataTexture(c, wrap = false) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  if (wrap) t.wrapS = THREE.RepeatWrapping;
  return t;
}

// the drawing (on a clear canvas) laid over its own soft red halo, on black
function withHalo(art, w, h, blur) {
  const [c, g] = canvas(w, h);
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  const [m, mg] = canvas(w, h);            // (the art's outline, all red)
  mg.drawImage(art, 0, 0);
  mg.globalCompositeOperation = 'source-in';
  mg.fillStyle = rgb(255); mg.fillRect(0, 0, w, h);
  g.globalAlpha = 0.27; g.filter = `blur(${blur}px)`; g.drawImage(m, 0, 0);
  g.globalAlpha = 1; g.filter = 'none';
  g.drawImage(art, 0, 0);
  return c;
}

// ---------------------------------------------------------------- the fighters
// Joints in figure units (x right, y up from the feet). hair: 'spiky' (dir: the way it sweeps) or
// 'long'; scarf: the way a scarf / cape streams from the neck; back: the arm drawn behind the body.
const POSES = [
  { // a flying punch
    head: [0.2, 1.98], neck: [0.1, 1.78], hip: [-0.15, 1.1],
    shL: [-0.13, 1.7], elL: [-0.42, 1.48], haL: [-0.6, 1.28], shR: [0.3, 1.72], elR: [0.62, 1.86], haR: [0.98, 2.04],
    hpL: [-0.24, 1.05], knL: [-0.48, 0.66], ftL: [-0.88, 0.46], hpR: [-0.06, 1.05], knR: [-0.06, 0.6], ftR: [-0.45, 0.3],
    hair: 'spiky', dir: [-0.9, 0.55], scarf: [-1, 0.15], look: 1, weather: 'storm',
  },
  { // a two-handed energy blast
    head: [0.04, 1.99], neck: [0, 1.79], hip: [-0.05, 1.02],
    shL: [-0.25, 1.7], elL: [0.06, 1.42], haL: [0.44, 1.38], shR: [0.22, 1.7], elR: [0.45, 1.6], haR: [0.54, 1.48],
    hpL: [-0.17, 1.0], knL: [-0.52, 0.56], ftL: [-0.7, 0.04], hpR: [0.07, 1.0], knR: [0.38, 0.54], ftR: [0.54, 0.04],
    hair: 'spiky', dir: [0, 1], orb: [0.8, 1.43, 0.25], look: 1, weather: 'sun',
  },
  { // a sword raised high in both hands, a cape behind
    head: [0, 1.96], neck: [0, 1.78], hip: [0, 1.03],
    shL: [-0.27, 1.7], elL: [-0.42, 2.0], haL: [-0.1, 2.3], shR: [0.27, 1.7], elR: [0.4, 2.02], haR: [0.0, 2.36],
    hpL: [-0.13, 1.0], knL: [-0.32, 0.55], ftL: [-0.46, 0.04], hpR: [0.13, 1.0], knR: [0.3, 0.53], ftR: [0.46, 0.04],
    hair: 'spiky', dir: [-0.7, 0.7], scarf: [-1, -0.5], cape: true, sword: [[-0.12, 2.22], [0.66, 2.98]], look: 1, weather: 'rain',
  },
  { // a flying kick
    head: [-0.3, 1.94], neck: [-0.2, 1.75], hip: [0.05, 1.1],
    shL: [-0.42, 1.64], elL: [-0.66, 1.9], haL: [-0.74, 2.16], shR: [-0.02, 1.7], elR: [0.2, 1.48], haR: [0.0, 1.32],
    hpL: [-0.02, 1.03], knL: [0.2, 0.66], ftL: [-0.1, 0.36], hpR: [0.13, 1.08], knR: [0.55, 1.18], ftR: [1.0, 1.32],
    hair: 'spiky', dir: [-0.9, 0.5], scarf: [-1, 0.4], look: 1, weather: 'wind',
  },
  { // a heroine floating, one hand raised, long hair streaming
    head: [0, 1.97], neck: [0, 1.8], hip: [0, 1.05],
    shL: [-0.19, 1.72], elL: [-0.38, 1.42], haL: [-0.62, 1.24], shR: [0.19, 1.72], elR: [0.44, 1.62], haR: [0.6, 1.92],
    hpL: [-0.08, 1.0], knL: [-0.12, 0.55], ftL: [-0.06, 0.08], hpR: [0.08, 1.0], knR: [0.18, 0.62], ftR: [0.02, 0.3],
    hair: 'long', dir: [-1, -0.2], skirt: true, orb: [0.66, 2.12, 0.1], look: 1, weather: 'snow',
  },
  { // powering up: fists clenched, hair on end, flames of light all round
    head: [0, 1.98], neck: [0, 1.79], hip: [0, 1.02],
    shL: [-0.29, 1.7], elL: [-0.62, 1.48], haL: [-0.5, 1.14], shR: [0.29, 1.7], elR: [0.62, 1.48], haR: [0.5, 1.14],
    hpL: [-0.15, 1.0], knL: [-0.42, 0.56], ftL: [-0.5, 0.04], hpR: [0.15, 1.0], knR: [0.42, 0.56], ftR: [0.5, 0.04],
    hair: 'spiky', dir: [0, 1], tall: 1.5, look: 0, weather: 'sunset',
  },
];

const SKIN = 225, CLOTH = 150, DARK = 112, HAIR = 190;

function fighterArt(p) {
  const [c, g] = canvas(W, H);
  const px = ([x, y]) => [W / 2 + x * U, H - 28 - y * U];
  const path = (pts, close) => { g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(...px(q)) : g.moveTo(...px(q)))); if (close) g.closePath(); };
  // a filled shape with its line drawn round it
  const ink = (pts, tone, w = 3) => { path(pts, true); g.fillStyle = rgb(tone); g.fill(); g.strokeStyle = rgb(tone, 215); g.lineWidth = w; g.stroke(); };
  const line = (pts, tone, w = 2.5, v = 190) => { path(pts); g.strokeStyle = rgb(tone, v); g.lineWidth = w; g.stroke(); };
  // a muscle from a to b: its radius at the start, at the bulge and at the end, with round ends
  const limb = (a, b, r0, rm, r1, tone) => {
    const an = Math.atan2(b[1] - a[1], b[0] - a[0]), pts = [];
    for (const s of [1, -1]) {
      for (let i = 0; i <= 8; i++) {
        const t = s > 0 ? i / 8 : 1 - i / 8, q = lerp(a, b, t), r = r0 * (1 - t) + r1 * t + (rm - (r0 + r1) / 2) * Math.sin(Math.PI * Math.pow(t, 0.8));
        pts.push([q[0] + Math.cos(an + s * Math.PI / 2) * r, q[1] + Math.sin(an + s * Math.PI / 2) * r]);
      }
      const e = s > 0 ? b : a, r = s > 0 ? r1 : r0;
      for (let i = 1; i < 6; i++) { const q = an + s * Math.PI / 2 - (i / 6) * Math.PI; pts.push([e[0] + Math.cos(q) * r, e[1] + Math.sin(q) * r]); }
    }
    ink(pts, tone);
  };
  const girl = p.hair === 'long', [hx, hy] = p.head;

  // ---- its weather, behind it
  weatherArt(g, p.weather);

  // ---- the cape or scarf, and long hair, streaming behind
  if (p.scarf) {
    const [dx, dy] = p.scarf, len = p.cape ? 1.2 : 1.1;
    for (const k of p.cape ? [0] : [0.12, -0.05]) {
      const top = [], bot = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16, w = (p.cape ? 0.2 + t * 0.12 : 0.07) * (p.cape ? 1 : 1 - t * 0.5);
        const x = p.neck[0] + dx * len * t * (1 - k), y = p.neck[1] - 0.02 + dy * len * t + Math.sin(t * 7 + k * 9) * 0.09 * t - k * t;
        top.push([x - dy * w, y + dx * w * -1]); bot.push([x + dy * w, y - w * (i === 16 ? 0.4 : 1)]);
      }
      ink([...top, ...bot.reverse()], p.cape ? DARK : CLOTH);
      if (p.cape) for (const f of [0.25, 0.5, 0.75]) line(top.map((q, i) => lerp(q, bot[16 - i], f)).slice(3), DARK, 2, 120);
    }
  }
  if (girl) for (let s = 6; s >= 0; s--) {
    const pts = [], back = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, w = 0.07 * Math.sin(Math.PI * (0.25 + t * 0.75));
      const x = hx + 0.04 - s * 0.03 - t * (0.45 + s * 0.09), y = hy + 0.12 - t * (1.25 - s * 0.13) + Math.sin(t * 6 + s * 0.6) * 0.07;
      pts.push([x + w, y + w]); back.push([x - w, y - w]);
    }
    ink([...pts, ...back.reverse()], HAIR - (s % 2) * 25, 2.5);
  }

  // ---- the legs: loose trousers into tall boots
  const leg = (hp, kn, ft) => {
    const d = Math.hypot(ft[0] - kn[0], ft[1] - kn[1]) || 1, ux = (ft[0] - kn[0]) / d, uy = (ft[1] - kn[1]) / d;
    const toe = p.look && Math.abs(ux) < 0.8 ? 1 : Math.sign(ft[0]) || 1;
    limb(lerp(kn, ft, 0.45), ft, 0.075, 0.08, 0.06, DARK);
    limb([ft[0] - toe * 0.03, ft[1]], [ft[0] + ux * 0.05 + toe * 0.15 * (1 - Math.abs(ux) * 0.7), ft[1] + uy * 0.05 + (1 - Math.abs(uy)) * 0.12], 0.06, 0.065, 0.04, DARK);
    if (girl) { limb(hp, kn, 0.1, 0.1, 0.07, SKIN); limb(kn, lerp(kn, ft, 0.5), 0.07, 0.085, 0.06, SKIN); }
    else { limb(kn, lerp(kn, ft, 0.55), 0.11, 0.135, 0.12, CLOTH); limb(hp, kn, 0.14, 0.155, 0.115, CLOTH); line([lerp(hp, kn, 0.45), lerp(hp, kn, 0.95)], CLOTH, 2, 110); }
    const e = lerp(kn, ft, 0.55), w = 0.115;                                                     // the boot's cuff
    ink([[e[0] - uy * w, e[1] + ux * w], [e[0] + uy * w, e[1] - ux * w], [e[0] + uy * w + ux * 0.07, e[1] - ux * w + uy * 0.07], [e[0] - uy * w + ux * 0.07, e[1] + ux * w + uy * 0.07]], HAIR);
  };
  leg(p.hpL, p.knL, p.ftL);
  leg(p.hpR, p.knR, p.ftR);

  // ---- the arms: bare muscle, a sleeve at the shoulder, a guard on the wrist, a fist
  const arm = (sh, el, ha) => {
    const k = girl ? 0.66 : 1;
    limb(el, ha, 0.085 * k, 0.1 * k, 0.065 * k, SKIN);
    limb(sh, el, 0.12 * k, 0.125 * k, 0.085 * k, SKIN);
    limb(sh, lerp(sh, el, 0.35), 0.145 * k, 0.15 * k, 0.13 * k, CLOTH);
    limb(lerp(el, ha, 0.45), lerp(el, ha, 0.85), 0.09 * k, 0.095 * k, 0.085 * k, DARK);
    limb(ha, lerp(el, ha, 1.12), 0.085 * k, 0.095 * k, 0.08 * k, SKIN);
  };
  if (p.look) arm(p.shL, p.elL, p.haL);

  // ---- the body: a V-shaped chest with the jacket open over it, then the belt
  limb(p.neck, lerp(p.neck, p.head, 0.6), girl ? 0.05 : 0.085, 0.08, 0.07, SKIN);
  const w = girl ? 0.02 : 0.1, wl = lerp(p.shL, p.hpL, 0.75), wr = lerp(p.shR, p.hpR, 0.75);
  const cl = lerp(p.shL, p.hpL, 0.3), cr = lerp(p.shR, p.hpR, 0.3);
  ink([lerp(p.neck, p.shL, 0.3), [p.shL[0] - w * 0.7, p.shL[1] + 0.06], [cl[0] - w, cl[1]], [wl[0] - 0.02, wl[1]], [p.hpL[0] - 0.08, p.hpL[1]], [p.hpR[0] + 0.08, p.hpR[1]], [wr[0] + 0.02, wr[1]], [cr[0] + w, cr[1]], [p.shR[0] + w * 0.7, p.shR[1] + 0.06], lerp(p.neck, p.shR, 0.3)], CLOTH);
  const at = (u, v) => lerp(lerp(p.shL, p.shR, 0.5 + u), lerp(p.hpL, p.hpR, 0.5 + u * 1.2), v);    // u across (-0.5..0.5), v down
  if (girl) {
    ink([at(-0.35, 0.02), at(0, 0.3), at(0.35, 0.02), p.neck], SKIN);
    line([at(-0.6, 0.38), at(-0.25, 0.46), at(0, 0.38), at(0.25, 0.46), at(0.6, 0.38)], CLOTH);
  } else {
    ink([at(-0.33, -0.08), at(-0.3, 0.45), at(-0.2, 0.97), at(0.2, 0.97), at(0.3, 0.45), at(0.33, -0.08)], SKIN);
    line([at(-0.29, 0.3), at(-0.12, 0.4), at(0, 0.34), at(0.12, 0.4), at(0.29, 0.3)], SKIN, 3);     // the pecs
    line([at(0, 0.02), at(0, 0.95)], SKIN, 2.5);
    for (const v of [0.54, 0.69, 0.84]) line([at(-0.17, v), at(0, v + 0.03), at(0.17, v)], SKIN, 2.5);   // the six-pack
    for (const s of [-1, 1]) line([at(s * 0.33, -0.05), at(s * 0.31, 0.45), at(s * 0.2, 1)], HAIR, 6, 230);   // the jacket's edge
  }
  if (p.skirt) {
    const [x, y] = p.hip;
    ink([[x - 0.17, y + 0.14], [x + 0.17, y + 0.14], [x + 0.4, y - 0.36], [x + 0.2, y - 0.28], [x + 0.03, y - 0.42], [x - 0.18, y - 0.3], [x - 0.42, y - 0.4]], CLOTH);
    for (const q of [[0.2, -0.28], [0.03, -0.42], [-0.18, -0.3]]) line([[x + q[0] * 0.5, y + 0.1], [x + q[0], y + q[1]]], CLOTH, 2, 130);
  }
  const bl = at(-0.68, 0.95), br = at(0.68, 0.95);
  ink([[bl[0], bl[1] + 0.05], [br[0], br[1] + 0.05], [br[0], br[1] - 0.06], [bl[0], bl[1] - 0.06]], HAIR);
  const kn = at(0.1, 0.96), side = p.scarf ? -1 : 1;
  for (const [a, l] of [[-0.9, 0.42], [-1.3, 0.36]]) limb(kn, [kn[0] + Math.cos(a) * l * side, kn[1] + Math.sin(a) * l], 0.03, 0.045, 0.05, HAIR);

  // ---- the head: a sharp jaw, burning eyes, angry brows
  const f = p.look * 0.035, r = girl ? 0.145 : 0.16;
  if (p.hair === 'spiky') spikes(-1);
  ink([[hx - r, hy + 0.1], [hx - r, hy - 0.02], [hx - r * 0.62 + f, hy - 0.13], [hx + f, hy - 0.2], [hx + r * 0.62 + f, hy - 0.13], [hx + r, hy - 0.02], [hx + r, hy + 0.1], [hx, hy + 0.18]], SKIN);
  for (const s of [-1, 1]) {
    const ex = hx + s * 0.068 + f, ey = hy - 0.02;
    path([[ex - s * 0.045, ey - 0.012], [ex + s * 0.05, ey + 0.03], [ex + s * 0.035, ey - 0.022]], true);
    g.fillStyle = rgb(60, 0, 255); g.fill();
    line([[ex - s * 0.05, ey + 0.012], [ex + s * 0.06, ey + 0.055]], 60, 4, 230);
  }
  line([[hx + f * 1.6 - 0.035, hy - 0.115], [hx + f * 1.6 + 0.035, hy - 0.108]], SKIN, 3);
  if (p.hair === 'spiky') spikes(1);
  else {
    // a fringe and two long locks
    ink([[hx - r - 0.03, hy - 0.04], [hx - r - 0.02, hy + 0.16], [hx, hy + 0.25], [hx + r + 0.02, hy + 0.16], [hx + r + 0.03, hy - 0.04], [hx + 0.1, hy + 0.09], [hx + 0.05, hy + 0.02], [hx - 0.02, hy + 0.1], [hx - 0.07, hy + 0.02]], HAIR);
    for (const s of [-1, 1]) limb([hx + s * r, hy + 0.06], [hx + s * (r + 0.03) - 0.05, hy - 0.42], 0.035, 0.045, 0.008, HAIR);
  }
  if (!p.look) arm(p.shL, p.elL, p.haL);
  if (p.sword) {
    const [a, b] = p.sword, d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, q = (l, s) => [a[0] + ux * l * d - uy * s, a[1] + uy * l * d + ux * s];
    path([q(0.22, 0.04), q(0.9, 0.045), q(1.05, -0.03), q(0.22, -0.035)], true);
    g.fillStyle = rgb(170, 90, 255); g.fill(); g.strokeStyle = rgb(170, 255, 80); g.lineWidth = 3; g.stroke();
    ink([q(0.18, 0.11), q(0.23, 0.11), q(0.23, -0.11), q(0.18, -0.11)], HAIR);
    limb(q(-0.1, 0), q(0.18, 0), 0.025, 0.025, 0.025, DARK);
  }
  arm(p.shR, p.elR, p.haR);
  if (p.orb) {
    const [x, y] = px(p.orb), R = p.orb[2] * U, o = g.createRadialGradient(x, y, 0, x, y, R * 1.6);
    o.addColorStop(0, 'rgba(255,120,255,1)'); o.addColorStop(0.45, 'rgba(220,60,255,0.95)'); o.addColorStop(1, 'rgba(120,0,120,0)');
    g.fillStyle = o; g.beginPath(); g.arc(x, y, R * 1.6, 0, 7); g.fill();
    g.strokeStyle = rgb(160, 255, 120); g.lineWidth = 3;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x, y, R * 1.15, R * 0.4, i * 1.05, 0, 7); g.stroke(); }
  }
  return c;

  // the hair, spike by spike: first the ones behind the head, then the crown and the fringe
  function spikes(front) {
    const base = Math.atan2(p.dir[1], p.dir[0]), k = p.tall || 1;
    const one = (a, len, wide, y0 = 0.05) => {
      const cx = hx + Math.cos(a) * 0.07, cy = hy + y0 + Math.sin(a) * 0.07, n = a + Math.PI / 2, tip = [cx + Math.cos(a) * len, cy + Math.sin(a) * len + len * 0.12];
      const L = [cx + Math.cos(n) * wide, cy + Math.sin(n) * wide], R = [cx - Math.cos(n) * wide, cy - Math.sin(n) * wide];
      ink([L, lerp(lerp(L, tip, 0.5), [cx, cy], -0.06), tip, lerp(lerp(R, tip, 0.5), [cx, cy], 0.12), R], HAIR);
    };
    if (front < 0) { for (let i = 0; i < 9; i++) { const o = -1.7 + i * 0.425; one(base + o, (0.34 + 0.24 * Math.cos(o * 0.8)) * k, 0.1); } return; }
    for (const o of [-1.1, 1.1, -0.55, 0.55, 0]) one(Math.PI / 2 + (base - Math.PI / 2) * 0.6 + o, (0.26 + 0.12 * Math.cos(o)) * k, 0.085, 0.09);
    for (const [x, l] of [[-0.12, 0.15], [0.1, 0.14], [-0.03, 0.17]]) ink([[hx + x - 0.05, hy + 0.15], [hx + x + 0.06, hy + 0.15], [hx + x + f * 1.5, hy + 0.15 - l]], HAIR);
  }
}

// the weather round a fighter, drawn into its picture
function weatherArt(g, kind) {
  let sd = 7 + kind.length * 31;
  const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  g.save();
  if (kind === 'storm') for (const [x, y, s] of [[90, 60, 1], [470, 330, 0.9], [150, 440, 0.6]]) {       // lightning
    for (const [c, w] of [[rgb(90, 0, 120), 14], [rgb(130, 120, 255), 5]]) {
      g.strokeStyle = c; g.lineWidth = w * s; g.beginPath(); g.moveTo(x, y);
      for (const [dx, dy] of [[-30, 70], [14, 84], [-26, 160], [30, 176], [-12, 270]]) g.lineTo(x + dx * s, y + dy * s);
      g.moveTo(x + 14 * s, y + 84 * s); g.lineTo(x + 66 * s, y + 130 * s); g.lineTo(x + 56 * s, y + 180 * s); g.stroke();
    }
  } else if (kind === 'sun') {                                                                            // the sun and its rays
    g.translate(290, 330);
    g.strokeStyle = rgb(75, 130); g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 200, 0, 7); g.stroke();
    for (let i = 0; i < 20; i++) { g.rotate(Math.PI / 10); g.fillStyle = rgb(74, 60); g.beginPath(); g.moveTo(212, -15); g.lineTo(i % 2 ? 282 : 252, 0); g.lineTo(212, 15); g.fill(); }
  } else if (kind === 'rain') {                                                                           // slanting rain
    for (let i = 0; i < 70; i++) { const x = rnd() * 640, y = rnd() * 680, l = 25 + rnd() * 45; g.strokeStyle = rgb(60, 90 + rnd() * 120, 60); g.lineWidth = 2 + rnd() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.35, y + l); g.stroke(); }
  } else if (kind === 'wind') {                                                                           // curling gusts
    for (const [x, y, r] of [[120, 150, 1], [430, 480, 1.1], [130, 560, 0.8], [440, 110, 0.7]]) {
      g.strokeStyle = rgb(75, 170, 30); g.lineWidth = 6;
      for (let k = 0; k < 2; k++) { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i * 0.24 + k * 0.5, q = (70 - i * 1.5 - k * 14) * r; g.lineTo(x + Math.cos(a) * q * 1.35, y + Math.sin(a) * q); } g.stroke(); }
    }
  } else if (kind === 'snow') {                                                                           // snowflakes
    for (let i = 0; i < 26; i++) {
      const x = 20 + rnd() * 536, y = 20 + rnd() * 680, r = 6 + rnd() * 17;
      g.strokeStyle = rgb(80, 180, 150); g.lineWidth = 2.5;
      for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + i; g.beginPath(); g.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); }
    }
  } else {                                                                                                // flames of light
    for (const [s, t, l] of [[1.0, 62, 80], [0.78, 74, 150]]) {
      g.beginPath(); g.moveTo(288, 712);
      for (let i = 0; i <= 14; i++) { const u = i / 14, w = Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.08)) * 245 * s; g.lineTo(288 - w - (i % 2) * 26, 705 - u * 640 * s - (i % 2) * 34); }
      for (let i = 14; i >= 0; i--) { const u = i / 14, w = Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.08)) * 245 * s; g.lineTo(288 + w + (i % 2) * 26, 705 - u * 640 * s - (i % 2) * 34); }
      g.closePath(); g.fillStyle = rgb(t); g.fill(); g.strokeStyle = rgb(t, l); g.lineWidth = 4; g.stroke();
    }
  }
  g.restore();
}

// ---------------------------------------------------------------- the dragon
// One repeat of the body: fins along the back, rows of scales, belly plates, a halo above and below.
function dragonBody() {
  const w = 128, h = 128, [c, g] = canvas(w, h);
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  const halo = g.createLinearGradient(0, 0, 0, h);
  halo.addColorStop(0, rgb(0)); halo.addColorStop(0.25, rgb(66)); halo.addColorStop(0.8, rgb(66)); halo.addColorStop(1, rgb(0));
  g.fillStyle = halo; g.fillRect(0, 0, w, h);
  for (let x = -64; x < w; x += 64) {                                    // flame-shaped fins (leaning to the tail)
    g.beginPath(); g.moveTo(x + 2, 40); g.quadraticCurveTo(x + 10, 20, x - 6, 8); g.quadraticCurveTo(x + 44, 12, x + 66, 40); g.closePath();
    g.fillStyle = rgb(185); g.fill(); g.strokeStyle = rgb(185, 220); g.lineWidth = 3; g.stroke();
  }
  const body = g.createLinearGradient(0, 34, 0, 96);
  body.addColorStop(0, rgb(120)); body.addColorStop(0.35, rgb(185)); body.addColorStop(1, rgb(125));
  g.fillStyle = body; g.fillRect(0, 34, w, 62);
  g.lineWidth = 2;
  for (let r = 0; r < 4; r++) for (let x = -16; x < w + 16; x += 16) {
    const X = x + (r % 2) * 8, Y = 42 + r * 11;
    g.strokeStyle = rgb(150, 150); g.beginPath(); g.arc(X, Y, 8.5, Math.PI * 0.5, Math.PI * 1.5); g.stroke();
  }
  g.fillStyle = rgb(230); g.fillRect(0, 82, w, 16);                      // the belly
  g.strokeStyle = rgb(130, 160); g.lineWidth = 3;
  for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 82); g.quadraticCurveTo(x - 5, 90, x, 98); g.stroke(); }
  g.strokeStyle = rgb(170, 225);
  for (const y of [35, 82, 98]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  return dataTexture(c, true);
}

// The other parts on one 1024 x 512 picture: the head (left half, facing right, its neck at the left
// middle), a clawed leg, the tail's flame, the flaming pearl it chases, and a curling cloud.
function dragonParts() {
  const [art, g] = canvas(1024, 512);
  const ink = (d, tone, w = 5, v = 220) => { const p = new Path2D(d); g.fillStyle = rgb(tone); g.fill(p); g.strokeStyle = rgb(tone, v); g.lineWidth = w; g.stroke(p); };
  const line = (d, tone, w = 5, v = 220) => { g.strokeStyle = rgb(tone, v); g.lineWidth = w; g.stroke(new Path2D(d)); };
  // the mane: long flames sweeping back
  for (const d of ['M190 170 Q110 120 40 130 Q100 150 120 190 Z', 'M180 190 Q90 170 12 200 Q90 205 130 240 Z', 'M170 320 Q90 350 20 330 Q80 390 170 370 Z', 'M200 340 Q130 400 60 420 Q140 440 230 380 Z', 'M250 350 Q200 430 140 470 Q230 460 290 380 Z']) ink(d, 190);
  // the antlers
  for (const [d, t] of [['M222 150 Q190 90 120 70 Q150 62 172 66 Q150 40 100 22 Q160 26 200 62 Q206 40 196 12 Q232 50 236 92 Q246 120 262 142 Z', 200], ['M270 140 Q256 84 206 40 Q262 60 280 88 Q290 62 282 30 Q314 74 306 112 Q304 130 308 146 Z', 230]]) ink(d, t);
  // the lower jaw, the tongue and the beard
  ink('M230 330 Q250 400 330 402 Q400 402 440 372 Q400 372 370 350 Q320 330 290 300 Z', 150);
  for (const d of ['M260 388 Q250 440 210 480 Q280 460 300 396 Z', 'M300 398 Q300 460 270 500 Q340 460 342 400 Z', 'M345 402 Q350 440 335 474 Q385 440 385 396 Z']) ink(d, 200);
  ink('M300 318 Q360 330 400 346 Q440 340 470 318 Q440 362 392 366 Q340 356 300 334 Z', 225);
  // the head: the brow, a long snout, a curled nose
  ink('M190 180 Q220 130 290 134 Q330 138 350 170 Q400 176 430 184 Q440 150 474 160 Q504 172 492 206 Q504 226 486 246 Q440 262 420 262 Q390 300 330 312 Q270 340 230 340 Q180 270 190 180 Z', 185, 6);
  line('M350 172 Q360 200 420 206 M430 184 Q432 204 452 208 Q470 208 470 192', 185, 5);
  line('M300 300 Q350 276 410 250 Q450 244 486 246', 120, 7);
  g.fillStyle = rgb(255, 120, 120);                                                    // the teeth
  for (const [x, y, s, h] of [[466, 246, 14, 44], [436, 252, 11, 26], [410, 260, 11, 28], [382, 276, 10, 24], [354, 290, 10, 22]]) { g.beginPath(); g.moveTo(x - s, y - 2); g.lineTo(x + s, y - 2); g.lineTo(x - 2, y + h); g.fill(); }
  for (const [x, y, h] of [[428, 372, 34], [396, 372, 22], [366, 354, 20]]) { g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 9, y); g.lineTo(x + 4, y - h); g.fill(); }
  // the eye under a flaming brow, the ear, scales on the cheek
  ink('M292 204 Q320 176 356 196 Q336 224 300 220 Z', 60, 5);
  g.fillStyle = rgb(150, 60, 255); g.beginPath(); g.ellipse(326, 204, 17, 13, 0, 0, 7); g.fill();
  ink('M364 186 Q320 160 280 178 Q250 150 226 150 Q240 176 270 196 Q310 180 364 186 Z', 235);
  ink('M226 214 Q180 190 140 206 Q180 230 220 246 Z', 215);
  for (const [x, y] of [[262, 250], [286, 268], [254, 282], [280, 236]]) line(`M${x} ${y - 11} Q${x - 14} ${y} ${x} ${y + 11}`, 150, 3, 160);
  // the whiskers
  line('M462 214 Q520 260 470 320 Q430 370 486 420 Q500 440 480 462', 230, 7, 255);
  line('M440 170 Q470 110 420 80 Q380 60 392 30', 230, 6, 255);

  g.save(); g.translate(512, 0);                                                      // ---- a leg, from the top left
  for (const d of ['M150 160 Q210 160 236 196 Q190 186 160 190 Z', 'M140 170 Q190 196 200 240 Q164 210 130 200 Z', 'M120 176 Q140 214 124 248 Q104 216 100 190 Z', 'M116 168 Q80 180 56 214 Q64 172 100 150 Z']) ink(d, 230, 4);
  ink('M20 16 Q110 0 126 50 Q130 84 96 106 Q140 126 160 160 Q150 196 110 190 Q90 150 50 120 Q20 90 20 16 Z', 170);
  for (const [x, y] of [[60, 40], [84, 60], [60, 76], [90, 128]]) line(`M${x} ${y - 9} Q${x - 12} ${y} ${x} ${y + 9}`, 140, 3, 150);
  ink('M40 100 Q0 110 -10 150 Q30 130 70 134 Z', 200, 4);
  g.restore();
  g.save(); g.translate(768, 0);                                                      // ---- the tail's flame, its root at the right
  for (const d of ['M250 116 Q170 30 40 20 Q110 60 130 100 Z', 'M250 140 Q170 226 50 240 Q110 190 130 156 Z', 'M256 112 Q150 70 8 128 Q150 186 256 144 Z']) ink(d, 200);
  line('M240 128 Q140 112 60 128 M220 108 Q150 70 100 50 M220 148 Q150 190 104 214', 200, 4, 150);
  g.restore();
  g.save(); g.translate(640, 384);                                                    // ---- the flaming pearl
  for (let i = 0; i < 9; i++) { g.save(); g.rotate(i * Math.PI * 2 / 9); ink('M-26 -52 Q-34 -84 6 -118 Q2 -84 26 -52 Z', 170, 4); g.restore(); }
  const o = g.createRadialGradient(-14, -14, 0, 0, 0, 58);
  o.addColorStop(0, rgb(255, 200, 255)); o.addColorStop(0.6, rgb(230, 60, 220)); o.addColorStop(1, rgb(180, 200, 120));
  g.fillStyle = o; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fill();
  line('M-30 10 Q0 -40 34 -4 Q20 34 -8 20', 200, 5, 255);
  g.restore();
  g.save(); g.translate(768, 256);                                                    // ---- a curling cloud
  ink('M14 190 Q30 150 70 156 Q64 96 124 92 Q176 88 184 136 Q236 130 242 178 Q236 200 206 196 Q120 210 14 190 Z', 105, 5, 190);
  line('M96 176 Q70 130 112 116 Q150 112 146 146 Q138 166 118 154 Q112 140 126 138 M176 182 Q170 150 198 150 Q220 156 210 174 Q200 180 194 170', 105, 5, 190);
  g.restore();
  return dataTexture(withHalo(art, 1024, 512, 12));
}

// The strip and its parts as one geometry. aS: how far along the body (0 tail, 1 head); aOff: the
// point's place from there, along and across the body; aTex: its place in the picture; aKind: 0 the
// body, 1 a part that rides on it, 2 the pearl, 3 a cloud (these two stay beside it).
function dragonGeometry() {
  const S = [], O = [], T = [], K = [], index = [];
  const vert = (s, x, y, u, v, k) => { S.push(s); O.push(x, y); T.push(u, v); K.push(k); return S.length - 1; };
  // a picture square [x, y, size] (in pixels), its anchor (0..1 in it) at s, `size` long; dx, dy: moved
  const part = (s, [px, py, ps], [ax, ay], size, kind = 1, dx = 0, dy = 0, flip = 1) => {
    const v = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => vert(s, (a - ax) * size * flip + dx, (ay - b) * size + dy, (px + a * ps) / 1024, 1 - (py + b * ps) / 512, kind));
    index.push(v[0], v[2], v[1], v[1], v[2], v[3]);
  };
  const LEG = [512, 0, 256], TAIL = [768, 0, 256], PEARL = [512, 256, 256], CLOUD = [768, 256, 256], HEAD = [0, 0, 512];
  part(0.5, CLOUD, [0.5, 0.5], 0.26, 3, -0.3, -0.13); part(0.5, CLOUD, [0.5, 0.5], 0.3, 3, 0.14, 0.17, -1);
  part(0.36, LEG, [0.2, 0.12], 0.15, 1, 0.03, -0.01); part(0.74, LEG, [0.2, 0.12], 0.15, 1, 0.03, -0.01);
  part(0.02, TAIL, [0.92, 0.5], 0.17);
  const N = 72;
  let last = null;
  for (let i = 0; i <= N; i++) {
    const s = i / N, r = 0.062 * Math.min(1, 0.22 + s * 2.1) * (1 - 0.12 * Math.max(0, s - 0.8) / 0.2);
    const a = vert(s, 0, r, s * 11, 1, 0), b = vert(s, 0, -r, s * 11, 0, 0);
    if (last) index.push(last[0], last[1], a, a, last[1], b);
    last = [a, b];
  }
  part(0.33, LEG, [0.2, 0.12], 0.17); part(0.71, LEG, [0.2, 0.12], 0.17);
  part(0.985, HEAD, [0.37, 0.5], 0.34);
  part(0.5, PEARL, [0.5, 0.5], 0.13, 2, 0.71, 0.05);
  part(0.5, CLOUD, [0.5, 0.5], 0.2, 3, 0.36, -0.17, -1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(S.length * 3), 3));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1));
  g.setAttribute('aOff', new THREE.Float32BufferAttribute(O, 2));
  g.setAttribute('aTex', new THREE.Float32BufferAttribute(T, 2));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(K, 1));
  g.setIndex(index);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), DRAGON_L * 0.8);   // (the shader places the points)
  return g;
}

// ---------------------------------------------------------------- the shaders
const heroVertex = /* glsl */ `
  varying vec2 vUv;
  varying float vY;
  void main() { vUv = uv; vY = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

const dragonVertex = /* glsl */ `
  attribute float aS;
  attribute vec2 aOff;
  attribute vec2 aTex;
  attribute float aKind;
  uniform float uTime;
  uniform float uPhase;
  varying vec2 vUv;
  varying float vY;
  varying float vBody;
  // the body's middle line: a winding river that flows from the head to the tail
  vec2 spine(float s) {
    float a = s * 9.2 + uTime * 0.75 + uPhase;
    return vec2((s - 0.5) * 0.82 - 0.04 * sin(2.0 * a), 0.115 * sin(a) * (1.0 - 0.45 * smoothstep(0.75, 1.0, s)));
  }
  void main() {
    vec2 p;
    if (aKind > 1.5) {
      p = aOff + 0.012 * vec2(sin(uTime * 0.5 + aOff.x * 9.0 + uPhase), cos(uTime * 0.7 + aOff.x * 7.0));
      if (aKind < 2.5) p.y += spine(1.0).y * 0.6;               // (the pearl leads the head on)
    } else {
      vec2 d = normalize(spine(aS + 0.01) - spine(aS - 0.01));
      d = normalize(mix(d, vec2(1.0, 0.0), 0.65 * smoothstep(0.85, 1.0, aS)));     // (the head looks ahead)
      p = spine(aS) + d * aOff.x + vec2(-d.y, d.x) * aOff.y;
    }
    p.x -= 0.14;                                                // (the middle of the whole dragon, pearl and all)
    vUv = aTex;
    vY = clamp(p.y * 1.6 + 0.5, 0.0, 1.0);
    vBody = aKind < 0.5 ? 1.0 : 0.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p * ${DRAGON_L.toFixed(1)}, 0.0, 1.0);
  }
`;

// Laid over the sky with its own cover (not only added to it), so it reads even over a bright aurora.
const fragment = /* glsl */ `
  uniform sampler2D uMap;
  #ifdef DRAGON
  uniform sampler2D uBody;
  varying float vBody;
  #endif
  uniform float uTime;
  uniform float uPhase;
  uniform float uAlpha;
  uniform float uFlash;
  uniform vec3 uLow;
  uniform vec3 uMid;
  uniform vec3 uHigh;
  uniform vec3 uLine;
  uniform vec3 uHot;
  varying vec2 vUv;
  varying float vY;
  void main() {
    #ifdef DRAGON
    vec3 t = vBody > 0.5 ? texture2D(uBody, vUv).rgb : texture2D(uMap, vUv).rgb;
    #else
    // the outline ripples a little, as if blown
    vec2 uv = vUv + vec2(sin(vUv.y * 9.0 + uTime * 1.3 + uPhase) * 0.005, sin(vUv.x * 7.0 + uTime * 0.9 + uPhase) * 0.003);
    vec3 t = texture2D(uMap, uv).rgb;
    #endif
    if (t.r + t.g + t.b < 0.02) discard;                        // (most of the square is empty: nothing more to do)
    float body = smoothstep(0.31, 0.42, t.r), halo = min(t.r, 0.3) / 0.3;
    // light flowing up through it in soft waves
    float flow = 0.5 + 0.5 * sin(vY * 11.0 - uTime * 1.1 + uPhase + 1.5 * sin(vUv.x * 6.0 + uTime * 0.4));
    vec3 col = mix(mix(uLow, uMid, smoothstep(0.0, 0.45, vY)), uHigh, smoothstep(0.45, 0.95, vY));
    vec3 c = col * (halo * 0.34 + body * t.r * (0.72 + 0.4 * flow)) + uLine * t.g * (0.75 + 0.35 * flow) * max(body, 0.7) + uHot * t.b * (1.0 + uFlash);
    c += col * body * uFlash * 0.35;
    float cover = clamp(halo * 0.3 + body * 0.7 + t.g * 0.15, 0.0, 0.92);
    gl_FragColor = vec4(c, cover) * uAlpha;
  }
`;

// ---------------------------------------------------------------- the places
const WEATHERS = ['storm', 'sun', 'rain', 'wind', 'snow', 'sunset'];
const HUB_MID = (WORLD.wallZ + WORLD.southZ) / 2;
const HUB_SIZE = { hero: 410, dragon: 520 }, TRACK_SIZE = { hero: 420, dragon: 480 };
const PAST = 70;                           // how far past the hills' far edge they are (the hills: about 175 deep)
const HUB_UP = 240, HUB_DRAGON_UP = 400;   // over the hub's floor: feet behind the peaks, the rest over them
const TRACK_UP = 270, TRACK_DRAGON_UP = 400;   // over the track's floor there
const SEE_HUB = 1150, SEE_TRACK = 1500, TOO_NEAR = 620;   // from how far they show (nearer, the hills would hide them)
const MOST = { hub: 4, track: 2 };         // the most places shown at once (on the track: fighters; the two dragons besides)
const TRACK_X = WORLD.alleyHalf + 175 + PAST;
const AHEAD = 860;                         // how far ahead of you the two dragons fly
const STEP = 260;                          // a fighter every 260 down the track, left and right in turn

const PLACES = (() => {
  const { halfX, southZ, wallZ, alleyEnd } = WORLD, out = [], X = halfX + 185 + PAST, S = southZ + 185 + PAST;
  // round the hub: from the left of the track's mouth (looking up the track), round by the west, the
  // south (either side of the stalls and the tower there) and the east. [x, z, its size, its height]
  [[-335, wallZ - 800, 480, 215], [-X, 30], [-X, 400], [-520, S], [520, S], [X, 400], [X, 30], [250, wallZ - 740, 600, 400]]
    .forEach(([x, z, size, y], i) => out.push({ hub: true, hero: i % 2 === 0, which: [0, 4, 2, 5, 5, 3, 1, 1][i], x, z, size, y: y ?? (i % 2 ? HUB_DRAGON_UP : HUB_UP) }));
  // down the track (the hills are taller stage by stage, so they stand higher too)
  for (let z = wallZ - 200, i = 0; z > alleyEnd - 1300; z -= STEP, i++) {
    out.push({ hub: false, hero: true, which: (i + 3) % 6, x: (i % 2 ? 1 : -1) * TRACK_X, z, y: trackY(z) + TRACK_UP * (1 + stageIndexAt(z) * 0.09) });
  }
  return out;
})();

export class AuroraHeroes {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.visible = false;
    const plane = new THREE.PlaneGeometry(HERO_H * (W / H), HERO_H).translate(0, HERO_H / 2, 0);
    const dragon = dragonGeometry(), bodyMap = dragonBody(), partsMap = dragonParts();
    this.textures = [bodyMap, partsMap];
    const make = (isHero, i) => {
      const w = WEATHER[isHero ? POSES[i].weather : WEATHERS[i]];
      const color = (hex) => ({ value: new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace) });   // (drawn as it is written)
      const uniforms = {
        uMap: { value: partsMap }, uTime: { value: 0 }, uPhase: { value: i * 1.7 + (isHero ? 0 : 0.9) }, uAlpha: { value: 0 }, uFlash: { value: 0 },
        uLow: color(w.low), uMid: color(w.mid), uHigh: color(w.high), uLine: color(w.line), uHot: color(w.hot),
      };
      if (isHero) { uniforms.uMap.value = dataTexture(withHalo(fighterArt(POSES[i]), W, H, 16)); this.textures.push(uniforms.uMap.value); }
      else uniforms.uBody = { value: bodyMap };
      const mat = new THREE.ShaderMaterial({
        vertexShader: isHero ? heroVertex : dragonVertex, fragmentShader: fragment, defines: isHero ? {} : { DRAGON: 1 }, uniforms,
        transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      });
      const mesh = new THREE.Mesh(isHero ? plane : dragon, mat);
      mesh.visible = false;
      mesh.renderOrder = isHero ? -0.6 : -0.5;      // (over the aurora curtains, under the clouds)
      this.group.add(mesh);
      // at: the place it is at (null: none); want: the one it should be at; a: how far faded in
      return { mesh, u: uniforms, isHero, phase: uniforms.uPhase.value, flicker: w.flicker, at: null, want: null, a: 0 };
    };
    this.heroes = POSES.map((_, i) => make(true, i));
    this.dragons = WEATHERS.map((_, i) => make(false, i));
    this.items = [...this.heroes, ...this.dragons];
    // the two dragons that fly with you: one on each side
    this.escort = [-1, 1].map((side) => ({ escort: true, side, x: side * TRACK_X, y: 0, z: 0 }));
    this.lead = -1;          // the way you run: -1 up the track, 1 home
    this.lastZ = null;
    this.pickT = 0;
    scene.add(this.group);
  }

  // which places are lit: the nearest few in front of you (looked at a few times a second)
  pick(p, camera) {
    for (const it of this.items) it.want = null;
    if (p.x > 1000) return;                         // (World 2 is far away from all this)
    const onTrack = p.z < WORLD.wallZ, see = onTrack ? SEE_TRACK : SEE_HUB;
    const e = camera.matrixWorld.elements, fx = -e[8], fz = -e[10];
    this.near ||= [];
    this.near.length = 0;
    for (const s of PLACES) {
      if (s.hub === onTrack) continue;
      const dx = s.x - p.x, dz = s.z - p.z, d = Math.hypot(dx, dz) || 1;
      if (d > see || (onTrack && d < TOO_NEAR)) continue;
      s.score = d - ((dx * fx + dz * fz) / d) * see * 0.6;
      this.near.push(s);
    }
    this.near.sort((a, b) => a.score - b.score);
    let n = 0;
    for (const s of this.near) {
      if (n >= (onTrack ? MOST.track : MOST.hub)) break;
      const it = (s.hero ? this.heroes : this.dragons)[s.which];
      if (it.want) continue;
      it.want = s; n++;
    }
    if (onTrack) {                                  // (other dragons on every stage)
      const k = stageIndexAt(p.z);
      this.escort.forEach((s, i) => { this.dragons[(k * 2 + i) % 6].want = s; });
    }
  }

  // night: 0 by day .. 1 at full night; p: where you are
  update(dt, time, night, camera, p) {
    const k = Math.max(0, Math.min(1, (night - 0.25) / 0.55));
    this.group.visible = k > 0.01;
    if (!this.group.visible) { this.lastZ = null; return; }
    if ((this.pickT -= dt) <= 0) { this.pickT = 0.2; this.pick(p, camera); }

    // the dragons that fly with you: they surge on ahead the way you run
    const jumped = this.lastZ === null || Math.abs(p.z - this.lastZ) > 150;
    const v = jumped || dt <= 0 ? 0 : (p.z - this.lastZ) / dt;
    this.lastZ = p.z;
    if (Math.abs(v) > 6) this.lead += (Math.sign(v) - this.lead) * Math.min(1, dt * 1.6);
    for (const s of this.escort) {
      const z = THREE.MathUtils.clamp(p.z + this.lead * AHEAD + Math.sin(time * 0.4 + s.side) * 30, WORLD.alleyEnd - 1000, WORLD.wallZ + 900);
      const y = Math.max(trackY(z), trackY(p.z) - 80) + TRACK_DRAGON_UP + Math.sin(time * 0.6 + s.side * 2) * 14;
      const q = jumped ? 1 : Math.min(1, dt * 3);
      s.z += (z - s.z) * q; s.y += (y - s.y) * q;
    }

    const cam = camera.position;
    for (const it of this.items) {
      const { mesh, u, phase, isHero } = it;
      // fade out where it is, then in at its next place
      const stay = it.at && it.at === it.want;
      it.a = Math.max(0, Math.min(1, it.a + (stay ? dt : -dt) * 2.5));
      if (!stay && it.a === 0) {
        it.at = it.want;
        if (it.at) {
          const size = (it.at.size || (it.at.hub ? HUB_SIZE : TRACK_SIZE)[isHero ? 'hero' : 'dragon']) / 100;
          // a fighter faces the middle (its picture faces right)
          const mx = -it.at.x, mz = it.at.hub ? HUB_MID - it.at.z : 0, dx = it.at.x - cam.x, dz = it.at.z - cam.z;
          mesh.scale.set(mx * -dz + mz * dx < 0 ? -size : size, size, size);
        }
      }
      mesh.visible = it.a > 0;
      if (!mesh.visible) continue;
      const s = it.at;
      mesh.position.set(s.x, s.y + (s.escort ? 0 : Math.sin(time * 0.5 + phase) * 8), s.z);
      if (s.escort) {
        // it heads the way you run and in a little over the track, so you see its whole length
        mesh.scale.x = Math.abs(mesh.scale.x);
        mesh.rotation.y = Math.atan2(-this.lead * 0.8, -s.side * 0.6);
      } else mesh.rotation.y = Math.atan2(cam.x - s.x, cam.z - s.z);
      u.uTime.value = time;
      u.uAlpha.value = k * it.a * (0.92 + 0.08 * Math.sin(time * 0.5 + phase));
      // a thunderstorm's lightning: two quick flashes every few seconds
      const f = (time * 0.22 + phase) % 1;
      u.uFlash.value = it.flicker && (f < 0.025 || (f > 0.045 && f < 0.075)) ? 1 : 0;
    }
  }

  dispose() {
    this.group.removeFromParent();
    this.group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    for (const t of this.textures) t.dispose();
  }
}
