// Makes the game's own music (original, written for this game: free to use, nobody else's tune):
//
//   public/audio/monster-heist.mp3 "Monster Heist": the main theme. Fast (150 beats a minute) and sneaky: a
//                                  crooked music box over a biting, sliding bass, and a crowd of monsters
//                                  grunting in time with the drums
//   public/audio/breach.mp3        "Containment Breach": while a guardian is after you. Faster still (180):
//                                  galloping strings, a far-off siren, heavy drums, the monsters louder
//   public/audio/haunted-box.mp3   "The Haunted Music Box": the theme before it (not played now). Slow horror: an old music box a
//                                  little out of tune, a low piano, a heartbeat, wind, and a ghost singing
//   public/audio/it-follows.mp3    "It Follows": the chase before it (not played now). Slow: heavy
//                                  steps, a heartbeat, growling low strings and shrieking high ones
//   public/audio/new-year.mp3      "Midnight Party": the theme before it (not played now). A fast New Year's Eve party song: the
//                                  clock strikes twelve, a countdown, then dance drums, claps, bright
//                                  synths, brass and bells, with fireworks over its chorus
//   public/audio/snow-ninja.mp3    "Snow Ninja Christmas": an older theme (not played now). A merry Christmas song played
//                                  by a Japanese koto, music-box bells and strings over sleigh bells,
//                                  with the chords anime openings love (IV V iii vi) in its chorus
//   public/audio/sleigh-chase.mp3  "Sleigh Chase": the chase before it (not played now): fast, in a minor
//                                  key, taiko drums and brass
//
// The notes are below; every instrument is worked out sample by sample, so the game only plays a
// finished file (no work for a phone while playing). Change a tune, then run:
//   node tools/makeMusic.mjs <path to ffmpeg> [monster-heist | breach | haunted-box | it-follows | new-year | snow-ninja | sleigh-chase]
// Each file repeats without a gap: it starts PAD seconds before the tune and ends PAD seconds after,
// with the tune wrapped round, and the game loops the middle (see src/game/audio/MusicPlayer.js).

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 44100, PAD = 0.5;
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public/audio');
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 7;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- the mix: dry left / right and a reverb send
class Mix {
  constructor(seconds) { this.n = Math.ceil(seconds * SR); this.L = new Float32Array(this.n); this.R = new Float32Array(this.n); this.W = new Float32Array(this.n); }
  // fn(i, t) -> sample; pan -1..1; wet: how much goes to the hall
  add(t0, dur, vol, pan, wet, fn) {
    const a = Math.round(t0 * SR), n = Math.min(Math.ceil(dur * SR), this.n - a), l = vol * Math.cos((pan + 1) * Math.PI / 4), r = vol * Math.sin((pan + 1) * Math.PI / 4);
    for (let i = 0; i < n; i++) { const s = fn(i, i / SR); this.L[a + i] += s * l; this.R[a + i] += s * r; this.W[a + i] += s * vol * wet; }
  }
  // a hall (eight combs and four all-passes a side), slightly different left and right
  hall(room = 0.84, damp = 0.35, level = 0.055) {
    const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617], pass = [556, 441, 341, 225];
    for (const [out, off] of [[this.L, 0], [this.R, 23]]) {
      const sum = new Float32Array(this.n);
      for (const c of combs) { const b = new Float32Array(c + off); let k = 0, lp = 0; for (let i = 0; i < this.n; i++) { const y = b[k]; lp = y * (1 - damp) + lp * damp; b[k] = this.W[i] + lp * room; k = (k + 1) % b.length; sum[i] += y; } }
      for (const c of pass) { const b = new Float32Array(c + off); let k = 0; for (let i = 0; i < this.n; i++) { const y = b[k], x = sum[i]; b[k] = x + y * 0.5; sum[i] = y - x; k = (k + 1) % b.length; } }
      for (let i = 0; i < this.n; i++) out[i] += sum[i] * level;
    }
  }
}

// ---------------------------------------------------------------- the instruments
const fade = (t, dur, a, r) => Math.min(1, t / a) * Math.min(1, Math.max(0, (dur - t) / r));

// koto: a plucked silk string (Karplus-Strong), with the little slide into the note
function koto(m, t, f, len, vol, pan = -0.25) {
  // (the string is N samples long; the softening filter below adds 0.44 of a sample: taken off, or it is flat)
  const N = SR / f - 0.44, size = Math.floor(N), frac = N - size, Z = size + 2, buf = new Float32Array(Z); let lp = 0;
  for (let i = 0; i < Z; i++) { lp += 0.62 * ((rnd() * 2 - 1) - lp); buf[i] = lp * (i < size * 0.13 ? 1.3 : 1); }
  let k = 0, prev = 0; const dur = Math.max(1.1, len * 1.5), decay = 0.9965 - Math.min(0.004, 40 / SR * (f / 900));
  let body = 0;
  m.add(t, dur, vol, pan, 0.3, (i, x) => { const y = buf[(k + 2) % Z] * (1 - frac) + buf[(k + 1) % Z] * frac; buf[k] = (y * 0.56 + prev * 0.44) * decay; prev = y; k = (k + 1) % Z; body += 0.12 * (y - body); return (y * 0.8 + body * 0.9) * Math.min(1, x / 0.001) * Math.min(1, (dur - x) / 0.08); });
}
// music box / glockenspiel: a struck bar with its glassy overtones
function bell(m, t, f, len, vol, pan = 0.25, bright = 1) {
  const dur = Math.max(1.2, len * 2.2);
  m.add(t, dur, vol, pan, 0.55, (i, x) => (Math.sin(TAU * f * x) * Math.exp(-x * 3.2) + 0.42 * bright * Math.sin(TAU * f * 2.756 * x) * Math.exp(-x * 9) + 0.2 * bright * Math.sin(TAU * f * 5.404 * x) * Math.exp(-x * 20)) * Math.min(1, x / 0.0015) * Math.min(1, (dur - x) / 0.05));
}
// a big church bell
function tubular(m, t, f, vol, pan = 0) {
  m.add(t, 4, vol, pan, 0.8, (i, x) => ([[0.5, .5, .7], [1, 1, 1], [1.19, .5, 1.3], [1.5, .4, 1.6], [2, .5, 1.6], [2.74, .3, 3], [3.76, .16, 5]].reduce((s, [r, a, d]) => s + a * Math.sin(TAU * f * r * x) * Math.exp(-x * d), 0)) * Math.min(1, x / 0.003) * Math.min(1, (4 - x) / 0.2));
}
// strings (and, brighter and quicker, brass): several saws a little out of tune through a soft filter
function saws(m, t, f, len, vol, { pan = 0, cut = 1500, a = 0.12, r = 0.25, voices = 5, vib = 0.004, wet = 0.45, sweep = 0 } = {}) {
  const dur = len + r;
  for (let v = 0; v < voices; v++) {
    const det = 2 ** (((v / (voices - 1 || 1)) - 0.5) * 0.18 / 12); let ph = rnd(), l1 = 0, l2 = 0; const pv = rnd() * 6, inc0 = (f * det) / SR;
    m.add(t, dur, vol / voices, pan + (v / (voices - 1 || 1) - 0.5) * 0.9, wet, (i, x) => {
      const inc = inc0 * (1 + vib * Math.min(1, x * 2) * Math.sin(TAU * 5.3 * x + pv)); ph += inc; if (ph >= 1) ph -= 1;
      let s = 2 * ph - 1; if (ph < inc) { const q = ph / inc; s -= q + q - q * q - 1; } else if (ph > 1 - inc) { const q = (ph - 1) / inc; s -= q * q + q + q + 1; }   // (no aliasing)
      const g = 1 - Math.exp(-TAU * (cut + sweep * Math.exp(-x * 7)) / SR); l1 += g * (s - l1); l2 += g * (l1 - l2); return l2 * fade(x, dur, a, r);
    });
  }
}
function bass(m, t, f, len, vol, growl = 0) {
  const dur = len + 0.06; let l = 0;
  m.add(t, dur, vol, 0, 0.02, (i, x) => { const s = Math.sin(TAU * f * x) + 0.35 * Math.sin(TAU * f * 2 * x) * Math.exp(-x * 6) + growl * (((f * x) % 1) * 2 - 1); l += 0.12 * (s - l); return Math.tanh(l * 1.5) * fade(x, dur, 0.006, 0.06) * (0.55 + 0.45 * Math.exp(-x * 5)); });
}
const kick = (m, t, v) => m.add(t, 0.32, v, 0, 0.04, (i, x) => Math.sin(TAU * (48 * x + 5.2 * (1 - Math.exp(-x * 34)))) * Math.exp(-x * 11) + (rnd() - 0.5) * 0.5 * Math.exp(-x * 400));
function snare(m, t, v) { let h = 0; m.add(t, 0.24, v, 0.06, 0.25, (i, x) => { const n = rnd() * 2 - 1; h += 0.35 * (n - h); return (n - h) * 0.7 * Math.exp(-x * 20) + Math.sin(TAU * 195 * x) * 0.5 * Math.exp(-x * 26); }); }
// a rim of brushes: soft
function brush(m, t, v) { let l = 0; m.add(t, 0.16, v, 0.1, 0.25, (i, x) => { const n = rnd() * 2 - 1; l += 0.45 * (n - l); return l * Math.min(1, x / 0.012) * Math.exp(-x * 22); }); }
// taiko: a deep skin and its wooden edge
const taiko = (m, t, v, f = 74) => m.add(t, 0.8, v, (rnd() - 0.5) * 0.5, 0.35, (i, x) => Math.sin(TAU * (f * x + 1.7 * (1 - Math.exp(-x * 26)))) * Math.exp(-x * 6.5) + 0.3 * Math.sin(TAU * f * 1.59 * x) * Math.exp(-x * 12) + (rnd() - 0.5) * 0.45 * Math.exp(-x * 90));
// one shake of a strap of sleigh bells: a dozen tiny bells a hair apart
function sleigh(m, t, v) {
  const b = Array.from({ length: 9 }, () => [4200 + rnd() * 5200, rnd() * 0.022, 0.4 + rnd() * 0.6, 26 + rnd() * 22]); let h = 0;
  m.add(t, 0.22, v, 0.35, 0.2, (i, x) => { let s = 0; for (const [f, d, a, k] of b) if (x > d) s += a * Math.sin(TAU * f * (x - d)) * Math.exp(-(x - d) * k); const n = rnd() * 2 - 1; h += 0.7 * (n - h); return s * 0.17 + (n - h) * 0.5 * Math.exp(-x * 34); });
}
// a cymbal swell into a new part, and a glitter of bells falling after it
function swell(m, t, len, v) { let h = 0; m.add(t, len + 0.9, v, -0.1, 0.4, (i, x) => { const n = rnd() * 2 - 1; h += 0.5 * (n - h); return (n - h) * (x < len ? (x / len) ** 3 : Math.exp(-(x - len) * 4)); }); }
function glitter(m, t, v) { [98, 95, 93, 90, 88, 86, 83, 81].forEach((k, i) => bell(m, t + i * 0.045, hz(k), 0.3, v * (1 - i * 0.07), 0.7 - i * 0.18, 0.5)); }

