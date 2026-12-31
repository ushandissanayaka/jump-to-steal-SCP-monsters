---
gameSlug: jump-to-steal-scp-monsters
clientDir: jump-to-steal-SCP-monsters-client
buildCommand: npm ci && npm run build
distDir: jump-to-steal-SCP-monsters-client/dist
serverDir: jump-to-steal-SCP-monsters-server
roomSize: 7
canDie: false
hasScore: true
leaderboards:
  - { id: cash_per_sec, label: Most Cash/s, order: desc, mode: best, format: compact, reset: none }
  - { id: top_speed, label: Top Speed, order: desc, mode: best, format: compact, reset: none }
  - { id: eggs_stolen, label: Boxes Stolen, order: desc, mode: sum, format: number, reset: weekly }
gameplayAds: false
adScreens: [lobby, panel, gameplay]  # banners only while the game loads (lobby); panel and gameplay are off
notApplicable:
  deathScreen: Nobody dies. A guardian catching a thief throws them back and the box returns to its place; they keep playing at once (no death, no respawn wait). The developer also wants no ads outside loading.
  videoItems: The developer wants ads only while the game loads, so nothing is earned by watching a video.
  rewardedAds: The game has no rewards earned by watching an ad (the developer wants ads only while loading).
features: [emotes, walks]
store: true
badges: true
videoItems: false
gameEvents: [coinsMultiplier, jumpMultiplier, moveSpeed, jumpPower]
---

# Boxity integration notes

- **Ads (developer's choice): only while the game loads.** `ads.declareScreens` lists `lobby` (the loading page and
  joining a server), `panel` and `gameplay` (both `show: false`). The game has no menu or results screen. The game reports `lobby` while
  loading and `gameplay` from the first frame of play, so no banners show while playing, popups included. An opening panel is not
  reported on purpose: Boxity may start a video when one is. The SDK drops a screen reported before the portal has
  answered, so `lobby` is reported again at that moment (`adScreen` in `bloxity.js`). When loading ends before the ad
  has been up for 4 s, the loading page waits for that (`loadingAdSeen`, 6 s at most; no ad, no wait). It never
  asks for an ad break or a rewarded ad. Boxity's own ad breaks (its admins decide those) are still handled, while loading too (`ads.onBreakStart` pauses the
  game and mutes it, `onBreakEnd` resumes).
- **Can die (canDie: false):** being caught = thrown back, the stolen box returns to its place. Boxity's "Reset
  Character" (`respawn_request`) sends the player back to the start at once.
- **Score (hasScore: true):** three boards, declared on the client with `leaderboard.define()` and submitted only by
  the server from its own state (`jump-to-steal-SCP-monsters-server/src/game/leaderboardReporter.js`).
