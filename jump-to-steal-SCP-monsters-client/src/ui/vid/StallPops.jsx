// The starting place's stall popups, built like the reference screenshots: a thick black window, a
// coloured studded title bar (its icon popping out, a green "+" and your cash on the right, a pink X)
// and studded rows.
//
//   Gear Shop    (red)    the coils: icon tile, name, "Gain +X% Speed!", cash and Gems prices; owned
//                         ones: Equip / Equipped and a red Sell (half the cash back). Wearing a coil a
//                         jump bounces on by itself: Stop Bounce on its row turns that off
//   Upgrades     (green)  +10 / +50 / +100 Jump (now -> after) and a blue +Speed row
//   Raid Shop    (crimson) boxes, Speed and boosts for the Raid Coins found in World 2
//   Winter Shop  (ice)    Winter Gift Lucky Blocks and the Ice Skates
//   Carry Shop   (orange) run faster with a box over your head, a level at a time
//   Sell Heroes  (yellow) your heroes in a pale studded grid (their 3D pictures), tap to pick,
//                         "Sell Inventory Worth" and Sell All / Sell (n)
//
// They read the ui store and call uiStore.actions (Game).

import { useState } from 'react';
import { useUi, uiStore } from '../store.js';
import { formatNumber } from '../../shared/gameData.js';
import { GEARS, GEAR_SELL, COIL_BOUNCES, JUMP_UPS, JUMP_MAX, jumpUpPrice, SPEED_UP_GEMS, speedUpAdd, speedUpPrice, UP_BULK, jumpBulkPrice, speedBulk, GEM_BUTTONS } from '../../shared/shopCatalog.js';
import { ROSTER } from '../../game/entities/Heroes.js';
import { GemCoin, CashIcon } from './art.jsx';
import { CoilBadge } from './StallUI.jsx';
import { HeroPic } from './HeroPic.jsx';
import './heropop.css';
import './stallpop.css';

const act = () => uiStore.actions || {};
const fmt = formatNumber;
const close = () => uiStore.set({ popup: null });

// ---------------------------------------------------------------- art

