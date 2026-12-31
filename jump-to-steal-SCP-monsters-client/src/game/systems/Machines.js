// What the lobby's machines do (their windows: ui/vid/MachinePops.jsx, their numbers:
// shared/machineCatalog.js): the Sun Spinner, the Admin Machine, crafting a character, the coil switch.
// Mixed into Game's prototype (see the end of Game.js).

import { formatNumber } from '../../shared/gameData.js';
import {
  SPIN_COINS, SPIN_FIRST, SPIN_MOST, SPIN_MS, SPIN_PRIZES, SPIN_BUYS, spinBuyPrice, spinCash,
  ADMIN_EVENTS, adminPrice, adminLeft, RAIN_BRICKS, RAIN_SHARE, craftRecipes, craftRefreshPrice,
} from '../../shared/machineCatalog.js';
import { ALL_TIERS } from '../util/blockOdds.js';
import { TIER_BY_ID } from '../entities/RemotePlayer.js';
import { AdminShow } from '../entities/AdminShow.js';
import { heroOfTier } from './ShopExtras.js';

export const spinsOf = (meta) => meta?.spins ?? SPIN_FIRST;

export const machines = {
  // ---------------------------------------------------------------- the coil on your feet, on or off
  toggleCoil() {
    if (!this.meta.gear && !this.meta.passes?.coil) { this.openShop('gears'); return; }
    this.meta.coilOff = !this.meta.coilOff;
    this.pushMeta();
    this.audio?.pop?.();
    const c = this.coilWorn;
    this.toast(c ? `Coil ON! ${c.pct ? `+${c.pct}% Speed` : 'Bouncy jumps'}` : 'Coil OFF: normal speed and jumps', c ? '#5dff4a' : '#7ae4ff');
  },

  // ---------------------------------------------------------------- the Sun Spinner
  buySpins(n) {
    const b = SPIN_BUYS.find((x) => x.n === n), have = spinsOf(this.meta);
    if (!b) return;
    if (have + n > SPIN_MOST) { this.toast(`You have ${have} spins: use them first!`, '#ffb04a'); this.audio?.error?.(); return; }
    if (!this.payCash(spinBuyPrice(b, this.perSec))) return;
    this.meta.spins = have + n;
    this.shopDone(`+${n} spins!`, '#ffd23a');
  },
  // one spin: the prize's place on the wheel, or -1. The prize is written down at once (spinDue), so it
  // still comes if the window or the page is closed while the wheel turns.
  spin() {
    if (this.meta.spinDue != null) return -1;
    const have = spinsOf(this.meta), coins = this.meta.raidCoins || 0;
    if (have > 0) this.meta.spins = have - 1;
    else if (coins >= SPIN_COINS) { this.meta.spins = 0; this.meta.raidCoins = coins - SPIN_COINS; }
    else { this.toast(`You need ${SPIN_COINS - coins} more Sun Coins: bring stolen blocks home, or buy spins!`, '#ff6a6a'); this.audio?.error?.(); return -1; }
    let r = Math.random(), i = SPIN_PRIZES.findIndex((p) => (r -= p.p) < 0);
    if (i < 0) i = 1;
    this.meta.spinDue = i;
    this.pushMeta();
    this.saveNow?.();
    this.spinT = setTimeout(() => this.spinDone(), SPIN_MS + 250);
    return i;
  },
  spinDone() {
    const i = this.meta?.spinDue, p = SPIN_PRIZES[i];
    clearTimeout(this.spinT);
    if (i == null) return;
    delete this.meta.spinDue;
    if (!p) { this.pushMeta(); return; }
    // (no room in the base: its worth in cash)
    const full = (p.stages || p.tier) && !this.frame.freeSpotsCapped().length;
    if (p.cash || full) {
      const add = spinCash(p.cash ? p : { cash: 2 }, this.perSec);
      this.stats.cash += add;
      this.shopDone(`${full ? 'Your base is full, so you won ' : 'You won '}$${formatNumber(add)}!`, '#5dff4a');
    } else if (p.stages) {
      this.giveEggs(p.stages, 1);
      this.shopDone('You won a Sunny Lucky Block! It is growing in your base', '#ffd23a');
    } else if (p.tier) {
      const h = this.placeHero(TIER_BY_ID.get(p.tier), heroOfTier(TIER_BY_ID.get(p.tier)));
      this.recomputeIncome();
      this.shopDone(`JACKPOT! ${h?.spec?.name || 'A character'} joined your base!`, '#ff9af0');
    } else if (p.jump) {
      this.meta.jump = (this.meta.jump || 0) + p.jump;
      this.applyJump();
      this.shopDone(`You won +${p.jump} Jump!`, '#4adcff');
    } else if (p.mins) {
      this.addLuck(p.mins);
      this.shopDone(`You won x2 Luck for ${p.mins} minutes!`, '#5dff4a');
    }
    this.saveSoon();
  },
  addLuck(mins) { this.meta.boosts.luck2x = Math.max(Date.now(), this.meta.boosts.luck2x || 0) + mins * 60_000; },

  // ---------------------------------------------------------------- the Admin Machine
  adminEvent(id) {
    const e = ADMIN_EVENTS.find((x) => x.id === id);
    if (!e) return;
    const left = adminLeft(e, this.meta), price = adminPrice(e, this.perSec);
    if (left > 0) { this.toast(`${e.name} is resting: ready again in ${Math.ceil(left / 60_000)} min`, '#ffb04a'); this.audio?.error?.(); return; }
    if (this.inWorld2) { this.toast('Go back to the plaza first!', '#ff6a6a'); return; }
    if (!this.payCash(price)) return;
    (this.meta.stock ||= {})[`admin_${id}`] = Date.now() + e.wait;
    if (id === 'party') this.addLuck(5);
    this.adminShow ||= new AdminShow(this.scene);
    this.adminShow.start(id, e.secs, this.player.pos);
    this.rainWorth = Math.max(1, Math.round(price * RAIN_SHARE));
    this.ui.set({ popup: null });   // (to see it)
    this.shopDone({ party: 'DANCE PARTY! x2 Luck for 5 minutes!', rain: "IT'S RAINING CASH! Catch it!", treasure: '10 treasure chests are in the plaza! Find them!' }[id], '#ffd23a');
  },
  updateAdminShow(dt) {
    const s = this.adminShow;
    if (!s?.on) return;
    const got = s.update(dt, this.inWorld2 ? null : this.player.pos);
    if (!got) return;
    const at = this.player.pos.clone().setY(this.player.pos.y + 8);
    if (got.cash) {
      const add = got.cash * this.rainWorth;
      this.stats.cash += add;
      this.fx?.floatText(`+$${formatNumber(add)}`, at, '#5dff4a', 1.1);
    }
    if (got.chests) {
      const speed = Math.max(25, Math.round(this.stats.speed * 0.01)) * got.chests;
      this.stats.speed += speed;
      this.meta.jump = (this.meta.jump || 0) + 3 * got.chests;
      const add = (this.rainWorth || 0) * got.chests; this.stats.cash += add;
      this.applyJump();
      this.pushMeta();
      this.fx?.floatText(`+${formatNumber(speed)} Speed  +${3 * got.chests} Jump  +$${formatNumber(add)}`, at, '#ffd23a', 1.4);
      this.fx?.burst(at, '#ffd23a', 16, 12);
    }
    this.audio?.coin?.();
    this.pushStats();
  },

  // ---------------------------------------------------------------- crafting a character
  craftHero(tierId, uids) {
    const r = craftRecipes(ALL_TIERS, this.meta).find((x) => x.id === tierId);
    if (!r) { this.toast('The recipes have just changed: pick again!', '#ffb04a'); return false; }
    const hs = [...new Set(uids)].map((u) => this.crewHeroes().find((h) => h.uid === u));
    if (hs.length !== r.n || hs.some((h) => !h || TIER_BY_ID.get(h.tierId)?.name !== r.from)) return false;
    this.takeHeroes(new Set(uids));
    this.arrangeCrew();
    const tier = TIER_BY_ID.get(r.id), h = this.placeHero(tier, heroOfTier(tier));
    this.recomputeIncome();
    this.shopDone(`Crafted ${h?.spec?.name || 'a character'}! +$${formatNumber(tier.rate)}/s`, '#4adcff');
    this.pushCrew();
    this.saveSoon();
    return true;
  },
  craftRefresh() {
    if (!this.payCash(craftRefreshPrice(this.perSec))) return;
    this.meta.craftN = (this.meta.craftN || 0) + 1;
    this.shopDone('New recipes!', '#c86aff');
  },
};
