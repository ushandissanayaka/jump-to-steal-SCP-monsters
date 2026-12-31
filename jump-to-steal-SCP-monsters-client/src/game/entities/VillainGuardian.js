// The box protectors of stages 2 to 10: big Bloxity characters dressed as super-villains, one to a
// stage, getting bigger and scarier the further up the track you go:
//
//   2  Crimson Brute    a huge red-skinned brute: flat-top hair, glowing yellow eyes, giant fists, torn shorts
//   3  Grinmaster       a clown villain: white face, wild green hair, a red grin, purple coat, a cane,
//                       playing cards circling round him
//   4  Void Titan       a purple-skinned giant in blue-and-gold armour, a gold helmet, and a gold
//                       gauntlet set with six glowing gems
//   5  Frost Lich       pale blue, an ice crown, a long white robe and a staff topped with an ice crystal
//   6  Inferno          charcoal skin cracked with glowing lava, a head of fire, burning fists
//   7  Toxic Fiend      green skin, a gas mask with glowing lenses, yellow overalls, a toxic tank on his back
//   8  Shadow Reaper    a skull in a black hood with red eyes, a tattered robe and a scythe; he floats
//   9  Cyber Overlord   a chrome robot: a red visor, a glowing core and two shoulder cannons
//   10 Dark King        black-and-gold armour, a horned crown, a red cape and a huge rune sword
//
// Each works exactly like stage 1's protector (ArmGuardian): a CountryGuardian underneath (roam /
// chase / return, catching a thief) whose body is a person walking on the floor. Costumes are voxel
// pieces fitted to the avatar's bones like the other outfits (avatar frame: feet at 0, hips 2.04,
// neck 4.08; face towards +z), with glowing parts (eyes, gems, lava, visors) that pulse, brighter in
// a chase.

import * as THREE from 'three';
import { CountryGuardian } from './CountryGuardian.js';
import { BloxityAvatar } from './BloxityAvatar.js';
import { Voxels } from '../util/bake.js';
import { glowMap } from './Effects.js';
import { mane } from './Guardian.js';
import { trackY } from '../util/trackHeight.js';

const _m = new THREE.Matrix4();
const PROTECTOR_SCALE = 1.5;   // every villain is drawn this much bigger than its size below (large protectors)
const shade = (hex, k) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;

const glowMats = new Map();
const glowMat = (color) => {
  if (!glowMats.has(color)) glowMats.set(color, new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  return glowMats.get(color);
};

// One costume piece: voxel boxes (one mesh), glowing boxes and soft glow sprites.
class Kit {
  constructor(sprites) { this.v = new Voxels(); this.g = new THREE.Group(); this.sprites = sprites; }
  box(...a) { this.v.box(...a); return this; }
  // a glowing box (x, z centre, y bottom, like Voxels)
  glow(x, y, z, w, h, d, color, { rx = 0, ry = 0, rz = 0 } = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glowMat(color));
    m.position.set(x, y + h / 2, z);
    m.rotation.set(rx, ry, rz);
    this.g.add(m);
    return this;
  }
  // a soft glow: rate = how fast it pulses, flicker = jumps about like fire
  halo(x, y, z, size, color, { rate = 2.5, flicker = false, opacity = 0.75 } = {}) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    this.g.add(s);
    this.sprites.push({ s, base: size, rate, flicker, phase: Math.random() * 6 });
    return this;
  }
  add(obj) { this.g.add(obj); return this; }
  done() {
    const m = this.v.mesh();
    this.g.add(m);
    this.g.traverse((o) => { if (o.isMesh && !o.material?.isMeshBasicMaterial) o.castShadow = true; });
    return this.g;
  }
}

// a weapon / staff for the right hand: built up the +y axis from the grip
function held(build, sprites) {
  const k = new Kit(sprites);
  build(k);
  const g = new THREE.Group();
  g.add(k.done());
  g.position.set(0, -2.05, 0.25);
  g.rotation.x = 0.12;
  return g;
}

// ---------------------------------------------------------------- shared shapes
// a plain head-sized face box in a skin colour (neck at y 0, face towards +z)
const face = (k, skin, w = 1.48) => k.box(0, -0.03, 0, w, 1.46, w, skin);
const eyes = (k, color, y = 0.68, w = 0.34, h = 0.13, z = 0.76) => {
  for (const s of [-1, 1]) k.glow(s * 0.31, y, z, w, h, 0.04, color);
  return k;
};

