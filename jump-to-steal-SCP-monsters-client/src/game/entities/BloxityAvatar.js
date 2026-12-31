// The Bloxity base character (static.bloxity.io/avatars/player.glb) with the player's
// equipped cosmetics, body proportions, procedural Roblox-style animations and Boxity emotes.
// Placement rules follow docs.bloxity.io ("Avatar / cosmetics").

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { WORLD } from '../../shared/gameData.js';
import { applyEmote, getEmote } from '../../bloxity/emotes.js';
import { boxityEnv } from '../../bloxity/boxityEnv.js';
import { bloxity } from '../../bloxity/bloxity.js';

const cdn = () => `${boxityEnv().staticUrl}/avatars`;
const skinApi = () => `${boxityEnv().apiUrl}/v1/avatar/skin-texture`;

const PART_MESH_NAMES = {
  head: 'default_head', arm_L: 'default_arm_L', arm_R: 'default_arm_R',
  leg_L: 'default_leg_L', leg_R: 'default_leg_R', torso: 'default_torso',
};
const PART_SLOT = {
  head: { key: 'headId', dir: 'head', suffix: '' },
  arm_L: { key: 'armLId', dir: 'arms', suffix: '_L' },
  arm_R: { key: 'armRId', dir: 'arms', suffix: '_R' },
  leg_L: { key: 'legLId', dir: 'legs', suffix: '_L' },
  leg_R: { key: 'legRId', dir: 'legs', suffix: '_R' },
  torso: { key: 'torsoId', dir: 'torso', suffix: '' },
};
const ACCESSORIES = {
  neckId: { slot: 'neck', bone: 'Spine2', origin: [0, 4.8, 0] },
  chestId: { slot: 'chest', bone: 'Spine2', origin: [0, 3.6, 0] },
  waistId: { slot: 'waist', bone: 'Spine1', origin: [0, 2.4, 0] },
};
const PAIRS = {
  handId: { slot: 'hand', left: 'ArmL2_leaf', right: 'ArmR2_leaf' },
  shoesId: { slot: 'shoes', left: 'LegL2_leaf', right: 'LegR2_leaf' },
};
const HEAD_FIELDS = new Set(['hatId', 'hairId', 'maskId']);   // (on Neck1 at (0, 0.8, 0), below)
const ABOVE_SPINE = new Set(['Spine2', 'ArmL_Offset', 'ArmL1', 'ArmL2', 'ArmR_Offset', 'ArmR1', 'ArmR2', 'Neck_Offset', 'Neck1']);

export const isEq = (id) => id !== undefined && id !== null && id !== '' && id !== '-1' && id !== 'undefined' && id !== -1;

export function skinUrlFor(eq = {}) {
  const skin = isEq(eq.skinId) ? eq.skinId : '0';
  let segs = '';
  if (isEq(eq.pantsId)) segs += `_pn${eq.pantsId}`;
  if (isEq(eq.shirtId)) segs += `_sh${eq.shirtId}`;
  if (isEq(eq.faceId)) segs += `_fc${eq.faceId}`;
  if (isEq(eq.makeupId)) segs += `_mu${eq.makeupId}`;
  return segs ? `${skinApi()}/s${skin}${segs}.png` : `${cdn()}/skins/${skin}.png`;
}

let basePromise = null;
function loadBase() {
  if (!basePromise) basePromise = new GLTFLoader().loadAsync(`${cdn()}/player.glb`);
  return basePromise;
}
export function preloadAvatar() {
  return loadBase().catch(() => null);
}

// Custom uploaded characters (equipped.characterId): their GLB is loaded once and cloned per player.
// Same 22 bones, names and rest rotations as player.glb, same 6.4-unit size with feet at y 0.
const charCache = new Map();
function loadCharacterGlb(url) {
  if (!charCache.has(url)) {
    charCache.set(url, new GLTFLoader().setCrossOrigin('anonymous').loadAsync(url).catch((err) => { charCache.delete(url); throw err; }));
  }
  return charCache.get(url);
}
// player.glb's rest inverses (model space): hands and shoes on a custom character keep these
let playerRestPromise = null;
function playerRestInverses() {
  if (!playerRestPromise) {
    playerRestPromise = loadBase().then((gltf) => {
      const scene = gltf.scene;
      scene.updateMatrixWorld(true);
      const inv = scene.matrixWorld.clone().invert();
      const out = {};
      scene.traverse((o) => { if (o.isBone) out[o.name] = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld).invert(); });
      return out;
    }).catch((err) => { playerRestPromise = null; throw err; });
  }
  return playerRestPromise;
}
const NO_PROPS = Object.freeze({});
// Boxity walk clips are authored at one stride per second at walking speed: this is the game's own
// walking speed (the 'walk' animation plays from 1.5 to 20 units/s), so the clip plays at speed / this
const WALK_CLIP_SPEED = 14;