- **Identity:** the profile card at the top right shows the signed-in player's Boxity picture and name; a guest
  gets the Bloxity base character's picture and a random name (Boxity's guest name, or one made once and kept in
  the browser). Next to it: the connection (signal bars + ping), the sound on/off (Boxity's master volume) and
  Gems. The game draws no Log in / Log out (Boxity's toolbar does). The server trusts only the verified token
  (`/v1/auth/game-token/verify`); guests get a server-made `guest_` id, and their progress moves into the account
  on first sign-in (`carriedFrom`). Inside Boxity the game waits for the portal's first answer before it joins
  (`waitForUser`), so a signed-in player never joins as a guest first.
- **Rooms:** one room = one lobby with 7 pens (in one row along the safe zone) and the 10-stage track, `maxClients` 7. Joins go through the Boxity
  matchmaker (`Legion.SDK.net.resolveEndpoint`, a new Client per resolve, retries with backoff); `?roomId=` joins
  that room (its pod resolved first). On Boxity a player always goes to the server the
  matchmaker sent them to (`joinOrCreate`): first a room where somebody plays alone, then the fullest open one, then a
  new one (`rank` in `StartingPlaceRoom.onCreate`; nobody already playing is ever moved): the matchmaker keeps parties and
  invited friends together, so the game never picks a room on another server; a player who signs in while playing rejoins the same room by its known address (an empty
  room stays open 30 s for that). The "move to a busier room" offer exists only on a local server. Rooms are reported to "Open Rooms". No limit on players in the game: a full room
  makes the matchmaker open a new one (e.g. 18 players -> rooms of 7, 7, 4) and Boxity adds pods (MAX_REPLICAS 20).
  The names of the players in the room go to Boxity's player list (`game.setRoomPlayers`) when someone comes or goes.
  Each player's own pets list and popup data go only to them (the 'mine' message), not through the shared room state.
- **Achievements (saved):** `profile.achievements` (server, `progress.updateAchievements`) keeps records that never
  go down: best Speed, best Jump, pen level, trampoline level, rebirths, boxes stolen, boxes opened, most characters
  in the frame, different boxes opened, best cash per second, different characters collected (`heroes_found`). Updated on every save / progress message, saved with the
  whole profile (Mongo / JSON), shown as Game Ribbons, carried from a guest save on sign-in, and reported as Boxity profile stats
  (`statReporter.js`).
- **Protectors are private:** each player's protectors (and the chase after a stolen box) run only on that player's
  own screen; the others see only the player running with the box.
- **Character:** the platform character kit (`Legion.SDK.character.dress`, outfit key replicated with the ids) when
  it can draw the look, otherwise the look is drawn by hand from `getAccessorySlots()` (every slot, held items
  included) and `getSkinTextureUrlFor()`. The body proportions are replicated too (`props`).
- **Custom characters:** a real `characterId` loads `getCharacter()` (local) / `getCharacterFor(equipped)` (others)
  and its `glbUrl` instead of player.glb (loaded once, `SkeletonUtils.clone` per player, rebuilt when the id
  changes), with no skin, face/shirt/pants, body parts or proportions. Head/torso items use
  `characterAccessoryMatrix(character, bone) * placement` (else `scale(rig.anchors[bone])` * the regular local);
  hands/shoes use `scale(rig.anchors[bone]) * player.glb rest inverse * translate(origin)`. null or a failed GLB
  draws the regular avatar. `characterId` and `walkId` are in the server's replicated equipped ids
  (`EQUIP_FIELDS`).
- **Walks:** `registerFeature('walks')` on boot; `getWalk()` / `getWalkById(walkId)` replace the game's walk
  (played at speed / 14, the game's walking speed); idle, run, jump and fall stay the game's own; '-1', unknown ids
  and failed fetches keep the game's walk.
- **Game Events:** the server declares four knobs (`src/game/gameEvents.js`: coinsMultiplier, jumpMultiplier,
  moveSpeed, jumpPower), polls `/active` at `pollSeconds` and broadcasts them to every room ('events'); the client
  applies them to cash, jump XP, move speed and jump height. Off without `BLOXITY_REPORT_TOKEN` / `BLOXITY_GAME_ID`.
- **Emotes / Reset Character / chat:** `play_emote` plays on the local character and is relayed to the room
  ('emote' message); `respawn_request` sends the player back to the start (a carried box returns to its spot);
  chat messages show as bubbles over the sender.
- **Gems (Boxity Game Store):** the server declares the 17 products in `src/shared/storeProducts.js` (prices live only there;
  the client shows what `gems.getProducts()` answers, and "Buy" until it has), collects paid purchases on join, right after a purchase
  ('store:collect') and every 15 s, and confirms them (`src/game/store.js`). A purchase is handed to the player's game
  ('grant'), which applies it and saves with the transactionId in the same save (`save.meta.tx`); only when that save is in
  the database is it confirmed, so each one is given exactly once. One that cannot be used yet is kept as a credit
  (`save.meta.credits`). The older purchase webhook still works: its grants wait in the database and go the same way.
  On Boxity hosting it answers 403 unless `LEGION_WEBHOOK_SECRET` is set (without a secret anybody could post a purchase).
- **Game Ribbons (achievements):** 15 badges declared, checked against `profile.achievements` and awarded by the server
  (`src/game/badges.js`). Boxity draws the popup and keeps them on the player's profile.
- **Environments:** every Boxity URL comes from `src/bloxity/boxityEnv.js` (client) and `src/env.js` (server).
- **Settings:** volumes, graphics quality, camera sensitivity, show FPS and chat (bubbles off) all follow Boxity's menu.
- **Keys:** P is never used (Boxity's pause menu); Plot Mode is B. No fullscreen button of our own.
- **Deploy:** `.github/workflows/deploy.yml` (prod always, stage too with `LEGION_DEPLOY_TOKEN_STAGE`, manual
  `target` input), server image from `jump-to-steal-SCP-monsters-server/Dockerfile`.
- **Staying in the same room and plot:** on leave the room holds the player's seat for 60 s (12 s when the page was closed)
  (`allowReconnection`). The client keeps the reconnection token in sessionStorage (`jsh_seat`), so after a page reload
  it reconnects to the same room, seat and plot. If that fails, it rejoins the same room id before it tries
  matchmaking, and the server gives the player back their last plot when it is free. Their plot number is
  also kept in the profile (`plot`), so they get it in any room, any day, while nobody else there has it.
  Frame spots (`s`) are saved, so heroes and pods come back on the same pads. Online, meta comes only from the
  account save (never from browser storage).