// ================================================================= the villains
// Each: name, size (times a normal player), colors (for effects), and build(k, sprites) giving the
// pieces { head, chest, sleeve(s), leg(s), hip?, right? (held), back? }, and anim(ctx) for extras.
const VILLAINS = {
  // ------------------------------------------------------------- 2: Crimson Brute
  brute: {
    name: 'Crimson Brute', size: 3.7, colors: ['#ff2a1a', '#ffd21f'],
    pieces(sp) {
      const SKIN = '#c8221e', DARK = '#8a1010', HAIR = '#141418', SHORTS = '#3a2a5a';
      const head = () => {
        const k = new Kit(sp);
        face(k, SKIN, 1.62);
        k.box(0, -0.12, 0.08, 1.72, 0.48, 1.62, SKIN);                         // a massive jaw
        k.box(0, 1.28, -0.04, 1.7, 0.36, 1.7, HAIR).box(0, 0.45, -0.8, 1.7, 1.0, 0.16, HAIR); // flat-top hair
        for (const s of [-1, 1]) k.box(s * 0.82, 0.75, -0.1, 0.12, 0.65, 1.3, HAIR);
        k.box(0, 0.86, 0.82, 1.56, 0.24, 0.18, DARK, { rx: 0.15 });           // the heavy brow
        eyes(k, '#ffe03a', 0.64, 0.38, 0.14, 0.84);
        k.box(0, 0.16, 0.82, 0.95, 0.28, 0.06, '#3a0606');                     // the snarl
        k.box(0, 0.36, 0.85, 0.85, 0.08, 0.03, '#ffffff').box(0, 0.16, 0.85, 0.85, 0.07, 0.03, '#ffffff'); // teeth
        k.halo(0, 0.7, 0.9, 1.6, '#ffd21f', { rate: 4 });
        return k.done();
      };
      const chest = () => {
        const k = new Kit(sp);
        k.box(0, -2.12, 0, 3.1, 2.24, 1.95, SKIN);
        for (const s of [-1, 1]) k.box(s * 0.7, -1.05, 0.98, 1.3, 0.85, 0.12, shade(SKIN, 1.1)); // pecs
        for (let r = 0; r < 3; r++) for (const s of [-1, 1]) k.box(s * 0.32, -2.0 + r * 0.32, 0.98, 0.52, 0.26, 0.08, shade(SKIN, 0.9)); // abs
        k.box(0, -0.4, -0.05, 2.5, 0.55, 1.7, SKIN);                            // the traps
        k.box(0.5, -1.4, 1.03, 0.08, 0.9, 0.03, DARK, { rz: 0.6 });            // a scar
        k.box(0, -2.18, 0, 3.15, 0.4, 2.0, SHORTS);                            // the waistband
        return k.done();
      };
      const sleeve = (s) => () => {
        const k = new Kit(sp);
        k.box(s * 0.12, -0.75, 0, 1.95, 0.85, 2.0, SKIN);                      // the shoulder
        k.box(0, -2.0, 0, 1.6, 2.05, 1.7, SKIN);
        k.box(0, -1.25, 0.05, 1.8, 0.75, 1.85, shade(SKIN, 1.08));             // the bulging biceps
        k.box(0, -2.75, 0.05, 1.95, 1.0, 2.0, shade(SKIN, 0.92));              // a giant fist
        for (let i = 0; i < 4; i++) k.box(-0.66 + i * 0.44, -2.4, 1.05, 0.34, 0.28, 0.1, DARK); // knuckles
        return k.done();
      };
      const leg = () => {
        const k = new Kit(sp);
        k.box(0, -1.05, 0, 1.6, 1.08, 1.72, SHORTS);
        for (let i = 0; i < 3; i++) k.box(-0.5 + i * 0.5, -1.25, 0.05, 0.4, 0.3, 1.7, SHORTS, { rz: 0.3 }); // torn hem
        k.box(0, -2.1, 0, 1.52, 1.12, 1.62, SKIN);
        k.box(0, -2.12, 0.18, 1.56, 0.4, 1.8, shade(SKIN, 0.85));              // bare feet
        return k.done();
      };
      return { head, chest, sleeveL: sleeve(1), sleeveR: sleeve(-1), legL: leg, legR: leg };
    },
  },

  // ------------------------------------------------------------- 3: Grinmaster
  jester: {
    name: 'Grinmaster', size: 3.3, colors: ['#8a3ad8', '#3aff6a'],
    pieces(sp) {
      const SKIN = '#f4f2ee', HAIR = '#2fbf4a', COAT = '#6a2aa8', VEST = '#2f9a3a', SHIRT = '#ff8a1a', INK = '#2a1840';
      const head = () => {
        const k = new Kit(sp);
        face(k, SKIN);
        for (const s of [-1, 1]) {
          k.box(s * 0.32, 0.56, 0.74, 0.4, 0.4, 0.04, INK, { rz: Math.PI / 4 });  // dark diamonds round the eyes
          k.glow(s * 0.32, 0.7, 0.78, 0.16, 0.12, 0.02, '#b8ff3a');
        }
        k.box(0, 0.24, 0.75, 1.0, 0.16, 0.05, '#d01020');                       // the grin...
        for (const s of [-1, 1]) k.box(s * 0.56, 0.32, 0.75, 0.34, 0.14, 0.05, '#d01020', { rz: s * 0.6 }); // ...curling up
        k.box(0, 0.28, 0.78, 0.82, 0.08, 0.03, '#ffffff');                      // teeth
        const hair = mane(HAIR);
        hair.scale.setScalar(0.95);
        k.add(hair);
        return k.done();
      };
      const chest = () => {
        const k = new Kit(sp);
        k.box(0, -2.12, 0, 2.6, 2.16, 1.56, COAT);
        k.box(0, -2.0, 0.79, 1.3, 1.9, 0.05, VEST);                             // the green vest
        k.box(0, -1.0, 0.82, 0.45, 0.95, 0.04, SHIRT);                          // the orange shirt
        k.box(0, -0.32, 0.86, 0.6, 0.24, 0.08, '#ffd21f');                      // a yellow bow tie
        for (const s of [-1, 1]) k.box(s * 0.82, -1.4, 0.8, 0.5, 1.4, 0.07, shade(COAT, 0.75), { rz: s * 0.25 }); // lapels
        k.box(-0.95, -0.85, 0.86, 0.3, 0.3, 0.08, '#ffffff').box(-0.95, -0.8, 0.9, 0.12, 0.12, 0.04, '#ffd21f'); // a flower
        k.box(0, -4.0, -0.84, 2.6, 4.0, 0.2, COAT);                             // the long tails
        for (const s of [-1, 1]) k.box(s * 1.3, -3.9, -0.3, 0.16, 3.9, 1.1, COAT);
        return k.done();
      };
      const sleeve = () => {
        const k = new Kit(sp);
        k.box(0, -1.92, 0, 1.24, 1.97, 1.56, COAT);
        k.box(0, -1.6, 0, 1.32, 0.3, 1.64, VEST);                               // green cuffs
        k.box(0, -2.18, 0, 1.3, 0.6, 1.6, '#f4f4f4');                           // white gloves
        return k.done();
      };
      const leg = () => {
        const k = new Kit(sp);
        k.box(0, -1.85, 0, 1.34, 1.86, 1.52, COAT);
        for (const x of [-0.35, 0.35]) k.box(x, -1.85, 0.77, 0.06, 1.86, 0.03, shade(COAT, 1.35)); // pinstripes
        k.box(0, -2.1, 0.1, 1.4, 0.55, 1.78, INK).box(0, -1.7, 0.05, 1.42, 0.3, 1.7, '#ffffff'); // shoes and spats
        return k.done();
      };
      const right = () => held((k) => {
        k.box(0, -0.4, 0, 0.22, 5.2, 0.22, '#141418');
        k.box(0, 4.8, 0, 0.5, 0.5, 0.5, '#c8ccd8').box(0, 5.25, 0.15, 0.32, 0.32, 0.6, '#c8ccd8'); // the silver handle
      }, sp);
      return { head, chest, sleeveL: sleeve, sleeveR: sleeve, legL: leg, legR: leg, right };
    },
    // playing cards circling round him (in his frame)
    extras(root, sp) {
      const cards = new THREE.Group();
      cards.position.y = 3.2;
      root.add(cards);
      const tex = cardTexture();
      for (let i = 0; i < 4; i++) {
        const c = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.4), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
        c.userData.a = (i / 4) * Math.PI * 2;
        cards.add(c);
      }
      return (t, chase) => {
        cards.children.forEach((c, i) => {
          const a = c.userData.a + t * (chase ? 3.2 : 1.1);
          c.position.set(Math.cos(a) * 2.6, Math.sin(t * 2 + i) * 0.5, Math.sin(a) * 2.6);
          c.rotation.set(0.2, -a + Math.PI / 2, Math.sin(t * 3 + i) * 0.3);
        });
      };
    },
  },

  // ------------------------------------------------------------- 4: Void Titan
  titan: {
    name: 'Void Titan', size: 4.0, colors: ['#9a5aff', '#ffcf33'],
    pieces(sp) {
      const SKIN = '#7a4ab8', GOLD = '#e8b020', ARMOR = '#2a4ab8';
      const GEMS = ['#ff2a2a', '#ffd21f', '#3a7aff', '#2aff6a', '#ff8a1a', '#c040ff'];
      const head = () => {
        const k = new Kit(sp);
        face(k, SKIN, 1.56);
        for (const x of [-0.3, 0, 0.3]) k.box(x, -0.02, 0.8, 0.08, 0.5, 0.05, shade(SKIN, 0.7)); // the ridged chin
        k.box(0, 0.82, 0.8, 1.3, 0.12, 0.08, shade(SKIN, 0.75));                // a heavy brow
        eyes(k, '#cfe8ff', 0.64, 0.3, 0.11, 0.8);
        k.box(0, 0.3, 0.8, 0.6, 0.08, 0.04, shade(SKIN, 0.55));                 // a grim mouth
        k.box(0, 1.18, -0.05, 1.68, 0.42, 1.68, GOLD);                          // the gold helmet
        for (const s of [-1, 1]) {
          k.box(s * 0.82, 0.3, -0.08, 0.16, 1.0, 1.5, GOLD);
          k.box(s * 0.92, 1.0, 0.1, 0.14, 0.75, 0.45, GOLD, { rz: -s * 0.35 }); // fins
        }
        k.box(0, 1.6, 0.0, 0.3, 0.3, 1.2, shade(GOLD, 0.85));                   // the crest
        return k.done();
      };
      const chest = () => {
        const k = new Kit(sp);
        k.box(0, -2.12, 0, 2.9, 2.2, 1.8, ARMOR);
        k.box(0, -1.6, 0.9, 2.3, 1.5, 0.1, GOLD);                               // the gold breastplate
        for (let r = 0; r < 3; r++) k.box(0, -1.45 + r * 0.42, 0.97, 2.0, 0.07, 0.03, shade(GOLD, 0.7));
        for (const s of [-1, 1]) k.box(s * 1.75, -0.8, 0, 1.4, 0.9, 2.1, GOLD, { rz: -s * 0.3 }); // huge pauldrons
        k.box(0, -2.18, 0, 2.95, 0.35, 1.86, GOLD);
        k.glow(0, -2.12, 0.95, 0.32, 0.24, 0.05, '#3a7aff');                    // a gem in the belt
        return k.done();
      };
      const sleeveR = () => {
        const k = new Kit(sp);
        k.box(0, -1.95, 0, 1.4, 2.0, 1.7, SKIN);
        k.box(0, -2.18, 0, 1.5, 0.95, 1.8, GOLD);                               // a gold cuff and glove
        return k.done();
      };
      // the left arm: the gauntlet with its six gems
      const sleeveL = () => {
        const k = new Kit(sp);
        k.box(0, -1.95, 0, 1.4, 2.0, 1.7, SKIN);
        k.box(0, -2.35, 0, 1.7, 1.45, 1.95, GOLD);
        k.box(0, -1.0, 0, 1.78, 0.25, 2.0, shade(GOLD, 0.8));
        GEMS.forEach((c, i) => {
          const x = i < 5 ? -0.6 + i * 0.3 : 0, y = i < 5 ? -1.4 : -2.0;
          k.glow(x, y, 0.99, 0.22, 0.3, 0.06, c);
        });
        k.halo(0, -1.6, 1.1, 3.2, '#d8a0ff', { rate: 3, opacity: 0.6 });
        return k.done();
      };
      const leg = () => {
        const k = new Kit(sp);
        k.box(0, -1.88, 0, 1.44, 1.9, 1.68, ARMOR);
        k.box(0, -1.25, 0.1, 1.5, 0.45, 1.75, GOLD);                            // knee guards
        k.box(0, -2.12, 0.12, 1.52, 0.75, 1.88, GOLD);                          // gold boots
        return k.done();
      };
      return { head, chest, sleeveL, sleeveR, legL: leg, legR: leg };
    },
  },

  // ------------------------------------------------------------- 5: Frost Lich
  frost: {
    name: 'Frost Lich', size: 3.4, colors: ['#7fe0ff', '#ffffff'],
    pieces(sp) {
      const SKIN = '#a8d8f0', ROBE = '#e8f4ff', TRIM = '#2a5ab8', ICE = '#7fe0ff';
      const head = () => {
        const k = new Kit(sp);
        face(k, SKIN);
        eyes(k, '#5ff4ff');
        k.halo(0, 0.7, 0.85, 1.4, '#5ff4ff', { rate: 2 });
        k.box(0, -0.6, 0.6, 1.1, 0.8, 0.3, '#f4faff').box(0, -1.0, 0.65, 0.6, 0.5, 0.2, '#f4faff'); // an icy beard
        k.box(0, 1.18, 0, 1.56, 0.25, 1.56, ICE);                               // the ice crown
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          k.glow(Math.sin(a) * 0.62, 1.35, Math.cos(a) * 0.62, 0.22, i === 0 ? 1.1 : 0.7, 0.22, ICE);
        }
        return k.done();
      };
      const chest = () => {
        const k = new Kit(sp);
        k.box(0, -2.12, 0, 2.66, 2.16, 1.62, ROBE);
        k.box(0, -2.0, 0.82, 0.5, 2.0, 0.05, TRIM);
        for (const s of [-1, 1]) {
          k.box(s * 1.45, -0.55, 0, 1.0, 0.45, 1.8, TRIM);                    // a mantle
          for (let i = 0; i < 3; i++) k.glow(s * (1.1 + i * 0.32), -0.2, -0.3 + i * 0.3, 0.2, 0.9 - i * 0.15, 0.2, ICE, { rz: -s * 0.5 }); // ice shards
        }
        return k.done();
      };
      // the robe down to the ankles (from the hips)
      const hip = () => {
        const k = new Kit(sp);
        k.box(0, -2.0, 0, 2.8, 2.05, 1.95, ROBE);
        k.box(0, -2.0, 0, 2.86, 0.3, 2.0, TRIM);
        k.box(0, -2.0, 1.0, 0.5, 2.0, 0.04, TRIM);
        return k.done();
      };
      const sleeve = () => {
        const k = new Kit(sp);
        k.box(0, -1.95, 0, 1.3, 2.0, 1.62, ROBE);
        k.box(0, -1.7, 0, 1.6, 0.6, 1.9, TRIM);                                 // wide cuffs
        k.box(0, -2.12, 0, 1.0, 0.45, 1.2, SKIN);
        return k.done();
      };
      const leg = () => new Kit(sp).box(0, -2.1, 0.1, 1.36, 0.5, 1.7, TRIM).done();
      const right = () => held((k) => {
        k.box(0, -1.5, 0, 0.24, 7.0, 0.24, '#5a6a8a');
        k.glow(0, 5.5, 0, 0.7, 1.2, 0.7, ICE, { ry: Math.PI / 4 });
        k.halo(0, 6.1, 0, 3.0, '#9ff4ff', { rate: 2.2 });
      }, sp);
      return { head, chest, hip, sleeveL: sleeve, sleeveR: sleeve, legL: leg, legR: leg, right };
    },
  },

  // ------------------------------------------------------------- 6: Inferno
  inferno: {
    name: 'Inferno', size: 3.5, colors: ['#ff6a1a', '#ffd21f'],
    pieces(sp) {
      const SKIN = '#2a1e1a', LAVA = '#ff7a1a', HOT = '#ffd23a';
      const cracks = (k, pts, z) => pts.forEach(([x, y, h, rz]) => k.glow(x, y, z, 0.1, h, 0.03, LAVA, { rz }));
      const head = () => {
        const k = new Kit(sp);
        face(k, SKIN);
        eyes(k, HOT, 0.66, 0.36, 0.16);
        k.glow(0, 0.22, 0.76, 0.7, 0.12, 0.03, LAVA);                           // a burning mouth
        cracks(k, [[-0.55, 0.1, 0.5, 0.3], [0.5, 0.9, 0.4, -0.4]], 0.76);
        const fire = mane('#ff6a1a');                                            // a head of flames
        fire.scale.setScalar(0.95);
        k.add(fire);
        k.halo(0, 1.8, 0, 3.4, '#ff8a2a', { flicker: true, opacity: 0.8 });
        k.halo(0, 1.4, 0, 2.2, HOT, { flicker: true });
        return k.done();
      };
      const chest = () => {
        const k = new Kit(sp);
        k.box(0, -2.12, 0, 2.7, 2.2, 1.7, SKIN);
        cracks(k, [[-0.6, -1.8, 1.2, 0.4], [0.5, -1.5, 1.0, -0.3], [0, -0.9, 0.6, 0.9], [0.9, -2.0, 0.7, 0.2]], 0.87);
        k.glow(0, -1.0, 0.88, 0.5, 0.5, 0.04, HOT, { rz: Math.PI / 4 });     // a molten heart
        k.halo(0, -0.8, 1.0, 1.8, LAVA, { flicker: true });
        k.box(0, -2.16, 0, 2.76, 0.3, 1.76, '#141010');
        return k.done();
      };
      const sleeve = () => {
        const k = new Kit(sp);
        k.box(0, -1.95, 0, 1.32, 2.0, 1.62, SKIN);
        cracks(k, [[0.2, -1.4, 0.8, 0.5]], 0.82);
        k.glow(0, -2.25, 0, 1.25, 0.55, 1.5, LAVA);                             // burning fists
        k.halo(0, -2.2, 0, 2.6, '#ff8a2a', { flicker: true });
        return k.done();
      };
      const leg = () => {
        const k = new Kit(sp);
        k.box(0, -1.88, 0, 1.4, 1.9, 1.6, SKIN);
        cracks(k, [[-0.2, -1.6, 0.9, 0.3]], 0.81);
        k.box(0, -2.1, 0.1, 1.46, 0.5, 1.75, '#141010');
        return k.done();
      };
      return { head, chest, sleeveL: sleeve, sleeveR: sleeve, legL: leg, legR: leg };
    },
  },

  // ------------------------------------------------------------- 7: Toxic Fiend
  toxic: {
    name: 'Toxic Fiend', size: 3.5, colors: ['#7aff2a', '#ffe03a'],
    pieces(sp) {
      const SKIN = '#6ad84a', SUIT = '#e8c81a', MASK = '#3a3e44', TOX = '#7aff2a';
      const head = () => {
        const k = new Kit(sp);
        face(k, SKIN);
        k.box(0, 1.15, 0, 1.56, 0.32, 1.56, SKIN).box(0, 1.4, 0.2, 0.5, 0.25, 0.5, shade(SKIN, 0.8)); // a lumpy scalp
        k.box(0, 0.05, 0.58, 1.5, 1.1, 0.4, MASK);                              // the gas mask
        for (const s of [-1, 1]) {
          k.box(s * 0.36, 0.55, 0.78, 0.5, 0.5, 0.06, '#141418');
          k.glow(s * 0.36, 0.6, 0.82, 0.38, 0.38, 0.03, TOX);
        }
        k.box(0, -0.1, 0.95, 0.5, 0.5, 0.5, '#5a5e66').box(0, -0.05, 1.22, 0.36, 0.36, 0.06, '#141418'); // the filter
        k.halo(0, 0.6, 0.95, 1.5, TOX, { rate: 3 });
        return k.done();
      };
      const chest = () => {
        const k = new Kit(sp);
        k.box(0, -2.12, 0, 2.64, 2.16, 1.62, SUIT);
        for (let i = 0; i < 4; i++) k.box(-1.0 + i * 0.66, -2.12, 0.82, 0.3, 0.42, 0.04, '#141418', { rz: 0.6 }); // hazard stripes
        k.box(0, -1.3, 0.82, 0.7, 0.7, 0.04, '#141418');
        k.glow(0, -1.18, 0.85, 0.4, 0.46, 0.03, TOX, { rz: Math.PI / 4 });    // a hazard mark
        return k.done();
      };
      // the toxic tank on his back
      const back = () => {
        const k = new Kit(sp);
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.1, 16), glowMat('#4ad81a'));
        tank.position.set(0, -1.2, -1.35);
        k.add(tank);
        k.box(0, -2.35, -1.35, 1.4, 0.25, 1.4, MASK).box(0, -0.15, -1.35, 1.4, 0.25, 1.4, MASK);
        k.box(0.55, -0.5, -0.9, 0.18, 0.18, 0.9, '#5a5e66');                    // a hose
        k.halo(0, -1.2, -1.5, 3.0, TOX, { rate: 2, opacity: 0.55 });
        return k.done();
      };
      const sleeve = () => {
        const k = new Kit(sp);
        k.box(0, -1.92, 0, 1.24, 1.97, 1.56, SUIT);
        k.box(0, -2.18, 0, 1.36, 0.7, 1.66, MASK);                              // thick rubber gloves
        return k.done();
      };
      const leg = () => {
        const k = new Kit(sp);
        k.box(0, -1.85, 0, 1.34, 1.86, 1.52, SUIT);
        k.box(0, -2.1, 0.1, 1.42, 0.95, 1.76, MASK);                            // boots
        return k.done();
      };
      return { head, chest, back, sleeveL: sleeve, sleeveR: sleeve, legL: leg, legR: leg };
    },
  },

  // ------------------------------------------------------------- 8: Shadow Reaper
  reaper: {
    name: 'Shadow Reaper', size: 3.6, colors: ['#ff1a2a', '#6a2aa8'], float: 1.6,
    pieces(sp) {
      const ROBE = '#141218', ROBE2 = '#221e2a', BONE = '#ece6d8';
      const head = () => {
        const k = new Kit(sp);
        face(k, BONE);
        for (const s of [-1, 1]) {
          k.box(s * 0.32, 0.5, 0.74, 0.44, 0.44, 0.04, '#0a0a0c');             // the sockets
          k.glow(s * 0.32, 0.62, 0.77, 0.16, 0.16, 0.02, '#ff1a2a');
        }
        k.box(0, 0.32, 0.75, 0.18, 0.18, 0.03, '#0a0a0c', { rz: Math.PI / 4 }); // the nose
        for (let i = 0; i < 5; i++) k.box(-0.36 + i * 0.18, 0.0, 0.75, 0.1, 0.22, 0.03, '#0a0a0c'); // teeth
        k.box(0, 1.1, -0.05, 1.8, 0.6, 1.8, ROBE);                              // the hood
        k.box(0, -0.15, -0.84, 1.8, 1.5, 0.2, ROBE);
        for (const s of [-1, 1]) k.box(s * 0.86, -0.15, 0.05, 0.12, 1.4, 1.7, ROBE);
        k.box(0, 1.5, -0.4, 1.2, 0.4, 1.0, ROBE2, { rx: -0.4 });                // its peak
        k.halo(0, 0.62, 0.85, 1.4, '#ff1a2a', { rate: 2 });
        return k.done();
      };
      const chest = () => {
        const k = new Kit(sp);
        k.box(0, -2.12, 0, 2.7, 2.16, 1.7, ROBE);
        k.box(0, -2.0, 0.86, 0.12, 1.9, 0.04, ROBE2);
        k.box(0, -0.4, 0, 2.9, 0.5, 1.8, ROBE2);                               // a ragged mantle
        k.box(0, -0.6, 0.9, 0.4, 0.4, 0.06, '#8a8a9a', { rz: Math.PI / 4 });  // a clasp
        return k.done();
      };
      const hip = () => {
        const k = new Kit(sp);
        k.box(0, -2.3, 0, 2.9, 2.35, 2.0, ROBE);
        for (let i = 0; i < 6; i++) k.box(-1.25 + i * 0.5, -2.75, 0.2 * ((i % 2) - 0.5), 0.45, 0.6, 1.9, i % 2 ? ROBE : ROBE2); // tattered hem
        return k.done();
      };
      const sleeve = () => {
        const k = new Kit(sp);
        k.box(0, -1.95, 0, 1.3, 2.0, 1.62, ROBE);
        k.box(0, -1.85, 0, 1.6, 0.5, 1.9, ROBE2);
        for (let i = 0; i < 3; i++) k.box(-0.3 + i * 0.3, -2.4, 0.3, 0.12, 0.55, 0.12, BONE);   // bony fingers
        return k.done();
      };
      const leg = () => new Kit(sp).box(0, -2.0, 0, 1.4, 2.0, 1.6, ROBE).done();
      const right = () => held((k) => {
        k.box(0, -2.0, 0, 0.24, 8.4, 0.24, '#3a2a1e');
        k.box(0, 6.2, 0.2, 0.32, 0.4, 0.5, '#5a5a66');
        for (let i = 0; i < 6; i++) k.box(0, 6.25 - i * 0.12, 0.6 + i * 0.5, 0.1, 0.5 - i * 0.04, 0.6, '#c8ccd8', { rx: -0.2 - i * 0.12 }); // the blade
        k.glow(0, 5.9, 1.6, 0.06, 0.08, 2.6, '#c040ff', { rx: -0.45 });
      }, sp);
      return { head, chest, hip, sleeveL: sleeve, sleeveR: sleeve, legL: leg, legR: leg, right };
    },
  },

  // ------------------------------------------------------------- 9: Cyber Overlord
  cyber: {
    name: 'Cyber Overlord', size: 3.8, colors: ['#ff2a3a', '#c8d0dc'],
    pieces(sp) {
      const CHROME = '#b8c0cc', DARK = '#2a2e38', RED = '#ff2a3a';
      const head = () => {
        const k = new Kit(sp);
        k.box(0, -0.05, 0, 1.6, 1.55, 1.6, CHROME);
        k.box(0, 0.45, 0.78, 1.5, 0.42, 0.1, DARK);
        k.glow(0, 0.55, 0.84, 1.36, 0.2, 0.04, RED);                            // the visor
        k.halo(0, 0.65, 0.95, 2.0, RED, { rate: 3 });
        for (let i = 0; i < 3; i++) k.box(-0.3 + i * 0.3, 0.0, 0.81, 0.14, 0.24, 0.04, DARK); // a grille
        for (const s of [-1, 1]) k.box(s * 0.84, 0.3, 0, 0.12, 0.6, 0.6, DARK);
        k.box(0.45, 1.5, -0.2, 0.08, 0.8, 0.08, DARK);
        k.glow(0.45, 2.3, -0.2, 0.16, 0.16, 0.16, RED);                        // the antenna light
        return k.done();
      };
      const chest = () => {
        const k = new Kit(sp);
        k.box(0, -2.12, 0, 2.8, 2.2, 1.8, CHROME);
        k.box(0, -1.6, 0.9, 2.2, 1.3, 0.1, DARK);
        k.glow(0, -1.25, 0.96, 0.6, 0.6, 0.05, RED, { rz: Math.PI / 4 });      // the core
        k.halo(0, -0.95, 1.05, 1.9, RED, { rate: 2.5 });
        for (const s of [-1, 1]) {
          k.box(s * 1.65, -0.85, 0, 1.2, 1.0, 1.9, DARK);                      // shoulder mounts
          k.box(s * 1.65, -0.05, 0.1, 0.55, 0.55, 2.2, CHROME);               // cannons
          k.glow(s * 1.65, 0.0, 1.22, 0.36, 0.36, 0.06, RED);
        }
        return k.done();
      };
      const sleeve = () => {
        const k = new Kit(sp);
        k.box(0, -1.95, 0, 1.36, 2.0, 1.66, CHROME);
        k.box(0, -1.1, 0, 1.42, 0.2, 1.72, DARK).box(0, -1.6, 0, 1.42, 0.2, 1.72, DARK); // joints
        k.box(0, -2.2, 0, 1.4, 0.65, 1.7, DARK);
        return k.done();
      };
      const leg = () => {
        const k = new Kit(sp);
        k.box(0, -1.88, 0, 1.42, 1.9, 1.64, CHROME);
        k.box(0, -1.2, 0.08, 1.46, 0.3, 1.7, DARK);
        k.box(0, -2.12, 0.12, 1.52, 0.65, 1.86, DARK);
        k.glow(0, -1.75, 0.84, 0.4, 0.12, 0.03, RED);
        return k.done();
      };
      return { head, chest, sleeveL: sleeve, sleeveR: sleeve, legL: leg, legR: leg };
    },
  },

  // ------------------------------------------------------------- 10: Dark King
  king: {
    name: 'Dark King', size: 4.3, colors: ['#c040ff', '#ffcf33'], cape: '#a8101c',
    pieces(sp) {
      const ARMOR = '#141418', GOLD = '#d8a420', RUNE = '#c040ff';
      const head = () => {
        const k = new Kit(sp);
        k.box(0, -0.05, 0, 1.62, 1.58, 1.62, ARMOR);                            // the closed helm
        k.box(0, 0.55, 0.8, 1.5, 0.12, 0.08, GOLD).box(0, -0.05, 0.8, 0.14, 0.6, 0.08, GOLD);
        eyes(k, '#ff1a2a', 0.66, 0.4, 0.12, 0.83);
        k.halo(0, 0.68, 0.95, 1.8, '#ff1a2a', { rate: 2 });
        k.box(0, 1.5, 0, 1.6, 0.3, 1.6, GOLD);                                  // the crown
        for (let i = 0; i < 5; i++) k.box(-0.6 + i * 0.3, 1.8, 0.65, 0.18, 0.4 + (i === 2 ? 0.3 : 0), 0.16, GOLD);
        for (const s of [-1, 1]) {                                              // the horns
          k.box(s * 0.95, 1.0, 0.1, 0.32, 0.9, 0.32, '#e8e0cc', { rz: -s * 0.9 });
          k.box(s * 1.45, 1.6, 0.1, 0.24, 0.8, 0.24, '#e8e0cc', { rz: -s * 0.35 });
          k.box(s * 1.6, 2.3, 0.1, 0.16, 0.55, 0.16, '#d8d0b8', { rz: s * 0.15 });
        }
        return k.done();
      };
      const chest = () => {
        const k = new Kit(sp);
        k.box(0, -2.12, 0, 2.9, 2.2, 1.8, ARMOR);
        k.box(0, -1.7, 0.9, 2.3, 1.6, 0.08, '#22222a');
        k.box(0, -1.0, 0.95, 0.7, 0.7, 0.05, GOLD, { rz: Math.PI / 4 });
        k.glow(0, -0.88, 0.99, 0.32, 0.32, 0.03, RUNE, { rz: Math.PI / 4 });
        for (const s of [-1, 1]) {
          k.box(s * 1.75, -0.85, 0, 1.5, 0.95, 2.1, ARMOR, { rz: -s * 0.3 });  // spiked pauldrons
          k.box(s * 1.8, -0.86, 1.06, 1.3, 0.12, 0.04, GOLD, { rz: -s * 0.3 });
          for (let i = 0; i < 3; i++) k.box(s * (1.5 + i * 0.3), 0.0 + i * 0.1, -0.4 + i * 0.4, 0.22, 0.6, 0.22, GOLD, { rz: -s * 0.4 });
        }
        k.box(0, -2.18, 0, 2.96, 0.35, 1.86, GOLD);
        return k.done();
      };
      const sleeve = () => {
        const k = new Kit(sp);
        k.box(0, -1.95, 0, 1.4, 2.0, 1.7, ARMOR);
        k.box(0, -1.5, 0, 1.46, 0.2, 1.76, GOLD);
        k.box(0, -2.2, 0, 1.48, 0.75, 1.8, '#22222a');
        return k.done();
      };
      const leg = () => {
        const k = new Kit(sp);
        k.box(0, -1.88, 0, 1.44, 1.9, 1.68, ARMOR);
        k.box(0, -1.25, 0.12, 1.5, 0.4, 1.76, GOLD);
        k.box(0, -2.12, 0.14, 1.52, 0.75, 1.9, '#22222a');
        return k.done();
      };
      const right = () => held((k) => {
        k.box(0, -0.6, 0, 0.3, 1.4, 0.3, '#3a2a1e').box(0, 0.7, 0, 1.8, 0.3, 0.5, GOLD); // grip and guard
        k.box(0, 1.0, 0, 0.75, 6.2, 0.2, '#5a5e6a');                            // the blade
        k.box(0, 7.2, 0, 0.4, 0.5, 0.2, '#5a5e6a', { rz: Math.PI / 4 });
        for (let i = 0; i < 5; i++) k.glow(0, 1.5 + i * 1.1, 0.12, 0.2, 0.5, 0.03, RUNE);
        k.halo(0, 4.2, 0, 4.5, RUNE, { rate: 2, opacity: 0.45 });
      }, sp);
      return { head, chest, sleeveL: sleeve, sleeveR: sleeve, legL: leg, legR: leg, right };
    },
  },
};

