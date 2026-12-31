// The starting place's shops, machines and boards, built from the reference video (Screen Recording
// 2026-12-29). Standing on the starting point and looking at the track, from the right round to the left:
//
//   east wall     TOP CASH, TOP TIME, TOP LIKES (orange boards in golden frames)
//   north wall    the pink lightning creature, the Like + Join board, the sun wheel, the Admin Machine
//   track mouth   V.I.P on the right wall; Upgrade Carry, the quest board, (the way through), the Winter
//                 Lucky Block, Upgrade Jump, Base Skins; SAFE ZONE and a shield on the grass before them
//   north wall    the Worlds portal, the Craft Pad, the Craft Machine, the exclusive pets' stand
//   west wall     the Character Market, the Fuse Machine
//   on the grass  the Invite Friends stage, right of the starting point
//
// Every builder takes a Prop (see StartingPlace.js): local units, facing +z, k times as big in the world.
// What moves goes in place.lobbyFx ({ update(dt, time) }).

import * as THREE from 'three';
import { canvasTexture, drawOutlinedText } from '../util/canvasText.js';
import { solidNight } from '../util/solid.js';
import { WORLD, PORTAL_POINT, formatNumber } from '../../shared/gameData.js';
import { questPeriod } from '../../shared/worldCatalog.js';
import { COMMUNITY_GIFT_SPEED, COMMUNITY_GIFT_CASH } from '../../shared/shopCatalog.js';
import { swirlTexture } from './World2.js';
import { vipPanel } from './StageScreens.js';
import { solid, line, fx, canvas, words, sheet, decal, block, pixels, eye, clockText, lightning, FONT_BOLD, INK, WHITE, GOLD, STEEL, DARK } from './lobbyKit.js';
import { stall, KEEPERS, WARES } from './LobbyShops.js';
import { InviteSpot, INVITE_RADIUS } from '../entities/InviteSpot.js';
import { craftMachine, fuseMachine, adminMachine, sunWheel, craftPad } from './LobbyMachines.js';

const ORANGE = '#f27a1c', ORANGE_D = '#b8520e', TAU = Math.PI * 2;

// a board's frame: two stone-footed posts, a thick rounded frame w x h from y up, a golden moulding with
// bulbs, a little crest on top
function boardFrame(s, w, h, y, wood, dark, f = 'wood') {
  for (const x of [-1, 1]) s.box(x * (w / 2 + 1.7), 0, -0.4, 3, 1.4, 4, '#8d8f9c', { f: 'stone', r: 0.3 }).lathe(x * (w / 2 + 1.7), 1.3, -0.4, [[0.95, 0], [0.95, 0.6], [0.7, 1.1], [0.7, y + h - 0.6], [1, y + h], [1, y + h + 0.7]], dark, { f, seg: 14 }).ball(x * (w / 2 + 1.7), y + h + 2.9, -0.4, 1, GOLD, { f: 'gold' });
  s.box(0, y - 1.4, -0.4, w + 2.8, h + 2.8, 1.8, wood, { f, r: 0.5 });
  for (const k of [-1, 1]) s.rod([-w / 2 - 0.4, y + h / 2 + k * (h / 2 + 0.4), 0.6], [w / 2 + 0.4, y + h / 2 + k * (h / 2 + 0.4), 0.6], 0.42, GOLD, { f: 'gold' }).rod([k * (w / 2 + 0.4), y - 0.4, 0.6], [k * (w / 2 + 0.4), y + h + 0.4, 0.6], 0.42, GOLD, { f: 'gold' });
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.ball(a * (w / 2 + 0.4), y + h / 2 + b * (h / 2 + 0.4), 0.7, 0.7, GOLD, { f: 'gold', seg: 12 });
  const n = Math.round(w / 2.4);
  for (let i = 0; i < n; i++) for (const b of [-1, 1]) s.ball(-w / 2 + ((i + 0.5) * w) / n, y + h / 2 + b * (h / 2 + 0.95), 0.6, 0.3, '#fff2b0', { f: 'glow', seg: 8 });
  s.plate([[-w * 0.3, 0], [w * 0.3, 0], [w * 0.2, 1.6], [0, 2.6], [-w * 0.2, 1.6]], 1.2, 0, y + h + 1.2, -1, dark, { f }).ball(0, y + h + 2.3, 0.3, 0.7, GOLD, { f: 'gold' });
}

// ---------------------------------------------------------------- the leaderboards (east wall)
const BOARDS = [
  { key: 'cash', title: 'Top Cash 💵', fmt: (n) => `$${formatNumber(n)}`, empty: 'No cash yet' },
  { key: 'play', title: 'Top Time ⏰', fmt: clockText, empty: 'No times yet' },
  { key: 'likes', title: 'Top Likes 👍', fmt: (n) => formatNumber(n), empty: 'No likes yet' },
];
// setRows([{ name, value }]) (see Game.refreshLeaderboard)
class LuckyBoard {
  constructor(p, spec) {
    Object.assign(this, spec);
    const W = 19, H = 27;
    solid(p, (s) => {
      boardFrame(s, W, H, 3.3, ORANGE, ORANGE_D);
      s.lathe(0, H + 6.4, -0.4, [[1.1, 0], [0.5, 0.5], [0.4, 1.2], [1.5, 2.2], [1.8, 3.6], [1.6, 3.6], [1.3, 2.4], [0, 1.8]], GOLD, { f: 'gold' });   // a cup on top
      for (const x of [-1, 1]) s.ring(x * 1.8, H + 9, -0.4, 0.7, 0.18, GOLD, { f: 'gold', seg: 16 });
    });
    this.canvas = canvas(608, 864);
    this.texture = canvasTexture(this.canvas);
    sheet(p, W, H, this.texture, 0, 3.3 + H / 2, 0.66);
    p.solid(-W / 2 - 3.2, W / 2 + 3.2, -2.4, 1.6);
    this.setRows([]);
  }

