// The HUD, laid out like the reference video of 31 December (Screen Recording 2026-12-31 092323):
//
//   left          three square buttons, one under another: Shop, Rebirth (with how near you are) and Index
//                 (and a calendar while a daily reward is waiting)
//   bottom left   the Jump switch, your Cash, Speed and Jump, and Friends Boost with a green "+"
//   right         the Starter Pack, the Custom Jump box with its pencil, the next money multiplier, and an
//                 offer that changes every few seconds
//   bottom right  free x2 Money every now and then, and (once you own one) the button that turns your coil off and on
//   top middle    the goal in big white letters on a dark band
//   bottom middle the bat (1) and your coil (2)
//
// Everything costs dollars, the game's only money. The icons are in scpArt.jsx and icon3d.js. It reads the ui
// store and calls uiStore.actions (see Game). On touch screens the buttons, the bat and the coil stand in a row
// along the bottom, between the joystick and Jump, and your numbers in the top left corner (see fit.js).

import { heroPic } from '../../game/util/heroArt.js';
import { TIER_BY_ID } from '../../game/entities/RemotePlayer.js';
import { keyOfTier } from './HeroPic.jsx';
import { useEffect, useState } from 'react';
import { useUi, uiStore } from '../store.js';
import { formatNumber } from '../../shared/gameData.js';
import { BOOSTS, PACKS } from '../../shared/storeCatalog.js';
import { dealOf, passById, passPrice, WORLD_BLOCKS, CASH_BAGS, COLLECT_EVERY, rebirthSkipPrice, freeMoneyLeft } from '../../shared/worldCatalog.js';
import { rebirthNeed, rebirthMult, GEARS } from '../../shared/shopCatalog.js';
import { foundCount } from '../../game/systems/ShopExtras.js';
import { icon3d } from '../../game/util/icon3d.js';
import { Icon3D } from './Icon3D.jsx';
import { isOn } from './VidUI.jsx';
import { dailyLeft } from './PrimePops.jsx';
import './vhud.css';
import './stallpop.css';

const act = () => uiStore.actions || {};
const fmt = formatNumber;
const open = (popup, extra = {}) => uiStore.set({ popup, ...extra });
// (a button lets go of the keyboard once pressed: Space is Jump, not another press)
const press = (fn) => (e) => { e.currentTarget.blur(); fn(); };

function useTurn(ms) {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((n) => n + 1), ms); return () => clearInterval(t); }, [ms]);
  return i;
}

// ---------------------------------------------------------------- bottom middle: the goal

export function HudGoal({ guide }) {
  const short = guide?.short || 'Grab a Lucky Block!';
  return (
    <div className="vh-goal">
      <div className="vh-band"><span className="vh-big kt" key={short}>{short}</span></div>
      {guide?.text && (
        <div className="vh-how">{guide.of ? <b>{guide.step}/{guide.of}</b> : null}<span>{guide.text}</span></div>
      )}
      {guide?.bar != null && <div className="vh-prog" aria-hidden="true"><i style={{ transform: `scaleX(${guide.bar})` }} /></div>}
    </div>
  );
}