// ---------------------------------------------------------------- the tunes
// chords: [bass note, the notes above it]; melody: per bar, [sixteenth 0..15, note, length]
const D = [38, [62, 66, 69]], Fsm = [42, [61, 66, 69]], G = [43, [62, 67, 71]], A = [45, [61, 64, 69]], Bm = [47, [62, 66, 71]], Em = [40, [62, 64, 67, 71]], A7 = [45, [61, 64, 67, 69]];
const Fs7 = [42, [61, 64, 66, 70]], Gm = [43, [62, 67, 70]], B7 = [47, [63, 66, 69]], D7 = [38, [60, 66, 69]], Bb = [46, [62, 65, 70]], C = [48, [64, 67, 72]], Dm = [38, [62, 65, 69]], Gmin = [43, [62, 67, 70]];

const intro = [[[0, 86, 4], [4, 81, 4], [8, 78, 4], [12, 81, 4]], [[0, 83, 4], [4, 78, 4], [8, 74, 8]], [[0, 83, 4], [4, 79, 4], [8, 74, 4], [12, 79, 4]], [[0, 81, 4], [4, 76, 4], [8, 73, 2], [10, 76, 2], [12, 79, 4]]];
const a1 = [
  [[0, 78, 2], [2, 81, 2], [4, 86, 3], [7, 85, 1], [8, 83, 2], [10, 81, 2], [12, 78, 4]],
  [[0, 78, 2], [2, 76, 2], [4, 73, 4], [8, 69, 2], [10, 73, 2], [12, 76, 2], [14, 78, 2]],
  [[0, 79, 3], [3, 78, 1], [4, 79, 2], [6, 83, 2], [8, 81, 2], [10, 79, 2], [12, 78, 2], [14, 76, 2]],
  [[0, 76, 4], [4, 73, 2], [6, 76, 2], [8, 81, 6], [14, 78, 2]],
  [[0, 78, 2], [2, 83, 2], [4, 86, 3], [7, 85, 1], [8, 83, 2], [10, 81, 2], [12, 78, 4]]];
const partA = [...a1, [[0, 79, 2], [2, 83, 2], [4, 86, 2], [6, 88, 2], [8, 86, 4], [12, 83, 2], [14, 79, 2]], [[0, 79, 2], [2, 78, 2], [4, 76, 2], [6, 79, 2], [8, 83, 4], [12, 81, 2], [14, 79, 2]], [[0, 78, 2], [2, 76, 2], [4, 73, 2], [6, 76, 2], [8, 81, 6]]];
const partA2 = [...a1, [[0, 82, 2], [2, 78, 2], [4, 82, 2], [6, 85, 2], [8, 88, 4], [12, 85, 2], [14, 82, 2]], [[0, 83, 2], [2, 79, 2], [4, 76, 2], [6, 79, 2], [8, 81, 2], [10, 79, 2], [12, 76, 2], [14, 73, 2]], [[0, 74, 2], [2, 78, 2], [4, 81, 2], [6, 86, 8]]];
const partB = [[[0, 83, 6], [6, 81, 2], [8, 79, 4], [12, 74, 4]], [[0, 82, 6], [6, 81, 2], [8, 79, 4], [12, 74, 4]], [[0, 81, 8], [8, 78, 4], [12, 74, 4]], [[0, 75, 4], [4, 78, 4], [8, 83, 4], [12, 81, 4]], [[0, 79, 6], [6, 78, 2], [8, 76, 4], [12, 83, 4]], [[0, 81, 4], [4, 79, 4], [8, 76, 4], [12, 73, 4]], [[0, 74, 4], [4, 78, 4], [8, 81, 8]], [[0, 84, 4], [4, 81, 4], [8, 78, 4], [12, 81, 4]]];
const chorus = [
  [[0, 83, 3], [3, 86, 3], [6, 83, 2], [8, 81, 2], [10, 79, 2], [12, 81, 2], [14, 83, 2]], [[0, 85, 3], [3, 81, 3], [6, 76, 2], [8, 81, 4], [12, 83, 2], [14, 85, 2]],
  [[0, 85, 3], [3, 88, 3], [6, 85, 2], [8, 81, 4], [12, 78, 2], [14, 81, 2]], [[0, 83, 6], [6, 78, 2], [8, 83, 4], [12, 85, 2], [14, 86, 2]],
  [[0, 88, 3], [3, 86, 3], [6, 83, 2], [8, 79, 4], [12, 83, 2], [14, 86, 2]], [[0, 85, 3], [3, 83, 3], [6, 81, 2], [8, 88, 4], [12, 85, 2], [14, 81, 2]],
  [[0, 86, 8], [8, 81, 2], [10, 78, 2], [12, 81, 2], [14, 86, 2]], [[0, 90, 4], [4, 88, 2], [6, 86, 2], [8, 86, 8]]];
const turn = [[[0, 82, 2], [2, 86, 2], [4, 89, 4], [8, 86, 2], [10, 82, 2], [12, 77, 4]], [[0, 84, 2], [2, 88, 2], [4, 91, 4], [8, 88, 2], [10, 84, 2], [12, 79, 4]], [86, 83, 81, 78, 76, 74, 71, 69].map((n, i) => [i * 2, n, 2]), [[0, 73, 2], [2, 76, 2], [4, 79, 2], [6, 81, 2], [8, 85, 8]]];

