// The in-game HUD over the hub, laid out like the reference video (see VidHud.jsx): the event
// feed and the goal at the top, Shop / Rebirth / Index on the left, the offers and Custom Jump on the right, the Jump
// switch, your cash, Speed and Jump at the bottom left, the bat in the middle, the coil's switch at the bottom right; your profile card at the top right; and the E prompt over things you can use,
// notices ("Night is here... eggs vanished!") and popups.

import { useEffect, useRef, useState } from 'react';
import { bloxity } from '../bloxity/bloxity.js';
import { useUi, uiStore } from './store.js';
import { formatNumber, EGG_TIERS } from '../shared/gameData.js';
import { EggArt, RebirthArt, ShoeArt } from './popupIcons.jsx';
import './hub.css';
import { GrowingPanel, FrameFullPopup, SellPopup, MoveRoomPopup } from './panels/Popups3D.jsx';
import { VidEggStand } from './vid/StallUI.jsx';
import { HudGoal, HudTimers, HudLeft, HudLower, HudRight, HudCorner, HudStats, HudHotbar } from './vid/VidHud.jsx';
import { WorldQuests, TradeAsk } from './vid/WorldPops.jsx';
import { WorldShop, WorldIndex, WorldRebirth, WorldTrade, DailyRewards, SetJump, dailyLeft } from './vid/PrimePops.jsx';
import { RaidShop, TrailShop, GradeShop, WinterShop, FuseMachine, World2Gate } from './vid/ShopPops.jsx';
import { isTouchDevice } from './MobileControls.jsx';
import { PET_EXTRAS, STORE_PASSES } from '../shared/storeCatalog.js';
import { JumpShop, CarryShop, CoilShop, BaseSkins, CraftBench, SellShop, SunSpinner, AdminMachine, CommunityPopup } from './vid/MachinePops.jsx';
import { InviteFriends } from './vid/InviteFriends.jsx';
import { VidPets, VidOffline } from './vid/VidUI.jsx';

const HATCH2X = PET_EXTRAS.find((x) => x.id === 'hatch2x'), SPEED2X = STORE_PASSES.find((p) => p.id === 'speed2x');

