// The window every shop of the game uses (Win), its price button, and two of the windows. The
// look is PrimePops.jsx's: a dark see-through window under a studded bar with its icon, title, your cash
// and a square red X. The Shop, Index, Rebirth, Trading, Daily Rewards and Set Jump are in PrimePops.jsx.
//
//   Quests      daily, weekly and monthly, and the seven-day rewards
//   TradeAsk    the card that asks whether you want to trade (the trade itself: PrimePops.jsx)
//
// Every picture is drawn in 3D: the icons and blocks (Icon3D.jsx) and the heroes (HeroPic.jsx).
// Everything is bought with the player's own cash. They read the ui store and call
// uiStore.actions (Game; systems/ShopExtras.js).

import { useEffect, useState } from 'react';
import { useUi, uiStore } from '../store.js';
import { formatNumber } from '../../shared/gameData.js';
import {
  QUESTS, questPeriod, questState,
} from '../../shared/worldCatalog.js';
import { ROSTER } from '../../game/entities/Heroes.js';
import { Icon3D } from './Icon3D.jsx';
import './worldpop.css';

export const act = () => uiStore.actions || {};
export const fmt = formatNumber;
export const close = () => uiStore.set({ popup: null });
export const pct = (p) => (p >= 0.1 ? `${(p * 100).toFixed(1)}%` : p >= 0.001 ? `${(p * 100).toFixed(2)}%` : `${(p * 100).toPrecision(1)}%`);

// the picture key of one superhero ('char:<stage>:<i>')
export const keyOfHero = (id) => { for (const [st, list] of Object.entries(ROSTER)) { const i = list.findIndex((h) => h.id === id); if (i >= 0) return `char:${st}:${i}`; } return null; };

export function useSecond(ms = 1000) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), ms); return () => clearInterval(t); }, [ms]);
}
export const clock = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400);
  const t = [Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60].map((x) => String(x).padStart(2, '0')).join(':');
  return d ? `${d}d ${t}` : t;
};

// ---------------------------------------------------------------- bits

// your own dollars, in the title bar of every shop (Win's cash)
function Cash() {
  const { stats } = useUi();
  return <span className="w-cash"><Icon3D name="cash" size={40} /><b className="ws">${fmt(Math.floor(stats?.cash || 0))}</b></span>;
}

// the bar across the top of every window
export const WinBar = ({ title, icon, tone = 'orange', onClose, children }) => (
  <header className={`q-bar ${tone}`}>
    <Icon3D name={icon} size={62} className="q-ico" />
    <h2 className="kt">{title}</h2>
    {children}
    <button type="button" className="k-x" onClick={onClose} aria-label="Close"><span className="kt">X</span></button>
  </header>
);

// side: what stands beside the window; under: what hangs below it; right: more in the bar
export function Win({ title, icon, tone, className = '', style, cash, right, side, under, children, onClose = close }) {
  return (
    <div className="v-wrap k-wrap" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`v-win k-win w-win ${tone || ''} ${className}`} style={style} role="dialog" aria-label={title}>
        <WinBar {...{ title, icon, tone, onClose }}>{(cash || right) && <div className="q-money">{right}{cash && <Cash />}</div>}</WinBar>
        {side}
        <div className="v-body k-body w-body">{children}</div>
        {under && <div className="w-under">{under}</div>}
      </div>
    </div>
  );
}

// a studded green price button; dimmer while you cannot pay it, grey once it is yours
export function Price({ cash, owned, was, onClick, label, className = '' }) {
  const { stats } = useUi();
  if (owned) return <button type="button" className={`w-price owned ${className}`} disabled><b className="ws">{label || 'OWNED'}</b></button>;
  return (
    <button type="button" className={`w-price${(stats?.cash || 0) < cash ? ' short' : ''} ${className}`} onClick={onClick}>
      {was && <s><b className="ws">${fmt(was)}</b></s>}
      <b className="ws">{cash === 0 ? 'FREE' : `$${fmt(cash)}`}</b>
    </button>
  );
}
export const Grad = ({ c, children, className = '' }) => <span className={`w-grad ${className}`} style={{ '--c1': c[0], '--c2': c[1] }} data-t={children}>{children}</span>;
export const Rays = () => <i className="w-rays" />;

// ---------------------------------------------------------------- quests

const rewardText = (r) => (r.mins ? `${r.mins >= 60 ? `${r.mins / 60} Hour${r.mins >= 120 ? 's' : ''}` : `${r.mins} Min`} of Cash` : r.jump ? `+${fmt(r.jump)} Jump` : r.speed ? `+${fmt(r.speed)} Speed` : '+1 Lucky Block');

export function WorldQuests() {
  const { meta } = useUi();
  useSecond();
  const [kind, setKind] = useState('daily');
  const st = questState(meta, kind);
  return (
    <Win title="Quests" icon="scroll" tone="peach" className="w-quests">
      <div className="w-qtabs">
        {['daily', 'weekly', 'monthly'].map((k) => <button type="button" key={k} className={k === kind ? 'on' : ''} onClick={() => setKind(k)}><b className="ws">{k[0].toUpperCase() + k.slice(1)}</b></button>)}
        <span className="ws">Resets in {clock(questPeriod(kind).end - Date.now())}</span>
      </div>
      <div className="v-scroll w-qlist">
        {QUESTS[kind].map((q) => {
          const have = Math.min(q.n, st.c[q.key] || 0), ready = have >= q.n && !st.done[q.id];
          return (
            <div key={q.id} className="w-quest">
              <div><h4 className="ws">{q.name}</h4><p className="ws lime">Reward: {rewardText(q.reward)}</p><span className="w-qbar"><i style={{ width: `${Math.max(4, (have / q.n) * 100)}%` }} /><b className="ws">{have}/{q.n}</b></span></div>
              {ready ? <button type="button" className="w-price" onClick={() => act().claimQuest?.(kind, q.id)}><b className="ws">CLAIM</b></button> : <em className="ws">{st.done[q.id] ? 'DONE ✓' : 'IN PROGRESS'}</em>}
            </div>
          );
        })}
      </div>
    </Win>
  );
}

// someone wants to trade: a small card with Yes / No
export function TradeAsk() {
  const { tradeAsk } = useUi();
  useSecond();
  if (!tradeAsk || tradeAsk.until < Date.now()) return null;
  return (
    <div className="w-ask">
      <Icon3D name="trade" size={64} />
      <span className="ws"><b>{tradeAsk.name}</b> wants to trade!</span>
      <button type="button" className="w-price" onClick={() => act().answerTrade?.(true)}><b className="ws">Yes</b></button>
      <button type="button" className="w-price red" onClick={() => act().answerTrade?.(false)}><b className="ws">No</b></button>
    </div>
  );
}
