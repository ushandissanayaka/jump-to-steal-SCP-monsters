// Achievements: records that never go down, kept in the player's profile (profile.achievements) and
// saved with it (Mongo / JSON), so they follow the player to any server and into their account when a
// guest signs in. Built only from what the server holds: its own counters and the player's save.

const num = (v, max = 1e15) => { const x = Number(v); return Number.isFinite(x) && x >= 0 ? Math.min(x, max) : 0; };
const MAX_FOUND = 500;

// updates the records from the profile (perSec: the cash per second just reported). true if any rose.
export function updateAchievements(prof, { perSec } = {}) {
  if (!prof) return false;
  const a = (prof.achievements ||= {});
  const sv = prof.save && typeof prof.save === 'object' ? prof.save : {};
  const meta = sv.meta && typeof sv.meta === 'object' ? sv.meta : {};
  const crew = Array.isArray(sv.crew) ? sv.crew : [];
  let changed = false;
  const up = (k, v) => { v = Math.floor(num(v)); if (v > (a[k] || 0)) { a[k] = v; changed = true; } };

  up('bestSpeed', prof.speed);
  up('bestJump', meta.jump);
  up('penLevel', num(sv.frame, 100) + 1);
  up('trampolineLevel', meta.tramp || 1);
  up('rebirths', prof.rebirths);
  up('boxesStolen', prof.eggsStolen);
  up('boxesOpened', prof.eggsHatched);
  up('mostInPen', crew.length);
  if (perSec != null) up('bestCashPerSec', perSec);

  // every kind of box ever opened into the pen
  const found = new Set(Array.isArray(a.found) ? a.found : []);
  const before = found.size;
  for (const c of crew) if (typeof c?.t === 'string' && found.size < MAX_FOUND) found.add(c.t.slice(0, 40));
  if (found.size !== before) { a.found = [...found]; changed = true; }
  up('kindsFound', found.size);

  // every superhero ever out of a box into the frame (the crew's c: the hero's id)
  const heroes = new Set(Array.isArray(a.heroes) ? a.heroes : []);
  const had = heroes.size;
  for (const c of crew) if (typeof c?.c === 'string' && /^[a-z]{2,24}$/.test(c.c) && heroes.size < 100) heroes.add(c.c);
  if (heroes.size !== had) { a.heroes = [...heroes]; changed = true; }
  up('heroesFound', heroes.size);
  return changed;
}