const texCache = new Map();
function loadPixelTexture(url) {
  if (!texCache.has(url)) {
    texCache.set(url, new Promise((resolve, reject) => {
      new THREE.TextureLoader().setCrossOrigin('anonymous').load(url, (tex) => {
        tex.flipY = false;
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.colorSpace = THREE.SRGBColorSpace;
        resolve(tex);
      }, undefined, (err) => { texCache.delete(url); reject(err); });   // (asked for again next time)
    }));
  }
  return texCache.get(url);
}
// a plain skin tone on the body until its skin is there (on a slow connection it stood there all white)
let plainTex = null;
function plainSkin() {
  if (!plainTex) {
    plainTex = new THREE.DataTexture(new Uint8Array([222, 178, 140, 255]), 1, 1);
    plainTex.colorSpace = THREE.SRGBColorSpace;
    plainTex.needsUpdate = true;
  }
  return plainTex;
}
const objCache = new Map();
function loadObj(url) {
  if (!objCache.has(url)) objCache.set(url, new OBJLoader().loadAsync(url).catch((err) => { objCache.delete(url); throw err; }));
  return objCache.get(url).then((o) => o.clone());
}

const _m = new THREE.Matrix4();
const _m2 = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _one = new THREE.Vector3(1, 1, 1);
const _qa = new THREE.Quaternion();
const AX_X = new THREE.Vector3(1, 0, 0);
const AX_Z = new THREE.Vector3(0, 0, 1);

const PUNCH_SECONDS = 0.22;
const HOLD_ARM_ANGLE = -1.57; // both arms stretched straight out in front, the egg resting on top
const HOLD_UP_ANGLE = -2.95;  // both arms raised straight up over the head (holding an egg up high)
const HOLD_BLEND_SPEED = 7;

const sameSkeleton = (a, b) => a === b || (a.bones.length === b.bones.length
  && a.bones.every((bone, i) => bone === b.bones[i] && a.boneInverses[i].equals(b.boneInverses[i])));

export class BloxityAvatar {
  constructor({ equipped = {}, proportions = {}, skinUrl = null } = {}) {
    this.root = new THREE.Group();          // moved/rotated by Player; character faces +Z
    this.inner = new THREE.Group();
    this.inner.scale.setScalar(WORLD.avatarScale);
    this.root.add(this.inner);

    this.props = { ...proportions };
    this.equipped = {};
    this.pendingEquipped = { ...equipped };
    this.skinUrl = skinUrl;
    this.bones = {};      // name -> bone
    this.bind = {};       // name -> { p, q, s }
    this.lateral = {};    // name -> local axis matching model X
    this.restInverse = {};
    this.attachments = {}; // key -> object or [left, right]
    this.pairs = [];
    this.walkPhase = 0;
    this.time = 0;
    this.emote = null;     // { clip, t, weight }
    this.anim = 'idle';
    this.speed = 0;
    this.headHeight = 6.5 * WORLD.avatarScale;
    this.punchT = 0;       // seconds left of the chop swing
    this.holding = false;  // carrying an egg up in both hands
    this.holdK = 0;        // 0..1 blend into the holding pose
    this.character = null; // a custom uploaded character worn instead of player.glb ({ id, glbUrl, rig, ... })
    this.rigWant = undefined;   // the characterId the rig is built (or being built) for: '' = player.glb
    this.rigGen = 0;       // bumps on every rebuild: accessories still loading for an older rig are dropped
    this.eqSeq = 0;
    this.walk = null;      // the player's own walking animation clip (Boxity walks), null = the game's walk
    this.walkWant = '';
    this.walkT = 0;

    this.ready = this._load();
  }

  async _load() {
    await this._ensureRig(this.pendingEquipped);
    await this.setEquipped(this.pendingEquipped, this.skinUrl);
    return this;
  }

  // the proportions that apply: none on a custom character
  _props() {
    return this.character ? NO_PROPS : this.props;
  }

  // Builds the rig for this look: the player's custom character GLB when they wear one (and it loads),
  // else player.glb (else the offline box rig). true when the rig was (re)built.
  async _ensureRig(eq = {}) {
    const want = isEq(eq.characterId) ? String(eq.characterId) : '';
    if (this.model && want === this.rigWant) return false;
    this.rigWant = want;
    let char = null, scene = null;
    if (want) {
      char = await bloxity.characterFor(eq);
      if (char) {
        try {
          scene = (await loadCharacterGlb(char.glbUrl)).scene;
          this.playerRest = await playerRestInverses().catch(() => null);
        } catch (err) {
          console.warn('[avatar] custom character failed, drawing the regular avatar', err?.message || err);
          char = null; scene = null;
        }
      }
    }
    if (this.rigWant !== want) return false;   // (a newer look came meanwhile: that call builds it)
    if (!scene) {
      if (this.model && !this.character) return false;   // (already the regular avatar)
      try { scene = (await loadBase()).scene; } catch (err) { console.warn('[avatar] player.glb failed, using fallback rig', err); }
      if (this.rigWant !== want) return false;
    }
    this._clearRig();
    this.character = scene && char ? char : null;
    if (scene) this._setupGltf(SkeletonUtils.clone(scene));
    else this._setupFallback();
    const top = this.character?.rig?.fit?.head?.max?.[1];
    this.headTop = Number.isFinite(top) ? top : null;
    return true;
  }

  // takes the whole rig down (before another is built in its place)
  _clearRig() {
    this.rigGen++;
    try { this.kitHandle?.dispose?.(); } catch {}
    this.kitHandle = null; this.wasKit = false; this.kitFailed = null;
    for (const k of Object.keys(this.attachments)) this._detach(k);
    this.pairs = [];
    if (this.tool) { this.tool.parent?.remove(this.tool); this.toolPending = true; }
    if (this.model) this.inner.remove(this.model);
    this.model = null; this.skeleton = null; this.fallback = false;
    this.bones = {}; this.bind = {}; this.lateral = {}; this.restInverse = {};
    this.partMeshes = {}; this.origGeos = {};
    this.currentSkinUrl = null;
  }