function snowNinja() {
  const bpm = 144, st = 60 / bpm / 4, parts = [
    { name: 'intro', chords: [D, Bm, G, A7], mel: intro }, { name: 'a', chords: [D, Fsm, G, A, Bm, G, Em, A7], mel: partA }, { name: 'a2', chords: [D, Fsm, G, A, Bm, Fs7, [40, Em[1], A7], D], mel: partA2 },
    { name: 'b', chords: [G, Gm, D, B7, Em, A7, D, D7], mel: partB }, { name: 'c', chords: [G, A, Fsm, Bm, Em, A, D, D], mel: chorus }, { name: 'turn', chords: [Bb, C, D, A7], mel: turn }];
  const bars = parts.reduce((s, p) => s + p.chords.length, 0), len = bars * 16 * st, m = new Mix(len + 4);
  let bar = 0;
  for (const p of parts) {
    const P = p.name, soft = P === 'intro' || P === 'turn', full = P === 'c', last = p.chords.length - 1;
    if (P === 'c') { swell(m, (bar * 16) * st - 1.2, 1.2, 0.13); glitter(m, bar * 16 * st, 0.05); tubular(m, bar * 16 * st, hz(62), 0.1); }
    if (P === 'intro') tubular(m, bar * 16 * st, hz(62), 0.09);
    if (P === 'b') glitter(m, bar * 16 * st, 0.04);
    p.chords.forEach((ch, b) => {
      const at = (s) => (bar * 16 + s + (s % 2 ? 0.12 : 0)) * st, half = ch[2];
      const chAt = (s) => (half && s >= 8 ? half : ch);
      // the tune
      for (const [s, n, l] of p.mel[b]) {
        const t = at(s), d = l * st, acc = s % 8 === 0 ? 1.12 : 1;
        if (P === 'intro') bell(m, t, hz(n), d, 0.16 * acc);
        else if (P === 'a') { koto(m, t, hz(n), d, 0.4 * acc); bell(m, t, hz(n + 12), d, 0.035); }
        else if (P === 'a2') { koto(m, t, hz(n), d, 0.38 * acc); bell(m, t, hz(n), d, 0.1 * acc); }
        else if (P === 'b') { saws(m, t, hz(n), d, 0.24, { cut: 2300, a: 0.07, r: 0.22, pan: -0.1 }); if (l >= 4) bell(m, t, hz(n + 12), d, 0.045, 0.5); }
        else if (P === 'c') { saws(m, t, hz(n - 12), d * 0.92, 0.2, { cut: 1500, sweep: 2200, a: 0.02, r: 0.08, voices: 4, pan: 0.15, wet: 0.3 }); koto(m, t, hz(n), d, 0.36 * acc); bell(m, t, hz(n), d, 0.12 * acc); }
        else { bell(m, t, hz(n), d, 0.12 * acc); koto(m, t, hz(n), d, 0.34); }
      }
      // the koto's rolling chords under the strings, and little answers between the lines
      if (P === 'b' || P === 'intro') for (let s = 0; s < 16; s += 2) { const c = chAt(s)[1]; koto(m, at(s), hz(c[[0, 1, 2, 1][(s / 2) % 4] % c.length] + (s >= 8 ? 12 : 0)), st * 2, P === 'b' ? 0.17 : 0.13, 0.35); }
      if (P === 'a2' && b % 2) [12, 13, 14, 15].forEach((s, i) => bell(m, at(s), hz(ch[1][i % 3] + 24), st, 0.028, 0.6, 0.5));
      // strings holding the chord
      for (const s of half ? [0, 8] : [0]) for (const n of chAt(s)[1]) saws(m, at(s), hz(n), st * (half ? 8 : 16) * 0.97, full ? 0.085 : P === 'a' ? 0.045 : 0.07, { cut: full ? 1500 : 1000, a: 0.18, r: 0.3, voices: 3, vib: 0.003 });
      // off-beat chords: the hop of the sleigh
      if (!soft && P !== 'b') for (const s of [2, 6, 10, 14]) for (const n of chAt(s)[1]) koto(m, at(s), hz(n + 12), st, 0.055, 0.4);
      // bass
      const steps = soft ? [[0, 0, 7], [8, 7, 7]] : full ? [[0, 0, 3], [3, 0, 3], [6, 12, 2], [8, 0, 3], [11, 7, 3], [14, 12, 2]] : [[0, 0, 4], [6, 7, 2], [8, 0, 4], [14, 7, 2]];
      for (const [s, up, l] of steps) bass(m, at(s), hz(chAt(s)[0] + up), l * st, soft ? 0.2 : 0.3);
      // drums and sleigh bells
      for (let s = 0; s < 16; s += 2) sleigh(m, at(s), (s % 4 === 0 ? 0.13 : 0.07) * (soft ? 0.75 : 1));
      if (!soft) {
        for (const s of full ? [0, 4, 8, 12] : [0, 6, 8]) kick(m, at(s), full ? 0.5 : 0.4);
        for (const s of [4, 12]) (full ? snare(m, at(s), 0.26) : brush(m, at(s), 0.34));
        if (full) for (const s of [3, 11]) brush(m, at(s), 0.12);
        if (b === last) [[10, 118], [12, 104], [13, 104], [14, 88], [15, 78]].forEach(([s, f]) => taiko(m, at(s), 0.26, f));
      } else if (P === 'turn') { taiko(m, at(0), 0.4); taiko(m, at(6), 0.24, 92); if (b === last) [8, 10, 12, 13, 14, 15].forEach((s, i) => taiko(m, at(s), 0.16 + i * 0.03, 90)); }
      bar++;
    });
  }
  return { m, len };
}

function sleighChase() {
  const bpm = 176, st = 60 / bpm / 4, Am = [45, [57, 61, 64]];
  const chords = [Dm, Bb, C, Am, Dm, Gmin, Am, Am, Bb, C, Dm, Dm, Gmin, Bb, Am, Am], N = chords.length, len = N * 16 * st, m = new Mix(len + 4);
  const run = (c) => [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 2, 1, 0, 1].map((k) => c[1][k] + 12);
  const mel = [
    [[0, 81, 3], [3, 82, 1], [4, 81, 2], [6, 77, 2], [8, 74, 4], [12, 77, 2], [14, 81, 2]], [[0, 82, 3], [3, 81, 1], [4, 79, 2], [6, 77, 2], [8, 82, 4], [12, 86, 4]],
    [[0, 84, 3], [3, 82, 1], [4, 84, 2], [6, 79, 2], [8, 76, 4], [12, 79, 2], [14, 84, 2]], [[0, 85, 6], [6, 81, 2], [8, 76, 4], [12, 73, 4]],
    [[0, 86, 3], [3, 85, 1], [4, 86, 2], [6, 81, 2], [8, 77, 4], [12, 81, 2], [14, 86, 2]], [[0, 87, 3], [3, 86, 1], [4, 82, 2], [6, 79, 2], [8, 82, 4], [12, 79, 4]],
    [[0, 81, 2], [2, 82, 2], [4, 81, 2], [6, 79, 2], [8, 76, 2], [10, 79, 2], [12, 81, 2], [14, 85, 2]], [[0, 88, 8], [8, 85, 4], [12, 81, 4]]];
  chords.forEach((ch, b) => {
    const at = (s) => (b * 16 + s) * st, late = b >= 8;
    run(ch).forEach((n, s) => koto(m, at(s), hz(n), st, s % 4 ? 0.13 : 0.22, s % 2 ? 0.4 : -0.4));
    for (const [s, n, l] of mel[b % 8]) if (!late) { bell(m, at(s), hz(n), l * st, 0.13); saws(m, at(s), hz(n - 12), l * st * 0.9, 0.17, { cut: 1300, sweep: 2600, a: 0.012, r: 0.06, voices: 4, wet: 0.25 }); }
    if (late) { for (const s of [0, 3, 6, 10, 12]) for (const n of ch[1]) saws(m, at(s), hz(n), st * 1.7, 0.1, { cut: 1300, sweep: 3200, a: 0.01, r: 0.07, voices: 4, wet: 0.35 }); [0, 6, 12].forEach((s, i) => bell(m, at(s), hz(ch[1][i % 3] + 24), st * 4, 0.1)); }
    for (const n of ch[1]) saws(m, at(0), hz(n), st * 15.5, 0.05, { cut: 1100, a: 0.05, r: 0.2, voices: 3 });
    for (let s = 0; s < 16; s += 2) bass(m, at(s), hz(ch[0] + (s % 8 === 6 ? 12 : 0)), st * 1.6, 0.25, 0.35);
    for (const s of [0, 4, 8, 12]) kick(m, at(s), 0.46);
    for (const s of [4, 12]) snare(m, at(s), 0.26);
    for (const s of [0, 3, 6, 10, 14]) taiko(m, at(s), s ? 0.2 : 0.32, s % 4 ? 96 : 74);
    for (let s = 0; s < 16; s++) sleigh(m, at(s), s % 4 ? 0.05 : 0.11);
    if (b % 8 === 7) [8, 9, 10, 11, 12, 13, 14, 15].forEach((s, i) => taiko(m, at(s), 0.16 + i * 0.03, 118 - i * 5));
  });
  return { m, len };
}

