// Gems purchases, from being paid to being in the player's save. Exactly once, on any pod.
//
// Boxity's Game Store keeps every paid purchase until this server collects and confirms it, so nothing
// is lost when no server is running or the player is on another pod (bought on the game's page too):
//   POST {apiUrl}/v1/store/hosted/{GAME_ID}/declare | collect | confirm
// Purchases that came through the older purchase webhook wait in our own database (profiles.js) and go
// the same way.
//
// The player's cash, frame and upgrades are kept in the save their game sends, so a purchase is handed
// to the game ('grant'), which applies it and sends its save back with the transactionId inside it
// (save.meta.tx): the grant and its transactionId are written in ONE update. Only when that save is in
// the database is the purchase confirmed. Until then it is handed over again; the game skips one its
// save already holds.

import { HOSTED, hostedPost, untilItWorks } from '../env.js';
import { PRODUCTS, SELL_FOR_GEMS } from '../shared/storeProducts.js';
import { getProfile, saveProfileStrict, pendingGrantsFor, claimGrant } from './profiles.js';
import { onGrantRecorded } from '../webhooks/legionWebhook.js';

const EVERY_MS = 15_000;
const MAX_IDS = 100;

const players = new Map();   // userId -> { client, waiting: Map(transactionId -> { sku, from }), busy }
let storeOn = false;         // Boxity took our product list
export const storeIsOn = () => storeOn;

const accountOf = (userId) => String(userId || '').startsWith('legion_');
const idOf = (v) => (accountOf(v) ? String(v) : `legion_${v}`);
const inSave = (userId, tx) => {
  const list = getProfile(userId)?.save?.meta?.tx;
  return Array.isArray(list) && list.includes(tx);
};

// a signed-in player is in a room on this pod (or left it)
export function storeJoin(userId, client) {
  if (!SELL_FOR_GEMS || !accountOf(userId)) return;
  players.set(userId, { client, waiting: players.get(userId)?.waiting || new Map() });
  collect([userId]);
}
export function storeLeave(userId, client) {
  if (players.get(userId)?.client === client) players.delete(userId);
}

// what was bought and is not in their save yet, for these players
export async function collect(userIds) {
  const ids = userIds.filter((id) => players.has(id));
  for (let i = 0; i < ids.length; i += MAX_IDS) {
    const some = ids.slice(i, i + MAX_IDS);
    try {
      for (const g of await pendingGrantsFor(some)) offer(g.userId, g.transactionId, g.sku, 'webhook');
    } catch (err) { console.warn('[store] could not read the stored grants:', err.message); }
    if (!storeOn) continue;
    try {
      const data = await hostedPost('store', 'collect', { userIds: some, includeOwned: true });
      for (const p of data.purchases || []) offer(idOf(p.userId), String(p.transactionId), String(p.sku), 'store');
      for (const [id, skus] of Object.entries(data.owned || {})) {
        if (Array.isArray(skus) && skus.length) say(idOf(id), 'owned', { skus: skus.map(String) });
      }
    } catch (err) { console.warn('[store]', err.message); }
  }
  for (const id of ids) await settle(id);
}

function say(userId, type, msg) {
  try { players.get(userId)?.client.send(type, msg); } catch {}
}
function offer(userId, transactionId, sku, from) {
  const p = players.get(userId);
  if (!p) return;
  p.waiting.set(transactionId, { sku, from });
  if (!inSave(userId, transactionId)) say(userId, 'grant', { transactionId, sku });
}

// Purchases that are now inside the player's save: the save is written to the database, then they are
// confirmed. Called after every save the player's game sends.
export async function settle(userId) {
  const p = players.get(userId);
  if (!p || p.busy || !p.waiting.size) return;
  const done = [...p.waiting].filter(([tx]) => inSave(userId, tx));
  if (!done.length) return;
  p.busy = true;
  try {
    await saveProfileStrict(userId);
    const paid = done.filter(([, g]) => g.from === 'store').map(([tx]) => tx);
    if (paid.length) await hostedPost('store', 'confirm', { transactionIds: paid });
    for (const [tx, g] of done) {
      if (g.from === 'webhook') await claimGrant(tx);
      p.waiting.delete(tx);
      console.log(`[store] ${userId} has ${g.sku} (${tx})`);
    }
  } catch (err) {
    console.warn('[store] not confirmed yet, trying again:', err.message);   // (the next collect)
  } finally {
    p.busy = false;
  }
}

export function installStore() {
  if (!SELL_FOR_GEMS) return { stop() {} };   // (dollars only: see storeProducts.js)
  const timer = setInterval(() => { if (players.size) collect([...players.keys()]); }, EVERY_MS);
  timer.unref();
  const offGrants = onGrantRecorded((userId) => collect([userId]));
  const stopDeclare = HOSTED
    ? untilItWorks('store', async () => {
      const data = await hostedPost('store', 'declare', { products: PRODUCTS });
      if (data.rejected && Object.keys(data.rejected).length) console.warn('[store] rejected:', JSON.stringify(data.rejected));
    }, () => {
      storeOn = true;
      console.log(`[store] ${PRODUCTS.length} products on sale`);
      for (const id of players.keys()) say(id, 'store', { on: true });
      collect([...players.keys()]);
    })
    : () => {};
  return { stop() { clearInterval(timer); offGrants(); stopDeclare(); } };
}
