// Keeps the game smooth on every device and connection.
//
// It looks at the device (graphics chip, processor, memory, phone or computer), measures the frame
// times and the signal (the ping to the server) all the time, and picks one of six graphics levels. A
// drop happens fast (at once by two levels when the game is really slow), a rise only after a long
// smooth stretch, and a level that was too heavy is not tried again for a while (longer each time), so
// the graphics never flip-flop. The level a device ends up on is remembered, so the next time it starts
// there. The player's Bloxity "graphics_quality" setting is the most it may use.

import { sideBusy } from '../util/sideWork.js';

export const LEVELS = ['rescue', 'lite', 'low', 'medium', 'high', 'ultra'];

// What each level turns on. Game, Effects and the world read these.
// The game is always sharp: pixelRatio never goes below 1 (the screen's own sharpness on a normal screen),
// and sharp (high-DPI) screens, like phones, get more than that on every level, so the player is never
// blurry. A weak signal never changes the sharpness at all (see sharpness()). Weaker devices, and weak
// signals, save their time on the expensive extras instead: shadows (the world drawn a second time), how far you see, the sky
// decorations, sparkles, particles and how often far characters move (see animLod.js).
//   fx:          the effects' own step ('low' | 'medium' | 'high' | 'ultra')
//   view:        how far you see, at best; minView: and at least, however slow it gets
//   shadowEvery: redraw the shadows every N frames (2 = half the shadow cost; they are on the ground,
//                so the difference is hard to see)
//   props:       how far off the hub's small extras (magic dust, medallions, fighters) are drawn
//   uiEvery:     ms between frames of the turning 3D blocks in the menus
//   maxPixels:   the most pixels drawn per frame from the extra sharpness of sharp screens (the game
//                never draws FEWER than the screen's own pixels)
export const QUALITY = {
  rescue: {
    label: 'Lowest', fx: 'low', pixelRatio: 2, maxPixels: 2.0e6, shadows: false, shadowSize: 0, shadowRange: 0, shadowEvery: 1,
    view: 230, minView: 180, props: 100, uiEvery: 150, cameraShake: false,
  },
  lite: {
    label: 'Very Low', fx: 'low', pixelRatio: 2, maxPixels: 2.2e6, shadows: false, shadowSize: 0, shadowRange: 0, shadowEvery: 1,
    view: 290, minView: 210, props: 200, uiEvery: 100, cameraShake: false,
  },
  low: {
    label: 'Low', fx: 'low', pixelRatio: 2, maxPixels: 2.6e6, shadows: false, shadowSize: 0, shadowRange: 0, shadowEvery: 1,
    view: 380, minView: 260, props: 340, uiEvery: 60, cameraShake: false,
  },
  medium: {
    label: 'Medium', fx: 'medium', pixelRatio: 2, maxPixels: 3.2e6, shadows: true, shadowSize: 1024, shadowRange: 100, shadowEvery: 2,
    view: 560, minView: 260, props: 700, uiEvery: 32, cameraShake: false,
  },
  high: {
    label: 'High', fx: 'high', pixelRatio: 2, maxPixels: 4.6e6, shadows: true, shadowSize: 2048, shadowRange: 200, shadowEvery: 1,
    view: 900, minView: 260, props: Infinity, uiEvery: 32, cameraShake: true,
  },
  ultra: {
    label: 'Ultra', fx: 'ultra', pixelRatio: 2, maxPixels: 7.5e6, shadows: true, shadowSize: 4096, shadowRange: 280, shadowEvery: 1,
    view: 1800, minView: 260, props: Infinity, uiEvery: 32, cameraShake: true,
  },
};

