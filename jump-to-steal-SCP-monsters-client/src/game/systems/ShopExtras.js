// The part of Game behind the big Shop window, Base Skins, Quests, the Index's collection, the
// SELL / HOME / PLAZA buttons and trading: these methods are put onto Game (see the end of Game.js).
// Everything bought here is paid with the player's own cash.

import { START_POINT, formatNumber } from '../../shared/gameData.js';
import {
  WORLD_BLOCKS, COOL_BLOCK, JAIL, GIFT_PASSES, SHOP_HEROES, FREE_HERO, RANDOM_HERO, passById, passPrice, CASH_BAGS, TIME_SKIPS, skipAdd, skipPrice, MONEY_BOOSTS, FREE_MONEY, freeMoneyLeft,
  skinById, BASE_SKINS, QUESTS, questPeriod, questState, COLLECT_EVERY, collectReward, PLAY_BOOST_MAX, FRIEND_BOOST, TRADE_MAX,
} from '../../shared/worldCatalog.js';
import {
  petSellValue, TRAILS, RAID_ITEMS, raidCash, raidCoinsFor, FROST_PER_OPEN, WINTER_FROST, GRADES, gradeOf, gradeNo, GEMS_START, GEMS_PER_QUEST, gemPrice,
  CARRY_MORE, carryCapOf, craftOdds, WORLD2_REBIRTHS,
} from '../../shared/shopCatalog.js';
import { MUTATIONS, LUCKY_BLOCKS } from '../../shared/storeCatalog.js';
import { ROSTER, characterFor } from '../entities/Heroes.js';
import { SUPER_BY_ID } from '../entities/BlockHeroes.js';
import { TIER_BY_ID } from '../entities/RemotePlayer.js';
import { randomOdds, pickFrom, ALL_TIERS } from '../util/blockOdds.js';

// the hero an egg kind stands for (the one its pictures show)
export function heroOfTier(tier) {
  const { stage, spec } = characterFor(tier);
  return ROSTER[stage].find((s) => s === spec) || spec;
}
// has every hero of this rarity been found? { have, all }
export function rarityFound(meta, name) {
  const list = ALL_TIERS.filter((t) => t.name === name);
  return { have: list.filter((t) => meta?.discovered?.[t.id]).length, all: list.length };
}
// every hero found so far, each mutation counting as its own
export const foundCount = (meta) => Object.keys(meta?.discovered || {}).filter((id) => TIER_BY_ID.has(id)).length + Object.keys(meta?.foundMut || {}).length;

// a block that always holds a hero of this rarity: which one, by their weights
function rarityOdds(name) {
  const list = ALL_TIERS.filter((t) => t.name === name), all = list.reduce((a, t) => a + 1 / t.rate, 0);
  return list.map((t) => ({ t, p: 1 / t.rate / all }));   // (the richer, the rarer)
}

