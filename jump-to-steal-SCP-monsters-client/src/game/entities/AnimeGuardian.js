// The box protectors of the track's ten stages: ten anime baddies, each a woman with her own weapon, clothes
// and hair. Stage 1: AnimeBaddie.js, stage 2: AnimeReaper.js, stages 3 to 10: BaddieSquad.js. Our own
// characters, one to a stage, each bigger than the last (see LOOKS).
//
// Each works like every protector (a CountryGuardian underneath: roam / chase / return, catching a
// thief), only its body is a person who walks on the floor.

import { CountryGuardian } from './CountryGuardian.js';
import { BloxityAvatar } from './BloxityAvatar.js';
import { dressAnime } from './AnimeBody.js';
import { baddiePieces } from './AnimeBaddie.js';
import { reaperPieces } from './AnimeReaper.js';
import { kunoichiPieces, dragonPieces, sirenPieces, valkyriePieces, frostPieces, foxPieces, witchPieces, empressPieces } from './BaddieSquad.js';
import { makeBillboard, FONT_TITLE } from '../util/canvasText.js';
import { trackY } from '../util/trackHeight.js';

// ---------------------------------------------------------------- the ten protectors
//   size: times a normal player; colors: for her effects; baddie: what builds her pieces; hair: [colour,
//   darker locks, the tips]; tall: how far her horns or hat stand up over a plain head; mark: what is painted under her eye, mouth: how she smiles (see faceTexture)
const LOOKS = [
  { // the baddie of stage 1 (like the video): see AnimeBaddie.js. hair: [colour, darker locks, the tips]
    name: 'Violet Baddie', baddie: baddiePieces, size: 4.8, colors: ['#9a7aff', '#e4dcff'], skin: '#ffe0d4', eye: '#a03cff', hair: ['#4a35cc', '#35249e', '#9478ff'],
    white: '#f4f0ff', dark: '#2a2058', trim: '#8a5cff', gold: '#e8b84a',
  },
  { // the baddie of stage 2 (like the video): see AnimeReaper.js. hair: [colour, darker locks, the tips]
    name: 'Crimson Reaper', baddie: reaperPieces, size: 5.3, colors: ['#ff2a44', '#f4f0ff'], skin: '#ffe6de', eye: '#e8142c', hair: ['#f6f3fc', '#d9d2ea', '#c4b8de'],
    white: '#f6f3fc', dark: '#1a1522', grey: '#8f86aa', trim: '#d8142c',
  },
  { // a ninja: a giant shuriken on her back, a kunai in each hand
    name: 'Shadow Kunoichi', tall: 0.4, baddie: kunoichiPieces, size: 5.8, colors: ['#c07aff', '#ffb0f4'], skin: '#ffe2d6', eye: '#c83aff', hair: ['#6a2aa8', '#48187c', '#ff8ae8'],
    dark: '#1a1030', cloth: '#6a28c0', trim: '#c86aff', mark: 'stripes', mouth: 'smirk',
  },
  { // a dragon lady: horns, a tail, a glaive of fire
    name: 'Ruby Dragoness', tall: 1.1, baddie: dragonPieces, size: 6.1, colors: ['#ff4a2a', '#ffd23a'], skin: '#ffdcc8', eye: '#ffa01a', hair: ['#d81a2c', '#a00e20', '#ff9a2a'],
    cloth: '#d41c30', gold: '#ffc23a', trim: '#ffb02a', mark: 'scales', mouth: 'fang',
  },
  { // a sea queen: a coral crown, a trident
    name: 'Tide Siren', tall: 0.4, baddie: sirenPieces, size: 6.4, colors: ['#3affe0', '#d8fff6'], skin: '#ffeadf', eye: '#0ab8b0', hair: ['#3ae0d8', '#18b0b8', '#e0fff8'],
    gold: '#ffd46a', trim: '#1cc8c0', mark: 'drop', mouth: 'smile',
  },
  { // a valkyrie: gold armour, white wings, a sword and a shield
    name: 'Golden Valkyrie', tall: 0.5, baddie: valkyriePieces, size: 6.6, colors: ['#ffd23a', '#ffffff'], skin: '#ffe4d0', eye: '#2a8aff', hair: ['#ffd860', '#eab83a', '#fff4c0'],
    gold: '#f4b41e', trim: '#ffb81e', mark: 'none', mouth: 'smile',
  },
  { // an ice empress: a crown of icicles, a crystal bow
    name: 'Frost Empress', tall: 0.9, baddie: frostPieces, size: 6.9, colors: ['#6ab0ff', '#ffffff'], skin: '#fff0ea', eye: '#2a6aff', hair: ['#cfe6ff', '#a4c8f8', '#5a8aff'],
    cloth: '#2444d4', trim: '#5a9aff', mark: 'diamond', mouth: 'calm',
  },
  { // a nine-tailed fox: two war fans
    name: 'Nine-Tail Vixen', tall: 0.5, baddie: foxPieces, size: 7.1, colors: ['#ff8a2a', '#ffe08a'], skin: '#ffe4d0', eye: '#ff7a10', hair: ['#ff8420', '#dc5c0c', '#fff0d8'], fringe: '#ffb45a',
    cloth: '#d4301a', gold: '#ffc83a', trim: '#e83a1c', mark: 'whiskers', mouth: 'fang',
  },
  { // a forest witch: her hat, a staff round an emerald
    name: 'Emerald Witch', tall: 1.6, baddie: witchPieces, size: 7.4, colors: ['#5aff5a', '#c88aff'], skin: '#ffe8da', eye: '#28c83a', hair: ['#4ad84a', '#2aa034', '#d0ff8a'],
    dark: '#10281a', gold: '#ffc83a', trim: '#38d83c', mark: 'star', mouth: 'smirk',
  },
  { // the last one, a demon empress: horns, wings, a molten greatsword
    name: 'Demon Empress', tall: 2, baddie: empressPieces, size: 7.9, colors: ['#ff5a1a', '#ffd23a'], skin: '#ffdccc', eye: '#ff3a10', hair: ['#2a2434', '#17121e', '#ff7a1a'], fringe: '#7a2418',
    dark: '#15111c', gold: '#ffc02a', trim: '#ff5a1a', mark: 'demon', mouth: 'fang',
  },
];

