// Fits the whole game screen to whatever screen it is on: a phone held either way, a tablet, a
// laptop or a big monitor. It measures the screen (also when it turns round or the browser bars
// come and go) and gives the page's CSS the numbers to size and place everything with (responsive.css):
//
//   --ui    the HUD's size: 1 on a 1280 x 720 screen, smaller on phones, bigger on big monitors
//   --pop   the popups' size, so a popup always fits on the screen
//   --tab   the games tablet's size
//   --touch the touch controls' size (joystick, Jump, Action)
//   --vw / --vh  1% of the screen's width / height in px (the real visible screen, unlike vw / vh
//           on phones, where those count the space under the browser's bars too)
//
// and marks the page 'portrait' / 'landscape', 'touch' (phones and tablets), 'short' (a phone held
// sideways) and 'dock' (the square buttons stand in one row along the bottom).
//
// Boxity draws its own menu bar in the top left corner and its chat under it: nothing of the game's
// may be under those. The SDK says where they are (watchAreas), and the places of the HUD's pieces
// are worked out round them here (place), so they never lie on Boxity's or on each other.

import { isTouchDevice, onFirstTouch } from './MobileControls.jsx';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const TABLET_W = 860, TABLET_H = 570;   // the games tablet's own size (tablet.css)
const DOCK_N = 5;                        // the buttons in the bottom row (Shop, Rebirth, Index, the bat and the coil)

let areas = [];

let safe = null;
export function safeArea() {
  if (!safe) {
    safe = document.createElement('div');
    safe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;inset:0;'
      + 'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    document.body.appendChild(safe);
  }
  const s = getComputedStyle(safe);
  return { t: parseFloat(s.paddingTop) || 0, r: parseFloat(s.paddingRight) || 0, b: parseFloat(s.paddingBottom) || 0, l: parseFloat(s.paddingLeft) || 0 };
}

export const screenSize = () => {
  const vv = window.visualViewport;
  return { w: Math.round(vv?.width || window.innerWidth), h: Math.round(vv?.height || window.innerHeight) };
};

// Boxity's menu bar and chat: how far each reaches to the right and down (0 = not there)
function reach(id) {
  const a = areas.find((x) => x.id === id);
  return a && a.width > 0 && a.height > 0 ? { r: a.left + a.width, b: a.top + a.height, t: a.top } : { r: 0, b: 0, t: 0 };
}
export const toolbarBottom = () => reach('toolbar').b;
export const toolbarRight = () => reach('toolbar').r;

