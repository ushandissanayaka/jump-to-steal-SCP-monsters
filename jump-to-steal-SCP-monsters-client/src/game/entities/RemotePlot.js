// Another player's plot, as everyone in the room sees it: their frame (its level, with the floors
// and the slab dropping in when they upgrade), their characters standing on the floors (in the
// clothes they wear in that player's game), the eggs growing there, their trampoline, and their profile board over the gate (picture, name, cash, earnings, frame,
// characters).
//
// It is built from what that player's game sends (the 'plot' message, kept in the room as
// PlayerState.plotInfo) and changed only where that changes: a character added or sold, an egg put
// down or hatched, an upgrade. Characters further away than the draw distance are hidden and not
// animated, so a full room costs little.

import { Frame, FRAME_LEVELS, FLOOR_CAP, BASE_H } from './Frame.js';
import { characterFor, HERO_SCALE, Hero, standOnStage } from './Heroes.js';
import { SUPER_BY_ID } from './BlockHeroes.js';
import { HatchPod } from './EggPen.js';
import { Trampoline } from './Trampoline.js';
import { PowerTreadmill } from './PowerTreadmill.js';
import { ProfileBoard } from './ProfileBoard.js';
import { TIER_BY_ID } from './RemotePlayer.js';
import { skinById } from '../../shared/worldCatalog.js';
import { PLOT, plotCenter, plotToWorld } from '../../shared/gameData.js';
import { animStep } from '../util/animLod.js';