// ---- "Midnight Party"
// a hand clap: a few hands a hair apart
function clap(m, t, v) { let h = 0, l = 0; m.add(t, 0.22, v, 0.05, 0.3, (i, x) => { const n = rnd() * 2 - 1; h += 0.12 * (n - h); l += 0.5 * ((n - h) - l); return l * (x < 0.03 ? Math.exp(-(x % 0.01) * 260) : Math.exp(-(x - 0.03) * 24)); }); }
function hat(m, t, v, open = 0) { let h = 0; m.add(t, open ? 0.16 : 0.05, v, 0.28, 0.05, (i, x) => { const n = rnd() * 2 - 1; h += 0.75 * (n - h); return (n - h) * Math.exp(-x * (open ? 22 : 90)); }); }
// a bright plucked synth
function pluck(m, t, f, len, vol, pan = 0) { saws(m, t, f, len * 0.7, vol, { cut: 900, sweep: 5200, a: 0.004, r: 0.09, voices: 3, vib: 0, pan, wet: 0.3 }); }
// a firework: it whistles up, bursts with a soft boom and crackles away
function firework(m, t, v, pan) {
  m.add(t - 0.7, 0.7, v * 0.16, pan * 0.6, 0.5, (i, x) => Math.sin(TAU * (900 * x + 850 * x * x)) * (x / 0.7) ** 2 * Math.min(1, (0.7 - x) / 0.03));
  let l = 0; m.add(t, 0.9, v, pan, 0.6, (i, x) => { l += 0.05 * ((rnd() * 2 - 1) - l); return l * 2.2 * Math.exp(-x * 5) + Math.sin(TAU * (52 * x + 2 * (1 - Math.exp(-x * 20)))) * 0.5 * Math.exp(-x * 7); });
  for (let k = 0; k < 26; k++) { const at = 0.12 + rnd() * 1.1, a = v * 0.5 * (1 - at / 1.5); let h = 0; m.add(t + at, 0.012, a, Math.max(-1, Math.min(1, pan + rnd() * 0.8 - 0.4)), 0.4, (i, x) => { const n = rnd() * 2 - 1; h += 0.4 * (n - h); return (n - h) * Math.exp(-x * 420); }); }
}
const nyA = [
  [[0, 74, 3], [3, 78, 3], [6, 81, 2], [8, 81, 3], [11, 78, 3], [14, 76, 2]], [[0, 76, 3], [3, 73, 3], [6, 76, 2], [8, 81, 6], [14, 79, 2]],
  [[0, 78, 3], [3, 74, 3], [6, 78, 2], [8, 83, 3], [11, 81, 3], [14, 78, 2]], [[0, 79, 3], [3, 78, 3], [6, 74, 2], [8, 71, 4], [12, 74, 2], [14, 76, 2]],
  [[0, 74, 3], [3, 78, 3], [6, 81, 2], [8, 86, 3], [11, 81, 3], [14, 78, 2]], [[0, 81, 3], [3, 79, 3], [6, 76, 2], [8, 73, 4], [12, 76, 2], [14, 78, 2]],
  [[0, 79, 2], [2, 81, 2], [4, 83, 4], [8, 86, 3], [11, 83, 3], [14, 79, 2]], [[0, 81, 6], [6, 79, 2], [8, 76, 4], [12, 73, 2], [14, 76, 2]]];
const nyUp = [[[0, 76, 4], [4, 79, 4], [8, 83, 8]], [[0, 79, 4], [4, 83, 4], [8, 86, 8]], [[0, 81, 2], [2, 81, 2], [4, 83, 2], [6, 83, 2], [8, 85, 2], [10, 85, 2], [12, 88, 2], [14, 88, 2]], [[0, 85, 3], [4, 85, 3], [8, 88, 3]]];
const nyC = [
  [[0, 86, 4], [4, 86, 2], [6, 85, 2], [8, 86, 2], [10, 88, 2], [12, 90, 4]], [[0, 88, 6], [6, 85, 2], [8, 81, 4], [12, 81, 2], [14, 83, 2]],
  [[0, 86, 4], [4, 83, 2], [6, 81, 2], [8, 83, 2], [10, 85, 2], [12, 86, 4]], [[0, 83, 6], [6, 81, 2], [8, 79, 4], [12, 81, 2], [14, 83, 2]],
  [[0, 86, 4], [4, 86, 2], [6, 88, 2], [8, 90, 4], [12, 93, 4]], [[0, 91, 3], [3, 90, 3], [6, 88, 2], [8, 85, 4], [12, 88, 4]],
  [[0, 91, 2], [2, 90, 2], [4, 88, 2], [6, 86, 2], [8, 88, 2], [10, 86, 2], [12, 85, 2], [14, 81, 2]], [[0, 86, 8], [8, 81, 2], [10, 85, 2], [12, 86, 4]]];

