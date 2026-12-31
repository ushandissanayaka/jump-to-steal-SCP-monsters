// The new HUD and its popups, built like the reference video (100534):
//
//   HUD     see VidHud.jsx (this file keeps luckOf and isOn for it)
//   popups  Shop (Featured, Passes, Lucky Blocks, Pets, Boosts, Cash tabs), Rebirth, Index, Daily
//           Reward, My Pets, Invite and Offline Earnings
//
// Everything is bought with your cash. They read the ui store and call uiStore.actions (see Game).

import { useEffect, useMemo, useRef, useState } from 'react';
import { useUi, uiStore } from '../store.js';
import { formatNumber } from '../../shared/gameData.js';
import {
  LUCKY_BLOCKS, PET_EGGS, PET_EXTRAS, STORE_PASSES, BUNDLE, BOOSTS, LUCK_ROW, PRESENTS, PACKS, CASH_GEM_PACKS,
  FREE_EGG, DAILY, DAILY_EVERY, MUTATIONS,
} from '../../shared/storeCatalog.js';
import { rebirthNeed, rebirthMult, REBIRTH_SKIP_GEMS, RAID_WHEEL, offlineDoublePrice, slotPrice } from '../../shared/shopCatalog.js';
import { STAGE_TIERS, characterFor } from '../../game/entities/Heroes.js';
import { CharacterArt } from '../panels/art.jsx';
import {
  RebirthIcon, DailyIcon, CashIcon, GemCoin,
  LuckyBlockArt, EggArt3D, PassArt, MiscArt,
} from './art.jsx';
import './vid.css';

const act = () => uiStore.actions || {};
const fmt = formatNumber;
const close = () => uiStore.set({ popup: null });
const RARITY = {
  Common: '#d8dce4', Uncommon: '#5dff4a', Rare: '#4adcff', Epic: '#c45bff', Legendary: '#ffcf33', Mythic: '#ff3a5a',
  Secret: '#4dffa6', Cosmic: '#ff5bd8', Celestial: '#9ad8ff', Exclusive: '#ffa63a', Godly: '#ffe14a',
};

// ---------------------------------------------------------------- bits

export function isOn(meta, id) { return (meta?.boosts?.[id] || 0) > Date.now(); }
// a price button: green with a cash note (or the Gems coin); grey "Owned" when owned
function Buy({ cash, gems, owned, onClick, small = false, gold = false }) {
  const ui = useUi();
  if (owned) return <button type="button" className={`v-buy owned${small ? ' small' : ''}`} disabled>Owned ✓</button>;
  const short = cash != null && (ui.stats?.cash || 0) < cash;
  return (
    <button type="button" className={`v-buy${gold ? ' gold' : ''}${short ? ' short' : ''}${small ? ' small' : ''}`} onClick={onClick}>
      {gems !== undefined ? <GemCoin size={small ? 20 : 26} /> : <CashIcon size={small ? 22 : 28} />}
      <b>{gems !== undefined ? (gems == null ? 'Buy' : fmt(gems)) : `$${fmt(cash)}`}</b>
    </button>
  );
}

// the odds of a pack of eggs: its stages' egg kinds, rarest last (top 5)
function oddsOf(stages) {
  const tiers = stages.flatMap((s) => STAGE_TIERS[s] || []);
  const seen = new Set();
  const list = tiers.filter((t) => !seen.has(t.id) && seen.add(t.id));
  const total = list.reduce((a, t) => a + (t.weight || 1), 0);
  return list.map((t) => ({ t, pct: ((t.weight || 1) / total) * 100, spec: characterFor(t).spec }))
    .sort((a, b) => b.pct - a.pct).slice(0, 5);
}
const pctText = (p) => (p >= 10 ? `${Math.round(p)}%` : p >= 1 ? `${+p.toFixed(1)}%` : `${+p.toFixed(2)}%`);