  setRows(rows) {
    const key = rows.map((r) => `${r.name}|${this.fmt(r.value)}`).join();
    if (key === this.shown) return;   // (nothing new to draw)
    this.shown = key;
    const g = this.canvas.getContext('2d'), w = this.canvas.width, h = this.canvas.height;
    g.fillStyle = '#f98f42'; g.fillRect(0, 0, w, h);
    for (let x = 24; x < w; x += 48) for (let y = 24; y < h; y += 48) { g.fillStyle = 'rgba(150,60,0,0.18)'; g.fillRect(x - 7, y - 6, 18, 18); g.fillStyle = 'rgba(255,190,120,0.35)'; g.fillRect(x - 9, y - 9, 17, 17); }
    words(g, this.title, w / 2, 70, 68, '#ffffff');
    if (!rows.length) words(g, this.empty, w / 2, h / 2, 46, '#ffffff');
    const RANK = ['#ffe02a', '#e6ecf6', '#e8743a'];
    rows.slice(0, 8).forEach((r, i) => {
      const y = 178 + i * 86;
      words(g, String(i + 1), 44, y, 50, RANK[i] || '#ffffff');
      const hue = [...r.name].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 360;   // a little face
      g.fillStyle = `hsl(${hue} 65% 42%)`; g.fillRect(84, y + 4, 48, 26); g.fillStyle = '#ffd9b8'; g.fillRect(90, y - 24, 36, 32);
      g.fillStyle = `hsl(${(hue + 140) % 360} 45% 25%)`; g.fillRect(86, y - 32, 44, 14); g.fillStyle = INK; g.fillRect(98, y - 10, 5, 8); g.fillRect(113, y - 10, 5, 8);
      words(g, r.name.slice(0, 12), 148, y, 37, '#ffffff', { align: 'left' });
      words(g, this.fmt(r.value), w - 20, y, 35, '#6dff3a', { align: 'right' });
    });
    this.texture.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- the north wall, right of the track
// a 6 and a 7 built of pink blocks, with eyes, arms and trainers
function pinkCreature(p) {
  const P = '#ff38e0', D = '#d41fc0';
  const body = solid(p, (s) => {
    pixels(s, ['pppp', 'p...', 'pppp', 'p..p', 'pppp'], 1.9, -4.6, 4, 0, 3.4, { p: P }); block(s, -4.6, 5.9, 0, 3.8, 1.9, 2.4, D);
    pixels(s, ['pppp', '...p', '..pp', '..p.', '..p.'], 1.9, 4.6, 4, 0, 3.4, { p: P });
    eye(s, -6, 7.4, 1.8, 2.3); eye(s, -3.1, 7.4, 1.8, 2.3); eye(s, 3.4, 11.3, 1.8, 2.3); eye(s, 6.3, 11.3, 1.8, 2.3);
    block(s, -4.6, 5, 1.75, 2.4, 0.5, 0.3, INK); for (const x of [-1, 1]) block(s, -4.6 + x * 1.3, 5.4, 1.75, 0.5, 0.5, 0.3, INK);
    for (const x of [-6.6, -2.8, 3.8, 6.2]) { block(s, x, 1.2, 0, 1.2, 3, 1.3, D); block(s, x, 0.4, 0.5, 1.9, 1, 3, WHITE); block(s, x, 0, 0.5, 2, 0.45, 3.1, '#ff3a4a'); }
    for (const x of [-1, 1]) { block(s, x * 9.4, 6.2, 0.4, 2.4, 1.2, 1.2, P); block(s, x * 10.4, 7.2, 0.4, 1.2, 1.8, 1.2, P); block(s, x * 10.4, 8.8, 0.4, 2, 2, 2, WHITE); }
  });
  const y0 = body.position.y;
  fx(p.place, (dt, t) => { body.position.y = y0 + Math.abs(Math.sin(t * 3)) * 0.9 * p.k; body.rotation.z = Math.sin(t * 3) * 0.05; });
  lightning(p, '#ff9af6', 24, 13, 9, 7.5, 12);
  p.round(6.5);
}

function likeBoard(p) {
  const W = 20, H = 13;
  solid(p, (s) => {
    boardFrame(s, W, H, 3.4, '#9a5426', '#6a3414');
    // a golden star on the crest
    const star = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU + Math.PI / 2, r = i % 2 ? 1 : 2.3; return [Math.cos(a) * r, Math.sin(a) * r]; });
    s.plate(star, 1.1, 0, H + 8.6, -0.9, GOLD, { f: 'gold', bevel: 0.35 });
  });
  const tex = canvasTexture(canvas(800, 520, (g, w, h) => {
    g.fillStyle = '#7c3a16'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 65) { g.fillStyle = 'rgba(30,8,0,0.4)'; g.fillRect(0, y, w, 4); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? 'rgba(40,12,0,0.16)' : 'rgba(210,130,70,0.14)'; g.fillRect((i * 137 + y * 3) % w, y + 10 + ((i * 23) % 48), 190, 3); } }
    words(g, 'Like the game +', w / 2, 80, 78, '#ffffff'); words(g, 'Join group for', w / 2, 178, 78, '#ffffff');
    words(g, `+${COMMUNITY_GIFT_SPEED.toLocaleString('en-US')} Speed`, w * 0.27, 282, 50, '#ff5af0');
    words(g, `+${COMMUNITY_GIFT_CASH.toLocaleString('en-US')} Cash`, w * 0.74, 282, 50, '#4dff3a');
    g.beginPath(); g.roundRect(w / 2 - 150, 360, 300, 112, 14); g.fillStyle = '#3ddc2a'; g.fill(); g.strokeStyle = INK; g.lineWidth = 10; g.stroke();
    words(g, 'Claim', w / 2, 416, 66, '#ffffff');
  }));
  sheet(p, W, H, tex, 0, 3.4 + H / 2, 0.66);
  p.solid(-W / 2 - 3.2, W / 2 + 3.2, -2.4, 1.6);
}