function newYear() {
  const bpm = 164, st = 60 / bpm / 4, verse = [D, A, Bm, G, D, A, G, A], up = [Em, G, A, A7], hook = [D, A, Bm, G, D, A, [43, G[1], A], D];
  const parts = [{ name: 'clock', chords: [D, A, Bm, A7] }, { name: 'a', chords: verse, mel: nyA }, { name: 'up', chords: up, mel: nyUp }, { name: 'c', chords: hook, mel: nyC },
    { name: 'a2', chords: verse, mel: nyA }, { name: 'up', chords: up, mel: nyUp }, { name: 'c2', chords: hook, mel: nyC }];
  const bars = parts.reduce((s, p) => s + p.chords.length, 0), len = bars * 16 * st, m = new Mix(len + 4), pads = new Mix(len + 4), kicks = [];
  const boom = (t, v) => { kick(m, t, v); kicks.push(t); };
  let bar = 0;
  for (const p of parts) {
    const P = p.name, big = P === 'c' || P === 'c2', last = p.chords.length - 1, t0 = bar * 16 * st;
    if (big) { glitter(m, t0, 0.05); [[0, -0.7], [2, 0.6], [4, -0.3], [6, 0.75]].forEach(([b, pan]) => firework(m, t0 + b * 16 * st, 0.3, pan)); }
    if (P === 'up') swell(m, t0 + 2 * 16 * st, 1.75 * 16 * st, 0.12);
    p.chords.forEach((ch, b) => {
      const at = (s) => (bar * 16 + s) * st, chAt = (s) => (ch[2] && s >= 8 ? ch[2] : ch), stop = P === 'up' && b === last;
      if (P === 'clock') {
        // twelve strokes of midnight, the clock ticking between them, then four beats of drums
        for (const s of [0, 4, 8, 12]) if (b < 3) tubular(m, at(s), hz(62), s ? 0.05 : 0.08); else { taiko(m, at(s), 0.42, 80); clap(m, at(s), 0.3); bell(m, at(s), hz(s === 12 ? 93 : 81), 0.3, 0.14); }
        for (let s = 0; s < 16; s += 2) m.add(at(s), 0.03, 0.12, s % 4 ? 0.3 : -0.3, 0.3, (i, x) => Math.sin(TAU * (s % 4 ? 2100 : 2700) * x) * Math.exp(-x * 190));
        for (let s = 0; s < 16; s += 2) pluck(m, at(s), hz(ch[1][(s / 2) % 3] + 12), st * 2, 0.12 + b * 0.03, s % 4 ? 0.5 : -0.5);
        if (b === last) for (let s = 8; s < 16; s++) snare(m, at(s), 0.06 + (s - 8) * 0.02);
      }
      // the tune
      for (const [s, n, l] of p.mel?.[b] || []) {
        const t = at(s), d = l * st;
        if (P === 'a' || P === 'a2') { pluck(m, t, hz(n), d, 0.56, -0.08); bell(m, t, hz(n + (P === 'a2' ? 12 : 0)), d, P === 'a2' ? 0.06 : 0.09); if (P === 'a2') saws(m, t, hz(n - 12), d * 0.8, 0.16, { cut: 1300, sweep: 2600, a: 0.01, r: 0.06, voices: 3, pan: 0.2, wet: 0.25 }); }
        else if (P === 'up') { pluck(m, t, hz(n), d, 0.5); pluck(m, t, hz(n - 12), d, 0.26, 0.3); }
        else { saws(m, t, hz(n), d * 0.94, 0.4, { cut: 3600, sweep: 2500, a: 0.01, r: 0.09, voices: 5, vib: 0.003, wet: 0.35 }); saws(m, t, hz(n - 12), d * 0.9, 0.2, { cut: 1500, sweep: 2400, a: 0.015, r: 0.07, voices: 4, pan: 0.15, wet: 0.3 }); bell(m, t, hz(n), d, 0.13); }
      }
      // the chords: held softly under everything (they breathe with the drum), and stabbed off the beat
      if (!stop) for (const s of ch[2] ? [0, 8] : [0]) for (const n of chAt(s)[1]) saws(pads, at(s), hz(n), st * (ch[2] ? 8 : 16) * 0.98, big ? 0.13 : 0.075, { cut: big ? 2400 : 1200, a: 0.03, r: 0.12, voices: 5, vib: 0.002 });
      if (!stop && P !== 'clock') for (const s of big ? [2, 6, 10, 14] : [0, 3, 6, 10, 13]) for (const n of chAt(s)[1]) pluck(m, at(s), hz(n + (big ? 12 : 0)), st * 1.5, 0.1, n % 2 ? 0.45 : -0.45);
      if (P === 'c2') for (let s = 0; s < 16; s++) { const c = chAt(s)[1]; bell(m, at(s), hz(c[[0, 1, 2, 1][s % 4]] + 24), st, 0.022, s % 2 ? 0.8 : -0.8, 0.5); }
      // the bass bounces between the drums
      if (P !== 'clock' && !stop) for (let s = 0; s < 16; s += 2) bass(m, at(s), hz(chAt(s)[0] + (s % 4 ? 12 : 0)), st * 1.7, s % 4 ? 0.21 : 0.17, 0.35);
      // drums: four on the floor, claps, open hats off the beat, sleigh bells for the season
      if (P === 'a' || P === 'a2' || big) {
        for (const s of [0, 4, 8, 12]) boom(at(s), big ? 0.52 : 0.45);
        for (const s of [4, 12]) { clap(m, at(s), 0.42); if (big) snare(m, at(s), 0.16); }
        for (let s = 0; s < 16; s++) hat(m, at(s), s % 4 === 2 ? 0.16 : 0.05, s % 4 === 2);
        for (let s = 0; s < 16; s += 4) sleigh(m, at(s), big ? 0.1 : 0.05);
        if (b === last) [10, 12, 13, 14, 15].forEach((s, i) => taiko(m, at(s), 0.24, 118 - i * 10));
      } else if (P === 'up') {
        // faster and faster... three beats of countdown, a breath, and the chorus drops
        if (stop) for (const s of [0, 4, 8]) { taiko(m, at(s), 0.45, 82); clap(m, at(s), 0.42); }
        else { const every = [4, 2, 1][b]; for (let s = 0; s < 16; s += every) snare(m, at(s), 0.08 + (b * 16 + s) * 0.0032); for (const s of [0, 4, 8, 12]) boom(at(s), 0.4); }
      }
      bar++;
    });
  }
  // (the held chords dip at every beat of the big drum: that is the bounce of dance music)
  const dip = new Float32Array(m.n).fill(1), dn = Math.round(0.24 * SR);
  for (const t of kicks) { const a = Math.round(t * SR); for (let i = 0; i < dn && a + i < m.n; i++) dip[a + i] = Math.min(dip[a + i], 0.25 + 0.75 * (i / dn) ** 1.5); }
  for (let i = 0; i < m.n; i++) { m.L[i] += pads.L[i] * dip[i]; m.R[i] += pads.R[i] * dip[i]; m.W[i] += pads.W[i] * dip[i]; }
  return { m, len };
}

// ---- the horror tunes
// a low, dark piano: strings a little out of tune with themselves, ringing on
function piano(m, t, f, vol, pan = -0.15, dur = 3.6) {
  const H = [1, 2, 3, 4, 5, 6, 7].map((k) => [f * k * Math.sqrt(1 + 0.0004 * k * k), k ** -1.25, 0.7 + 0.32 * k]);
  m.add(t, dur, vol, pan, 0.6, (i, x) => H.reduce((s, [q, a, d]) => s + a * (Math.sin(TAU * q * x) + 0.5 * Math.sin(TAU * q * 1.0035 * x)) * Math.exp(-x * d), 0) * 0.5 * Math.min(1, x / 0.004) * Math.min(1, (dur - x) / 0.4));
}
// an old music box: every tooth a few cents off, the spring clicking
function oldBox(m, t, f, len, vol, pan = 0.25) {
  bell(m, t, f * 2 ** ((rnd() - 0.5) * 22 / 1200), len, vol, pan, 0.75);
  m.add(t, 0.02, vol * 0.25, pan, 0.4, (i, x) => (rnd() - 0.5) * Math.exp(-x * 380));
}
// a ghost singing "ooo": sliding into the note, trembling, with breath in it
function ghost(m, t, from, f, len, vol, pan = 0) {
  let ph = 0, l = 0; const dur = len + 0.9;
  m.add(t, dur, vol, pan, 0.95, (i, x) => {
    ph += (f + (from - f) * Math.exp(-x * 5)) * (1 + 0.011 * Math.min(1, x) * Math.sin(TAU * 4.7 * x)) / SR;
    l += 0.1 * ((rnd() * 2 - 1) - l);
    return (Math.sin(TAU * ph) + 0.28 * Math.sin(TAU * 2 * ph) + 0.1 * Math.sin(TAU * 3 * ph) + l * 0.35) * fade(x, dur, 0.45, 1.1);
  });
}
// two beats of a heart
function heart(m, t, v) { for (const [d, k, f] of [[0, 1, 52], [0.27, 0.7, 46]]) m.add(t + d, 0.4, v * k, 0, 0.12, (i, x) => (Math.sin(TAU * (f * x + 1.1 * (1 - Math.exp(-x * 30)))) + 0.35 * Math.sin(TAU * f * 2.02 * x)) * Math.exp(-x * 10) * Math.min(1, x / 0.004)); }
// wind round an empty house (turns: how often it rises over the tune; it fades over its own start, so it loops)
function wind(m, len, v, turns, pan) {
  let lo = 0, ba = 0; const dur = len + 2.5;
  m.add(0, dur, v, pan, 0.4, (i, x) => {
    const w = 0.5 + 0.32 * Math.sin(TAU * turns * x / len + pan * 3) + 0.18 * Math.sin(TAU * (turns * 2 + 1) * x / len), c = 2 * Math.sin(Math.PI * (260 + 620 * w) / SR);
    lo += c * ba; ba += c * ((rnd() * 2 - 1) - lo - 0.09 * ba); return ba * (0.15 + w * w) * 0.3 * fade(x, dur, 2.5, 2.5);
  });
}
// an old door: a dry creak, its little cracks coming slower and slower
function creak(m, t, len, f, v, pan) {
  let ph = 0, y1 = 0, y2 = 0; const w = 2 * Math.cos(TAU * f / SR), w2 = 0.996;
  m.add(t, len + 0.1, v, pan, 0.7, (i, x) => { const k = x / len; ph += (75 - 48 * k + 14 * Math.sin(k * 9)) / SR; let e = 0; if (ph >= 1) { ph -= 1; e = 0.6 + rnd() * 0.4; } const y = e + w * w2 * y1 - w2 * w2 * y2; y2 = y1; y1 = y; return y * 0.25 * fade(x, len + 0.1, 0.05, 0.25); });
}
// a hiss swelling up out of nothing and cut off: something played backwards
function backwards(m, t, len, v, pan) { let l = 0; m.add(t, len, v, pan, 0.6, (i, x) => { const k = x / len, n = rnd() * 2 - 1; l += (0.04 + 0.3 * k) * (n - l); return l * k ** 3 * Math.min(1, (len - x) / 0.02); }); }

