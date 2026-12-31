// Game bootstrap: renderer, the hub scene, the day / night clock, the player, input, camera and the
// main loop. Runs on its own (local play) until the Colyseus room is built; then the room's state
// replaces the local clock, cash and leaderboard.

import * as THREE from 'three';
import { Sky } from './entities/Sky.js';
import { NightWall } from './entities/NightWall.js';
import { Snowfall } from './entities/Snowfall.js';
import { Dog } from './entities/Dog.js';
import { LocalPlayer } from './entities/Player.js';
import { WornGear } from './entities/WornGear.js';
import { StartingPlace, createEggMesh, PRICE_BUTTON_UV } from './scenes/StartingPlace.js';
import { PhysicsWorld } from './systems/PhysicsWorld.js';
import { InputSystem } from './systems/InputSystem.js';
import { CameraController } from './systems/CameraController.js';
import { DayNightSystem } from './systems/DayNightSystem.js';
import { QualityManager, NETWORK, isPhone } from './systems/QualityManager.js';
import { animFrame, animStep } from './util/animLod.js';
import { skipHidden } from './util/skipHidden.js';
import { setSpinEvery } from './util/icon3d.js';
import { setArtPace } from './util/heroArt.js';
import { GroundSlam } from './entities/GroundSlam.js';
import { GuardianAura } from './entities/GuardianAura.js';
import { characterFor, outfitVariant, STAGE_TIERS, Hero, ROSTER } from './entities/Heroes.js';
import { SUPERS, SUPER_BY_ID } from './entities/BlockHeroes.js';
import { Frame, CloudSea, FRAME_LEVELS, PED_H, FLOOR_H, FLOOR_CAP, BASE_H } from './entities/Frame.js';
import { UpgradeMagic } from './entities/Treadmill.js';
import { ProfileBoard } from './entities/ProfileBoard.js';
import { StompFx } from './entities/StompFx.js';
import { GuideArrows } from './entities/GuideArrows.js';
import { GuideMarker } from './entities/GuideMarker.js';
import { makeBat } from './entities/Weapons.js';
import { RunDust } from './entities/RunDust.js';
import { LandFx } from './entities/LandFx.js';
import { TrailRibbon } from './entities/Trail.js';
import { SwingFx } from './entities/Weapons.js';
import { Effects } from './entities/Effects.js';
import { frameBoard } from './scenes/StartingPlace.js';

// how long E is held to place an egg on a stage, and to hatch it
const HOLD_SECONDS = { hatch: 1.2, place: 1.0 };
// how far you see on each tier at best (see updateView), the least it ever closes in to, and
// how far round the camera always stays clear of mist
const VIEW_CLEAR = 120;
const SPEED_PER_SEC = 2;      // Speed every player gains by itself every second
// a near-empty room: at most this many players in it for this long, and the game offers a busier one
const LONELY_PLAYERS = 2;
const LONELY_SECONDS = 45;
const LONELY_ASK_AGAIN_MS = 10 * 60_000;
const FIRST_BOX_SECONDS = 30; // the first box you place opens after this long
const GUIDE_REACH = 310;      // how far ahead the guide arrows' way is planned
const TUT_JUMP_SECONDS = 15;  // the tutorial's time on the trampoline
const TUT_MILL_SECONDS = 15;  // the tutorial's time on the treadmill
const TUT_VERSION = 3;        // (a save from an older guide is shown the new one from its first step)
const TRAIN_SECONDS = 30;     // after a box is put down: at most this long training for the next stage, then back to the track
// the tutorial's tour of every shop in the lobby, down the shorter side first (see tourStop): walk up to
// each (its window opens), look, close it, and the arrows go on; the Invite Friends stage is kept for
// the end (last), and after it comes the treadmill
const TOUR = [
  { id: 'gemshop', popup: 'v-upgrades', name: 'UPGRADE JUMP stall' },
  { id: 'carry', popup: 'v-carry', name: 'UPGRADE CARRY stall' },
  { id: 'winter', popup: 'v-winter', name: 'WINTER LUCKY BLOCK' },
  { id: 'free', popup: 'community', name: 'LIKE + JOIN BOARD' },
  { id: 'craft', popup: 'v-craft', name: 'CRAFT MACHINE' },
  { id: 'sell', popup: 'v-sell', name: 'SCP MARKET' },
  { id: 'fuse', popup: 'v-fuse', name: 'FUSE MACHINE' },
  { id: 'skins', popup: 'base', name: 'BASE SKINS stand' },
  { id: 'quests', popup: 'quests', name: 'QUEST BOARD' },
  { id: 'daily', popup: 'v-spin', name: 'SUN SPINNER' },
  { id: 'admin', popup: 'v-admin', name: 'SCP MACHINE' },
  { id: 'chest', popup: 'v-daily', name: 'GROUP CHEST' },
  { id: 'gears', popup: 'v-gearshop', name: 'GEAR SHOP' },
  { id: 'invite', popup: 'v-invite', name: 'INVITE FRIENDS emblem', last: true },
];

// each stage's guardian is bigger than the last (times a normal player): huge by the last stages
import { GUARD_SCALE, HERO_SCALE, standOnStage } from './entities/Heroes.js';

const STEAL_HOLD_SECONDS = 1.2; // how long E is held on an egg before it is yours
// what an egg is called: stage 1's are lucky blocks
const eggName = (tier) => `${tier.block || tier.name} ${tier.box ? 'Lucky Block' : 'Egg'}`;
import { Guardian } from './entities/Guardian.js';
import { CountryGuardian } from './entities/CountryGuardian.js';
import { BlockGuardian } from './entities/BlockGuardian.js';
import { climbJump, jumpAhead, stageIndexAt, trackY } from './util/trackHeight.js';
import { planPath } from './util/guidePath.js';
import { GroundMap } from './util/groundMap.js';
import { tickPillarLines } from './entities/PillarLines.js';
import { Trampoline, trampPrice, trampGain, trampBounceSpeed, trampTheme, trampFromOld, TRAMP_MAX, TRAMP_R } from './entities/Trampoline.js';
import { HatchPod } from './entities/EggPen.js';
import { jumpBoard, speedBoard } from './scenes/StartingPlace.js';
import { PowerTreadmill, millPrice, millGain, millTheme, TM_MAX } from './entities/PowerTreadmill.js';
import { preloadAvatar } from './entities/BloxityAvatar.js';
import { loadEmotes } from '../bloxity/emotes.js';
import { loadFonts } from './util/canvasText.js';
import { bloxity } from '../bloxity/bloxity.js';
import { startedFine, isHosted, reloadGame, listRooms, roomsWithSpace, rememberSpot, lastSpot } from '../net/connection.js';
import { Multiplayer } from '../net/Multiplayer.js';
import { AudioManager } from './audio/AudioManager.js';
import { ProtectorVoice } from './audio/ProtectorVoice.js';
import { MusicPlayer } from './audio/MusicPlayer.js';
import { RemotePlayer, TIER_BY_ID } from './entities/RemotePlayer.js';
import { RemotePlot } from './entities/RemotePlot.js';
import { PLOT_COUNT, setMyPlot, CYCLE_LENGTH, START_POINT, BASE_INCOME, MY_PLOT, PLOT, START_STATS, WORLD, plotCenter, plotToWorld, plotRect, formatNumber, stageSpeed, stageInfo, speedFactor, RUN_SPEED, CARRY_SLOW, WORLD2, PORTAL_POINT } from '../shared/gameData.js';
import { AuraBlast } from './entities/AuraBlast.js';
import {
  FEATURED, PASSES, SPEED_PACKS, CASH_PACKS, rebirthNeed, rebirthMult, START_SLOTS, slotPrice,
  indexReward, OFFLINE_SHARE, OFFLINE_MAX_SECONDS, OFFLINE_10X_GEMS, GROW_ALL_GEMS,
  TRAILS, COMMUNITY_GIFT_SPEED, COMMUNITY_GIFT_CASH, petSellValue, eggSellValue,
} from '../shared/shopCatalog.js';
import {
  LUCKY_BLOCKS, PET_EGGS, PET_EXTRAS, STORE_PASSES, JUMP2X, BUNDLE, BOOSTS, PRESENTS, PACKS, CASH_GEM_PACKS, FREE_EGG,
  OFFLINE_DOUBLE_GEMS, DAILY, DAILY_EVERY,
} from '../shared/storeCatalog.js';
import { luckOf } from '../ui/vid/VidUI.jsx';
import { heroArtRenderer } from './util/heroArt.js';
import { GEM_BUTTONS, GEARS, GEAR_SELL, COIL_BOUNCES, JUMP_UPS, JUMP_MAX, jumpUpPrice, SPEED_UP_GEMS, speedUpAdd, speedUpPrice, UP_BULK, runPace, PASS_COIL, jumpBulkPrice, speedBulk, offlineDoublePrice, growAllPrice, CARRY_UPS, ICE_SKATES, carryCapOf, gradeOf, GEMS_START, RAID_WHEEL } from '../shared/shopCatalog.js';
import { MUTATIONS, MUT_MULT, rollMutation } from '../shared/storeCatalog.js';
import { moneyPassMult, rebirthSkipPrice, skinById, WORLD_BLOCKS } from '../shared/worldCatalog.js';
import { blockOdds, pickFrom } from './util/blockOdds.js';
import { GuardCage } from './entities/GuardCage.js';
import { warmHudIcons } from './util/icon3d.js';
import { shopExtras, heroOfTier } from './systems/ShopExtras.js';
import { machines } from './systems/Machines.js';
import { deviceId, keepBackup, newestSave } from './util/saveBackup.js';
import { gemStore } from './systems/GemStore.js';

const META_KEY = 'egg_heist_meta';   // passes, rebirths, the index, equip slots, last visit (this browser)
// the whole save (see snapshot) kept in this browser when the game plays offline (no server); with a
// server, the player's profile there holds it
const OFFLINE_SAVE_KEY = 'jsh_offline_save';

const _v = new THREE.Vector3();
const _p = new THREE.Vector3();

// the hub's stalls and chest that open their popup when you walk up to them
// (how high Jump can make you jump: 56x a plain jump, enough for the wall up to stage 10)
const JUMP_CAP = 55;
const WALK_IN_SHOPS = new Set(['sell', 'free', 'gemshop', 'winter', 'carry', 'craft', 'quests', 'daily', 'skins', 'fuse', 'gears', 'admin', 'chest', 'invite']);
// the big eggs in the hub and which egg each one sells (E / R / T: x1 / x3 / x10)
const EGG_STANDS = { 'egg:veryop': 'glitched', 'egg:mega': 'sparkle' };

function canDraw3D() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();   // (only a test: given back at once)
    return !!gl;
  } catch { return false; }
}

export class Game {
  constructor(container, ui) {
    this.container = container;
    this.ui = ui;
    this.room = null;
    this.clock = new THREE.Clock();
    this.time = 0;
    this.running = false;
    this.stats = { ...START_STATS };
    this.plotMode = false;
  }

