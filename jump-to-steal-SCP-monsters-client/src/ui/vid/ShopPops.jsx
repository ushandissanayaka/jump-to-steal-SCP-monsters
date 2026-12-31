// The windows of the lobby's shops and machines (and the locked World 2 portal), built like the
// player's own pictures of them, in the look of WorldPops.jsx:
//
//   Raid Shop    six cards, cash or Raid Coins   Trails    cards side by side: +% cash each
//   Grades       roll a hero's grade            Winter    the Winter Lucky Block, Frost Coins
//   Fuse         3 identical heroes -> the next mutation
//   World 2      how many rebirths are still missing
// (Jump, Carry, Coils, Base Skins, Craft, Sell and the machines: MachinePops.jsx)
//
// The prices are the player's own cash (or the shop's own coins). The work is done by Game's actions
// (systems/ShopExtras.js); the numbers are in shared/shopCatalog.js.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useUi } from '../store.js';
import {
  RAID_ITEMS, raidCash, TRAILS, GRADES, gradeOf, gradeNo, GEMS_START, gemPrice, WINTER_FROST, ICE_SKATES,
  WORLD2_REBIRTHS,
} from '../../shared/shopCatalog.js';
import { LUCKY_BLOCKS, MUTATIONS, MUT_MULT } from '../../shared/storeCatalog.js';
import { characterFor } from '../../game/entities/Heroes.js';
import { TIER_BY_ID } from '../../game/entities/RemotePlayer.js';
import { blockOdds } from '../../game/util/blockOdds.js';
import { heroOfTier } from '../../game/systems/ShopExtras.js';
import { HeroPic, keyOfTier } from './HeroPic.jsx';
import { Icon3D, Block3D } from './Icon3D.jsx';
import { luckOf } from './VidUI.jsx';
import { Win, Price, Grad, Rays, act, fmt, pct, keyOfHero, close, clock } from './WorldPops.jsx';
import './shoppop.css';

// a studded button in a colour of its own; short: it cannot be paid (it still says why when pressed)
const Btn = ({ tone, short, className = '', ...rest }) => <button type="button" className={`w-price s-${tone}${short ? ' short' : ''} ${className}`} {...rest} />;
const Coins = ({ icon, n, name, children }) => <span className={`s-coins ${icon}`}><Icon3D name={icon} size={50} /><b className="ws">{fmt(n)}{name ? ` ${name}` : ''}</b>{children}</span>;
const s = (n) => (n === 1 ? '' : 's');

// ---------------------------------------------------------------- Raid Shop

export function RaidShop() {
  const { meta, stats } = useUi();
  const have = meta?.raidCoins || 0;
  const [now, tick] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => tick(Date.now()), 1000); return () => clearInterval(t); }, []);
  return (
    <Win title="Raid Shop" icon="raidmask" tone="purple" className="s-raid" cash right={<Coins icon="raidcoin" n={have} name="Raid Coins" />}>
      <div className="v-scroll s-six">
        {RAID_ITEMS.map((it) => {
          const mine = it.wheel && meta?.raidWheel, left = (meta?.stock?.[`raid_${it.id}`] || 0) - now;
          return (
            <div key={it.id} className={`s-card ${it.look}`}>
              <Rays />
              <div className="s-card-pic">{it.art.startsWith('block-') ? <Block3D id={it.art.slice(6)} size={170} /> : <Icon3D name={it.art} size={160} />}</div>
              <h3 className="ws">{it.name}</h3>
              <p>{it.mins ? `+$${fmt((stats?.perSec || 0) * it.mins * 60)}` : it.desc}</p>
              {mine ? <Btn tone="grey" disabled><b className="ws">OWNED</b></Btn>
                : <div className="s-pay">
                  <Price cash={raidCash(it, stats?.perSec)} owned={left > 0} label={clock(left)} onClick={() => act().buyRaid?.(it.id, true)} />
                  <Btn tone="violet" short={have < it.coins} onClick={() => act().buyRaid?.(it.id)}><Icon3D name="raidcoin" size={30} /><b className="ws">{it.coins}</b></Btn>
                </div>}
            </div>
          );
        })}
      </div>
      <p className="s-hint ws">Pay with your cash, or with Raid Coins: bring stolen blocks home to get them!</p>
    </Win>
  );
}