// ---------------------------------------------------------------- the track's mouth
// the quest board: grey, on three legs; how long the day's quests still run
function questBoard(p) {
  const W = 19, H = 9.4;
  solid(p, (s) => {
    for (const x of [-7.6, 7.6]) s.box(x, 0, -0.2, 2.6, 0.8, 4, '#8d8f9c', { f: 'stone' }).rod([x, 0.6, -0.2], [x, 5, -0.2], 0.75, DARK, { f: 'metal' }).rod([x, 1, -1.9], [x, 7, -0.6], 0.35, DARK, { f: 'metal' });
    s.box(0, 3.2, -0.3, W + 2.4, H + 2.2, 1.5, '#8a8e9e', { f: 'metal', r: 0.5 }).bolts(0, 4.2 + H / 2, 0.5, W + 1.2, H + 1, GOLD, 0.34);
    for (const y of [3.75, 4.2 + H]) s.rod([-W / 2, y + 0.1, 0.5], [W / 2, y + 0.1, 0.5], 0.3, STEEL, { f: 'metal' });
    // a little tiled roof over it, two spotlights under the eaves
    for (const x of [-5.5, 5.5]) s.rod([x, H + 6.2, 0.6], [x, H + 5.6, 2.4], 0.16, DARK, { f: 'metal', seg: 6 }).cyl(x, H + 5, 2.4, 0.7, 0.9, DARK, { f: 'metal', r2: 0.35, seg: 12 }).disc(x, H + 5, 2.4, 0.5, 0.2, '#fff2b0', { f: 'glow', rx: 0, seg: 12 });
    s.roof(H + 6.1, W + 6, 7, W - 2, 0.7, 2.8, ['#d8302a', '#f05a3a']);
  });
  const c = canvas(912, 452), tex = canvasTexture(c), g = c.getContext('2d');
  sheet(p, W, H, tex, 0, 4.2 + H / 2, 0.8);
  let shown = '';
  const draw = () => {
    const left = (questPeriod('daily').end - Date.now()) / 1000, t = clockText(left);
    if (t === shown) return;
    shown = t;
    g.fillStyle = '#a9a9b8'; g.fillRect(0, 0, 912, 452);
    words(g, 'Daily Quests', 220, 62, 58, '#ffffff'); words(g, `Ends in: ${t}`, 660, 62, 50, '#ff3a3a');
    [['💵', '#2fae3e'], ['⚡', '#2f8aff'], ['🎁', '#d8302a']].forEach(([icon, col], i) => {
      const x = 180 + i * 276; g.beginPath(); g.roundRect(x - 76, 116, 152, 152, 18); g.fillStyle = col; g.fill(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke();
      g.font = '96px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText(icon, x, 198);
    });
    words(g, 'Do quests, win prizes!', 456, 314, 42, '#5ff0ff');
    g.fillStyle = '#23232e'; g.fillRect(20, 356, 872, 76); g.fillStyle = '#4ad82a'; g.fillRect(28, 364, 856 * Math.min(1, Math.max(0.02, 1 - left / 86400)), 60);
    words(g, 'View Quests', 456, 394, 48, '#ffffff');
    tex.needsUpdate = true;
  };
  draw();
  fx(p.place, draw);
  p.solid(-W / 2 - 1, W / 2 + 1, -1, 1);
}

// the winged black and ice blue lucky block (the Winter Lucky Block), on a plinth of ice crystals
function winterBlock(p) {
  const K = '#141a30', C = '#22b4ff', L = '#8af0ff';
  solid(p, (s) => {
    s.cyl(0, 0, 0, 5.6, 1.1, '#a8d8f4', { f: 'ice', r2: 5, seg: 8 }).cyl(0, 1, 0, 4.2, 0.7, C, { f: 'ice', r2: 3.8, seg: 8 });
    for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + 0.2, h = 1.8 + ((i * 7) % 5) * 0.55; s.cyl(Math.cos(a) * 4.9, 0.5, Math.sin(a) * 4.9, 0.6, h, i % 2 ? '#5cc8f4' : '#b8e4f8', { f: 'ice', r2: 0.02, seg: 5, rx: Math.sin(a) * 0.35, rz: -Math.cos(a) * 0.35 }); }
  });
  const body = solid(p, (s) => {
    s.box(0, 0, 0, 8.4, 8.4, 8.4, K, { r: 0.9 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { s.rod([a * 3.9, 0.5, b * 3.9], [a * 3.9, 7.9, b * 3.9], 0.55, C, { f: 'metal' }); for (const y of [0.4, 8]) s.rod([-3.9, y, b * 3.9], [3.9, y, b * 3.9], 0.5, C, { f: 'metal' }).rod([a * 3.9, y, -3.9], [a * 3.9, y, 3.9], 0.5, C, { f: 'metal' }).ball(a * 3.9, y, b * 3.9, 0.85, L, { f: 'ice', seg: 12 }); }
    // a great raised question mark on every side
    const mark = (ry) => { const c = Math.cos(ry), n = Math.sin(ry), q = (x, y, z) => [x * c + z * n, y, z * c - x * n]; s.pipe([[-1.6, 5.2], [-1.4, 6.5], [0, 7.1], [1.5, 6.4], [1.4, 5], [0.3, 4.2], [0, 3]].map(([x, y]) => q(x, y, 4.3)), 0.6, '#ffffff', { f: 'ice', seg: 10, steps: 26 }); for (const e of [q(-1.6, 5.2, 4.3), q(0, 3, 4.3)]) s.ball(...e, 0.6, '#ffffff', { f: 'ice', seg: 10 }); s.ball(...q(0, 1.55, 4.3), 0.75, '#ffffff', { f: 'ice', seg: 12 }); };
    for (let i = 0; i < 4; i++) mark((i * Math.PI) / 2);
    for (let i = 0; i < 5; i++) s.cyl(Math.cos(i * 1.26) * 1.6, 8.2, Math.sin(i * 1.26) * 1.6, 0.75, 2 + (i % 3) * 0.8, i % 2 ? L : '#e8fbff', { f: 'ice', r2: 0.02, seg: 5, rx: Math.sin(i * 1.26) * 0.3, rz: -Math.cos(i * 1.26) * 0.3 });
  }, 0, 4, 0);
  // the wings, of blocks (drawn as the right one, spreading outwards)
  const wing = ['kk........', 'kckkk.....', 'kclcckkk..', 'kclwlcclkk', 'kclwlclwck', '.kclkclwlk', '.kck.kclck', '..k..kck.k', '......k...'];
  const wings = [-1, 1].map((d) => solid(p, (s) => pixels(s, d > 0 ? wing : wing.map((r) => [...r].reverse().join('')), 1, d * 5.4, -4, 0, 1.3, { k: K, c: C, l: L, w: '#ffffff' }), d * 4, 8.4, -0.8));
  const y0 = body.position.y, w0 = wings[0].position.y;
  fx(p.place, (dt, t) => { const up = Math.sin(t * 2) * 0.7 * p.k; body.position.y = y0 + up; wings.forEach((w, i) => { w.position.y = w0 + up; w.rotation.z = (i ? 1 : -1) * Math.sin(t * 2.4) * 0.2; }); body.rotation.y = p.ry + Math.sin(t * 0.9) * 0.14; });
  lightning(p, '#2ad4ff', 24, 11, 9, 8.5, 9);
  p.round(5.4);
  p.label([line('Winter Lucky Block', 74, '#5fe4ff'), line('Visit the Winter Shop!', 44, '#ffffff')], 5, 22);
}

// a little two-floor base turning over a pink ring, in one skin after another
const SKINS = [['#8a3aff', '#c89aff', '#ff7af6'], ['#ff8a1c', '#ffd08a', '#fff0b0'], ['#d8182a', '#ff8a8a', '#ffd0d0'], ['#22b4ff', '#b0ecff', '#e8fcff'], ['#22d83a', '#1c1c24', '#ff4af0']];
function baseSkins(p) {
  p.ring(7, '#ff3cf0');
  solid(p, (s) => { s.cyl(0, 0, 0, 5.8, 0.9, DARK, { f: 'metal', r2: 5.4, seg: 36 }).ring(0, 0.9, 0, 5.3, 0.22, '#ff5cf4', { f: 'glow', rx: Math.PI / 2, seg: 40 }); });
  // (each skin is a house of its own: one shows at a time, its children only, see StartingPlace.cull)
  const houses = SKINS.map(([frame, trim, light]) => {
    const g = new THREE.Group();
    g.add(solid({ add: (m) => m }, (s) => {
      for (const y of [0, 4.2, 8.4]) s.box(0, y, 0, 9.6, 0.7, 7.6, frame, { r: 0.25 }).box(0, y + 0.2, 3.75, 8.8, 0.3, 0.25, light, { f: 'glow' });
      for (const x of [-4.2, 4.2]) for (const z of [-3.2, 3.2]) s.lathe(x, 0.6, z, [[0.7, 0], [0.5, 0.5], [0.42, 4], [0.42, 7.2], [0.7, 7.9]], trim, { f: 'metal', seg: 12 });
      for (const y of [0.7, 4.9]) {
        s.box(0, y, -3.2, 8, 3.5, 0.4, frame).box(0, y + 0.7, -2.95, 6.6, 2.2, 0.2, light, { f: 'glow' });
        for (const x of [-2.6, 0, 2.6]) s.lathe(x, y, 1.4, [[0.9, 0], [0.9, 0.3], [0.6, 0.6], [0.6, 1], [0.8, 1.2]], trim, { f: 'metal', seg: 14 }).ball(x, y + 1.8, 1.4, 0.55, light, { f: 'glow', seg: 12 });
      }
      for (const x of [-1, 1]) s.rod([x * 4.6, 10, 3.6], [x * 4.6, 10, -3.6], 0.16, trim, { f: 'metal', seg: 8 });
      s.rod([-4.6, 10, 3.6], [4.6, 10, 3.6], 0.16, trim, { f: 'metal', seg: 8 }).roof(9.1, 7.4, 5.4, 2.6, 0.6, 2.6, [frame, trim], { trim: light, tile: 1, thick: 0.6 });
    }));
    return p.add(g, 0, 1, 0);
  });
  fx(p.place, (dt, t) => { const on = Math.floor(t / 3) % SKINS.length; houses.forEach((h, i) => { h.rotation.y += dt * 0.6; h.children[0].visible = i === on; }); });
  p.round(5.6);
  p.label([line('Base Skins', 90, '#ff4af4')], 3.4, 17);
}

function safeZone(p) {
  const text = canvasTexture(canvas(1400, 330, (g, w, h) => {
    g.translate(w / 2, h / 2 + 8); g.transform(1, 0, -0.1, 1, 0, 0);
    drawOutlinedText(g, 'Safe Zone', 0, 0, { size: 240, fill: '#ffffff', stroke: '#0c0c10', strokeWidth: 30, glow: false, font: FONT_BOLD, weight: 900, align: 'center' });
  }));
  text.anisotropy = 8;
  decal(p, 136, 32, text, -14, 0.1, 0);
  const shield = canvasTexture(canvas(384, 440, (g) => {
    const path = (k) => { g.beginPath(); g.moveTo(0, -190 * k); g.quadraticCurveTo(80 * k, -140 * k, 160 * k, -140 * k); g.quadraticCurveTo(172 * k, 70 * k, 0, 196 * k); g.quadraticCurveTo(-172 * k, 70 * k, -160 * k, -140 * k); g.quadraticCurveTo(-80 * k, -140 * k, 0, -190 * k); g.closePath(); };
    g.translate(192, 218); g.lineJoin = 'round';
    path(1); g.fillStyle = '#ffd21c'; g.fill(); g.strokeStyle = '#0c0c10'; g.lineWidth = 34; g.stroke();
    path(0.66); g.fillStyle = '#ffb414'; g.fill(); g.strokeStyle = '#f09a08'; g.lineWidth = 10; g.stroke();
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-96, -104); g.lineTo(-62, -100); g.lineTo(-76, -46); g.lineTo(-54, -44); g.lineTo(-98, 34); g.lineTo(-92, -22); g.lineTo(-112, -24); g.closePath(); g.fill();
  }));
  shield.anisotropy = 8;
  decal(p, 30, 34, shield, 78, 0.1, 0);
}

// ---------------------------------------------------------------- the north wall, left of the track
// the way to World 2: an arch of carved pink and white stones round a turning swirl, crystals at its feet
function worldsPortal(p) {
  const PINK = ['#e6dfe8', '#f29ede', '#e4c4ea', '#ee78d0'], R = 7.4, Y = 11, N = 18;
  solid(p, (s) => {
    [[11, 0, PINK[1]], [9.4, 0.8, PINK[0]], [7.8, 1.6, PINK[3]]].forEach(([r, y, c]) => s.at(new THREE.CylinderGeometry(r - 0.2, r, 0.85, 48), 0, y + 0.42, 0.4, c, { f: 'stone', sz: 0.5 }));
    for (let i = 0; i < N; i++) {   // the stones, each a wedge of the ring, every third standing out
      const a = (i / N) * TAU, w = TAU / N - 0.03, out = R + (i % 3 ? 3 : 3.7), pts = [];
      for (let k = 0; k <= 3; k++) pts.push([Math.cos(-w / 2 + (w * k) / 3) * out, Math.sin(-w / 2 + (w * k) / 3) * out]);
      for (let k = 3; k >= 0; k--) pts.push([Math.cos(-w / 2 + (w * k) / 3) * R, Math.sin(-w / 2 + (w * k) / 3) * R]);
      const t = i % 3 ? 3 : 3.8;
      s.plate(pts, t, 0, Y, -t / 2, PINK[i % 4], { f: 'stone', bevel: 0.22, rz: a });
      if (i % 3 === 0) s.ball(Math.cos(a) * (R + 1.8), Y + Math.sin(a) * (R + 1.8), 1.9, 0.8, '#ff4ad0', { f: 'ice', seg: 8, sz: 0.6 });
    }
    for (const z of [-1.3, 1.3]) s.ring(0, Y, z, R + 0.1, 0.36, '#ffe07a', { f: 'gold', seg: 56 });
    for (const x of [-1, 1]) [[9.6, 5.4, 0.2, 1.2], [11, 3.4, 0.45, 0.9], [8.4, 3, -0.1, 0.8]].forEach(([d, h, lean, r], i) => s.cyl(x * d, 0.3, 2 - i * 0.7, r, h, i % 2 ? '#ffc8f6' : '#ff7ae0', { f: 'ice', r2: r * 0.75, seg: 6, rz: -x * lean }).cyl(x * (d + Math.sin(lean) * h), 0.3 + h * 0.97, 2 - i * 0.7, r * 0.75, r * 1.6, '#fff0ff', { f: 'ice', r2: 0.02, seg: 6, rz: -x * lean }));
  });
  const tex = swirlTexture(['#ff9ae6', '#ffc4f4', '#e86ad0', '#ffffff']);
  tex.center.set(0.5, 0.5);
  sheet(p, 1, 1, tex, 0, Y, 0.2, { side: THREE.DoubleSide }).geometry = new THREE.CircleGeometry(R, 40);
  fx(p.place, (dt) => { tex.rotation -= dt * 0.9; });
  for (let x = -8; x <= 8; x += 2) p.round(1.5, x, -0.6);
  p.label([line('Worlds', 110, '#ffe63a')], 5, 25.6);
  (p.place.portals ??= []).push({ id: 'world2', x: p.wx(0, 3), z: p.wz(0, 3), r: 4.6 * p.k });   // (see Game.updatePortals)
}

// the exclusive pets: one after another on a stand
// (built of blocks, like every character)
function strawberryElephant(s) {
  const R = '#e8142a', D = '#c80e22', B = (...a) => block(s, ...a);
  B(0, 4, -1.5, 8, 7, 10, R); B(0, 5.4, 5, 6.4, 6.4, 4, R); B(0, 5, 7.6, 2, 3, 1.8, R); B(0, 1.8, 8, 1.8, 3.6, 1.8, D); B(0, 0.9, 9, 1.7, 1.4, 2.8, R);
  for (const x of [-1, 1]) {
    for (const z of [-5, 2]) { B(x * 2.8, 0.8, z, 2.6, 3.4, 2.6, D); B(x * 2.8, 0, z + 0.2, 2.8, 0.9, 2.9, WHITE); }
    B(x * 4.4, 6.4, 4.4, 1.2, 5, 4, '#ff4a5a'); B(x * 4.4, 7, 6.35, 1, 3.6, 0.3, '#ffb0b8'); B(x * 1.8, 4.6, 8, 0.8, 0.8, 3, WHITE); eye(s, x * 1.8, 8.4, 7.05, 1.6);
    [[6, 1.4], [9, -2], [5, -4.4], [7.4, -5.4], [9.4, 1]].forEach(([y, z]) => B(x * 4.05, y, z, 0.25, 0.8, 0.55, '#ffe07a'));
  }
  [[-2.4, 0], [2.4, 1.4], [0, -4.6], [2.6, -4], [-2.6, -3.4]].forEach(([x, z]) => B(x, 10.95, z, 0.55, 0.25, 0.8, '#ffe07a'));
  B(0, 11, -1, 6.6, 0.7, 2, '#3ac82a'); B(0, 11, -1, 2, 0.7, 6.6, '#3ac82a'); B(0, 11.5, -1, 3.8, 0.6, 3.8, '#2ea822'); B(0, 12, -1, 1.2, 2, 1.2, '#2a9a1c');
}
function boneRex(s) {
  const C = '#f2ead2', W = '#8a5a2a', B = (...a) => block(s, ...a);
  for (const x of [-1, 1]) {
    B(x * 2, 0, 0.8, 2.6, 1.2, 4.2, x < 0 ? '#2f8aff' : W); B(x * 2, 1.2, 0, 1.3, 3.2, 1.3, C); B(x * 2, 4, 0, 1.8, 1.2, 1.8, C);
    for (const e of [-0.8, 0, 0.8]) B(x * 2 + e, 0, 3, 0.5, 0.6, 0.5, WHITE);
    B(x * 3.6, 8.2, 1.4, 1.6, 0.9, 0.9, C); B(x * 4.2, 6.6, 1.8, 0.9, 1.8, 0.9, C); B(x * 4.2, 6.2, 2.6, 1.1, 0.8, 1.8, C);
    for (const y of [6, 7.6, 9.2]) B(x * 2.6, y, 0, 0.6, 0.7, 3.6, C);
    B(x * 1.7, 13.7, 4.45, 1.7, 1.6, 0.4, INK); B(x * 1.7, 14, 4.6, 0.7, 0.7, 0.3, '#ff3a2a', { f: 'glow' });
  }
  B(0, 5, -1, 1.6, 6.8, 1.6, C); for (const y of [6, 7.6, 9.2]) { B(0, y, 1.8, 5.6, 0.7, 0.7, C); B(0, y, -1.6, 5.6, 0.7, 0.7, C); } B(0, 4.6, -0.4, 4.6, 1.2, 2.4, W);
  B(0, 11.8, 1, 6, 4.4, 7, C); B(0, 10.2, 2, 5.4, 1, 6.4, C);
  for (const x of [-2.2, -1.1, 0, 1.1, 2.2]) { B(x, 11.1, 4.4, 0.6, 1, 0.5, WHITE); B(x, 11.1, 5, 0.45, 0.6, 0.4, WHITE); } B(0, 12.4, 4.55, 0.9, 0.7, 0.3, INK);
  [[-3, 5, 2], [-4.8, 4.8, 1.5], [-6.4, 5.2, 1.1]].forEach(([z, y, w]) => B(0, y, z, w, w, 1.8, C));
}
function griffin(s) {
  const Y = '#ffb81c', C = '#3adcff', B = (...a) => block(s, ...a);
  B(0, 3.6, -1.4, 5.4, 5.4, 8, Y); B(0, 4.6, 2.6, 5, 5, 2.4, WHITE); B(0, 8.4, 2.6, 5, 4.6, 4.8, WHITE); B(0, 9, 5.8, 2.4, 1.6, 2.4, '#ff9a14'); B(0, 8.2, 6.4, 1.6, 0.9, 1.4, '#e8800c');
  for (const x of [-1, 1]) {
    B(x * 2.2, 0.8, 2, 1.8, 3.4, 1.8, Y); B(x * 2.2, 0, 2.8, 2.6, 1, 3, WHITE); B(x * 2.2, 0.8, -4, 2.2, 3.2, 2.2, Y); B(x * 2.2, 0, -3.6, 2.5, 1, 3, WHITE);
    eye(s, x * 1.5, 10.5, 5.05, 1.2); B(x * 1.7, 12.8, 2, 1, 2, 1, Y);
    for (let i = 0; i < 6; i++) { const wx = x * (3.6 + i * 1.7), up = i * 0.75; B(wx, 8.6 + up, -1, 1.7, 1.5, 1.5, Y); B(wx, 5.6 + up, -1.1, 1.6, 3.1, 0.9, WHITE); B(wx, 4 + up + (i % 2) * 0.5, -1.2, 1.5, 1.8, 0.8, C); }
  }
  B(0, 6.4, -6.4, 1, 1, 2.6, Y); B(0, 7, -7.8, 1, 2.2, 1, Y); B(0, 9, -7.8, 1.8, 1.8, 1.8, C);
}
function exclusiveStand(p) {
  solid(p, (s) => {
    s.cyl(0, 0, 0, 7.8, 1, '#4a4590', { f: 'stone', r2: 7.4, seg: 40 }).cyl(0, 1, 0, 7, 1.2, '#6f69c0', { f: 'stone', r2: 6.8, seg: 40 }).cyl(0, 2.1, 0, 6.6, 0.5, '#e8e4ff', { f: 'stone', seg: 40 }).ring(0, 1.1, 0, 7.3, 0.28, '#ff7ad8', { f: 'glow', rx: Math.PI / 2, seg: 48 }).ring(0, 2.6, 0, 6.6, 0.24, GOLD, { f: 'gold', rx: Math.PI / 2, seg: 48 });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4, x = Math.cos(a) * 7.4, z = Math.sin(a) * 7.4; s.cyl(x, 0, z, 0.55, 3.4, GOLD, { f: 'gold', r2: 0.4, seg: 12 }).ball(x, 3.9, z, 0.7, GOLD, { f: 'gold' }); for (let k = 0; k < (i === 0 ? 0 : 1); k++) { const b = a + Math.PI / 2; s.pipe([[x, 3.2, z], [Math.cos(a + Math.PI / 4) * 5.9, 2.9, Math.sin(a + Math.PI / 4) * 5.9 - 0], [Math.cos(b) * 7.4, 3.2, Math.sin(b) * 7.4]], 0.22, '#c8183a', { f: 'matte', seg: 8 }); } }
  });
  const pets = [['Strawberry Elephant', '#ff5a6a', strawberryElephant], ['Bone Rex', '#f0dca0', boneRex], ['Griffin', '#ffc83a', griffin]].map(([name, color, build]) => {
    const body = new THREE.Group();
    body.add(solid({ add: (m) => m }, build));
    p.add(body, 0, 2.7, 0);
    return { body, tag: p.label([line('Exclusive', 66, '#ff2a2a'), line(name, 62, color), line('Coming Soon!', 54, '#8aff2a')], 6.4, 24.6) };
  });
  // (which one shows, its children only: StartingPlace.cull sets the visible of what is in the scene itself)
  const spark = lightningRing(p);
  fx(p.place, (dt, t) => {
    const on = Math.floor(t / 7) % pets.length;
    pets.forEach(({ body, tag }, i) => { body.children[0].visible = i === on; tag.material.opacity = i === on ? 1 : 0; body.rotation.y = p.ry + Math.sin(t * 0.7) * 0.35; });
    spark(t);
  });
  p.solid(-7.6, 7.6, -7.6, 7.6);
}
// golden sparks rising round the stand
function lightningRing(p) {
  const n = 18, pos = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 8, 0), 16);
  p.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffe48a', size: 1.6, transparent: true, opacity: 0.9, depthWrite: false })));
  const move = (t) => {
    for (let i = 0; i < n; i++) { const k = (t * 0.16 + i / n) % 1, a = i * 2.4 + t * 0.3; pos[i * 3] = Math.cos(a) * 8.6; pos[i * 3 + 1] = 1 + k * 15; pos[i * 3 + 2] = Math.sin(a) * 8.6; }
    geo.attributes.position.needsUpdate = true;
  };
  move(0);
  return move;
}

