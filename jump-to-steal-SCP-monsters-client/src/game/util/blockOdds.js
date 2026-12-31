// What a lucky block of these stages can give and how likely each is, with the player's Luck in it.
// The Shop shows these numbers and Game.giveEggs draws from the very same ones.

import { STAGE_TIERS } from '../entities/Heroes.js';
import { RANDOM_HERO } from '../../shared/worldCatalog.js';

// [{ t: the egg kind, p: 0..1 }], most likely first; luck: 0 none, 1 = +100%
export function blockOdds(stages, luck = 0) {
  const tiers = stages.flatMap((st) => STAGE_TIERS[st] || []).slice().sort((a, b) => (b.weight || 1) - (a.weight || 1));
  const w = tiers.map((t, i) => (t.weight || 1) * (1 + luck) ** (tiers.length > 1 ? i / (tiers.length - 1) : 0));
  const total = w.reduce((a, x) => a + x, 0);
  return tiers.map((t, i) => ({ t, p: w[i] / total })).sort((a, b) => b.p - a.p);
}

export const ALL_TIERS = [];
for (let st = 1; st <= 10; st++) for (const t of STAGE_TIERS[st]) if (!ALL_TIERS.includes(t)) ALL_TIERS.push(t);

// the HUD's Random Character: every hero there is
export function randomOdds() {
  const w = ALL_TIERS.map(RANDOM_HERO.weight), total = w.reduce((a, x) => a + x, 0);
  return ALL_TIERS.map((t, i) => ({ t, p: w[i] / total })).sort((a, b) => b.p - a.p);
}

export function pickFrom(odds) {
  let r = Math.random();
  for (const o of odds) { r -= o.p; if (r <= 0) return o.t; }
  return odds[0].t;
}
