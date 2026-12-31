// The background music: the game's own two tunes, made by tools/makeMusic.mjs (the notes are there):
// "Monster Heist" (fast and sneaky) normally, "Containment Breach" (faster still) while a guardian is after you. They are finished
// sound files, so playing them costs a phone next to nothing. Switching fades one out and the other
// in; the main theme then carries on from where it was. Each repeats without a gap: its file has a bit
// of the tune before its start and after its end, and the middle is looped (exactly `length` long).

const BASE = import.meta.env.BASE_URL || './';
const SONGS = {
  lobby: { file: 'audio/monster-heist.mp3', length: 64 },
  chase: { file: 'audio/breach.mp3', length: 21.33333 },
};
const LEAD_IN = 0.48;       // where the tune starts in its file
const LOOP_FROM = 0.3;
const FADE_OUT = 0.9;       // seconds, when the tune changes
const FADE_IN = 0.7;
const TRY_AGAIN_MS = 15_000;

export class MusicPlayer {
  constructor(audio) {
    this.audio = audio;
    this.key = 'lobby';
    this.at = {};           // song -> where to carry on in it (seconds)
    this.playing = null;    // { key, src, gain, from, when }
  }

  // called once sound is allowed (the first tap or key)
  start() {
    if (this.started || !this.audio.ctx) return;
    this.started = true;
    this.load('lobby');
    this.later = setTimeout(() => this.load('chase'), 6000);   // (after the game has settled)
  }

  async load(key) {
    const s = SONGS[key];
    if (s.buffer || s.loading || this.stopped) return;
    s.loading = true;
    try {
      const res = await fetch(BASE + s.file);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      s.buffer = await this.audio.ctx.decodeAudioData(await res.arrayBuffer());
    } catch (err) {
      if (this.stopped) return;
      console.warn('[music]', s.file, err?.message || err);
      setTimeout(() => this.load(key), TRY_AGAIN_MS);
    } finally {
      s.loading = false;
    }
    if (key === this.key) this.play();
  }

  // 'lobby' or 'chase'
  setSong(key) {
    if (!SONGS[key] || key === this.key) return;
    this.key = key;
    if (!this.started) return;
    if (SONGS[key].buffer) this.play(); else this.load(key);
  }

  play() {
    const s = SONGS[this.key], ctx = this.audio.ctx;
    if (this.stopped || !s.buffer || this.playing?.key === this.key) return;
    const now = ctx.currentTime, old = this.playing;
    if (old) {
      // (the main theme is taken up again where it stopped; the chase always starts at its top)
      if (old.key === 'lobby') this.at.lobby = LOOP_FROM + ((old.from - LOOP_FROM + now - old.when) % SONGS.lobby.length);
      old.gain.gain.cancelScheduledValues(now);
      old.gain.gain.setTargetAtTime(0, now, FADE_OUT / 4);
      old.src.stop(now + FADE_OUT + 0.3);
    }
    const src = ctx.createBufferSource(), gain = ctx.createGain(), from = this.at[this.key] ?? LEAD_IN;
    src.buffer = s.buffer;
    src.loop = true;
    src.loopStart = LOOP_FROM;
    src.loopEnd = LOOP_FROM + s.length;
    gain.gain.setValueAtTime(old ? 0 : 1, now);
    if (old) gain.gain.setTargetAtTime(1, now + 0.1, FADE_IN / 4);
    src.connect(gain).connect(this.audio.music);
    src.start(now, from);
    this.playing = { key: this.key, src, gain, from, when: now };
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.later);
    try { this.playing?.src.stop(); } catch {}
    this.playing = null;
  }
}