// The profile card, always at the top right: your Boxity picture and name (as a guest: the base
// character's picture and a random name), the connection (bars and ping) and the sound on / off.
function ProfileCard({ profile, perf, onMute }) {
  if (!profile) return null;
  const net = perf?.net || 'good';
  const bars = net === 'poor' || net === 'bad' ? 1 : net === 'fair' ? 2 : 3;
  return (
    <div className="hub-profile">
      <span className="hub-pfp">{profile.pfp ? <img src={profile.pfp} alt="" draggable={false} /> : <b>{(profile.name || '?')[0]}</b>}</span>
      <span className="hub-pname" title={profile.guest ? 'Playing as a guest' : profile.name}>{profile.name}</span>
      <span className={`hub-signal n${bars} ${net}`} title={`Connection: ${net}`}><i /><i /><i /><i /></span>
      <span className="hub-ping">{perf?.ping != null ? perf.ping : '…'}</span>
      <button type="button" className={`hub-mute${profile.muted ? ' off' : ''}`} onClick={(e) => { e.currentTarget.blur(); onMute(); }} aria-label={profile.muted ? 'Sound on' : 'Sound off'}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" />
          {profile.muted
            ? <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            : <path d="M15.5 8.5a5 5 0 010 7M18 6a8.5 8.5 0 010 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />}
        </svg>
      </button>
    </div>
  );
}

function useNow(active) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

function Popup({ kind, onClose }) {
  const titles = { shop: 'Shop', index: 'Index', rebirth: 'Rebirth', trails: 'Trails Shop', eggs: 'Eggs', pets: 'Pets', boosts: 'Boosts' };
  return (
    <div className="hub-modal-wrap" onPointerDown={onClose}>
      <div className={`hub-modal ${kind}`} onPointerDown={(e) => e.stopPropagation()}>
        <div className="hub-modal-head">
          <h2>{titles[kind] || kind}</h2>
          <button type="button" className="hub-x" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="hub-modal-body">
          {kind === 'index' || kind === 'eggs' ? (
            <div className="hub-grid">
              {EGG_TIERS.map((t) => (
                <div key={t.id} className="hub-card">
                  <EggArt color={t.color} spots={t.spots} size={54} />
                  <b style={{ color: t.color }}>{t.name}</b>
                  <small>${formatNumber(t.rate)}/s</small>
                </div>
              ))}
            </div>
          ) : kind === 'rebirth' ? (
            <div className="hub-center">
              <RebirthArt size={90} />
              <p>Rebirth to reset your cash and get a permanent <b className="green">x1.5 cash</b> boost!</p>
              <button type="button" className="hub-buy" disabled>Need $1M</button>
            </div>
          ) : (
            <div className="hub-grid">
              {(kind === 'trails'
                ? [['Rainbow Trail', '$5K', '#ff5bd8'], ['Fire Trail', '$25K', '#ff6a2a'], ['Lightning Trail', '$100K', '#4ad8ff'], ['Sakura Trail', '$500K', '#ff9ac8']]
                : [['Speed x2', '$2K', '#4ad8ff'], ['Luck Boost', '$10K', '#5dff4a'], ['Bigger Pen', '$1M', '#ffcf33'], ['VIP', 'R$ 99', '#ffd21f']]
              ).map(([n, p, c]) => (
                <div key={n} className="hub-card">
                  <i className="hub-swatch" style={{ background: c }} />
                  <b>{n}</b>
                  <button type="button" className="hub-buy">{p}</button>
                </div>
              ))}
            </div>
          )}
          <p className="hub-soon">Coming soon: buying is turned on once the server is live.</p>
        </div>
      </div>
    </div>
  );
}

export default function Hud({ onDrop }) {
  const ui = useUi();
  const now = useNow(ui.phase === 'playing');
  // Escape closes the open window; with none open it brings up Boxity's own menu
  useEffect(() => {
    const key = (e) => {
      if (e.key !== 'Escape' || uiStore.get().phase !== 'playing') return;
      if (uiStore.get().popup) uiStore.set({ popup: null });
      else bloxity.showMenu();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  // a window is open: the world behind it goes out of focus (on a phone the buttons make room)
  // (Set Jump leaves the world sharp, to see yourself in it)
  const pop = ui.phase === 'playing' ? ui.popup : null;
  useEffect(() => {
    const c = document.documentElement.classList;
    c.toggle('pop-open', !!pop); c.toggle('pop-blur', !!pop && pop !== 'v-setjump');
    return () => c.remove('pop-open', 'pop-blur');
  }, [pop]);
  // the Daily Rewards open by themselves when today's is waiting (once a visit, after the offline earnings)
  const greeted = useRef(false);
  // (a new player is shown round first: the tutorial leads to the spinner itself)
  const touring = ui.meta && (ui.meta.tut || 0) < 7;
  const greet = !touring && ui.phase === 'playing' && !!ui.meta && !ui.offline && !ui.popup && !greeted.current;
  useEffect(() => {
    if (!greet) return undefined;
    const t = setTimeout(() => { greeted.current = true; if (dailyLeft(uiStore.get().meta) <= 0) uiStore.set({ popup: 'v-daily' }); }, 1500);
    return () => clearTimeout(t);
  }, [greet]);
  if (ui.phase !== 'playing') return null;
  const { clock, prompt, notice, toast, feed = [], popup, plotMode, carried, training } = ui;
  const actions = uiStore.actions || {};
  const set = (p) => uiStore.set(p);
  const night = clock?.phase === 'night';

  const toastLine = toast && toast.until > now && <div key={toast.id} className="hub-toast" style={{ color: toast.color }}>{toast.text}</div>;

  return (
    <div className={`hub-hud ${clock?.phase || ''}`}>
      {/* a protector is chasing you: the screen's edges glow red, stronger the nearer it is */}
      <div className={`chase-vignette${ui.chase ? ' on' : ''}`} style={{ '--chase': ui.chase || 0 }} aria-hidden="true" />
      <div className="hub-top">
        <HudTimers />
        {toastLine}
        <div className="hub-feed">
          {feed.map((f) => (
            <div key={f.id} className="hub-feed-line">
              {f.parts.map(([t, c], i) => <span key={i} style={{ color: c }}>{t}</span>)}
            </div>
          ))}
        </div>
      </div>

      {/* laid out like the reference video: see VidHud.jsx */}
      <ProfileCard profile={ui.profile} perf={ui.perf} onMute={() => actions.toggleMute?.()} />
      <HudLeft />
      <HudLower />
      <HudRight />
      <HudStats />
      <HudCorner />
      <HudGoal guide={ui.guide} />
      <HudHotbar />

      {ui.showFps && ui.perf && <div className="hub-fps-touch">{ui.perf.fps} FPS</div>}

      {notice && notice.until > now && <div key={notice.id} className="hub-notice" style={{ color: notice.color }}>{notice.text}</div>}

      {carried > 0 && (
        <button type="button" className="hub-carry" onClick={onDrop}>Carrying a Lucky Block! Run home · {isTouchDevice() ? <b>tap to drop</b> : <><b>Q</b> drop</>}</button>
      )}

      {ui.nearHatch && !training && !ui.meta?.passes?.hatch2x && (
        <>
          <button type="button" className="hub-rainbow hatch" onClick={() => actions.storeBuy?.('petExtra', 'hatch2x')}>
            <b>2x Hatch</b><i className="hub-bang">!</i>
          </button>
          <span className="hub-only hatch">ONLY ${formatNumber(HATCH2X.cash)}</span>
        </>
      )}

      {prompt && !popup && (
        <div className="hub-prompt" style={{ left: prompt.x, top: prompt.y }}>
          {prompt.fill != null ? (
            <span className="hub-key hub-key-ring" style={{ '--fill': prompt.fill }}>
              <svg viewBox="0 0 44 44" aria-hidden="true">
                <circle cx="22" cy="22" r="19" className="track" />
                <circle cx="22" cy="22" r="19" className="bar" pathLength="1" style={{ strokeDashoffset: 1 - prompt.fill }} />
              </svg>
              <i>E</i>
            </span>
          ) : <span className="hub-key">{prompt.key || 'E'}</span>}
          <span className="hub-ptext"><small>{prompt.title}</small><b>{prompt.verb}</b></span>
        </div>
      )}

      {training && (
        <>
          <div className="hub-step">+{training.perStep}/step</div>
          {/* tap the shoe to train twice as fast for a moment */}
          <button type="button" className={`hub-tap${training.boost ? ' on' : ''}`} onClick={() => actions.tapTrain?.()} aria-label="Tap to train faster">
            <ShoeArt size={52} /><em>x2</em><small>TAP!</small>
          </button>
          {(training.pops || []).map((p) => (
            <span key={p.id} className="hub-steppop" style={{ left: `calc(50% + ${p.x}px)` }}><ShoeArt size={22} />+{p.n}</span>
          ))}
          <button type="button" className="hub-rainbow speed" onClick={() => actions.buyPass?.('speed2x')}>
            <b>2x Speed</b><i className="hub-bang">!</i>
          </button>
          <span className="hub-only speed">ONLY ${formatNumber(SPEED2X.cash)}</span>
          <button type="button" className="hub-stop" onClick={() => actions.stopTraining?.()}>STOP TRAINING</button>
        </>
      )}

      {ui.netDown && <div className="hub-netdown"><i className="hub-netdown-spin" />Reconnecting…</div>}
      {night && <div className="hub-night-vignette" />}
      {(popup === 'shop' || popup === 'boosts') && <WorldShop />}
      {(popup === 'v-index' || popup === 'index') && <WorldIndex />}
      {(popup === 'v-rebirth' || popup === 'rebirth') && <WorldRebirth />}
      {popup === 'base' && <BaseSkins />}
      {popup === 'quests' && <WorldQuests />}
      {popup === 'trade' && <WorldTrade />}
      {(popup === 'v-pets' || popup === 'pets') && <VidPets />}
      {popup === 'v-daily' && <DailyRewards />}
      {popup === 'v-setjump' && <SetJump />}
      {(popup === 'v-gearshop' || popup === 'v-gears') && <CoilShop />}
      {popup === 'v-spin' && <SunSpinner />}
      {popup === 'v-admin' && <AdminMachine />}
      {popup === 'v-upgrades' && <JumpShop />}
      {popup === 'v-raidshop' && <RaidShop />}
      {popup === 'v-winter' && <WinterShop />}
      {popup === 'v-carry' && <CarryShop />}
      {popup === 'v-grades' && <GradeShop />}
      {popup === 'v-craft' && <CraftBench />}
      {popup === 'v-world2' && <World2Gate />}
      {popup === 'v-sell' && <SellShop />}
      {popup === 'v-invite' && <InviteFriends />}
      {popup === 'eggs' && <GrowingPanel />}
      {popup === 'frameFull' && <FrameFullPopup />}
      {popup === 'moveRoom' && <MoveRoomPopup />}
      {popup === 'sellPets' && <SellPopup />}
      {popup === 'community' && <CommunityPopup />}
      {(popup === 'trails' || popup === 'v-trails') && <TrailShop />}
      {popup === 'v-fuse' && <FuseMachine />}
      <VidEggStand />
      {popup && !['shop', 'index', 'rebirth', 'eggs', 'pets', 'boosts', 'frameFull', 'moveRoom', 'sellPets', 'community', 'trails', 'v-index', 'v-rebirth', 'v-pets', 'v-daily', 'v-setjump', 'v-spin', 'v-admin', 'v-gearshop', 'v-upgrades', 'v-raidshop', 'v-winter', 'v-carry', 'v-grades', 'v-craft', 'v-world2', 'v-sell', 'v-invite', 'v-trails', 'v-gears', 'v-fuse', 'base', 'quests', 'trade'].includes(popup) && <Popup kind={popup} onClose={() => set({ popup: null })} />}
      <TradeAsk />
      <VidOffline />
    </div>
  );
}