// How often positions are sent for each network grade (how the others move follows by itself: see net/Glide.js).
export const NETWORK = {
  good: { label: 'Good', sendInterval: 0.1 },
  fair: { label: 'Fair', sendInterval: 0.13 },
  poor: { label: 'Poor', sendInterval: 0.2 },
  bad: { label: 'Very weak', sendInterval: 0.3 },   // (offline, or as good as)
};
const GRADES = Object.keys(NETWORK);
// the best level a weak signal leaves (the device keeps its time for the network). The device's own level
// is kept beside it: the moment the signal is back, so are the graphics.
const NET_CAP = { good: 'ultra', fair: 'high', poor: 'medium', bad: 'low' };
const NET_AT = [130, 260, 600];   // ms (the answer time and how uneven it is): fair, poor, bad from here on
const BETTER_AFTER = 4;           // seconds a better signal must hold before it counts

// (these are for a screen of 60 frames a second or more; on a device held at 30, a phone saving its
// battery, they are measured against that instead: see `target`)
const WINDOW_MS = 2000;        // frame times looked at for each decision
const SLOW = 0.8;              // under this share of the target (48 of 60) for a while: a level down
const SLOWER = 0.65;           // under this (39 of 60), or long frame spikes: down sooner
const CRAWL = 0.42;            // under this (25 of 60): down at once, two levels
const SMOOTH = 0.93;           // at or above this (56 of 60) for a while: a level up
const SPIKE_MS = 45;           // the slowest 5% of frames must stay under this
const RISE_AFTER = 10;         // seconds of smooth frames before rising
const RISE_EASY = 5;           // ...when the game is hardly busy at all (EASY_MS a frame)
const EASY_MS = 7;
const BLOCK_RISE_SECONDS = 45; // a level that was too heavy is not retried for this long (doubled each time)
const START_SETTLE = 4;        // seconds after the game opens that say nothing (it is still loading things)
const START_EASY = 15;         // and until then only a really slow game counts, one level at a time, and is not held against the device
const PING_EVERY = 2;          // seconds
const SETTING_CAP = { Low: 'low', Medium: 'medium', High: 'ultra' };
const MEMORY_KEY = 'jtssm.graphics';

const SIDE_MOST = 6;           // seconds of frames left out for work beside the game (sideWork.js) before they count after all

const clampLevel = (i) => Math.max(0, Math.min(LEVELS.length - 1, i));

// The graphics chip's name, where the browser tells it ('' where it does not).
let chip = null;
export function graphicsChip() {
  if (chip !== null) return chip;
  chip = '';
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    chip = String(gl?.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {}
  return chip;
}

export const isPhone = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && window.innerWidth < 1100);

// The best level this kind of graphics chip should START on (it may still rise if it runs smoothly).
function chipCap(name) {
  if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return 'rescue';                             // (no graphics chip at all)
  if (/mali-(4\d\d|t\d)|adreno.{0,8}\b[2-4]\d\d\b|powervr (sgx|rogue ge8)|videocore/i.test(name)) return 'lite';  // (old or very cheap phones)
  if (/adreno.{0,8}\b5\d\d\b|mali-g(31|5\d)\b|powervr/i.test(name)) return 'low';
  if (/intel.*\bhd graphics\b|gma/i.test(name)) return 'low';                                              // (old laptops)
  if (/intel/i.test(name) && !/\barc\b/i.test(name)) return 'medium';
  return 'high';
}

// what this device ended up on the last time (forgotten when its graphics chip is another one)
function remembered() {
  try {
    const m = JSON.parse(localStorage.getItem(MEMORY_KEY));
    return m && m.chip === graphicsChip() && LEVELS.includes(m.level) ? m : null;
  } catch { return null; }
}

// A first guess from the hardware, before any frame is measured.
export function guessLevel() {
  if (navigator.connection?.saveData) return 'low';
  const known = remembered();
  if (known) return known.level;
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4;   // (GB; browsers never say more than 8)
  let i;
  if (isPhone()) i = memory <= 2 || cores <= 4 ? 'lite' : memory >= 6 && cores >= 8 ? 'medium' : 'low';
  else i = cores <= 2 || memory <= 2 ? 'low' : cores >= 8 && memory >= 8 ? 'high' : 'medium';
  return LEVELS[Math.min(LEVELS.indexOf(i), LEVELS.indexOf(chipCap(graphicsChip())))];
}
// a device that needs the light pages too (see LoadingScreen)
export const isWeakDevice = () => LEVELS.indexOf(guessLevel()) <= LEVELS.indexOf('low');