// ---------------------------------------------------------------- Trails

export function TrailShop() {
  const { meta } = useUi();
  const owned = meta?.trails || {}, worn = meta?.trail, rebirths = meta?.rebirths || 0;
  const row = useRef(null);
  // (a mouse wheel turns the row sideways)
  useEffect(() => {
    const el = row.current;
    const roll = (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { el.scrollLeft += e.deltaY; e.preventDefault(); } };
    el.addEventListener('wheel', roll, { passive: false });
    return () => el.removeEventListener('wheel', roll);
  }, []);
  return (
    <Win title="Trails" icon="trail-blue" tone="purple" className="s-trails" cash>
      <div className="s-row" ref={row}>
        {TRAILS.filter((t) => !t.old || owned[t.id]).map((t) => (
          <div key={t.id} className={`s-trail${worn === t.id ? ' on' : ''}`}>
            <h3 className="ws">{t.name}</h3>
            <Icon3D name={`trail-${t.id}`} size={272} />
            <b className="ws s-trail-pct">+{t.pct}% Cash</b>
            <small className="ws">x{t.mult} Jump XP</small>
            <div>
              {owned[t.id] ? (
                <Btn tone={worn === t.id ? 'grey' : 'lime'} disabled={worn === t.id} onClick={() => act().equipTrail?.(t.id)}><b className="ws">{worn === t.id ? 'EQUIPPED' : 'EQUIP'}</b></Btn>
              ) : (<>
                <Btn tone="gold" short={rebirths < t.rebirths} onClick={() => act().buyTrail?.(t.id, true)}><b className="ws">{rebirths >= t.rebirths ? 'CLAIM' : `${t.rebirths} Rebirth${s(t.rebirths)}`}</b></Btn>
                <Price cash={t.cash} onClick={() => act().buyTrail?.(t.id, false)} />
              </>)}
            </div>
          </div>
        ))}
      </div>
    </Win>
  );
}

// ---------------------------------------------------------------- picking heroes

const mutName = (m) => MUTATIONS[m]?.[0] || 'Normal';
const mutColor = (m) => (MUTATIONS[m]?.[1] === 'stripes' ? '#ff5a6a' : MUTATIONS[m]?.[1] || '#ffffff');
const keyOf = (c) => keyOfHero(c.spec?.id) || (TIER_BY_ID.has(c.tierId) ? keyOfTier(TIER_BY_ID.get(c.tierId)) : 'char:1:0');

// all that is worth knowing of one of your heroes, small
function HeroTags({ c }) {
  const t = TIER_BY_ID.get(c.tierId), g = gradeOf(c.grade);
  return (<>
    <b className="ws">{c.name}</b>
    <small className="ws" style={{ color: t?.labelColor || t?.color }}>{t?.name}{t && ` St.${characterFor(t).stage}`}{c.mut > 0 && <i style={{ color: mutColor(c.mut) }}> {mutName(c.mut)}</i>}{g && <i style={{ color: g.c[0] }}> {g.name}</i>}</small>
  </>);
}

// the list of your heroes over the window; list: the ones that may go in
function Picker({ list, title, empty, onPick, onClose }) {
  return (
    <div className="s-pick">
      <div className="s-pick-top"><b className="ws">{title}</b><button type="button" className="w-x" onClick={onClose} aria-label="Close"><span className="ws">X</span></button></div>
      <div className="v-scroll s-pick-list">
        {!list.length && <p className="ws">{empty}</p>}
        {list.map((c) => (
          <button type="button" key={c.id} onClick={() => onPick(c)}><HeroPic k={keyOf(c)} view="bust" size={92} /><HeroTags c={c} /><em className="ws">${fmt(c.rate)}/s</em></button>
        ))}
      </div>
    </div>
  );
}

