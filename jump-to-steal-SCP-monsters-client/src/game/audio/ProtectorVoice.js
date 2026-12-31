// The guardians' voices, in their own language. Steal a box and its guardian roars at you, keeps
// growling at you while it chases you, laughs when it catches you and grumbles when you get away.
// No human speech: every line is turned word by word into monster words (the same word is always the
// same monster word in the mouth of the same guardian, so it is a real language), and they are growled
// live by one small Web Audio "throat": torn vocal cords, a mouth of three moving formants, breath and
// spit. Each guardian has its own throat (THROATS). The bubble over its head shows its words, with what
// they mean under them (see CountryGuardian.shout), so the player always understands.

const LINES = {
  steal: ['Stop! Thief!', 'Hey! That box is mine!', 'Stop right there, thief!', 'Thief! Give that back!', 'Hey you! Drop that box!'],
  chase: ['Come back here!', "You can't outrun me!", 'Stop, thief!', "I'm right behind you!", 'Drop the box!', 'Nobody steals from {c}!', 'Get back here, thief!', "You won't get away!"],
  caught: ['Gotcha!', 'Caught you, thief!', 'Not so fast!', 'Ha! That box stays with me!'],
  escaped: ['Grr! Next time, thief!', 'You got lucky!', "I'll get you next time!"],
};

// f: pitch of the cords (Hz); size: the mouth (smaller number = bigger, darker mouth); rasp: how fast the
// voice tears (Hz); tear: how deeply; pace: speed; breath: hiss; wob: the mouth wobbling [Hz, how much];
// crowd: how far apart its voices are (several throats at once); on: the sounds its words start with
const THROATS = [
  { f: 92, size: 0.92, rasp: 24, tear: 0.6, pace: 1.1, breath: 0.25, wob: [9, 0.28], crowd: 0.012, on: ['bl', 'g', 'gl', 'w', 'bl'] },         // SCP-999: bubbling slime
  { f: 118, size: 1, rasp: 43, tear: 0.7, pace: 1.15, breath: 0.35, wob: [5, 0.1], crowd: 0.06, on: ['z', 'k', 'zr', 'x', 'v'] },            // SCP-636: a buzzing eye
  { f: 78, size: 0.84, rasp: 29, tear: 0.7, pace: 1, breath: 0.3, wob: [3, 0.06], crowd: 0.02, on: ['g', 'k', 'gr', 'd', 'kr'] },            // The Handful
  { f: 66, size: 0.74, rasp: 22, tear: 0.65, pace: 0.86, breath: 0.45, wob: [2, 0.05], crowd: 0.015, on: ['h', 'm', 'gr', 'v', 'hr'] },      // Masked Giant: hollow
  { f: 84, size: 0.86, rasp: 31, tear: 0.7, pace: 1.05, breath: 0.3, wob: [4, 0.08], crowd: 0.09, on: ['j', 'k', 'r', 'kr', 'z'] },          // Two-Neck Jack: two voices
  { f: 74, size: 0.8, rasp: 19, tear: 0.85, pace: 1, breath: 0.6, wob: [3, 0.06], crowd: 0.02, on: ['hr', 'g', 'kh', 'r', 'gr'] },           // Boar King: snorting
  { f: 70, size: 0.78, rasp: 25, tear: 0.65, pace: 0.92, breath: 0.4, wob: [7, 0.24], crowd: 0.03, on: ['gl', 'v', 'th', 'bl', 'kr'] },      // Kraken Man: under water
  { f: 64, size: 0.76, rasp: 36, tear: 0.8, pace: 0.92, breath: 0.75, wob: [3, 0.06], crowd: 0.02, on: ['f', 'v', 'kh', 'r', 'vr'] },        // The Furnace: roaring fire
  { f: 80, size: 0.82, rasp: 28, tear: 0.8, pace: 1.05, breath: 0.4, wob: [6, 0.16], crowd: 0.07, on: ['r', 'gr', 'y', 'k', 'z'] },          // Beast Medley
  { f: 54, size: 0.68, rasp: 21, tear: 0.8, pace: 0.82, breath: 0.5, wob: [2, 0.05], crowd: 0.1, on: ['g', 'kr', 'dr', 'v', 'gr'] },         // Hundred-Hand Overlord: a crowd
];
// the mouth for each vowel: its first two formants (Hz, for a mouth of size 1)
const VOWELS = [['a', 780, 1280], ['o', 540, 940], ['u', 390, 820], ['aa', 860, 1450], ['e', 580, 1720], ['or', 500, 1080]];
const ENDS = ['r', 'gh', 'rr', 'k', 'kh', ''];
const MAX_SYLLABLES = 7;

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return (h ^ (h >>> 15)) >>> 0; };