export function connectionGrade() {
  const c = navigator.connection;
  if (!c) return null;
  if (c.saveData || c.effectiveType === 'slow-2g' || c.effectiveType === '2g') return 'poor';
  if (c.effectiveType === '3g' || (c.downlink && c.downlink < 1.5)) return 'fair';
  // (the browser's own round-trip estimate, where it gives one)
  if (c.rtt >= 700) return 'poor';
  if (c.rtt >= 350) return 'fair';
  return null; // unknown or fine: let the ping decide
}

export class QualityManager {
  constructor({ onLevel, onNetwork }) {
    this.onLevel = onLevel;
    this.onNetwork = onNetwork;
    this.cap = LEVELS.length - 1;
    this.index = LEVELS.indexOf(guessLevel());
    this.frames = [];          // recent frame times in ms
    this.works = [];           // and how much of each the game itself was busy for
    this.slowFor = 0;
    this.smoothFor = 0;
    this.byProcessor = remembered()?.byProcessor ?? null;   // what makes it slow (null: not known yet)
    this.heavy = remembered()?.heavy ?? null;   // the level that was too much for this device
    this.blocked = this.heavy == null ? {} : { [this.heavy]: { until: 300, wait: BLOCK_RISE_SECONDS } };   // level index -> { until, wait }: not to be tried again before
    this.clock = 0;
    this.fps = 60;
    this.target = 60;          // the frame rate this device can show (30 when it is held at that)
    this.ping = null;          // the usual answer time of the server (ms), and how uneven it is
    this.jitter = 0;
    this.pings = [];           // the last few
    this.network = 'good';
    this.betterSince = null;
    this.pingTimer = 0;
    this.decideTimer = 0;
    this.onConnection = () => this.updateNetwork();
    navigator.connection?.addEventListener?.('change', this.onConnection);
  }

  // index is what the DEVICE can do; the level in use is that, or less on a weak signal
  get netCap() { return LEVELS.indexOf(NET_CAP[this.network]); }
  get used() { return Math.min(this.index, this.netCap); }
  get level() { return LEVELS[this.used]; }
  // how sharp the picture is: by the device alone, the same on every signal. A device that is slow because
  // of its processor (not its graphics chip) gains nothing from fewer pixels: it stays fully sharp
  sharpness() {
    const { pixelRatio, maxPixels } = QUALITY[LEVELS[this.index]];
    return this.byProcessor ? { pixelRatio: Math.max(2, pixelRatio), maxPixels: Math.max(2.2e6, maxPixels) } : { pixelRatio, maxPixels };
  }
  get settings() { return QUALITY[this.level]; }
  // the effects' step ('low' .. 'ultra')
  get tier() { return this.settings.fx; }

  start() {
    this.onLevel(this.level, this.settings);
    this.updateNetwork();
    this.settleUntil = this.clock + START_SETTLE;
  }

  // The Bloxity graphics setting is the most the auto quality may use.
  setCap(setting) {
    this.cap = LEVELS.indexOf(SETTING_CAP[setting] || 'ultra');
    if (this.index > this.cap) this.setLevel(this.cap);
  }

  setLevel(index) {
    index = clampLevel(Math.min(index, this.cap));
    if (index === this.index) return;
    this.index = index;
    this.slowFor = 0;
    this.smoothFor = 0;
    this.frames.length = this.works.length = 0;
    this.onLevel(this.level, this.settings);
  }