// which villain guards which stage
export const STAGE_VILLAIN = { 2: 'brute', 3: 'jester', 4: 'titan', 5: 'frost', 6: 'inferno', 7: 'toxic', 8: 'reaper', 9: 'cyber', 10: 'king' };

let cardTex = null;
function cardTexture() {
  if (cardTex) return cardTex;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 90;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 90);
  g.strokeStyle = '#2a1840'; g.lineWidth = 4; g.strokeRect(2, 2, 60, 86);
  g.fillStyle = '#d01020';
  g.beginPath(); g.moveTo(32, 22); g.lineTo(48, 45); g.lineTo(32, 68); g.lineTo(16, 45); g.closePath(); g.fill();
  cardTex = new THREE.CanvasTexture(c);
  cardTex.colorSpace = THREE.SRGBColorSpace;
  return cardTex;
}

// a cape hanging from the shoulders (its group's origin), widening down to the bottom
function capeMesh(color) {
  const v = new Voxels();
  const dark = shade(color, 0.75);
  for (let i = 0; i < 7; i++) v.box(0, -(i + 1) * 0.62, 0, 2.5 + i * 0.16, 0.64, 0.14, i % 2 ? dark : color);
  for (const s of [-1, 1]) v.box(s * 1.1, -0.3, 0.45, 0.6, 0.3, 0.95, color);
  return v.mesh();
}

