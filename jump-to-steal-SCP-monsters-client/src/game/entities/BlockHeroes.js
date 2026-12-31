// The characters that come out of the lucky blocks: 38 of them, one for every kind of block (see ROSTER in
// Heroes.js: stage by stage, in the order of the stage's block kinds). Monsters built of blocks: many-armed, masked,
// long-necked, fat, beasts on human bodies, mixed and burning ones (MonsterLooks.js, Monsters.js).
//
// The ids are the ones players' saves know: never change them, only what they look like.

import * as THREE from 'three';
import { MONSTERS } from './MonsterLooks.js';
import { glowMap } from './Effects.js';

const H = (id, name, look) => {
  const L = MONSTERS[look];
  return { id, name, sup: true, look: L, aura: L.aura || null, weapon: [look, L.hold ? 'hand' : 'none', '#ffffff'] };   // ('hand': they swing it, see HeroFight.js)
};

export const SUPERS = [
  // ---- stage 1 (6 kinds)
  H('webstrike', 'Giggle Grin', 'grinner'), H('arrowhawk', 'Hollow Hank', 'hollowman'), H('speedbolt', 'Four-Hand Frank', 'fourhands'), H('shadowcat', 'Hog Butcher', 'hogbutcher'), H('starsentinel', 'Sunny Stare', 'sunface'), H('irontyrant', 'Bull Brute', 'bullbrute'),
  // ---- stage 2 (3 kinds)
  H('ironace', 'Grabby Clump', 'clump'), H('nightwidow', 'Stringling', 'stringling'), H('clawfang', 'Wolf Walker', 'wolfwalker'),
  // ---- stage 3 (3 kinds)
  H('thunderborn', 'Masked Inmate', 'inmate'), H('valkyra', 'Bone Maw', 'bonemaw'), H('pantherking', 'Goat Priest', 'goatpriest'),
  // ---- stage 4 (3 kinds)
  H('duskwarden', 'Big Gulper', 'gulper'), H('stormweaver', 'Long Neck Lily', 'longneck'), H('optix', 'Shark Thug', 'sharkthug'),
  // ---- stage 5 (3 kinds)
  H('frostlock', 'Octo Man', 'octoman'), H('phoenixa', 'Ember Fiend', 'emberfiend'), H('magnar', 'Croc Boss', 'crocboss'),
  // ---- stage 6 (3 kinds)
  H('amazonia', 'Spider Nurse', 'spidernurse'), H('aquaro', 'Deep Angler', 'angler'), H('cursedblade', 'Crow Doctor', 'crowdoctor'),
  // ---- stage 7 (4 kinds)
  H('lanterna', 'Box Fiend', 'boxfiend'), H('scarlethex', 'Patch Bunny', 'patchbunny'), H('mystara', 'Cobra Queen', 'cobraqueen'), H('nightfang', 'Bat Ghoul', 'batghoul'),
  // ---- stage 8 (5 kinds)
  H('gammoth', 'Lion-Goat Chimera', 'chimera'), H('crimsongammoth', 'Magma Hulk', 'magmahulk'), H('venomaw', 'Three Faces', 'threefaces'), H('carnagex', 'Sack Scarecrow', 'scarecrow'), H('jadegiantess', 'Swamp Toad', 'swamptoad'),
  // ---- stage 9 (5 kinds)
  H('solaron', 'Sharkbear', 'sharkbear'), H('thundra', 'Deer Wraith', 'deerwraith'), H('hellblaze', 'Inferno Bull', 'infernobull'), H('silversurge', 'Bone Reaper', 'bonereaper'), H('mercred', 'The Watcher', 'watcher'),
  // ---- stage 10 (3 kinds)
  H('galaxion', 'Owl Scorpion', 'owlscorpion'), H('celestia', 'Hydra King', 'hydra'), H('omegaknight', 'Omega Devil', 'omegadevil'),
];
export const SUPER_BY_ID = Object.fromEntries(SUPERS.map((s) => [s.id, s]));

// the light of the rare ones' power round both hands
export function dressHero(hero) {
  const s = hero.spec, a = hero.avatar;
  hero.fx = [];
  if (!s.aura) return;
  for (const arm of a.elbows) {
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color: s.aura, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.position.set(0, a.wrist, 0.3);
    arm.add(glow);
    hero.fx.push(glow);
  }
}

// every frame: the hands' power pulses (power: 0..1, a blow landing or energy gathering)
export function animateHero(hero, t, power = 0) {
  (hero.fx || []).forEach((g, i) => g.scale.setScalar((1.9 + Math.sin(t * 5 + i * 2) * 0.3 + power * 2.6) / hero.avatar.k));
}