// n empty places to put heroes in: [ids], put(place, id | null), the heroes in them
function useSlots(n, crew) {
  const [ids, set] = useState(() => Array(n).fill(null));
  const by = new Map(crew.map((c) => [c.id, c]));
  return { ids, inside: ids.map((id) => by.get(id) || null), put: (i, id) => set((o) => o.map((x, k) => (k === i ? id : x))), clear: () => set(Array(n).fill(null)) };
}
const Slot = ({ c, onAdd, onTake }) => (
  <button type="button" className={`s-slot${c ? ' full' : ''}`} onClick={c ? onTake : onAdd}>
    {c ? <><HeroPic k={keyOf(c)} view="full" size={150} /><HeroTags c={c} /></> : <Icon3D name="plus" size={74} />}
  </button>
);

// ---------------------------------------------------------------- Grades

const AUTO_MS = 380;      // between two rolls of Auto Roll
const PRECIOUS = 6;       // from this grade up (S) a roll asks first

export function GradeShop() {
  const { meta, stats, crew = [] } = useUi();
  const [id, setId] = useState(null);
  const [open, setOpen] = useState(null);             // 'pick' | 'gems' | 'gear' | 'sure'
  const [auto, setAuto] = useState(false);
  const [goal, setGoal] = useState(5);                // Auto Roll stops at this grade or better (A+)
  const [hit, setHit] = useState(0);                  // (each roll: the grade pops)
  const c = crew.find((x) => x.id === id) || null, g = gradeOf(c?.grade);
  const gems = meta?.gradeGems ?? GEMS_START, perSec = stats?.perSec || 0;

  const roll = (cash = true) => { const n = act().rollGrade?.(id, cash) || 0; if (n) setHit((k) => k + 1); return n; };
  const rollOnce = () => { if (!c) setOpen('pick'); else if (c.grade >= PRECIOUS) setOpen('sure'); else roll(); };
  const autoRoll = () => {
    if (auto) { setAuto(false); return; }
    if (!c) { setOpen('pick'); return; }
    if (c.grade >= goal || c.grade >= PRECIOUS) { setOpen(c.grade >= PRECIOUS ? 'sure' : 'gear'); return; }
    setAuto(true);
  };
  useEffect(() => {
    if (!auto) return undefined;
    const t = setInterval(() => { const n = roll(false); if (!n || n >= goal || n >= PRECIOUS) setAuto(false); }, AUTO_MS);
    return () => clearInterval(t);
  }, [auto, goal, id]);   // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Win title="Grades" icon="gem" tone="purple" className="s-grades" cash right={<Coins icon="gem" n={gems}><button type="button" className="s-add" onClick={() => setOpen('gems')} aria-label="Get Grade Gems"><span className="ws">+</span></button></Coins>}>
      <div className="s-grade-main">
        <div className="s-grade-left">
          <button type="button" className="s-grade-hero" disabled={auto} onClick={() => setOpen('pick')}>
            <h3 className="ws">{c ? c.name : 'Pick a character'}</h3>
            {c ? <><HeroPic k={keyOf(c)} view="full" size={230} /><em className="ws">${fmt(c.rate)}/s</em></> : <Icon3D name="plus" size={96} />}
            <span key={hit} className={`s-grade-now${g ? '' : ' none'}`} style={g && { borderColor: g.edge }}>{g ? <><Grad c={g.c} className={g.c.length > 2 ? 'many' : ''}>{g.name}</Grad><b className="ws">x{g.mult}</b></> : 'None'}</span>
          </button>
          <div className="s-grade-btns">
            {gems >= 1
              ? <Btn tone="violet" disabled={auto} onClick={rollOnce}><Icon3D name="gem" size={48} /><b className="ws">Roll (1)</b></Btn>
              : <Btn tone="violet" short={(stats?.cash || 0) < gemPrice(perSec, 1)} disabled={auto} onClick={rollOnce}><b className="ws">Roll ${fmt(gemPrice(perSec, 1))}</b></Btn>}
            <Btn tone="red" onClick={autoRoll}><b className="ws">{auto ? 'Stop' : 'Auto Roll'}</b></Btn>
            <Btn tone="white" onClick={() => { setAuto(false); setOpen('gear'); }} aria-label="Auto Roll settings"><Icon3D name="gear" size={46} /></Btn>
          </div>
        </div>
        <div className="v-scroll s-grade-list">
          {GRADES.map((x, i) => (
            <div key={x.name} className={c?.grade === gradeNo(i) ? 'on' : ''} style={{ borderColor: x.edge }}>
              <Grad c={x.c} className={x.c.length > 2 ? 'many' : ''}>{x.name}</Grad>
              <span className="ws">{x.p}%<b>{x.mult}x Income</b></span>
            </div>
          ))}
        </div>
      </div>
      {open === 'pick' && <Picker list={crew} title="Pick a character" empty="No characters yet: open a Lucky Block first!" onPick={(x) => { setId(x.id); setOpen(null); }} onClose={() => setOpen(null)} />}
      {open && open !== 'pick' && (
        <div className="s-ask" onPointerDown={(e) => { if (e.target === e.currentTarget) setOpen(null); }}>
          <div>
            {open === 'gems' && (<>
              <h3 className="ws">Grade Gems</h3>
              <div className="s-ask-two">{[1, 10].map((n) => <span key={n}><Icon3D name="gem" size={104} /><b className="ws">x{n}</b><Price cash={gemPrice(perSec, n)} onClick={() => act().buyGems?.(n)} /></span>)}</div>
              <p className="ws">Every quest you claim gives Grade Gems too!</p>
            </>)}
            {open === 'gear' && (<>
              <h3 className="ws">Auto Roll stops at</h3>
              <div className="s-goals">{GRADES.map((x, i) => (gradeNo(i) > 2 && gradeNo(i) <= PRECIOUS) && <button type="button" key={x.name} className={goal === gradeNo(i) ? 'on' : ''} style={{ borderColor: x.edge }} onClick={() => setGoal(gradeNo(i))}><Grad c={x.c}>{x.name}</Grad></button>)}</div>
              <p className="ws">... or better. It always stops at S.</p>
            </>)}
            {open === 'sure' && (<>
              <h3 className="ws">Lose Grade {g?.name}?</h3>
              <p className="ws">A roll gives {c?.name} a new grade, and it can be a lower one!</p>
              <div className="s-ask-two"><Btn tone="red" onClick={() => { setOpen(null); roll(); }}><b className="ws">Roll</b></Btn><Btn tone="lime" onClick={() => setOpen(null)}><b className="ws">Keep it</b></Btn></div>
            </>)}
            {open !== 'sure' && <Btn tone="lime" onClick={() => setOpen(null)}><b className="ws">Done</b></Btn>}
          </div>
        </div>
      )}
    </Win>
  );
}