// a chunky sneaker (the Upgrades stall)
export function SneakerArt({ size = 96, color = '#ff4a5a', sole = '#ffffff' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={`sk${color.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" /><stop offset="0.35" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      <g stroke="#111016" strokeWidth="4" strokeLinejoin="round">
        <path d="M10 62 C10 48 16 40 26 36 L40 28 C46 24 52 26 54 32 L58 44 C66 46 80 48 88 56 C94 62 92 70 86 72 L16 72 C12 72 10 68 10 62 Z" fill={color} />
        <path d="M10 62 C10 48 16 40 26 36 L40 28 C46 24 52 26 54 32 L58 44 C66 46 80 48 88 56 C94 62 92 70 86 72 L16 72 C12 72 10 68 10 62 Z" fill={`url(#sk${color.slice(1)})`} />
        <path d="M8 70 L92 70 C94 76 90 82 84 82 L14 82 C9 82 7 76 8 70 Z" fill={sole} />
        <path d="M34 40 L44 50 M40 35 L50 45 M46 31 L54 40" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M60 58 C68 56 76 58 82 62" fill="none" stroke="#ffd23a" strokeWidth="4" strokeLinecap="round" />
      </g>
      <path d="M14 76 L86 76" stroke="#c8ccd8" strokeWidth="2" strokeDasharray="5 4" />
    </svg>
  );
}

// a backpack (the Gear Shop's bar)
function BackpackArt({ size = 82 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <g stroke="#111016" strokeWidth="4" strokeLinejoin="round">
        <path d="M34 22 C34 10 66 10 66 22" fill="none" strokeWidth="7" />
        <rect x="18" y="20" width="64" height="72" rx="18" fill="#3a8aff" />
        <path d="M18 40 C18 28 82 28 82 40" fill="#5aa8ff" />
        <rect x="28" y="52" width="44" height="30" rx="8" fill="#ffd23a" />
        <path d="M28 64 L72 64" />
        <circle cx="50" cy="64" r="4" fill="#fff" />
      </g>
      <path d="M26 30 C34 24 46 24 54 26" stroke="#fff" strokeOpacity="0.6" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

// a money bag (the Sell Heroes bar)
function MoneyBagArt({ size = 82 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <g stroke="#111016" strokeWidth="4" strokeLinejoin="round">
        <path d="M38 14 L62 14 L56 30 L44 30 Z" fill="#3ac84a" />
        <path d="M44 30 C20 40 12 62 16 76 C20 90 80 90 84 76 C88 62 80 40 56 30 Z" fill="#4ad85a" />
        <path d="M40 30 L60 30" strokeWidth="6" stroke="#8a5a1a" />
      </g>
      <text x="50" y="76" textAnchor="middle" fontSize="38" fontWeight="900" fontFamily="Fredoka, sans-serif" fill="#fff" stroke="#111016" strokeWidth="3.5" paintOrder="stroke">$</text>
      <path d="M26 54 C28 46 34 40 40 38" stroke="#fff" strokeOpacity="0.55" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

// ---------------------------------------------------------------- bits

// the window: bar (icon, title, green +, cash box, X) and its body; a caption over it
function StallWin({ title, theme, icon, caption, className = '', children, foot }) {
  const { stats } = useUi();
  return (
    <div className="v-wrap np-wrap" onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className={`v-win np-win sp-win ${className}`}>
        {caption && <p className="sp-caption vs">{caption}</p>}
        <div className={`np-bar sp-bar ${theme}`}>
          <span className="np-bar-ico">{icon}</span>
          <h2 className="vs">{title}</h2>
          <div className="sp-money">
            <button type="button" className="sp-plus" onClick={() => uiStore.set({ popup: 'shop' })} aria-label="Get more cash"><span className="vs">+</span></button>
            <span className="sp-cash"><CashIcon size={34} /><b className="vs">${fmt(Math.floor(stats?.cash || 0))}</b></span>
          </div>
          <button type="button" className="np-x" onClick={close} aria-label="Close"><span className="vs">X</span></button>
        </div>
        <div className={`v-body np-body sp-body ${theme}`}>
          <div className="v-scroll sp-scroll">{children}</div>
          {foot}
        </div>
      </div>
    </div>
  );
}

// a studded price button: green (cash), gold or orange (Gems)
function Buy({ cash, gems, tone, onClick, extra, disabled }) {
  const { stats } = useUi();
  const short = cash != null && (stats?.cash || 0) < cash;
  return (
    <button type="button" className={`sp-buy ${tone || (gems != null ? 'gold' : 'green')}${short ? ' short' : ''}`} onClick={onClick} disabled={disabled}>
      {gems != null ? <GemCoin size={30} /> : <CashIcon size={30} />}
      <b className="vs">{gems != null ? fmt(gems) : `$${fmt(cash)}`}</b>
      {extra && <em className="vs">{extra}</em>}
    </button>
  );
}

// ---------------------------------------------------------------- Gear Shop

export function GearShopPop() {
  const { meta } = useUi();
  const owned = meta?.gears || {}, off = !!meta?.bounceOff;
  return (
    <StallWin title="Gear Shop" theme="red" icon={<BackpackArt />} className="sp-gears">
      {GEARS.map((g) => {
        const has = !!owned[g.id], on = has && meta?.gear === g.id;
        return (
          <div key={g.id} className={`sp-row orange${on ? ' on' : ''}`}>
            <span className="sp-tile" style={{ '--c': g.color }}><CoilBadge color={g.color} size={104} /></span>
            <div className="sp-info">
              <b className="sp-name vs">{g.name}</b>
              <span className="sp-sub">Gain +{g.pct}% Speed!</span>
              <span className="sp-stat vs">+{g.pct}% Speed <i>· Auto Bounce {on && off ? 'OFF' : `x${COIL_BOUNCES}`}</i></span>
            </div>
            <div className="sp-acts">
              {has ? (
                <>
                  <button type="button" className={`sp-buy ${on ? 'grey' : 'blue'}`} disabled={on} onClick={() => act().equipGear?.(g.id)}><b className="vs">{on ? 'Equipped' : 'Equip'}</b></button>
                  <button type="button" className="sp-buy red" onClick={() => act().sellGear?.(g.id)}>
                    <b className="vs">Sell</b><em className="vs">${fmt(Math.round(g.cash * GEAR_SELL))}</em>
                  </button>
                  {/* (the coil you wear: its bounces after every jump, off or on again) */}
                  {on && <button type="button" className={`sp-buy sp-bounce ${off ? 'green' : 'violet'}`} onClick={() => act().toggleBounce?.()}><b className="vs">{off ? 'Bounce Again' : 'Stop Bounce'}</b></button>}
                </>
              ) : (
                <>
                  <Buy cash={g.cash} onClick={() => act().buyGear?.(g.id)} />
                  {GEM_BUTTONS && <Buy gems={g.gems} onClick={() => act().buyGear?.(g.id, true)} />}
                </>
              )}
            </div>
          </div>
        );
      })}
    </StallWin>
  );
}

// ---------------------------------------------------------------- Upgrades

export function UpgradesPop() {
  const { meta, stats } = useUi();
  const jump = meta?.jump || 0, speed = Math.floor(stats?.speed || 0);
  const max = jump >= JUMP_MAX;
  const add = speedUpAdd(speed);
  return (
    <StallWin title="Upgrades" theme="green" icon={<SneakerArt size={86} />} className="sp-ups">
      {JUMP_UPS.map((u, i) => (
        <div key={u.id} className="sp-row lime">
          <span className="sp-tile lime"><SneakerArt size={96} color={['#ff4a5a', '#2a8aff', '#ffb020'][i]} /></span>
          <div className="sp-info">
            <b className="sp-name vs">+{u.add} Jump</b>
            <span className="sp-from vs">{fmt(jump)} <i>➜</i> <b>{max ? 'MAX' : fmt(Math.min(JUMP_MAX, jump + u.add))}</b></span>
          </div>
          <div className="sp-acts">
            {max ? <button type="button" className="sp-buy grey" disabled><b className="vs">MAX</b></button> : (
              <>
                <Buy cash={jumpUpPrice(jump, u.add)} onClick={() => act().buyUpgrade?.(u.id)} />
                <Buy cash={jumpBulkPrice(jump, u.add)} tone="orange" extra={`x${UP_BULK}`} onClick={() => act().buyUpgrade?.(u.id, false, UP_BULK)} />
                {GEM_BUTTONS && <Buy gems={u.gems} extra={`+${u.add}`} onClick={() => act().buyUpgrade?.(u.id, true)} />}
              </>
            )}
          </div>
        </div>
      ))}
      <div className="sp-row blue">
        <span className="sp-tile blue"><span className="sp-bolt vs">⚡</span></span>
        <div className="sp-info">
          <b className="sp-name vs">+{fmt(add)} Speed</b>
          <span className="sp-from vs">{fmt(speed)} <i>➜</i> <b>{fmt(speed + add)}</b></span>
        </div>
        <div className="sp-acts">
          <Buy cash={speedUpPrice(speed)} onClick={() => act().buyUpgrade?.('speed')} />
          <Buy cash={speedBulk(speed).price} tone="orange" extra={`x${UP_BULK}`} onClick={() => act().buyUpgrade?.('speed', false, UP_BULK)} />
          {GEM_BUTTONS && <Buy gems={SPEED_UP_GEMS} extra={`+${fmt(add)}`} onClick={() => act().buyUpgrade?.('speed', true)} />}
        </div>
      </div>
    </StallWin>
  );
}

// ---------------------------------------------------------------- Sell Heroes

// the picture key of a hero in your frame (by its roster entry)
function keyOfSpec(spec) {
  for (const s of Object.keys(ROSTER)) {
    const i = ROSTER[s]?.findIndex?.((x) => x === spec || x.name === spec?.name) ?? -1;
    if (i >= 0) return `char:${s}:${i}`;
  }
  return 'char:1:0';
}

export function SellHeroesPop() {
  const { crew = [] } = useUi();
  const [picked, setPicked] = useState(() => new Set());
  const live = crew.filter((c) => picked.has(c.id)).map((c) => c.id);
  const worth = crew.reduce((a, c) => a + (c.value || 0), 0);
  const pickedWorth = crew.filter((c) => picked.has(c.id)).reduce((a, c) => a + (c.value || 0), 0);
  const toggle = (id) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const sell = (ids) => { if (ids.length) { act().sellItems?.(ids, []); setPicked(new Set()); } };
  const foot = (
    <div className="sp-foot">
      <span className="sp-worth vs">{live.length ? 'Selected Worth:' : 'Sell Inventory Worth:'} <b>${fmt(live.length ? pickedWorth : worth)}</b></span>
      {live.length > 0 && <button type="button" className="sp-buy blue" onClick={() => setPicked(new Set())}><b className="vs">Clear</b></button>}
      <button type="button" className="sp-buy green big" disabled={!crew.length} onClick={() => sell(live.length ? live : crew.map((c) => c.id))}>
        <b className="vs">{live.length ? `Sell (${live.length})` : 'Sell All'}</b>
      </button>
    </div>
  );
  return (
    <StallWin title="SCP Market" theme="yellow" icon={<MoneyBagArt />} caption="Sell your characters for cash!" className="sp-sell" foot={foot}>
      <div className="sp-grid">
        {!crew.length && <p className="sp-empty vs">No characters to sell yet: steal some from the track!</p>}
        {crew.map((c) => (
          <button type="button" key={c.id} className={`sp-hero${picked.has(c.id) ? ' on' : ''}`} onClick={() => toggle(c.id)}>
            <HeroPic k={keyOfSpec(c.spec)} view="bust" size={96} />
            <b className="vs">{c.name}</b>
            <span className="sp-rate vs">${fmt(c.rate)}/s</span>
            <span className="sp-val vs">${fmt(c.value)}</span>
            {picked.has(c.id) && <i className="sp-tick">✓</i>}
          </button>
        ))}
      </div>
    </StallWin>
  );
}
