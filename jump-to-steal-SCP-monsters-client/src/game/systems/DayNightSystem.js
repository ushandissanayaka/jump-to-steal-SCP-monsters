// The day / snow / night clock of the hub, five minutes each.
//
// (the sky is always dark: black, ash and fire colours; see DreamSmoke and Sky)
//
//   DAY      a red glow under black smoke; as it comes: "ALL EGGS RESET!", fresh blocks on every nest.
//   SNOW     soft white clouds cover the sky, snow falls (see Snowfall) and settles on the ground
//            bit by bit; over the last seconds the light turns to a pink winter dusk.
//   NIGHT    the sky goes dark with stars and a moon; the snow melts away.
//
// The blocks stay on their nests all the time (they can always be stolen). Before every change, for
// the last 10 seconds, the walls drop on the track with a thud (anyone on it is put back in the hub),
// counting down 10, 9 ... 1 with a picture of what is coming; they lift as the change comes.
//
// The clock runs off the wall clock (Date.now), so every player in a server sees the same time
// without the server having to send it. When the server sends its own clock, call sync().

import * as THREE from 'three';
import { snowCover } from '../util/materials.js';
import {
  CYCLE, CYCLE_LENGTH, WORLD, WORLD_NAMES, EGG_TIERS, STAGE2_EGGS, STAGE3_EGGS, STAGE4_EGGS, STAGE5_EGGS,
  STAGE6_EGGS, STAGE6_BIG, STAGE7_EGGS, STAGE7_BIG, STAGE8_EGGS, STAGE9_EGGS, STAGE10_EGGS, STAGE10_BIG,
} from '../../shared/gameData.js';

const WALL_SECONDS = 10; // the track's walls are down for the last 10 seconds before every change
const DUSK = 25;         // the winter dusk: the last seconds of the snow time
const NEXT = { day: 'snow', snow: 'night', night: 'day' };
const NAME = { day: 'Day', snow: 'Snow', night: 'Night' };

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const LIGHT = {
  day: { sun: '#ffd2a4', sunI: 1.75, sky: '#e8ccc0', ground: '#7a6a5a', hemiI: 1.45, fog: '#48201a', exposure: 1.0 },
  snow: { sun: '#ece4e0', sunI: 1.4, sky: '#d0c8c8', ground: '#7c7472', hemiI: 1.35, fog: '#433c3c', exposure: 1.0 },
  evening: { sun: '#ff8a48', sunI: 2.1, sky: '#f0a890', ground: '#7a5a42', hemiI: 1.45, fog: '#7c3418', exposure: 1.0 },
  night: { sun: '#ffd0b4', sunI: 1.35, sky: '#a89aa0', ground: '#4a4238', hemiI: 1.35, fog: '#23110e', exposure: 0.95 },
};

const _a = new THREE.Color();
const _b = new THREE.Color();
// day -> snow (s) -> dusk (e) -> night (n)
function mix3(key, s, e, n) {
  _a.set(LIGHT.day[key]).lerp(_b.set(LIGHT.snow[key]), s).lerp(_b.set(LIGHT.evening[key]), e);
  return _a.lerp(_b.set(LIGHT.night[key]), n);
}
const mixN = (key, s, e, n) => {
  let v = LIGHT.day[key];
  for (const [to, k] of [['snow', s], ['evening', e], ['night', n]]) v += (LIGHT[to][key] - v) * k;
  return v;
};

export class DayNightSystem {
  constructor({ sky, sun, hemi, scene, wall, place, ui, renderer }) {
    Object.assign(this, { sky, sun, hemi, scene, wall, place, ui, renderer });
    this.light = { s: 0, e: 0, n: 0, fall: 0, cover: 0 };
    this.offset = 0;      // seconds added to the clock (server sync / the T fast-forward key)
    this.phase = null;
    this.count = -1;
    this.feed = [];
    this.onChange = null;   // (phase) for Game: a new time has come
    this.onWallLand = null; // (name of what is coming) the walls have just landed
    this.shake = 0;
    wall.onLand = () => { this.shake = 0.6; this.onWallLand?.(NAME[NEXT[this.phase]]); };
  }

  // seconds into the current cycle
  time() {
    const t = (Date.now() / 1000 + this.offset) % CYCLE_LENGTH;
    return t < 0 ? t + CYCLE_LENGTH : t;
  }

  sync(serverCycleTime) {
    this.offset += serverCycleTime - this.time();
  }

  // jump to a few seconds before the next change (the T key and a click on the clock, only while
  // developing: in the real game everyone shares the room's clock)
  skipToNextPhase() {
    if (!import.meta.env.DEV) return;
    const t = this.time();
    const marks = [CYCLE.day, CYCLE.day + CYCLE.snow, CYCLE_LENGTH, CYCLE_LENGTH + CYCLE.day];
    this.offset += marks.find((m) => m - t > 3.5) - 3 - t;
  }

  // big: the stage's one big nest (it always holds that stage's big egg)
  pickTier(stage = 1, big = false) {
    const bigList = { 6: STAGE6_BIG, 7: STAGE7_BIG, 10: STAGE10_BIG }[stage];
    const list = (big && bigList) || [EGG_TIERS, EGG_TIERS, STAGE2_EGGS, STAGE3_EGGS, STAGE4_EGGS, STAGE5_EGGS, STAGE6_EGGS, STAGE7_EGGS, STAGE8_EGGS, STAGE9_EGGS, STAGE10_EGGS][stage] || EGG_TIERS;
    const total = list.reduce((a, t) => a + t.weight, 0);
    let r = Math.random() * total;
    for (const t of list) { r -= t.weight; if (r <= 0) return t; }
    return list[0];
  }