// ---------------------------------------------------------------- where everything stands (x, z in the world)
const INVITE_AT = { x: 82, z: 62 };
const COILS_AT = { x: -104, z: 46 };
export function buildLuckyLobby(place, Prop, trackY) {
  const { halfX, wallZ: N, alleyHalf: A } = WORLD;
  const E = -Math.PI / 2, W = Math.PI / 2;   // (against the east wall facing west; against the west wall facing east)
  const at = (x, z, k = 2, ry = 0) => new Prop(place, x, z, k, ry);

  fx(place, () => solidNight(place.nightMix || 0));

  // the east wall, from the corner
  place.leaderboards = BOARDS.map((spec, i) => new LuckyBoard(at(halfX - 5, N + 28 + i * 46, 1.6, E), spec));

  // the north wall, from the corner to the track
  pinkCreature(at(halfX - 62, N + 20, 2.2));
  const like = at(370, N + 8, 2.4); likeBoard(like); like.spot('free', 'Claim', 'Like + Join Reward', 6, 0, 8);
  const sun = at(286, N + 15, 2.3); sunWheel(sun); sun.spot('daily', 'Open', 'Sun Spinner', 6, 0, 11);
  const admin = at(211, N + 16, 2.4); adminMachine(admin); admin.spot('admin', 'Open', 'Admin Machine', 5.5, 0, 8);

  // across the track's mouth (well apart: everyone runs through between them)
  const M = N + 28;
  const carry = at(136, M, 2.5); stall(carry, { stripe: '#ffb81c', sign: 'CARRY', title: [line('Upgrade Carry', 90, '#ffd23a')] }, KEEPERS.coat, WARES.carry); carry.spot('carry', 'Open', 'Upgrade Carry', 5.5, 0, 11);
  const quests = at(63, M, 2.5); questBoard(quests); quests.spot('quests', 'View', 'Quests', 5.5, 0, 7);
  const winter = at(-50, M, 2.2); winterBlock(winter); winter.spot('winter', 'Open', 'Winter Shop', 5.5, 0, 10);
  const jump = at(-116, M, 2.5); stall(jump, { stripe: '#2f9aff', sign: 'JUMP', title: [line('Upgrade Jump', 90, '#3ac0ff')] }, KEEPERS.log, WARES.jump); jump.spot('gemshop', 'Open', 'Upgrade Jump', 5.5, 0, 11);
  const skins = at(-166, M + 6, 2.3); baseSkins(skins); skins.spot('skins', 'Open', 'Base Skins', 5.5, 0, 8);
  safeZone(at(0, N + 82, 1));
  // V.I.P on the track's right wall (again on later stages, each on its own floor)
  for (const z of [N - 60, N - 420, N - 800, N - 1250]) { const v = at(A - 0.6, z, 2.2, E); place.liftProps(trackY(z), () => vipPanel(v)); }

  // the north wall, from the track to the west corner
  worldsPortal(at(PORTAL_POINT.x - 10, PORTAL_POINT.z, 2.4, PORTAL_POINT.ry));
  const pad = at(-268, N + 34, 2.2); craftPad(pad); pad.spot('craft', 'Open', 'Craft Machine', 5.5);
  craftMachine(at(-326, N + 18, 2.5));
  exclusiveStand(at(-halfX + 98, N + 24, 2.3));

  // the west wall
  const market = at(-halfX + 17, N + 44, 2.5, W);
  stall(market, { stripe: '#2fa84a', sign: 'SELL', title: [line('Character Market', 90, '#3ae84a'), line('Sell Characters', 90, '#3ae84a')] }, KEEPERS.elder, WARES.sell);
  market.spot('sell', 'Open', 'Character Market', 5.5, 0, 11);
  const fuse = at(-halfX + 17, N + 108, 2.2, W); fuseMachine(fuse); fuse.spot('fuse', 'Open', 'Fuse Machine', 5.5, 0, 11);

  // near the starting point, facing it: the coils
  const coils = at(COILS_AT.x, COILS_AT.z, 2.2, W);
  stall(coils, { stripe: '#e8402a', sign: 'COILS', title: [line('Coil Shop', 90, '#ff7a3a'), line('Run Faster!', 90, '#ffe14a')] }, KEEPERS.coat, WARES.coils);
  coils.spot('gears', 'Open', 'Coil Shop', 5.5, 0, 11);

  // out on the grass right of the starting point: the characters dancing on the Invite Friends stage
  const party = at(INVITE_AT.x, INVITE_AT.z, 1), dance = new InviteSpot(place.scene, place.physics, INVITE_AT.x, INVITE_AT.z);
  party.spot('invite', 'Open', 'Invite Friends', INVITE_RADIUS + 5);
  fx(place, (dt, t) => dance.update(dt, t));
}