  _setupGltf(model) {
    this.model = model;
    this.partMeshes = {};
    this.origGeos = {};
    const custom = !!this.character;
    const charTex = custom && this.character.textureUrl ? loadPixelTexture(this.character.textureUrl).catch(() => null) : null;
    model.traverse((c) => {
      if (c.isSkinnedMesh) {
        if (!this.skeleton) this.skeleton = c.skeleton;
        else if (sameSkeleton(this.skeleton, c.skeleton)) {
          // (the clone gave every body part its own copy of the same bones: one for all, so they are worked
          // out and sent to the graphics card once a frame, not six times)
          c.skeleton.dispose();
          c.bind(this.skeleton, c.bindMatrix);
        }
        c.castShadow = true;
        c.receiveShadow = false;
        c.frustumCulled = false;
        if (custom) {
          // a custom character keeps its own look: its own materials (its texture when the GLB has none)
          if (!c.material?.map && charTex) {
            const mat = c.material = (c.material?.clone?.() || new THREE.MeshStandardMaterial({ roughness: 0.85 }));
            charTex.then((tex) => { if (tex) { mat.map = tex; mat.needsUpdate = true; } });
          }
          return;
        }
        c.material = new THREE.MeshStandardMaterial({ color: 0xffffff, map: plainSkin(), metalness: 0, roughness: 0.85 });
        for (const [slot, name] of Object.entries(PART_MESH_NAMES)) {
          if (c.name.toLowerCase() === name.toLowerCase()) {
            this.partMeshes[slot] = c;
            this.origGeos[slot] = c.geometry;
          }
        }
      }
    });

    model.updateMatrixWorld(true);
    const modelInv = _m2.copy(model.matrixWorld).invert();
    for (const bone of this.skeleton.bones) {
      this.bones[bone.name] = bone;
      this.bind[bone.name] = { p: bone.position.clone(), q: bone.quaternion.clone(), s: bone.scale.clone() };
      const rest = new THREE.Matrix4().multiplyMatrices(modelInv, bone.matrixWorld);
      this.restInverse[bone.name] = rest.clone().invert();
      rest.decompose(_p, _q, _s);
      this.lateral[bone.name] = AX_X.clone().applyQuaternion(_q.clone().invert()).normalize();
    }
    // leaf bones are not always part of skeleton.bones
    model.traverse((o) => {
      if (o.isBone && !this.bones[o.name]) {
        this.bones[o.name] = o;
        const rest = new THREE.Matrix4().multiplyMatrices(modelInv, o.matrixWorld);
        this.restInverse[o.name] = rest.clone().invert();
      }
    });

    let neckOffsetBindY = 0;
    this.skeleton.bones.forEach((b, i) => {
      if (b.name === 'Neck_Offset') neckOffsetBindY = this.skeleton.boneInverses[i].clone().invert().elements[13];
    });
    this.neckOffsetBindY = neckOffsetBindY;
    this._patchSkeleton(model);

    this.inner.add(model);
  }

  // Width proportions edit bone matrices after the skeleton update (same as the Boxity test game).
  _patchSkeleton(model) {
    const patched = new Set();
    model.traverse((c) => {
      if (!c.isSkinnedMesh || patched.has(c.skeleton)) return;
      patched.add(c.skeleton);
      const skel = c.skeleton;
      const orig = skel.update.bind(skel);
      const bindPos = new Map();
      skel.bones.forEach((b, i) => bindPos.set(b.name, new THREE.Vector3().setFromMatrixPosition(skel.boneInverses[i].clone().invert())));
      const spine1X = bindPos.get('Spine1')?.x ?? 0;
      const CS = 0.8;
      const self = this;
      skel.update = function () {
        orig();
        const p = self._props();
        const sw = p.shoulderWidth ?? 1, lox = p.legOffsetX ?? 1, tsx = p.torsoScaleX ?? 1;
        if (sw === 1 && lox === 1 && tsx === 1) return;
        const bm = this.boneMatrices;
        for (let i = 0; i < this.bones.length; i++) {
          const name = this.bones[i].name, off = i * 16;
          if ((name === 'Spine1' || name === 'Spine2') && tsx !== 1) {
            bm[off] *= tsx; bm[off + 1] *= tsx; bm[off + 2] *= tsx; bm[off + 3] *= tsx;
          }
          if (ABOVE_SPINE.has(name) && tsx !== 1) {
            const bp = bindPos.get(name);
            if (bp) bm[off + 12] += (bp.x - spine1X) * (tsx - 1) * CS;
          }
          if (sw !== 1 && name.startsWith('Arm')) {
            const refX = bindPos.get(name.startsWith('ArmL') ? 'ArmL_Offset' : 'ArmR_Offset')?.x ?? 0;
            if (refX) bm[off + 12] += refX * (sw - 1) * CS;
          }
          if (lox !== 1 && name.startsWith('Leg')) {
            const refX = bindPos.get(name.startsWith('LegL') ? 'LegL_Offset' : 'LegR_Offset')?.x ?? 0;
            if (refX) bm[off + 12] += refX * (lox - 1) * CS;
          }
        }
      };
    });
  }