  async start() {
    const ui = this.ui;
    // all the sound: effects (a water drop on every button), the music (a fast, sneaky tune; a faster
    // one while a guardian chases you) and the guardians growling in their own language, following Boxity's volume settings
    this.audio = new AudioManager();
    this.music = new MusicPlayer(this.audio);
    this.voice = new ProtectorVoice(this.audio);
    this.audio.onStart = () => this.music.start();
    this.offAudioSettings = bloxity.onSettings?.((st) => this.audio.setVolumes(st));
    // Boxity can start an ad on its own at any time, while the game loads too: everything stands still
    // and goes quiet until it ends (one already running is told at once)
    this.offAdBreak = bloxity.onAdBreak((on) => { this.adBreak = on; this.audio?.setPaused(on); if (on) this.voice?.stop(); if (!on) this.clock.getDelta(); });
    ui.set({ phase: 'loading', loading: { text: 'Loading fonts', progress: 0.05 } });
    // The loading page follows what is really done: each thing that arrives moves the line on (never
    // back), and before each heavy piece of building the page gets a moment to show the new step.
    let arrived = 0.05;
    const arrives = (thing, share) => thing.then((v) => { arrived += share; ui.set({ loading: { ...ui.get().loading, progress: Math.max(ui.get().loading?.progress || 0, arrived) } }); return v; });
    const stage = async (text, progress) => {
      ui.set({ loading: { text, progress } });
      // (a hidden tab draws no frames: it goes on by the timer)
      await new Promise((r) => { const t = setTimeout(r, 120); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); r(); }, 0)); });
    };
    warmHudIcons();
    bloxity.loadingStart();
    // Boxity's own loading page says what we are doing too
    let step = '';
    const offSteps = ui.subscribe(() => { const t = ui.get().loading?.text; if (t && t !== step) bloxity.loadingStep(step = t); });
    bloxity.adScreen('lobby');   // ads only while the game loads (see bloxity.js AD_SCREENS)
    // the fonts, the Bloxity character model, and the player (and their avatar) from the SDK handshake
    // (at most 12 s: on a very slow connection the game starts and the character comes in when it is here)
    const assets = Promise.race([Promise.all([arrives(loadFonts(), 0.08), arrives(preloadAvatar(), 0.1)]), new Promise((r) => setTimeout(r, 12_000))]);
    loadEmotes();   // (Boxity's emotes, for its picker: see onPlayerEvent below)
    await bloxity.waitForUser?.();
    // a browser that cannot draw 3D cannot play: found out BEFORE a place in a room is taken (it joined,
    // failed at once, left and came back again and again)
    if (!canDraw3D()) throw Object.assign(new Error('This browser cannot show 3D graphics'), { no3D: true });

    // a room on the server (5 players, one per plot; the matchmaker opens more rooms as players come):
    // it gives us our plot, the shared clock and our saved progress. On Bloxity the game cannot play
    // without it (the loading page tries again); in development it plays offline when no server runs.
    // (joined while the fonts and the character model are still loading)
    ui.set({ loading: { text: 'Joining a server', progress: arrived } });
    this.net = new Multiplayer();
    // (a server that was switched off while nobody played takes up to ~45 s to start: the loading
    // page says so, and counts)
    let cold = false;
    bloxity.onColdStart = () => { cold = true; };
    const onWait = (s) => ui.set({ loading: { text: cold || s >= 4 ? `Starting a game server… ${s}s (up to ~45s)` : 'Joining a server', progress: arrived } });
    const joined = arrives(this.net.join(isHosted() ? { onWait } : { maxWaitMs: 2500 }).then(
      () => setMyPlot(this.net.welcome?.plot),
      (err) => {
        if (isHosted()) throw err;
        console.warn('[net] no server: playing offline.', err?.message || err);
        this.net.leave();
      },
    ), 0.12);
    await Promise.all([assets, joined]);

    arrived = 0.35;
    await stage('Building the hub', 0.35);

    // renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    renderer.shadowMap.enabled = true;
    // (one shadow kind, always on: switching shadows on / off or their kind rebuilds every material,
    // a freeze of a second or more, so on Low they are faded out and simply not redrawn instead)
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.LinearToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    // (asking every shader whether it went well makes the game wait for the graphics chip: only when looking for a fault)
    renderer.debug.checkShaderErrors = location.search.includes('shadercheck');
    this.container.appendChild(renderer.domElement);
    this.renderer = renderer;
    heroArtRenderer(renderer);   // (the 3D hero pictures in the popups)

    const scene = new THREE.Scene();
    skipHidden(scene);   // (what is hidden costs nothing)
    scene.fog = new THREE.Fog('#48201a', 600, 1800);
    this.scene = scene;
    this.camera = new THREE.PerspectiveCamera(70, this.container.clientWidth / this.container.clientHeight, 0.5, 6000);   // (far: the tower of stages is seen from the hub)

    // lights
    this.hemi = new THREE.HemisphereLight('#d4ecff', '#6aa04a', 1.25);
    scene.add(this.hemi);
    const sun = new THREE.DirectionalLight('#fff3df', 2.3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = sc.bottom = -90;
    sc.right = sc.top = 90;
    sc.near = 1;
    sc.far = 400;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.4;
    scene.add(sun, sun.target);
    this.sunLight = sun;

    this.sky = new Sky();
    scene.add(this.sky.mesh);

    this.physics = new PhysicsWorld();
    this.place = new StartingPlace(scene, this.physics);
    await stage('Raising your frame', 0.55);
    this.wall = new NightWall(scene, this.physics, this.place.stageStarts);
    // your frame (it grows into a tower as you upgrade it) and the clouds high above the ground
    this.frame = new Frame(scene, this.physics, plotCenter(MY_PLOT));
    this.place.myPads = this.frame.pads;
    this.frame.onLand = () => { if (this.dayNight) this.dayNight.shake = 0.5; }; // (the new floor lands with a thud)
    // on an upgrade the eggs and characters are laid out again in the order they were brought in
    this.frame.onMove = (it, to) => {
      if (it.egg) it.egg.moveTo(to.x, to.y, to.z);
      if (it.hero) {
        it.hero.moveTo(to.x, to.y, to.z);
        it.hero.floor = to.floor;
      }
    };
    this.clouds = new CloudSea(scene, plotCenter(MY_PLOT));
    this.snowfall = new Snowfall(scene);
    this.magics = [];
    await stage('Waking the guardians', 0.65);
    // every stage's protector, a living thing built of blocks (see BlockGuardian.js), guarding its
    // stage's lower field; the stage's country stays behind it (its pets, its data)
    ['Jamaica', 'Greece', 'Italy', 'Japan', 'Egypt', 'Brazil', 'India', 'Mexico', 'Australia', 'Canada'].forEach((country, k) => {
      const key = `guardian${k ? k + 1 : ''}`;
      this[key] = new BlockGuardian(scene, this.place[`${key}Home`], { country, stage: k + 1 });
    });
    this.guardians = [this.guardian, this.guardian2, this.guardian3, this.guardian4, this.guardian5,
      this.guardian6, this.guardian7, this.guardian8, this.guardian9, this.guardian10];
    for (const g of this.guardians) g.onAngry = (c) => {
      this.toast(`${c.name} saw you steal! It is coming for you: RUN!`, '#ff4a4a');
      this.protectorSays(c, 'steal', true);
    };
    this.guardians.forEach((g, i) => {
      g.stage = i + 1;
      if (!g.country) g.group.scale.setScalar(GUARD_SCALE[i]);   // (a country is built at its own size)
      // he chases at his stage's Speed: a thief carrying an egg with that much Speed runs just as
      // fast (he is a touch slower, so the same Speed gets away); less Speed and he catches them
      g.guardSpeed = stageSpeed(g.stage).guard;
      g.chaseSpeed = RUN_SPEED * speedFactor(g.guardSpeed) * CARRY_SLOW * 0.96;
      // (the country also chases anyone in its lower field, carrying nothing: as fast as a player
      // with its stage's Speed, a touch slower)
      g.freeChaseSpeed = RUN_SPEED * speedFactor(g.guardSpeed) * 0.96;
    });
    this.heroes = [];
    // when a guardian's egg is stolen he smashes the ground: the ground erupts, and the camera of
    // the player who stole it shakes. (Guardians react to the local player on this client, so other
    // players never feel the shake: each one only feels it when they steal.)
    this.slams = [];
    for (const g of this.guardians) g.onSlam = (gd, x, z) => this.guardianSlam(gd, x, z);
    // every guardian burns with a power aura in his own colours: fire, smoke and magic dust
    const AURA = {
      pirate: ['#7ff0ff', '#2a8aff'], dancer: ['#ffffff', '#a8a8ff'], hero: ['#ffd23a', '#ff7a1a'], hunter: ['#ffb04a', '#ff5a1a'],
      warlord: ['#ff3a4a', '#a00a1a'], brute: ['#e8e8ff', '#7aa4ff'], shadow: ['#a060ff', '#4a10c0'], fighter: ['#ff5a5a', '#ffb03a'],
      giant: ['#ff2a4a', '#ff8a2a'], swordsman: ['#b07aff', '#3a0a8a'],
    };
    for (const g of this.guardians) {
      g.auraColors = g.country ? g.colors : AURA[g.outfit] || AURA.pirate;
      g.fx = g.country ? null : new GuardianAura(scene, { height: g.height, colors: g.auraColors });   // (a country has no fire aura)
    }
    this.blasts = [];   // the aura blasts of the slams
    this.place.addStageSigns?.();
    // each stage's guardian, so the stage's growing egg knows how tall it has to get
    this.place.setGuardians({
      1: this.guardian, 2: this.guardian2, 3: this.guardian3, 4: this.guardian4, 5: this.guardian5,
      6: this.guardian6, 7: this.guardian7, 8: this.guardian8, 9: this.guardian9, 10: this.guardian10,
    });

    await stage('Spawning', 0.75);
    const name = bloxity.displayName?.() || 'You'; // a guest gets Bloxity's guest name
    this.player = new LocalPlayer(scene, name);
    this.worn = new WornGear(this.player);   // (the coils and shoes you bought, on your feet)
    // the coil's own bounces after a jump: a puff of its colour and a boing each time
    this.player.onBounce = (n) => {
      this.worn.squash();
      this.fx?.burst(this.player.pos.clone().setY(this.player.pos.y + 0.5), this.coilWorn?.color || '#7ae4ff', 10 - n * 2, 10);
      this.audio?.boing();
    };
    // your profile board over the gate of your plot
    this.profileBoard = new ProfileBoard(scene, this.physics, plotCenter(MY_PLOT), { name, pfp: bloxity.pfp?.() });
    this.updateProfileBoard();
    // everyone starts on the starting point in the hub (the glowing crown emblem), facing the track
    this.player.pos.set(START_POINT.x, 0, START_POINT.z + 4);
    // floating hit numbers, sparks and smoke; the swings in the air
    this.fx = new Effects(scene);
    this.guideMarker = new GuideMarker(scene);
    this.guideArrows = new GuideArrows(scene);   // where to take a carried egg (the gate, or the ladder to a floor with room)
    this.runDust = new RunDust(scene);   // magic dust from your feet while you run
    this.landFx = new LandFx(scene);     // magic rings bursting where you land from a jump
    TrailRibbon.camera = this.camera;
    this.dog = new Dog(scene);                   // your little dog (the Pets button)
    this.trail = new TrailRibbon();              // the trail you wear (Trail Shop)
    scene.add(this.trail.mesh);
    this.swings = [];
    this.myHits = { n: 0, t: 0 };
    this.rivals = [];        // (no made-up players: the only other players are real ones in your room)

    this.input = new InputSystem();
    this.cameraCtl = new CameraController(this.camera, renderer.domElement);
    this.setupBoardButtons(renderer.domElement);
    this.cameraCtl.yaw = 0;
    this.cameraCtl.pitch = 0.38;
    this.cameraCtl.distance = this.cameraCtl.targetDistance = 42;
    this.cameraCtl.max = 75; // zoomed all the way out you still look over the hub, not far past the walls

    this.dayNight = new DayNightSystem({
      sky: this.sky, sun, hemi: this.hemi, scene, wall: this.wall, place: this.place, ui, renderer,
    });
    this.place.clockTime = () => this.dayNight.time();   // (for the big screen over the track)
    // the walls landing, and the change itself, bring anyone on the track back to the hub (a box you
    // carry stays with you)
    this.dayNight.onWallLand = (coming) => this.backToStart(`${coming} is coming`);
    this.dayNight.onChange = (phase, first) => {
      this.backToStart({ day: 'A new day', snow: 'Snow is falling', night: 'Night is here' }[phase]);
      if (!first) this.audio?.newTime(phase);
    };

    this.offInput = this.input.onKey((code) => {
      if (code === 'KeyE') this.interaction.interact();
      if (code === 'KeyQ') this.interaction.dropEggs();
      if (code === 'Digit1') this.toggleBat();
      if (code === 'Digit2') this.toggleCoil();
      if (code === 'KeyT') this.dayNight.skipToNextPhase();
      if (code === 'KeyB') this.togglePlotMode();   // (never P: it opens Boxity's pause menu)
      // at an egg stand: R buys 3, T buys 10 (E buys 1: see interact)
      if (this.eggStandId && !this.ui.get().popup && (code === 'KeyR' || code === 'KeyT')) this.storeBuy('petEgg', this.eggStandId, code === 'KeyR' ? 3 : 10);   // (Plot Mode has no HUD button any more)
    });

    // what the HUD and the touch buttons call
    this.interaction = {
      interact: () => this.interact(),
      click: () => this.interact(),
      dropEggs: () => this.dropCarried(),
    };
    this.ui.set({
      stats: { cash: this.stats.cash, income: this.stats.income, speed: this.stats.speed, treadmill: 'none', axe: 'bat' },
      profile: { name, pfp: bloxity.pfp?.(), gems: 0, muted: false },
      plotMode: false,
    });
    this.ui.actions = {
      togglePlotMode: () => this.togglePlotMode(),
      buyTrail: (id, free) => this.buyTrail(id, free),
      equipTrail: (id) => this.equipTrail(id),
      sellItems: (pets, eggs) => this.sellItems(pets, eggs),
      claimCommunity: () => this.claimCommunity(),
      // the speaker on the profile card: Boxity's synced master volume
      toggleMute: () => { bloxity.setMuted(!this.ui.get().profile?.muted); this.refreshProfile(); },
      // a near-empty room: move to the busier room offered (moveRoom), or stay
      moveRoom: () => { const id = this.ui.get().moveRoom?.id; this.ui.set({ popup: null }); if (id) this.moveToRoom(id); },
      stayInRoom: () => { this.ui.set({ popup: null }); this.lonelyAskAt = Date.now() + LONELY_ASK_AGAIN_MS; },
      upgradeFrameNow: () => {
        const it = this.place.interactables.find((x) => x.id === `pen:${MY_PLOT}`);
        this.ui.set({ popup: null });
        if (it) this.upgradeFrame(it);
      },
      skipPhase: () => this.dayNight.skipToNextPhase(),
      toggleDog: () => this.toggleDog(),
      toggleBat: () => this.toggleBat(),
      buyPass: (id) => this.storeBuy('pass', id),
      // the shop, the welcome back, rebirth, index, growing eggs and crew popups
      shopBuy: (kind, id, n) => this.shopBuy(kind, id, n),
      claimOffline: (mult) => this.claimOffline(mult, true),
      rebirth: () => this.rebirth(),
      rebirthSkip: () => this.rebirthSkip(),
      indexClaim: (id) => this.indexClaim(id),
      hatchFromPanel: (uid) => this.hatchFromPanel(uid),
      growAll: () => this.growAll(true),
      toggleCrew: (uid) => this.toggleCrew(uid),
      equipBest: () => this.equipBest(),
      buySlots: () => this.buySlots(),
      // the new HUD (like the video): buying with cash, daily rewards, the jump boost switch, invites
      storeBuy: (kind, id, n) => this.storeBuy(kind, id, n),
      dailyClaim: () => this.dailyClaim(),
      toggleJumpBoost: () => { this.meta.jumpBoostOff = !this.meta.jumpBoostOff; this.applyJump(); this.pushMeta(); },
      // Set Jump: how much of your Jump to use (0..1, 1: MAX)
      setJump: (k) => { this.meta.jumpSet = Math.max(0, Math.min(1, +k || 0)); this.applyJump(); this.pushMeta(); },
      invite: () => this.invite(),
      inviteFriend: (id, name) => this.inviteFriend(id, name),
      roomId: () => this.net?.room?.roomId || null,
      buyGear: (id, gems) => this.buyGear(id, gems),
      sellGear: (id) => this.sellGear(id),
      // the Upgrades stall: more Jump (JUMP_UPS) or more Speed, with cash or Gems
      buyUpgrade: (id, gems, n) => this.buyUpgrade(id, gems, n),
      // Auto Bounce (the Gear Shop and Set Jump popups): a coil's own bounces after a jump, on or off
      toggleBounce: () => {
        const off = this.meta.bounceOff = !this.meta.bounceOff;
        this.pushMeta();
        this.saveSoon();
        this.toast(off ? 'Bounce stopped: one jump, one landing!' : 'Bounce is back on!', off ? '#7ae4ff' : '#5dff4a');
      },
      // the Raid, Winter and Carry shops
      buyRaid: (id, cash) => this.buyRaid(id, cash),
      buySkates: () => this.buySkates(),
      buyCarry: () => this.buyCarry(),
      equipGear: (id) => { if (this.meta.gears?.[id]) { this.meta.gear = id; this.meta.coilOff = false; this.pushMeta(); } },
      // the lobby's machines and the coil switch (see systems/Machines.js)
      toggleCoil: () => this.toggleCoil(),
      buySpins: (n) => this.buySpins(n),
      spin: () => this.spin(),
      adminEvent: (id) => this.adminEvent(id),
      craftHero: (tierId, uids) => this.craftHero(tierId, uids),
      craftRefresh: () => this.craftRefresh(),
      fuse: (uids) => this.fuse(uids),
      // the new windows and buttons (see systems/ShopExtras.js)
      goTo: (where) => this.goTo(where),
      equipSkin: (id) => this.equipSkin(id),
      claimQuest: (kind, id) => this.claimQuest(kind, id),
      claimCollection: () => this.claimCollection(),
      rollGrade: (uid, cash) => this.rollGrade(uid, cash),
      buyGems: (n) => this.buyGems(n),
      buyWinter: () => this.buyWinter(),
      buyCarryMore: (gems) => this.buyCarryMore(gems),
      craft: (uids) => this.craft(uids),
      openTrade: () => { this.pushCrew(); this.pushTraders(); this.ui.set({ popup: 'trade' }); },
      askTrade: (sid) => this.askTrade(sid),
      giftPass: (sid, id) => this.giftPass(sid, id),
      listPlayers: () => this.pushTraders(),
      answerTrade: (yes) => this.answerTrade(yes),
      allowTrades: (on) => this.allowTrades(on),
      offerTrade: (uids, cash) => this.offerTrade(uids, cash),
      readyTrade: (on) => this.readyTrade(on),
      cancelTrade: () => this.cancelTrade(),
    };
    this.initMeta();
    if (this.net.online) {
      this.syncClock(this.net.welcome);
      const kept = newestSave(this.net.user, this.net.welcome?.save);
      if (kept) this.restoreSave(kept);
      this.net.onClock = (c) => this.syncClock(c);
      this.net.top ||= this.net.welcome?.top || null;   // (a fresher board may have come already)
      this.net.onLeaderboard = () => this.refreshLeaderboard();
      this.net.onLiked = (m) => this.toast(m.text, m.ok ? '#5dff4a' : '#ffffff');
      // a dropped connection, or a server that was restarted: the game carries on while it joins a room
      // again in the background (never a loading page, never another plot: see Multiplayer.js)
      this.net.onReconnecting = (on) => this.ui.set({ netDown: on });
      this.net.onReconnected = () => { this.sentCarry = null; this.plotKey = null; this.sendAvatar(); this.saveNow(); this.net.send('store:ready'); };
      this.setupTrade();
      if (this.meta.noTrades) this.net.send('tradeOn', { on: false });
      this.sendAvatar();
      this.offNetAvatar = bloxity.onAvatar?.(() => this.sendAvatar());
    } else {
      // offline (no server): what was built up here last time, kept in this browser
      this.playsOffline = true;
      let local = null;
      try { local = JSON.parse(localStorage.getItem(OFFLINE_SAVE_KEY)); } catch {}
      if (local) this.restoreSave(local);
    }
    this.applySkin();
    this.setupTrampoline();
    this.setupTreadmill();
    if (this.meta.spinDue != null) this.spinDone();   // (left while the wheel was turning: the prize)
    this.backOnSpot();
    // leaving (closing the tab, reloading, switching to another tab or app): saved right away. Phones
    // often skip beforeunload, so pagehide and the page being hidden save too.
    this.onUnload = () => { this.saveMeta(); this.saveNow(); this.keepSpot(); };
    this.onHidden = () => { if (document.visibilityState === 'hidden') this.onUnload(); };
    window.addEventListener('beforeunload', this.onUnload);
    this.onBye = () => { this.onUnload(); this.net?.send('bye'); };   // (the server frees our place soon)
    window.addEventListener('pagehide', this.onBye);
    document.addEventListener('visibilitychange', this.onHidden);

    // leaderboard: real players only
    this.refreshLeaderboard();

    this.onResize = () => {
      const w = this.container.clientWidth, h = this.container.clientHeight;
      renderer.setSize(w, h);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', this.onResize);
    this.onResizeQuality = () => this.quality && this.applyQuality(this.quality.level, this.quality.settings);
    window.addEventListener('resize', this.onResizeQuality);

    await stage('Getting the graphics ready', 0.88);
    // first frame before the loading page fades, so it never fades into black
    this.dayNight.update(0);
    this.renderer.render(scene, this.camera);
    this.prewarm();
    // everything is here: the line fills up, and the player goes into the game by themselves
    await stage('Ready', 1);
    await new Promise((r) => setTimeout(r, 350));   // (long enough to see it full)
    await bloxity.loadingAdSeen();     // (ads only here, while loading: the one on the page now is let be seen)
    while (this.adBreak) await new Promise((r) => setTimeout(r, 100));   // (a video of Boxity's still running)
    ui.set({ phase: 'playing' });
    offSteps();
    bloxity.loadingEnd();
    bloxity.hideAds();                 // the loading banners go...
    bloxity.adScreen('gameplay');      // ...and none while playing (gameplay is declared show: false)
    bloxity.gameplayStart();
    startedFine();
    // the profile card (top right): your Boxity account's picture and name, or as a guest the base
    // character's picture and a random name; kept up to date when you sign in or out
    // Signing in or out while playing: the room has us as the player we joined as, so everything
    // would keep saving to that profile (the guest's) and the account would not have it next time.
    // The game is saved and joins again as the new player (a guest's progress moves into an account
    // that has none yet: see the server's carryGuestProgress).
    this.joinedAs = this.net?.online ? bloxity.userId() : undefined;
    this.offUser = bloxity.onUser(() => {
      this.refreshProfile();
      if (this.joinedAs === undefined || bloxity.userId() === this.joinedAs) { clearTimeout(this.userSwitchT); return; }
      clearTimeout(this.userSwitchT);
      // (a moment first: the SDK can say "nobody" for an instant while it refreshes the sign-in)
      // (and longer still when a signed-in player seems signed out: that must never throw them out by mistake)
      this.userSwitchT = setTimeout(() => { if (bloxity.userId() !== this.joinedAs) this.switchPlayer(); }, bloxity.userId() ? 1500 : 10_000);
    });
    this.gemsTimer = setInterval(() => this.refreshGems(), 30_000);
    // Boxity's emote picker and its menu's "Reset Character"
    this.offPlayerEvent = bloxity.onPlayerEvent(({ event, data }) => {
      try {
        if (event === 'play_emote' && typeof data === 'string') {
          this.player.avatar?.playEmote?.(data);       // (unknown ids are ignored; moving stops it)
          this.net?.send('emote', { id: data });       // ...and on everyone else's screen
        } else if (event === 'respawn_request') this.resetCharacter();
      } catch (err) { console.warn('[bloxity] player event:', err?.message || err); }
    });
    // Boxity draws the chat; each player's latest message shows over their character
    this.offChat = bloxity.onChat((m) => this.chatBubble(m));
    if (this.net) this.net.onEmote = ({ sid, id } = {}) => this.remotes?.get(sid)?.avatar?.playEmote?.(id);
    // a Boxity event started or ended: the new jump height now (cash and speed read the knobs live)
    if (this.net) this.net.onEvents = () => { this.applyJump(); this.pushStats(); };

    // Adaptive quality: watches the frame rate and the connection, and turns the graphics and the
    // animation up on strong devices with a good signal, and down on weak ones or a weak signal.
    this.quality = new QualityManager({
      onLevel: (level, q) => this.applyQuality(level, q),
      onNetwork: (grade) => { this.netGrade = grade; },
    });
    this.offSettings = bloxity.onSettings?.((s) => {
      this.quality.setCap(s.graphics_quality);
      this.cameraCtl.sensitivity = Math.min(5, Math.max(0.1, Number(s.camera_sensitivity) || 1));
      this.ui.set({ showFps: s.show_fps === 'true' });
    });
    this.onOffline = () => this.quality.pingFailed(true);
    window.addEventListener('offline', this.onOffline);
    this.quality.start();

    this.setupGems();   // (purchases may come from here on)
    if (import.meta.env.DEV) window.__game = this; // for debugging in the console
    this.running = true;
    this.clock.start();
    this.loop();
  }

  loop = () => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.loop);
    const raw = this.clock.getDelta();
    if (this.adBreak) return;          // (an ad break: frozen until it ends)
    const dt = Math.min(0.05, raw);
    this.frameDt = dt;
    this.time += dt;
    this.quality?.frame(raw, (t) => this.sendPing(t), this.workMs);
    const began = performance.now();
    // the frame rate from moment to moment (eased over about half a second): the mist reacts to a
    // slow patch at once, long before the quality tier changes
    if (raw < 1) this.fastMs = this.fastMs == null ? raw * 1000 : this.fastMs + (Math.min(250, raw * 1000) - this.fastMs) * 0.08;
    this.struggling = (this.fastMs || 16) > 26 * (60 / (this.quality?.target || 60));   // (under about 38 FPS)
    // (and while it is: the far-away crowds and characters animate every other frame, like on Low)
    if (this.tierLow != null) this.lowAnim = this.tierLow || this.struggling;
    this.update(dt);
    // shadows are redrawn only every N frames on the lower tiers (they barely move)
    // (Low: shadows faded out and never redrawn; a sudden slow patch: redrawn every other frame)
    const sm = this.renderer.shadowMap;
    this.updateShadowFade(dt);
    const every = this.shadowsOn === false ? 0 : this.struggling ? Math.max(2, this.shadowEvery || 1) : this.shadowEvery || 1;
    if (every > 0) {
      this.shadowFrame = ((this.shadowFrame || 0) + 1) % every;
      if (this.shadowFrame === 0) sm.needsUpdate = true;
    }
    this.renderer.render(this.scene, this.camera);
    this.workMs = performance.now() - began;   // (how busy the game itself is: see QualityManager.findTarget)
  };

  update(dt) {
    const { input, player, cameraCtl } = this;
    animFrame(this.camera, this.quality?.level || 'high', this.struggling);
    input.update();
    {
      const coil = this.coilWorn, shoes = !!this.meta.passes?.speed2x;
      player.speedMul = this.knob('moveSpeed') * runPace(this.stats.speed, { shoes, pct: coil?.pct || 0, skates: !!this.meta.skates });   // more Speed, Speed Shoes, a coil: faster feet
      player.carrySlow = CARRY_UPS[(this.meta.carry || 0) - 1]?.speed ?? CARRY_SLOW;   // (the Carry shop)
      player.coilBounces = coil && !this.meta.bounceOff ? COIL_BOUNCES : 0;   // (wearing a coil)
      this.worn.wear(coil?.color || null, shoes ? 'shoes' : this.meta.skates ? 'skates' : null);
      player.flying = this.boostOn('carpet');   // the Magic Carpet: jump again in the air, as often as you like
      this.updateCarpet(dt);
      if (this.meta.passes?.collectAll) this.autoHatch(dt);
      this.updateAdminShow(dt);
      const mv = input.moveVector();
      if (!player.climb) {
        const lad = this.frame.ladderAt(player.pos);
        if (lad?.at === 'bottom' && mv.y > 0.5) player.startClimb(lad.ladder);
        else if (lad?.at === 'top' && mv.y < -0.5) player.startClimb(lad.ladder, true);
      }
      const wasGrounded = player.grounded, fallSpeed = -player.vel.y;
      player.update(dt, mv, cameraCtl.yaw, input.consumeJump(), this.physics);
      this.worn.update(dt);
      this.updatePortals(dt);
      // landed from a jump (or a fall): magic rings and sparkles burst out round the feet
      if (!wasGrounded && player.grounded && fallSpeed > 14 && !player.climb) this.landFx.burst(player.pos, Math.max(0.8, fallSpeed / 38));
      const ground = player.grounded && !player.climb ? Math.hypot(player.vel.x, player.vel.z) : 0;
      const su = this.renderer.domElement.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
      this.runDust.update(dt, player.pos, ground, player.speedMul || 1, su);
      this.trail.update(dt, player.pos);
      if (this.tramp && player.grounded && !player.climb && !player.carried && this.tramp.isOn(player.pos)) this.trampBounce();
      // on the treadmill's belt: running in place, training Speed
      player.onTreadmill = !!(this.mill && player.grounded && !player.climb && this.mill.isOn(player.pos));
      if (player.onTreadmill) this.millTrain(dt); else this.millT = 0;
    }
    this.tramp?.update(dt, this.time, this.renderer.domElement.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360)));
    tickPillarLines(this.time, this.dayNight?.light?.n || 0);   // (the highlight lines on every frame's pillars)
    this.mill?.update(dt, this.time, !!player.onTreadmill, this.renderer.domElement.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360)));
    if (this.pods?.length) {
      for (const pod of this.pods) pod.update(dt, this.time);
      this.pods = this.pods.filter((pod) => pod.state !== 'done');
    }
    this.frame.update(dt, this.time);
    // (the sea of clouds under your frame is only for the hub: on the track the stages climb far over
    // it and must stay in view)
    this.clouds.update(dt, this.player.pos.z < WORLD.wallZ ? 0 : this.player.pos.y);
    if (this.magics.length) {
      const su = this.renderer.domElement.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
      this.magics = this.magics.filter((m) => m.update(dt, su));
    }
    // the characters in your pen: animated only while near enough to be seen (every other frame on Low)
    for (const h of this.heroes || []) {
      const near = Math.hypot(h.group.position.x - this.camera.position.x, h.group.position.z - this.camera.position.z) < (this.drawDistance ?? Infinity);
      const hidden = this.clouds.k > 0.85 && h.group.position.y < 10;
      h.visible = near && !hidden;
      const sameFloor = Math.abs(h.group.position.y - this.player.pos.y) < 45;
      const step = near && !hidden && sameFloor ? animStep(h, h.group.position.x, h.group.position.z, dt) : 0;
      if (step) h.update(step, this.time, this.player);
    }

    if (this.dog.update(dt, !!this.meta?.dog, player.pos, player.facing, player.grounded && !player.climb, this.physics)) this.dogCame();
    this.dayNight.update(dt);
    this.place.update(dt, this.time);
    this.updateCombat(dt);
    if (this.stomps?.length) this.stomps = this.stomps.filter((x) => x.update(dt));
    this.landFx.update(dt);
    // the guardians: the ones far away are hidden and not animated (they still guard: their logic
    // runs, only the drawing and the body animation are skipped); on Low the near ones animate at
    // half rate
    const cam = this.camera.position;
    this.animTick = !this.animTick;
    // (how fast you can run with a block: a guardian chasing you home stays at your heels)
    this.player.pace = RUN_SPEED * (this.player.speedMul || 1) * (this.player.carrySlow ?? CARRY_SLOW);
    for (const g of this.guardians) {
      const far = Math.hypot(g.group.position.x - cam.x, g.group.position.z - cam.z) > (this.drawDistance ?? Infinity) + 30;
      g.lite = far || !animStep(g, g.group.position.x, g.group.position.z, dt);
      // (Jail Guards: it stands locked in its cage and chases nobody)
      const jailed = this.jailUntil > Date.now();
      if (jailed) { g.state = 'roam'; g.speed = 0; g.wasThief = false; (g.cage ||= new GuardCage(this.scene, g)); }
      else g.update(dt, this.time, this.player, WORLD.safeZ, () => this.caught(g));
      if (g.cage && !g.cage.update(dt, this.time, jailed, far)) { g.cage.dispose(); g.cage = null; }
      g.group.visible = !far;
      // the glowing rings and light round a guardian only show from nearby (never from far across the map)
      const glow = !far && Math.hypot(g.group.position.x - cam.x, g.group.position.z - cam.z) < 260;
      g.aura.visible = g.territory.visible = glow;
      g.footRing.visible = false;   // (no circle on the ground under the protectors)
      // the power aura: only for the guardians near enough to be drawn; on Low it is updated every
      // other frame (it catches up the time it skipped)
      if (!g.fx) continue;
      g.fx.visible = !far;
      g.fxDt = (g.fxDt || 0) + dt;
      if (!far && (!this.lowAnim || this.animTick)) {
        g.fx.update(g.fxDt, this.time, g.group.position.x, g.group.position.z, g.state === 'chase' || g.state === 'slam');
        g.fxDt = 0;
      }
    }
    this.updateChase(dt);
    this.sky.update(dt, this.camera.position);
    this.snowfall.update(dt, this.dayNight.light.fall, this.dayNight.light.n, this.camera, this.renderer.domElement.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360)));
    this.place.smoke?.update(dt, this.dayNight?.light?.n || 0, this.renderer.domElement.height, this.dayNight?.light?.s || 0);
    this.place.uplights?.update(this.time, this.dayNight?.light?.n || 0);     // (the night beams round the hub)
    GuardianAura.setView(this.renderer.domElement.height, this.camera.fov);

    // draw only what is near enough (checked a few times a second), and keep the HUD readout fresh
    this.updateView(dt);
    this.cullTimer = (this.cullTimer || 0) - dt;
    if (this.cullTimer <= 0) {
      this.cullTimer = 0.25;
      // (just through a portal the camera is still at the other end: go by the player then)
      const c = Math.abs(this.camera.position.x - player.pos.x) > 1000 ? player.pos : this.camera.position;
      // high up the frame, under the sea of clouds only your frame and its neighbours are drawn
      this.place.cull(c.x, c.z, this.clouds.k > 0.85 ? Math.min(this.drawDistance ?? Infinity, 170) : this.drawDistance ?? Infinity, this.drawDistance ?? Infinity, this.quality?.settings.props);   // (the mountains and the walls: further still)
      this.runDust.setLevel(this.fxLevel());
      this.landFx.setLevel(this.fxLevel());
      this.snowfall.setLevel(this.fxLevel());
      { const f = this.frame; this.snowfall.setRoof(f.c, PLOT.width, f.D, f.fz, f.coveredTo); }   // (no snow under your own floors)
      // (the readout once a second, and only when something on it changed: every change draws the HUD again)
      if ((this.perfN = (this.perfN || 0) + 1) % 12 === 0) this.onePass();   // (what has come since: every 3 seconds)
      this.keepShaders();
      if (this.perfN % 4 === 1) {
        const q = this.quality, ping = q?.ping == null ? null : q.ping < 1000 ? Math.max(5, Math.round(q.ping / 5) * 5) : 999;
        const perf = { tier: q?.settings.label, fps: this.ui.get().showFps ? Math.round(q?.fps || 0) : 0, net: this.netGrade || 'good', ping };
        const key = Object.values(perf).join();
        if (key !== this.perfKey) { this.perfKey = key; this.ui.set({ perf }); }
      }
    }

    // camera: follow the player, or look down over your plot in Plot Mode
    if (this.plotMode) {
      const c = plotCenter(MY_PLOT);
      _v.set(c.x, 2, c.z);
    } else _v.copy(player.pos).add(_p.set(0, 4.5, 0));
    cameraCtl.update(dt, _v, input.cameraTurn(false), input.cameraPitch());
    this.keepCameraInside(_v);
    if (this.dayNight.shake > 0 && this.cameraShake !== false) {
      const s = this.dayNight.shake * 0.9;
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
    }
    // the ground slams
    this.slams = this.slams.filter((s) => s.update(dt));
    if (this.blasts.length) {
      const su = this.renderer.domElement.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
      this.blasts = this.blasts.filter((b) => b.update(dt, su));
    }
    if (this.slamShake > 0) {
      // a hard jolt that rumbles away (always on: it is how the thief feels the hit; a little
      // gentler on the lower tiers)
      const k = this.slamShake * (this.cameraShake === false ? 0.6 : 1);
      const tt = this.time * 60;
      this.camera.position.x += Math.sin(tt * 1.7) * k * 1.6;
      this.camera.position.y += Math.sin(tt * 2.3 + 1) * k * 1.4;
      this.camera.position.z += Math.sin(tt * 1.3 + 2) * k * 0.8;
      this.slamShake = Math.max(0, this.slamShake - dt * 1.6);
    }

    // the shadow light follows the player
    this.dayNight.lightDir(_p);
    this.sunLight.position.copy(player.pos).addScaledVector(_p, 180);
    this.sunLight.target.position.copy(player.pos);

    // income
    this.cashAcc = (this.cashAcc || 0) + dt;
    if (this.cashAcc >= 1) {
      this.cashAcc -= 1;
      // everyone earns BASE_INCOME a second, plus what their characters make (times the passes and rebirths)
      this.stats.cash += this.perSec;
      // ... and their Speed grows by itself, 2 every second; the HUD shows both coming in
      this.stats.speed += SPEED_PER_SEC;
      this.tickN = (this.tickN || 0) + 1;
      this.pushStats({ tick: { n: this.tickN, cash: this.perSec, speed: SPEED_PER_SEC } });   // (one HUD update a second)
      this.pushPen();
      this.tickExtras();
      this.meta.perSec = this.perSec;
      this.meta.lastSeen = Date.now();
      if (Math.floor(this.time) % 5 === 0) { this.saveMeta(); this.keepSpot(); }
      if (Math.floor(this.time) % 5 === 0) this.refreshLeaderboard();
    }

    this.updatePrompt();
    this.checkDelivery();
    this.updateGuide(dt);
    this.updateShops();
    this.updateEggStand();
    this.updateNet(dt);
    this.updateEmptyFrames(dt);
    // the save: every 10 s, and within a second of anything bought, placed, upgraded or opened
    // (online to the profile on the server, offline to this browser)
    this.saveT = (this.saveT || 0) + dt;
    if (this.saveT >= 10) { this.saveT = 0; this.saveNow(); }
    // the haunted music box; the chase tune while a protector is after you (and a moment after)
    // ...and now and then, when all is quiet, something stirs far away
    if (this.chaseHold > 0) this.hauntT = Math.max(this.hauntT ?? 0, 15);
    else if ((this.hauntT = (this.hauntT ?? 20) - dt) <= 0) { this.hauntT = 28 + Math.random() * 30; this.audio?.haunt(); }
    const song = this.chaseHold > 0 ? 'chase' : 'lobby';
    if (song !== this.songKey) { this.songKey = song; this.music?.setSong(song); }
  }

  // A guardian's fists hit the ground at x, z (see Guardian's slam).
  guardianSlam(g, x, z) {
    this.audio?.slam(g.group.scale.x / 2.3);   // a thunder-like boom, a rumble and falling debris
    const size = (g.group.scale.x / 2.3) * 1.6; // (bigger than him: it should feel huge)
    const level = this.quality?.tier || 'high';
    // only a couple at once (a weak device never gets a pile of them)
    if (this.slams.length >= (level === 'low' ? 1 : 3)) this.slams.shift().dispose();
    const stageGround = { 1: ['#8a90c8', '#6a8a4a', '#a8a2b4'], 2: ['#3a1a14', '#6a4a3a', '#48964a'] };
    const GLOW = { pirate: '#7ff0ff', dancer: '#ffffff', hero: '#ffd23a', hunter: '#ffb04a', warlord: '#ff3a4a', brute: '#e8e8ff', shadow: '#a060ff', fighter: '#ff5a5a', giant: '#ff2a4a', swordsman: '#b07aff' };
    this.slams.push(new GroundSlam(this.scene, {
      x, z, size, level, color: GLOW[g.outfit] || '#7ff0ff',
      ground: stageGround[g.stage] || ['#8a7a6a', '#6a5a4a', '#a8988a', '#c8bca8'],
    }));
    // his aura bursts out with it: a huge wave of his power fire all round him
    if (this.blasts.length >= (level === 'low' ? 1 : 2)) this.blasts.shift().dispose();
    this.blasts.push(new AuraBlast(this.scene, { x: g.group.position.x, z: g.group.position.z, size: g.group.scale.x / 2.3, colors: [...(g.auraColors || ['#ffb04a', '#ff5a1a']), '#ffffff'], level }));
    // the thief feels it: the closer, the harder the jolt
    const d = Math.hypot(this.player.pos.x - x, this.player.pos.z - z);
    this.slamShake = Math.max(this.slamShake || 0, Math.max(0.35, 1.3 - d / 60));
    const faster = this.stats.speed < g.guardSpeed;
    this.toast(faster ? `The guardian is ANGRY! He is faster than you (⚡ ${formatNumber(g.guardSpeed)}): RUN!` : 'The guardian is ANGRY! RUN, you can outrun him!', '#ff4a4a');
  }

  // Glows and other see-through sheets seen from both sides: drawn once. (three.js draws them twice, back and front,
  // and sets their material up again both times in every frame; with nothing written to the depth it looks the same.)
  onePass() {
    this.scene.traverse((o) => {
      const m = o.material;
      if (!m) return;
      for (const x of Array.isArray(m) ? m : [m]) if (x.transparent && !x.depthWrite && !x.forceSinglePass) x.forceSinglePass = true;
    });
  }

  // Apply a quality tier (see QualityManager.QUALITY).
  // Sends every mesh, texture and shader to the graphics card now (once, while loading): a frame
  // drawn with nothing left out for being off screen. Without this, the first time a far part of the
  // world came into view (running fast down the track), uploading it froze that frame.
  prewarm() {
    this.onePass();
    // (what only shows later, a flash of lightning, is made ready now too)
    const later = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0.01, 0)]), new THREE.LineBasicMaterial({ transparent: true, opacity: 0 }));
    this.scene.add(later);
    const kept = [];
    this.scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isSprite || o.isLine) { kept.push([o, o.frustumCulled]); o.frustumCulled = false; } });
    try {
      this.renderer.compile(this.scene, this.camera);
      this.renderer.render(this.scene, this.camera);
    } catch (e) { console.warn('[prewarm]', e); }
    for (const [o, f] of kept) o.frustumCulled = f;
    this.keepShaders();
    this.scene.remove(later);
    later.geometry.dispose();
    later.material.dispose();
  }

  // three.js throws a shader away with the last thing that used it, and builds it again for the next one: every
  // flash, burst or slam would hold up a frame. Here each one is kept once it is built (there are some 70 in all).
  keepShaders() {
    this.shadersKept ||= new WeakSet();
    for (const p of this.renderer.info.programs || []) if (!this.shadersKept.has(p)) { this.shadersKept.add(p); p.usedTimes++; }
  }

  // the profile card and your name tag: from your Boxity account, or the guest's name and picture
  refreshProfile() {
    const name = bloxity.displayName?.() || 'Player';
    const prev = this.ui.get().profile || {};
    this.ui.set({ profile: { ...prev, name, pfp: bloxity.pfp?.(), guest: !bloxity.user, muted: bloxity.settings?.master_volume === '0' } });
    this.player?.setName?.(name);
    if (this.profileBoard && this.profileBoard.profile?.name !== name) this.profileBoard.setProfile({ name, pfp: bloxity.pfp?.() });
    this.refreshGems();
  }

  async refreshGems() {
    if (!GEM_BUTTONS) return;   // (everything is bought with dollars)
    const gems = bloxity.user ? await bloxity.gemsBalance() : 0;
    const prev = this.ui.get().profile || {};
    if (typeof gems === 'number' && gems !== prev.gems) this.ui.set({ profile: { ...prev, gems } });
    this.loadPrices?.();   // (until Boxity has said what the Gems prices are)
  }

  // how much magic the effects may show: the quality tier (it follows the frame rate), a step lower
  // on a poor connection, and the lowest while the page is in the background
  fxLevel() {
    const order = ['low', 'medium', 'high', 'ultra'];
    let i = Math.max(0, order.indexOf(this.quality?.tier || 'high'));
    if (this.netGrade === 'poor' || this.netGrade === 'bad') i = Math.max(0, i - 1);
    if (document.hidden) i = 0;
    return order[i];
  }

  // How far you see, from moment to moment. Far things fade into a light mist (in the sky's colour)
  // and are not drawn past it, so a weak device or a weak signal has less to draw:
  //   - the quality tier sets how far you see at best,
  //   - a frame rate falling under 45 brings the mist in further, at once, before the tier drops,
  //   - a fair / poor signal brings it in too (the device keeps its time for the network).
  // The mist eases in and out over a couple of seconds (never a jump), and it never starts nearer
  // than VIEW_CLEAR: you, your camera and everything round you always stay sharp and clear.
  updateView(dt) {
    const q = this.quality.settings;
    const net = { bad: 0.6, poor: 0.65, fair: 0.85 }[this.netGrade] ?? 1;
    // the slower of the measured frame rate and the moment-to-moment one
    // (on a device held at 30 frames a second: against that)
    const fps = Math.min(this.quality.fps, 1000 / (this.fastMs || 16)) * (60 / this.quality.target);
    const perf = fps >= 45 ? 1 : Math.max(0.45, 1 - ((45 - fps) / 25) * 0.55);
    const far = Math.max(q.minView, q.view * net * perf);
    const fog = this.scene.fog;
    if (this.viewFar == null) this.viewFar = far;
    // closing in quickly when things get slow, opening out slowly once they are smooth again
    const rate = far < this.viewFar ? 2.2 : 0.45;
    this.viewFar += (far - this.viewFar) * Math.min(1, dt * rate);
    fog.far = this.viewFar;
    fog.near = Math.max(VIEW_CLEAR, Math.min(600, this.viewFar * 0.42));
    // nothing is drawn past the mist (the culling re-runs when it has moved a lot)
    const draw = this.quality.level === 'ultra' && net === 1 && perf === 1 ? Infinity : this.viewFar + 40;
    if (this.drawDistance == null || draw === Infinity || this.drawDistance === Infinity || Math.abs(draw - this.drawDistance) > 30) {
      if (draw !== this.drawDistance) { this.drawDistance = draw; this.cullTimer = 0; }
    }
  }

  // shadows fade in and out over about a second when the tier turns them on or off (never a pop)
  updateShadowFade(dt) {
    const sh = this.sunLight?.shadow;
    if (!sh) return;
    const want = (this.shadowTarget ?? 1) * (this.shadowDay ?? 1);
    const k = sh.intensity + (want - sh.intensity) * Math.min(1, dt * 2.5);
    sh.intensity = Math.abs(k - want) < 0.01 ? want : k;
    // the last frames before Low stops them: keep redrawing while they fade out
    if (this.shadowsOn === false && sh.intensity > 0.01) this.renderer.shadowMap.needsUpdate = true;
  }

  applyQuality(level, q) {
    const r = this.renderer, tier = q.fx;
    document.documentElement.dataset.graphics = level;   // (the menus' own animations: see responsive.css)
    setSpinEvery(q.uiEvery);
    setArtPace(q.uiEvery > 32);
    // sharpness: never below the screen's own pixels, more of a sharp screen's pixels on higher tiers; by
    // the device alone, so a weak signal never makes anything (or the player) blurry
    const sharp = this.quality?.sharpness() || q;
    const dpr = window.devicePixelRatio || 1;
    const least = Math.min(dpr, isPhone() ? 1.5 : 1.25);   // (a sharp screen never gets less than this: under it the player looks soft)
    let pr = Math.max(1, Math.min(dpr, sharp.pixelRatio));
    const px = this.container.clientWidth * this.container.clientHeight;
    while (pr > least && px * pr * pr > sharp.maxPixels) pr -= 0.25;
    pr = Math.max(1, least, pr);
    if (r.getPixelRatio() !== pr) r.setPixelRatio(pr);   // (only when it changes: it rebuilds the canvas)
    // shadows: off on Low; smaller maps, a shorter range and redrawn every other frame on Medium
    // (the shadow map and the sun's shadow stay on always: see the renderer. Low fades them out and
    // stops redrawing them, which costs nothing and rebuilds no material)
    this.shadowsOn = q.shadows;
    this.shadowTarget = q.shadows ? 1 : 0;
    if (q.shadows) {
      const sh = this.sunLight.shadow;
      if (sh.mapSize.x !== q.shadowSize) {
        sh.mapSize.set(q.shadowSize, q.shadowSize);
        sh.map?.dispose();
        sh.map = null;
      }
      const half = Math.max(50, q.shadowRange * 0.45);
      Object.assign(sh.camera, { left: -half, right: half, top: half, bottom: -half });
      sh.camera.updateProjectionMatrix();
    }
    // softer edges on High and Ultra (the same shader: only the blur radius changes)
    if (q.shadows) this.sunLight.shadow.radius = tier === 'medium' ? 1 : 3;
    r.shadowMap.autoUpdate = false;   // (redrawn by the loop: every frame, every other frame, or never on Low)
    r.shadowMap.needsUpdate = true;
    this.shadowEvery = q.shadowEvery;
    // how far you see: set every frame by updateView (the tier, the frame rate and the signal)
    this.cullTimer = 0;
    // effects and animation
    this.place.setEffects(tier, level);
    this.sky.setLevel(level);
    for (const g of this.guardians || []) g.fx?.setLevel(tier);
    this.tierLow = tier === 'low';
    this.lowAnim = this.tierLow;
    TrailRibbon.sparkles = tier !== 'low';   // (the trail's falling sparkles: not on Low)
    this.cameraShake = q.cameraShake;
    this.quality?.settle();
  }

  // How good the signal is: time a tiny request to the game's own server (the room, once there is
  // one, would answer a ping message instead). One at a time; a slow or failed answer counts as poor.
  // In a room, the game server itself is asked (the real signal to the other players): it answers
  // 'pong' at once. (A server without the answer yet: back to the page's own server.)
  sendPing(t) {
    if (this.pingBusy || !this.quality) return;
    if (this.net?.reconnecting) { this.quality.pingFailed(); return; }   // (the room is out of reach)
    this.pingBusy = true;
    if (this.net?.online && this.roomPing !== false) {
      const id = Math.round(t);
      const timer = setTimeout(() => {
        this.net.onPong = null;
        this.pingBusy = false;
        if (document.hidden || performance.now() - t > 4500) return;   // (the page itself was asleep)
        if (this.roomPing) this.quality.pingFailed();   // (it answered before: this is a real drop)
        else this.roomPing = false;                       // (never answered: an older server)
      }, 3000);
      this.net.onPong = (m) => {
        if (Math.round(m?.t) !== id) return;
        clearTimeout(timer);
        this.net.onPong = null;
        this.pingBusy = false;
        this.roomPing = true;
        this.quality.pong(t);
      };
      this.net.send('ping', { t: id });
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3000);
    fetch(`${location.origin}/?ping=${Math.round(t)}`, { method: 'HEAD', cache: 'no-store', signal: ctrl.signal })
      .then(() => this.quality.pong(t))
      .catch(() => this.quality.pingFailed())
      .finally(() => { clearTimeout(timer); this.pingBusy = false; });
  }

  // The camera never swings out past the hub walls (or the alley buildings): it slides in along the
  // line to the player instead, so you never look at the hub from outside.
  keepCameraInside(focus) {
    const cam = this.camera.position;
    const m = 6;
    if (this.inWorld2) {   // (its own square)
      const h = WORLD2.half - m, dx = cam.x - focus.x, dz = cam.z - focus.z;
      let k = 1;
      if (Math.abs(cam.x - WORLD2.x) > h && Math.abs(dx) > 1e-3) k = Math.min(k, (WORLD2.x + Math.sign(dx) * h - focus.x) / dx);
      if (Math.abs(cam.z - WORLD2.z) > h && Math.abs(dz) > 1e-3) k = Math.min(k, (WORLD2.z + Math.sign(dz) * h - focus.z) / dz);
      if (k < 1) {
        k = Math.max(0.15, k);
        cam.x = focus.x + dx * k;
        cam.z = focus.z + dz * k;
        this.camera.lookAt(focus);
      }
      return;
    }
    const inAlley = cam.z < WORLD.wallZ;
    const half = inAlley ? WORLD.alleyHalf - m : WORLD.halfX - m;
    const minZ = inAlley ? WORLD.alleyEnd + m : WORLD.wallZ - 40;
    const maxZ = WORLD.southZ - m;
    let k = 1;
    const dx = cam.x - focus.x, dz = cam.z - focus.z;
    if (Math.abs(cam.x) > half && Math.abs(dx) > 1e-3) k = Math.min(k, (Math.sign(cam.x) * half - focus.x) / dx);
    if (cam.z > maxZ && dz > 1e-3) k = Math.min(k, (maxZ - focus.z) / dz);
    if (cam.z < minZ && dz < -1e-3) k = Math.min(k, (minZ - focus.z) / dz);
    if (k < 1) {
      k = Math.max(0.15, k);
      cam.x = focus.x + dx * k;
      cam.z = focus.z + dz * k;
      this.camera.lookAt(focus);
    }
  }

  // ---------------------------------------------------------------- interaction

  nearest() {
    const p = this.player.pos;
    let best = null, bestD = Infinity;
    if (this.player.carriedCount < carryCapOf(this.meta)) {   // (eggs can be stolen at night too)
      for (const s of this.place.eggSpots) {
        if (!s.egg || s.vanish) continue;
        const sx = s.px ?? s.x, sz = s.pz ?? s.z; // (pushed aside by a growing egg)
        const d = Math.hypot(p.x - sx, p.z - sz);
        if (Math.abs(p.y - (s.y || 0)) > 5) continue;   // (not from under a ledge)
        if (d < 5 + 2 * ((s.size || 1) - 1) + (s.grow ? 4 * s.grow / 1.7 : 0) && d < bestD) {   // (a big lucky block: from further, the bigger it is)
          const need = stageSpeed(s.stage || 1).need;
          best = this.stats.speed < need
            ? { kind: 'locked', need, spot: s, x: sx, z: sz, y: (s.y || 0) + 7, verb: `Need ⚡ ${formatNumber(need)} Speed`, title: eggName(s.tier) }
            : { kind: 'egg', spot: s, x: sx, z: sz, y: (s.y || 0) + 7, verb: 'Steal', title: eggName(s.tier) };
          bestD = d;
        }
      }
    }
    // your frame: place a carried egg on a free stage, hatch a ready egg (on the floor you are on)
    if (this.player.carried && this.frame.inFrame(p)) {
      const title = eggName(this.player.carried.tier);
      const k = this.frame.floorOf(p), room = this.frame.roomFloor(k);
      const free = this.frame.randomFreeSpot(p);
      if (free) best = { kind: 'place', pad: free, x: p.x, z: p.z, y: p.y + 10, verb: 'Hold E to Place', title };
      else if (room >= 0) best = { kind: 'floorFull', x: p.x, z: p.z, y: p.y + 10, verb: `Floor full (${FLOOR_CAP}/${FLOOR_CAP})! Go ${room > k ? 'up' : 'down'} the ladder ${room > k ? '⬆' : '⬇'}`, title };
      else best = { kind: 'frameFull', x: p.x, z: p.z, y: p.y + 10, verb: 'Frame full! Press E', title };
      bestD = 30;   // (an egg ready to hatch right by you still comes first)
    }
    for (const pad of this.frame.spots) {
      const pod = pad.egg;
      if (!pod?.ready || Math.abs(p.y - (pad.extra ? 0 : pad.y - PED_H)) > 4) continue;
      const d = Math.hypot(p.x - pod.x, p.z - pod.z);
      if (d < 11 && d < bestD) { best = { kind: 'hatch', pad, x: pod.x, z: pod.z, y: pad.y + 17, verb: pod.tier.box ? 'Hold E to Open' : 'Hold E to Hatch', title: eggName(pod.tier) }; bestD = d; }
    }
    const lad = this.frame.ladderAt(p);
    if (lad && !best) best = { kind: 'ladder', x: lad.ladder.x, z: lad.ladder.z, y: p.y + 7, verb: lad.at === 'bottom' ? 'W to Climb' : 'S to Climb Down', title: 'Ladder', key: lad.at === 'bottom' ? 'W' : 'S' };
    for (const it of this.place.interactables) {
      const d = Math.hypot(p.x - it.x, p.z - it.z);
      if (p.y < 3 && d < it.r && d < bestD) { best = { kind: 'spot', it, x: it.x, z: it.z, y: 6, verb: it.verb, title: it.title, ...this.likeWords(it) }; bestD = d; }
    }
    return best;
  }

  // the player whose plot this is (not you), or null
  plotPlayer(plot) {
    let who = null;
    this.net?.forEachOther((id, st) => { if (st.plot === plot) who = st; });
    return who;
  }

  // at another player's base board, E gives their base a like
  likeWords(it) {
    if (!it.id.startsWith('pen:') || it.plot === MY_PLOT) return null;
    const who = this.plotPlayer(it.plot);
    return who ? { verb: 'Like 👍', title: `${who.name}'s base` } : null;
  }

  updatePrompt() {
    const n = this.nearest();
    // stealing an egg is a hold: keep E (or the touch button) pressed while the ring fills
    const holding = this.input.keys.has('KeyE') || this.input.touchHold;
    const holdFor = n?.kind === 'egg' ? (this.player.carriedCount >= carryCapOf(this.meta) ? 0 : STEAL_HOLD_SECONDS) : HOLD_SECONDS[n?.kind] || 0;
    if (holdFor && holding) {
      const key = n.kind === 'place' ? 'place' : n.spot || n.pad;
      if (this.stealSpot !== key) { this.stealSpot = key; this.stealFill = 0; }
      this.stealFill += this.frameDt / holdFor;
      if (this.stealFill >= 1) {
        this.stealSpot = null; this.stealFill = 0;
        if (n.kind === 'egg') this.stealEgg(n.spot);
        else if (n.kind === 'place') this.placeEgg(this.frame.randomFreeSpot(this.player.pos) || n.pad);
        else this.hatchPad(n.pad);
      }
    } else { this.stealSpot = null; this.stealFill = 0; }
    this.target = n;
    // the 2x Hatch button shows while you are by an egg in your pen
    const pl = this.player.pos;
    this.ui.set({ nearHatch: (this.place.myPads || []).some((pd) => pd.egg && Math.hypot(pl.x - pd.egg.x, pl.z - pd.egg.z) < 16) });
    if (!n) { this.ui.set({ prompt: null }); return; }
    _v.set(n.x, n.y, n.z).project(this.camera);
    const x = Math.round((_v.x * 0.5 + 0.5) * this.container.clientWidth);
    const y = Math.round((-_v.y * 0.5 + 0.5) * this.container.clientHeight);
    const fill = n.kind === 'egg' || HOLD_SECONDS[n.kind] ? Math.round((this.stealFill || 0) * 40) / 40 : null; // (in steps: fewer UI updates)
    this.ui.set({ prompt: { verb: n.kind === 'egg' ? 'Hold to Steal' : n.verb, title: n.title, x, y, fill, key: n.key } });
  }

  interact() {
    const n = this.target;
    if (!n) return;
    if (n.kind === 'locked') { this.toast(`You need ⚡ ${formatNumber(n.need)} Speed for this stage! Get more Speed in the shop.`, '#ffb04a'); return; }
    if (n.kind === 'floorFull') { this.toast(`This floor has ${FLOOR_CAP} already: follow the arrows to the ladder and put it on the next floor!`, '#ffe14a'); return; }
    if (n.kind === 'frameFull') { this.openFrameFull(); return; }
    if (n.kind === 'place') return;   // (held: see updatePrompt)
    if (n.kind === 'egg' || n.kind === 'hatch' || n.kind === 'ladder') return; // (held, or W / S)
    if (n.kind === 'hatch-now') {
      const { pad } = n;
      const tier = pad.egg.tier;
      pad.egg.hatch(() => {
        pad.egg = null;
        // out steps the egg's character, as big as its stage's guardian, and stays on the pad
        const { stage, spec, variant } = this.dressFor(tier);
        const ry = this.gateFacing(pad); // facing the gate
        const sup = this.pickHero(tier, stage);
        pad.hero = this.crewHero(sup, stage, pad, ry, tier);
        pad.hero.variant = variant;
        this.heroes.push(pad.hero);
        this.toast(`${sup.name} came out of the box! It earns for you now`, '#ffe14a');
      });
      this.toast(`Hatched a ${tier.name} Egg! +$${formatNumber(tier.rate)}/s`, '#5dff4a');
      return;
    }
    if (n.kind === 'egg') return; // (eggs are stolen by holding E: see updatePrompt)
    const id = n.it.id;
    if (WALK_IN_SHOPS.has(id)) this.openShop(id);
    else if (EGG_STANDS[id]) this.storeBuy('petEgg', EGG_STANDS[id], 1);
    else if (id.startsWith('egg:')) this.ui.set({ popup: 'shop' });
    else if (id.startsWith('pen:') && n.it.plot === MY_PLOT) this.upgradeFrame(n.it);
    else if (id.startsWith('pen:') && this.plotPlayer(n.it.plot)) this.net.send('like', { plot: n.it.plot });   // (a like for their base: the TOP LIKES board)
    else if (id.startsWith('tramp:')) this.upgradeTramp(n.it);
    else if (id.startsWith('mill:')) this.upgradeMill(n.it);
    else if (id.startsWith('pen:')) {
      if (n.it.plot !== MY_PLOT) { this.toast('That is not your plot!', '#ff6a6a'); return; }
      const price = 1_000_000;
      if (this.stats.cash < price) this.toast(`You need $${formatNumber(price)}!`, '#ff6a6a');
      else { this.stats.cash -= price; this.pushStats(); this.toast('Purchased!', '#5dff4a'); }
    }
  }

  claimFree() {
    const now = Date.now();
    if (this.freeAt && now < this.freeAt) {
      this.toast(`Free chest again in ${Math.ceil((this.freeAt - now) / 1000)}s`, '#d6a8ff');
      return;
    }
    this.freeAt = now + 60_000;
    this.stats.cash += 250;
    this.pushStats();
    this.toast('+$250 from the FREE chest!', '#5dff4a');
  }

  // the hold on an egg filled up: lift it over your head, at the size it had in the nest
  stealEgg(s) {
    if (!s.tier || s.vanish) return;
    const tier = s.tier;
    const size = 1.9 * (s.size || 1);
    const from = new THREE.Vector3(s.px ?? s.x, (s.y || 0) + 1.1, s.pz ?? s.z);
    this.player.carry(createEggMesh(tier, 1), tier, { size, from });
    // the stage it was stolen from: only that stage's protector comes after you for it
    this.player.carried.stage = s.stage ?? stageIndexAt(s.z) + 1;
    this.player.carried.spot = s;   // (it goes back there if you are caught)
    this.audio?.pickup();
    this.place.clearSpot(s);
    this.toast(`You grabbed a ${eggName(tier)}! Run it back to your plot!`, tier.box ? tier.boxColor : tier.color);
    this.ui.set({ carried: this.player.carriedCount });
  }

  // carrying an egg into your frame: a hint to put it on a glowing stage (or that the frame is full)
  checkDelivery() {
    const c = this.player.carried;
    if (!c) { this.deliveryHint = false; return; }
    const p = this.player.pos;
    if (!this.frame.inFrame(p) || this.deliveryHint) return;
    this.deliveryHint = true;
    const k = this.frame.floorOf(p), room = this.frame.roomFloor(k);
    if (room < 0) this.toast('Your frame is full! Upgrade it for another floor (press E).', '#ff6a6a');
    else if (room !== k) this.toast(`This floor has ${FLOOR_CAP} already: follow the arrows ${room > k ? 'up' : 'down'} the ladder!`, '#ffe14a');
    else this.toast('Press E to put your egg down in your frame!', '#5dff4a');
  }

  // the hold on a free stage filled up: the egg goes down on it and starts growing
  placeEgg(pad) {
    if (!pad || pad.egg || pad.hero) return;
    const got = this.player.drop();
    if (!got) return;
    const from = this.player.pos.clone().setY(this.player.pos.y + 7);
    pad.egg = new HatchPod(this.scene, pad.x, pad.z, got.tier, { y: pad.y, from });
    pad.egg.total /= this.growMult;
    if (this.tutStep() === 'place') { pad.egg.total = FIRST_BOX_SECONDS; this.nextTut(); }   // (the first box: a 30 s countdown, and the guide goes on)
    this.trainLeft = TRAIN_SECONDS;
    pad.egg.uid = ++this.podSeq;
    (this.pods ||= []).push(pad.egg);
    this.pushPen();
    this.audio?.plop();
    this.audio?.coin(true);
    this.bumpQuest('steal');
    this.earnRaidCoins(got.stage);
    this.deliveryHint = false;   // (the next one you carry gets its hint too)
    this.saveSoon();
    this.ui.set({ carried: this.player.carriedCount });
    this.toast(`${eggName(got.tier)} placed! It opens in ${Math.ceil(pad.egg.total)}s`, '#5dff4a');
  }

  // the character an egg of this kind hatches, in clothes none of your crew of the same character
  // wears yet (v: the saved outfit, when loading a save): { stage, spec, variant }
  dressFor(tier, v) {
    const { stage, spec } = characterFor(tier);
    let variant = Number.isInteger(v) && v >= 0 ? v : -1;
    if (variant < 0) {
      const used = new Set(this.heroes.filter((h) => h.spec?.name === spec.name && h.variant != null).map((h) => h.variant));
      variant = 0;
      while (used.has(variant)) variant++;
    }
    return { stage, spec: outfitVariant(spec, variant), variant };
  }

  // Is this superhero already in our frame?
  ownsHero(id) {
    return this.heroes.some((h) => h.heroId === id);
  }

  // The superhero a box opens into: never one already in your frame (every box a different hero).
  // First the block kind's own hero (the one the Index shows for it), then one of its stage's heroes
  // you have never had, then any of its stage's you don't have now, then any other you don't have.
  pickHero(tier, stage) {
    const own = characterFor(tier).spec;
    const found = new Set(this.meta?.found || []);
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const free = (list) => list.filter((h) => h.sup && !this.ownsHero(h.id));
    const mine = free(ROSTER[stage] || []);
    let sup;
    if (own.sup && !this.ownsHero(own.id)) sup = own;
    else sup = pick(mine.filter((h) => !found.has(h.id))) || pick(mine) || pick(free(SUPERS).filter((h) => !found.has(h.id))) || pick(free(SUPERS)) || own;
    if (this.meta) this.meta.found = [...found.add(sup.id)];
    return sup;
  }

  // a superhero standing on a spot in your frame (bigger than its stage's guardian)
  crewHero(sup, stage, pad, ry, tier) {
    const h = new Hero(this.scene, sup, HERO_SCALE[stage - 1], pad.x, pad.z, ry, [tier.name, tier.labelColor || tier.color], pad.y);
    h.heroId = sup.id;
    return h;
  }

  // the hold on a ready egg filled up: it bursts and its character steps out onto the stage
  hatchPad(pad) {
    const pod = pad.egg;
    if (!pod?.ready) return;
    const tier = pod.tier;
    this.net?.send('progress', { hatched: 1 });   // (counted on the server: the Boxes Opened record)
    pod.hatch(() => {
      pad.egg = null;
      const { stage, spec, variant } = this.dressFor(tier);
      this.audio?.hatch();
      const ry = this.gateFacing(pad); // facing the gate
      const sup = this.pickHero(tier, stage);
      pad.hero = this.crewHero(sup, stage, pad, ry, tier);
      pad.hero.floor = pad.floor;
      pad.hero.variant = variant;
      this.heroes.push(pad.hero);
      this.bumpQuest('open');
      this.earnFrost();
      this.joinCrew(pad.hero, tier);
      if (this.tutStep() === 'open') this.nextTut();
      // (now and then it comes out Golden, Diamond, Rainbow or Cursed)
      const mut = rollMutation(), mu = MUTATIONS[mut];
      if (mut) {
        this.setMutation(pad.hero, mut);
        this.recomputeIncome();
        this.pushMeta();
        this.audio?.upgrade(true);
        this.fx?.burst(pad.hero.group.position.clone().setY(pad.hero.group.position.y + 4), mu[1], 40, 22);
      }
      this.saveSoon();
      this.toast(mut ? `${mu[0].toUpperCase()} ${sup.name}! It earns x${MUT_MULT[mut]} for you!` : `${sup.name} came out of the box! It earns for you now`, mut ? mu[1] : '#ffe14a');
    });
  }

  // ---------------------------------------------------------------- the popups' economy
  // (passes, rebirths, the index, equip slots and the last visit are kept in this browser; once the
  // server's room is built they belong in the player's profile there)

  initMeta() {
    // Online the player's own profile on the server is the only source: a browser shared by two
    // players never hands one player's passes, rebirths or index to the other. Offline (no server),
    // what this browser kept.
    let saved = {};
    if (this.net?.online) {
      const m = this.net.welcome?.save?.meta;
      if (m && typeof m === 'object') saved = m;
    } else {
      try { saved = JSON.parse(localStorage.getItem(META_KEY)) || {}; } catch {}
    }
    this.meta = { passes: {}, rebirths: 0, discovered: {}, claimed: {}, slots: START_SLOTS, slotsBought: 0, jump: 0, tramp: 1, trampV: 2, boosts: {}, bought: {}, daily: { n: 0, last: 0 }, ...saved };
    this.podSeq = 0;
    this.heroSeq = 0;
    // welcome back: a share of what you earned a second, for the time away (up to 8 hours)
    const away = saved.lastSeen ? Math.min(OFFLINE_MAX_SECONDS, (Date.now() - saved.lastSeen) / 1000) : 0;
    const amount = Math.round((saved.perSec || 0) * OFFLINE_SHARE * away);
    if (away > 120 && amount > 0) this.ui.set({ offline: { amount, away } });
    if (this.meta.trail) { const t = TRAILS.find((x) => x.id === this.meta.trail); if (t) this.trail?.setStyle({ id: t.id, colors: t.colors }); }
    this.pushMeta();
  }

  saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(this.meta)); } catch {} }
  pushMeta() { this.ui.set({ meta: { ...this.meta } }); this.saveMeta(); this.saveSoon(); }

  // all cash is multiplied by the passes, the rebirths, the base skin and the playtime and friendship
  // boosts; the grow timer by the passes
  get moneyMult() { const p = this.meta?.passes || {}; return this.knob('coinsMultiplier') * moneyPassMult(p) * (p.vip ? 1.5 : 1) * (this.boostOn('cash2x') ? 2 : 1) * rebirthMult((this.meta?.rebirths || 0) * (p.rebirth2x ? 2 : 1)) * (1 + skinById(this.meta?.skin).pct / 100) * (1 + this.trailPct / 100) * (this.meta?.raidWheel ? 1 + RAID_WHEEL.cash / 100 : 1) * (1 + (this.playBoost + this.friendBoost) / 100); }
  // a boost bought in the shop (2x Luck, 2x Cash, 2x Training, Magic Carpet, Invisible) still running
  boostOn(id) { return (this.meta?.boosts?.[id] || 0) > Date.now(); }
  // how much more Jump every bounce gives (2X Jump, VIP, 2x Training, Galaxy Trail, the Admin Trampoline)
  get jumpXpMult() {
    const p = this.meta?.passes || {};
    return this.knob('jumpMultiplier') * (p.jump2x ? 2 : 1) * (p.vip ? 1.5 : 1) * (p.galaxyTrail ? 5 : 1) * (this.meta?.adminTramp ? 1.5 : 1) * (this.boostOn('train2x') ? 2 : 1);
  }
  get growMult() { const p = this.meta?.passes || {}; return (p.hatch2x ? 2 : 1) * (p.vip ? 1.5 : 1); }
  get perSec() { return Math.round((BASE_INCOME + Math.max(0, this.stats.income)) * this.moneyMult); }

  async shopBuy(kind, id, n) {
    const say = (t, c = '#5dff4a') => { this.saveSoon(); this.toast(t, c); this.audio?.upgrade(kind === 'pass'); this.fx?.burst(this.player.pos.clone().setY(4), c, 18, 14); };
    if (kind === 'featured') {
      const f = FEATURED.find((x) => x.id === id), b = f?.buys.find((x) => x.n === n);
      if (!b || !(await this.payGems(`egg_${id}_${n}`, b.gems))) return;
      const put = this.giveFeaturedEggs(f, n);
      say(put < n ? `${put} ${f.name}${put === 1 ? '' : 'S'} landed in your frame! (${n - put} more need free spots: upgrade your frame)` : `${n} ${f.name}${n === 1 ? '' : 'S'} landed in your frame!`, '#c45bff');
    } else if (kind === 'pass') {
      const p = PASSES.find((x) => x.id === id);
      if (!p || this.meta.passes[id] || !(await this.payGems(`pass_${id}`, p.gems))) return;
      this.meta.passes[id] = true;
      if (id === 'starter') { this.stats.cash += 50_000; this.stats.speed += 2_000; this.giveFeaturedEggs(FEATURED[1], 1); }
      this.pushMeta();
      this.pushStats();
      say(`${p.name} unlocked!`, '#ffe14a');
    } else if (kind === 'speed') {
      const p = SPEED_PACKS.find((x) => x.id === id);
      if (!p || !(await this.payGems(`speed_${id}`, p.gems))) return;
      this.stats.speed += p.add;
      this.pushStats();
      say(`+${formatNumber(p.add)} Speed!`, '#4ad8ff');
    } else if (kind === 'cash') {
      const p = CASH_PACKS.find((x) => x.id === id);
      if (!p || !(await this.payGems(`cash_${id}`, p.gems))) return;
      this.stats.cash += p.add;
      this.pushStats();
      say(`+$${formatNumber(p.add)}!`);
    }
  }

  // ---------------------------------------------------------------- the new shop (with cash)
  // Pays cash; false (and a note) when you have too little.
  payCash(price) {
    if (this.stats.cash < price) {
      this.toast(`Not enough cash! You need $${formatNumber(price - this.stats.cash)} more.`, '#ff6a6a');
      this.audio?.error?.();
      return false;
    }
    this.stats.cash -= price;
    this.pushStats();
    if (price > 0) { this.bumpQuest('buy'); this.audio?.paid(); }
    return true;
  }

  // free spots for n blocks? (a note when not: never pay for what has nowhere to go)
  roomFor(n) {
    const room = this.frame.freeSpotsCapped().length;
    if (room >= n) return true;
    this.toast(room ? `Only ${room} free spot${room === 1 ? '' : 's'} in your base! Upgrade it or sell characters.` : 'Your base is full! Upgrade it or sell characters.', '#ff6a6a');
    this.audio?.error?.();
    return false;
  }

  async storeBuy(kind, id, n = 1) {
    if (this.buyExtra(kind, id, n)) return;   // (the big Shop's things: see systems/ShopExtras.js)
    const say = (t, c = '#5dff4a') => { this.pushMeta(); this.pushStats(); this.toast(t, c); this.audio?.upgrade(true); this.fx?.burst(this.player.pos.clone().setY(4), c, 24, 16); };
    const eggs = (stages, k, name) => {
      const put = this.giveEggs(stages, k);
      return put < k ? `${put} ${name}${put === 1 ? '' : 's'} landed in your frame! (${k - put} more need free spots: upgrade your frame)` : `${k} ${name}${k === 1 ? '' : 's'} landed in your frame!`;
    };
    const passes = this.meta.passes;
    if (kind === 'block' || kind === 'petEgg') {
      const it = (kind === 'block' ? LUCKY_BLOCKS : PET_EGGS).find((x) => x.id === id), b = it?.buys.find((x) => x.n === n);
      if (!b || !this.roomFor(n) || !this.payCash(b.cash)) return;
      say(eggs(it.stages, n, it.name), '#ff5bd8');
    } else if (kind === 'jump2x') {
      const p = JUMP2X;
      if (!p || passes[p.id] || !this.payCash(p.cash)) return;
      passes[p.id] = true;
      this.applyJump();
      say(`${p.name} unlocked! ${p.desc}`, '#ffe14a');
    } else if (kind === 'bundle') {
      const left = STORE_PASSES.filter((p) => !passes[p.id]);
      if (!left.length || !this.payCash(BUNDLE.cash)) return;
      for (const p of STORE_PASSES) passes[p.id] = true;
      this.meta.bounceOff = false;
      this.applyJump();
      say('All 6 gamepasses unlocked!', '#ffe14a');
    } else if (kind === 'petExtra') {
      const x = PET_EXTRAS.find((e) => e.id === id);
      const owned = x?.id === 'hatch2x' ? passes.hatch2x : this.meta.bought[x?.id];
      if (!x || (x.once && owned) || (x.id === 'planetarium' && !this.roomFor(1)) || !this.payCash(x.cash)) return;
      if (x.id === 'planetarium') { say(eggs([10], 1, 'Planetarium Egg'), '#9a5aff'); return; }
      if (x.id === 'hatch2x') passes.hatch2x = true; else this.meta.bought[x.id] = true;
      if (x.id === 'storage') this.meta.slots += 3;
      if (x.id === 'equips') this.meta.slots *= 2;
      say(`${x.name}! ${x.desc}`, '#4adcff');
    } else if (kind === 'boost') {
      const b = BOOSTS.find((x) => x.id === id);
      if (!b || !this.payCash(b.cash)) return;
      this.meta.boosts[b.id] = Math.max(Date.now(), this.meta.boosts[b.id] || 0) + b.secs * 1000;   // (buying again adds more time)
      say(`${b.name}! ${b.desc}`, '#5dff4a');
    } else if (kind === 'present') {
      const p = PRESENTS.find((x) => x.id === id);
      if (!p || !this.payCash(p.cash)) return;
      this.stats.speed += p.add;
      say(`${p.name}!`, '#4ad8ff');
    } else if (kind === 'pack') {
      const p = PACKS.find((x) => x.id === id);
      if (!p || (p.once && this.meta.bought[p.id])) return;
      // (never pay for what has nowhere to go)
      const spots = p.blocks.length + (p.heroes?.length || 1), room = this.frame.freeSpotsCapped().length;
      if (room < spots) { this.toast(`The ${p.name} needs ${spots} free spots in your base: you have ${room}!`, '#ff6a6a'); this.audio?.error?.(); return; }
      if (!this.payCash(p.cash)) return;
      this.meta.bought[p.id] = true;
      this.stats.cash += p.add || 0;
      if (p.pass) { passes[p.pass] = true; if (p.pass === 'coil') this.meta.bounceOff = false; this.applyJump(); }
      for (const [t, mut] of p.heroes || [[p.hero, 0]]) {
        const tier = TIER_BY_ID.get(t), sup = heroOfTier(tier);
        this.placeHero(tier, this.ownsHero(sup.id) ? null : sup, null, mut);
      }
      for (const b of p.blocks) this.giveEggs(WORLD_BLOCKS.find((x) => x.id === b).stages, 1);
      say(`${p.name} is yours!`, '#5dff4a');
    } else if (kind === 'gemCash') {
      const p = CASH_GEM_PACKS.find((x) => x.id === id);
      if (!p || !(await this.payGems(`cash_${id}`, p.gems))) return;
      this.stats.cash += p.add;
      say(`+${formatNumber(p.add)}!`);
    } else if (kind === 'freeEgg') {
      if (this.meta.bought.freeEgg) return;
      this.meta.bought.freeEgg = true;
      say(eggs(FREE_EGG.stages, 1, FREE_EGG.name), '#ffe14a');
    }
  }

  // n eggs of these stages' kinds drop onto free spots in your frame (Luck makes rarer ones come
  // more often); how many fit
  giveEggs(stages, n) {
    const odds = typeof stages[0] === 'number' ? blockOdds(stages, luckOf(this.meta) / 100) : stages;   // (or its odds, ready made)
    const free = this.frame.freeSpotsCapped();
    let put = 0;
    for (; put < n && put < free.length; put++) {
      const pad = free[put], tier = pickFrom(odds);
      pad.egg = new HatchPod(this.scene, pad.x, pad.z, tier, { y: pad.y, from: new THREE.Vector3(pad.x, pad.y + 60, pad.z) });
      pad.egg.total /= this.growMult;
      pad.egg.uid = ++this.podSeq;
      (this.pods ||= []).push(pad.egg);
    }
    this.pushPen();
    return put;
  }

  // the daily reward: one a day, in order (day 7, then back to day 1)
  dailyClaim() {
    const d = this.meta.daily ||= { n: 0, last: 0 };
    if (d.last && Date.now() - d.last < DAILY_EVERY) return;
    const r = DAILY[d.n % DAILY.length];
    if (r.kind === 'hero' && !this.roomForHero()) return;   // (kept to claim later)
    let text = `Day ${r.day} reward!`;
    if (r.kind === 'cash') { this.stats.cash += r.add; text += ` +$${formatNumber(r.add)}`; }
    else if (r.kind === 'hero') {
      const tier = TIER_BY_ID.get(r.tier), sup = heroOfTier(tier), h = this.placeHero(tier, this.ownsHero(sup.id) ? null : sup);
      text += ` ${h?.spec?.name || sup.name} joined your base!`;
    } else if (r.kind === 'egg') { const put = this.giveEggs(r.stages, 1); text += put ? ' A lucky block landed in your frame!' : ' (no free spot in your frame: upgrade it!)'; }
    else if (r.kind === 'jump') { this.meta.jump = (this.meta.jump || 0) + r.add; this.applyJump(); text += ` +${r.add} Jump`; }
    else if (r.kind === 'boost') { this.meta.boosts[r.boost] = Math.max(Date.now(), this.meta.boosts[r.boost] || 0) + 600_000; text += ' 2x Cash for 10 minutes!'; }
    else if (r.kind === 'tramp') { this.meta.adminTramp = true; text += ' Admin Trampoline: +50% Jump XP forever!'; }
    d.n++;
    d.last = Date.now();
    this.pushMeta();
    this.pushStats();
    this.audio?.upgrade(true);
    this.fx?.burst(this.player.pos.clone().setY(4), '#ffe14a', 30, 20);
    this.toast(text, '#ffe14a');
  }

  // copy a link into this room for friends; true when it is on the clipboard
  async invite() {
    const link = bloxity.inviteLink(this.net?.room?.roomId);
    let ok = false;
    try { await navigator.clipboard.writeText(link); ok = true; } catch {
      // (Boxity's frame may not allow the clipboard: the older way)
      const t = document.createElement('textarea');
      t.value = link;
      t.style.cssText = 'position:fixed;opacity:0';
      document.body.append(t);
      t.select();
      try { ok = document.execCommand('copy'); } catch {}
      t.remove();
    }
    if (ok) this.inviteBonus('Invite link copied!'); else this.toast('The link could not be copied here.', '#ff6a6a');
    return ok;
  }

  // a game invite into this room, sent to one of the player's Bloxity friends; true when it went out
  async inviteFriend(id, name) {
    const ok = await bloxity.inviteFriend(id, this.net?.room?.roomId);
    if (ok) this.inviteBonus(`Invite sent to ${name}!`); else this.toast(`The invite to ${name} did not go out.`, '#ff6a6a');
    return ok;
  }

  // (the first invite ever: +10% Luck and +10% Cash for good)
  inviteBonus(text) {
    const first = !this.meta.invited;
    if (first) { this.meta.invited = true; this.pushMeta(); this.saveSoon(); }
    this.toast(first ? `${text} +10% Luck and +10% Cash!` : text, '#5dff4a');
  }

  // Collect All: every ready egg in your frame hatches by itself
  autoHatch(dt) {
    this.autoHatchT = (this.autoHatchT || 0) - dt;
    if (this.autoHatchT > 0) return;
    this.autoHatchT = 1;
    for (const pad of this.frame.spots) if (pad.egg?.ready) this.hatchPad(pad);
  }

  // the Magic Carpet: a rainbow carpet under your feet while it lasts
  updateCarpet(dt) {
    const on = this.player.flying;
    if (on && !this.carpet) {
      const tex = (() => {
        const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
        const g = cv.getContext('2d');
        const gr = g.createLinearGradient(0, 0, 128, 0);
        ['#ff4a4a', '#ffb020', '#ffe14a', '#5dff4a', '#4ab4ff', '#b45bff'].forEach((c, i, a) => gr.addColorStop(i / (a.length - 1), c));
        g.fillStyle = gr; g.fillRect(0, 0, 128, 64);
        g.strokeStyle = '#ffd23a'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 58);
        return new THREE.CanvasTexture(cv);
      })();
      this.carpet = new THREE.Mesh(new THREE.PlaneGeometry(7, 4.4, 8, 1), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
      this.carpet.rotation.x = -Math.PI / 2;
      this.scene.add(this.carpet);
    }
    if (!this.carpet) return;
    this.carpet.visible = on;
    if (!on) return;
    const p = this.player.pos;
    this.carpet.position.set(p.x, p.y + 0.2, p.z);
    this.carpet.rotation.z = this.player.facing;
    const pos = this.carpet.geometry.attributes.position;
    this.carpetT = (this.carpetT || 0) + dt;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 0.9 + this.carpetT * 6) * 0.25);
    pos.needsUpdate = true;
  }

  // n eggs of a featured pack drop out of the sky onto free spots in your frame; how many fit
  giveFeaturedEggs(f, n) {
    const tiers = f.stages.flatMap((st) => STAGE_TIERS[st] || []);
    const total = tiers.reduce((a, t) => a + (t.weight || 1), 0);
    const pick = () => { let r = Math.random() * total; for (const t of tiers) { r -= t.weight || 1; if (r <= 0) return t; } return tiers[0]; };
    const free = this.frame.freeSpotsCapped();
    let put = 0;
    for (; put < n && put < free.length; put++) {
      const pad = free[put], tier = pick();
      pad.egg = new HatchPod(this.scene, pad.x, pad.z, tier, { y: pad.y, from: new THREE.Vector3(pad.x, pad.y + 60, pad.z) });
      pad.egg.total /= this.growMult;
      pad.egg.uid = ++this.podSeq;
      (this.pods ||= []).push(pad.egg);
    }
    this.pushPen();
    return put;
  }

  // (cash: the doubling is paid with your own cash; else with Gems)
  async claimOffline(mult = 1, cash = false) {
    const off = this.ui.get().offline;
    if (!off) return;
    if (mult === 10 && !(await this.payGems('offline_x10', OFFLINE_10X_GEMS))) return;
    if (mult === 2 && (cash ? !this.payCash(offlineDoublePrice(off.amount)) : !(await this.payGems('offline_x2', OFFLINE_DOUBLE_GEMS)))) return;
    this.ui.set({ offline: null });
    this.stats.cash += off.amount * mult;
    this.saveSoon();
    this.pushStats();
    this.toast(`+$${formatNumber(off.amount * mult)} offline earnings!`, '#5dff4a');
  }

  rebirth() {
    const need = rebirthNeed(this.meta.rebirths);
    if ((this.meta.jump || 0) < need) { this.toast(`You need ${formatNumber(need)} Jump to rebirth: bounce on your trampoline!`, '#ff6a6a'); this.audio?.error?.(); return; }
    this.doRebirth(true);
  }

  // paid in cash: needs no Jump, and your Jump and the rest of your cash stay
  rebirthSkip() {
    if (this.payCash(rebirthSkipPrice(this.meta.rebirths || 0))) this.doRebirth(false);
  }

  // your Jump and your cash reset (unless skipped); your cash multiplier goes up by 0.5x. You keep your
  // characters and your Speed.
  doRebirth(reset = true) {
    this.meta.rebirths++;
    this.bumpQuest('rebirth');
    this.audio?.upgrade(true);
    if (reset) { this.stats.cash = START_STATS.cash; this.meta.jump = 0; this.applyJump(); }
    this.pushMeta();
    this.pushStats();
    this.ui.set({ popup: null });
    this.fx?.burst(this.player.pos.clone().setY(4), '#5dff4a', 30, 20);
    this.fx?.floatText('REBIRTH!', this.player.pos.clone().setY(10), '#5dff4a', 1.8);
    this.toast(`Rebirth ${this.meta.rebirths}! You now earn ${rebirthMult(this.meta.rebirths)}x cash forever!`, '#5dff4a');
  }

  // the index: claim the reward for one found character, or for all of them
  indexClaim(id) {
    const ids = id ? [id] : Object.keys(this.meta.discovered).filter((k) => !this.meta.claimed[k]);
    let speed = 0, cash = 0;
    for (const tid of ids) {
      if (!this.meta.discovered[tid] || this.meta.claimed[tid]) continue;
      for (const [stage, list] of Object.entries(STAGE_TIERS)) {
        const k = list.findIndex((t) => t.id === tid);
        if (k < 0) continue;
        const r = indexReward(list[k], Number(stage), k);
        speed += r.speed; cash += r.cash;
        break;
      }
      this.meta.claimed[tid] = true;
    }
    if (!speed && !cash) return;
    this.stats.speed += speed;
    this.stats.cash += cash;
    this.pushMeta();
    this.pushStats();
    this.toast(`Index rewards: +${formatNumber(speed)} Speed, +$${formatNumber(cash)}!`, '#4ad8ff');
  }

  // ---------------------------------------------------------------- the room (multiplayer)

  // the day / night clock everyone in the room shares
  syncClock(c) {
    if (!c?.cycleStart || !this.dayNight) return;
    const t = (((c.now || Date.now()) - c.cycleStart) / 1000) % CYCLE_LENGTH;
    this.dayNight.sync(t < 0 ? t + CYCLE_LENGTH : t);
  }

  // our look (Boxity's equipped ids) and trail, for the others to see
  sendAvatar() {
    if (!this.net?.online) return;
    this.net.send('avatar', { ...(bloxity.equipped || {}), props: bloxity.proportions || {}, trail: this.meta?.trail || '', dog: !!this.meta?.dog });
  }

  // the Pets button: your little dog comes to your side, or goes home (it is remembered)
  // the hotbar's bat: into your hand, or away (only your own screen shows it: it hits nothing)
  toggleBat() {
    const a = this.player.avatar, on = !this.ui.get().bat;
    if (!a?.setTool) return;
    a.setTool(on ? makeBat() : null);
    if (on) a.punch?.();   // (a swing to show it off)
    this.audio?.pop?.();
    this.ui.set({ bat: on });
  }

  toggleDog() {
    this.meta.dog = !this.meta.dog;
    if (!this.meta.dog) { this.fx?.burst(this.dog.pos.clone().setY(this.dog.pos.y + 1.5), '#ffd9a0', 10, 8); this.audio?.pop(); }
    this.pushMeta();
    this.saveSoon();
    this.sendAvatar();
  }

  dogCame() {
    this.fx?.burst(this.dog.pos.clone().setY(this.dog.pos.y + 1.5), '#ffb04a', 16, 10);
    this.audio?.woof();
  }

  // Each frame: where we are and the egg we carry go to the room (a few times a second, as often as
  // the connection allows); the other players are drawn where the room says; and every 10 seconds
  // our progress is saved to our profile on the server.
  updateNet(dt) {
    const net = this.net;
    if (!net?.online) { this.plotsTaken = null; return; }
    this.checkLonelyRoom(dt);
    const q = NETWORK[this.netGrade || 'good'] || NETWORK.good;
    this.netSendT = (this.netSendT || 0) + dt;
    // (messages still waiting to go out on a jammed connection: no more on top of them, or everything
    // would arrive late; the next one says where we are by then)
    const jammed = net.jammed;
    if (this.netSendT >= q.sendInterval && !jammed) {
      this.netSendT = 0;
      const p = this.player.pos;
      const anim = this.player.avatar.anim;
      const m = { x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100, z: Math.round(p.z * 100) / 100, ry: Math.round(this.player.facing * 1000) / 1000, anim };
      // standing still: nothing new to send (once a second anyway, so nobody drifts)
      const last = this.lastMove;
      this.moveIdleT = (this.moveIdleT || 0) + q.sendInterval;
      const same = last && last.x === m.x && last.y === m.y && last.z === m.z && last.ry === m.ry && last.anim === m.anim;
      if (!same || this.moveIdleT >= 1) { net.send('move', m); this.lastMove = m; this.moveIdleT = 0; }
    }
    const carrying = this.player.carried?.tier?.id || '', carryN = this.player.carriedCount;
    if (`${carrying}:${carryN}` !== this.sentCarry) { this.sentCarry = `${carrying}:${carryN}`; net.send('carry', { tier: carrying, n: carryN }); }
    // what is in our plot, for the others to see (sent when it changes, the egg timers now and then)
    this.plotSendT = (this.plotSendT || 0) + dt;
    if (this.plotSendT >= 1 && !jammed) {
      this.plotSendT = 0;
      const info = this.plotInfo();
      const key = JSON.stringify({ ...info, pods: info.pods.map(([t, , total]) => [t, total]) });
      this.plotAge = (this.plotAge || 0) + 1;
      if (key !== this.plotKey || this.plotAge >= 15) { this.plotKey = key; this.plotAge = 0; net.send('plot', info); }
    }
    // the others
    this.remotes ||= new Map();
    this.remotePlots ||= new Map();
    const seen = new Set(), plotSeen = new Set();
    const plotsDrawn = new Set([MY_PLOT]);   // (one frame to a plot: never two drawn one inside the other)
    const cam = this.camera.position;
    const scaleUniform = this.renderer.domElement.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
    net.forEachOther((id, st) => {
      seen.add(id);
      // their plot: frame, characters, eggs, trampoline and profile board
      if (st.plot >= 0 && !plotsDrawn.has(st.plot)) {
        plotSeen.add(id);
        plotsDrawn.add(st.plot);
        let rp = this.remotePlots.get(id);
        if (rp && rp.plot !== st.plot) { this.place.setPlotBack(rp.plot, 0); rp.dispose(); rp = null; }
        if (!rp) { rp = new RemotePlot(this.scene, this.physics, st.plot, st, this.quality?.tier || 'high'); this.remotePlots.set(id, rp); }
        else rp.apply(st);
        this.place.setPlotBack(rp.plot, rp.frame.ext);   // (their fence moves back with their frame)
        rp.update(dt, this.time, cam, this.drawDistance ?? Infinity, scaleUniform);
      }
      let r = this.remotes.get(id);
      if (!r) {
        r = new RemotePlayer(this.scene, st);
        this.remotes.set(id, r);
        this.place.setPlotOwner(st.plot, st.name || 'Player');
        // (Boxity tells the player when it is a friend: here already, or just come in)
        if (this.metRoom === this.net.room) bloxity.playerJoined(st.name); else bloxity.playerInRoom(st.name);
        this.toast(`${st.name || 'A player'} joined the server!`, '#8ff8ff');
      }
      const near = Math.hypot(st.x - cam.x, st.z - cam.z) < (this.drawDistance ?? Infinity);
      r.visible = near;
      r.update(dt, st, near && animStep(r, st.x, st.z, dt), this.physics);
    });
    this.metRoom = this.net.room;
    // (Boxity's player list: told when someone came or went)
    if (seen.size !== this.toldPlayers || this.toldRoom !== this.net.room) {
      this.toldPlayers = seen.size;
      this.toldRoom = this.net.room;
      const names = [bloxity.displayName()];
      net.forEachOther((id, st) => names.push(st.name || 'Player'));
      bloxity.roomPlayers(names);
    }
    this.plotsTaken = plotsDrawn;   // (the plots with nobody in them get a plain empty frame: updateEmptyFrames)
    for (const [id, rp] of this.remotePlots) {
      if (plotSeen.has(id)) continue;
      if (!plotsDrawn.has(rp.plot)) this.place.setPlotBack(rp.plot, 0);
      rp.dispose();
      this.remotePlots.delete(id);
    }
    for (const [id, r] of this.remotes) {
      if (seen.has(id)) continue;
      r.dispose();
      this.remotes.delete(id);
      this.place.setPlotOwner(r.plot, 'Empty Plot');
    }
  }

  // Every plot with nobody in it shows a plain level-0 frame, so all the bases are there from the
  // start, before the other players join (offline too). When a player takes the plot their own frame
  // (RemotePlot) replaces it; when they leave, the empty frame comes back.
  // Each has its trampoline and its treadmill in front too, like every other plot (plain ones to look
  // at, drawn only when near).
  updateEmptyFrames(dt) {
    this.emptyFrames ||= new Map();
    const taken = this.plotsTaken || new Set([MY_PLOT]);
    for (let i = 0; i < PLOT_COUNT; i++) {
      const has = this.emptyFrames.get(i);
      if (taken.has(i) || i === MY_PLOT) {
        if (has) { this.disposeEmptyFrame(has); this.emptyFrames.delete(i); }
      } else if (!has) {
        const c = plotCenter(i), f = new Frame(this.scene, this.physics, c);
        const t = plotToWorld(c, -47, -PLOT.depth / 2 - 24), m = plotToWorld(c, 47, -PLOT.depth / 2 - 24);
        f.machines = [
          new Trampoline(this.scene, t.x, t.z, 1, null, 'low', true),
          new PowerTreadmill(this.scene, m.x, m.z, 1, null, 'low', c.ry || 0, true),
        ];
        this.emptyFrames.set(i, f);
      }
    }
    const cam = this.camera.position, far = Math.min(this.drawDistance ?? Infinity, 520);
    for (const f of this.emptyFrames.values()) {
      f.update(dt, this.time);
      for (const m of f.machines) m.group.visible = Math.hypot(m.x - cam.x, m.z - cam.z) < far;
    }
  }

  disposeEmptyFrame(f) {
    for (const m of f.machines) m.dispose();
    f.dispose();
  }

  // what is in our plot, as the others see it (see RemotePlot.js)
  plotInfo() {
    const f = this.frame;
    return {
      lv: f.level,
      sk: this.meta?.skin || '',
      tj: this.tramp?.level || 1,
      tm: this.mill?.level || 1,
      crew: f.spots.filter((p) => p.hero).sort((a, b) => (a.hero.uid || 0) - (b.hero.uid || 0)).map((p) => [p.hero.tierId, p.hero.variant || 0, p.hero.heroId || '', f.spots.indexOf(p)]),
      pods: f.spots.filter((p) => p.egg && p.egg.state !== 'done' && p.egg.state !== 'bursting')
        .map((p) => [p.egg.tier.id, Math.max(0, Math.round(p.egg.total - p.egg.t)), Math.round(p.egg.total), f.spots.indexOf(p)]),
      ps: this.perSec,
      pfp: bloxity.pfp?.() || '',
    };
  }

  // everything we have built up, for our profile on the server
  snapshot() {
    const f = this.frame;
    return {
      v: 1,
      at: Date.now(), dev: deviceId(),   // (when and in which browser it was made: see util/saveBackup.js)
      cash: Math.floor(this.stats.cash),
      speed: Math.floor(this.stats.speed),
      rebirths: this.meta?.rebirths || 0,
      frame: f.level,
      // (s: the spot it stands on, so everything comes back exactly where it was)
      crew: f.spots.filter((p) => p.hero).sort((a, b) => (a.hero.uid || 0) - (b.hero.uid || 0))
        .map((p) => { const h = p.hero; return { t: h.tierId, a: h.active !== false ? 1 : 0, v: h.variant || 0, m: h.mut || 0, g: h.grade || 0, c: h.heroId || '', s: f.spots.indexOf(p) }; }),
      // (a box still opening when the game is left comes back ready to open: it is never lost)
      pods: f.spots.filter((p) => p.egg && p.egg.state !== 'done')
        .map((p) => ({ t: p.egg.tier.id, l: p.egg.state === 'bursting' ? 0 : Math.max(0, Math.round(p.egg.total - p.egg.t)), s: f.spots.indexOf(p) })),
      meta: this.meta,
    };
  }

  // something was bought, sold, upgraded, hatched or changed: saved within a second (not at the
  // next 10 s save), so it is never lost if the game is closed straight after
  saveSoon() { this.saveT = Math.max(this.saveT || 0, 9); }

  saveNow() {
    if (!this.meta || !this.frame) return;
    if (this.playsOffline) {
      try { localStorage.setItem(OFFLINE_SAVE_KEY, JSON.stringify(this.snapshot())); } catch {}
      return;
    }
    const save = this.snapshot();
    if (this.net?.user) keepBackup(this.net.user, save);   // (also while the connection is down)
    if (!this.net?.online) return;
    this.net.send('save', save);
    this.net.send('progress', { cash: Math.floor(this.stats.cash), speed: Math.floor(this.stats.speed), perSec: this.perSec });
  }

  // puts back what was saved: cash and Speed, the passes and the rest, the frame's level, the
  // characters (each on a stage, earning as before) and the eggs still growing (the trampoline and
  // the Jump are in meta)
  restoreSave(sv) {
    if (!sv || sv.v !== 1) return;
    this.restoring = true;
    try {
      if (sv.meta && typeof sv.meta === 'object') {
        const m = { ...sv.meta };
        if (m.tramp && m.trampV !== 2) m.tramp = trampFromOld(m.tramp);   // (saved when the trampoline had 10 levels)
        this.meta = { ...this.meta, ...m, trampV: 2 };
      }
      if (this.mill && this.meta.mill) { this.mill.setLevel(this.meta.mill); this.refreshMill(); }   // (a save put back after the treadmill was built)
      this.stats.cash = Math.max(0, Number(sv.cash) || 0);
      this.stats.speed = Math.max(START_STATS.speed, Number(sv.speed) || 0);
      // the frame
      const L = Math.max(0, Math.min(FRAME_LEVELS.length - 1, sv.frame | 0));
      if (L > 0) {
        this.frame.level = L;
        this.frame.build();
        this.place.myPads = this.frame.pads;
        this.place.setMyPlotBack(this.frame.ext);
        const it = this.place.interactables.find((x) => x.id === `pen:${MY_PLOT}`);
        const n = this.frame.next, def = this.frame.def;
        if (it) it.title = n ? `Frame ($${formatNumber(n.price)})` : 'Frame (MAX)';
        this.place.myFrameBoard?.redraw(frameBoard(n ? n.name : def.name, n ? n.glow : def.glow, n ? `$${formatNumber(n.price)}` : null));
      }
      // where each thing stood (its saved spot, while that is free), else the next free spot
      const spotOf = (s) => { const p = Number.isInteger(s) ? this.frame.spots[s] : null; return p && !p.egg && !p.hero ? p : null; };
      const crew = Array.isArray(sv.crew) ? sv.crew : [], pods = Array.isArray(sv.pods) ? sv.pods : [];
      const at = new Map();   // saved item -> its spot (those with their own spot first, so none takes another's)
      for (const it of [...crew, ...pods]) { const p = spotOf(it?.s); if (p && ![...at.values()].includes(p)) at.set(it, p); }
      const spotFor = (it) => at.get(it) || this.frame.freeSpotsCapped().find((p) => ![...at.values()].includes(p)) || null;
      // the characters
      crew.forEach((c) => {
        const tier = TIER_BY_ID.get(c?.t), pad = spotFor(c);
        if (!tier || !pad) return;
        const { stage, spec, variant } = this.dressFor(tier, c.v);
        const ry = this.gateFacing(pad);
        const sup = SUPER_BY_ID[c.c] && !this.ownsHero(c.c) ? SUPER_BY_ID[c.c] : this.pickHero(tier, stage);
        pad.hero = this.crewHero(sup, stage, pad, ry, tier);
        pad.hero.floor = pad.floor;
        pad.hero.variant = variant;
        this.heroes.push(pad.hero);
        this.joinCrew(pad.hero, tier);
        pad.hero.active = !!c.a;
        if (c.g > 0) pad.hero.grade = c.g | 0;
        if (c.m > 0 || c.g > 0) this.setMutation(pad.hero, Math.min(MUTATIONS.length - 1, c.m | 0));
      });
      // the eggs still growing (they carry on where they were)
      for (const e of pods) {
        const tier = TIER_BY_ID.get(e?.t), pad = spotFor(e);
        if (!tier || !pad) continue;
        pad.egg = new HatchPod(this.scene, pad.x, pad.z, tier, { y: pad.y });
        pad.egg.total /= this.growMult;
        pad.egg.t = Math.max(0, pad.egg.total - (Number(e.l) || 0));
        pad.egg.uid = ++this.podSeq;
        (this.pods ||= []).push(pad.egg);
      }
      const t = TRAILS.find((x) => x.id === this.meta.trail);
      this.trail?.setStyle(t ? { id: t.id, colors: t.colors } : null);
    } catch (err) {
      console.warn('[save] could not restore everything:', err);
    }
    this.restoring = false;
    this.recomputeIncome();
    this.arrangeCrew();
    this.pushMeta();
    this.pushStats();
    this.pushPen(true);
  }

  // Rooms empty out as players leave, and nobody is ever moved without asking. So when you have been
  // (nearly) alone in your room for a while and another room has more players and a free plot, the
  // game offers to take you there (your progress is saved: everything comes with you); "Stay" asks
  // again only much later.
  // Not on Boxity: there only the matchmaker picks the room (parties and invited friends stay together).
  checkLonelyRoom(dt) {
    if (isHosted()) return;
    const players = this.net.room?.state?.players?.size ?? 0;
    const busy = this.player.carried || this.ui.get().popup || this.ui.get().phase !== 'playing';
    this.lonelyT = players > 0 && players <= LONELY_PLAYERS && !busy ? (this.lonelyT || 0) + dt : 0;
    if (this.lonelyT < LONELY_SECONDS || this.lonelyLooking || Date.now() < (this.lonelyAskAt || 0)) return;
    this.lonelyT = 0;
    this.lonelyLooking = true;
    listRooms().then((rooms) => {
      // (two rooms just as empty: only one of them is asked, or they would swap places)
      const mine = this.net?.room?.roomId || '';
      const best = roomsWithSpace(rooms, mine).find((r) => r.clients > players || (r.clients === players && r.id < mine));
      if (best && !this.ui.get().popup && !this.player.carried) {
        this.ui.set({ popup: 'moveRoom', moveRoom: { id: best.id, players: best.clients, max: best.max, here: players } });
        this.lonelyAskAt = Date.now() + LONELY_ASK_AGAIN_MS;
      }
    }).catch(() => {}).finally(() => { this.lonelyLooking = false; });
  }

  // into another room (a player's own choice): save, leave, and join that room (or the fullest one
  // with a free plot if it filled up meanwhile)
  moveToRoom(roomId) {
    if (this.disposed || this.switching) return;
    this.switching = true;
    this.saveMeta();
    this.saveNow();
    this.ui.set({ phase: 'reconnecting', loading: { text: 'Moving to a busier server', progress: 0.1 } });
    setTimeout(() => {
      this.net?.leave();
      setTimeout(() => reloadGame(roomId), 1200);
    }, 400);
  }

  // signed in or out while playing: save to the profile we joined as, leave, and load again as the
  // new player (the leave makes the server write the save before the new join reads it)
  switchPlayer() {
    if (this.disposed || this.switching) return;
    this.switching = true;
    this.saveMeta();
    this.saveNow();
    this.ui.set({ phase: 'reconnecting', loading: { text: 'Loading your progress', progress: 0.1 } });
    const roomId = this.net?.room?.roomId;   // (back into the same room, if it has a free plot)
    setTimeout(() => {
      this.net?.leave(true);
      setTimeout(() => reloadGame(roomId), 1200);
    }, 400);
  }

  // Where you stand in the lobby or your base, kept in this tab: when the page is loaded again (a
  // reload, a phone that reopened the tab) you are back on the same spot, not at the starting point.
  keepSpot() {
    const p = this.player?.pos;
    if (!p || !this.net?.user) return;
    if (this.inWorld2 || p.z < WORLD.safeZ) return;   // (the track and World 2: from the last spot in the lobby)
    rememberSpot({ user: this.net.user, plot: MY_PLOT, x: p.x, y: p.y, z: p.z, ry: this.player.facing });
  }

  backOnSpot() {
    const s = this.net?.online ? lastSpot(this.net.user, MY_PLOT) : null;
    if (!s) return;
    this.player.pos.set(s.x, Math.max(0, s.y) + 0.5, s.z);
    this.player.facing = s.ry;
    this.cameraCtl.yaw = s.ry + Math.PI;
  }

  // ---------------------------------------------------------------- the hub's shops
  // Walking up to a stall (SELL, TRAILS SHOP, SHOP, INDEX, REBIRTH) or the FREE chest opens its popup (once each time
  // you come up to it; walk away and back to see it again).
  updateShops() {
    const p = this.player.pos;
    if (p.y > 3) return;
    let at = null;
    for (const it of this.place.interactables) {
      // (one you are at stays yours until you are well clear of it: no opening again on its edge)
      if (WALK_IN_SHOPS.has(it.id) && Math.hypot(p.x - it.x, p.z - it.z) < it.r + (it.id === this.shopNear ? 8 : 0)) { at = it.id; break; }
    }
    // (not while you run home with a block: a window over the screen would get you caught)
    if (at && at !== this.shopNear && !this.ui.get().popup && !this.player.carried) this.openShop(at);
    this.shopNear = at;
  }

  openShop(id) {
    if (id === 'sell') { this.pushCrew(); this.pushPen(true); }
    if (id === 'fuse' || id === 'grades' || id === 'craft') this.pushCrew();
    this.ui.set({ popup: { sell: 'v-sell', free: 'community', trails: 'v-trails', gemshop: 'v-upgrades', index: 'index', rebirth: 'rebirth', gears: 'v-gearshop', fuse: 'v-fuse', invite: 'v-invite', raidshop: 'v-raidshop', winter: 'v-winter', carry: 'v-carry', grades: 'v-grades', craft: 'v-craft', quests: 'quests', daily: 'v-spin', admin: 'v-admin', chest: 'v-daily', skins: 'base' }[id] });
  }

  // the panel by the big egg you stand at: its place on screen (only sent when it moves a little)
  updateEggStand() {
    const p = this.player.pos;
    let at = null;
    for (const it of this.place.interactables) {
      if (EGG_STANDS[it.id] && Math.hypot(p.x - it.x, p.z - it.z) < it.r + 6) { at = it; break; }
    }
    this.eggStandId = at ? EGG_STANDS[at.id] : null;
    let v = null;
    if (at) {
      _v.set(at.x, 14, at.z).project(this.camera);
      const r = this.renderer.domElement.getBoundingClientRect();
      const x = Math.round(Math.min(r.width - 480, Math.max(10, (_v.x * 0.5 + 0.5) * r.width + 90)) / 4) * 4;
      const y = Math.round(Math.min(r.height - 180, Math.max(180, (-_v.y * 0.5 + 0.5) * r.height)) / 4) * 4;
      v = { id: this.eggStandId, x, y };
    }
    const key = v ? `${v.id}:${v.x}:${v.y}` : '';
    if (key !== this.eggStandKey) { this.eggStandKey = key; this.ui.set({ eggStand: v }); }
  }

  // the coil on your feet: the one from the Gear Shop you wear, else the shop's Bouncy Coil
  get coilWorn() {
    const m = this.meta;
    if (m?.coilOff) return null;   // (switched off with the button on the right of the screen)
    if (m?.gear && m.gears?.[m.gear]) return GEARS.find((g) => g.id === m.gear) || null;
    return m?.passes?.coil ? { id: 'pass', color: PASS_COIL, pct: 0 } : null;
  }

  // ---- the Gears shop: coils for more Speed (you wear the best one you bought, or the one you pick)
  async buyGear(id, gems = false) {
    const g = GEARS.find((x) => x.id === id);
    if (!g || this.meta.gears?.[id]) return;
    if (gems ? !(await this.payGems(`gear_${id}`, g.gems)) : !this.payCash(g.cash)) return;
    (this.meta.gears ||= {})[id] = true;
    this.meta.gear = id;
    this.meta.bounceOff = this.meta.coilOff = false;   // (it works from the first jump)
    this.pushMeta();
    this.audio?.upgrade(true);
    this.fx?.burst(this.player.pos.clone().setY(3), g.color, 24, 16);
    this.toast(`${g.name} bought! +${g.pct}% Speed and bouncy jumps`, '#7ae4ff');
    this.saveSoon();
  }

  // sold back for GEAR_SELL of its price; wearing it, you put on the best one left
  sellGear(id) {
    const g = GEARS.find((x) => x.id === id);
    if (!g || !this.meta.gears?.[id]) return;
    delete this.meta.gears[id];
    const back = Math.round(g.cash * GEAR_SELL);
    this.stats.cash += back;
    if (this.meta.gear === id) this.meta.gear = [...GEARS].reverse().find((x) => this.meta.gears[x.id])?.id || null;
    this.pushMeta();
    this.pushStats();
    this.saveSoon();
    this.audio?.pop?.();
    this.toast(`Sold ${g.name} for ${formatNumber(back)}`, '#5dff4a');
  }

  // n > 1: that many buys in one go (cash)
  async buyUpgrade(id, gems = false, n = 1) {
    n = !gems && n === UP_BULK ? UP_BULK : 1;
    const say = (t) => { this.audio?.upgrade(false); this.fx?.burst(this.player.pos.clone().setY(4), '#5dff4a', 18, 14); this.toast(t, '#5dff4a'); this.pushStats(); this.saveSoon(); };
    if (id === 'speed') {
      const { add, price } = speedBulk(this.stats.speed, n);
      if (gems ? !(await this.payGems('up_speed', SPEED_UP_GEMS)) : !this.payCash(price)) return;
      this.stats.speed += add;
      say(`+${formatNumber(add)} Speed!`);
      return;
    }
    const u = JUMP_UPS.find((x) => x.id === id), j = this.meta.jump || 0;
    if (!u) return;
    if (j >= JUMP_MAX) { this.toast('Your Jump is MAX!', '#ffd23a'); return; }
    if (gems ? !(await this.payGems(`up_${id}`, u.gems)) : !this.payCash(jumpBulkPrice(j, u.add, n))) return;
    const add = n > 1 ? Math.min(u.add * n, Math.ceil((JUMP_MAX - j) / u.add) * u.add) : u.add;
    this.meta.jump = j + add;
    this.bumpQuest('jump', Math.round(add / u.add));
    this.applyJump();
    this.pushMeta();
    say(`+${formatNumber(add)} Jump!`);
  }

  // ---- the Fuse Machine: 3 of the same pet (same kind, same mutation) make one with the next mutation
  fuse(uids) {
    const hs = uids.map((u) => this.crewHeroes().find((h) => h.uid === u));
    if (hs.some((h) => !h) || new Set(uids).size !== 3) return;
    const [keep, ...gone] = hs;
    const m = keep.mut || 0;
    if (gone.some((h) => h.tierId !== keep.tierId || (h.mut || 0) !== m) || m >= MUTATIONS.length - 1) { this.toast('Put in 3 of the same pet!', '#ff6a6a'); return; }
    for (const h of gone) {
      const pad = this.frame.spots.find((p) => p.hero === h);
      this.scene.remove(h.group, h.label);
      h.avatar?.dispose?.();
      this.heroes = this.heroes.filter((x) => x !== h);
      if (pad) pad.hero = null;
    }
    keep.grade = Math.max(...hs.map((h) => h.grade || 0));   // (the best grade of the three stays)
    this.setMutation(keep, m + 1);
    this.arrangeCrew();   // (the ones left stay on their stages)
    this.recomputeIncome();
    this.pushCrew();
    this.saveSoon();
    this.audio?.upgrade(true);
    const c = MUTATIONS[m + 1][1] === 'stripes' ? '#ff5a6a' : MUTATIONS[m + 1][1];
    this.fx?.burst(keep.group.position.clone().setY(keep.group.position.y + 4), c, 40, 22);
    this.toast(`Fused! ${MUTATIONS[m + 1][0]} ${keep.spec?.name || 'pet'}: x${MUT_MULT[m + 1]} cash!`, c);
  }

  setMutation(h, m) {
    const tier = TIER_BY_ID.get(h.tierId);
    h.mut = m;
    if (m > 0 && this.meta && h.tierId) (this.meta.foundMut ||= {})[`${h.tierId}:${m}`] = true;   // (the Index's mutation pages)
    const mu = MUTATIONS[m], gr = gradeOf(h.grade);
    h.rate = (tier?.rate || h.rate) * MUT_MULT[m] * (gr?.mult || 1);
    const line = [m ? mu[0] : '', gr ? `Grade ${gr.name}` : ''].filter(Boolean).join(' · ');
    h.relabel?.(tier ? [tier.name, tier.labelColor || tier.color] : null, line ? [line, m ? (mu[1] === 'stripes' ? '#ff5a6a' : mu[1]) : gr.c[0]] : null);
  }

  // the trail you wear: more cash, and more Jump from each trampoline bounce
  get trailPct() { return TRAILS.find((t) => t.id === this.meta?.trail)?.pct || 0; }
  get trailMult() { return TRAILS.find((t) => t.id === this.meta?.trail)?.mult || 1; }

  equipTrail(id) {
    if (id && !this.meta.trails?.[id]) return;
    this.meta.trail = id || null;
    const t = TRAILS.find((x) => x.id === id);
    this.trail.setStyle(t ? { id: t.id, colors: t.colors } : null);
    this.pushMeta();
    this.sendAvatar();
  }

  // Sells characters (by uid) and growing eggs (by uid) from your frame, for cash.
  sellItems(petIds = [], eggIds = []) {
    let cash = 0, n = 0;
    for (const pad of this.frame.spots) {
      const h = pad.hero;
      if (h && petIds.includes(h.uid)) {
        cash += petSellValue(h.rate || 0);
        this.scene.remove(h.group, h.label);
        h.avatar?.dispose?.();
        this.heroes = this.heroes.filter((x) => x !== h);
        pad.hero = null;
        n++;
      }
      const e = pad.egg;
      if (e && eggIds.includes(e.uid) && e.state !== 'bursting') {
        cash += eggSellValue(e.tier);
        e.state = 'done';
        e.dispose();
        pad.egg = null;
        n++;
      }
    }
    if (!n) return;
    this.stats.cash += cash;
    this.saveSoon();
    this.recomputeIncome();
    this.arrangeCrew();
    this.pushPen(true);
    this.fx?.burst(this.player.pos.clone().setY(4), '#5dff4a', 20, 14);
    this.toast(`Sold ${n} for $${formatNumber(cash)}!`, '#5dff4a');
  }

  // the community gift at the Group Chest: Speed and cash, once
  claimCommunity() {
    if (this.meta.communityGift) return;
    this.meta.communityGift = true;
    this.stats.cash += COMMUNITY_GIFT_CASH;
    this.audio?.upgrade(true);
    this.stats.speed += COMMUNITY_GIFT_SPEED;
    this.pushMeta();
    this.pushStats();
    this.ui.set({ popup: null });
    this.fx?.burst(this.player.pos.clone().setY(4), '#4ab4ff', 30, 18);
    this.fx?.floatText(`+${formatNumber(COMMUNITY_GIFT_SPEED)} SPEED!`, this.player.pos.clone().setY(10), '#8ff8ff', 1.6);
    this.toast(`Thank you for joining! +${formatNumber(COMMUNITY_GIFT_SPEED)} Speed and +$${formatNumber(COMMUNITY_GIFT_CASH)}`, '#4ab4ff');
  }

  // ---- the crew in the frame: every hero stands on the round stage where their box was opened,
  // floating a little over it and fighting on the spot (see Hero.updateStage, HeroFight)
  arrangeCrew() {
    const f = this.frame;
    for (const p of f.spots) if (p.hero) standOnStage(p.hero, f, p, BASE_H);
    // (the old halos over the stages are gone)
    for (const p of f.spots) if (p.halo) { this.scene.remove(p.halo); f.halos = f.halos.filter((h) => h !== p.halo); p.halo = null; }
  }

  // A character in your frame stomped the floor: a ring of dust and light and chips of the floor fly
  // where the foot lands, and anyone inside the frame feels the floor shake (the bigger the
  // character and the nearer, the harder); outside the frame nothing shakes.
  heroStomp(h) {
    const p = h.group.position;
    const k = h.scale / 2.3;
    this.stomps ||= [];
    if (this.stomps.length >= 8) this.stomps.shift().dispose();
    const def = this.frame.def;
    this.stomps.push(new StompFx(this.scene, { x: p.x, y: h.baseY, z: p.z, k, color: def.glow, floorColor: def.main, level: this.fxLevel() }));
    const me = this.player.pos;
    if (!this.frame.inFrame(me)) return;
    const d = Math.hypot(me.x - p.x, me.z - p.z) + Math.abs(me.y - h.baseY) * 0.6;
    const jolt = Math.min(0.55, (0.12 + 0.08 * k) * Math.max(0.35, 1 - d / 90));
    this.slamShake = Math.max(this.slamShake || 0, jolt);
  }

  // ---- the crew: who is earning (up to the equip slots)
  crewHeroes() { return this.frame.spots.filter((p) => p.hero).map((p) => p.hero); }

  joinCrew(hero, tier) {
    hero.uid = ++this.heroSeq;
    hero.onStomp = (h) => this.heroStomp(h);   // (every 5 s from now: see Hero.stompStep)
    hero.rate = tier.rate;
    hero.tierId = tier.id;
    hero.kg = Math.round((4 + Math.random() * 6) * (hero.scale / 2.3) * 10) / 10;   // (shown when selling)
    hero.active = this.crewHeroes().filter((h) => h !== hero && h.active !== false).length < this.meta.slots;
    if (!this.meta.discovered[tier.id]) {
      this.meta.discovered[tier.id] = true;
      if (!this.restoring) this.toast(`New in your Index: ${hero.spec?.name || tier.name}! Claim the reward.`, '#4ad8ff');
    }
    if (!hero.active && !this.restoring) this.toast('Every equip slot is full: open your crew (🐾) to swap who earns!', '#ffe14a');
    this.pushMeta();
    this.recomputeIncome();
    if (this.restoring) return;
    this.arrangeCrew();
  }

  recomputeIncome() {
    this.stats.income = this.crewHeroes().filter((h) => h.active !== false).reduce((a, h) => a + (h.rate || 0), 0);
    this.pushStats();
    this.pushCrew();
  }

  pushCrew() {
    const crew = this.crewHeroes().map((h) => ({ id: h.uid, name: h.spec?.name || 'Character', rate: Math.round((h.rate || 0) * this.moneyMult), active: h.active !== false, spec: h.spec, kg: h.kg || 5, value: petSellValue(h.rate || 0), tierId: h.tierId, mut: h.mut || 0, grade: h.grade || 0 }))
      .sort((a, b) => b.rate - a.rate);
    this.ui.set({ crew });
  }

  // the growing eggs panel's list (once a second)
  pushPen(force = false) {
    if (force) this.penKey = '';
    const pen = this.frame.spots.filter((p) => p.egg && p.egg.state !== 'done').map((p) => {
      const e = p.egg;
      return { id: e.uid, name: `${e.tier.name} Egg`, color: e.tier.color === '#1a1a22' ? '#3a3a48' : e.tier.color, left: Math.max(0, Math.ceil(e.total - e.t)), ready: e.ready, value: eggSellValue(e.tier) };
    });
    const key = JSON.stringify(pen);
    if (key !== this.penKey) { this.penKey = key; this.ui.set({ pen }); }
  }

  hatchFromPanel(uid) {
    const pad = this.frame.spots.find((p) => p.egg?.uid === uid);
    if (pad?.egg?.ready) this.hatchPad(pad);
  }

  async growAll(cash = false) {
    const growing = this.frame.spots.filter((p) => p.egg && (p.egg.state === 'growing' || p.egg.state === 'landing'));
    if (!growing.length || (cash ? !this.payCash(growAllPrice(this.perSec, growing.length)) : !(await this.payGems('grow_all', GROW_ALL_GEMS)))) return;
    for (const p of growing) { p.egg.t = p.egg.total; if (p.egg.state === 'landing') p.egg.landT = 1; }
    this.toast('All your eggs are ready to hatch!', '#5dff4a');
    this.pushPen();
  }

  toggleCrew(uid) {
    const h = this.crewHeroes().find((x) => x.uid === uid);
    if (!h) return;
    if (h.active !== false) h.active = false;
    else if (this.crewHeroes().filter((x) => x.active !== false).length < this.meta.slots) h.active = true;
    this.recomputeIncome();
    this.saveSoon();
  }

  equipBest() {
    const all = this.crewHeroes().sort((a, b) => (b.rate || 0) - (a.rate || 0));
    all.forEach((h, i) => { h.active = i < this.meta.slots; });
    this.recomputeIncome();
    this.saveSoon();
  }

  buySlots() {
    const price = slotPrice(this.meta.slotsBought);
    if (!this.payCash(price)) return;
    this.meta.slots += 2;
    this.meta.slotsBought++;
    this.audio?.upgrade();
    this.pushMeta();
    this.pushStats();
    this.pushCrew();
    this.toast(`+2 equip slots! (${this.meta.slots} characters can earn)`, '#5dff4a');
  }

  // ---------------------------------------------------------------- weapons and rival thieves

  // Every floor of your frame is full (six each): a popup says to upgrade the frame for a new floor,
  // with the price
  openFrameFull() {
    const n = this.frame.next;
    this.ui.set({
      popup: 'frameFull',
      frameFull: { floors: this.frame.floors.length, cap: FLOOR_CAP, next: n ? n.name : null, price: n ? n.price : 0, color: n ? n.glow : '#ffe14a' },
    });
  }

  // ---------------------------------------------------------------- the guide
  // The arrows on the ground and the goal at the top of the screen. A new player is walked through
  // the game step by step (TUTORIAL; the step is saved with the rest of their progress); after that
  // the arrows keep pointing at what to do next: a carried egg to the frame, a ready egg to hatch, or
  // otherwise the furthest stage their Speed is enough for.
  //   steal  stage 1: hold E on a lucky block (it goes up over your head; its protector comes for you)
  //   place  run it to your frame and hold E: it lands on a free round stage there (a random one),
  //          floating a little over it, and grows for 30 seconds
  //   shops  meanwhile, a tour of every shop and the spinner (TOUR): each one's window opening counts, and
  //          the arrows go on once it is closed; the Invite Friends stage (its dancing characters: InviteSpot.js) comes last
  //   mill   15 seconds running on your treadmill
  //   jump   15 seconds bouncing on your trampoline
  //   open   back to the box in the frame, hold E: a character comes out onto the round stage
  //   track  back out to the track, to the furthest stage your Speed and Jump are enough for
  static TUTORIAL = [
    'steal', 'place', 'shops', 'mill', 'jump', 'open', 'track',
  ];

  updateGuide(dt) {
    const p = this.player.pos;
    this.watchStages();
    const g = this.player.climb ? null : this.guideGoal(dt);
    let target = g?.target || null;
    // (at the foot of a stage's wall on the way to a stage further up: only a jump gets you on)
    if (target && target.z < p.z - 12 && this.player.grounded && jumpAhead(p.y, p.z)) {
      g.jumpUp = true;
      g.text = `${document.documentElement.classList.contains('touch') ? 'Tap the Jump button' : 'Press SPACE'} to jump up the wall! ⬆`;
    }
    let floorY = 0, legs = null;
    if (target) {
      legs = this.wayTo(target);
      floorY = legs[0].floorY || 0;
    }
    // the arrows on the floor, always: along a walkable way round everything solid (planned again a
    // few times a second, or at once when the goal moves), reaching much further ahead on the track
    let path = null, open = false;
    if (target) {
      this.pathT = (this.pathT ?? 0) - dt;
      const last = this.pathGoal;
      if (!this.guidePath || this.pathT <= 0 || !last || Math.hypot(last.x - target.x, last.z - target.z) > 4 || last.floorY !== floorY) {
        this.guidePath = this.planLegs(legs, floorY);
        this.pathGoal = { x: target.x, z: target.z, floorY };
        this.pathT = 0.25;
      }
      // the line starts at your feet, and goes on from the stretch of the way you are at now: what you
      // have run past since it was planned is dropped (it never points back)
      const pts = this.guidePath.points;
      let i = 1, bd = Infinity;
      for (let k = 1; k < pts.length; k++) {
        const a = pts[k - 1], b = pts[k], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2));
        const d = Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z);
        if (d < bd - 0.01) { bd = d; i = k; }
      }
      while (i < pts.length - 1 && Math.hypot(pts[i].x - p.x, pts[i].z - p.z) < 3) i++;
      path = [{ x: p.x, z: p.z }, ...pts.slice(i)];
      open = this.guidePath.far;
    } else this.guidePath = null;
    this.guideLine = path;
    this.guideArrows.update(dt, path, floorY, this.arrowTop, { count: p.z < WORLD.wallZ + 10 ? 36 : 28, open });
    // the arrow bouncing over the goal itself (not while a window is open)
    this.guideMarker.update(dt, target && !this.ui.get().popup ? target : null, target ? target.y ?? this.groundAt(target.x, target.z) : 0, this.camera.position);
    const shown = g?.text ? { short: this.goalWords(g), text: g.text, step: g.step || 0, of: g.of || 0, icon: g.icon || '', bar: g.bar ?? null } : null;
    const key = shown ? `${shown.short}|${shown.text}|${shown.step}|${shown.bar}` : '';
    if (key !== this.guideKey) { this.guideKey = key; this.ui.set({ guide: shown }); }
  }

  // the goal in a few big words, for the band at the top of the screen
  goalWords(g) {
    const carried = this.player.carried;
    if (g.jumpUp) return 'JUMP!';
    if (this.inWorld2) return carried ? 'Take the portal back!' : 'Collect Raid Coins!';
    if (carried && this.player.pos.z < WORLD.safeZ) return 'Run to the SAFE ZONE!';
    if (carried) return this.frame.inFrame(this.player.pos) ? 'Put it on a stage!' : 'Take it to your base!';
    const step = this.tutStep();
    if (step === 'shops') return this.tourNext === 'invite' ? 'Invite your friends!' : 'Visit the shops!';
    if (step === 'mill') return 'Get faster!';
    if (step === 'jump') return 'Jump higher!';
    const box = this.frameEgg();
    if (box && (step === 'open' || box.ready)) return box.ready ? 'Open your Lucky Block!' : 'Wait for your Lucky Block!';
    if (g.opening) return 'Your character is coming!';
    if (g.full) return 'Make room in your base!';
    if (g.coil) return `Buy the ${GEARS[0].name} to run FASTER!`;
    if (g.train) return g.train === 'mill' ? 'Get faster!' : 'Jump higher!';
    return g.closed ? 'Wait for the wall!' : 'Grab a Lucky Block!';
  }

  // one line of arrows through all the legs of the way (out of the gate, through the track's mouth, on to
  // the goal), as far as it is drawn, each leg round everything solid and round the machines
  planLegs(legs, floorY) {
    const avoid = [];
    const add = (m, r) => { if (m) avoid.push({ x: m.x, z: m.z, r }); };
    add(this.tramp, TRAMP_R + 1); add(this.mill, 13);
    for (const f of this.emptyFrames?.values() || []) { add(f.machines[0], TRAMP_R + 1); add(f.machines[1], 13); }
    for (const rp of this.remotePlots?.values() || []) { add(rp.tramp, TRAMP_R + 1); add(rp.mill, 13); }
    // (and round the shops' doorsteps: their windows open only where you are led to)
    for (const it of this.place.interactables) if (WALK_IN_SHOPS.has(it.id)) avoid.push({ x: it.x, z: it.z, r: it.r });
    const points = [{ x: this.player.pos.x, z: this.player.pos.z }];
    let len = 0, far = false;
    for (let i = 0; i < legs.length; i++) {
      const from = points[points.length - 1];
      const r = planPath(this.physics, from, legs[i], { floorY, groundAt: this.groundAt, avoid, hides: this.arrowHides });
      for (let k = 1; k < r.points.length; k++) {
        const a = points[points.length - 1], b = r.points[k];
        len += Math.hypot(b.x - a.x, b.z - a.z);
        points.push(b);
      }
      if (r.far || !r.reached) { far = r.far; break; }
      if (len > GUIDE_REACH && i < legs.length - 1) { far = true; break; }
    }
    return { points, far };
  }

  // the ground's height at x, z for the arrows: on top of your frame's floor slab inside it, the
  // track's floor on the track, the grass elsewhere
  groundAt = (x, z) => {
    if (this.frame?.inFrame({ x, z })) return BASE_H + 0.05;
    return z < WORLD.wallZ ? trackY(z) : 0;
  };

  // the top of what lies on the ground under a guide arrow, so the arrows are always over it: the planks,
  // the walkways, the mats, every plot's slab, the track's steps (measured once: see util/groundMap.js)
  arrowTop = (...at) => this.ground().top(...at);
  arrowHides = (x, z) => this.ground().hides(x, z);
  ground() {
    if (!this.groundMap) {
      const { halfX, southZ, wallZ, alleyHalf, alleyEnd } = WORLD, half = WORLD2.half + 10;
      const plots = Array.from({ length: PLOT_COUNT }, (_, i) => plotRect(plotCenter(i), -PLOT.width / 2, PLOT.width / 2, -PLOT.depth / 2, PLOT.depth / 2 + PLOT.backMax));
      const floor = (x, z) => {
        if (z < wallZ) return Math.abs(x) < alleyHalf + 1 ? trackY(z) : 0;
        return plots.some((r) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ) ? BASE_H + 0.3 : 0;   // (and the plates on it)
      };
      this.groundMap = new GroundMap([
        { x0: -halfX, x1: halfX, z0: wallZ, z1: southZ },
        { x0: -alleyHalf, x1: alleyHalf, z0: alleyEnd, z1: wallZ },
        { x0: WORLD2.x - half, x1: WORLD2.x + half, z0: WORLD2.z - half, z1: WORLD2.z + half },
      ], this.place.cullables.map((c) => c.obj), floor);
    }
    return this.groundMap;
  }

  // the nearest free round stage on the floor you are on (where a carried box can go), or null
  nearestFreePad(p) {
    const f = this.frame, k = f.floorOf(p);
    if (!f.floorHasRoom(k)) return null;
    let best = null, bd = Infinity;
    for (const s of f.floors[k] || []) {
      if (s.egg || s.hero) continue;
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      if (d < bd) { bd = d; best = s; }
    }
    return best ? { x: best.x, z: best.z, y: k * FLOOR_H } : null;
  }

  tutStep() {
    const m = this.meta;
    if (m && m.tutV !== TUT_VERSION) {
      m.tut = 0;
      m.shopsSeen = [];
      m.tutV = TUT_VERSION;
    }
    const i = m?.tut || 0;
    return Game.TUTORIAL[i] || 'done';
  }

  nextTut() {
    this.meta.tut = (this.meta.tut || 0) + 1;
    this.pushMeta();
    this.audio?.coin?.();
    if (this.tutStep() === 'done') {
      this.toast('Tutorial done! The arrows keep showing you the best stage for your Speed ⚡', '#5dff4a');
      this.fx?.burst(this.player.pos.clone().setY(4), '#ffe14a', 24, 14);
    }
  }

  // a step is done: on to the next one, and what to do for it (at once: no empty moment in between)
  nextGoal() { this.nextTut(); return this.guideGoal(0); }

  // the way from where you are to target, leg by leg [{ x, z, floorY }, ...]: out of / into your frame
  // by its gate, up or down its ladders, and out of / into the track through the alley mouth
  wayTo(target) {
    const p = this.player.pos, f = this.frame;
    const inF = f.inFrame(p), tInF = f.inFrame(target);
    const gate = f.gatePoint(6);
    if (inF) {
      const k = f.floorOf(p), tk = tInF ? f.floorOf({ y: target.y || 0 }) : 0;
      if (k !== tk) { const w = f.wayToFloor(k, tk); if (w) return [{ ...w, floorY: k * FLOOR_H }]; }
      if (tInF) return [{ ...target, floorY: k * FLOOR_H }];
    }
    const legs = inF ? [gate] : [];
    const pOnTrack = p.z < WORLD.wallZ, tOnTrack = target.z < WORLD.wallZ;
    const mouthX = (x) => Math.max(-WORLD.alleyHalf + 20, Math.min(WORLD.alleyHalf - 20, x));
    if (pOnTrack && !tOnTrack) legs.push({ x: mouthX(p.x), z: WORLD.wallZ + 14 });
    if (!pOnTrack && tOnTrack && p.z > WORLD.wallZ + 20) legs.push({ x: mouthX(target.x), z: WORLD.wallZ - 10 });
    if (tInF && Math.hypot(p.x - gate.x, p.z - gate.z) > 14) legs.push(gate);
    legs.push(target);
    return legs;
  }

  // the nearest egg on a nest of the given stage (or that stage's start while its nests refill)
  stageEgg(stage) {
    const p = this.player.pos;
    let best = null, bd = Infinity;
    for (const s of this.place.eggSpots) {
      if (s.stage !== stage || !s.egg || s.vanish) continue;
      const x = s.px ?? s.x, z = s.pz ?? s.z, d = Math.hypot(p.x - x, p.z - z);
      if (d < bd) { bd = d; best = { x, z, up: 21 }; }
    }
    if (best) return best;
    const z0 = this.place.stageStarts?.[stage - 1];
    return z0 != null ? { x: 0, z: z0 - 20 } : null;
  }

  // the furthest stage your Speed and your Jump are both enough for (each stage's wall needs its Jump)
  bestStage() {
    let st = 1;
    for (let i = 2; i <= 10; i++) {
      if (this.stats.speed < stageSpeed(i).need || (this.meta?.jump || 0) < climbJump(i)) break;
      st = i;
    }
    return st;
  }

  // Your Speed or your Jump has just become enough for a further stage: said once, and the arrows (always
  // to bestStage) lead there from now on.
  watchStages() {
    const st = this.bestStage(), was = this.openStage;
    this.openStage = st;
    if (was == null || st <= was || this.tutStep() !== 'done') return;
    this.toast(`STAGE ${st} is open for you! Follow the arrows to its better boxes 🎉`, '#5dff4a');
    this.audio?.upgrade?.(true);
    this.fx?.burst(this.player.pos.clone().setY(this.player.pos.y + 4), '#5dff4a', 24, 16);
  }

  // Close to the next stage: while the box you just put down grows, the arrows lead to what is missing for
  // it, the treadmill (Speed, when most of it is there: it comes by itself too) or the trampoline (Jump),
  // for TRAIN_SECONDS a box at most. null: back to the track.
  trainGoal(st, dt) {
    if (st >= 10 || !(this.trainLeft > 0) || this.player.pos.z < WORLD.wallZ) return null;
    const need = stageSpeed(st + 1).need, jump = climbJump(st + 1), sp = Math.floor(this.stats.speed), ju = Math.floor(this.meta.jump || 0);
    const run = sp < need;
    if (run && sp < need * 0.7) return null;
    const at = run ? this.mill : this.tramp, p = this.player.pos;
    if (!at) return null;
    const on = run ? this.player.onTreadmill : Math.hypot(p.x - at.x, p.z - at.z) < TRAMP_R * 0.82;
    if (on) this.trainLeft -= dt;
    const has = run ? sp : ju, want = run ? need : jump;
    return {
      train: run ? 'mill' : 'jump', target: on ? null : { x: at.x, z: at.z, up: run ? 26 : 18 }, bar: Math.floor(has / want * 50) / 50,
      text: run ? `Almost there: run on your treadmill! Stage ${st + 1} needs ⚡${formatNumber(want)} Speed, you have ⚡${formatNumber(has)}`
        : `Bounce on your trampoline! Stage ${st + 1} needs ${formatNumber(want)} Jump, you have ${formatNumber(has)} ⬆`,
    };
  }

  shopAt(id) {
    const it = this.place.interactables.find((x) => x.id === id);
    return it ? { x: it.x, z: it.z } : null;
  }

  // The next stop of the tour. The shops stand along the track's wall to both sides of you: first those on
  // the side that ends sooner, the nearest first, then back and down the other side, so nobody runs the
  // length of the lobby twice.
  tourStop(stops) {
    const p = this.player.pos, at = stops.map((t) => ({ t, dx: this.shopAt(t.id).x - p.x, d: Math.hypot(this.shopAt(t.id).x - p.x, this.shopAt(t.id).z - p.z) }));
    const west = at.filter((s) => s.dx < 0), east = at.filter((s) => s.dx >= 0);
    const far = (l) => Math.max(...l.map((s) => Math.abs(s.dx)));
    const side = !west.length ? east : !east.length ? west : far(west) < far(east) ? west : east;
    return side.reduce((a, s) => (s.d < a.d ? s : a)).t;
  }

  // the egg in your frame to go to (a ready one first), or null
  frameEgg() {
    const pods = this.frame.spots.filter((p) => p.egg && p.egg.state !== 'done' && p.egg.state !== 'bursting');
    const pad = pods.find((p) => p.egg.ready) || pods[0];
    return pad ? { x: pad.x, z: pad.z, y: pad.y, up: 19, ready: pad.egg.ready, left: Math.max(0, Math.ceil(pad.egg.total - pad.egg.t)) } : null;
  }

  // what to do now: { target, text, step, of, icon }
  guideGoal(dt) {
    if (this.inWorld2) {
      const back = this.place.portals.find((q) => q.id === 'hub');
      if (this.player.carried) return { target: back, text: 'Take the portal back and bring the box to your pen! 🌀' };
      const coin = this.place.world2.nearestCoin(this.player.pos);
      const n = this.meta.raidCoins || 0;
      return coin ? { target: coin, text: `Collect Raid Coins for the RAID SHOP! 🪙 ${n}` } : { target: back, text: `More Raid Coins are on their way! 🪙 ${n}` };
    }
    const step = this.tutStep();
    const of = Game.TUTORIAL.length;
    const n = (this.meta?.tut || 0) + 1;
    const carried = this.player.carried;
    const popup = this.ui.get().popup;
    const wallDown = this.wall?.state === 'down' || this.wall?.state === 'dropping';
    // the track is closed: wait in front of its mouth
    const closed = { closed: true, target: { x: Math.max(-WORLD.alleyHalf + 20, Math.min(WORLD.alleyHalf - 20, this.player.pos.x)), z: WORLD.wallZ + 14 }, text: 'The track is closed for a moment: wait here for the wall to lift' };
    // (or, once the tutorial has shown them, train meanwhile for what the next stage needs)
    const train = () => {
      const st = this.bestStage(), p = this.player.pos;
      const fast = st < 10 && this.stats.speed >= stageSpeed(st + 1).need;
      const at = fast ? this.tramp : this.mill;
      if (!at) return closed;
      const on = fast ? Math.hypot(p.x - at.x, p.z - at.z) < TRAMP_R * 0.82 : this.player.onTreadmill;
      return { closed: true, train: fast ? 'jump' : 'mill', target: on ? null : { x: at.x, z: at.z, up: fast ? 18 : 26 }, text: `The track is closed for a moment: ${fast ? 'bounce on your trampoline to jump higher ⬆' : 'run on your treadmill to get faster ⚡'}` };
    };
    const toFrame = () => {
      const f = this.frame, p = this.player.pos;
      const k = f.floorOf(p), room = f.roomFloor(k), inF = f.inFrame(p);
      // inside: the arrows lead to the nearest free round stage (E works anywhere on the floor)
      if (inF && f.randomFreeSpot(p)) return { target: this.nearestFreePad(p), text: 'Hold E to put the box down on a round stage! 📦' };
      // every floor full (FLOOR_CAP on each): upgrade the frame for a new floor, at its board
      if (room < 0) {
        return f.next
          ? { target: this.shopAt(`pen:${MY_PLOT}`), text: `Your pen is full (${FLOOR_CAP} on every floor)! Upgrade it for a new floor: ${f.next.name} $${formatNumber(f.next.price)} ⬆` }
          : { target: this.shopAt('sell'), text: 'Your pen is full! Sell some characters at the SCP MARKET to make room' };
      }
      const c = plotCenter(MY_PLOT);
      // a floor further up has room: up the ladder to it
      if (room !== k && room > 0) return { target: { ...f.center, y: room * FLOOR_H }, text: `This floor is full: take the box up to floor ${room + 1}! ⬆` };
      return { target: { ...f.center, y: room * FLOOR_H }, text: 'Take the box back to your pen! 🏃' };
    };
    // the countdown of the box in your frame, shown with the steps that wait for it
    const box = this.frameEgg();
    const wait = box && !box.ready ? ` · Your box opens in ${box.left}s ⏳` : box?.ready ? ' · Your box is ready! 🎁' : '';
    // (putting the box down and opening it move the guide on themselves: see placeEgg and hatchPad;
    // a box opened early, during the tour or the training, counts too)
    if (step === 'steal' && carried) { return this.nextGoal(); }
    if (step === 'open' && this.crewHeroes().length && !this.frame.spots.some((p) => p.egg)) { return this.nextGoal(); }

    switch (step) {
      case 'steal':
        return wallDown ? { ...closed, step: n, of }
          : { target: this.stageEgg(1), text: 'Go to Stage 1 and hold E on the lucky block to steal it! 🎁', step: n, of };
      case 'place':
        if (!carried) {
          // (caught and lost it: steal another)
          return wallDown ? { ...closed, step: n, of }
            : { target: this.stageEgg(1), text: 'The protector took it back! Steal the lucky block again 🎁', step: n, of };
        }
        // (the protector is after you until the SAFE ZONE; then on to your frame)
        return {
          ...toFrame(), step: n, of,
          text: this.player.pos.z < WORLD.safeZ ? 'The protector is after you! Run to the SAFE ZONE! 🏃'
            : this.frame.inFrame(this.player.pos) ? 'Hold E to put the box down in your frame! 📦' : 'You are safe! Take the box into your frame 📦',
        };
      case 'shops': {
        // while the box grows: a tour of every shop. Each one's window opening counts (whichever
        // shop it is); once it is closed again the arrows go on to the next one not seen yet.
        const seen = (this.meta.shopsSeen ||= []);
        const open = TOUR.find((t) => t.popup === popup);
        if (open) {
          this.tourOpen = open.id;
          if (!seen.includes(open.id)) { seen.push(open.id); this.pushMeta(); this.audio?.coin?.(); }
          const all = TOUR.filter((t) => this.shopAt(t.id));
          return { bar: all.filter((t) => seen.includes(t.id)).length / all.length, text: open.last ? `Invite your friends for more cash! Close it to go on 👥${wait}` : `This is the ${open.name}! Close it to go on to the next shop 🛒${wait}`, step: n, of };
        }
        if (this.tourOpen) { this.tourOpen = null; this.tourWait = 0; }
        const tour = TOUR.filter((t) => this.shopAt(t.id)), all = tour.filter((t) => !seen.includes(t.id));   // (only what stands in the lobby)
        if (!all.length) { return this.nextGoal(); }
        const shops = all.filter((t) => !t.last), left = shops.length ? shops : all;   // (the invite spot after every shop)
        const stop = left.find((t) => t.id === this.tourNext) || this.tourStop(left);   // (kept until it has been seen)
        this.tourNext = stop.id;
        const done = tour.length - all.length;
        // (standing at it already, its window closed before the tour came to it: it opens again)
        const at = this.place.interactables.find((x) => x.id === stop.id), pp = this.player.pos;
        this.tourWait = !popup && !carried && Math.hypot(pp.x - at.x, pp.z - at.z) < at.r ? (this.tourWait || 0) + dt : 0;
        if (this.tourWait > 0.8) { this.tourWait = 0; this.openShop(stop.id); }
        return { target: this.shopAt(stop.id), bar: done / tour.length, text: stop.last ? `Now visit INVITE FRIENDS: a friend gives you more cash! 👥 (${done + 1}/${tour.length})${wait}` : `While your box grows, visit the ${stop.name}! 🛒 (${done + 1}/${tour.length})${wait}`, step: n, of };
      }
      case 'mill': {
        // 15 seconds running on your treadmill: it makes you faster
        const m = this.mill;
        if (this.player.onTreadmill) this.tutMillT = (this.tutMillT || 0) + dt;
        const done = Math.min(TUT_MILL_SECONDS, Math.floor(this.tutMillT || 0));
        if (done >= TUT_MILL_SECONDS) { return this.nextGoal(); }
        return {
          target: this.player.onTreadmill ? null : m ? { x: m.x, z: m.z, up: 26 } : null, bar: done / TUT_MILL_SECONDS,
          text: this.player.onTreadmill ? `Keep running on the treadmill! ⚡ (${done}/${TUT_MILL_SECONDS}s)${wait}` : `Go to your treadmill and run on it for ${TUT_MILL_SECONDS}s to get faster! ⚡${wait}`,
          step: n, of,
        };
      }
      case 'jump': {
        // 15 seconds on the trampoline (on the mat itself, bouncing): every bounce adds to your Jump
        const t = this.tramp;
        const on = t && Math.hypot(this.player.pos.x - t.x, this.player.pos.z - t.z) < TRAMP_R * 0.82;
        if (on) this.tutJumpT = (this.tutJumpT || 0) + dt;
        const done = Math.min(TUT_JUMP_SECONDS, Math.floor(this.tutJumpT || 0));
        if (done >= TUT_JUMP_SECONDS) { return this.nextGoal(); }
        return { target: on ? null : t ? { x: t.x, z: t.z, up: 18 } : null, bar: done / TUT_JUMP_SECONDS, text: on ? `Keep bouncing! ⬆ (${done}/${TUT_JUMP_SECONDS}s)${wait}` : `Go to your trampoline and bounce on it for ${TUT_JUMP_SECONDS}s to jump higher! ⬆${wait}`, step: n, of };
      }
      case 'open': {
        if (carried) return { ...toFrame(), step: n, of };
        if (!box && this.frame.spots.some((q) => q.egg)) return { opening: true, target: null, text: 'Your box is opening: who is inside? 🎁', step: n, of };
        if (!box) return wallDown ? { ...closed, step: n, of } : { target: this.stageEgg(1), text: 'Steal another lucky block and put it in your frame! 🎁', step: n, of };
        return { target: box, text: box.ready ? 'Your box is ready! Go to it and hold E to open it 🎁' : `Your box opens in ${box.left}s: go to it! ⏳`, step: n, of };
      }
      case 'track': {
        // back out onto the track for the next box
        if (carried || this.player.pos.z < WORLD.wallZ - 4) { return this.nextGoal(); }
        if (wallDown) return { ...train(), step: n, of };
        const st = this.bestStage();
        return { target: this.stageEgg(st), text: `Your character earns cash for you now! Steal a box from Stage ${st}: it fits your Speed and Jump 🏃`, step: n, of };
      }
      default: {
        // after the tutorial: always the next thing to do, for your Speed and your Jump
        if (carried) return toFrame();
        if (box?.ready) return { target: box, text: 'A box is ready! Hold E to open it 🎁' };
        // (a full frame has no place for another box: make room first)
        if (this.frame.roomFloor(0) < 0) {
          const f = this.frame.next;
          return f && this.stats.cash >= f.price
            ? { target: this.shopAt(`pen:${MY_PLOT}`), full: true, text: `Your base is full! Upgrade it for a new floor: ${f.name} $${formatNumber(f.price)} ⬆` }
            : { target: this.shopAt('sell'), full: true, text: 'Your base is full! Sell some characters at the SCP MARKET to make room' };
        }
        // (the first coil, once you can pay for it: a much faster start)
        const coil = GEARS[0];
        // (told once: with its window seen, bought or not, the arrows go on to the track)
        const canBuy = !this.meta.gear && !this.meta.passes?.coil && this.stats.cash >= coil.cash;
        if (canBuy && popup === 'v-gearshop' && !this.meta.coilSeen) { this.meta.coilSeen = true; this.pushMeta(); }
        if (canBuy && !this.meta.coilSeen && this.shopAt('gears')) {
          return { target: this.shopAt('gears'), coil: true, text: `Buy the ${coil.name} for $${formatNumber(coil.cash)} at the COIL SHOP: +${coil.pct}% Speed and bouncy jumps! 🌀` };
        }
        if (wallDown) return train();
        const st = this.bestStage();
        const more = this.trainGoal(st, dt);
        if (more) return more;
        let why = '';
        if (st < 10) {
          const need = stageSpeed(st + 1).need, jump = climbJump(st + 1);
          why = this.stats.speed < need ? ` (Stage ${st + 1} needs ⚡${formatNumber(need)} Speed, you have ⚡${formatNumber(Math.floor(this.stats.speed))})` : (this.meta.jump || 0) < jump ? ` (Stage ${st + 1} needs ${formatNumber(jump)} Jump: bounce on your trampoline!)` : '';
        }
        return { target: this.stageEgg(st), text: `Steal from Stage ${st}: your Speed and Jump fit it!${why}` };
      }
    }
  }


  // ---------------------------------------------------------------- World 2
  get inWorld2() { return this.player.pos.x > WORLD2.x / 2; }

  // Walking into a portal's swirl takes you to the other side; in World 2, the Raid Coins you touch
  // are yours.
  updatePortals(dt) {
    const p = this.player.pos;
    this.portalWait = Math.max(0, (this.portalWait || 0) - dt);
    const at = this.portalWait || this.player.climb || p.y > 12 ? null : this.place.portals.find((q) => Math.hypot(p.x - q.x, p.z - q.z) < q.r);
    // (World 2 is locked until you have rebirthed enough: its window says so, once each time you come up)
    if (at?.id === 'world2' && !this.world2Open) { if (this.portalNear !== at.id && !this.ui.get().popup) this.ui.set({ popup: 'v-world2' }); }
    else if (at) this.travel(at.id);
    this.portalNear = at?.id || null;
    const got = this.place.world2.update(dt, this.time, this.inWorld2 ? p : null);
    if (got) {
      this.meta.raidCoins = (this.meta.raidCoins || 0) + got;
      this.pushMeta();
      this.audio?.coin?.();
      this.fx?.floatText(`+${got} Raid Coin`, p.clone().setY(p.y + 8), '#ffd23a', 1.1);
    }
  }

  // through a portal ('world2' or 'hub'): out in front of the one on the other side, facing away from it
  travel(to) {
    const p = this.player.pos, there = to === 'world2';
    this.fx?.burst(p.clone().setY(4), '#ffb03a', 24, 16);
    const { ry } = PORTAL_POINT, out = 85;   // (far enough that the camera behind you is clear of the portal)
    if (there) p.set(WORLD2.x, 0, WORLD2.z + WORLD2.half - 24 - out);
    else p.set(PORTAL_POINT.x + Math.sin(ry) * out, 0, PORTAL_POINT.z + Math.cos(ry) * out);
    this.player.vel.set(0, 0, 0);
    const face = there ? Math.PI : ry;   // (the way the portal here faces)
    this.player.facing = face;
    this.cameraCtl.yaw = face + Math.PI;     // (the camera behind you)
    this.portalWait = 1.5;
    this.cullTimer = 0;                      // (draw the new place at once)
    this.guidePath = null;
    this.audio?.teleport?.();
    this.fx?.burst(p.clone().setY(4), '#ffb03a', 24, 16);
    this.toast(there ? 'Welcome to World 2! Collect the Raid Coins 🪙' : 'Back in the lobby!', '#ffc83a');
  }

  // ---- the Raid shop (Raid Coins), the Winter shop's Ice Skates and the Carry shop (cash)
  shopDone(text, color) {
    this.pushMeta();
    this.pushStats();
    this.audio?.upgrade(true);
    this.fx?.burst(this.player.pos.clone().setY(4), color, 24, 16);
    this.toast(text, color);
  }

  buySkates() {
    if (this.meta.skates || !this.payCash(ICE_SKATES.cash)) return;
    this.meta.skates = true;
    this.shopDone(`Ice Skates on! You run ${ICE_SKATES.pct}% faster`, '#8ae8ff');
  }

  buyCarry() {
    const lv = this.meta.carry || 0, up = CARRY_UPS[lv];
    if (!up || !this.payCash(up.cash)) return;
    this.meta.carry = lv + 1;
    this.shopDone(`Carry level ${lv + 1}! You run at ${Math.round(up.speed * 100)}% speed with a box`, '#ffb04a');
  }

  // inside your own plot nobody can hit you
  playerSafe() {
    return this.frame.inFrame(this.player.pos);
  }

  // the way a character on a spot of our frame faces: out of its gate (the plots are turned to face
  // the middle of the hub)
  gateFacing(pad) {
    const g = plotToWorld(plotCenter(MY_PLOT), 0, -PLOT.depth / 2 - 30);
    return Math.atan2(g.x - pad.x, g.z - pad.z);
  }

  // a rival swings at you: hit often enough (their weapon's hits) and your egg flies over to them
  rivalSwingAt(r) {
    const def = r.def;
    this.swings.push(new SwingFx(this.scene, r.pos, r.facing, r.weapon));
    const p = this.player.pos;
    if (!this.player.carried || this.playerSafe() || Math.hypot(p.x - r.pos.x, p.z - r.pos.z) > def.range) return;
    if (this.myHits.t <= 0) this.myHits.n = 0;
    this.myHits.n++;
    this.myHits.t = 3;
    const dx = p.x - r.pos.x, dz = p.z - r.pos.z, d = Math.hypot(dx, dz) || 1;
    if (this.myHits.n < def.hits) {
      this.player.vel.set((dx / d) * 18, 10, (dz / d) * 18);
      this.fx.floatText(`${this.myHits.n}/${def.hits}`, p.clone().setY(8), '#ff6a6a', 1.1);
      this.fx.burst(p.clone().setY(3), def.color, 8, 10);
      this.toast(`${r.name} hit you! One more and they take your egg!`, '#ff6a6a');
      return;
    }
    this.myHits.n = 0;
    const got = this.player.drop();
    this.ui.set({ carried: this.player.carriedCount });
    r.carry(got.tier, got.size);
    r.goHome();
    this.player.vel.set((dx / d) * 34, 24, (dz / d) * 34);
    this.fx.floatText('KO!', p.clone().setY(8), '#ff4a4a', 1.5);
    this.fx.burst(p.clone().setY(3), def.color, 18, 16);
    this.toast(`${r.name} knocked you down with the ${def.name} and took your ${got.tier.name} Egg! Hit them to get it back!`, '#ff6a6a');
  }

  updateCombat(dt) {
    this.myHits.t -= dt;
    const cam = this.camera.position;
    const safe = this.playerSafe();
    const wallDown = this.wall?.state === 'down' || this.wall?.state === 'dropping';
    for (const r of this.rivals) {
      const near = Math.hypot(r.pos.x - cam.x, r.pos.z - cam.z) < (this.drawDistance ?? Infinity);
      r.group.visible = near;
      r.update({
        dt, player: this.player, playerSafe: safe, spots: this.place.eggSpots, rivals: this.rivals, place: this.place, wallDown,
        animate: near && (!this.lowAnim || this.animTick),
        onSwingAt: (rv) => this.rivalSwingAt(rv),
      });
    }
    if (this.swings.length) this.swings = this.swings.filter((w) => w.update(dt));
    this.fx.update(dt);
  }

  // The green price buttons on your two upgrade boards can be clicked (or tapped): the same as
  // walking up and pressing E. The cursor turns into a hand over them.
  setupBoardButtons(dom) {
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const buttonAt = (e) => {
      const r = dom.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, this.camera);
      const boards = [['tramp', this.place.myJumpBoard], ['pen', this.place.myFrameBoard], ['mill', this.place.mySpeedBoard]];
      for (const [kind, b] of boards) {
        if (!b?.face) continue;
        const hit = ray.intersectObject(b.face, false)[0];
        if (!hit || hit.distance > 160 || !hit.uv) continue;
        const { u0, u1, v0, v1 } = PRICE_BUTTON_UV;
        if (hit.uv.x >= u0 && hit.uv.x <= u1 && hit.uv.y >= v0 && hit.uv.y <= v1) return kind;
      }
      return null;
    };
    let down = null;
    dom.addEventListener('pointerdown', (e) => { down = e.button === 0 ? { x: e.clientX, y: e.clientY } : null; });
    dom.addEventListener('pointerup', (e) => {
      // a click, not a drag of the camera
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
      down = null;
      const kind = buttonAt(e);
      if (!kind) return;
      const it = this.place.interactables.find((i) => i.id === `${kind}:${MY_PLOT}`);
      if (!it) return;
      if (kind === 'pen') this.upgradeFrame(it);
      else if (kind === 'mill') this.upgradeMill(it);
      else this.upgradeTramp(it);
    });
    let last = 0;
    dom.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      const now = performance.now();
      if (now - last < 60) return;          // (a few checks a second is plenty)
      last = now;
      const over = !!buttonAt(e);
      if (over !== this.overBoardButton) { this.overBoardButton = over; dom.style.cursor = over ? 'pointer' : ''; }
    });
  }

  // the frame board: the next level, its new floor (from level 2) and its colour
  upgradeFrame(it) {
    const next = this.frame.next;
    if (!next) { this.toast('Your frame is at the top level!', '#ffe14a'); return; }
    if (this.stats.cash < next.price) { this.toast(`You need $${formatNumber(next.price)}!`, '#ff6a6a'); return; }
    this.stats.cash -= next.price;
    this.pushStats();
    const floorsBefore = this.frame.def.floors;
    const waitingBefore = this.frame.extras.filter((p) => p.egg || p.hero).length;
    this.frame.upgrade();                                  // (lays out the eggs and characters again, in order)
    this.saveSoon();
    this.audio?.upgrade(true);
    this.place.myPads = this.frame.pads;
    this.place.setMyPlotBack(this.frame.ext);              // the back of the plot moves out: more room
    this.arrangeCrew();
    const def = this.frame.def;
    const c = plotCenter(MY_PLOT);
    const H = Math.max(30, def.floors * FLOOR_H);
    const across = Math.abs(Math.sin(c.ry || 0)) > 0.5;   // (a plot down a side wall: its depth runs along x)
    const mid = this.frame.center;
    this.magics.push(new UpgradeMagic(this.scene, [def.glow, def.trim, '#ffffff'], this.quality?.tier || 'high', { W: across ? this.frame.D : PLOT.width, L: across ? PLOT.width : this.frame.D, H, x: mid.x, z: mid.z }));
    this.toast(def.floors > floorsBefore ? `${def.name} Frame! A new floor: climb the ladder!` : `${def.name} Frame!`, def.glow);
    const seated = waitingBefore - this.frame.extras.filter((p) => p.egg || p.hero).length;
    if (seated > 0) this.dayNight.notice(`${seated} waiting moved up to the new stages!`, def.glow);
    const n = this.frame.next;
    it.title = n ? `Frame ($${formatNumber(n.price)})` : 'Frame (MAX)';
    this.place.myFrameBoard?.redraw(frameBoard(n ? n.name : def.name, n ? n.glow : def.glow, n ? `$${formatNumber(n.price)}` : null));
  }

  // you let go of the block on top; all: of every one (they are returned)
  dropCarried(silent = false, all = false) {
    const gone = [];
    do { const got = this.player.drop(); if (got) gone.push(got); } while (all && this.player.carried);
    if (!gone.length) return gone;
    this.ui.set({ carried: this.player.carriedCount });
    if (!silent) this.toast('You dropped the egg.', '#ffffff');
    return gone;
  }

  // ... and they go straight back where they were stolen from
  loseCarried() {
    for (const { spot } of this.dropCarried(true, true)) if (spot && !spot.egg && spot.refillIn != null) spot.refillIn = 0.05;
  }

  // The time is changing: if you are anywhere on the track you are brought back to the starting
  // point in the hub (with a flash of its emblem); in the hub or your frame nothing happens.
  // (why: what the message starts with)
  backToStart(why) {
    const p = this.player.pos;
    if (p.z >= WORLD.wallZ + 3) return;
    this.fx?.burst(p.clone().setY(3), '#b27aff', 18, 14);
    this.player.climb = null;
    p.set(START_POINT.x + (Math.random() - 0.5) * 8, 0, START_POINT.z + (Math.random() - 0.5) * 8);
    this.player.vel.set(0, 0, 0);
    this.fx?.burst(p.clone().setY(3), '#b27aff', 24, 16);
    this.fx?.floatText('BACK TO START!', p.clone().setY(9), '#ff6b6b', 1.4);
    this.toast(`${why}: back to the starting point!`, '#ff6b6b');
  }

  // the guardian reached you: the egg is knocked away and you are thrown back towards the hub
  // Boxity's "Reset Character": back to the starting point at once (a box you carry goes back to its spot)
  resetCharacter() {
    this.loseCarried();
    this.player.climb = null;
    this.player.vel.set(0, 0, 0);
    this.player.pos.set(START_POINT.x, 0, START_POINT.z + 4);
  }

  // a chat message (sent through Boxity): a bubble over the sender, ours or another player's
  chatBubble(m) {
    if (!m || (!m.text && !m.isGif) || bloxity.settings?.enable_chat === 'false') return;
    let root = null;
    if (m.isLocalPlayer) root = this.player.avatar?.root;
    else {
      const uid = String(m.userId || '').replace(/^legion_/, '');
      this.net?.forEachOther((id, st) => {
        if (!root && uid && String(st.userId || '').replace(/^legion_/, '') === uid) root = this.remotes?.get(id)?.avatar?.root;
      });
    }
    if (root) bloxity.attachBubble(THREE, root, m);
  }

  // a protector shouts (kind: 'steal' | 'chase' | 'caught' | 'escaped'): growled in its own language from
  // where it stands, its words in a bubble over it with their meaning under them
  protectorSays(g, kind, urgent = false) {
    const text = this.voice?.line(kind, g.name);
    if (!text) return;
    g.shout?.(text, this.voice.translate(text, g.stage).written);
    const gp = g.group.position, cam = this.camera, m = cam.matrixWorld.elements;   // (m[0], m[2]: the camera's right)
    const dx = gp.x - cam.position.x, dz = gp.z - cam.position.z;
    this.voice.say(text, { urgent, kind, stage: g.stage, pan: 0.7 * (dx * m[0] + dz * m[2]) / (Math.hypot(dx, dz) || 1) });
  }

  // A protector chasing us: the edges of the screen glow red (more the nearer it is), the chase
  // music plays, and it keeps shouting every few seconds; when we get away it grumbles.
  updateChase(dt) {
    const p = this.player.pos;
    let chaser = null, near = Infinity;
    for (const g of this.guardians) {
      if (g.state !== 'chase') continue;
      const d = Math.hypot(g.group.position.x - p.x, g.group.position.z - p.z);
      if (d < near) { near = d; chaser = g; }
    }
    this.chaseHold = chaser ? 1.5 : Math.max(0, (this.chaseHold || 0) - dt);
    if (chaser && !this.chaser && this.time - (this.roarAt ?? -99) > 4) {
      this.roarAt = this.time;   // (not over and over when it loses and finds you again)
      this.audio?.alert();
      this.audio?.roar(0.8);
    }
    if (chaser) {
      this.shoutT = (this.shoutT ?? 2.5) - dt;
      if (this.shoutT <= 0) { this.shoutT = 3.5 + Math.random() * 1.5; this.protectorSays(chaser, 'chase'); }
    } else if (this.chaser) {
      // it stopped chasing: we got away with the box (not caught)
      if (this.player.carried && this.time - (this.caughtAt ?? -99) > 2) { this.audio?.escape(); this.protectorSays(this.chaser, 'escaped', true); }
      this.shoutT = 2.5;
    }
    this.chaser = chaser;
    const level = chaser ? Math.round(Math.min(1, Math.max(0.35, 1.15 - near / 90)) * 10) / 10 : 0;
    if (level !== this.ui.get().chase) this.ui.set({ chase: level });
  }

  caught(g) {
    if (this.boostOn('invis')) return;   // (Invisible: the guardians can't touch you)
    this.audio?.kickHit();
    // Block Protection: half the time the block stays with you (you are still thrown)
    const kept = !!this.player.carried && !!this.meta.passes?.boxSafe && Math.random() < 0.5;
    if (!kept) { if (this.player.carried) this.audio?.loseEgg(); this.loseCarried(); }
    const p = this.player.pos, gp = g.group.position;
    const dx = p.x - gp.x, dz = p.z - gp.z;
    const d = Math.hypot(dx, dz) || 1;
    this.player.vel.set((dx / d) * 34, 78, (dz / d) * 34);   // kicked high up into the air
    this.player.grounded = false;
    this.slamShake = Math.max(this.slamShake || 0, 0.8);
    this.fx?.burst(p.clone().setY(3), g.auraColors?.[0] || '#ffb04a', 22, 20);
    if (g.country) {
      this.protectorSays(g, 'caught', true);
      this.caughtAt = this.time;
      // knocked flying by the guardian ("Kimono Ronin has caught you!")
      this.fx?.floatText('CAUGHT!', p.clone().setY(p.y + 9), '#ff4a4a', 1.6);
      this.toast(kept ? 'Block Protection! You kept your block!' : `${g.name} has caught you!`, kept ? '#5dff4a' : '#ff6a6a');
      return;
    }
    if (kept) { this.toast('Block Protection! You kept your block!', '#5dff4a'); return; }
    this.fx?.floatText('KICKED!', p.clone().setY(9), '#ff4a4a', 1.6);
    this.toast(`The guardian kicked you away! He is faster (⚡ ${formatNumber(g.guardSpeed || 0)} vs your ⚡ ${formatNumber(this.stats.speed)}). Get more Speed in the shop!`, '#ff6a6a');
  }

  // ---------------------------------------------------------------- the trampoline
  // in front of our pen, left of the gate beside its Upgrade Jump board: there from the start
  setupTrampoline() {
    const c = plotCenter(MY_PLOT);
    const at = plotToWorld(c, -47, -PLOT.depth / 2 - 24);
    this.tramp = new Trampoline(this.scene, at.x, at.z, this.meta.tramp || 1, this.physics, this.quality?.tier || 'high');
    this.trampIt = this.place.interactables.find((x) => x.id === `tramp:${MY_PLOT}`) || {};
    this.refreshTramp();
  }

  // the Jump stat: higher jumps everywhere, up to 6x as high (about 40: still short of a floor)
  // (JUMP BOOST: OFF on the HUD: plain jumps; the Bouncy Coil: 110% higher)
  // A Boxity event's knob value (see the server's gameEvents.js; 1 = no event). Kept in a safe range here
  // too, whatever arrives.
  knob(key) {
    const r = { coinsMultiplier: [1, 3], jumpMultiplier: [1, 3], moveSpeed: [0.8, 1.5], jumpPower: [0.8, 1.5] }[key];
    const v = Number(this.net?.knobs?.[key]);
    return r && Number.isFinite(v) ? Math.min(r[1], Math.max(r[0], v)) : 1;
  }

  applyJump() {
    const coil = this.meta.passes?.coil ? Math.sqrt(2.1) : 1;
    const use = this.meta.jumpSet ?? 1;   // (Set Jump: only this much of your Jump)
    this.player.jumpMul = (this.meta.jumpBoostOff ? 1 : Math.sqrt(1 + Math.min(JUMP_CAP, ((this.meta.jump || 0) * use) / 150)) * coil) * this.knob('jumpPower');
  }

  refreshTramp() {
    const L = this.tramp.level;
    const max = L >= TRAMP_MAX;
    this.trampIt.title = max ? 'Trampoline (MAX)' : `Trampoline ($${formatNumber(trampPrice(L))})`;
    this.place.myJumpBoard?.redraw(jumpBoard(L, max ? null : `$${formatNumber(trampPrice(L))}`));
    this.applyJump();
    this.pushStats();
  }

  // landed on the mat: thrown up high, and more Jump
  trampBounce() {
    const pl = this.player, gain = Math.round(trampGain(this.tramp.level) * this.trailMult * this.jumpXpMult);
    const L = this.tramp.level, th = trampTheme(L);
    pl.vel.y = trampBounceSpeed(L);
    pl.grounded = false;
    this.tramp.bounce();
    this.audio?.boing();
    this.landFx.burst(pl.pos, 0.9 + 0.15 * L);   // (rings and sparkles off the mat, bigger every level)
    this.meta.jump = (this.meta.jump || 0) + gain;
    this.tutBounces = (this.tutBounces || 0) + 1;
    this.bumpQuest('jump');
    this.fx?.floatText(`+${gain} Jump`, pl.pos.clone().setY(pl.pos.y + 8), th.rainbow ? '#ffffff' : th.pattern, 0.9 + 0.04 * L);
    this.refreshTramp();
    this.saveSoon();
  }

  upgradeTramp(it) {
    if (it.plot !== MY_PLOT) { this.toast('That is not your plot!', '#ff6a6a'); return; }
    const L = this.tramp.level;
    if (L >= TRAMP_MAX) { this.toast('Your trampoline is at its best already!', '#ffe14a'); return; }
    const price = trampPrice(L);
    if (this.stats.cash < price) { this.toast(`You need $${formatNumber(price)}!`, '#ff6a6a'); return; }
    this.stats.cash -= price;
    this.tramp.upgrade();
    this.meta.tramp = this.tramp.level;
    this.audio?.upgrade();
    const th = trampTheme(this.tramp.level);
    this.fx?.floatText('UPGRADED!', new THREE.Vector3(this.tramp.x, 14, this.tramp.z), th.rainbow ? '#ffffff' : th.pattern, 1.6);
    this.toast(`${th.name} Trampoline (Level ${this.tramp.level})! +${trampGain(this.tramp.level)} Jump every bounce, higher bounces!`, th.rainbow ? '#ffffff' : th.pattern);
    this.refreshTramp();
    this.saveSoon();
  }

  // ---------------------------------------------------------------- the Speed treadmill
  // in front of our plot, right of the gate (the trampoline is on the left): there from the start,
  // upgraded 5 times at its "Upgrade Speed" board (see PowerTreadmill)
  setupTreadmill() {
    const c = plotCenter(MY_PLOT);
    const at = plotToWorld(c, 47, -PLOT.depth / 2 - 24);
    this.mill = new PowerTreadmill(this.scene, at.x, at.z, this.meta.mill || 1, this.physics, this.quality?.tier || 'high', c.ry || 0);
    this.player.treadmillFacing = Math.PI + (c.ry || 0);   // (running in place facing its front)
    this.millIt = this.place.interactables.find((x) => x.id === `mill:${MY_PLOT}`) || {};
    this.refreshMill();
  }

  refreshMill() {
    const L = this.mill.level, max = L >= TM_MAX;
    this.millIt.title = max ? 'Treadmill (MAX)' : `Treadmill ($${formatNumber(millPrice(L))})`;
    this.place.mySpeedBoard?.redraw(speedBoard(L, max ? null : `$${formatNumber(millPrice(L))}`));
  }

  // running on the belt: Speed every quarter of a second (2x Training and VIP count), "+N Speed"
  // floating up every second
  millTrain(dt) {
    const pl = this.player, L = this.mill.level, th = millTheme(L);
    const mult = (this.meta.passes?.vip ? 1.5 : 1) * (this.boostOn('train2x') ? 2 : 1);
    this.millT = (this.millT || 0) + dt;
    this.millAcc = (this.millAcc || 0) + dt;
    if (this.millAcc < 0.25) return;
    this.millAcc -= 0.25;
    const gain = Math.max(1, Math.round(millGain(L) * mult / 4));
    this.stats.speed += gain;
    this.millShown = (this.millShown || 0) + gain;
    if (this.millT >= 1) {
      this.millT = 0;
      this.fx?.floatText(`+${formatNumber(this.millShown)} Speed`, pl.pos.clone().setY(pl.pos.y + 9), th.glow, 1 + 0.05 * L);
      this.millShown = 0;
      this.pushStats();
      this.saveSoon();
    }
  }

  upgradeMill(it) {
    if (it.plot !== MY_PLOT) { this.toast('That is not your plot!', '#ff6a6a'); return; }
    const L = this.mill.level;
    if (L >= TM_MAX) { this.toast('Your treadmill is at full power already!', '#ffe14a'); return; }
    const price = millPrice(L);
    if (this.stats.cash < price) { this.toast(`You need $${formatNumber(price)}!`, '#ff6a6a'); return; }
    this.stats.cash -= price;
    this.mill.upgrade();
    this.meta.mill = this.mill.level;
    this.audio?.upgrade();
    this.slamShake = Math.max(this.slamShake || 0, 0.7);   // (the thunder shakes the ground)
    const th = millTheme(this.mill.level);
    this.fx?.floatText('POWER UP!', new THREE.Vector3(this.mill.x, 18, this.mill.z), th.glow, 1.8);
    this.toast(`${th.name} Treadmill (Level ${this.mill.level})! +${formatNumber(millGain(this.mill.level))} Speed every second you run!`, th.glow);
    this.refreshMill();
    this.pushStats();
    this.saveSoon();
  }

  togglePlotMode() {
    this.plotMode = !this.plotMode;
    const c = this.cameraCtl;
    if (this.plotMode) {
      this.savedCam = { pitch: c.pitch, dist: c.targetDistance, yaw: c.yaw };
      c.pitch = 1.05;
      c.yaw = 0;
      c.targetDistance = 75;
    } else if (this.savedCam) {
      c.pitch = this.savedCam.pitch;
      c.targetDistance = this.savedCam.dist;
      c.yaw = this.savedCam.yaw;
    }
    this.ui.set({ plotMode: this.plotMode });
  }

  // ---------------------------------------------------------------- HUD helpers

  // the profile board over your gate: cash, earnings a second, frame level, characters
  updateProfileBoard() {
    if (!this.profileBoard) return;
    const def = FRAME_LEVELS[this.frame?.level || 0];
    this.profileBoard.update({
      cash: this.stats.cash,
      perSecond: this.perSec,
      frame: def.name,
      frameColor: def.glow,
      characters: this.frame ? this.frame.spots.filter((p) => p.hero).length : 0,
    });
  }

  pushStats(extra = null) {
    const s = this.stats;
    this.ui.set({ stats: { ...this.ui.get().stats, cash: s.cash, income: s.income, speed: s.speed, jump: this.meta?.jump || 0, perSec: this.meta ? this.perSec : undefined }, ...extra });
    this.updateProfileBoard();
  }

  toast(text, color = '#ffffff') {
    this.ui.set({ toast: { text, color, until: Date.now() + 2600, id: Math.random() } });
  }

  // The three leaderboards on the hub's east wall: likes their base got, time played and cash. Likes and
  // time come from the server (it counts them: see StartingPlaceRoom.js), cash also from everyone in the
  // room right now; each player once, with their best number. Offline: your own cash.
  refreshLeaderboard() {
    const boards = this.place.leaderboards || [];
    if (!boards.length) return;
    const me = { name: bloxity.displayName?.() || 'You', cash: Math.floor(this.stats.cash) };
    const players = [me];
    if (this.net?.online) {
      this.net.forEachOther((id, st) => {
        players.push({ name: st.name, cash: st.cash || 0 });
      });
    }
    for (const board of boards) {
      const key = board.key;
      const best = new Map();
      const add = (name, value) => { if (!name || !Number.isFinite(value)) return; if (!best.has(name) || best.get(name) < value) best.set(name, value); };
      if (this.net?.online) for (const r of this.net.top?.[key] || []) add(r.name, r.value);
      for (const p of players) add(p.name, p[key]);
      const rows = [...best].map(([name, value]) => ({ name, value })).sort((x, y) => y.value - x.value);
      board.setRows(rows.slice(0, 10));
    }
  }

  dispose() {
    this.disposed = true;
    this.saveNow?.();
    this.net?.leave();
    this.offNetAvatar?.();
    this.running = false;
    this.offUser?.();
    this.offAdBreak?.();
    this.offPlayerEvent?.();
    this.offChat?.();
    this.offAudioSettings?.();
    this.music?.stop();
    this.voice?.dispose();
    this.audio?.dispose?.();
    clearInterval(this.gemsTimer);
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    if (this.onUnload) {
      this.saveMeta();
      window.removeEventListener('beforeunload', this.onUnload);
      window.removeEventListener('pagehide', this.onBye);
      document.removeEventListener('visibilitychange', this.onHidden);
    }
    this.offInput?.();
    this.input?.dispose();
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
  }
}

// the big Shop, Base Skins, Quests, the HUD's buttons and trading (systems/ShopExtras.js)
Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(shopExtras));
// the Sun Spinner, the Admin Machine, crafting characters, the coil switch (systems/Machines.js)
Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(machines));
// buying with Gems (systems/GemStore.js)
Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(gemStore));