// the running boosts and their time left
const BOOST_ICON = { luck2x: 'potion', cash2x: 'cash', train2x: 'bolt', carpet: 'carpet', invis: 'ghost' };
export function HudTimers() {
  const { meta } = useUi();
  const active = BOOSTS.filter((b) => isOn(meta, b.id));
  const [, tick] = useState(0);
  useEffect(() => { if (!active.length) return undefined; const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, [active.length]);
  if (!active.length) return null;
  return (
    <div className="vh-timers">{active.map((b) => {
      const left = Math.max(0, Math.ceil(((meta.boosts[b.id] || 0) - Date.now()) / 1000));
      return (
        <div key={b.id} className={`vh-timer ${b.theme}`}>
          <Icon3D name={BOOST_ICON[b.id]} size={30} />
          <span>{b.name}</span>
          <b>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b>
        </div>
      );
    })}</div>
  );
}

// ---------------------------------------------------------------- left

// your coil: the one from the Gear Shop you wear, else the shop's Bouncy Coil
const coilOf = (meta) => { const g = meta?.gears?.[meta?.gear] ? GEARS.find((x) => x.id === meta.gear) : null; return g || meta?.passes?.coil ? { icon: g ? `coil-${g.id}` : 'purplecoil', on: !meta.coilOff } : null; };

export function HudLeft() {
  const { meta, stats, bat } = useUi();
  useTurn(1000);
  const toClaim = Object.keys(meta?.discovered || {}).filter((k) => !meta?.claimed?.[k]).length;
  const indexNew = toClaim || (meta && foundCount(meta) >= ((meta.collected || 0) + 1) * COLLECT_EVERY ? 1 : 0);
  const near = Math.min(1, (stats?.jump || 0) / rebirthNeed(meta?.rebirths || 0)), coil = coilOf(meta);
  return (
    <div className="hub-left vh-left">
      <div className="vh-tiles">
        <button type="button" className="vh-tile shop" onClick={press(() => open('shop'))}>
          <i className="vh-shine" /><Icon3D name="basket" size={70} /><span className="kt">Shop</span>
        </button>
        <button type="button" className={`vh-tile rebirth${near >= 1 ? ' ready' : ''}`} onClick={press(() => open('v-rebirth'))}>
          <Icon3D name="turn" size={60} /><b className="kt">{Math.floor(near * 100)}%</b><span className="kt">Rebirth</span>
        </button>
        <button type="button" className="vh-tile index" onClick={press(() => open('v-index'))}>
          <Icon3D name="book" size={66} /><span className="kt">Index</span>
          {indexNew ? <em className="vh-badge kt">{indexNew}</em> : null}
        </button>
        {/* (only where the buttons stand in one row along the bottom: the bat and the coil are its last ones) */}
        <button type="button" className={`vh-tile bat${bat ? ' on' : ''}`} aria-pressed={!!bat} onClick={press(() => act().toggleBat?.())}>
          <Icon3D name="bat" size={66} /><span className="kt">Bat</span>
        </button>
        {coil && (
          <button type="button" className={`vh-tile coil${coil.on ? ' on' : ''}`} aria-pressed={coil.on} onClick={press(() => act().toggleCoil?.())}>
            <Icon3D name={coil.icon} size={64} /><span className="kt">{coil.on ? 'ON' : 'OFF'}</span>
          </button>
        )}
      </div>
      {/* (only while a daily reward is waiting) */}
      {meta && dailyLeft(meta) <= 0 && <button type="button" className="vh-daily" onClick={press(() => open('v-daily'))} aria-label="Daily Rewards"><Icon3D name="calendar" size={62} /><em className="vh-badge kt">!</em></button>}
    </div>
  );
}

// ---------------------------------------------------------------- bottom left

// your Cash, Speed and Jump (at the bottom left; on touch screens in the top left corner: the thumbs have the bottom)
function Numbers() {
  const { stats, tick } = useUi();
  return (
    <>
      <div className="money" aria-label="Your Cash"><Icon3D name="brick" size={44} /><b className="kt">${fmt(stats?.cash || 0)}</b>{tick?.cash > 0 && <em className="kt" key={tick.n}>+${fmt(tick.cash)}</em>}</div>
      <div className="speed" aria-label="Your Speed"><Icon3D name="bolt" size={42} /><b className="kt">{fmt(Math.floor(stats?.speed || 0))}</b><small className="kt">Speed</small></div>
      <div className="jump" aria-label="Your Jump"><Icon3D name="littleman" size={42} /><b className="kt">{fmt(Math.floor(stats?.jump || 0))}</b><small className="kt">Jump</small></div>
    </>
  );
}
export const HudStats = () => <div className="vh-stats"><Numbers /></div>;

export function HudLower() {
  const { meta, boosts } = useUi();
  const on = !meta?.jumpBoostOff;
  return (
    <div className="vh-lower">
      <button type="button" className={`vh-switch${on ? ' on' : ''}`} role="switch" aria-checked={on} aria-label="Jump boost" onClick={press(() => act().toggleJumpBoost?.())}>
        <span className="kt">Jump: <b>{on ? 'ON' : 'OFF'}</b></span>
        <i><u /></i>
      </button>
      <div className="vh-nums"><Numbers /></div>
      <button type="button" className="vh-friends" onClick={press(() => open('v-invite'))}>
        <span className="kt">Friends Boost: +{boosts?.friend || 0}%</span>
        <i className="kt" aria-hidden="true">+</i>
      </button>
    </div>
  );
}

// ---------------------------------------------------------------- right

// what the turning offer shows: [picture, name, where in the shop, tag, price]
const STARTER = PACKS.find((p) => p.id === 'starter'), PRO = PACKS.find((p) => p.id === 'pro');
const BEST = WORLD_BLOCKS.find((b) => b.id === 'primordial'), BAG = CASH_BAGS.find((b) => b.id === 'b100k');
const PASS_OFFERS = [['coil', 'purplecoil', 'Bouncy Coil'], ['money2x', 'greensafe', 'x2 Money'], ['collectAll', 'magnet', 'Auto Collect'], ['vip', 'vip', 'V.I.P', 'OP!']];

function Offer() {
  const { meta } = useUi();
  const turn = useTurn(6000);
  useEffect(() => {
    [`block-${BEST.id}`, ...WORLD_BLOCKS.filter((b) => b.small).map((b) => `block-${b.id}`)].forEach(icon3d);   // (drawn before their turn comes)
    // (and a little later the monsters at the top of the shop, so they are there when it opens)
    const t = setTimeout(() => [STARTER.hero, PRO.hero].forEach((id) => heroPic(keyOfTier(TIER_BY_ID.get(id)))), 6000);
    return () => clearTimeout(t);
  }, []);
  const passes = meta?.passes || {}, deal = dealOf(passes), stock = (meta?.stock?.[BAG.id] || 0) - Date.now();
  const pass = ([id, icon, name, top]) => !passes[id] && { id, icon, tab: deal === id ? 'deal' : id === 'coil' ? 'more' : 'passes', top: deal === id ? '50% OFF!' : top, name, cash: passPrice(passById(id), passes) };
  const [coil, money, auto, vip] = PASS_OFFERS.map(pass);
  const list = [coil, money, auto, { id: BEST.id, icon: `block-${BEST.id}`, tab: 'blocks', top: 'OP!', name: `${BEST.name} Lucky Block`, cash: BEST.buys[0].cash },
    stock <= 0 && { id: BAG.id, icon: BAG.art, tab: 'cash', name: `$${BAG.add.toLocaleString('en-US')} Cash`, cash: BAG.cash }, vip].filter(Boolean);
  const o = list[turn % list.length];
  return (
    <button type="button" key={o.id} className="vh-offer" onClick={press(() => open('shop', { shopTab: o.tab }))}>
      <Icon3D name={o.icon} size={118} />
      {o.top && <b className="vh-cheap kt">{o.top}</b>}
      <span className="vh-name kt" style={{ fontSize: o.name.length > 16 ? 17 : 22 }}>{o.name}</span>
      <span className="vh-price kt">${fmt(o.cash)}</span>
    </button>
  );
}

export function HudRight() {
  const { meta, stats } = useUi();
  const jump = stats?.jump || 0, use = meta?.jumpSet ?? 1, bought = meta?.bought || {};
  const pack = [STARTER, PRO].find((p) => !bought[p.id]), n = meta?.rebirths || 0, by = meta?.passes?.rebirth2x ? 2 : 1;
  return (
    <div className="hub-right vh-right">
      {pack && (
        <button type="button" className="vh-pack" onClick={press(() => open('shop', { shopTab: 'starter' }))}>
          <Icon3D name="starter" size={92} /><s className="kt">${fmt(pack.was)}</s>
          <span className="vh-name kt">{pack.name}</span><span className="vh-price kt">${fmt(pack.cash)}</span>
        </button>
      )}
      <button type="button" className="vh-custom" onClick={press(() => open('v-setjump'))} aria-label="Set your Jump">
        <span className="kt cap">Custom Jump:</span>
        <b className="kt">{fmt(Math.round(jump * use))}</b>
        <Icon3D name="pencil" size={56} className="pen" />
        <span className="kt max">Max: {fmt(jump)}<Icon3D name="littleman" size={34} /></span>
      </button>
      {/* (the next rebirth's multiplier: its window asks before anything is paid) */}
      <button type="button" className="vh-money" onClick={press(() => open('v-rebirth'))}>
        <Icon3D name="brick" size={96} /><b className="kt">{rebirthMult((n + 1) * by)}x Money</b><span className="kt">ONLY ${fmt(rebirthSkipPrice(n))}</span>
      </button>
      <Offer />
    </div>
  );
}

// ---------------------------------------------------------------- bottom right

export function HudCorner() {
  const { meta } = useUi();
  useTurn(1000);
  if (!meta) return null;
  const left = Math.ceil(freeMoneyLeft(meta) / 1000), coil = coilOf(meta);
  return (
    <div className="vh-corner">
      <button type="button" className={`vh-ctile free${left > 0 ? '' : ' ready'}`} onClick={press(() => act().storeBuy?.('freeMoney'))} aria-label="Free x2 Money for 5 minutes">
        <Icon3D name="brick" size={58} />{left > 0 ? null : <em className="kt">x2 Money</em>}<span className="kt">{left > 0 ? `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}` : 'FREE!'}</span>
      </button>
      {/* (only once you own a coil: switches it off and on) */}
      {coil && (
        <button type="button" className={`vh-ctile coil${coil.on ? ' on' : ''}`} aria-pressed={coil.on} onClick={press(() => act().toggleCoil?.())}>
          <Icon3D name={coil.icon} size={56} /><em className="kt">Coil: <b>{coil.on ? 'ON' : 'OFF'}</b></em><span className="kt">{coil.on ? 'Disable' : 'Enable'}</span>
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- bottom middle

export function HudHotbar() {
  const { bat, meta } = useUi(), coil = coilOf(meta);
  return (
    <div className="vh-hotbar">
      <button type="button" className={`vh-slot${bat ? ' active' : ''}`} aria-pressed={!!bat} onClick={press(() => act().toggleBat?.())}>
        <i>1</i><Icon3D name="bat" size={40} /><span>Bat</span>
      </button>
      {coil && (
        <button type="button" className={`vh-slot${coil.on ? ' active' : ''}`} aria-pressed={coil.on} aria-label="Coil" onClick={press(() => act().toggleCoil?.())}>
          <i>2</i><Icon3D name={coil.icon} size={44} className="mid" />
        </button>
      )}
    </div>
  );
}
