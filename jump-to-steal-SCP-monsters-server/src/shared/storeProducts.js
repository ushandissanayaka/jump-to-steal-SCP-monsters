// OFF: everything in this game is bought with the player's own dollars, so nothing is declared to Boxity's Game
// Store and nothing is sold for Gems. (true here and GEM_BUTTONS in the client's shopCatalog.js: on sale again.)
export const SELL_FOR_GEMS = false;

// What the game sells for Gems. The server declares this list to Boxity's Game Store when it starts, so
// these prices are the real ones (the client shows the prices Boxity answers with, see
// setGemPrices in the client's shopCatalog.js). A sku is permanent: never rename or reuse one.
//   kind: 'pass' (bought once, kept forever) or 'consumable' (bought again and again). The coils are
//   consumables because a player can sell one back for cash.
// At most 50. A product left out goes off sale.

export const PRODUCTS = [
  { sku: 'cash_c10k', name: '$10,000 Cash', description: 'Cash to spend in the game.', price: 19, icon: '💵', kind: 'consumable' },
  { sku: 'cash_c100k', name: '$100,000 Cash', description: 'Cash to spend in the game.', price: 59, icon: '💰', kind: 'consumable' },
  { sku: 'cash_c1m', name: '$1,000,000 Cash', description: 'Cash to spend in the game.', price: 199, icon: '🤑', kind: 'consumable' },
  { sku: 'up_speed', name: 'Speed Boost', description: 'More Speed, kept forever. The more Speed you have, the more you get.', price: 25, icon: '👟', kind: 'consumable' },
  { sku: 'up_j1', name: '+10 Jump', description: 'Jump higher, forever.', price: 5, icon: '🦘', kind: 'consumable' },
  { sku: 'up_j5', name: '+50 Jump', description: 'Jump higher, forever.', price: 19, icon: '⬆️', kind: 'consumable' },
  { sku: 'up_j10', name: '+100 Jump', description: 'Jump much higher, forever.', price: 35, icon: '🚀', kind: 'consumable' },
  { sku: 'gear_speed', name: 'Speed Coil', description: '+20% Speed and bouncy jumps.', price: 9, icon: '🟢', kind: 'consumable' },
  { sku: 'gear_swift', name: 'Swift Coil', description: '+40% Speed and bouncy jumps.', price: 29, icon: '🔵', kind: 'consumable' },
  { sku: 'gear_rapid', name: 'Rapid Coil', description: '+60% Speed and bouncy jumps.', price: 59, icon: '🌀', kind: 'consumable' },
  { sku: 'gear_blitz', name: 'Blitz Coil', description: '+80% Speed and bouncy jumps.', price: 99, icon: '⚡', kind: 'consumable' },
  { sku: 'gear_sonic', name: 'Sonic Coil', description: '+100% Speed and bouncy jumps.', price: 199, icon: '🔴', kind: 'consumable' },
  { sku: 'carry_2', name: 'Carry 2 Boxes', description: 'Carry 2 lucky blocks at once, forever.', price: 36, icon: '📦', kind: 'pass' },
  { sku: 'carry_3', name: 'Carry 3 Boxes', description: 'Carry 3 lucky blocks at once, forever.', price: 79, icon: '🎁', kind: 'pass' },
  { sku: 'carry_4', name: 'Carry 4 Boxes', description: 'Carry 4 lucky blocks at once, forever.', price: 149, icon: '🧰', kind: 'pass' },
  { sku: 'grow_all', name: 'Grow All', description: 'All the boxes growing in your frame are ready at once.', price: 15, icon: '🌱', kind: 'consumable' },
  { sku: 'offline_x2', name: 'Double Offline Earnings', description: 'Doubles what you earned while you were away.', price: 25, icon: '🌙', kind: 'consumable' },
];
export const isPass = (sku) => PRODUCTS.some((p) => p.sku === sku && p.kind === 'pass');