const boxA = [[[0, 74, 4], [4, 77, 4], [8, 81, 6], [14, 80, 2]], [[0, 81, 4], [4, 77, 4], [8, 74, 8]], [[0, 74, 4], [4, 77, 4], [8, 82, 6], [14, 81, 2]], [[0, 80, 4], [4, 76, 4], [8, 73, 8]]];
const boxB = [boxA[0], [[0, 79, 4], [4, 82, 4], [8, 75, 8]], [[0, 82, 4], [4, 79, 4], [8, 76, 4], [12, 79, 4]], [[0, 77, 4], [4, 76, 4], [8, 73, 8]]];
const hDm = [38, [57, 62, 65]], hBb = [34, [58, 62, 65]], hA = [33, [57, 61, 64]], hEb = [39, [58, 63, 67]], hGm = [31, [58, 62, 67]], hDim = [32, [59, 62, 65]];

function hauntedBox() {
  const bpm = 66, st = 60 / bpm / 4, bar = 16 * st, parts = [
    { name: 'alone', chords: [hDm, hDm, hBb, hA], mel: boxA },
    { name: 'house', chords: [hDm, hDm, hBb, hA, hDm, hEb, hGm, hA], mel: [...boxA, ...boxB] },
    { name: 'ghost', chords: [hBb, hEb, hGm, hA], sing: [[[0, 74, 77, 14]], [[0, 77, 79, 8], [8, 79, 75, 7]], [[0, 75, 82, 9], [10, 82, 79, 5]], [[0, 79, 76, 8], [8, 76, 73, 7]]] },
    { name: 'dark', chords: [hDm, hDim, hDm, hA], mel: [[[0, 74, 4], [8, 80, 6]], [], [[0, 74, 4], [4, 77, 4], [8, 80, 8]], [[8, 73, 6]]] }];
  const bars = parts.reduce((s, p) => s + p.chords.length, 0), len = bars * bar, m = new Mix(len + 5);
  wind(m, len, 0.5, 3, -0.6); wind(m, len, 0.4, 5, 0.6);
  let b0 = 0;
  for (const p of parts) {
    const P = p.name;
    p.chords.forEach((ch, b) => {
      const t0 = b0 * bar, at = (s) => t0 + s * st;
      // the ground everything stands on: one low note, breathing
      saws(m, t0, hz(ch[0]), bar, 0.3, { cut: 240, a: 0.9, r: 1.3, voices: 4, vib: 0.002, wet: 0.2 });
      m.add(t0, bar + 1.2, 0.16, 0, 0.1, (i, x) => Math.sin(TAU * hz(ch[0] + 12) * x) * fade(x, bar + 1.2, 0.9, 1.2) * (0.75 + 0.25 * Math.sin(TAU * x / bar)));
      if (b === 0) tubular(m, t0, hz(50), P === 'alone' ? 0.16 : 0.12, P === 'ghost' ? 0.4 : -0.4);
      for (const [s, n, l] of p.mel?.[b] || []) {
        oldBox(m, at(s) + rnd() * 0.012, hz(n), l * st, 0.3, 0.2);
        if (P === 'house' && b >= 4) oldBox(m, at(s) + 0.02, hz(n - 12), l * st, 0.13, -0.4);
      }
      // the spring of the box running on by itself
      if (P !== 'dark') for (const s of [2, 6, 10, 12]) oldBox(m, at(s), hz(ch[1][(s / 2) % 3] + 12), st * 2, 0.06, 0.55);
      for (const [s, from, n, l] of p.sing?.[b] || []) { ghost(m, at(s), hz(from), hz(n), l * st, 0.19, -0.2); ghost(m, at(s) + 0.09, hz(from - 12), hz(n - 12), l * st, 0.1, 0.5); }
      if (P !== 'alone') {
        heart(m, at(0), P === 'dark' ? 0.55 : 0.42); if (P !== 'dark') heart(m, at(8), 0.32);
        piano(m, at(0), hz(ch[0] + 12), 0.24); piano(m, at(6), hz(ch[1][0]), 0.13, 0.1); piano(m, at(10), hz(ch[1][1]), 0.12, 0.2);
      }
      if (P === 'house' || P === 'ghost') for (const n of ch[1]) saws(m, t0, hz(n), bar * 0.94, P === 'ghost' ? 0.15 : 0.09, { cut: 800, a: 1.2, r: 0.8, voices: 5, vib: 0.004, wet: 0.6 });
      // (two notes that do not belong together, far off)
      if (P === 'dark') for (const n of [80, 81]) saws(m, at(4), hz(n), bar * 0.6, 0.07, { cut: 1500, a: 1.4, r: 0.8, voices: 4, vib: 0.008, wet: 0.9, pan: n % 2 ? 0.5 : -0.5 });
      b0++;
    });
  }
  creak(m, 3.4 * bar, 1.5, 640, 0.7, -0.7); creak(m, 11.5 * bar, 1.2, 780, 0.6, 0.7); creak(m, 17.4 * bar, 1.9, 540, 0.8, 0.5);
  backwards(m, 4 * bar - 2.2, 2.2, 0.35, 0.3); backwards(m, 12 * bar - 2.6, 2.6, 0.4, -0.3); backwards(m, 16 * bar - 1.8, 1.8, 0.35, 0.2);
  return { m, len };
}

function itFollows() {
  const bpm = 88, st = 60 / bpm / 4, bar = 16 * st, line = [hDm, hDm, hEb, hDm, hDm, hDim, hEb, hA], len = line.length * bar, m = new Mix(len + 5);
  wind(m, len, 0.4, 3, 0.4);
  line.forEach((ch, b) => {
    const t0 = b * bar, at = (s) => t0 + s * st, more = b >= 4;
    saws(m, t0, hz(ch[0]), bar, 0.3, { cut: 300, a: 0.2, r: 0.4, voices: 4, vib: 0.002, wet: 0.2 });
    // heavy steps, and your own heart
    taiko(m, at(0), 0.6, 58); taiko(m, at(8), 0.46, 52); if (more) taiko(m, at(14), 0.26, 64);
    heart(m, at(4), 0.4); heart(m, at(12), 0.4);
    // low strings growling two notes back and forth
    [0, 1, 0, 1, 0, 1, 0, 3].forEach((d, i) => saws(m, at(i * 2), hz(ch[0] + 12 + d), st * 1.7, i % 4 ? 0.26 : 0.36, { cut: 700, sweep: 900, a: 0.015, r: 0.08, voices: 4, vib: 0.002, pan: -0.2, wet: 0.25 }));
    // the piano: a low blow, and the music box gone wrong
    piano(m, at(0), hz(ch[0]), 0.3); piano(m, at(0), hz(ch[0] + 13), 0.1);
    for (const [s, n] of [[4, 74], [6, 77], [10, 80], [12, b % 2 ? 73 : 81]]) oldBox(m, at(s), hz(n), st * 3, 0.16, 0.4);
    // high strings shrieking in a bunch
    if (b % 2) for (const n of [81, 82, 87]) for (const s of more ? [8, 11, 14] : [8, 12]) saws(m, at(s), hz(n), st * 1.4, 0.09, { cut: 3200, sweep: 1800, a: 0.012, r: 0.12, voices: 4, vib: 0.01, wet: 0.6, pan: 0.2 });
    if (more) ghost(m, t0, hz(ch[1][1] + 12), hz(ch[1][2] + 12), bar * 0.8, 0.1, -0.5);
  });
  backwards(m, 4 * bar - 1.6, 1.6, 0.4, 0); backwards(m, len - 1.6, 1.6, 0.4, 0);
  return { m, len };
}

