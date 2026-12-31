// The Daily Rewards window, seven days: six cards and a tall rainbow Day 7 with its hero (the other big
// windows are in PrimePops.jsx and WorldPops.jsx). It reads the ui store and calls uiStore.actions (Game).

import { useEffect, useState } from 'react';
import { useUi, uiStore } from '../store.js';
import { formatNumber } from '../../shared/gameData.js';
import { DAILY, DAILY_EVERY } from '../../shared/storeCatalog.js';
import { STAGE_TIERS, ROSTER } from '../../game/entities/Heroes.js';
import { Rays } from './popArt.jsx';
import { HeroPic, keyOfTier } from './HeroPic.jsx';
import { Icon3D } from './Icon3D.jsx';
import './heropop.css';

const act = () => uiStore.actions || {};
const fmt = formatNumber;
const close = () => uiStore.set({ popup: null });

// ---------------------------------------------------------------- bits

// a window: the coloured studded bar with its icon, title and X, and the olive body
function Win({ title, theme = 'yellow', icon, right, className = '', children }) {
  return (
    <div className="v-wrap np-wrap" onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className={`v-win np-win ${className}`}>
        <div className={`np-bar ${theme}`}>
          {icon && <span className="np-bar-ico">{icon}</span>}
          <h2 className="vs">{title}</h2>
          {right}
          <button type="button" className="np-x" onClick={close} aria-label="Close"><span className="vs">X</span></button>
        </div>
        <div className="v-body np-body">{children}</div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- daily rewards

const DAY7_HERO = STAGE_TIERS[10][0];

function DayArt({ d }) {
  if (d.kind === 'cash') return <Icon3D name="cash" size={120} />;
  if (d.kind === 'egg' && d.hero) return <HeroPic k={keyOfTier(DAY7_HERO)} view="bust" size={190} />;
  if (d.kind === 'egg') return <Icon3D name="block-absolute" size={130} />;
  if (d.kind === 'jump') return <Icon3D name="coil" size={116} />;
  if (d.kind === 'boost') return <Icon3D name="block-transcendent" size={130} />;
  return <Icon3D name="block-omniversal" size={130} />;
}
const DAY_NAME = { cash: (d) => `$${fmt(d.add)}`, egg: (d) => (d.hero ? heroName(keyOfTier(DAY7_HERO)) : 'Mythic Block'), jump: (d) => `+${d.add} Jump`, boost: () => '2x Cash Block', tramp: () => 'Galaxy Block' };

export function NewDaily() {
  const { meta } = useUi();
  const n = meta?.daily?.n || 0, last = meta?.daily?.last || 0;
  const today = n % DAILY.length;
  const ready = !last || Date.now() - last >= DAILY_EVERY;
  const wait = Math.max(0, DAILY_EVERY - (Date.now() - last));
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  const clock = [Math.floor(wait / 3600000), Math.floor((wait % 3600000) / 60000), Math.floor((wait % 60000) / 1000)].map((x) => String(x).padStart(2, '0')).join(':');
  const card = (d, i) => {
    const done = i < today, now = i === today;
    const big = d.day === 7;
    return (
      <div key={d.day} className={`np-day${big ? ' big' : ''}${now ? ' now' : ''}`}>
        <Rays />
        <h4 className="vs">{now && !ready ? clock : `Day ${d.day}`}</h4>
        <div className="np-day-art">
          <DayArt d={d} />
          {d.hero && <em className="np-ribbon">LIMITED CHARACTER</em>}
        </div>
        <b className="np-day-name vs">{DAY_NAME[d.kind]?.(d) || d.label}</b>
        {done ? <button type="button" className="np-claim got" disabled><span className="vs">CLAIMED ✓</span></button>
          : now && ready ? <button type="button" className="np-claim go" onClick={() => act().dailyClaim?.()}><span className="vs">CLAIM</span></button>
            : <button type="button" className="np-claim" disabled><span className="vs">LOCKED!</span></button>}
      </div>
    );
  };
  return (
    <Win title="Daily Rewards" theme="pink" icon={<Icon3D name="gift" size={78} />} className="np-daily">
      <div className="np-days">
        <div className="np-days-six">{DAILY.slice(0, 6).map(card)}</div>
        {card(DAILY[6], 6)}
      </div>
    </Win>
  );
}

// a hero's name from its picture key ('char:<stage>:<i>')
function heroName(key) {
  const [, st, i] = key.split(':');
  return ROSTER[st]?.[i]?.name || '???';
}