export class ProtectorVoice {
  constructor(audio) {
    this.audio = audio;
    this.lastLine = {};
    this.until = 0;       // when it has finished talking (the sound clock)
    this.now = null;      // what is sounding: { gain, sources }
  }

  // a line of the kind ('steal' | 'chase' | 'caught' | 'escaped'), never the same one twice in a row
  line(kind, name = '') {
    const list = LINES[kind] || LINES.chase;
    let i = Math.floor(Math.random() * list.length);
    if (list.length > 1 && i === this.lastLine[kind]) i = (i + 1) % list.length;
    this.lastLine[kind] = i;
    return list[i].replace('{c}', name || 'me');
  }

  // the line in the language of the guardian of this stage (1..10): its syllables and how it is written
  translate(text, stage = 1) {
    const T = THROATS[(stage - 1) % THROATS.length] || THROATS[0], syllables = [], written = [];
    for (const word of text.toLowerCase().replace(/'/g, '').match(/[a-z0-9]+/g) || []) {
      if (syllables.length >= MAX_SYLLABLES) break;
      const n = Math.min(word.length > 4 ? 2 : 1, MAX_SYLLABLES - syllables.length);
      let out = '';
      for (let k = 0; k < n; k++) {
        const h = hash(`${word}${k}/${stage}`), on = T.on[h % T.on.length], vowel = VOWELS[(h >>> 5) % VOWELS.length], end = k === n - 1 ? ENDS[(h >>> 11) % ENDS.length] : '';
        syllables.push({ on, vowel, end, last: k === n - 1 });
        out += on + vowel[0] + end;
      }
      written.push(out);
    }
    return { syllables, written: `${written.join(' ').toUpperCase()}!` };
  }

  // kind: how it is said (a steal is roared, a catch ends in a laugh, an escape sinks into a grumble)
  // urgent: cuts off what is being said; otherwise skipped while still talking
  // pan: where it stands, -1 (left) .. 1 (right)
  say(text, { urgent = false, stage = 1, kind = 'chase', pan = 0 } = {}) {
    const a = this.audio, ctx = a?.ctx;
    if (!text || !a?.ready || a.paused || a.master <= 0.01) return;
    if (ctx.currentTime < this.until) { if (!urgent) return; this.stop(); }
    const T = THROATS[(stage - 1) % THROATS.length] || THROATS[0];
    const { syllables } = this.translate(text, stage);
    if (kind === 'caught') for (let i = 0; i < 4; i++) syllables.push({ on: 'h', vowel: VOWELS[i % 2 ? 0 : 3], end: '', laugh: i + 1 });

    // --- the throat
    const nodes = [], gain = (v) => { const g = ctx.createGain(); g.gain.value = v; nodes.push(g); return g; };
    const osc = (type, f) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; sources.push(o); nodes.push(o); return o; };
    const sources = [];
    const cords = gain(1), tear = gain(1 - T.tear / 2), mouth = gain(1), env = gain(0), out = gain(1);
    const strings = [osc('sawtooth', T.f), osc('sawtooth', T.f), osc('square', T.f / 2)];
    [0.5, 0.42, 0.34].forEach((v, i) => strings[i].connect(gain(v)).connect(cords));
    strings[1].detune.value = 1200 * Math.log2(1 + T.crowd);
    // (the cords tear: the voice is cut on and off some thirty times a second, never quite evenly)
    const rasp = osc('triangle', T.rasp), depth = gain(T.tear / 2), uneven = osc('sine', 7.3), by = gain(T.rasp * 0.22), shake = gain(T.f * 0.1);
    uneven.connect(by).connect(rasp.frequency);
    rasp.connect(depth).connect(tear.gain);
    rasp.connect(shake);
    for (const o of strings) shake.connect(o.frequency);
    // breath and spit
    const hiss = ctx.createBufferSource(), breath = gain(0);
    hiss.buffer = a.noiseBuffer; hiss.loop = true; sources.push(hiss); nodes.push(hiss);
    hiss.connect(breath);
    cords.connect(tear).connect(mouth);
    breath.connect(mouth);
    // the mouth, then torn once more
    const shaper = ctx.createWaveShaper(), curve = new Float32Array(257);
    for (let i = 0; i < 257; i++) curve[i] = Math.tanh((i / 128 - 1) * 3.2);
    shaper.curve = curve; nodes.push(shaper);
    const wobble = osc('sine', T.wob[0]);
    const formants = [[700, 5, 1.5], [1200, 7, 1.25], [2500 * T.size, 5, 0.6]].map(([f, q, v], i) => {
      const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; nodes.push(b);
      mouth.connect(b).connect(gain(v)).connect(shaper);
      if (i < 2) wobble.connect(gain(f * T.wob[1])).connect(b.frequency);
      return b;
    });
    const chest = ctx.createBiquadFilter(); chest.type = 'lowpass'; chest.frequency.value = 260; nodes.push(chest);
    mouth.connect(chest).connect(gain(0.5)).connect(shaper);
    shaper.connect(env).connect(out);
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, pan)); nodes.push(p); out.connect(p).connect(a.sfx); } else out.connect(a.sfx);
    out.connect(gain(0.35)).connect(a.caveIn);

    // --- the words
    const t0 = ctx.currentTime + (kind === 'steal' ? 0.3 : 0.02), n = syllables.length, loud = kind === 'escaped' ? 0.42 : kind === 'chase' ? 0.5 : 0.66;
    let t = t0;
    env.gain.setValueAtTime(0, ctx.currentTime);
    syllables.forEach((s, i) => {
      const final = i === n - 1 && !s.laugh, k = i / Math.max(1, n - 1);
      const len = (s.laugh ? 0.13 : (0.15 + (s.vowel[0].length > 1 ? 0.05 : 0) + (final ? 0.26 : 0)) / T.pace) * (0.92 + Math.random() * 0.16);
      const hard = /^[gkdjb]/.test(s.on), hissy = /^[vzfhxt]/.test(s.on), rolled = s.on.includes('r') || s.end.includes('r');
      // how the pitch goes: a steal climbs to a roar, a grumble sinks, a laugh steps down
      const lift = s.laugh ? 1.5 - s.laugh * 0.13 : kind === 'steal' ? 1.1 + k * 0.4 : kind === 'escaped' ? 1.05 - k * 0.3 : 1 + 0.18 * Math.sin(i * 2.1);
      const p0 = T.f * lift * 1.18, p1 = T.f * lift * (final ? 0.68 : 0.92);
      strings.forEach((o, j) => { const m = j === 2 ? 0.5 : 1; o.frequency.setValueAtTime(p0 * m, t); o.frequency.exponentialRampToValueAtTime(p1 * m, t + len); });
      // (the mouth opens into the vowel and closes after it)
      formants.slice(0, 2).forEach((b, j) => {
        const f = s.vowel[j + 1] * T.size;
        b.frequency.setValueAtTime(f * (hard ? 0.6 : 0.78), t);
        b.frequency.exponentialRampToValueAtTime(f, t + len * 0.35);
        b.frequency.exponentialRampToValueAtTime(f * 0.7, t + len);
      });
      // a throaty burst for a hard start, a hiss for a soft one, then only its own breath
      const h = T.breath * 0.5, spit = hard ? 1.5 : hissy ? 1.1 : h;
      breath.gain.setValueAtTime(spit, t);
      breath.gain.setTargetAtTime(h, t + (hard ? 0.012 : 0.045), 0.015);
      if (s.end.includes('h') || s.end === 'k') breath.gain.setTargetAtTime(1.3, t + len * 0.72, 0.012);
      depth.gain.setTargetAtTime(T.tear / 2 * (rolled ? 1.25 : 0.9), t, 0.02);
      env.gain.setTargetAtTime(loud * (s.laugh ? 1.05 - s.laugh * 0.1 : 1), t, hard ? 0.006 : 0.018);
      const gap = s.last || s.laugh ? 0.045 : 0.018;
      env.gain.setTargetAtTime(0, t + len * (final ? 0.6 : 0.85), final ? 0.075 : 0.014);
      t += len + gap;
    });
    const end = t + 0.25;
    for (const o of sources) { o.start(t0 - 0.01); o.stop(end); }
    const mine = this.now = { out, sources };
    sources[0].onended = () => { for (const x of nodes) x.disconnect(); if (this.now === mine) this.now = null; };
    this.until = end - 0.2;
    a.hush(end - ctx.currentTime - 0.3);
  }

  stop() {
    const v = this.now, ctx = this.audio?.ctx;
    this.now = null;
    this.until = 0;
    if (!v || !ctx) return;
    try {
      v.out.gain.setTargetAtTime(0, ctx.currentTime, 0.012);
      for (const o of v.sources) o.stop(ctx.currentTime + 0.08);
    } catch {}
  }

  dispose() { this.stop(); }
}