// ---- the fast tunes: "Monster Heist" and "Containment Breach"
// a crowd of monsters grunting in time ("HUH! huh-huh!"): a torn low voice through a mouth (two formants)
function grunt(m, t, f, len, vol, [f1, f2] = [620, 1050], pan = 0) {
  const dur = len + 0.05;
  for (const [det, p] of [[0.97, -0.45], [1, 0], [1.045, 0.45]]) {
    let ph = rnd(), a1 = 0, a2 = 0, b1 = 0, b2 = 0; const q = 0.965, c1 = 2 * q * Math.cos(TAU * f1 * det / SR), c2 = 2 * q * Math.cos(TAU * f2 * det / SR), jit = 26 + rnd() * 8;
    m.add(t + rnd() * 0.008, dur, vol / 3, Math.max(-1, Math.min(1, pan + p)), 0.35, (i, x) => {
      ph += f * det * (1.25 - 0.35 * Math.min(1, x / len)) / SR; if (ph >= 1) ph -= 1;
      const e = ((2 * ph - 1) * (0.62 + 0.38 * Math.sin(TAU * jit * x)) + (rnd() - 0.5) * 0.7) * 0.07;
      const y1 = e + c1 * a1 - q * q * a2; a2 = a1; a1 = y1; const y2 = e + c2 * b1 - q * q * b2; b2 = b1; b1 = y2;
      return Math.tanh((y1 + y2 * 0.8) * 2.2) * fade(x, dur, 0.008, 0.07);
    });
  }
}
// a rubbery bass that bites and slides into its note (from: where it slides from)
function acid(m, t, from, f, len, vol, open = 1) {
  let ph = 0, lo = 0, ba = 0; const dur = len + 0.03;
  m.add(t, dur, vol, 0, 0.03, (i, x) => {
    ph += (f + (from - f) * Math.exp(-x * 45)) / SR; if (ph >= 1) ph -= 1;
    const c = 2 * Math.sin(Math.PI * (170 + 1700 * open * Math.exp(-x * 13)) / SR);
    lo += c * ba; ba += c * ((2 * ph - 1) - lo - 0.32 * ba);
    return Math.tanh(lo * 1.6 + Math.sin(TAU * ph) * 0.5) * fade(x, dur, 0.004, 0.03);
  });
}
// tiptoes: a dry wooden tick, high or low
const wood = (m, t, v, f, pan) => m.add(t, 0.07, v, pan, 0.25, (i, x) => (Math.sin(TAU * f * x) + 0.5 * Math.sin(TAU * f * 2.42 * x)) * Math.exp(-x * 75));
// the siren of the site, far off: it goes up and down once a bar
function siren(m, t, len, lo, hi, v, pan) { let ph = 0; m.add(t, len, v, pan, 0.8, (i, x) => { ph += (lo + (hi - lo) * (0.5 - 0.5 * Math.cos(TAU * x / len))) / SR; return (Math.sin(TAU * ph) + 0.3 * Math.sin(TAU * 3 * ph)) * fade(x, len, 0.06, 0.06); }); }

const OH = [520, 900], AH = [760, 1250], EH = [560, 1650];
const mDm = [38, [62, 65, 69]], mBb = [34, [62, 65, 70]], mC = [36, [64, 67, 72]], mGm = [31, [62, 67, 70]], mEb = [39, [63, 67, 70]], mA = [33, [61, 64, 69]];
const heistA = [
  [[0, 74, 3], [3, 77, 3], [6, 81, 2], [8, 80, 2], [10, 81, 2], [12, 77, 2], [14, 74, 2]], [[0, 73, 3], [3, 74, 3], [6, 77, 2], [8, 74, 6]],
  [[0, 75, 3], [3, 79, 3], [6, 82, 2], [8, 81, 1], [9, 82, 1], [10, 79, 2], [12, 75, 4]], [[0, 76, 3], [3, 73, 3], [6, 69, 2], [8, 73, 2], [10, 76, 2], [12, 79, 2], [14, 76, 2]],
  [[0, 74, 3], [3, 77, 3], [6, 81, 2], [8, 80, 2], [10, 81, 2], [12, 77, 2], [14, 74, 2]], [[0, 86, 3], [3, 84, 3], [6, 81, 2], [8, 77, 4], [12, 81, 4]],
  [[0, 82, 3], [3, 79, 3], [6, 74, 2], [8, 79, 2], [10, 82, 2], [12, 86, 4]], [[0, 85, 4], [4, 81, 2], [6, 76, 2], [8, 73, 6]]];
const heistB = [
  [[0, 86, 4], [4, 82, 2], [6, 86, 2], [8, 89, 4], [12, 86, 4]], [[0, 88, 3], [3, 84, 3], [6, 79, 2], [8, 84, 4], [12, 88, 4]],
  [[0, 89, 3], [3, 88, 1], [4, 86, 4], [8, 81, 4], [12, 77, 4]], [[0, 80, 2], [2, 81, 6], [8, 86, 4], [12, 81, 4]],
  [[0, 82, 3], [3, 86, 3], [6, 91, 2], [8, 89, 4], [12, 86, 4]], [[0, 87, 3], [3, 91, 3], [6, 87, 2], [8, 82, 4], [12, 79, 4]],
  [[0, 81, 2], [2, 85, 2], [4, 88, 4], [8, 85, 2], [10, 81, 2], [12, 76, 4]], [[0, 73, 2], [2, 76, 2], [4, 79, 2], [6, 82, 2], [8, 85, 7]]];

function monsterHeist() {
  const st = 0.1, bar = 1.6, verse = [mDm, mDm, mEb, mA, mDm, mDm, mGm, mA], hook = [mBb, mC, mDm, mDm, mGm, mEb, mA, mA];   // (150 beats a minute)
  const parts = [{ name: 'sneak', chords: [mDm, mDm, mEb, mA] }, { name: 'a', chords: verse, mel: heistA }, { name: 'c', chords: hook, mel: heistB },
    { name: 'break', chords: [mDm, mEb, mDm, mA] }, { name: 'a2', chords: verse, mel: heistA }, { name: 'c2', chords: hook, mel: heistB }];
  const bars = parts.reduce((s, p) => s + p.chords.length, 0), len = bars * bar, m = new Mix(len + 5);
  let b0 = 0;
  for (const p of parts) {
    const P = p.name, big = P[0] === 'c', quiet = P === 'sneak' || P === 'break', end = p.chords.length - 1;
    if (big) { swell(m, b0 * bar - 1.4, 1.4, 0.12); tubular(m, b0 * bar, hz(50), 0.13); glitter(m, b0 * bar, 0.035); }
    if (P === 'break') backwards(m, b0 * bar - 1.2, 1.2, 0.35, 0.3);
    p.chords.forEach((ch, b) => {
      const t0 = b0 * bar, at = (s) => t0 + (s + (s % 2 ? 0.14 : 0)) * st, last = b === end;
      // the tune: the crooked music box with a plucked string under it; in the chorus the whole band
      for (const [s, n, l] of p.mel?.[b] || []) {
        const t = at(s), d = l * st;
        if (!big) { oldBox(m, t, hz(n), d, 0.24, 0.2); pluck(m, t, hz(n - 12), d, 0.42, -0.2); if (P === 'a2') koto(m, t, hz(n), d, 0.3, -0.35); }
        else { saws(m, t, hz(n - 12), d * 0.92, 0.34, { cut: 2100, sweep: 2600, a: 0.012, r: 0.08, voices: 5, vib: 0.004, wet: 0.35 }); oldBox(m, t, hz(n), d, 0.2, 0.25); if (P === 'c2') koto(m, t, hz(n), d, 0.26, -0.3); }
      }
      // creeping: tiptoes round the listener, a little run of the box
      if (quiet) for (let s = 0; s < 16; s += 2) wood(m, at(s), s % 4 ? 0.16 : 0.24, [900, 1180, 760, 1340][(s / 2) % 4], [-0.7, -0.25, 0.25, 0.7][(s / 2) % 4]);
      if (quiet) for (const [s, k] of [[2, 0], [5, 1], [8, 2], [11, 1], [14, 0]]) oldBox(m, at(s), hz(ch[1][k] + 12), st * 2, 0.17, 0.4);
      // the bass: never on the beat you expect, sliding up from a half step below
      for (const [s, up, l] of quiet ? [[0, 0, 2], [3, 0, 1], [6, 1, 1], [7, 0, 2], [11, 0, 1], [14, 12, 1]] : [[0, 0, 2], [2, 12, 1], [3, 0, 2], [6, 0, 1], [7, 12, 1], [8, 0, 2], [10, 7, 1], [11, 0, 2], [13, 12, 1], [14, 1, 1], [15, 0, 1]]) { const f = hz(ch[0] + (ch[0] < 36 ? 12 : 0) + up); acid(m, at(s), f * 0.94, f, l * st * 0.9, quiet ? 0.26 : 0.3, big ? 1.25 : quiet ? 0.6 : 0.95); }
      // chords: stabs off the beat; held strings under the chorus
      if (!quiet) for (const s of [2, 6, 10, 13]) for (const n of ch[1]) pluck(m, at(s), hz(n), st * 1.2, 0.09, n % 2 ? 0.55 : -0.55);
      if (big) for (const n of ch[1]) saws(m, t0, hz(n), bar * 0.97, 0.085, { cut: 1500, a: 0.05, r: 0.15, voices: 4, vib: 0.003, wet: 0.5 });
      // the monsters join in
      if (P !== 'sneak' || b >= 2) for (const [s, F, k] of big ? [[0, AH, 1], [6, OH, 0.75], [8, AH, 1], [14, EH, 0.7]] : b % 2 ? [[6, OH, 0.7], [8, OH, 0.85], [11, AH, 1]] : [[4, OH, 0.8], [12, AH, 0.8]]) grunt(m, at(s), hz(ch[0] + (ch[0] < 36 ? 12 : 0)), st * 1.3, 0.62 * k, F);
      if (P === 'a2' && b % 4 === 1) { ghost(m, at(0), hz(77), hz(81), bar * 0.8, 0.07, 0.6); }
      // drums
      if (quiet) { heart(m, at(0), 0.5); heart(m, at(8), 0.4); if (last) for (let s = 8; s < 16; s++) taiko(m, at(s), 0.16 + (s - 8) * 0.035, 118 - (s - 8) * 5); }
      else {
        for (const s of big ? [0, 4, 8, 12] : [0, 3, 8, 11]) kick(m, at(s), big ? 0.56 : 0.5);
        for (const s of [4, 12]) { snare(m, at(s), 0.26); clap(m, at(s), 0.3); }
        for (let s = 0; s < 16; s++) hat(m, at(s), s % 4 === 2 ? 0.13 : 0.05, big && s % 4 === 2);
        for (const s of [6, 14]) taiko(m, at(s), 0.26, 92);
        if (last) [10, 11, 13, 14, 15].forEach((s, i) => taiko(m, at(s), 0.28, 124 - i * 11));
      }
      b0++;
    });
  }
  return { m, len };
}