export class VillainGuardian extends CountryGuardian {
  // stage: 2..10; country: the stage's country (its pets and data keep using it)
  constructor(scene, home, { stage = 2, country = 'Greece', villain = STAGE_VILLAIN[stage] || 'brute' } = {}) {
    super(scene, home, { name: country, stage });
    const V = VILLAINS[villain] || VILLAINS.brute;
    this.villain = villain;
    this.V = V;
    this.name = V.name;
    this.colors = V.colors;
    const S = V.size * PROTECTOR_SCALE;
    this.S = S;
    // (the country's block shape is not used: he is a person)
    for (const c of [...this.body.children]) { this.body.remove(c); c.geometry?.dispose?.(); }
    this.outline = { visible: false, material: { opacity: 0 } };
    this.avatar = new BloxityAvatar({});
    this.avatar.root.scale.setScalar(S);
    this.body.add(this.avatar.root);
    this.bodyHeight = 5.5 * S;
    this.width = 7.1 * S;
    this.sprites = [];
    this.capes = [];
    this.avatar.ready?.then(() => this.dress()).catch(() => this.dress());
    this.animExtra = V.extras ? V.extras(this.avatar.root, this.sprites) : null;
    this.animDt = 0;
    this.groundY = trackY(home.z);
  }

  get height() { return this.bodyHeight + (this.V.float || 0) * this.S; }