  // too slow: down, and the level it was on is left alone for a while (longer each time it fails)
  drop(by) {
    const at = this.used, mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
    if (this.byProcessor !== false) this.byProcessor = mid(this.works) > mid(this.frames) * 0.6 || null;
    // (just started: it may only have been loading, so it may try again soon)
    if (this.clock < START_EASY) { this.setLevel(at - 1); return; }
    const b = this.blocked[at] ||= { until: 0, wait: BLOCK_RISE_SECONDS / 2 };
    b.wait = Math.min(900, b.wait * 2);
    b.until = this.clock + b.wait;
    this.heavy = at;
    this.setLevel(at - by);
    this.remember();
  }

  remember() {
    // (not while the signal or the player's setting holds it down: that says nothing about the device)
    if (this.index >= Math.min(this.cap, this.netCap) && this.index < LEVELS.length - 1) return;
    // (never the very lowest: a device busy for a moment gets another chance the next time)
    try { localStorage.setItem(MEMORY_KEY, JSON.stringify({ chip: graphicsChip(), level: LEVELS[Math.max(1, this.index)], heavy: this.heavy, byProcessor: this.byProcessor })); } catch {}
  }

  // Call every frame with the real (unclamped) frame time in seconds; work: how long (ms) the game itself
  // was busy in the last frame.
  frame(dt, sendPing, work = 0) {
    this.clock += dt;
    if (dt > 1) return; // the tab was hidden or the game was loading: not a real frame
    this.pingTimer += dt;
    if (this.pingTimer >= PING_EVERY) {
      this.pingTimer = 0;
      sendPing(performance.now());
    }
    if (this.clock < (this.settleUntil || 0)) return; // just resized: those frames say nothing
    if (sideBusy() && (this.sideFor = (this.sideFor || 0) + dt) < SIDE_MOST) return;   // (held up by a menu picture being drawn)
    this.sideFor = Math.max(0, (this.sideFor || 0) - dt);
    this.frames.push(Math.min(250, dt * 1000));
    this.works.push(work);
    // (the last two seconds, but always a few frames: on a very slow device they are all there is)
    let sum = 0, keep = 0;
    for (let i = this.frames.length - 1; i >= 0 && (sum < WINDOW_MS || keep < 8); i--) { sum += this.frames[i]; keep++; }
    if (keep < this.frames.length) { this.frames.splice(0, this.frames.length - keep); this.works.splice(0, this.works.length - keep); }

    this.decideTimer += dt;
    if (this.decideTimer < 0.5 || this.frames.length < 8) return;
    const step = Math.min(1, this.decideTimer);
    this.decideTimer = 0;

    const sorted = [...this.frames].sort((a, b) => a - b), n = sorted.length;
    const spike = sorted[Math.floor(n * 0.95)];
    this.fps = 1000 / (sum / keep);
    this.findTarget(sorted, step);

    const k = Math.min(60, this.fps) / this.target, spikeAt = SPIKE_MS * (60 / this.target) ** 0.5;
    const slow = this.clock < START_EASY ? k < SLOWER : k < SLOW || (spike > spikeAt && k < SMOOTH);
    this.slowFor = slow ? this.slowFor + step * (k < CRAWL ? 4 : k < SLOWER || spike > spikeAt ? 2 : 1) : 0;
    this.smoothFor = k >= SMOOTH && spike < spikeAt * 0.6 ? this.smoothFor + step : 0;

    if (this.slowFor >= 6 && this.used === 0 && this.byProcessor) {
      // (still slow on the last level: it may be the graphics chip after all, so a little fewer pixels)
      this.byProcessor = false;
      this.slowFor = 0;
      this.onLevel(this.level, this.settings);
      this.remember();
    } else if (this.slowFor >= 3 && this.used > 0) {
      this.drop(k < CRAWL ? 2 : 1);
    } else if (this.smoothFor >= (this.easy() ? RISE_EASY : RISE_AFTER) && this.index < this.cap) {
      const next = this.index + 1;
      this.smoothFor = 0;
      if ((this.blocked[next]?.until || 0) < this.clock && next <= this.netCap) {
        this.setLevel(next);
        this.remember();
      }
    }
  }