// ---------------------------------------------------------------- Winter Shop

export function WinterShop() {
  const { meta } = useUi();
  const frost = meta?.frostCoins || 0, luck = luckOf(meta) / 100;
  const b = LUCKY_BLOCKS.find((x) => x.id === 'winter');
  const odds = useMemo(() => blockOdds(b.stages, luck), [b, luck]);
  return (
    <Win title="Winter Shop" icon="snow" tone="ice" className="s-winter" cash right={<Coins icon="frostcoin" n={frost} name="Frost Coins" />}>
      <section className="w-panel s-ice">
        <em className="w-new s-gold">NEW!</em>
        <div className="s-ice-block"><h3><Grad c={['#ffffff', '#7ae0ff']}>WINTER</Grad><span className="ws">Lucky Block</span></h3><div><Block3D id="winter" size={262} /></div></div>
        <div className="s-ice-main">
          <div className="w-odds" style={{ '--cols': 5 }}>
            {odds.map(({ t, p }) => <span key={t.id} title={heroOfTier(t).name}><HeroPic k={keyOfTier(t)} view="full" size={112} /><b className="ws">{pct(p)}</b></span>)}
          </div>
          <div className="s-ice-buys">
            <Btn tone="blue" short={frost < WINTER_FROST} onClick={() => act().buyWinter?.()}><Icon3D name="frostcoin" size={44} /><b className="ws">{WINTER_FROST}</b></Btn>
            <Price cash={b.buys[0].cash} onClick={() => act().storeBuy?.('block', 'winter', 1)} />
          </div>
        </div>
      </section>
      <section className="s-strip"><Icon3D name="skates" size={84} /><div><h4 className="ws">Ice Skates</h4><p className="ws">Run {ICE_SKATES.pct}% faster for good</p></div>
        <Price cash={ICE_SKATES.cash} owned={!!meta?.skates} onClick={() => act().buySkates?.()} /></section>
      <p className="s-hint ws">Every Lucky Block you open gives Frost Coins!</p>
    </Win>
  );
}