// where each piece of the HUD goes (all in px on the screen)
function place(w, h, ui, tc, touch) {
  const sa = safeArea(), bar = reach('toolbar'), chat = reach('chat');
  const upright = h > w, small = Math.min(w, h) < 600;
  const v = {};

  // ---- the left buttons: one under another with the Jump switch under them, or (touch, or no room
  //      beside the chat) one row at the bottom
  const leftTop = Math.max(h * 0.2, chat.b + 12 * ui, bar.b + 16 * ui);
  const ls = Math.min(ui * 0.9, (h - leftTop - 244 * ui) / 338);
  const dock = touch || ls < Math.max(0.36, ui * 0.55);
  v.ly = leftTop; v.ls = Math.max(ls, 0.3);

  // ---- the bottom: joystick | the row | Jump and Action
  const joy = 150 * tc, jump = 96 * tc, act = 80 * tc;
  let L = sa.l + 8, R = sa.r + 8;                       // the row's room, from each side
  let cap = 72;
  if (touch && !upright) { L = sa.l + 18 + joy + 10; R = sa.r + 18 + jump + 10; cap = small ? 56 : 72; }
  else if (!touch) { L = sa.l + 250 * ui; R = sa.r + 250 * ui; }
  const d = clamp((w - L - R - (DOCK_N - 1) * 5) / DOCK_N, 30, cap);
  v.d = d; v.dx = (L + w - R) / 2;
  const dockTop = sa.b + 8 + d;                         // (from the bottom edge)
  // the goal (its band and up to two lines under it): right over the row, or over the bat; what stood
  // over the row stands over the goal now
  const gk = touch ? Math.max(ui, 0.58) : ui, goalH = 116 * gk;
  const over = dock ? dockTop + 14 : sa.b + 69 * ui;
  // (a narrow window on a computer: over the Jump switch and your numbers, not between them)
  v.gk = gk; v.gb = over;
  const gr = touch && !upright ? sa.r + 18 + 170 * tc + 8 : R;   // (held sideways: clear of Action too)
  v.gx = upright || !touch ? w / 2 : (L + w - gr) / 2;
  v.gw = upright ? w - 12 : touch ? Math.min(w - L - gr, 960 * ui) : Math.min(w - 12, 860 * ui);
  const ctl = upright ? over + goalH + 6 : sa.b + 16;       // the controls' lower edge
  v.ctl = ctl;
  const actRight = sa.r + 18 + (upright ? 8 * tc : 90 * tc), actBottom = ctl + (upright ? jump + 10 : 78 * tc);
  v.ar = actRight; v.ab = actBottom;
  // your Cash, Speed and Jump: without touch in the top middle, over the goal. On a phone they stand in the
  // top left corner, under Boxity's bar and chat (beside the chat, if it is tall): the middle of the screen
  // stays free to see the game
  const stK = touch ? clamp(ui, 0.62, 1) : ui, stH = 130 * stK, stW = 200 * stK;
  const lowK = Math.max(ui, 0.6), lowH = (upright ? 118 : 66) * lowK;
  let stL = sa.l + 10, stT = Math.max(sa.t + 6, bar.b + 4);
  if (chat.b > stT) { if (chat.b + 4 + stH < h * 0.45) stT = chat.b + 4; else stL = chat.r + 8; }
  v.stl = stL; v.stt = stT;
  const stBottom = stT + stH;
  // the Jump switch and Friends Boost: over the joystick (upright), or under the numbers in the corner
  // (no room there: over the row)
  const joyTop = h - ctl - joy, corner = !upright && stBottom + 8 + lowH < joyTop;
  v.sy = upright ? ctl + joy + 10 : corner ? h - stBottom - 8 - lowH : over + goalH + 4;
  v.sx = upright ? sa.l + 12 : corner ? stL : L;
  // over the controls (upright) or over the goal: a notice, what you carry, the x2 passes
  v.ny = upright ? v.sy + lowH + 6 : over + goalH + (corner ? 4 : lowH + 8);
  v.nx = upright ? sa.l + 12 : L;
  const actTop = h - actBottom - act;                   // (from the top edge)
  const jumpTop = h - ctl - jump;
  // notices go over all that
  v['hotbar-b'] = touch ? v.ny - 20 * ui : over + (w < 760 ? 170 : -60) * ui;   // (a narrow window on a computer: over your numbers)

  // ---- the top right: the profile card (under Boxity's bar where that reaches so far)
  const ps = touch ? Math.max(ui, 0.8) : ui, pfW = (touch && small ? 216 : 320) * ps + 8 + sa.r, pfH = 46 * ps;
  const pfY = bar.r > w - pfW ? bar.b + 4 : sa.t + 6;
  v.pfy = pfY; v.ps = ps;

  // ---- the top middle: the running boosts and the feed, round Boxity's bar and chat
  const colW = touch && !upright ? 392 : 200;           // the offers' column (its own size; a phone held sideways: the coil's switch beside it)
  let ty = sa.t + 6 * ui;
  if (bar.b > ty && w / 2 - bar.r < 150 * ui) ty = bar.b + 4;
  if (w / 2 + 130 * ui > w - pfW) ty = Math.max(ty, pfY + pfH + 4);   // (a narrow screen: under the card)
  if (touch && (upright || w - pfW - stL - stW < 170)) ty = Math.max(ty, upright ? stBottom + 6 : pfY + pfH + 4);   // (under your numbers; a small phone held sideways: under the card)
  const tl = Math.max(sa.l + 6 + Math.max(chat.b > ty ? chat.r : 0, bar.b > ty ? bar.r : 0), touch && !upright ? stL + stW + 8 : 0);

  // (without touch: the goal, and the feed under it)
  if (!touch) { v.gt = ty + 2 * ui; ty += 122 * ui; }

  // ---- the right: a fifth of the way down (upright), or as high as in the video, down to the controls
  const low = touch ? Math.min(jumpTop, actTop) : h - 104 * ui;
  let top = upright && touch ? Math.max(h * 0.18, stBottom + 30)
    : upright ? Math.max(h * 0.2, ty + 60 * ui) : touch ? pfY + pfH + 6 : Math.max(h * 0.12, pfY + pfH + 10, bar.r > w - colW * ui ? bar.b + 10 : 0);
  // (a small phone held upright with Boxity's chat open: no room under your numbers, so beside them)
  const tight = upright && touch && (low - top - 7) / 332 < 0.55;
  if (tight) top = pfY + pfH + 10;
  const room = low - top - 14 * (touch ? 0.5 : ui);
  let one = false, rs = Math.min(touch ? Math.max(ui, 0.7) : ui, room / (touch && !upright ? 490 : 604));
  if (rs < (touch ? 0.6 : Math.min(0.5, ui * 0.75))) { one = true; rs = clamp(room / (touch && !upright ? 218 : 332), 0.3, touch ? Math.max(ui, 0.7) : ui); }   // (no height for the offer too)
  v.ry = top; v.rs = rs;

  const tr = Math.min(w - sa.r - (upright && !tight ? 6 : colW * rs + 6), touch && !upright && ty < pfY + pfH ? w - pfW + 14 : w);
  const mid = clamp(w / 2, tl, tr), hw = Math.max(Math.min(mid - tl, tr - mid), (tr - tl) * 0.36);
  const tx = clamp(mid, tl + hw, Math.max(tl + hw, tr - hw));
  v.ty = ty; v.tx = tx; v.tw = Math.max(120, hw * 2);
  // (while you carry a block the offers are hidden: the guardian's warning may use their place)
  const cl = stL + stW + 8, cr = w - sa.r - (upright ? 6 : 190 * rs);
  v.txc = (cl + cr) / 2; v.twc = Math.max(120, cr - cl); v.tyc = upright ? pfY + pfH + 8 : cr > w - pfW ? Math.max(ty, pfY + pfH + 4) : ty;
  v.nc = over + goalH + 4;                                    // (right over the goal)
  // the calendar: under your numbers, or beside them when the Jump switch is right there
  const beside = upright && touch && stT + 140 * stK + 62 * Math.max(ui, 0.68) > h - v.sy - lowH;
  return { v, dock, one, tight, beside, compact: touch && small };
}

