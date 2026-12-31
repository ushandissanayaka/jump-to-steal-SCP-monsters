// The protectors' voices. Steal a box and its protector shouts at you ("Stop! Thief!"), keeps
// shouting while it chases you, crows when it catches you and grumbles when you get away. Spoken by
// the browser's own speech voice (Web Speech API: no sound files), low and gruff like a big guard,
// at the game's master volume. The same words float over the protector as a speech bubble (see
// CountryGuardian.shout), so they can be read with no voice too.

const LINES = {
  steal: ['Stop! Thief!', 'Hey! That box is mine!', 'Stop right there, thief!', 'Thief! Give that back!', 'Hey you! Drop that box!'],
  chase: ['Come back here!', "You can't outrun me!", 'Stop, thief!', "I'm right behind you!", 'Drop the box!', 'Nobody steals from {c}!', 'Get back here, thief!', "You won't get away!"],
  caught: ['Gotcha!', 'Caught you, thief!', 'Not so fast!', 'Ha! That box stays with me!'],
  escaped: ['Grr! Next time, thief!', 'You got lucky!', "I'll get you next time!"],
};
const MALE = /male|david|daniel|alex|fred|george|guy|mark|james|ryan|thomas|aaron|arthur/i;
const FEMALE = /female|zira|susan|samantha|victoria|karen|moira|tessa|fiona|hazel|libby|sonia|aria|jenny/i;

export class ProtectorVoice {
  constructor(audio) {
    this.audio = audio;
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis || null : null;
    this.lastLine = {};
    this.voice = null;
    this.pickVoice();
    this.onVoices = () => this.pickVoice();
    try { this.synth?.addEventListener?.('voiceschanged', this.onVoices); } catch {}
  }

  // an English voice, a man's where the browser has one (and a woman's, for the baddie)
  pickVoice() {
    let voices = [];
    try { voices = this.synth?.getVoices?.() || []; } catch {}
    const en = voices.filter((v) => /^en/i.test(v.lang));
    this.voice = en.find((v) => MALE.test(v.name) && !FEMALE.test(v.name)) || en.find((v) => !FEMALE.test(v.name)) || en[0] || null;
    this.womanVoice = en.find((v) => FEMALE.test(v.name)) || null;
  }

  // a line of the kind ('steal' | 'chase' | 'caught' | 'escaped'), never the same one twice in a row
  line(kind, country = '') {
    const list = LINES[kind] || LINES.chase;
    let i = Math.floor(Math.random() * list.length);
    if (list.length > 1 && i === this.lastLine[kind]) i = (i + 1) % list.length;
    this.lastLine[kind] = i;
    return list[i].replace('{c}', country || 'me');
  }

  // urgent: cuts off what is being said (a steal, a catch); otherwise skipped while still talking
  // woman: a woman's voice, not so deep
  say(text, { urgent = false, woman = false } = {}) {
    const s = this.synth;
    if (!s || !text || this.audio?.paused) return;
    const vol = Math.min(1, this.audio?.master ?? 1);
    if (vol <= 0.01) return;
    try {
      if (s.speaking || s.pending) { if (!urgent) return; s.cancel(); }
      const u = new SpeechSynthesisUtterance(text);
      const voice = (woman && this.womanVoice) || this.voice;
      if (voice) u.voice = voice;
      u.lang = voice?.lang || 'en-US';
      u.pitch = woman ? 1.15 : 0.5;    // (the men: low and gruff)
      u.rate = 1.12;    // quick: it is angry
      u.volume = vol;
      s.speak(u);
    } catch {}
  }

  stop() { try { this.synth?.cancel(); } catch {} }

  dispose() {
    this.stop();
    try { this.synth?.removeEventListener?.('voiceschanged', this.onVoices); } catch {}
  }
}