// ---------------------------------------------------------------- Fuse

export function FuseMachine() {
  const { crew = [] } = useUi();
  const sl = useSlots(3, crew);
  const [pick, setPick] = useState(-1);
  const first = sl.inside.find(Boolean), full = sl.inside.every(Boolean), top = MUTATIONS.length - 1;
  // what may go in: not in yet, not at the last mutation, and the same as the first one
  const same = (a, b) => a.tierId === b.tierId && a.mut === b.mut;
  const list = crew.filter((c) => !sl.ids.includes(c.id) && c.mut < top && (first ? same(c, first) : true));
  // (the ones you have three of first)
  const three = (c) => crew.filter((x) => same(x, c)).length >= 3;
  if (!first) list.sort((a, b) => three(b) - three(a));
  const add = (c) => {
    // the first one brings its twins along
    if (!first) { [c, ...crew.filter((x) => x !== c && same(x, c))].slice(0, 3).forEach((x, i) => sl.put(i, x.id)); } else sl.put(pick, c.id);
    setPick(-1);
  };
  const next = first && first.mut + 1;
  return (
    <Win title="Fuse" icon="book" className="s-fuse s-foot" cash>
      <h3 className="ws">Add 3 identical characters</h3>
      <p className="ws lime">Upgrades their mutation</p>
      <small className="ws">Identical = same rarity, same stage, same mutation</small>
      <div className="s-slots">
        {sl.inside.map((c, i) => <Slot key={i} c={c} onAdd={() => setPick(i)} onTake={() => sl.put(i, null)} />)}
        <i className="s-to" />
        <div className={`s-slot out${first ? ' full' : ''}`} style={first && { borderColor: mutColor(next) }}>
          {first ? <><HeroPic k={keyOf(first)} view="full" size={150} /><b className="ws" style={{ color: mutColor(next) }}>{mutName(next)}</b><small className="ws">x{MUT_MULT[next]} cash</small></> : <span className="ws s-q">?</span>}
        </div>
      </div>
      <Btn tone="lime" className="s-go" short={!full} onClick={() => { if (full) { act().fuse?.(sl.ids); sl.clear(); } else setPick(sl.inside.findIndex((c) => !c)); }}><b className="ws">Fuse</b></Btn>
      {pick >= 0 && <Picker list={list} title={first ? `Pick another ${first.name}` : 'Pick a character'} empty={first ? `You need more ${mutName(first.mut)} ${first.name}!` : 'No characters yet: open a Lucky Block first!'} onPick={add} onClose={() => setPick(-1)} />}
    </Win>
  );
}

// ---------------------------------------------------------------- the locked World 2

export function World2Gate() {
  const { meta } = useUi();
  const n = meta?.rebirths || 0, open = n >= WORLD2_REBIRTHS;
  return (
    <Win title="World 2" icon="rebirth" tone="limey" className="s-world2 s-foot">
      <h3 className="ws">Requires {WORLD2_REBIRTHS} Rebirths</h3>
      <Icon3D name="rebirth" size={300} />
      <p className={`ws ${open ? 'lime' : 's-no'}`}>Your Rebirths: {Math.min(n, WORLD2_REBIRTHS)}/{WORLD2_REBIRTHS}</p>
      <Btn tone="lime" className="s-go" onClick={close}><b className="ws">{open ? 'Open!' : 'Locked'}</b></Btn>
    </Win>
  );
}