  // Offline fallback: a classic blocky rig built from boxes with the same bone names.
  _setupFallback() {
    const model = new THREE.Group();
    const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
    const box = (w, h, d, c, y) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
      m.position.y = y;
      m.castShadow = true;
      return m;
    };
    const pivot = (name, x, y, z, parent) => {
      const o = new THREE.Object3D();
      o.name = name;
      o.position.set(x, y, z);
      parent.add(o);
      return o;
    };
    const spine1 = pivot('Spine1', 0, 2.4, 0, model);
    spine1.add(box(2.4, 2.4, 1.2, 0x2f6fd6, 1.2));
    const neck = pivot('Neck1', 0, 2.4, 0, spine1);
    const head = box(1.6, 1.6, 1.6, 0xf5d142, 0.8);
    neck.add(head);
    const armL = pivot('ArmL_Offset', 1.8, 2.4, 0, spine1);
    armL.add(box(1.2, 2.4, 1.2, 0xf5d142, -1.2));
    const armR = pivot('ArmR_Offset', -1.8, 2.4, 0, spine1);
    armR.add(box(1.2, 2.4, 1.2, 0xf5d142, -1.2));
    const legL = pivot('LegL_Offset', 0.6, 2.4, 0, model);
    legL.add(box(1.2, 2.4, 1.2, 0x3fb04a, -1.2));
    const legR = pivot('LegR_Offset', -0.6, 2.4, 0, model);
    legR.add(box(1.2, 2.4, 1.2, 0x3fb04a, -1.2));
    for (const o of [spine1, neck, armL, armR, legL, legR]) {
      this.bones[o.name] = o;
      this.bind[o.name] = { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() };
      this.lateral[o.name] = AX_X.clone();
    }
    this.model = model;
    this.fallback = true;
    this.inner.add(model);
  }

  // ---------------------------------------------------------------------------

  async setEquipped(eq = {}, skinUrl = null) {
    if (!this.model) {
      this.pendingEquipped = { ...eq };
      if (skinUrl) this.skinUrl = skinUrl;
      return;
    }
    const seq = ++this.eqSeq;
    // a custom character put on or taken off: the rig is rebuilt and everything is drawn on it anew
    const rebuilt = await this._ensureRig(eq);
    if (seq !== this.eqSeq) return;   // (a newer look came meanwhile)
    let prev = rebuilt ? {} : this.equipped;
    this.equipped = { ...eq };
    this._loadWalk(eq);
    if (this.fallback) return;
    if (this.character) { this._dressCharacter(eq, prev); return; }

    // the platform character kit draws the whole look (skin, parts, every accessory, body shape)
    // when it can; while it dresses the rig nothing is swapped here
    // (its first look can take a while on a slow connection: the worn skin shows until then)
    if (!this.kitHandle && !this.currentSkinUrl) this._showSkin(skinUrl || bloxity.skinTextureUrlFor(eq) || skinUrlFor(eq));
    if (await this._dressWithKit(eq)) return;
    if (seq !== this.eqSeq || this.equipped.outfitKey !== eq.outfitKey) return;   // (a newer look came meanwhile)
    if (this.wasKit) { this.wasKit = false; prev = {}; this.currentSkinUrl = null; }   // (the kit is off now: draw it all by hand)

    const url = skinUrl || bloxity.skinTextureUrlFor(eq) || skinUrlFor(eq);
    if (url !== this.currentSkinUrl) this._showSkin(url);
    for (const [slot, info] of Object.entries(PART_SLOT)) {
      if (eq[info.key] !== prev[info.key]) this._swapPart(slot, eq[info.key]);
    }
    for (const key of ['hatId', 'hairId', 'maskId']) {
      if (eq[key] !== prev[key]) this._attachHeadItem(key, eq[key]);
    }
    if (eq.backId !== prev.backId) this._attachBack(eq.backId);
    // every bone-attached slot the SDK lists (hair, mask, neck, chest, waist, hand, shoes, held
    // items and any slot added later); the fixed table when the SDK is older or missing
    const slots = bloxity.accessorySlots();
    if (slots) {
      for (const sl of slots) {
        const key = sl?.field;
        if (!key || HEAD_FIELDS.has(key) || !sl.bone || eq[key] === prev[key]) continue;
        const a = { slot: sl.dir || sl.type, bone: sl.bone, origin: Array.isArray(sl.origin) ? sl.origin : [0, 0, 0] };
        if (sl.mirrorBone) this._attachPair(key, { ...a, left: sl.bone, right: sl.mirrorBone }, eq[key]);
        else if (sl.inheritScale === false) this._attachPair(key, { ...a, left: sl.bone, right: null }, eq[key]);
        else this._attachAccessory(key, a, eq[key]);
      }
    } else {
      for (const [key, a] of Object.entries(ACCESSORIES)) {
        if (eq[key] !== prev[key]) this._attachAccessory(key, a, eq[key]);
      }
      for (const [key, a] of Object.entries(PAIRS)) {
        if (eq[key] !== prev[key]) this._attachPair(key, a, eq[key]);
      }
    }
  }

  // A custom character: its own look stays (no skin texture, face, shirt, pants, body parts or
  // proportions); the accessories keep their player.glb placement, fitted to the character.
  _dressCharacter(eq, prev) {
    for (const key of ['hatId', 'hairId', 'maskId']) {
      if (eq[key] !== prev[key]) this._attachHeadItem(key, eq[key]);
    }
    if (eq.backId !== prev.backId) this._attachBack(eq.backId);
    const slots = bloxity.accessorySlots();
    const list = slots
      ? slots.filter((sl) => sl?.field && sl.bone && !HEAD_FIELDS.has(sl.field)).map((sl) => {
        const a = { slot: sl.dir || sl.type, bone: sl.bone, origin: Array.isArray(sl.origin) ? sl.origin : [0, 0, 0] };
        if (sl.mirrorBone) return [sl.field, { ...a, left: sl.bone, right: sl.mirrorBone }, true];
        if (sl.inheritScale === false) return [sl.field, { ...a, left: sl.bone, right: null }, true];
        return [sl.field, a, false];
      })
      : [...Object.entries(ACCESSORIES).map(([k, a]) => [k, a, false]), ...Object.entries(PAIRS).map(([k, a]) => [k, { ...a, origin: [0, 0, 0] }, true])];
    for (const [key, a, pair] of list) {
      if (eq[key] === prev[key]) continue;
      if (pair) this._attachPair(key, a, eq[key]);
      else this._attachAccessory(key, a, eq[key]);
    }
  }

  // The custom character's local placement under `bone` for an item whose player.glb model-space
  // placement is `placement`: M * placement (M from the SDK), or for an older character
  // scale(rig.anchors[bone]) * the regular local.
  _charLocal(bone, placement, regular) {
    const M = bloxity.characterMatrix(this.character, bone);
    if (M) return new THREE.Matrix4().fromArray(M).multiply(placement);
    return this._anchorScale(bone).multiply(regular);
  }

  _anchorScale(bone) {
    const a = this.character?.rig?.anchors?.[bone];
    const m = new THREE.Matrix4();
    if (Number.isFinite(a)) return m.makeScale(a, a, a);
    if (Array.isArray(a) && a.length >= 3 && a.every(Number.isFinite)) return m.makeScale(a[0], a[1], a[2]);
    if (a && Number.isFinite(a.x)) return m.makeScale(a.x, a.y ?? a.x, a.z ?? a.x);
    if (a && Number.isFinite(a.scale)) return m.makeScale(a.scale, a.scale, a.scale);
    return m;
  }

  // player.glb's rest inverse for a bone (what hands and shoes are placed by), the rig's own otherwise
  _restInv(bone) {
    return (this.character && this.playerRest?.[bone]) || this.restInverse[bone] || new THREE.Matrix4();
  }

  // Dresses the rig with Boxity's character kit (Legion.SDK.character) when it can draw this look.
  // false: the kit is off, older, or failed: the look is drawn by hand.
  async _dressWithKit(eq) {
    const key = eq.outfitKey;
    const kit = bloxity.characterKit(key);
    if (!kit) {
      if (this.kitHandle) { try { this.kitHandle.dispose?.(); } catch {} this.kitHandle = null; this.wasKit = true; }
      return false;
    }
    try {
      if (this.kitHandle) { await this.kitHandle.update(key); return true; }
      if (this.kitFailed === key) return false;
      const handle = await kit.dress({ THREE, GLTFLoader, root: this.model, outfitKey: key, proportions: 'game' });
      if (!handle) { this.kitFailed = key; return false; }
      this.kitHandle = handle;
      for (const k of Object.keys(this.attachments)) this._detach(k);   // (the kit draws them now)
      return true;
    } catch (err) {
      console.warn('[avatar] character kit failed, drawing the look by hand', err?.message || err);
      this.kitFailed = key;
      if (this.kitHandle) { this.kitHandle = null; this.wasKit = true; }
      return false;
    }
  }

  // the skin texture on the body (never on one the kit has dressed, or over a newer look)
  _showSkin(url) {
    this.currentSkinUrl = url;
    loadPixelTexture(url)
      .catch(() => loadPixelTexture(`${cdn()}/skins/0.png`))
      .then((tex) => { if (this.currentSkinUrl === url && !this.kitHandle && this.model && !this.character) this._applySkin(tex); })
      .catch(() => {});
  }

  setProportions(p = {}) {
    this.props = { ...p };
  }

  _applySkin(tex) {
    this.model.traverse((c) => {
      if (c.isSkinnedMesh && c.material) {
        c.material.map = tex;
        c.material.needsUpdate = true;
      }
    });
  }

  _swapPart(slot, itemId) {
    const target = this.partMeshes?.[slot];
    if (!target) return;
    if (!isEq(itemId)) {
      target.geometry = this.origGeos[slot];
      return;
    }
    const info = PART_SLOT[slot];
    new GLTFLoader().load(`${cdn()}/parts/${info.dir}/${itemId}${info.suffix}.glb`, (gltf) => {
      let sm = null, rm = null;
      gltf.scene.traverse((c) => {
        if (c.isSkinnedMesh && !sm) sm = c;
        else if (c.isMesh && !rm) rm = c;
      });
      if (!sm) { if (rm) target.geometry = rm.geometry; return; }
      const geo = sm.geometry.clone();
      const nameMap = new Map();
      this.skeleton.bones.forEach((b, i) => nameMap.set(b.name, i));
      const idx = new Map();
      sm.skeleton.bones.forEach((b, i) => { const ci = nameMap.get(b.name); if (ci !== undefined) idx.set(i, ci); });
      const si = geo.getAttribute('skinIndex');
      if (si) {
        for (let i = 0; i < si.array.length; i++) { const m = idx.get(si.array[i]); if (m !== undefined) si.array[i] = m; }
        si.needsUpdate = true;
      }
      target.geometry = geo;
    }, undefined, (err) => console.warn(`[avatar] part ${slot} failed`, err));
  }

  _detach(key) {
    const a = this.attachments[key];
    if (!a) return;
    for (const o of Array.isArray(a) ? a : [a]) o.parent?.remove(o);
    this.pairs = this.pairs.filter((p) => p.key !== key);
    delete this.attachments[key];
  }

  async _texturedObj(slotDir, id, field) {
    const urls = field ? bloxity.accessoryUrls(field, id) : null;   // (the SDK's CDN addresses when it has them)
    const [obj, tex] = await Promise.all([
      loadObj(urls?.mesh || `${cdn()}/items/${slotDir}/${id}.obj`),
      loadPixelTexture(urls?.texture || `${cdn()}/textures/${slotDir}/${id}.png`).catch(() => null),
    ]);
    obj.traverse((c) => {
      if (c.isMesh) {
        if (tex) { tex.flipY = true; tex.needsUpdate = true; }
        c.material = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide });
        c.castShadow = true;
      }
    });
    return obj;
  }

  // Hats, hair and masks: /items/hats/{id}.obj on bone Neck1 at local (0, 0.8, 0).
  async _attachHeadItem(key, id) {
    this._detach(key);
    if (!isEq(id) || !this.bones.Neck1) return;
    const gen = this.rigGen;
    try {
      const obj = await this._texturedObj('hats', id);
      if (this.equipped[key] !== id || gen !== this.rigGen) return;
      if (this.character) {
        obj.matrixAutoUpdate = false;
        obj.matrix.copy(this._charLocal('Neck1', new THREE.Matrix4().makeTranslation(0, 5.6, 0), new THREE.Matrix4().makeTranslation(0, 0.8, 0)));
      } else obj.position.set(0, 0.8, 0);
      this.bones.Neck1.add(obj);
      this.attachments[key] = obj;
    } catch (err) { console.warn('[avatar] head item failed', err); }
  }

  async _attachBack(id) {
    this._detach('backId');
    if (!isEq(id) || !this.bones.Spine2) return;
    const gen = this.rigGen;
    try {
      const obj = await this._texturedObj('back', id);
      if (this.equipped.backId !== id || gen !== this.rigGen) return;
      if (this.character) {
        obj.matrixAutoUpdate = false;
        obj.matrix.copy(this._charLocal('Spine2', new THREE.Matrix4().makeTranslation(0, 4.2, 0), new THREE.Matrix4()));
      }
      this.bones.Spine2.add(obj);
      this.attachments.backId = obj;
    } catch (err) { console.warn('[avatar] back item failed', err); }
  }

  // neck / chest / waist: local = restInverse(bone) * scale(tsx,1,1) * translate(origin)
  async _attachAccessory(key, a, id) {
    this._detach(key);
    if (!isEq(id) || !this.bones[a.bone]) return;
    const gen = this.rigGen;
    try {
      const obj = await this._texturedObj(a.slot, id, key);
      if (this.equipped[key] !== id || gen !== this.rigGen) return;
      obj.matrixAutoUpdate = false;
      obj.userData.accessory = a;
      this.bones[a.bone].add(obj);
      this.attachments[key] = obj;
      this._updateAccessoryMatrix(obj);
    } catch (err) { console.warn('[avatar] accessory failed', err); }
  }

  _updateAccessoryMatrix(obj) {
    const a = obj.userData.accessory;
    if (this.character) {
      // (fixed on a custom character: worked out once)
      if (!obj.userData.charLocal) {
        const at = new THREE.Matrix4().makeTranslation(a.origin[0], a.origin[1], a.origin[2]);
        obj.userData.charLocal = this._charLocal(a.bone, at, this._restInv(a.bone).clone().multiply(at));
        obj.matrix.copy(obj.userData.charLocal);
        obj.matrixWorldNeedsUpdate = true;
      }
      return;
    }
    const tsx = this.props.torsoScaleX ?? 1;
    obj.matrix.copy(this.restInverse[a.bone])
      .multiply(_m.makeScale(tsx, 1, 1))
      .multiply(_m2.makeTranslation(a.origin[0], a.origin[1], a.origin[2]));
    obj.matrixWorldNeedsUpdate = true;
  }

  // hand / shoes: a pair that follows the leaf bones' position + rotation only (right: null for a
  // single item that does the same, e.g. one held in a hand).
  async _attachPair(key, a, id) {
    this._detach(key);
    if (!isEq(id) || !this.bones[a.left] || (a.right && !this.bones[a.right])) return;
    const gen = this.rigGen;
    try {
      const left = await this._texturedObj(a.slot, id, key);
      if (this.equipped[key] !== id || this.kitHandle || gen !== this.rigGen) return;
      const o = a.origin || [0, 0, 0];
      const at = new THREE.Matrix4().makeTranslation(o[0], o[1], o[2]);
      const side = /R/.test(a.left) && !/L/.test(a.left) ? -1 : 1;
      const isHand = a.slot === 'hand' || /^ArmR|^ArmL/.test(a.left);
      // (a custom character: scale(rig.anchors[bone]) * player.glb's rest inverse * translate(origin))
      const lead = (bone) => (this.character ? this._anchorScale(bone) : new THREE.Matrix4());
      left.matrixAutoUpdate = false; this.model.add(left);
      this.pairs.push({ key, obj: left, bone: this.bones[a.left], local: lead(a.left).multiply(this._restInv(a.left)).multiply(at), side, isHand });
      const objs = [left];
      if (a.right) {
        const right = left.clone();
        right.matrixAutoUpdate = false; this.model.add(right);
        const localR = lead(a.right).multiply(this._restInv(a.right)).multiply(new THREE.Matrix4().makeScale(-1, 1, 1)).multiply(at);
        this.pairs.push({ key, obj: right, bone: this.bones[a.right], local: localR, side: -1, isHand });
        objs.push(right);
      }
      this.attachments[key] = objs;
    } catch (err) { console.warn('[avatar] pair accessory failed', err); }
  }

  _updatePairs() {
    if (!this.pairs.length) return;
    const modelInv = _m2.copy(this.model.matrixWorld).invert();
    const p = this._props();
    for (const pr of this.pairs) {
      _m.multiplyMatrices(modelInv, pr.bone.matrixWorld).decompose(_p, _q, _s);
      const shift = pr.isHand
        ? pr.side * 0.8 * (2 * ((p.shoulderWidth ?? 1) - 1) + 2 * ((p.torsoScaleX ?? 1) - 1))
        : pr.side * 0.8 * 0.6 * ((p.legOffsetX ?? 1) - 1);
      _p.x += shift;
      pr.obj.matrix.compose(_p, _q, _one).multiply(pr.local);
      pr.obj.matrixWorldNeedsUpdate = true;
    }
  }

  // ---------------------------------------------------------------------------

  // The player's chosen Boxity walk (equipped.walkId; '-1' keeps the game's own walk). Never throws:
  // an unknown id or a failed fetch keeps the game's walk.
  async _loadWalk(eq = {}) {
    const id = isEq(eq.walkId) ? String(eq.walkId) : '';
    if (id === this.walkWant) return;
    this.walkWant = id;
    if (!id) { this.walk = null; return; }
    const w = await bloxity.walkFor(eq);
    if (this.walkWant !== id) return;
    this.walk = w?.clip?.tracks ? { ...w.clip, loop: true } : null;
    this.walkT = 0;
  }

  playEmote(id) {
    const e = getEmote(id);
    if (!e?.clip) return;
    this.emote = { clip: e.clip, t: 0, weight: 0 };
  }

  punch() {
    this.punchT = PUNCH_SECONDS;
  }

  // Puts an object (built in world units, grip at the origin) into the right hand.
  setTool(object) {
    this.tool?.parent?.remove(this.tool);
    this.tool = object;
    this.toolPending = !!object;
  }

  // Runs while the rig is in its bind pose, so the tool's rest orientation is the same on any rig:
  // handle pointing forward, blade up, at world size.
  _attachTool() {
    const bone = this.bones.ArmR2_leaf || this.bones.ArmR2 || this.bones.ArmR_Offset;
    if (!bone) return;
    this.root.updateMatrixWorld(true);
    const rootQ = this.root.getWorldQuaternion(new THREE.Quaternion());
    const rootS = this.root.getWorldScale(new THREE.Vector3());
    const boneQ = bone.getWorldQuaternion(new THREE.Quaternion());
    const boneS = bone.getWorldScale(new THREE.Vector3());
    this.tool.quaternion.copy(boneQ.invert().multiply(rootQ));
    this.tool.scale.set(rootS.x / boneS.x, rootS.y / boneS.y, rootS.z / boneS.z);
    this.tool.position.set(0, this.fallback ? -2.4 : 0, 0);
    bone.add(this.tool);
    this.toolPending = false;
  }

  stopEmote() {
    this.emote = null;
  }

  _swing(name, angle) {
    const b = this.bones[name];
    const ax = this.lateral[name];
    if (!b || !ax || !angle) return;
    b.quaternion.multiply(_qa.setFromAxisAngle(ax, angle));
  }

  update(dt) {
    if (!this.model) return;
    this.time += dt;
    const t = this.time;
    const p = this._props();
    const h = p.height ?? 1, al = p.armLength ?? 1, hs = p.headScale ?? 1, nh = p.neckHeight ?? 1;
    this.inner.scale.set(WORLD.avatarScale, WORLD.avatarScale * h, WORLD.avatarScale);
    this.headHeight = (this.headTop ?? 6.5) * WORLD.avatarScale * h;

    // reset to bind pose
    for (const [name, d] of Object.entries(this.bind)) {
      const bone = this.bones[name];
      bone.position.copy(d.p);
      bone.quaternion.copy(d.q);
      bone.scale.copy(d.s);
      if (this.fallback) continue;
      if (name.startsWith('Arm')) bone.scale.y = d.s.y * al;
      if (name === 'Neck_Offset') {
        bone.position.y += (h - hs) * d.p.y;
        bone.position.y += this.neckOffsetBindY * (nh - 1) * 0.8;
      }
      if (name === 'Neck1') bone.scale.set(d.s.x * hs, d.s.y * (hs / h), d.s.z * hs);
    }

    if (this.toolPending) this._attachTool();

    const anim = this.anim;
    if (anim !== 'idle' && this.emote) this.emote = null;
    this.holdK += ((this.holding ? 1 : 0) - this.holdK) * Math.min(1, dt * HOLD_BLEND_SPEED);
    const armFree = 1 - this.holdK; // arm swings fade out while the hands hold an egg
    if (this.tool) this.tool.visible = this.holdK < 0.5;

    if (anim === 'walk' && this.walk) {
      // the player's own Boxity walk (one stride a second at walking speed); run, jump, fall and idle
      // stay the game's own
      this.walkT += dt * Math.min(2.5, Math.max(0.35, this.speed / WALK_CLIP_SPEED));
      this.walkPhase += dt * Math.min(24, 6 + this.speed * 0.35);   // (the carry bob keeps its beat)
      applyEmote(this.walk, this.walkT, this.bones, 1);
    } else if (anim === 'walk' || anim === 'run') {
      const k = Math.min(1.4, 0.55 + this.speed / 22);
      // (capped: at high Speed the legs would cycle so fast they strobe and look frozen)
      this.walkPhase += dt * Math.min(24, 6 + this.speed * 0.35);
      const s = Math.sin(this.walkPhase) * k;
      this._swing('LegL_Offset', s);
      this._swing('LegR_Offset', -s);
      this._swing('ArmL_Offset', -s * armFree);
      this._swing('ArmR_Offset', s * armFree);
    } else if (anim === 'jump' || anim === 'fall') {
      const up = (anim === 'jump' ? -2.9 : -2.5) * armFree;
      this._swing('ArmL_Offset', up);
      this._swing('ArmR_Offset', up);
      this._swing('LegL_Offset', anim === 'jump' ? -0.35 : 0.25);
      this._swing('LegR_Offset', anim === 'jump' ? 0.25 : -0.35);
    } else if (anim === 'ride') {
      // seated on the scooter: thighs forward, shins down to the floorboard, hands on the handlebar
      this._swing('LegL_Offset', -1.0);
      this._swing('LegR_Offset', -1.0);
      this._swing('LegL2', 1.05);
      this._swing('LegR2', 1.05);
      this._swing('ArmL_Offset', -1.05);
      this._swing('ArmR_Offset', -1.05);
      if (this.bones.Spine1) this.bones.Spine1.quaternion.multiply(_qa.setFromAxisAngle(this.lateral.Spine1 || AX_X, 0.08));
    } else if (anim === 'dance') {
      // a party dance: arms pumping overhead in turn, stepping from leg to leg, hips swaying
      const b = t * 6.5;
      this._swing('ArmL_Offset', -2.5 + Math.sin(b) * 0.7);
      this._swing('ArmR_Offset', -2.5 - Math.sin(b) * 0.7);
      this._swing('LegL_Offset', Math.max(0, Math.sin(b)) * -0.55);
      this._swing('LegR_Offset', Math.max(0, -Math.sin(b)) * -0.55);
      if (this.bones.Spine1) this.bones.Spine1.quaternion.multiply(_qa.setFromAxisAngle(AX_Z, Math.sin(b * 0.5) * 0.18));
      if (this.bones.Neck1) this.bones.Neck1.quaternion.multiply(_qa.setFromAxisAngle(AX_X, Math.abs(Math.sin(b)) * 0.2));
    } else if (anim === 'sit') {
      this._swing('LegL_Offset', -1.45);
      this._swing('LegR_Offset', -1.45);
      this._swing('ArmL_Offset', -1.25);
      this._swing('ArmR_Offset', -1.25);
    } else {
      // idle: subtle breathing / sway like the Boxity viewer
      const breathe = Math.sin(t * 1.8) * 0.015;
      const sway = Math.sin(t * 0.7) * 0.015;
      if (this.bones.Spine1) this.bones.Spine1.quaternion.multiply(_qa.setFromAxisAngle(AX_Z, sway));
      if (this.bones.Spine2 && !this.fallback) {
        this.bones.Spine2.scale.x *= 1 + breathe;
        this.bones.Spine2.position.y += breathe * 0.5;
      }
      this._swing('ArmL_Offset', Math.sin(t * 1.2) * 0.03);
      this._swing('ArmR_Offset', -Math.sin(t * 1.2) * 0.03);

      if (this.emote) {
        const e = this.emote;
        e.t += dt;
        e.weight = Math.min(1, e.weight + dt / 0.1);
        if (!applyEmote(e.clip, e.t, this.bones, e.weight)) this.emote = null;
      }
    }

    if (this.holdK > 0.001) {
      const bob = this.anim === 'walk' ? Math.sin(this.walkPhase * 2) * 0.06 : 0;
      const up = this.holdUp ? HOLD_UP_ANGLE : HOLD_ARM_ANGLE;
      this._swing('ArmL_Offset', (up + bob) * this.holdK);
      this._swing('ArmR_Offset', (up + bob) * this.holdK);
    }

    if (this.punchT > 0) {
      this.punchT = Math.max(0, this.punchT - dt);
      this._swing('ArmR_Offset', -Math.sin((this.punchT / PUNCH_SECONDS) * Math.PI) * 2.3);
    }

    this.root.updateMatrixWorld(true);
    for (const a of Object.values(this.attachments)) {
      if (!Array.isArray(a) && a.userData.accessory) this._updateAccessoryMatrix(a);
    }
    this._updatePairs();
  }

  dispose() {
    try { this.kitHandle?.dispose?.(); } catch {}
    this.kitHandle = null;
    this.root.parent?.remove(this.root);
    this.root.traverse((o) => {
      if (o.isMesh && !o.isSkinnedMesh) o.geometry?.dispose?.();
    });
  }
}