  dress() {
    const a = this.avatar;
    const b = a.bones || {};
    a.anim = 'idle';
    a.update?.(0);
    this.group.updateMatrixWorld(true);
    const attach = (boneName, obj, x, y, z) => {
      if (!obj) return;
      const bone = b[boneName];
      const holder = new THREE.Group();
      holder.add(obj);
      if (!bone) { holder.position.set(x, y, z); a.root.add(holder); return; }
      holder.matrixAutoUpdate = false;
      holder.matrix.copy(bone.matrixWorld).invert().multiply(a.root.matrixWorld).multiply(_m.makeTranslation(x, y, z));
      bone.add(holder);
    };
    const P = this.V.pieces(this.sprites);
    const make = (f) => (f ? f() : null);
    attach('Neck1', make(P.head), 0, 4.08, 0);
    attach('Spine2', make(P.chest), 0, 4.08, 0);
    attach('Spine2', make(P.back), 0, 4.08, 0);
    attach(b.Spine1 ? 'Spine1' : 'Spine2', make(P.hip), 0, 2.04, 0);
    attach('ArmL1', make(P.sleeveL), 1.705, 4.09, 0);
    attach('ArmR1', make(P.sleeveR), -1.705, 4.09, 0);
    attach('ArmR1', make(P.right), -1.705, 4.09, 0);
    attach('LegL1', make(P.legL), 0.595, 2.04, 0);
    attach('LegR1', make(P.legR), -0.595, 2.04, 0);
    if (this.V.cape) {
      const pivot = new THREE.Group();
      pivot.add(capeMesh(this.V.cape));
      pivot.position.set(0, -0.1, -0.95);
      attach('Spine2', pivot, 0, 4.08, 0);
      this.capes.push(pivot);
    }
  }

