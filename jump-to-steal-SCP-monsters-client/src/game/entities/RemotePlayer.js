// Another player in the room: their own Boxity character (their look comes from the room state as
// equipped ids), their name over their head, the egg they carry held up over their head, and their
// trail. They move smoothly towards where the room says they are.
//
// Only what everyone may see is shown: where they run, the egg they carry. The guardian chasing them
// and the ground shaking when they steal are theirs alone (each player's guardians only react to
// that player, on that player's screen).

import * as THREE from 'three';
import { BloxityAvatar } from './BloxityAvatar.js';
import { createNameTag } from './NameTag.js';
import { createEggMesh } from '../scenes/StartingPlace.js';
import { TrailRibbon } from './Trail.js';
import { Dog } from './Dog.js';
import { EGG_TIERS, WORLD } from '../../shared/gameData.js';
import { STAGE_TIERS } from './Heroes.js';
import { Glide } from '../../net/Glide.js';
import { TRAILS } from '../../shared/shopCatalog.js';

const EGG_Y = 6.5 * WORLD.avatarScale + 1.4;
const TAG_Y = 6.5 * WORLD.avatarScale + 1.2;

// every egg kind by its id (the room sends the id of the egg a player carries)
export const TIER_BY_ID = new Map();
for (const t of [...EGG_TIERS, ...Object.values(STAGE_TIERS).flat()]) if (!TIER_BY_ID.has(t.id)) TIER_BY_ID.set(t.id, t);

export class RemotePlayer {
  constructor(scene, state) {
    this.scene = scene;
    this.name = state.name;
    this.plot = state.plot;
    this.avatarKey = '';
    const look = parse(state.avatar);
    this.avatar = new BloxityAvatar({ equipped: look, proportions: look.props });
    this.avatarKey = state.avatar || '';
    this.hasDog = !!look.dog;
    this.group = new THREE.Group();
    this.group.add(this.avatar.root);
    this.group.position.set(state.x, state.y, state.z);
    scene.add(this.group);
    this.tag = createNameTag(state.name || 'Player');
    this.tag.position.y = TAG_Y;
    this.group.add(this.tag);
    this.eggGroup = new THREE.Group();
    this.eggGroup.position.set(0, EGG_Y, 0.2);
    this.group.add(this.eggGroup);
    this.carrying = '';
    this.trailId = '';
    this.trail = null;
    this.glide = new Glide(state.x, state.y, state.z, state.ry || 0);
    this.before = new THREE.Vector3();
  }

  // state: their PlayerState from the room (they glide through it on any signal: see Glide.js)
  update(dt, state, animate = true, physics = null) {
    const g = this.group.position, before = this.before.copy(g);
    const at = this.glide.step(dt, state, state.anim === 'idle' || state.anim === 'train');
    g.set(at.x, at.y, at.z);
    this.group.rotation.y = at.ry;
    if (at.jumped) before.copy(g);
    // their look changed
    if ((state.avatar || '') !== this.avatarKey) {
      this.avatarKey = state.avatar || '';
      const look = parse(this.avatarKey);
      this.avatar.setEquipped(look);
      this.avatar.setProportions(look.props);   // (their body shape)
      this.hasDog = !!look.dog;
    }
    // the egg over their head
    if ((state.carrying || '') !== this.carrying) {
      this.carrying = state.carrying || '';
      for (const c of [...this.eggGroup.children]) this.eggGroup.remove(c);
      const tier = TIER_BY_ID.get(this.carrying);
      if (tier) { const m = createEggMesh(tier, 1); m.scale.setScalar(1.9 * (tier.size || 1) * 0.85); this.eggGroup.add(m); }
    }
    if (this.eggGroup.children[0]) this.eggGroup.children[0].rotation.y += dt * 0.8;
    // their trail
    if ((state.trail || '') !== this.trailId) {
      this.trailId = state.trail || '';
      const t = TRAILS.find((x) => x.id === this.trailId);
      if (t && !this.trail) { this.trail = new TrailRibbon(); this.scene.add(this.trail.mesh); }
      this.trail?.setStyle(t ? { id: t.id, colors: t.colors } : null);
    }
    this.trail?.update(dt, g);
    // their little dog, at their side
    if (this.hasDog || this.dog) {
      this.dog ||= new Dog(this.scene);
      this.dog.shown = this.group.visible;
      this.dog.update(dt, this.hasDog, g, this.group.rotation.y, Math.abs(g.y - before.y) < 0.02, physics);
    }
    // the body: run / walk / jump as the room says, the arms up while carrying
    const a = this.avatar;
    const speed = dt > 0 ? Math.hypot(g.x - before.x, g.z - before.z) / dt : 0;
    a.anim = state.anim || (speed > 20 ? 'run' : speed > 1.5 ? 'walk' : 'idle');
    a.speed = speed;
    a.holding = !!this.carrying;
    a.holdUp = true;
    if (animate) a.update(animate === true ? dt : animate);   // (a number: the time since it last moved, see animLod.js)
  }

  set visible(v) { this.group.visible = v; if (this.trail) this.trail.mesh.visible = v && !!this.trailId; }

  dispose() {
    this.dog?.dispose();
    this.scene.remove(this.group);
    if (this.trail) this.scene.remove(this.trail.mesh);
    this.avatar.dispose?.();
  }
}

function parse(json) {
  try { return json ? JSON.parse(json) : {}; } catch { return {}; }
}
