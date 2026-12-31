// The popups of the hub's stalls (like the reference video): walk up to a stall and its window opens.
//
//   Gears          blue bar: the coils, each one more Speed (+20% .. +100%), bought with cash
//   Trails         orange bar: the trails, each one more Jump XP every bounce (x2 .. x25)
//   Fuse Machine   pink bar: put in 3 of the same pet, get one with the next mutation (Golden,
//                  Diamond, Ruby, Neon, Peppermint, Galaxy), which earns much more
//   Egg stand      a panel floating by the big eggs: the odds and E / R / T to buy x1 / x3 / x10
//
// Everything is bought with your cash. They read the ui store and call uiStore.actions (see Game).

import { useMemo, useState } from 'react';
import { useUi, uiStore } from '../store.js';
import { formatNumber } from '../../shared/gameData.js';
import { GEARS } from '../../shared/shopCatalog.js';
import { PET_EGGS } from '../../shared/storeCatalog.js';
import { STAGE_TIERS, characterFor } from '../../game/entities/Heroes.js';
import { CharacterArt } from '../panels/art.jsx';
import { CashIcon } from './art.jsx';

const act = () => uiStore.actions || {};
const fmt = formatNumber;
const close = () => uiStore.set({ popup: null });
let uid = 0;

// ---------------------------------------------------------------- 3D art

// a round badge with a coil spring in it (the Gears shop): a glossy rim, a sunburst, a shaded spring
export function CoilBadge({ color = '#2a7aff', size = 120 }) {
  const id = useMemo(() => `cb${++uid}`, []);
  return (
    <svg width={size} height={size} viewBox="0 0 120 120">
      <defs>
        <radialGradient id={`${id}b`} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="0.35" stopColor={color} />
          <stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </radialGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0a1430" />
          <stop offset="0.45" stopColor={color} />
          <stop offset="0.6" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#0a1430" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="62" r="54" fill="#000" opacity="0.35" />
      <circle cx="60" cy="58" r="54" fill="#111016" />
      <circle cx="60" cy="58" r="49" fill={color} />
      <circle cx="60" cy="58" r="49" fill={`url(#${id}b)`} />
      {/* the sunburst */}
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={`M60 58 L${60 + 48 * Math.cos((i * 30 - 6) * Math.PI / 180)} ${58 + 48 * Math.sin((i * 30 - 6) * Math.PI / 180)} L${60 + 48 * Math.cos((i * 30 + 6) * Math.PI / 180)} ${58 + 48 * Math.sin((i * 30 + 6) * Math.PI / 180)}Z`} fill="#fff" opacity="0.1" />
      ))}
      {/* the spring: five slanted rings */}
      <g transform="rotate(-20 60 58)">
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <ellipse cx="60" cy={34 + i * 12} rx="22" ry="7" fill="none" stroke="#111016" strokeWidth="9" />
            <ellipse cx="60" cy={34 + i * 12} rx="22" ry="7" fill="none" stroke={`url(#${id}c)`} strokeWidth="5" />
          </g>
        ))}
      </g>
      <ellipse cx="44" cy="26" rx="18" ry="8" fill="#fff" opacity="0.28" transform="rotate(-25 44 26)" />
    </svg>
  );
}

// ---------------------------------------------------------------- bits

function Win({ title, theme, icon, className = '', children }) {
  return (
    <div className="v-wrap" onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className={`v-win v-stall ${className}`}>
        <div className={`v-bar ${theme}`}>
          {icon && <span className="v-bar-ico">{icon}</span>}
          <h2 className="vs">{title}</h2>
          <button type="button" className="v-x" onClick={close} aria-label="Close"><span className="vs">X</span></button>
        </div>
        <div className="v-body">{children}</div>
      </div>
    </div>
  );
}

// the long lime price button of the stall lists ("$15,000"); grey when you have too little
function BigBuy({ cash, state, onClick }) {
  const ui = useUi();
  if (state === 'on') return <button type="button" className="v-bigbuy on" disabled><b className="vs">Equipped</b></button>;
  if (state === 'owned') return <button type="button" className="v-bigbuy owned" onClick={onClick}><b className="vs">Equip</b></button>;
  const short = (ui.stats?.cash || 0) < cash;
  return (
    <button type="button" className={`v-bigbuy${short ? ' short' : ''}`} onClick={onClick}>
      <b className="vs">${cash >= 1e6 ? fmt(cash) : cash.toLocaleString('en-US')}</b>
    </button>
  );
}

// ---------------------------------------------------------------- Gears

export function VidGears() {
  const { meta } = useUi();
  const owned = meta?.gears || {};
  const on = meta?.gear;
  return (
    <Win title="Gears" theme="sky" icon={<CoilBadge color="#2a8aff" size={76} />} className="v-list">
      <div className="v-list-scroll">
        {GEARS.map((g) => (
          <div key={g.id} className="v-lrow">
            <CoilBadge color={g.color} size={112} />
            <div className="v-lrow-txt">
              <b className="vs">{g.name}</b>
              <span className="vs dim">+{g.pct}% Speed</span>
            </div>
            <BigBuy cash={g.cash} state={on === g.id ? 'on' : owned[g.id] ? 'owned' : null}
              onClick={() => (owned[g.id] ? act().equipGear?.(g.id) : act().buyGear?.(g.id))} />
          </div>
        ))}
      </div>
    </Win>
  );
}

// ---------------------------------------------------------------- the egg stand panel

function oddsOf(stages) {
  const tiers = stages.flatMap((s) => STAGE_TIERS[s] || []);
  const seen = new Set();
  const list = tiers.filter((t) => !seen.has(t.id) && seen.add(t.id));
  const total = list.reduce((a, t) => a + (t.weight || 1), 0);
  return list.map((t) => ({ t, pct: ((t.weight || 1) / total) * 100, spec: characterFor(t).spec })).sort((a, b) => b.pct - a.pct).slice(0, 5);
}
const pctText = (p) => (p >= 10 ? `${Math.round(p)}%` : p >= 1 ? `${+p.toFixed(1)}%` : `${+p.toFixed(2)}%`);
const KEYS = [['E', 'lime'], ['R', 'gold'], ['T', 'violet']];

// floats by the egg you are standing at (the game puts its place on screen in eggStand)
export function VidEggStand() {
  const { eggStand, popup, stats } = useUi();
  const egg = PET_EGGS.find((e) => e.id === eggStand?.id);
  const odds = useMemo(() => (egg ? oddsOf(egg.stages) : []), [egg]);
  if (!egg || popup) return null;
  return (
    <div className="v-stand" style={{ left: eggStand.x, top: eggStand.y }}>
      <h3 className="vs v-stand-h">{egg.name}</h3>
      <div className={`v-stand-odds ${egg.theme}`}>
        {odds.map(({ t, pct, spec }) => (
          <div key={t.id} className="v-stand-odd">
            <i className="vs">+${fmt(t.rate || 1)}/s</i>
            <CharacterArt spec={spec} size={54} />
            <b className="vs">{pctText(pct)}</b>
          </div>
        ))}
      </div>
      <div className="v-stand-keys">
        {egg.buys.map((b, i) => (
          <button type="button" key={b.n} className={`v-stand-key ${KEYS[i][1]}${(stats?.cash || 0) < b.cash ? ' short' : ''}`} onClick={() => act().storeBuy?.('petEgg', egg.id, b.n)}>
            <b className="vs">{KEYS[i][0]}</b>
            <span className="vs">x{b.n}</span>
            <small className="vs"><CashIcon size={16} />${fmt(b.cash)}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