  update(dt, time, player, safeZ, onCatch) {
    super.update(dt, time, player, safeZ, onCatch);
    const g = this.group.position;
    const floorY = trackY(g.z);
    const chase = this.state === 'chase';
    // he walks on the floor (a country floats): only the angry hop lifts him; the reaper hovers
    const hopY = this.hop > 0 ? Math.sin((1 - this.hop) * Math.PI) * 5 : 0;
    const float = this.V.float ? this.V.float * this.S * (0.8 + 0.2 * Math.sin(time * 1.6)) : 0;
    g.y = floorY + hopY + float;
    this.body.rotation.x = chase ? 0.1 : 0;
    this.body.rotation.z = 0;
    this.footRing.position.y = floorY + 0.15;

    this.avatar.anim = this.hop > 0.05 ? 'jump' : this.V.float ? 'idle' : this.speed > 0 ? (this.speed > 16 ? 'run' : 'walk') : 'idle';
    this.avatar.speed = chase ? 10 : 0;
    this.animDt += dt;
    if (this.lite) return;   // (far away: catches up when he is near again)
    const step = this.animDt;
    this.animDt = 0;
    this.avatar.update?.(step);
    // the reaper glides with his arms reaching forward in a chase
    if (this.V.float && chase) { this.avatar._swing?.('ArmL_Offset', -1.4); this.avatar._swing?.('ArmR_Offset', -0.9); }

    // the glows pulse (brighter and bigger in a chase); fire flickers
    const boost = chase ? 1.35 : 1;
    for (const s of this.sprites) {
      const k = s.flicker ? 0.8 + Math.random() * 0.4 : 1 + Math.sin(time * s.rate + s.phase) * 0.15;
      s.s.scale.setScalar(s.base * k * boost);
    }
    for (const c of this.capes) c.rotation.x = (chase ? 0.55 : 0.12) + Math.sin(time * (chase ? 7 : 1.6)) * (chase ? 0.15 : 0.05);
    this.animExtra?.(time, chase);
  }
}