function OddsRow({ stages, label }) {
  const odds = useMemo(() => oddsOf(stages), [stages]);
  return (
    <div className="v-odds">
      {odds.map(({ t, pct, spec }) => (
        <div key={t.id} className="v-odd">
          <i style={{ color: RARITY[label || t.name] || t.labelColor || '#fff' }}>{label || t.name}</i>
          <em>{pctText(pct)}</em>
          <CharacterArt spec={spec} size={44} />
          <b>{spec.name}</b>
        </div>
      ))}
    </div>
  );
}

// a window: the title bar (yellow studs by default), the X, and its body
function Win({ title, theme = 'yellow', icon, right, tabs, className = '', children, onClose = close }) {
  return (
    <div className="v-wrap" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`v-win ${className}`}>
        <div className={`v-bar ${theme}`}>
          {icon && <span className="v-bar-ico">{icon}</span>}
          <h2 className="vs">{title}</h2>
          {tabs}
          {right}
          <button type="button" className="v-x" onClick={onClose} aria-label="Close"><span className="vs">X</span></button>
        </div>
        <div className="v-body">{children}</div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the luck bonuses (the HUD itself is in VidHud.jsx)

export function luckOf(meta) {
  let l = 0;
  if (meta?.communityGift) l += 25;
  if (meta?.passes?.vip) l += 80;
  if (meta?.invited) l += 10;
  if (meta?.raidWheel) l += RAID_WHEEL.luck;
  if (isOn(meta, 'luck2x')) l += 100;
  return l;
}

// ---------------------------------------------------------------- shop

const TABS = [['featured', 'Featured'], ['passes', 'Passes'], ['blocks', 'Lucky Blocks'], ['pets', 'Pets'], ['boosts', 'Boosts'], ['cash', 'Cash']];

function BlockCard({ b }) {
  return (
    <div className={`v-card ${b.theme} v-blockcard`}>
      <div className="v-card-art"><LuckyBlockArt kind={b.art} size={118} /></div>
      <div className="v-card-main">
        <h3 className="vs v-shine">{b.name}</h3>
        <OddsRow stages={b.stages} label={b.rarity} />
        <div className="v-buys">
          {b.buys.map((x) => (
            <span key={x.n} className="v-buyn"><i className="vs">x{x.n}</i><Buy cash={x.cash} small onClick={() => act().storeBuy?.('block', b.id, x.n)} /></span>
          ))}
        </div>
      </div>
    </div>
  );
}

function PetEggCard({ e }) {
  return (
    <div className={`v-card ${e.theme} v-blockcard`}>
      <div className="v-card-art"><EggArt3D kind={e.art} size={104} /></div>
      <div className="v-card-main">
        <h3 className="vs">{e.name}</h3>
        <small className="vs">{e.desc}</small>
        <OddsRow stages={e.stages} />
        <div className="v-buys">
          {e.buys.map((x) => (
            <span key={x.n} className="v-buyn"><i className="vs">x{x.n}</i><Buy cash={x.cash} small onClick={() => act().storeBuy?.('petEgg', e.id, x.n)} /></span>
          ))}
        </div>
      </div>
    </div>
  );
}

function SmallCard({ item, art, kind, owned, tag, children }) {
  return (
    <div className={`v-card ${item.theme} v-small`}>
      {tag && <span className="v-tag">{tag}</span>}
      <div className="v-small-text">
        <h4 className="vs">{item.name}</h4>
        <small className="vs">{item.desc}</small>
        {children}
        <Buy cash={item.cash} owned={owned} onClick={() => act().storeBuy?.(kind, item.id)} />
      </div>
      <div className="v-small-art">{art}</div>
    </div>
  );
}

function PackCard({ p, owned }) {
  return (
    <div className={`v-card ${p.theme} v-pack`}>
      {p.tag && <span className="v-tag">{p.tag}</span>}
      <h3 className="vs">{p.name}</h3>
      <small className="vs">{p.desc}</small>
      <div className="v-pack-items">
        {oddsOf(p.stages).slice(0, p.eggs).map(({ t, spec }) => (
          <div key={t.id} className="v-odd"><em>+${fmt(t.rate)}/s</em><CharacterArt spec={spec} size={50} /><b>{spec.name}</b></div>
        ))}
        <div className="v-odd"><MiscArt kind="bill" size={50} /><b>${fmt(p.add)}</b></div>
      </div>
      <Buy cash={p.cash} owned={owned} onClick={() => act().storeBuy?.('pack', p.id)} />
    </div>
  );
}

export function VidShop() {
  const { meta, shopTab } = useUi();
  const passes = meta?.passes || {};
  const bought = meta?.bought || {};
  const body = useRef(null);
  const refs = useRef({});
  const [tab, setTab] = useState(shopTab || 'featured');
  const go = (k, now) => { setTab(k); const el = refs.current[k]; if (el && body.current) body.current.scrollTo({ top: el.offsetTop - 8, behavior: now ? 'auto' : 'smooth' }); };
  useEffect(() => { if (shopTab) { setTimeout(() => go(shopTab, true), 30); uiStore.set({ shopTab: null }); } }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const onScroll = () => {
    const top = body.current.scrollTop + 40;
    let cur = 'featured';
    for (const [k] of TABS) if (refs.current[k] && refs.current[k].offsetTop <= top) cur = k;
    if (cur !== tab) setTab(cur);
  };
  const sec = (k, title) => <h3 className="v-sec vs" ref={(el) => { refs.current[k] = el; }}>{title}</h3>;
  const allPasses = STORE_PASSES.every((p) => passes[p.id]);
  return (
    <Win
      title="Shop" className="v-shop"
      tabs={<div className="v-tabs">{TABS.map(([k, n]) => <button type="button" key={k} className={tab === k ? 'on' : ''} onClick={() => go(k)}>{n}</button>)}</div>}
    >
      <div className="v-scroll" ref={body} onScroll={onScroll}>
        {sec('featured', 'Featured')}
        {LUCKY_BLOCKS.filter((b) => b.featured).map((b) => <BlockCard key={b.id} b={b} />)}
        <div className="v-row two">
          <div className="v-card orange v-pack">
            <span className="v-tag">Best value</span>
            <h3 className="vs">{BUNDLE.name}</h3>
            <small className="vs">{BUNDLE.desc}</small>
            <div className="v-bundle">{STORE_PASSES.map((p) => <span key={p.id}><PassArt kind={p.art} size={46} /></span>)}</div>
            <Buy cash={BUNDLE.cash} owned={allPasses} onClick={() => act().storeBuy?.('bundle', 'bundle')} />
          </div>
          <PackCard p={PACKS[0]} owned={!!bought.starter} />
        </div>

        {sec('passes', 'Passes')}
        {STORE_PASSES.filter((p) => p.big).map((p) => (
          <div key={p.id} className="v-card gold v-vip">
            <h3 className="vs">{p.name}</h3>
            <small className="vs">{p.desc}</small>
            <PassArt kind={p.art} size={110} />
            <Buy cash={p.cash} owned={!!passes[p.id]} onClick={() => act().storeBuy?.('pass', p.id)} />
          </div>
        ))}
        <div className="v-row three">
          {STORE_PASSES.filter((p) => !p.big && p.theme !== 'indigo' && p.theme !== 'magenta').map((p) => (
            <SmallCard key={p.id} item={p} kind="pass" owned={!!passes[p.id]} art={<PassArt kind={p.art} size={84} />} />
          ))}
        </div>
        <div className="v-row two">
          {STORE_PASSES.filter((p) => p.theme === 'indigo' || p.theme === 'magenta').map((p) => (
            <SmallCard key={p.id} item={p} kind="pass" owned={!!passes[p.id]} art={<PassArt kind={p.art} size={84} />} />
          ))}
        </div>

        {sec('blocks', 'Lucky Blocks')}
        <div className="v-row three">
          {LUCKY_BLOCKS.filter((b) => !b.featured).map((b) => (
            <div key={b.id} className={`v-card ${b.theme} v-lbc`}>
              <h3 className="vs" style={{ color: RARITY[b.title] || '#fff' }}>{b.title}</h3>
              <small className="vs">{b.name}</small>
              <LuckyBlockArt kind={b.art} size={96} />
              <OddsRow stages={b.stages} />
              <div className="v-buys">
                {b.buys.map((x) => <span key={x.n} className="v-buyn"><i className="vs">x{x.n}</i><Buy cash={x.cash} small onClick={() => act().storeBuy?.('block', b.id, x.n)} /></span>)}
              </div>
            </div>
          ))}
        </div>

        {sec('pets', 'Pets')}
        {PET_EGGS.map((e) => <PetEggCard key={e.id} e={e} />)}
        <div className="v-row center">
          {PET_EXTRAS.filter((x) => x.id === 'planetarium').map((x) => (
            <div key={x.id} className="v-card violet v-vip">
              <h3 className="vs">{x.name}</h3>
              <small className="vs lime">{x.desc}</small>
              <MiscArt kind={x.art} size={110} />
              <Buy cash={x.cash} onClick={() => act().storeBuy?.('petExtra', x.id)} />
            </div>
          ))}
        </div>
        <div className="v-row three">
          {PET_EXTRAS.filter((x) => x.once).map((x) => (
            <SmallCard key={x.id} item={x} kind="petExtra" tag="One time" owned={!!(x.id === 'hatch2x' ? passes.hatch2x : bought[x.id])} art={<MiscArt kind={x.art} size={84} />} />
          ))}
        </div>

        {sec('boosts', 'Boosts')}
        {BOOSTS.filter((b) => b.wide).map((b) => (
          <div key={b.id} className={`v-card ${b.theme} v-blockcard`}>
            <div className="v-card-art"><MiscArt kind={b.art} size={110} /></div>
            <div className="v-card-main">
              <h3 className="vs">{b.name}</h3>
              <small className="vs">{b.desc}</small>
              <div className="v-odds">
                {LUCK_ROW.map(([n, p, c]) => <div key={n} className="v-odd wide"><em>{p}%</em><b style={{ color: c }}>{n}</b></div>)}
              </div>
              <Buy cash={b.cash} onClick={() => act().storeBuy?.('boost', b.id)} />
            </div>
          </div>
        ))}
        <div className="v-row two">
          {BOOSTS.filter((b) => !b.wide).map((b) => (
            <SmallCard key={b.id} item={b} kind="boost" art={<MiscArt kind={b.art === 'money2x' ? 'bill' : b.art} size={84} />} />
          ))}
        </div>

        {sec('cash', 'Cash')}
        <div className="v-row four">
          {PRESENTS.map((p) => (
            <div key={p.id} className="v-card red v-present">
              {p.tag && <span className="v-tag">{p.tag}</span>}
              <h4 className="vs">{p.name}</h4>
              <div className="v-presents">{Array.from({ length: Math.min(p.n, 6) }, (_, i) => <MiscArt key={i} kind="present" size={p.n > 1 ? 50 : 84} />)}</div>
              <Buy cash={p.cash} gold onClick={() => act().storeBuy?.('present', p.id)} />
            </div>
          ))}
        </div>
        <div className="v-row two">
          {PACKS.map((p) => <PackCard key={p.id} p={p} owned={!!bought[p.id]} />)}
        </div>
        <div className="v-row three">
          {CASH_GEM_PACKS.map((c) => (
            <div key={c.id} className="v-card green v-present">
              {c.tag && <span className="v-tag">{c.tag}</span>}
              <h4 className="vs">${fmt(c.add)}</h4>
              <small className="vs">{c.desc}</small>
              <MiscArt kind={c.art} size={84} />
              <Buy gems={c.gems ?? null} gold onClick={() => act().storeBuy?.('gemCash', c.id)} />
            </div>
          ))}
        </div>
        <div className="v-row center">
          <div className="v-card sky v-vip">
            <span className="v-tag">One time</span>
            <h3 className="vs">{FREE_EGG.name}</h3>
            <EggArt3D kind="basic" size={110} />
            {bought.freeEgg
              ? <button type="button" className="v-buy owned" disabled>Claimed ✓</button>
              : <button type="button" className="v-buy" onClick={() => act().storeBuy?.('freeEgg', 'freeEgg')}><b>Claim</b></button>}
          </div>
        </div>
      </div>
    </Win>
  );
}

// ---------------------------------------------------------------- rebirth

export function VidRebirth() {
  const { meta, stats } = useUi();
  const n = meta?.rebirths || 0;
  const need = rebirthNeed(n);
  const cash = stats?.cash || 0;
  const k = Math.min(1, cash / need);
  return (
    <Win title="Rebirth" theme="purple" icon={<RebirthIcon size={58} />} className="v-rebirth">
      <div className="v-rb">
        <div className="v-rb-col"><b className="vs">Rebirth {n}</b><div className="v-rb-tile"><MiscArt kind="stack" size={86} /><span className="vs">{fmt(rebirthMult(n))}x</span></div></div>
        <span className="v-rb-arrow vs">&gt;</span>
        <div className="v-rb-col"><b className="vs">Rebirth {n + 1}</b><div className="v-rb-tile"><MiscArt kind="stack" size={86} /><span className="vs">{fmt(rebirthMult(n + 1))}x</span></div></div>
      </div>
      <p className="v-rb-warn">Rebirthing resets your cash!</p>
      <div className="v-rb-bar"><i style={{ width: `${k * 100}%` }} /><b className="vs">CASH ${fmt(cash)}/${fmt(need)}</b></div>
      <div className="v-rb-btns">
        <button type="button" className={`v-rb-go${k < 1 ? ' short' : ''}`} onClick={() => act().rebirth?.()}><span className="vs">REBIRTH</span><RebirthIcon size={64} /></button>
        <button type="button" className="v-rb-skip" onClick={() => act().rebirthSkip?.()}>
          <span className="vs">SKIP REBIRTH</span><RebirthIcon size={56} />
          <em className="v-keep vs">Keep cash!</em>
          <small className="v-rb-gems"><GemCoin size={16} />{REBIRTH_SKIP_GEMS}</small>
        </button>
      </div>
      <p className="v-rb-keep vs">You keep your countries and jump!</p>
    </Win>
  );
}

// ---------------------------------------------------------------- index

function allEntries() {
  const out = [];
  const seen = new Set();
  for (let s = 1; s <= 10; s++) {
    for (const t of STAGE_TIERS[s] || []) {
      if (seen.has(t.id)) continue;
      seen.add(t.id);
      out.push({ t, stage: s, spec: characterFor(t).spec });
    }
  }
  return out;
}

export function VidIndex() {
  const { meta } = useUi();
  const found = meta?.discovered || {};
  const claimed = meta?.claimed || {};
  const [mut, setMut] = useState('Normal');
  const list = useMemo(allEntries, []);
  const nFound = list.filter((e) => found[e.t.id]).length;
  return (
    <div className="v-wrap" onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="v-index-side">
        {MUTATIONS.map(([n, c, d]) => (
          <button type="button" key={n} className={`v-mut${mut === n ? ' on' : ''}`} onClick={() => setMut(n)}
            style={{ background: c === 'stripes' ? `repeating-linear-gradient(135deg, #fff 0 14px, ${d} 14px 28px)` : `linear-gradient(${c}, ${d})` }}>
            <span className="vs">{n}</span>
          </button>
        ))}
      </div>
      <div className="v-win v-index">
        <div className="v-bar blue">
          <h2 className="vs">Index</h2>
          <span className="v-count vs">{mut === 'Normal' ? nFound : 0}/{list.length * MUTATIONS.length}</span>
          <button type="button" className="v-x" onClick={close} aria-label="Close"><span className="vs">X</span></button>
        </div>
        <div className="v-body">
          <div className="v-index-grid">
            {list.map((e) => {
              const has = mut === 'Normal' && !!found[e.t.id];
              const toClaim = has && !claimed[e.t.id];
              return (
                <button type="button" key={e.t.id} className={`v-cell${has ? ' has' : ''}`} onClick={() => toClaim && act().indexClaim?.(e.t.id)}>
                  {!has && <span className="v-q vs">???</span>}
                  {has && <span className="v-cell-name vs">{e.spec.name}</span>}
                  <CharacterArt spec={e.spec} size={64} dark={!has} />
                  <b className="vs">{mut}</b>
                  <i className="vs" style={{ color: RARITY[e.t.name] || e.t.labelColor || '#fff' }}>{e.t.name}</i>
                  {toClaim && <em className="v-bang">!</em>}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- daily reward

function DailyArt({ d }) {
  if (d.kind === 'cash') return <MiscArt kind="stack" size={86} />;
  if (d.kind === 'egg') return d.day === 2 ? <LuckyBlockArt kind="crimson" size={80} /> : <CharacterArt spec={characterFor(STAGE_TIERS[10][0]).spec} size={72} />;
  if (d.kind === 'jump') return <MiscArt kind="coin" size={80} />;
  if (d.kind === 'boost') return <PassArt kind="money2x" size={82} />;
  return <MiscArt kind="trampoline" size={110} />;
}

export function VidDaily() {
  const { meta } = useUi();
  const n = meta?.daily?.n || 0, last = meta?.daily?.last || 0;
  const today = n % DAILY.length;
  const ready = !last || Date.now() - last >= DAILY_EVERY;
  const wait = Math.max(0, DAILY_EVERY - (Date.now() - last));
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  const h = Math.floor(wait / 3600000), m = Math.floor((wait % 3600000) / 60000), s = Math.floor((wait % 60000) / 1000);
  return (
    <Win title="Daily Reward" icon={<DailyIcon size={56} />} className="v-daily">
      <div className="v-days">
        {DAILY.map((d, i) => {
          const done = i < today;
          const now = i === today;
          return (
            <div key={d.day} className={`v-day ${d.theme}${d.day === 7 ? ' big' : ''}`}>
              <h3 className="vs">Day {d.day}</h3>
              {d.day === 7 && <b className="v-op vs">SUPER OP!</b>}
              <div className="v-day-art"><DailyArt d={d} /></div>
              <small className="vs">{d.kind === 'tramp' ? 'Admin Trampoline' : ''}</small>
              <small className="vs">{d.label}</small>
              {done ? <button type="button" className="v-claim got" disabled>Claimed ✓</button>
                : now && ready ? <button type="button" className="v-claim go" onClick={() => act().dailyClaim?.()}>Claim!</button>
                  : now ? <button type="button" className="v-claim" disabled>{h}h {m}m {s}s</button>
                    : <button type="button" className="v-claim" disabled>Locked</button>}
            </div>
          );
        })}
      </div>
    </Win>
  );
}

// ---------------------------------------------------------------- my pets (characters)

export function VidPets() {
  const { crew = [], meta, stats } = useUi();
  const slots = meta?.slots || 5, slot = slotPrice(meta?.slotsBought || 0);
  const [sel, setSel] = useState(null);
  const [sort, setSort] = useState('Rarity');
  const [trash, setTrash] = useState(null);   // (a Set while picking what to trash)
  const list = [...crew].sort((a, b) => (sort === 'Rarity' ? (b.rate || 0) - (a.rate || 0) : (b.value || 0) - (a.value || 0)));
  const active = crew.filter((c) => c.active).length;
  const pick = list.find((c) => c.id === sel);
  const tap = (c) => {
    if (!trash) { setSel(c.id); return; }
    const t = new Set(trash); if (t.has(c.id)) t.delete(c.id); else t.add(c.id); setTrash(t);
  };
  return (
    <Win title="My Pets" theme="blue" className="v-pets">
      <div className="v-pets-top">
        <span className="vs">{crew.length} Pets</span>
        <span className="vs">Equipped: {active} / {slots}</span>
        <button type="button" className={`v-plus v-slots${(stats?.cash || 0) < slot ? ' short' : ''}`} onClick={() => act().buySlots?.()}><b className="vs">+2 Slots ${fmt(slot)}</b></button>
      </div>
      <div className="v-pets-main">
        <div className="v-pets-left">
          {pick ? (<>
            <CharacterArt spec={pick.spec} size={96} />
            <b className="vs">{pick.name}</b>
            <span className="green vs">${fmt(pick.rate)}/s</span>
            <button type="button" className={`v-small-btn ${pick.active ? 'red' : 'green'}`} onClick={() => act().toggleCrew?.(pick.id)}>{pick.active ? 'Unequip' : 'Equip'}</button>
          </>) : <b className="vs">Select a pet</b>}
        </div>
        <div className="v-pets-grid">
          {!list.length && <p className="v-empty vs">No pets yet — hatch an egg!</p>}
          {list.map((c) => (
            <button type="button" key={c.id} className={`v-pet${c.active ? ' on' : ''}${sel === c.id ? ' sel' : ''}${trash?.has(c.id) ? ' trash' : ''}`} onClick={() => tap(c)}>
              <CharacterArt spec={c.spec} size={58} />
              <small className="vs">${fmt(c.rate)}/s</small>
              {c.active && <i className="v-eq">✓</i>}
            </button>
          ))}
        </div>
      </div>
      <div className="v-pets-foot">
        <button type="button" className="v-foot green" onClick={() => act().equipBest?.()}><span className="vs">Equip Best</span></button>
        <button type="button" className="v-foot yellow" onClick={() => setSort(sort === 'Rarity' ? 'Value' : 'Rarity')}><span className="vs">Sort: {sort}</span></button>
        {trash
          ? <button type="button" className="v-foot red" onClick={() => { if (trash.size) act().sellItems?.([...trash], []); setTrash(null); }}><span className="vs">{trash.size ? `Trash (${trash.size})` : 'Cancel'}</span></button>
          : <button type="button" className="v-foot red" onClick={() => setTrash(new Set())}><span className="vs">Trash</span></button>}
      </div>
    </Win>
  );
}

// ---------------------------------------------------------------- offline earnings

export function VidOffline() {
  const { offline, stats } = useUi();
  if (!offline) return null;
  const price = offlineDoublePrice(offline.amount);
  const mins = Math.max(1, Math.round(offline.away / 60));
  return (
    <div className="v-offline">
      <h2 className="vs">Offline Earnings!</h2>
      <p className="vs">While you were away ({mins >= 60 ? `${Math.floor(mins / 60)}h` : `${mins}m`}) you made..</p>
      <b className="vs">${fmt(offline.amount)}</b>
      <div className="v-offline-btns">
        <button type="button" className="v-ob green" onClick={() => act().claimOffline?.(1)}><span className="vs">Claim Earnings</span></button>
        <button type="button" className={`v-ob purple${(stats?.cash || 0) < price ? ' short' : ''}`} onClick={() => act().claimOffline?.(2)}><span className="vs">Claim Double <CashIcon size={24} /> ${fmt(price)}</span></button>
      </div>
    </div>
  );
}