function parseInfo(json) {
  try { const v = JSON.parse(json || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}

export class RemotePlot {
  // plot: their plot number; st: their PlayerState
  constructor(scene, physics, plot, st, tier = 'high') {
    this.scene = scene;
    this.physics = physics;
    this.plot = plot;
    this.tier = tier;
    this.c = plotCenter(plot);
    this.frame = new Frame(scene, physics, this.c);
    this.items = [];          // what stands on the spots, in order: { key, hero | pod, at }
    this.info = {};
    this.json = null;
    this.board = new ProfileBoard(scene, physics, this.c, { name: st.name || 'Player', pfp: st.pfp || '', tag: 'THEIR PLOT' });
    this.name = st.name;
    this.pfp = st.pfp;
    this.apply(st, true);
  }

  // the room's state for this player changed (or may have): bring the plot up to date
  apply(st, first = false) {
    if (st.name !== this.name || st.pfp !== this.pfp) {
      this.name = st.name; this.pfp = st.pfp;
      this.board.setProfile({ name: st.name || 'Player', pfp: st.pfp || '', tag: 'THEIR PLOT' });
    }
    if (st.plotInfo !== this.json) {
      this.json = st.plotInfo;
      this.info = parseInfo(st.plotInfo);
      this.infoAt = performance.now();
      this.build(first);
    }
    const def = this.frame.def;
    this.board.update({ cash: st.cash || 0, perSecond: this.info.ps || 0, frame: def.name, frameColor: def.glow, characters: (this.info.crew || []).length });
  }

  build(first) {
    const info = this.info;
    // the frame: its level (an upgrade drops the new floor in, as in their own game)
    const lv = Math.max(0, Math.min(FRAME_LEVELS.length - 1, info.lv | 0));
    const skin = skinById(info.sk), skinOn = skin.look ? skin : null;   // (their base skin)
    if (lv !== this.frame.level || skinOn !== (this.frame.skin || null)) {
      this.frame.level = lv;
      this.frame.skin = skinOn;
      this.frame.build();
      if (first) this.frame.endDrop(true);   // (already built when we arrive: no drop)
    }
    // the trampoline: every owned pen has one, in front of it left of the gate (only looked at)
    const tj = info.tj || 1;
    const tp = plotToWorld(this.c, -47, -PLOT.depth / 2 - 24), mp = plotToWorld(this.c, 47, -PLOT.depth / 2 - 24);
    if (!this.tramp) this.tramp = new Trampoline(this.scene, tp.x, tp.z, tj, null, this.tier);
    else if (tj === this.tramp.level + 1 && !first) this.tramp.upgrade();   // (with the upgrade magic)
    else this.tramp.setLevel(tj);
    // the Speed treadmill: in front of it right of the gate (only looked at)
    const tm = info.tm || 1;
    if (!this.mill) this.mill = new PowerTreadmill(this.scene, mp.x, mp.z, tm, null, this.tier, this.c.ry);
    else if (tm === this.mill.level + 1 && !first) this.mill.upgrade();   // (with the storm)
    else this.mill.setLevel(tm);
    // the characters and the eggs, on the spots in order (ten to a floor, floor by floor, then the
    // waiting spots), as in their game
    const f = this.frame;
    const capped = f.floors.flatMap((fl) => fl.slice(0, FLOOR_CAP));
    const order = [...capped, ...f.pads.filter((p) => !capped.includes(p)), ...f.extras];
    const want = [
      ...(info.crew || []).map(([t, v, c, s]) => ({ key: `c:${t}:${v | 0}:${c || ''}`, t, v: v | 0, c, s })),
      ...(info.pods || []).map(([t, left, total, s]) => ({ key: `p:${t}`, t, pod: true, left: left | 0, total: total | 0, s })),
    ].filter((w) => TIER_BY_ID.has(w.t)).slice(0, order.length);
    const gate = plotToWorld(this.c, 0, -PLOT.depth / 2 - 30);   // (the characters face out of the gate)
    // each on the spot it stands on in their game (when known and not doubled), else in order
    const used = new Set();
    const spotOf = want.map((w) => { const p = Number.isInteger(w.s) && w.s >= 0 ? f.spots[w.s] : null; if (!p || used.has(p)) return null; used.add(p); return p; });
    const rest = order.filter((p) => !used.has(p));
    let ri = 0;
    want.forEach((w, i) => {
      const at = spotOf[i] || rest[ri++];
      if (!at) return;
      let it = this.items[i];
      if (it && it.key !== w.key) { this.removeItem(it); it = null; }
      if (!it) {
        const tier = TIER_BY_ID.get(w.t);
        if (w.pod) {
          const pod = new HatchPod(this.scene, at.x, at.z, tier, { y: at.y });
          it = { key: w.key, pod };
        } else {
          const { stage, spec } = characterFor(tier);
          const ry = Math.atan2(gate.x - at.x, gate.z - at.z);   // (facing the gate)
          const sup = SUPER_BY_ID[w.c] || spec;   // (the superhero that came out of their box)
          const hero = new Hero(this.scene, sup, HERO_SCALE[stage - 1], at.x, at.z, ry, [tier.name, tier.labelColor || tier.color], at.y);
          it = { key: w.key, hero };
        }
        it.at = at;
        this.items[i] = it;
      } else if (it.at !== at) {
        // the same thing on another spot (an upgrade lays everything out again)
        it.at = at;
        if (it.hero) it.hero.moveTo(at.x, at.y, at.z);
        else it.pod.moveTo?.(at.x, at.y, at.z);
      }
      if (it.hero) standOnStage(it.hero, f, at, BASE_H);   // (on their round stage, fighting, as in their own game)
      // an egg's timer as their game counts it (only put right when it is a few seconds out)
      if (it.pod && w.total > 0) {
        const t = Math.max(0, w.total - w.left);
        if (Math.abs(it.pod.total - w.total) > 0.5) it.pod.total = w.total;
        if (Math.abs(it.pod.t - t) > 3 && it.pod.state === 'growing') it.pod.t = t;
      }
    });
    for (let i = want.length; i < this.items.length; i++) this.removeItem(this.items[i]);
    this.items.length = Math.min(this.items.length, want.length);
    // the slots' plates: what stands on each ("Empty" / "Egg" / what the character earns)
    for (const s of f.spots) s.shown = null;
    want.forEach((w, i) => { if (order[i]) order[i].shown = w.pod ? 'egg' : { rate: TIER_BY_ID.get(w.t)?.rate || 0 }; });
  }

  removeItem(it) {
    if (!it) return;
    if (it.hero) {
      this.scene.remove(it.hero.group, it.hero.label);
      it.hero.avatar?.dispose?.();
    }
    if (it.pod) it.pod.dispose();
  }

  // cam: the camera's position; drawDistance: how far away things are drawn; animate: this frame
  // animates (low-end devices animate every other frame); owner: their PlayerState (training?)
  update(dt, time, cam, drawDistance, scaleUniform) {
    this.frame.update(dt, time);
    for (const it of this.items) {
      const o = it.hero ? it.hero.group.position : it.pod.group.position;
      const near = Math.hypot(o.x - cam.x, o.z - cam.z) < drawDistance;
      if (it.hero) {
        it.hero.visible = near;
        const step = near ? animStep(it.hero, o.x, o.z, dt) : 0;
        if (step) it.hero.update(step, time, null);
      } else {
        it.pod.group.visible = near;
        it.pod.update(dt, time);
      }
    }
    // (far off they are not drawn and stand still)
    for (const m of [this.tramp, this.mill]) if (m) m.group.visible = Math.hypot(m.x - cam.x, m.z - cam.z) < Math.min(drawDistance, 520);
    if (this.tramp?.group.visible) this.tramp.update(dt, time, scaleUniform);
    if (this.mill?.group.visible) this.mill.update(dt, time, false, scaleUniform);
  }

  dispose() {
    for (const it of this.items) this.removeItem(it);
    this.items = [];
    this.frame.dispose();
    this.tramp?.dispose();
    this.mill?.dispose();
    this.board.dispose();
  }
}