function breach() {
  const bar = 4 / 3, st = bar / 16, line = [mDm, mDm, mEb, mDm, mBb, mGm, mEb, mA, mDm, mDm, mEb, mDm, mGm, mBb, mA, mA], len = line.length * bar, m = new Mix(len + 5);   // (180 beats a minute)
  const mel = [
    [[0, 86, 2], [2, 81, 1], [3, 86, 3], [6, 89, 2], [8, 87, 2], [10, 86, 2], [12, 81, 4]], [[0, 80, 2], [2, 81, 2], [4, 77, 4], [8, 74, 4], [12, 77, 2], [14, 81, 2]],
    [[0, 87, 2], [2, 82, 1], [3, 87, 3], [6, 91, 2], [8, 87, 2], [10, 82, 2], [12, 79, 4]], [[0, 86, 6], [6, 85, 2], [8, 86, 6]],
    [[0, 86, 3], [3, 89, 3], [6, 86, 2], [8, 82, 4], [12, 86, 4]], [[0, 82, 3], [3, 86, 3], [6, 82, 2], [8, 79, 4], [12, 82, 4]],
    [[0, 87, 2], [2, 86, 2], [4, 84, 2], [6, 82, 2], [8, 79, 4], [12, 82, 4]], [[0, 85, 2], [2, 81, 2], [4, 76, 2], [6, 81, 2], [8, 85, 2], [10, 88, 2], [12, 91, 4]]];
  line.forEach((ch, b) => {
    const t0 = b * bar, at = (s) => t0 + s * st, more = b >= 8, low = ch[0] + (ch[0] < 36 ? 12 : 0);
    siren(m, t0, bar, 560, 840, more ? 0.05 : 0.035, b % 2 ? 0.6 : -0.6);
    // running feet: the strings gallop, the bass bites under them
    for (let s = 0; s < 16; s++) if (s % 4 !== 1) saws(m, at(s), hz(low + 12 + (s === 14 ? 1 : 0)), st * 0.8, s % 4 ? 0.22 : 0.34, { cut: 900, sweep: 1500, a: 0.006, r: 0.04, voices: 3, vib: 0, pan: -0.25, wet: 0.2 });
    for (const s of [0, 3, 6, 8, 11, 14]) acid(m, at(s), hz(low) * 0.94, hz(low), st * 1.7, 0.3, 1.2);
    for (const [s, n, l] of mel[b % 8]) {
      saws(m, at(s), hz(n - 12), l * st * 0.9, 0.3, { cut: 2000, sweep: 3000, a: 0.008, r: 0.06, voices: 4, wet: 0.3, pan: 0.1 });
      if (more) saws(m, at(s), hz(n), l * st * 0.9, 0.14, { cut: 2800, sweep: 2000, a: 0.008, r: 0.06, voices: 4, vib: 0.008, wet: 0.45, pan: 0.35 });
      else oldBox(m, at(s), hz(n), l * st, 0.15, 0.35);
    }
    for (const s of b % 2 ? [0, 6, 8, 12, 14] : [0, 6, 12]) grunt(m, at(s), hz(low), st * 1.6, 0.6, s % 8 ? OH : AH);
    for (const s of [0, 4, 8, 12]) kick(m, at(s), 0.54);
    for (const s of [4, 12]) { snare(m, at(s), 0.28); clap(m, at(s), 0.22); }
    for (let s = 0; s < 16; s += 2) hat(m, at(s), s % 4 ? 0.12 : 0.05, more && s % 4 === 2);
    for (const s of [0, 3, 6, 10, 13]) taiko(m, at(s), s ? 0.24 : 0.36, s % 2 ? 96 : 70);
    if (b % 4 === 3) for (let s = 8; s < 16; s++) taiko(m, at(s), 0.16 + (s - 8) * 0.03, 122 - (s - 8) * 6);
    if (b % 2) for (const n of [86, 87, 92]) saws(m, at(8), hz(n), st * 1.2, 0.05, { cut: 3200, sweep: 1800, a: 0.01, r: 0.1, voices: 3, vib: 0.01, wet: 0.7, pan: -0.4 });
  });
  backwards(m, 8 * bar - 1.1, 1.1, 0.35, 0); backwards(m, len - 1.1, 1.1, 0.35, 0);
  return { m, len };
}

// ---------------------------------------------------------------- out to a file
if (process.argv[2] === 'tune') {   // (a check: how far each plucked note is from its pitch)
  for (const n of [45, 62, 74, 86, 93]) {
    const m = new Mix(1.2); koto(m, 0, hz(n), 1, 1, -1);
    // (the strongest frequency near the wanted one)
    let best = 0, bc = 0;
    for (let c = -100; c <= 100; c += 2) {
      const w = 2 * Math.PI * hz(n) * 2 ** (c / 1200) / SR; let re = 0, im = 0;
      for (let i = 2000; i < 22000; i++) { const h = 0.5 - 0.5 * Math.cos((i - 2000) / 20000 * 2 * Math.PI); re += h * m.L[i] * Math.cos(w * i); im += h * m.L[i] * Math.sin(w * i); }
      if (re * re + im * im > best) { best = re * re + im * im; bc = c; }
    }
    console.log(`note ${n}: ${bc} cents off`);
  }
  process.exit(0);
}
const ffmpeg = process.argv[2] || 'ffmpeg';
for (const [name, make] of [['monster-heist', monsterHeist], ['breach', breach], ['haunted-box', hauntedBox], ['it-follows', itFollows], ['new-year', newYear], ['snow-ninja', snowNinja], ['sleigh-chase', sleighChase]]) {
  if (process.argv[3] && process.argv[3] !== name) continue;
  const { m, len } = make();
  m.hall();
  const n = Math.round(len * SR), pad = Math.round(PAD * SR);
  for (const ch of [m.L, m.R]) for (let i = n; i < m.n; i++) ch[i - n] += ch[i];     // (the last notes ring on into the start)
  let sq = 0; for (let i = 0; i < n; i++) sq += m.L[i] ** 2 + m.R[i] ** 2;
  const gain = 0.16 / Math.sqrt(sq / n / 2), pcm = Buffer.alloc((n + pad * 2) * 4); let peak = 0;
  for (let i = 0; i < n + pad * 2; i++) { const k = (i - pad + n) % n; [m.L, m.R].forEach((ch, c) => { const s = Math.tanh(ch[k] * gain * 1.05) * 0.93; peak = Math.max(peak, Math.abs(s)); pcm.writeInt16LE(Math.round(s * 32767), i * 4 + c * 2); }); }
  fs.mkdirSync(OUT, { recursive: true });
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', String(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '128k', path.join(OUT, `${name}.mp3`)], { input: pcm, maxBuffer: 1e9 });
  console.log(name, `length ${(n / SR).toFixed(5)} s, peak ${peak.toFixed(2)}, ${(fs.statSync(path.join(OUT, `${name}.mp3`)).size / 1024).toFixed(0)} KB`);
}
