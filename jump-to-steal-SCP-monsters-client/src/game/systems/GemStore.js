// Buying with Gems, exactly once and never lost. These methods are put onto Game (see its end).
//
// Boxity takes the Gems and keeps the purchase; our server collects it and sends it here ('grant', see
// the server's game/store.js). The game applies it and saves at once with the transactionId inside the
// same save (meta.tx); the server confirms the purchase only when that save is in the database. A
// purchase made on the game's page, on another device or just before a crash arrives the same way.
//
// Something that cannot be used right now (Grow All with nothing growing) is kept as a credit
// (meta.credits) and pays for the next time, free.

import { formatNumber } from '../../shared/gameData.js';
import { GEM_BUTTONS, GEARS, GEAR_SELL, CARRY_MORE, SPEED_PACKS, CASH_PACKS, setGemPrices } from '../../shared/shopCatalog.js';
import { CASH_GEM_PACKS, setStoreGemPrices } from '../../shared/storeCatalog.js';
import { bloxity } from '../../bloxity/bloxity.js';

const KEEP_TX = 300;

export const gemStore = {
  // the server's messages about purchases (once the save is back in place)
  setupGems() {
    if (!GEM_BUTTONS) return;   // (everything is bought with dollars)
    this.loadPrices();
    if (!this.net?.online) return;
    this.net.onGrant = (g) => this.takeGrant(g);
    this.net.onOwned = (skus) => this.ownsPasses(skus);
    this.net.send('store:ready');
  },

  // what Boxity asks for each thing (asked again later while it has no answer: the server's list may
  // not be declared yet). No price is written in the game.
  async loadPrices() {
    if (this.pricesIn || !GEM_BUTTONS) return;
    const list = await bloxity.products();
    if (!list.length) return;
    this.pricesIn = true;
    setGemPrices(list);
    setStoreGemPrices(list);
  },

  // Pays Gems through Bloxity; true when the caller should hand the thing over now. With a server the
  // thing comes a moment later as a 'grant', which runs the same buying code again as paid.
  // (Running locally in development there are no Gems: it is free, with a note.)
  async payGems(sku) {
    if (this.paidSku === sku) { this.paidSku = null; return true; }
    if (!GEM_BUTTONS) return false;
    const credits = this.meta.credits || {};
    if (credits[sku] > 0) {
      this.meta.credits = { ...credits, [sku]: credits[sku] - 1 };
      this.saveSoon();
      this.toast('Already paid: used the one you bought!', '#5dff4a');
      return true;
    }
    if (bloxity.available) {
      let r = null;
      try { r = await bloxity.purchase(sku); } catch (e) { r = { success: false, error: e?.message }; }
      if (r?.success !== true) {
        if (r?.error && !/cancel|closed|dismiss/i.test(r.error)) this.toast('The purchase did not go through.', '#ff6a6a');
        return false;
      }
      setTimeout(() => this.refreshGems?.(), 1500);
      if (this.net?.online && (this.net.storeOn || !r.transactionId)) {
        this.toast('Paid! It is on its way...', '#5dff4a');
        this.net.send('store:collect');
        return false;
      }
      if (this.hasTx(r.transactionId)) return false;   // (the server's grant was faster)
      this.keepTx(r.transactionId);
      return true;
    }
    if (import.meta.env.DEV) { this.toast('Test mode: free here (paid with Gems on Boxity)', '#4ad8ff'); return true; }
    this.toast('Gems are only available on Boxity!', '#ff6a6a');
    return false;
  },

  hasTx(tx) { return !!tx && !!this.meta.tx?.includes(tx); },
  keepTx(tx) { if (tx && !this.hasTx(tx)) this.meta.tx = [...(this.meta.tx || []), tx].slice(-KEEP_TX); },

  // one paid purchase from the server, one at a time
  takeGrant({ transactionId, sku } = {}) {
    if (typeof transactionId !== 'string' || typeof sku !== 'string') return this.grantQueue;
    this.grantQueue = (this.grantQueue || Promise.resolve()).then(async () => {
      if (!this.hasTx(transactionId)) {
        await this.giveSku(sku);
        this.keepTx(transactionId);
        this.pushMeta();
        this.pushStats();
      }
      this.saveNow();   // (the server confirms it when this save is in)
    }).catch((err) => console.error('[store] grant failed', err));
    return this.grantQueue;
  },

  // Gives what a sku stands for by running its own buying code as already paid. What cannot be used now
  // stays as a credit.
  async giveSku(sku) {
    const [kind, ...rest] = sku.split('_'), id = rest.join('_');
    this.paidSku = sku;
    try {
      if (kind === 'carry') { this.giveCarry(Number(id)); this.paidSku = null; }
      else if (kind === 'gear') {
        const g = GEARS.find((x) => x.id === id);
        // (one they have already: what it sells for)
        if (g && this.meta.gears?.[id]) { this.stats.cash += Math.round(g.cash * GEAR_SELL); this.paidSku = null; this.toast(`You have the ${g.name} already: its cash is yours!`, '#5dff4a'); }
        else await this.buyGear(id, true);
      } else if (kind === 'up') await this.buyUpgrade(id, true);
      else if (kind === 'cash') await (CASH_GEM_PACKS.some((x) => x.id === id) ? this.storeBuy('gemCash', id) : CASH_PACKS.some((x) => x.id === id) && this.shopBuy('cash', id));
      else if (kind === 'speed' && SPEED_PACKS.some((x) => x.id === id)) await this.shopBuy('speed', id);
      else if (kind === 'pass') await this.shopBuy('pass', id);
      else if (kind === 'egg') { const at = id.lastIndexOf('_'); await this.shopBuy('featured', id.slice(0, at), Number(id.slice(at + 1))); }
      else if (sku === 'grow_all') await this.growAll();
      else if (sku === 'offline_x2') await this.claimOffline(2);
      else if (sku === 'offline_x10') await this.claimOffline(10);
    } catch (err) { console.error('[store] could not use', sku, err); }
    if (this.paidSku === sku) {
      this.meta.credits = { ...this.meta.credits, [sku]: (this.meta.credits?.[sku] || 0) + 1 };
      this.toast('Bought! It is kept for the next time you can use it.', '#5dff4a');
    }
    this.paidSku = null;
  },

  // carry_2 .. carry_4: that many blocks at once (one they had already: its cash price back)
  giveCarry(n) {
    if (!(n >= 2 && n <= CARRY_MORE.length + 1)) return;
    if ((this.meta.carryMore || 0) >= n - 1) {
      this.stats.cash += CARRY_MORE[n - 2].cash;
      this.toast(`You carry ${n} already: +$${formatNumber(CARRY_MORE[n - 2].cash)}!`, '#5dff4a');
      return;
    }
    this.meta.carryMore = n - 1;
    this.shopDone(`You can carry ${n} lucky blocks at once!`, '#ffb04a');
  },

  // the passes Boxity says this account owns: put back if the save somehow lost one
  ownsPasses(skus = []) {
    let most = this.meta.carryMore || 0;
    for (const s of skus) { const m = /^carry_([2-4])$/.exec(s); if (m) most = Math.max(most, Number(m[1]) - 1); }
    // (a moment later: one just bought comes as its own grant first)
    if (most > (this.meta.carryMore || 0)) (this.grantQueue || Promise.resolve()).then(() => { if (most > (this.meta.carryMore || 0)) { this.meta.carryMore = most; this.pushMeta(); } });
  },
};