  // the game is ready with most frames long before the next one is due
  easy() {
    const w = [...this.works].sort((a, b) => a - b);
    return w[Math.floor(w.length * 0.9)] < EASY_MS;
  }

  // Some devices hold the page at 30 frames a second by themselves (a phone saving its battery): the frames
  // come evenly at 33 ms though the game is hardly busy. Lower graphics would not change that, so
  // such a device is measured against 30 instead, and keeps the graphics it can draw.
  findTarget(sorted, step) {
    const n = sorted.length, mid = sorted[n >> 1];
    const even = sorted[Math.floor(n * 0.9)] - sorted[Math.floor(n * 0.1)] < 5;
    const work = [...this.works].sort((a, b) => a - b)[n >> 1];
    const held = n > 20 && even && mid > 31 && mid < 36 && work < 9 && this.used <= LEVELS.indexOf('low');
    this.heldFor = held ? (this.heldFor || 0) + step : 0;
    if (this.heldFor > 4 && this.target !== 30) { this.target = 30; this.blocked = {}; this.heavy = null; }   // (none of the levels was too heavy after all)
    if (this.target === 30 && mid < 25) this.target = 60;
  }

  // The picture was just rebuilt (new size or sharpness): ignore the next second of frames, so one
  // slow frame from the resize does not lower the quality (and block it from coming back).
  settle() {
    this.frames.length = this.works.length = 0;
    this.slowFor = 0;
    this.smoothFor = 0;
    this.settleUntil = Math.max(this.settleUntil || 0, this.clock + 1);
  }

  // One more answer time. The middle one of the last five is the signal (one slow answer says nothing),
  // and how far the others are from it is how uneven it is.
  addPing(ms, times = 1) {
    while (times-- > 0) this.pings.push(ms);
    while (this.pings.length > 5) this.pings.shift();
    const s = [...this.pings].sort((p, q) => p - q);
    this.ping = s[s.length >> 1];
    this.jitter = s.reduce((sum, p) => sum + Math.abs(p - this.ping), 0) / s.length;
    this.updateNetwork();
  }

  // The ping got no answer (offline: sure of it at once; or timed out).
  pingFailed(sure = false) {
    this.addPing(999, sure ? 5 : 2);
  }

  // The server answered our ping. (An answer waits for the frame being drawn: on a slow device that
  // wait is not the signal's, and is taken off.)
  pong(sentAt) {
    const wait = Math.max(0, 1000 / Math.max(4, this.fps) - 17);
    this.addPing(Math.max(1, performance.now() - sentAt - wait));
  }

  updateNetwork() {
    // getting worse counts at once; getting better only once it is well under the line and has been for a
    // few seconds, so a signal hovering round a line does not switch the extras on and off all the time
    const was = GRADES.indexOf(this.network), score = (this.ping ?? 0) + this.jitter;
    let i = 0;
    NET_AT.forEach((at, n) => { if (score > (was > n ? at * 0.8 : at)) i = n + 1; });
    // (the browser's own guess only until we have measured it ourselves: it lags minutes behind)
    const byConnection = navigator.onLine === false ? 'bad' : this.pings.length < 3 || navigator.connection?.saveData ? connectionGrade() : null;
    if (byConnection) i = Math.max(i, GRADES.indexOf(byConnection));
    if (i < was) {
      this.betterSince ??= this.clock;
      if (this.clock - this.betterSince < BETTER_AFTER) i = was;
    } else this.betterSince = null;
    if (i !== was) {
      const before = this.level;
      this.network = GRADES[i];
      this.betterSince = null;
      this.slowFor = this.smoothFor = 0;
      if (this.level !== before) this.onLevel(this.level, this.settings);
    }
    this.onNetwork(this.network, NETWORK[this.network]);
  }

  dispose() {
    navigator.connection?.removeEventListener?.('change', this.onConnection);
  }
}
