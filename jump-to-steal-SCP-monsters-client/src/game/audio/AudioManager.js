// All the game's sound, with the Web Audio API: the sound effects are made live here (no files), the
// background music in MusicPlayer (its tunes are files). Volumes follow Boxity's synced settings (master_volume,
// music_volume, the profile card's speaker), and everything goes quiet during an ad break.
// Browsers only allow sound after the player touches the page, so it starts on the first input.

const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.master = 1;
    this.musicLevel = 1;
    this.unlocked = false;
    const unlock = () => {
      this.start();
      if (this.ctx?.state === 'running') {
        window.removeEventListener('pointerdown', unlock, true);
        window.removeEventListener('keydown', unlock, true);
      }
    };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
    // every button (and tab, link, toggle...) in the UI makes a drop of water: see click
    this.onButton = (e) => {
      const el = e.target.closest?.('button, [role="button"], [role="tab"], a[href], summary, select, input[type="checkbox"], input[type="radio"], input[type="range"]');
      if (!el || el.disabled) return;
      if (this.ready) this.click();
      else this.ctx?.resume().then(() => this.click()).catch(() => {});   // (the very first press: sound is only just allowed)
    };
    window.addEventListener('pointerdown', this.onButton, true);
  }

  start() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.out = this.ctx.createGain();            // master volume
      // (many sounds at once never crackle: the loudest moments are held down a little)
      this.limit = this.ctx.createDynamicsCompressor();
      this.limit.threshold.value = -9;
      this.limit.knee.value = 6;
      this.limit.ratio.value = 8;
      this.limit.attack.value = 0.003;
      this.limit.release.value = 0.16;
      this.out.connect(this.limit).connect(this.ctx.destination);
      this.sfx = this.ctx.createGain();            // sound effects
      this.sfx.gain.value = 0.8;
      this.sfx.connect(this.out);
      // an echoing cave for the clicks and chimes (tone's wet: how much of it)
      const len = Math.round(this.ctx.sampleRate * 0.9), ir = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < len; i++) { l += 0.5 * ((Math.random() * 2 - 1) - l); d[i] = l * (1 - i / len) ** 3.2; } }
      this.cave = this.ctx.createConvolver();
      this.cave.buffer = ir;
      this.caveIn = this.ctx.createGain();
      this.caveIn.connect(this.cave).connect(this.sfx);
      this.music = this.ctx.createGain();          // music bus (MusicPlayer plays into it)
      this.dip = this.ctx.createGain();            // (the music steps back for a moment: see hush)
      this.music.connect(this.dip).connect(this.out);
      const n = this.ctx.sampleRate;
      this.noiseBuffer = this.ctx.createBuffer(1, n, n); // one second of white noise, reused
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
      this.gold = this.makeCoin();
      this.applyVolumes();
      this.onStart?.();
    }
    if (this.ctx.state === 'suspended' && !this.paused) this.ctx.resume().catch(() => {});
    this.unlocked = true;
  }

  // Boxity settings are strings "0".."100"
  setVolumes(settings) {
    this.master = Math.max(0, Math.min(1, Number(settings.master_volume ?? 80) / 100));
    this.musicLevel = Math.max(0, Math.min(1, Number(settings.music_volume ?? 80) / 100));
    this.applyVolumes();
  }

  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.out.gain.setTargetAtTime(this.master, t, 0.05);
    this.music.gain.setTargetAtTime(this.musicLevel * 0.42, t, 0.05);
  }

  // the music steps back for this many seconds, so an upgrade's coins are heard
  hush(seconds) {
    if (!this.dip) return;
    const g = this.dip.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0.35, t, 0.03);
    g.setTargetAtTime(1, t + seconds, 0.25);
  }

  // ad breaks: silence everything until they end
  setPaused(paused) {
    this.paused = paused;
    if (!this.ctx) return;
    if (paused) this.ctx.suspend().catch(() => {});
    else this.ctx.resume().catch(() => {});
  }

  get ready() { return !!this.ctx && this.ctx.state === 'running'; }

  // ---------------------------------------------------------------- building blocks

  // a tone gliding from f to f2 with a quick attack and a decay
  tone(f, dur, { type = 'sine', vol = 0.3, f2 = f, at = 0, attack = 0.005, out = this.sfx, curve = 'exp', wet = 0 } = {}) {
    if (!this.ready) return;
    const t = this.ctx.currentTime + at;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2 !== f) {
      if (curve === 'exp') o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + dur);
      else o.frequency.linearRampToValueAtTime(f2, t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    if (wet && this.caveIn) { const w = this.ctx.createGain(); w.gain.value = wet; g.connect(w).connect(this.caveIn); }
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  // filtered noise: crunches, whooshes, crashes
  noise(dur, { vol = 0.3, type = 'bandpass', freq = 1000, freq2 = freq, q = 1, at = 0, attack = 0.003, out = this.sfx } = {}) {
    if (!this.ready) return;
    const t = this.ctx.currentTime + at;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, t);
    if (freq2 !== freq) filter.frequency.exponentialRampToValueAtTime(Math.max(20, freq2), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(out);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  // ---------------------------------------------------------------- the game's sounds

  // Every button: a drop of water falling into a still pool in a cave. The tick of it touching the water,
  // the bubble it traps singing upwards ("bloop"), and a smaller drop thrown up by it falling back in.
  // It starts at once, so a button still feels quick. Never twice quite the same.
  click() {
    if (!this.ready) return;
    const k = 0.88 + Math.random() * 0.28, second = 0.085 + Math.random() * 0.03;
    this.noise(0.012, { type: 'highpass', freq: 3800, vol: 0.12, attack: 0.001 });
    this.drip(0, 440 * k, 1350 * k, 0.085, 0.52, 0.034);
    this.drip(second, 900 * k, 2100 * k, 0.05, 0.24, 0.018);
    this.drip(second + 0.075, 1350 * k, 2700 * k, 0.035, 0.1, 0.012);
  }

  // one bubble under water: its pitch climbs from f to f2 in `rise` seconds while it rings away (fade)
  drip(at, f, f2, rise, vol, fade) {
    const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain(), w = this.ctx.createGain();
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + rise);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.setTargetAtTime(vol * 0.75, t + 0.004, rise * 0.4);
    g.gain.setTargetAtTime(0, t + rise * 0.7, fade);
    w.gain.value = 0.7;
    o.connect(g).connect(this.sfx);
    g.connect(w).connect(this.caveIn);
    o.start(t);
    o.stop(t + rise + fade * 7);
  }

  // a place to the left or the right (p: -1 .. 1) that sounds can be sent to; gone after a while
  side(p, seconds = 6) {
    if (!this.ctx.createStereoPanner) return this.sfx;
    const s = this.ctx.createStereoPanner();
    s.pan.value = p;
    s.connect(this.sfx);
    setTimeout(() => s.disconnect(), seconds * 1000);
    return s;
  }

  // a ghost's "ooo": a trembling voice gliding from f to f2
  moan(f, f2, dur, { vol = 0.12, at = 0, out = this.sfx, wet = 1 } = {}) {
    const t = this.ctx.currentTime + at, g = this.ctx.createGain(), shake = this.ctx.createOscillator(), w = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.35);
    g.gain.linearRampToValueAtTime(0, t + dur);
    shake.frequency.value = 4.8;
    w.gain.value = wet;
    g.connect(out);
    g.connect(w).connect(this.caveIn);
    for (const [r, v] of [[1, 1], [2, 0.3], [3.01, 0.1]]) {
      const o = this.ctx.createOscillator(), a = this.ctx.createGain(), d = this.ctx.createGain();
      o.frequency.setValueAtTime(f * r, t);
      o.frequency.exponentialRampToValueAtTime(f2 * r, t + dur);
      a.gain.value = v;
      d.gain.value = f * r * 0.014;
      shake.connect(d).connect(o.frequency);
      o.connect(a).connect(g);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
    shake.start(t);
    shake.stop(t + dur + 0.05);
  }

  // The game's own horror: now and then something stirs, somewhere to the left or the right. A door
  // creaks, a voice whispers, a child's music box laughs, a ghost sighs, or three slow knocks.
  // Quiet, and never the same one twice running.
  haunt(which) {
    if (!this.ready) return;
    const n = which ?? (this.lastHaunt = ((this.lastHaunt ?? Math.floor(Math.random() * 5)) + 1 + Math.floor(Math.random() * 4)) % 5);
    const p = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.4), out = this.side(p), k = 0.92 + Math.random() * 0.16;
    if (n === 0) {            // the door: dry little cracks, slower and slower
      let t = 0;
      for (let i = 0; i < 26; i++) {
        this.noise(0.03, { type: 'bandpass', freq: (560 + 260 * Math.sin(i * 0.25)) * k, q: 9, vol: 4, attack: 0.001, at: t, out });
        t += 0.022 + (i / 26) ** 2 * 0.09;
      }
    } else if (n === 1) {     // the whisper: breath shaped by a mouth
      for (let i = 0, t = 0; i < 6; i++) {
        const d = 0.1 + Math.random() * 0.16, f = [900, 1900, 1300, 2600, 1100, 700][i] * k;
        this.noise(d, { type: 'bandpass', freq: f, freq2: f * (0.7 + Math.random() * 0.5), q: 4, vol: 0.85, attack: d * 0.4, at: t, out });
        this.noise(0.05, { type: 'highpass', freq: 5200, vol: 0.12, attack: 0.02, at: t + d * 0.7, out });
        t += d + 0.03 + Math.random() * 0.06;
      }
    } else if (n === 2) {     // the box laughing: "ha ha ha ha", going down crookedly
      [86, 85, 82, 80, 77, 74].forEach((m, i) => {
        this.tone(midiHz(m) * k, 0.3, { vol: 0.1, attack: 0.002, at: i * (0.13 + i * 0.012), out, wet: 1 });
        this.tone(midiHz(m) * 2.756 * k, 0.08, { vol: 0.025, attack: 0.001, at: i * (0.13 + i * 0.012), out, wet: 1 });
      });
    } else if (n === 3) {     // the sigh
      this.moan(392 * k, 294 * k, 2.2, { vol: 0.1, out });
      this.moan(415 * k, 311 * k, 2, { vol: 0.05, at: 0.25, out });
    } else {                  // the knocks
      [0, 0.55, 1.1].forEach((at) => {
        this.tone(150 * k, 0.16, { f2: 70, vol: 0.4, attack: 0.002, at, out, wet: 0.9 });
        this.noise(0.03, { type: 'bandpass', freq: 900 * k, q: 1.5, vol: 0.3, attack: 0.001, at, out });
      });
    }
  }

  // a growl: a low, rough voice (a sawtooth shaken fast by a second oscillator, so it rasps), from
  // pitch f to f2, through a dark filter, with a breathy hiss on top
  growl(f, f2, dur, { vol = 0.3, rasp = 32, depth = 0.35, at = 0, bright = 900 } = {}) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = rasp;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = f * depth;
    lfo.connect(lfoGain).connect(o.frequency);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(bright, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, bright * 0.4), t + dur);
    filter.Q.value = 3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.06, dur * 0.2));
    g.gain.setValueAtTime(vol, t + dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(filter).connect(g).connect(this.sfx);
    for (const n of [o, lfo]) { n.start(t); n.stop(t + dur + 0.05); }
    this.noise(dur * 0.8, { type: 'bandpass', freq: bright * 1.3, freq2: bright * 0.6, q: 0.8, vol: vol * 0.25, at });
  }

  // swinging the bat: a short airy swish
  swing(level = 1) {
    if (level <= 0.03) return;
    const k = 0.9 + Math.random() * 0.2;
    this.noise(0.2, { type: 'bandpass', freq: 600 * k, freq2: 2600 * k, q: 2.5, vol: 0.22 * level, attack: 0.04 });
  }

  // a guardian waking up and coming for you: a deep roar that swells and falls
  roar(level = 1) {
    if (level <= 0.03) return;
    const k = 0.85 + Math.random() * 0.25;
    this.growl(85 * k, 140 * k, 0.35, { vol: 0.3 * level, rasp: 30, depth: 0.45, bright: 700 });
    this.growl(140 * k, 60 * k, 0.9, { vol: 0.34 * level, rasp: 27, depth: 0.5, bright: 1100, at: 0.3 });
    // a long rumbling tail under it, so the roar fills the whole wind-up before the charge
    this.growl(60 * k, 45 * k, 1.1, { vol: 0.26 * level, rasp: 20, depth: 0.55, bright: 500, at: 0.45 });
    this.noise(1.2, { type: 'lowpass', freq: 380, freq2: 120, vol: 0.18 * level, at: 0.2, attack: 0.15 });
  }

  // a teleport: you dissolve with a rising magic shimmer and land with a soft bell
  teleport() {
    this.noise(0.5, { type: 'bandpass', freq: 400, freq2: 5000, q: 3, vol: 0.16, attack: 0.08 });
    this.tone(260, 0.45, { type: 'triangle', f2: 1560, vol: 0.12, attack: 0.03 });
    this.tone(390, 0.45, { type: 'sine', f2: 2340, vol: 0.07, attack: 0.03, at: 0.03 });
    [76, 83, 88, 95].forEach((m, i) => this.tone(midiHz(m), 0.35, { type: 'sine', vol: 0.06, at: 0.42 + i * 0.05 }));
    this.tone(midiHz(64), 0.8, { type: 'sine', vol: 0.12, at: 0.45 });
    this.tone(midiHz(76), 0.8, { type: 'triangle', vol: 0.05, at: 0.45 });
  }

  // got away from a protector with the box still in your hands: a short winning run of notes
  escape() {
    [67, 71, 74, 79].forEach((m, i) => this.tone(midiHz(m), 0.16, { type: 'square', vol: 0.11, at: i * 0.07 }));
    this.tone(midiHz(83), 0.5, { type: 'triangle', vol: 0.24, at: 0.28 });
    this.tone(midiHz(79), 0.5, { type: 'sine', vol: 0.16, at: 0.28 });
  }

  // your box knocked out of your hands: a falling "bwomp" and the thud of it on the ground
  loseEgg() {
    this.tone(520, 0.3, { type: 'triangle', f2: 160, vol: 0.18 });
    this.tone(110, 0.18, { f2: 50, vol: 0.4, at: 0.25 });
    this.noise(0.08, { type: 'lowpass', freq: 600, vol: 0.2, at: 0.25 });
  }

  // grabbing a box: a bright little rising sparkle
  pickup() {
    [784, 988, 1319].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', vol: 0.18, at: i * 0.06 }));
    this.tone(2637, 0.22, { vol: 0.05, at: 0.18 });
  }

  // a box set down in your frame: a soft pop
  plop() {
    this.tone(520, 0.14, { f2: 240, vol: 0.32 });
    this.noise(0.05, { type: 'highpass', freq: 3000, vol: 0.06 });
  }

  // a box opening: a happy little fanfare with sparkles
  hatch() {
    [72, 76, 79, 84].forEach((m, i) => this.tone(midiHz(m), 0.22, { type: 'triangle', vol: 0.2, at: i * 0.09 }));
    [72, 76, 79].forEach((m) => this.tone(midiHz(m + 12), 0.7, { type: 'sine', vol: 0.08, at: 0.38 }));
    for (let i = 0; i < 5; i++) this.tone(2000 + Math.random() * 2000, 0.12, { vol: 0.04, at: 0.4 + i * 0.07 });
  }

  // a protector has started after you: high strings shriek three times in a bunch of notes that hurt each
  // other, over a deep blow
  alert() {
    if (!this.ready) return;
    this.tone(82, 0.7, { f2: 34, vol: 0.45, attack: 0.003, wet: 0.3 });
    [0, 0.15, 0.3].forEach((at, i) => {
      for (const m of [86, 87, 92]) this.tone(midiHz(m + i), i === 2 ? 0.5 : 0.13, { type: 'sawtooth', f2: midiHz(m + i + 0.6), vol: 0.045, attack: 0.006, at, wet: 0.7 });
      this.noise(0.09, { type: 'bandpass', freq: 3600, q: 3, vol: 0.09, at });
    });
  }

  // One gold coin landing on others, worked out once and then only played (so a shower of them costs a
  // weak phone nothing): a bright metal ring (its overtones are not in tune with each other: that is what
  // makes metal sound like metal), touching twice.
  makeCoin() {
    const sr = this.ctx.sampleRate, n = Math.round(sr * 0.5), b = this.ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
    const ring = [[1568, 0.3, 11], [3150, 1, 13], [4630, 0.75, 17], [6580, 0.4, 26], [8900, 0.2, 40]];
    let top = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, t2 = t - 0.036;
      let v = (Math.random() - 0.5) * 1.4 * Math.exp(-t * 420);
      for (const [f, a, k] of ring) { v += a * Math.sin(6.2832 * f * t) * Math.exp(-t * k); if (t2 > 0) v += a * 0.55 * Math.sin(6.2832 * f * 1.06 * t2) * Math.exp(-t2 * k * 1.5); }
      d[i] = v * Math.min(1, t / 0.0006) * Math.min(1, (n - i) / (sr * 0.03));
      top = Math.max(top, Math.abs(d[i]));
    }
    for (let i = 0; i < n; i++) d[i] /= top;
    return b;
  }

  // k: pitch
  coinHit(at = 0, k = 1, vol = 1, wet = 0.25) {
    if (!this.ready) return;
    const t = this.ctx.currentTime + at, src = this.ctx.createBufferSource(), g = this.ctx.createGain(), w = this.ctx.createGain();
    src.buffer = this.gold;
    src.playbackRate.value = k;
    g.gain.value = 0.2 * vol;
    w.gain.value = wet;
    src.connect(g).connect(this.sfx);
    g.connect(w).connect(this.caveIn);
    src.start(t);
  }

  // money: a coin or two dropping into your pocket (big: a handful)
  coin(big = false) {
    if (!this.ready) return;
    this.coinHit(0, 0.94);
    this.coinHit(0.075, 1.19, 1.1);
    if (big) [0.15, 0.2, 0.26].forEach((t, i) => this.coinHit(t, 1 + i * 0.12, 0.8));
  }

  // your little dog: two quick, high barks
  woof() {
    if (!this.ready) return;
    [0, 0.2].forEach((at, i) => {
      this.growl(430 + i * 50, 210, 0.13, { vol: 0.26, rasp: 55, depth: 0.12, bright: 2600, at });
      this.tone(620 + i * 60, 0.09, { type: 'triangle', f2: 280, vol: 0.16, attack: 0.004, at });
    });
  }

  // the time changing: a run of bells, rising into the day, sleigh bells into the snow, falling into
  // the night (in D minor, like the music)
  newTime(phase) {
    if (!this.ready) return;
    const run = { day: [74, 77, 81, 86], snow: [86, 89, 88, 93, 89, 98], night: [86, 81, 80, 74] }[phase];
    run.forEach((m, i) => {
      const at = i * (phase === 'snow' ? 0.11 : 0.16);
      this.tone(midiHz(m), 1.1, { vol: 0.13, attack: 0.002, at, wet: 0.8 });
      this.tone(midiHz(m) * 2.756, 0.3, { vol: 0.03, attack: 0.001, at, wet: 0.8 });
    });
    if (phase === 'snow') for (let i = 0; i < 8; i++) this.noise(0.09, { type: 'bandpass', freq: 7200, q: 6, vol: i % 2 ? 0.1 : 0.18, at: i * 0.11 });
  }

  // something did not work (not enough cash...)
  error() {
    this.tone(196, 0.12, { type: 'square', vol: 0.1 });
    this.tone(165, 0.16, { type: 'square', vol: 0.1, at: 0.13 });
  }

  jump() {
    this.tone(280, 0.16, { f2: 640, vol: 0.12 });
  }

  // a popup opening: something rising up out of the dark (softly, under the button's drop of water)
  pop() {
    this.tone(196, 0.16, { type: 'triangle', f2: 415, vol: 0.2, attack: 0.02, wet: 0.6 });
    this.noise(0.18, { type: 'bandpass', freq: 500, freq2: 1900, q: 3, vol: 0.13, attack: 0.1 });
  }

  // A guardian smashing the ground: a deep boom like thunder close by, a crack splitting the
  // ground, a long rumble rolling away, and the bits of ground falling back down after it
  // (debris). k: how big (the guardian's size), 1 for the first stage.
  slam(k = 1) {
    if (!this.ready) return;
    const v = Math.min(1, 0.55 + k * 0.15);
    this.tone(70 / Math.sqrt(k), 0.9, { f2: 28, vol: 0.55 * v, attack: 0.004 });            // the boom
    this.tone(140 / Math.sqrt(k), 0.35, { type: 'triangle', f2: 45, vol: 0.25 * v, attack: 0.002 });
    this.noise(0.18, { type: 'highpass', freq: 2400, freq2: 700, vol: 0.32 * v, attack: 0.001 });  // the crack
    this.noise(0.06, { type: 'bandpass', freq: 3200, q: 2, vol: 0.18 * v, at: 0.03 });
    this.noise(1.8, { type: 'lowpass', freq: 420, freq2: 60, vol: 0.4 * v, attack: 0.05 });          // the rumble
    this.noise(1.2, { type: 'lowpass', freq: 160, freq2: 40, vol: 0.35 * v, attack: 0.2, at: 0.25 }); // thunder rolling away
    this.debris(0.25, Math.round(6 + k * 3), v);
  }

  // bits of rock and earth falling back and hitting the ground: short, dry clacks one after another
  debris(at = 0, n = 8, v = 1) {
    if (!this.ready) return;
    for (let i = 0; i < n; i++) {
      const when = at + i * (0.05 + Math.random() * 0.09) + Math.random() * 0.03;
      const f = 900 + Math.random() * 1800;
      this.noise(0.04 + Math.random() * 0.03, { type: 'bandpass', freq: f, q: 3 + Math.random() * 3, vol: (0.12 + Math.random() * 0.1) * v * (1 - i / (n * 1.6)), at: when });
      this.tone(200 + Math.random() * 260, 0.05, { type: 'triangle', f2: 90, vol: 0.06 * v, at: when });
    }
  }

  // a guardian's kick landing: a heavy thump and a whoosh as you fly off
  kickHit() {
    if (!this.ready) return;
    this.tone(120, 0.25, { f2: 50, vol: 0.45, attack: 0.002 });
    this.noise(0.08, { type: 'bandpass', freq: 1400, q: 1.5, vol: 0.3 });
    this.noise(0.6, { type: 'bandpass', freq: 600, freq2: 2600, q: 1, vol: 0.18, at: 0.06 });
  }

  // An upgrade: gold coins being collected. They fly in one after another, faster and faster, every coin a
  // step higher (in D minor, the key of the music, so the two always fit), then a big "cha-ching!" and the
  // last few settling on the pile. big: more coins, a richer ching.
  upgrade(big = false) {
    if (!this.ready) return;
    // (several bought in one go: one full sound, a coin for each of the others)
    const now = this.ctx.currentTime;
    if (now - (this.upgradeAt ?? -9) < 0.35) { this.coin(); return; }
    this.upgradeAt = now;
    this.hush(big ? 1.7 : 1.2);
    const steps = big ? [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27, 29] : [0, 3, 7, 10, 12, 15, 19, 22, 24], n = steps.length;
    let t = 0;
    steps.forEach((s, i) => {
      const k = 0.56 * 2 ** (s / 12);
      this.coinHit(t, k, 1.5 + (i / n) * 0.5);
      if (i % 3 === 1) this.coinHit(t + 0.02, k * 1.19, 0.6);   // (two at once now and then)
      this.tone(midiHz(74 + s), 0.11, { type: 'triangle', vol: 0.13, attack: 0.002, at: t, wet: 0.3 });
      t += Math.max(0.045, 0.09 - i * 0.006);
    });
    t += 0.05;
    // cha-ching!
    this.coinHit(t, 0.84, 2.2, 0.5);
    this.coinHit(t + 0.085, 1.12, 2.6, 0.7);
    this.tone(midiHz(93), 0.1, { type: 'triangle', vol: 0.16, attack: 0.002, at: t, wet: 0.4 });
    for (const [m, v] of big ? [[98, 0.17], [93, 0.08], [89, 0.08], [86, 0.08]] : [[98, 0.17], [93, 0.06]]) this.tone(midiHz(m), big ? 1 : 0.7, { type: 'triangle', vol: v, attack: 0.002, at: t + 0.085, wet: 0.6 });
    // the pile settling
    for (let i = 0, at = t + 0.24; i < (big ? 7 : 4); i++) { this.coinHit(at, 0.8 + Math.random() * 0.5, 0.9 - i * 0.1, 0.5); at += 0.05 + i * 0.022 + Math.random() * 0.03; }
  }

  // Something was paid for: the coins are heard whatever it was. (Called as the cash goes; when the
  // purchase plays its own upgrade sound, that one is enough.)
  paid() {
    setTimeout(() => { if (this.ready && this.ctx.currentTime - (this.upgradeAt ?? -9) > 0.5) this.upgrade(); }, 60);
  }

  // the trampoline throwing you up: a springy "boing"
  boing() {
    if (!this.ready) return;
    const k = 0.94 + Math.random() * 0.12;
    this.tone(120 * k, 0.12, { f2: 70, vol: 0.28, attack: 0.002 });
    [0, 0.055, 0.105].forEach((at, i) => this.tone((190 + i * 60) * k, 0.13 - i * 0.02, { type: 'triangle', f2: (430 + i * 110) * k, vol: 0.16 - i * 0.045, at, wet: 0.15 }));
  }

  dispose() {
    window.removeEventListener('pointerdown', this.onButton, true);
    this.ctx?.close().catch(() => {});
  }
}

export { midiHz };