export class AnimeGuardian extends CountryGuardian {
  // stage: 1..10; country: the stage's country (its pets and data keep using it)
  constructor(scene, home, { stage = 1, country = 'Jamaica' } = {}) {
    super(scene, home, { name: country, stage });
    const L = LOOKS[stage - 1];
    this.L = L;
    this.name = L.name;
    this.colors = L.colors;
    // (the country's block shape is not used: she is a person)
    for (const c of [...this.body.children]) { this.body.remove(c); c.geometry?.dispose?.(); }
    this.outline = { visible: false, material: { opacity: 0 } };
    this.avatar = new BloxityAvatar({});
    this.avatar.root.scale.setScalar(L.size);
    this.body.add(this.avatar.root);
    this.bodyHeight = 6.2 * L.size;   // (with the hair)
    this.width = 5.4 * L.size;
    {   // her name over her head, in red (like the video)
      const tag = makeBillboard([{ text: L.name, size: 64, fill: '#ff3b52', font: FONT_TITLE, weight: 400 }], 5);
      tag.position.y = this.bodyHeight + 4 + (L.tall || 0) * L.size;   // (over her horns or hat)
      this.group.add(tag);
    }
    this.capes = [];
    this.animDt = 0;
    this.avatar.ready?.then(() => this.dress()).catch(() => this.dress());
  }

  get height() { return this.bodyHeight; }

  dress() { this.capes = dressAnime(this.avatar, this.L, this.stage, this.L.baddie); }

  update(dt, time, player, safeZ, onCatch) {
    super.update(dt, time, player, safeZ, onCatch);
    const g = this.group.position, floorY = trackY(g.z), chase = this.state === 'chase';
    // she walks on the floor (a country floats): only the angry hop lifts him
    // (off a ledge or a stage's wall she drops, up one she leaps: never a jump cut)
    const fy = this.feetY ?? floorY, gap = floorY - fy;
    this.feetY = Math.abs(gap) < 0.05 ? floorY : fy + gap * Math.min(1, dt * 9);
    g.y = this.feetY + (this.hop > 0 ? Math.sin((1 - this.hop) * Math.PI) * 5 : 0);
    this.body.rotation.x = chase ? 0.1 : 0;
    this.body.rotation.z = 0;
    this.footRing.position.y = floorY + 0.15;
    this.avatar.anim = this.hop > 0.05 ? 'jump' : this.speed > 0 ? (this.speed > 16 ? 'run' : 'walk') : 'idle';
    this.avatar.speed = chase ? 10 : 0;   // (a calm, heavy stride; longer steps in the chase)
    this.animDt += dt;
    if (this.lite) return;                // (far away: catches up when she is near again)
    this.avatar.update?.(this.animDt);
    this.animDt = 0;
    for (const c of this.capes) c.rotation.x = (chase ? 0.55 : 0.12) + Math.sin(time * (chase ? 7 : 1.6)) * (chase ? 0.15 : 0.05);
  }
}