  notice(text, color = '#ffffff', ms = 3500) {
    this.ui.set({ notice: { text, color, until: Date.now() + ms, id: Math.random() } });
  }

  pushFeed(parts) {
    this.feed = [...this.feed, { parts, until: Date.now() + 7000, id: Math.random() }].slice(-3);
    this.ui.set({ feed: this.feed });
  }

  enter(phase, first) {
    this.phase = phase;
    // (fresh blocks every day; and when you join, whatever time it is)
    if (phase === 'day' || first) this.place.spawnEggs((stage, big) => this.pickTier(stage, big));
    if (!first) {
      if (phase === 'day') {
        this.notice('ALL EGGS RESET!');
        const special = this.place.eggSpots.find((s) => s.tier?.name === 'Secret' || s.tier?.name === 'Legendary');
        const where = () => WORLD_NAMES[Math.floor(Math.random() * WORLD_NAMES.length)];
        if (special) this.pushFeed([['A ', '#fff'], [`${special.tier.name.toUpperCase()} EGG`, special.tier.color], [' has spawned in ', '#fff'], [where(), '#c45bff'], ['!', '#fff']]);
        if (Math.random() < 0.5) this.pushFeed([['A ', '#fff'], ['COSMIC EGG', '#ff5bd8'], [' has spawned in ', '#fff'], [where(), '#4aa8ff'], ['!', '#fff']]);
      } else if (phase === 'snow') this.notice('Snow is falling!', '#dff2ff');
      else this.notice('Night is here... steal Lucky Blocks before the wall drops!', '#b8c4ff');
    }
    this.onChange?.(phase, first);
  }

  update(dt) {
    const t = this.place.cycleT = this.time();   // (the lucky blocks move by it too)
    const { day, snow, night } = CYCLE, nightAt = day + snow;
    const phase = t < day ? 'day' : t < nightAt ? 'snow' : 'night';
    const end = { day, snow: nightAt, night: CYCLE_LENGTH }[phase];
    const left = Math.max(1, Math.ceil(end - t));

    const first = this.phase === null;
    if (phase !== this.phase) this.enter(phase, first);

    // s: the snow sky, e: dusk (and the dawn's warm colours), n: night, all 0 .. 1;
    // fall: how hard it snows; cover: how much of the ground is white (it settles over the first 40
    // seconds, and melts as the night begins)
    let s = 0, e = 0, n = 0, fall = 0, cover = 0;
    if (phase === 'day') e = n = 1 - smooth(0, 2.5, t);
    else if (phase === 'snow') {
      s = smooth(day, day + 5, t);
      e = smooth(nightAt - DUSK, nightAt - 6, t) * 0.75;
      fall = smooth(day, day + 7, t);
      cover = smooth(day - 4, day + 40, t);
    } else {
      n = smooth(nightAt, nightAt + 1.2, t);
      e = 0.75 + 0.25 * n;
      s = 1 - smooth(nightAt + 1.2, nightAt + 6, t);
      fall = 1 - smooth(nightAt, nightAt + 6, t);
      cover = 1 - smooth(nightAt + 2, nightAt + 22, t);
    }
    // one egg in every stage grows through the day and the snow (0 at sunrise, 1 when night falls),
    // and stays that big all night
    this.place.growEggs?.(Math.min(1, t / nightAt));

    // the track's walls: down for the last WALL_SECONDS before every change, showing what is coming
    // and counting the seconds down; they lift the moment it comes
    if (left <= WALL_SECONDS) this.wall.showChange(NEXT[phase], left);
    else if (this.wall.state === 'down' || this.wall.state === 'dropping') this.wall.lift();
    this.wall.update(dt);

    // sky + light
    this.sky.setMix(e, n, s);
    this.sky.setCelestial(Math.min(1, t / nightAt), phase === 'night' ? (t - nightAt) / night : 0.5);
    this.sun.color.copy(mix3('sun', s, e, n));
    this.sun.intensity = mixN('sunI', s, e, n);
    this.hemi.color.copy(mix3('sky', s, e, n));
    this.hemi.groundColor.copy(mix3('ground', s, e, n));
    this.hemi.intensity = mixN('hemiI', s, e, n);
    if (this.scene.fog) this.scene.fog.color.copy(mix3('fog', s, e, n));
    this.renderer.toneMappingExposure = mixN('exposure', s, e, n);
    this.light = { s, e, n, fall, cover };
    snowCover.value = cover;
    this.place.nightMix = n; // the hub's magic dust shines brighter at night

    // the HUD clock
    this.ui.set({ clock: { label: `${NAME[NEXT[phase]]} in ${fmt(left)}`, icon: { day: 'sun', snow: 'snow', night: 'moon' }[phase], phase } });
    if (this.feed.length && this.feed[0].until < Date.now()) {
      this.feed = this.feed.filter((f) => f.until >= Date.now());
      this.ui.set({ feed: this.feed });
    }
    this.shake = Math.max(0, this.shake - dt);
  }

  // the sun's direction (for the shadow light): the moon's at night
  lightDir(out) {
    const s = this.sky.sunDir;
    // (from the south-ish side, so the hub-facing walls and signs are lit like in the reference)
    if (this.phase === 'night') return out.set(-0.3, 0.85, 0.45).normalize();
    return out.set(s.x, Math.max(0.35, s.y), Math.abs(s.z) * 0.9 + 0.35).normalize();
  }

  isNight() { return this.phase === 'night'; }
  inAlley(pos) { return pos.z < WORLD.wallZ - 1; }
}

// minutes and seconds, like 4:35 (and 0:09)
export function fmt(s) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