function fit() {
  const root = document.documentElement;
  const { w, h } = screenSize();
  if (!w || !h) return;
  const long = Math.max(w, h), short = Math.min(w, h);
  const touch = isTouchDevice();
  // (a 2K or 4K monitor: everything grows with it)
  const big = Math.max(1, Math.min(long / 1920, short / 1080));
  const ui = clamp(Math.min(long / 1280, short / 720), touch ? 0.5 : 0.62, 1.4 * big);
  const under = h - toolbarBottom();                    // (the popups open under Boxity's menu bar)
  const pop = clamp(Math.min(w / 1050, under / 680), h > w ? 0.7 : 0.5, 1.25 * big);
  const tab = clamp(Math.min((w * 0.94) / TABLET_W, (h * 0.86) / TABLET_H), 0.3, 1.3 * big);
  const tc = clamp(short / 430, 0.7, 1.1);
  const s = root.style;
  s.setProperty('--ui', ui.toFixed(3));
  s.setProperty('--pop', pop.toFixed(3));
  s.setProperty('--tab', tab.toFixed(3));
  s.setProperty('--touch', tc.toFixed(3));
  s.setProperty('--vw', `${w / 100}px`);
  s.setProperty('--vh', `${h / 100}px`);
  s.setProperty('--bar', `${toolbarBottom()}px`);
  s.setProperty('--uh', `${under / 100}px`);

  const { v, dock, one, tight, beside, compact } = place(w, h, ui, tc, touch);
  s.removeProperty('--hotbar-b');
  for (const [k, n] of Object.entries(v)) s.setProperty(`--${k}`, /^(ls|rs|ps|gk)$/.test(k) ? n.toFixed(3) : `${n.toFixed(1)}px`);
  s.setProperty('--dz', (v.d / 96).toFixed(4));

  const c = root.classList;
  c.toggle('portrait', h > w);
  c.toggle('landscape', h <= w);
  c.toggle('touch', touch);
  c.toggle('short', h <= w && h < 560);
  c.toggle('dock', dock);
  c.toggle('one-offer', one);
  c.toggle('compact', compact);
  c.toggle('tight', tight);
  c.toggle('day-beside', beside);
}

let queued = 0;
const soon = () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(fit); };

// where Boxity's own menu bar and chat are: [{ id: 'toolbar' | 'chat', left, top, width, height }]
export function setAreas(list) {
  areas = Array.isArray(list) ? list : [];
  fit();
  window.dispatchEvent(new Event('hud-areas'));   // (the popups fit themselves again too)
}
function watchAreas() {
  if (window.self === window.top) return;   // (opened on its own, not inside Boxity: nothing is drawn over it)
  try { window.Legion?.SDK?.ui?.onReservedAreasChange?.(setAreas); } catch { /* the SDK is not there: the screen is all ours */ }
}

export function startFit() {
  fit();
  watchAreas();
  onFirstTouch(fit);
  window.addEventListener('resize', soon);
  window.addEventListener('orientationchange', () => { soon(); setTimeout(fit, 300); });
  window.visualViewport?.addEventListener('resize', soon);
}