// (Everything is bought with dollars. Raid Coins, Frost Coins and Grade Gems belong to shops that are not in
// this lobby: they are still counted, never shown.)
export const shopExtras = {
  // ---------------------------------------------------------------- buying
  // true when this kind belongs here (see Game.storeBuy)
  buyExtra(kind, id, n = 1) {
    const m = this.meta;
    const say = (t, c = '#5dff4a') => { this.pushMeta(); this.pushStats(); this.toast(t, c); this.audio?.upgrade(true); this.fx?.burst(this.player.pos.clone().setY(4), c, 24, 16); };
    const stock = (it) => {
      const left = (m.stock?.[it.id] || 0) - Date.now();
      if (left > 0) this.toast(`Back in stock in ${Math.ceil(left / 60_000)} min`, '#ffb04a');
      return left <= 0;
    };
    if (kind === 'world') {
      const b = [COOL_BLOCK, ...WORLD_BLOCKS].find((x) => x.id === id), buy = b?.buys.find((x) => x.n === n);
      if (!buy) return true;
      // (never pay for a block that has nowhere to go)
      const room = this.frame.freeSpotsCapped().length;
      if (room < n) { this.toast(room ? `Only ${room} free spot${room === 1 ? '' : 's'} in your base! Upgrade it or sell characters.` : 'Your base is full! Upgrade it or sell characters.', '#ff6a6a'); return true; }
      if (!this.payCash(buy.cash)) return true;
      this.giveEggs(b.odds ? b.odds.map(([t, p]) => ({ t: TIER_BY_ID.get(t), p })) : b.stages, n);
      say(`${n > 1 ? `${n} ` : ''}${b.name} Lucky Block${n > 1 ? 's' : ''} landed in your base!`, '#ff9af0');
    } else if (kind === 'hero' || kind === 'freeHero') {
      const it = kind === 'hero' ? SHOP_HEROES.find((x) => x.tier === id) : { tier: FREE_HERO, cash: 0 };
      const tier = TIER_BY_ID.get(it?.tier);
      if (!tier || (kind === 'freeHero' && m.bought.freeHero)) return true;
      const sup = heroOfTier(tier);
      if (kind === 'hero' && this.ownsHero(sup.id)) { this.toast(`You have ${sup.name} already!`, '#ffe14a'); return true; }
      if (!this.roomForHero() || !this.payCash(it.cash)) return true;
      if (kind === 'freeHero') m.bought.freeHero = true;
      const h = this.placeHero(tier, this.ownsHero(sup.id) ? null : sup);
      say(`${h.spec?.name || 'Your character'} joined your base! +$${formatNumber(tier.rate)}/s`, '#ffe14a');
    } else if (kind === 'random') {
      if (!this.roomForHero() || !this.payCash(RANDOM_HERO.cash)) return true;
      const tier = pickFrom(randomOdds()), h = this.placeHero(tier);
      say(`${tier.name}! ${h.spec?.name} joined your base! +$${formatNumber(tier.rate)}/s`, '#ff9af0');
    } else if (kind === 'jail') {
      // every guardian is locked in for a while (buying again adds more time)
      if (!this.payCash(JAIL.cash)) return true;
      this.jailUntil = Math.max(Date.now(), this.jailUntil || 0) + JAIL.secs * 1000;
      this.ui.set({ jail: this.jailUntil });
      this.slamShake = Math.max(this.slamShake || 0, 0.4);
      say(`All guardians jailed for ${Math.ceil((this.jailUntil - Date.now()) / 1000)} seconds! Go steal!`, '#ffe14a');
    } else if (kind === 'pass') {
      const p = passById(id);
      if (!p || m.passes[id] || !this.payCash(passPrice(p, m.passes))) return true;
      m.passes[id] = true;
      if (id === 'coil') m.bounceOff = false;
      this.applyJump();
      say(id === 'coil' ? 'Bouncy Coil on! Every jump bounces 3 more times' : id === 'speed2x' ? 'Speed Shoes on! You run much faster' : `${p.name} unlocked!`, '#ffe14a');
    } else if (kind === 'bag') {
      const b = CASH_BAGS.find((x) => x.id === id);
      if (!b || !stock(b) || !this.payCash(b.cash)) return true;
      (m.stock ||= {})[b.id] = Date.now() + b.wait;
      this.stats.cash += b.add;
      say(`+$${formatNumber(b.add)}!`);
    } else if (kind === 'money' || kind === 'freeMoney') {
      const b = kind === 'money' ? MONEY_BOOSTS.find((x) => x.id === id) : FREE_MONEY;
      if (!b) return true;
      if (kind === 'freeMoney') {
        const left = freeMoneyLeft(m);
        if (left > 0) { this.toast(`Free x2 Money again in ${Math.ceil(left / 60_000)} min`, '#ffb04a'); return true; }
        m.freeMoneyAt = Date.now() + b.wait;
      } else if (!this.payCash(b.cash)) return true;
      m.boosts.cash2x = Math.max(Date.now(), m.boosts.cash2x || 0) + b.mins * 60_000;
      say(`x2 Money for ${b.mins} minutes!`);
    } else if (kind === 'skip') {
      const t = TIME_SKIPS.find((x) => x.id === id);
      if (!t || !stock(t)) return true;
      const add = skipAdd(t, this.perSec);
      if (!this.payCash(skipPrice(t, this.perSec))) return true;
      (m.stock ||= {})[t.id] = Date.now() + t.wait;
      this.stats.cash += add;
      say(`${t.hours} hour${t.hours > 1 ? 's' : ''} skipped! +$${formatNumber(add)}`);
    } else if (kind === 'skin') {
      const s = BASE_SKINS.find((x) => x.id === id);
      if (!s || this.hasSkin(s) || !this.payCash(s.cash)) return true;
      (m.skins ||= {})[id] = true;
      say(`${s.name} unlocked!`, s.look.glow);
      this.equipSkin(id);
    } else return false;
    return true;
  },

  roomForHero() {
    if (this.frame.freeSpotsCapped().length) return true;
    this.toast('Your base is full! Upgrade it or sell characters.', '#ff6a6a');
    return false;
  },

  // a hero of this kind steps straight onto a free stage (sup: that very hero; else one you have not got)
  placeHero(tier, sup = null, variant = null, mut = 0, grade = 0) {
    const pad = this.frame.freeSpotsCapped()[0];
    if (!pad) return null;
    const d = this.dressFor(tier, variant);
    const h = this.crewHero(sup || this.pickHero(tier, d.stage), d.stage, pad, this.gateFacing(pad), tier);
    pad.hero = h;
    h.floor = pad.floor;
    h.variant = d.variant;
    this.heroes.push(h);
    h.fresh = true;
    this.joinCrew(h, tier);
    if (gradeOf(grade)) h.grade = grade;
    if (mut > 0 || h.grade) { this.setMutation(h, Math.min(MUTATIONS.length - 1, mut | 0)); this.recomputeIncome(); }
    this.saveSoon();
    return h;
  },

  // ---------------------------------------------------------------- base skins
  hasSkin(s) {
    if (s.id === 'default' || this.meta.skins?.[s.id]) return true;
    const f = rarityFound(this.meta, s.need);
    return f.all > 0 && f.have >= f.all;
  },
  equipSkin(id) {
    const s = skinById(id);
    if (!this.hasSkin(s) || (this.meta.skin || 'default') === s.id) return;
    this.meta.skin = s.id;
    this.applySkin();
    this.pushMeta();
    this.pushStats();
    this.audio?.upgrade(true);
    this.toast(`${s.name} on! +${s.pct}% cash`, s.look?.glow || '#ffe14a');
  },
  // the frame in the skin's colours (it is only built again when they really change)
  applySkin() {
    const s = skinById(this.meta?.skin);
    if (!this.frame || (this.frame.skin?.id || 'default') === s.id) return;
    this.frame.skin = s.look ? s : null;
    this.frame.build();
    this.place.myPads = this.frame.pads;
    this.arrangeCrew();
  },

  // ---------------------------------------------------------------- quests
  bumpQuest(key, n = 1) {
    if (!this.meta || this.restoring) return;
    const q = (this.meta.quests ||= {});
    for (const kind of Object.keys(QUESTS)) {
      const id = questPeriod(kind).id;
      if (q[kind]?.id !== id) q[kind] = { id, c: {}, done: {} };   // (a new day / week / month)
      const s = q[kind], list = QUESTS[kind].filter((x) => x.key === key);
      const before = s.c[key] || 0;
      s.c[key] = before + n;
      for (const x of list) if (before < x.n && s.c[key] >= x.n) this.toast(`Quest done: ${x.name}! Claim it in Quests.`, '#ffe14a');
    }
    this.pushMeta();
  },
  claimQuest(kind, id) {
    const x = QUESTS[kind]?.find((q) => q.id === id), s = questState(this.meta, kind);
    if (!x || s.done[id] || (s.c[x.key] || 0) < x.n) return;
    const r = x.reward;
    let text = '';
    if (r.mins) { const add = this.perSec * r.mins * 60; this.stats.cash += add; text = `+$${formatNumber(add)}`; }
    else if (r.jump) { this.meta.jump = (this.meta.jump || 0) + r.jump; this.applyJump(); text = `+${formatNumber(r.jump)} Jump`; }
    else if (r.speed) { this.stats.speed += r.speed; text = `+${formatNumber(r.speed)} Speed`; }
    else if (r.block) {
      if (!this.roomForHero()) return;   // (kept to claim later)
      this.giveEggs(r.block, 1); text = 'a Lucky Block landed in your base!';
    }
    s.done[id] = true;
    this.meta.gradeGems = this.gradeGems + GEMS_PER_QUEST;
    this.pushMeta();
    this.pushStats();
    this.audio?.upgrade(true);
    this.fx?.burst(this.player.pos.clone().setY(4), '#ffe14a', 30, 20);
    this.toast(`Quest reward: ${text}`, '#ffe14a');
  },

  // ---------------------------------------------------------------- the index's collection
  claimCollection() {
    const k = this.meta.collected || 0;
    if (foundCount(this.meta) < (k + 1) * COLLECT_EVERY) return;
    const r = collectReward(k);
    this.meta.collected = k + 1;
    this.stats.cash += r.cash;
    this.meta.jump = (this.meta.jump || 0) + r.jump;
    this.applyJump();
    this.pushMeta();
    this.pushStats();
    this.audio?.upgrade(true);
    this.toast(`Collection reward: +$${formatNumber(r.cash)} and +${r.jump} Jump!`, '#ffe14a');
  },

  // ---------------------------------------------------------------- the running boosts
  // +1% cash for every minute played this visit; and for friends: the invite and everyone in your room
  get playBoost() { return Math.min(PLAY_BOOST_MAX, Math.floor(this.time / 60)); },
  get friendBoost() {
    const others = Math.max(0, (this.net?.room?.state?.players?.size || 1) - 1);
    return (this.meta?.invited ? FRIEND_BOOST.invite : 0) + others * FRIEND_BOOST.each;
  },
  // once a second (see Game's income)
  tickExtras() {
    const live = (this.net?.liveEvents || []).length;
    this.ui.set({ boosts: { play: this.playBoost, friend: this.friendBoost, event: live } });
    this.playT = (this.playT || 0) + 1;
    if (this.playT >= 60) { this.playT = 0; this.bumpQuest('play'); }
    if (this.ui.get().popup === 'trade') this.pushTraders();
  },

  // ---------------------------------------------------------------- the lobby's shops and machines
  // Raid Coins for every stolen block brought home, Frost Coins for every one opened
  earnRaidCoins(stage) {
    const n = raidCoinsFor(stage);
    this.meta.raidCoins = (this.meta.raidCoins || 0) + n;
    this.pushMeta();
  },
  earnFrost() { this.meta.frostCoins = (this.meta.frostCoins || 0) + FROST_PER_OPEN; this.pushMeta(); },

  // for Raid Coins, or (cash) for your own cash
  buyRaid(id, cash = false) {
    const it = RAID_ITEMS.find((x) => x.id === id), have = this.meta.raidCoins || 0;
    if (!it || (it.wheel && this.meta.raidWheel)) return;
    const blocks = !it.mins && !it.wheel, add = it.mins ? this.perSec * it.mins * 60 : 0;
    if (blocks && !this.roomForHero()) return;   // (never pay for what has nowhere to go)
    if (cash) {
      const key = `raid_${id}`, left = (this.meta.stock?.[key] || 0) - Date.now();
      if (it.wait && left > 0) { this.toast(`Back in stock in ${Math.ceil(left / 60_000)} min`, '#ffb04a'); return; }
      if (it.mins && add < 1) { this.toast('You earn nothing yet: open a Lucky Block first!', '#ffb04a'); return; }
      if (!this.payCash(raidCash(it, this.perSec))) return;
      if (it.wait) (this.meta.stock ||= {})[key] = Date.now() + it.wait;
    } else if (have < it.coins) {
      this.toast(`You need ${it.coins - have} more Raid Coins: bring stolen blocks home!`, '#ff6a6a');
      this.audio?.error?.();
      return;
    }
    let text = `${it.name} landed in your base!`;
    if (it.mins) { this.stats.cash += add; text = `+$${formatNumber(add)}!`; }
    else if (it.wheel) { this.meta.raidWheel = true; text = `${it.name} is yours! ${it.desc}`; }
    else this.giveEggs(it.stages || rarityOdds(it.rarity), 1);
    if (!cash) this.meta.raidCoins = have - it.coins;
    this.shopDone(text, '#ff5a6a');
  },

  // the Winter Lucky Block for Frost Coins (for cash: storeBuy('block', 'winter', 1))
  buyWinter() {
    const have = this.meta.frostCoins || 0;
    if (have < WINTER_FROST) { this.toast(`You need ${WINTER_FROST - have} more Frost Coins: open lucky blocks!`, '#ff6a6a'); this.audio?.error?.(); return; }
    if (!this.roomForHero()) return;
    this.meta.frostCoins = have - WINTER_FROST;
    this.giveEggs(LUCKY_BLOCKS.find((b) => b.id === 'winter').stages, 1);
    this.shopDone('A Winter Lucky Block landed in your base!', '#8ae8ff');
  },

  // a trail: free with enough rebirths, or for cash
  buyTrail(id, free = false) {
    const t = TRAILS.find((x) => x.id === id);
    if (!t || t.old || this.meta.trails?.[id]) return;
    if (free) {
      const left = t.rebirths - (this.meta.rebirths || 0);
      if (left > 0) { this.toast(`${left} more rebirth${left > 1 ? 's' : ''} for the ${t.name}!`, '#ff6a6a'); this.audio?.error?.(); return; }
    } else if (!this.payCash(t.cash)) return;
    (this.meta.trails ||= {})[id] = true;
    this.equipTrail(id);
    this.shopDone(`${t.name} on! +${t.pct}% cash, x${t.mult} Jump every bounce`, t.colors[0]);
  },

  // one more block carried at a time
  async buyCarryMore(gems = false) {
    const k = carryCapOf(this.meta) - 1, up = CARRY_MORE[k];
    if (!up || (gems ? !(await this.payGems(`carry_${k + 2}`, up.gems)) : !this.payCash(up.cash))) return;
    this.meta.carryMore = k + 1;
    this.shopDone(`You can carry ${k + 2} lucky blocks at once!`, '#ffb04a');
  },

  // ---- Grades
  get gradeGems() { return this.meta?.gradeGems ?? GEMS_START; },
  buyGems(n) {
    if (![1, 10].includes(n) || !this.payCash(gemPrice(this.perSec, n))) return;
    this.meta.gradeGems = this.gradeGems + n;
    this.shopDone(`+${n} Grade Gem${n > 1 ? 's' : ''}!`, '#c85aff');
  },
  // a roll: the hero's grade is replaced; its new number, or 0 when it could not be done. With no Grade
  // Gems left it costs their price in cash (cash false, Auto Roll: it stops instead)
  rollGrade(uid, cash = true) {
    const h = this.crewHeroes().find((x) => x.uid === uid);
    if (!h) return 0;
    if (this.gradeGems >= 1) this.meta.gradeGems = this.gradeGems - 1;
    else if (!cash) { this.toast('No Grade Gems left: buy some with the +, or finish quests!', '#ff6a6a'); this.audio?.error?.(); return 0; }
    else if (!this.payCash(gemPrice(this.perSec, 1))) return 0;
    let r = Math.random() * GRADES.reduce((a, g) => a + g.p, 0), i = GRADES.length - 1;
    for (let k = 0; k < GRADES.length; k++) { r -= GRADES[k].p; if (r <= 0) { i = k; break; } }
    h.grade = gradeNo(i);
    this.setMutation(h, h.mut || 0);   // (its rate and its name tag)
    this.recomputeIncome();
    this.pushMeta();
    if (i <= 4) { this.audio?.upgrade(true); this.toast(`Grade ${GRADES[i].name}! ${h.spec?.name} earns x${GRADES[i].mult}!`, GRADES[i].c[0]); } else this.audio?.pop?.();
    return h.grade;
  },

  // ---- the Craft bench: four heroes go, one lucky block comes
  craft(uids) {
    const hs = [...new Set(uids)].map((u) => this.crewHeroes().find((h) => h.uid === u));
    if (hs.length !== 4 || hs.some((h) => !h)) return false;
    const tiers = hs.map((h) => TIER_BY_ID.get(h.tierId));
    const odds = craftOdds(tiers.map((t) => characterFor(t).stage), new Set(tiers.map((t) => t.name)).size === 1);
    let r = Math.random(), stage = odds[0].stage;
    for (const o of odds) { r -= o.p; if (r <= 0) { stage = o.stage; break; } }
    this.takeHeroes(new Set(uids));
    this.arrangeCrew();
    this.giveEggs([stage], 1);
    this.recomputeIncome();
    this.shopDone(`Crafted a Stage ${stage} Lucky Block! It is growing in your base.`, '#4adcff');
    this.saveSoon();
    return true;
  },

  get world2Open() { return (this.meta?.rebirths || 0) >= WORLD2_REBIRTHS; },

  // ---------------------------------------------------------------- SELL / HOME / PLAZA
  // Not with a stolen block over your head: that has to be run home.
  goTo(where) {
    if (this.player.carried) { this.toast('Run your block home first!', '#ff6a6a'); return; }
    const p = this.player.pos;
    let at = { x: START_POINT.x, z: START_POINT.z + 4 }, look = null;
    if (where === 'home') { at = this.frame.gatePoint(8); look = this.frame.center; }
    if (where === 'sell') {
      const it = this.place.interactables.find((x) => x.id === 'sell');
      // (a few steps in front of it, on the side of the starting point)
      const d = Math.hypot(START_POINT.x - it.x, START_POINT.z - it.z) || 1;
      at = { x: it.x + ((START_POINT.x - it.x) / d) * (it.r - 1), z: it.z + ((START_POINT.z - it.z) / d) * (it.r - 1) }; look = it;
    }
    this.fx?.burst(p.clone().setY(p.y + 3), '#8ae0ff', 18, 14);
    this.stopTraining?.();
    this.player.climb = null;
    p.set(at.x, 0, at.z);
    this.player.vel.set(0, 0, 0);
    if (look && this.cameraCtl) this.cameraCtl.yaw = Math.atan2(at.x - look.x, at.z - look.z);
    this.audio?.teleport?.();
    this.fx?.burst(p.clone().setY(3), '#8ae0ff', 24, 16);
    this.ui.set({ popup: null });
    if (where === 'sell') { this.shopNear = 'sell'; this.openShop('sell'); }
  },

  // ---------------------------------------------------------------- trading
  // The room runs a trade (see the server's trades.js): it passes the offers on, checks them against
  // both saves and swaps them; here the heroes really move.
  setupTrade() {
    const say = (t, c = '#ffffff') => this.toast(t, c);
    this.net.onTrade = (type, d = {}) => {
      const cur = this.ui.get().trade || {};
      if (type === 'ask') { this.ui.set({ tradeAsk: { sid: d.sid, name: d.name, until: Date.now() + 20_000 } }); this.audio?.coin?.(); }
      else if (type === 'no') say(d.why || 'They can not trade right now.', '#ffb04a');
      else if (type === 'sent') say(`Trade request sent to ${d.name}!`, '#5dff4a');
      else if (type === 'open') {
        this.tradeUids = [];
        this.saveNow();   // (the room checks our offer against this)
        this.ui.set({ popup: 'trade', tradeAsk: null, trade: { with: d.name, mine: { items: [], cash: 0 }, theirs: { items: [], cash: 0 }, uids: [], ready: false, theirReady: false, seq: 0 } });
      } else if (type === 'state') this.ui.set({ trade: { ...cur, mine: d.mine, theirs: d.theirs, ready: d.ready, theirReady: d.theirReady, seq: d.seq } });
      else if (type === 'cancel') { this.tradeUids = []; this.ui.set({ trade: null }); say(d.why || 'The trade was cancelled.', '#ffb04a'); }
      else if (type === 'done') this.finishTrade(d);
      else if (type === 'gifted' || type === 'gift') {
        const p = passById(d.id);
        if (!p) return;
        if (type === 'gifted') { this.stats.cash = Math.max(0, this.stats.cash - d.cash); this.audio?.paid(); say(`You gave ${d.name} the ${p.name} pass!`, '#5dff4a'); }
        else {
          this.meta.passes[d.id] = true;
          this.applyJump();
          this.recomputeIncome();
          this.audio?.upgrade(true);
          this.fx?.burst(this.player.pos.clone().setY(4), '#c85aff', 34, 22);
          say(`${d.name} gave you the ${p.name} pass!`, '#ffe14a');
        }
        this.pushMeta();
        this.pushStats();
        this.saveNow();
      }
    };
  },
  pushTraders() {
    const list = [];
    this.net?.forEachOther?.((sid, p) => list.push({ sid, name: p.name, pfp: p.pfp || '', cash: p.cash || 0 }));
    this.ui.set({ traders: { online: !!this.net?.online, list } });
  },
  askTrade(sid) { this.saveNow(); this.net?.send('tradeAsk', { to: sid }); },
  // a pass for someone else in the room: the room checks both saves, then says 'gifted' (we pay) and
  // tells them 'gift' (they get it)
  giftPass(sid, id) {
    const p = passById(id);
    if (!p || !GIFT_PASSES.includes(id)) return;
    if (this.stats.cash < p.cash) { this.toast(`Not enough cash! You need $${formatNumber(p.cash - this.stats.cash)} more.`, '#ff6a6a'); this.audio?.error?.(); return; }
    this.saveNow();
    this.net?.send('gift', { to: sid, id });
  },
  answerTrade(yes) {
    const a = this.ui.get().tradeAsk;
    this.ui.set({ tradeAsk: null });
    if (a) this.net?.send('tradeAnswer', { from: a.sid, yes: !!yes });
  },
  // can others ask you to trade?
  allowTrades(on) { this.meta.noTrades = !on; this.pushMeta(); this.net?.send('tradeOn', { on: !!on }); },
  offerTrade(uids, cash) {
    const t = this.ui.get().trade;
    if (!t) return;
    const hs = uids.slice(0, TRADE_MAX).map((u) => this.crewHeroes().find((h) => h.uid === u)).filter(Boolean);
    this.tradeUids = hs.map((h) => h.uid);
    const money = Math.floor(Math.max(0, Math.min(this.stats.cash, cash || 0)));
    this.saveNow();
    this.net?.send('tradeOffer', { cash: money, items: hs.map((h) => ({ t: h.tierId, v: h.variant || 0, m: h.mut || 0, g: h.grade || 0, c: h.heroId || '' })) });
    this.ui.set({ trade: { ...t, uids: this.tradeUids, ready: false } });
  },
  readyTrade(on) {
    const t = this.ui.get().trade;
    if (!t) return;
    const free = this.frame.freeSpotsCapped().length + (this.tradeUids?.length || 0);
    if (on && t.theirs.items.length > free) { this.toast('Your base has no room for these characters!', '#ff6a6a'); return; }
    if (on && t.mine.cash > this.stats.cash) { this.toast('You do not have that much cash any more!', '#ff6a6a'); return; }
    this.net?.send('tradeReady', { on: !!on, seq: t.seq });
  },
  cancelTrade() { if (this.ui.get().trade) this.net?.send('tradeCancel', {}); },
  finishTrade(d) {
    const gone = new Set(this.tradeUids || []);
    this.tradeUids = [];
    this.takeHeroes(gone);
    this.stats.cash = Math.max(0, this.stats.cash - (d.gave?.cash || 0) + (d.got?.cash || 0));
    let lost = 0;
    for (const it of d.got?.items || []) {
      const tier = TIER_BY_ID.get(it.t);
      if (!tier) continue;
      const sup = SUPER_BY_ID[it.c] && !this.ownsHero(it.c) ? SUPER_BY_ID[it.c] : null;
      // (no free stage after all: worth its selling price instead, never nothing)
      if (!this.placeHero(tier, sup, it.v, it.m, it.g)) { this.stats.cash += petSellValue(tier.rate); lost++; }
    }
    this.arrangeCrew();
    this.recomputeIncome();
    this.pushStats();
    this.ui.set({ trade: null, popup: null });
    this.saveNow();
    this.audio?.upgrade(true);
    this.fx?.burst(this.player.pos.clone().setY(4), '#5dff4a', 34, 22);
    this.toast(lost ? 'Trade done! (No room for some: you got their cash)' : 'Trade done!', '#5dff4a');
  },
  // heroes leave the frame (given away)
  takeHeroes(uids) {
    for (const pad of this.frame.spots) {
      const h = pad.hero;
      if (!h || !uids.has(h.uid)) continue;
      this.scene.remove(h.group, h.label);
      h.avatar?.dispose?.();
      this.heroes = this.heroes.filter((x) => x !== h);
      pad.hero = null;
    }
  },
};

