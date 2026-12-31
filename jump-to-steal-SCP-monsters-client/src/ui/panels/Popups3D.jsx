// The game's big popups, in the chunky toy-block style of the HUD: thick dark outlines, studded
// panels, glossy gradient buttons and shaded 3D-look art.
//
//   WelcomeBack   offline earnings when you come back (Claim, or x10 for Gems)
//   ShopPopup     Featured eggs, Game Passes, Speed Packs and Cash Packs (for Gems), with quick
//                 jump tabs on the side
//   IndexPopup    every stage's characters: found ones shown, the rest dark "???"; rewards to claim
//   RebirthPopup  reset your Speed for a permanent cash boost
//   GrowingPanel  the eggs growing in your frame (Hatch! when ready, Grow All for cash)
//   CrewPanel     your hatched characters, which ones are earning (equip / unequip, equip best)
//
// They read the ui store (stats, meta, pen, crew, offline) and call uiStore.actions (see Game).

import { useMemo, useRef, useState } from 'react';
import { useUi, uiStore } from '../store.js';
import { formatNumber } from '../../shared/gameData.js';
import { FEATURED, PASSES, SPEED_PACKS, CASH_PACKS, rebirthNeed, rebirthMult, REBIRTH_SKIP_GEMS, indexReward, slotPrice, OFFLINE_10X_GEMS, growAllPrice, COMMUNITY_GIFT_SPEED, COMMUNITY_GIFT_CASH } from '../../shared/shopCatalog.js';
import { STAGE_TIERS, characterFor } from '../../game/entities/Heroes.js';
import { CashStackArt, MoneyBagArt3D, CashChestArt, WingShoeArt, EggClockArt, DoubleCashArt, VipCrownArt, StarterPackArt, RebirthCashArt, GemArt, CharacterArt } from './art.jsx';
import { RebirthArt, BookArt, EggArt } from '../popupIcons.jsx';
import './panels.css';
import { Win } from '../vid/WorldPops.jsx';

const act = () => uiStore.actions || {};
const close = () => uiStore.set({ popup: null });
const fmt = formatNumber;

export const STAGE_NAMES = ['Grass Fields', 'Lantern Street', 'Anime Academy', 'Neon City', 'Ninja Village', 'Grey Bridge', 'Crown Castle', 'Sand Arena', 'Stone Fort', 'Clover Castle'];

// the frame every big popup uses: a coloured title bar and a red X
function Window({ title, theme = 'green', className = '', icon = null, children, onClose = close }) {
  return (
    <div className="p3-wrap" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`p3-win ${theme} ${className}`}>
        <div className="p3-bar">
          {icon && <span className="p3-bar-icon">{icon}</span>}
          <h2>{title}</h2>
          <button type="button" className="p3-x" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="p3-body">{children}</div>
      </div>
    </div>
  );
}

const Price = ({ gems }) => <span className="p3-price"><GemArt size={26} />{fmt(gems)}</span>;

// ---------------------------------------------------------------- welcome back
export function WelcomeBack() {
  const { offline } = useUi();
  if (!offline) return null;
  return (
    <Window title="Welcome Back!" className="welcome" onClose={() => act().claimOffline?.(1)}>
      <h3 className="p3-caption">OFFLINE EARNINGS:</h3>
      <div className="p3-art-big"><CashChestArt size={230} /></div>
      <div className="p3-cash-big">${fmt(offline.amount)}</div>
      <div className="p3-row two">
        <button type="button" className="p3-btn gold tall" onClick={() => act().claimOffline?.(10)}>
          <span className="green">x10 CASH</span>
          <span>Use <Price gems={OFFLINE_10X_GEMS} /></span>
          <span>Get ${fmt(offline.amount * 10)}</span>
        </button>
        <button type="button" className="p3-btn green huge" onClick={() => act().claimOffline?.(1)}>Claim!</button>
      </div>
      <p className="p3-foot">Come back later for more offline earnings!</p>
    </Window>
  );
}

// ---------------------------------------------------------------- shop
function featuredOdds(f) {
  const tiers = f.stages.flatMap((s) => STAGE_TIERS[s] || []);
  const total = tiers.reduce((a, t) => a + (t.weight || 1), 0);
  const list = tiers.map((t) => ({ t, pct: ((t.weight || 1) / total) * 100, spec: characterFor(t).spec })).sort((a, b) => b.pct - a.pct);
  const rare = list[list.length - 1];
  return { list: list.slice(0, Math.min(5, list.length - 1)), rare };
}
const pct = (p) => (p >= 10 ? Math.round(p) : p >= 1 ? Math.round(p) : p.toFixed(1)) + '%';

function FeaturedCard({ f }) {
  const { list, rare } = useMemo(() => featuredOdds(f), [f]);
  return (
    <div className={`p3-feat ${f.theme}`}>
      <span className="p3-new">New!</span>
      <h3 className="p3-feat-name">{f.name}</h3>
      <div className="p3-feat-odds">
        {list.map(({ t, pct: p, spec }) => (
          <div key={t.id} className="p3-odd" style={{ '--c': t.color }}>
            <CharacterArt spec={spec} size={54} />
            <b>{pct(p)}</b>
          </div>
        ))}
      </div>
      <div className="p3-rare">
        <span className="p3-rare-tag">{f.theme === 'night' ? 'RARE DROP' : 'ETERNAL'}</span>
        <div className="p3-rare-pic"><CharacterArt spec={rare.spec} size={92} /><b>{pct(rare.pct)}</b></div>
        <small>{rare.spec.name}</small>
      </div>
      <div className={`p3-feat-buys n${f.buys.length}`}>
        {f.buys.map((b) => (
          <div key={b.n} className="p3-feat-buy">
            <button type="button" className="p3-btn green" onClick={() => act().shopBuy?.('featured', f.id, b.n)}><Price gems={b.gems} /></button>
            <small>{b.n} Egg{b.n > 1 ? 's' : ''}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

const PASS_ART = { eggclock: <EggClockArt size={150} />, cash2x: <DoubleCashArt size={150} />, vip: <VipCrownArt size={150} />, starter: <StarterPackArt size={150} /> };
function PassCard({ p, owned }) {
  return (
    <div className={`p3-pass ${p.theme}`}>
      <div className="p3-pass-art">{PASS_ART[p.art]}</div>
      <div className="p3-pass-text">
        <h4>{p.name}</h4>
        <p>{p.desc.map((d, i) => (i % 2 ? <em key={i}>{d}</em> : <span key={i}>{d}</span>))}</p>
        {owned
          ? <button type="button" className="p3-btn grey" disabled>OWNED ✓</button>
          : <button type="button" className="p3-btn green" onClick={() => act().shopBuy?.('pass', p.id)}><Price gems={p.gems} /></button>}
      </div>
    </div>
  );
}

const CASH_ART = { stack1: <CashStackArt size={110} stacks={1} />, stack2: <CashStackArt size={110} stacks={2} />, stack3: <CashStackArt size={110} stacks={3} />, bag: <MoneyBagArt3D size={130} />, chest: <CashChestArt size={160} /> };

export function ShopPopup() {
  const { meta } = useUi();
  const passes = meta?.passes || {};
  const body = useRef(null);
  const refs = { featured: useRef(null), passes: useRef(null), speed: useRef(null), cash: useRef(null) };
  const jump = (k) => refs[k].current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <Window title="Shop" className="shop">
      <div className="p3-shop">
        <div className="p3-scroll" ref={body}>
          <h3 className="p3-section gold" ref={refs.featured}>-- FEATURED --</h3>
          {FEATURED.map((f) => <FeaturedCard key={f.id} f={f} />)}
          <h3 className="p3-section green" ref={refs.passes}>~Game Passes~</h3>
          <div className="p3-grid two">{PASSES.map((p) => <PassCard key={p.id} p={p} owned={!!passes[p.id]} />)}</div>
          <h3 className="p3-section blue" ref={refs.speed}>~Speed Packs~</h3>
          <div className="p3-grid three">
            {SPEED_PACKS.map((s) => (
              <div key={s.id} className="p3-tile blue">
                {s.tag && <span className="p3-tag">{s.tag}</span>}
                <WingShoeArt size={130} color={s.color[0]} dark={s.color[1]} />
                <b>+{fmt(s.add)} SPEED</b>
                <button type="button" className="p3-btn green" onClick={() => act().shopBuy?.('speed', s.id)}><Price gems={s.gems} /></button>
              </div>
            ))}
          </div>
          <h3 className="p3-section green" ref={refs.cash}>~Cash Packs~</h3>
          <div className="p3-grid cash">
            {CASH_PACKS.map((c) => (
              <div key={c.id} className={`p3-tile green${c.wide ? ' wide' : ''}`}>
                {CASH_ART[c.art]}
                <b>${fmt(c.add)}</b>
                <button type="button" className="p3-btn green" onClick={() => act().shopBuy?.('cash', c.id)}><Price gems={c.gems} /></button>
              </div>
            ))}
          </div>
        </div>
        <div className="p3-side">
          <button type="button" onClick={() => jump('featured')}><span className="p3-side-ico tag">%</span><b>Featured</b></button>
          <button type="button" onClick={() => jump('speed')}><WingShoeArt size={70} /><b>Speed</b></button>
          <button type="button" onClick={() => jump('cash')}><CashStackArt size={64} stacks={2} /><b>Money</b></button>
        </div>
      </div>
    </Window>
  );
}

// ---------------------------------------------------------------- index
function stageEntries(stage) {
  const seen = new Set();
  const tiers = (STAGE_TIERS[stage] || []).filter((t) => !seen.has(t.id) && seen.add(t.id));
  const total = tiers.reduce((a, t) => a + (t.weight || 1), 0);
  return tiers.map((t, k) => ({ t, k, spec: characterFor(t).spec, pct: ((t.weight || 1) / total) * 100, reward: indexReward(t, stage, k) }));
}
const RARITY_BG = { Common: '#5a5a66', Uncommon: '#2a8a3a', Rare: '#1a4ad8', Epic: '#7a1ad8', Legendary: '#c89a10', Mythic: '#d81a5a', Secret: '#14141a' };

export function IndexPopup() {
  const { meta } = useUi();
  const found = meta?.discovered || {};
  const claimed = meta?.claimed || {};
  const [stage, setStage] = useState(1);
  const entries = useMemo(() => stageEntries(stage), [stage]);
  const [pick, setPick] = useState(null);
  const sel = entries.find((e) => e.t.id === pick) || entries.find((e) => found[e.t.id]) || entries[0];
  const nFound = entries.filter((e) => found[e.t.id]).length;
  const toClaim = Object.keys(found).filter((id) => !claimed[id]).length;
  return (
    <Window title="Index" theme="blue" className="index">
      <div className="p3-index">
        <div className="p3-index-left">
          <div className="p3-index-top">
            <div className={`p3-stagepic s${stage}`}>
              <button type="button" className="p3-arrow l" disabled={stage <= 1} onClick={() => { setStage(stage - 1); setPick(null); }}>‹</button>
              <button type="button" className="p3-arrow r" disabled={stage >= 10} onClick={() => { setStage(stage + 1); setPick(null); }}>›</button>
              <span>Stage {stage}: {STAGE_NAMES[stage - 1]}</span>
            </div>
            <div className="p3-index-grid">
              {entries.map((e) => {
                const has = !!found[e.t.id];
                return (
                  <button type="button" key={e.t.id} className={`p3-cell${sel?.t.id === e.t.id ? ' on' : ''}`} style={{ background: `linear-gradient(${RARITY_BG[e.t.name] || '#3a3a48'}, #14141a)` }} onClick={() => setPick(e.t.id)}>
                    <small>{has ? e.spec.name : '???'}</small>
                    <CharacterArt spec={e.spec} size={46} dark={!has} />
                    {has && !claimed[e.t.id] && <i className="p3-dot" />}
                  </button>
                );
              })}
              <div className="p3-progress">
                <i style={{ width: `${(nFound / entries.length) * 100}%` }} />
                <b>{nFound}/{entries.length}</b>
              </div>
            </div>
          </div>
          <button type="button" className="p3-btn blue wide" disabled={!toClaim} onClick={() => act().indexClaim?.()}>
            <span className="p3-btn-ico"><BookArt size={56} /></span>Claim!{toClaim ? `(${toClaim})` : ''}
          </button>
        </div>
        {sel && (
          <div className="p3-index-right">
            <div className="p3-detail">
              <div className="p3-detail-pic"><CharacterArt spec={sel.spec} size={84} dark={!found[sel.t.id]} /></div>
              <h4>{found[sel.t.id] ? sel.spec.name : '???'}</h4>
              <p style={{ color: sel.t.color === '#1a1a22' ? '#4dffa6' : sel.t.color }}>{sel.t.name} <span>{pct(sel.pct)}</span></p>
              <b className="green">${fmt(sel.t.rate)}/s</b>
            </div>
            <div className="p3-rewards">
              <small>Rewards:</small>
              <div className="p3-row two">
                <div className="p3-reward"><WingShoeArt size={52} /><b>+{fmt(sel.reward.speed)}</b></div>
                <div className="p3-reward"><CashStackArt size={46} stacks={1} /><b>+{fmt(sel.reward.cash)}$</b></div>
              </div>
              <button type="button" className="p3-btn white" disabled={!found[sel.t.id] || claimed[sel.t.id]} onClick={() => act().indexClaim?.(sel.t.id)}>
                {claimed[sel.t.id] ? 'Claimed' : 'Claim!'}
              </button>
            </div>
          </div>
        )}
      </div>
    </Window>
  );
}

// ---------------------------------------------------------------- rebirth
export function RebirthPopup() {
  const { meta, stats } = useUi();
  const n = meta?.rebirths || 0;
  const need = rebirthNeed(n);
  const k = Math.min(1, (stats?.speed || 0) / need);
  return (
    <Window title="REBIRTH" theme="blue" className="rebirth" icon={<RebirthArt size={44} />}>
      <h3 className="p3-caption">REBIRTH TO UNLOCK:</h3>
      <div className="p3-art-big"><RebirthCashArt size={170} /></div>
      <div className="p3-cash-big small">x{fmt(rebirthMult(n + 1))} Cash</div>
      <div className="p3-bigbar"><i style={{ width: `${k * 100}%` }} /><b>REBIRTH {n} (Speed {fmt(stats?.speed || 0)} / {fmt(need)})</b></div>
      <div className="p3-row two">
        <button type="button" className="p3-btn red big" disabled={k < 1} onClick={() => act().rebirth?.()}><RebirthArt size={34} /> REBIRTH</button>
        <button type="button" className="p3-btn gold big" onClick={() => act().rebirthSkip?.()}>★ SKIP <Price gems={REBIRTH_SKIP_GEMS} /></button>
      </div>
      <p className="p3-foot">Only Speed resets! Keep your frame, trampoline and characters.</p>
    </Window>
  );
}

// ---------------------------------------------------------------- frame full
// Every floor of the frame has its six: upgrade the frame for another floor.
// A near-empty room: another room has more players and a free plot. Move there (everything you have
// is saved and comes with you) or stay.
export function MoveRoomPopup() {
  const { moveRoom: m } = useUi();
  if (!m) return null;
  return (
    <Win title="Play with more people?" icon="littleman" tone="blue" className="k-move" onClose={() => act().stayInRoom?.()}>
      <div className="p3-move">
        <p>{m.here <= 1 ? 'You are the only one in this server.' : `Only ${m.here} players are in this server.`}</p>
        <p>Another server has <b>{m.players}/{m.max}</b> players and a free plot for you!</p>
        <small>All your characters, cash and upgrades are saved and come with you.</small>
        <div className="p3-move-btns">
          <button type="button" className="k-btn lime" onClick={() => act().moveRoom?.()}><b className="kt">Join them!</b></button>
          <button type="button" className="k-btn grey" onClick={() => act().stayInRoom?.()}><b className="kt">Stay here</b></button>
        </div>
      </div>
    </Win>
  );
}

export function FrameFullPopup() {
  const { frameFull: f, stats } = useUi();
  if (!f) return null;
  const can = f.next && (stats?.cash || 0) >= f.price;
  return (
    <Win title="Frame Full!" icon="house" tone="blue" className="k-full">
      <div className="p3-ff">
        <div className="p3-ff-art" style={{ '--c': f.color }}>
          {Array.from({ length: f.floors }, (_, i) => (
            <div key={i} className="p3-ff-floor">{Array.from({ length: f.cap }, (__, j) => <EggArt key={j} color="#ffe9b0" size={20} />)}</div>
          ))}
          {f.next && <div className="p3-ff-floor new">+ NEW FLOOR</div>}
        </div>
        <div className="p3-ff-text">
          <h3>Every floor has {f.cap} eggs!</h3>
          <p>Each floor of your frame holds <em>{f.cap}</em>. {f.next ? <>Upgrade to <b style={{ color: f.color }}>{f.next}</b> for a <em>new floor</em>!</> : 'Your frame is at the top level!'}</p>
          {f.next && (
            <button type="button" className={`k-btn lime${can ? '' : ' short'}`} disabled={!can} onClick={() => act().upgradeFrameNow?.()}><b className="kt">
              Upgrade Frame ${fmt(f.price)}</b>
            </button>
          )}
          {f.next && !can && <small className="p3-ff-need">You need ${fmt(f.price - (stats?.cash || 0))} more cash</small>}
        </div>
      </div>
    </Win>
  );
}

// ---------------------------------------------------------------- the hub's shops

// SELL: your characters (and growing eggs) as cards; pick some (or Select All), see the total, Sell.
export function SellPopup() {
  const { crew = [], pen = [] } = useUi();
  const [tab, setTab] = useState('pets');
  const [sort, setSort] = useState('value');
  const [picked, setPicked] = useState(() => new Set());
  const items = tab === 'pets'
    ? crew.map((c) => ({ key: c.id, name: c.name, sub: `$${fmt(c.rate)}/s`, kg: c.kg, value: c.value, spec: c.spec }))
    : pen.map((e) => ({ key: e.id, name: e.name, sub: e.ready ? 'Ready!' : `${e.left}s`, kg: null, value: e.value, color: e.color }));
  items.sort((a, b) => (sort === 'weight' ? (b.kg || 0) - (a.kg || 0) : b.value - a.value));
  const live = new Set(items.map((i) => i.key));
  const chosen = [...picked].filter((k) => live.has(k));
  const total = items.filter((i) => picked.has(i.key)).reduce((a, i) => a + i.value, 0);
  const toggle = (k) => setPicked((p) => { const n = new Set(p); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const all = items.length > 0 && chosen.length === items.length;
  const switchTab = (t) => { setTab(t); setPicked(new Set()); };
  const sell = () => {
    if (!chosen.length) return;
    if (tab === 'pets') act().sellItems?.(chosen, []); else act().sellItems?.([], chosen);
    setPicked(new Set());
  };
  return (
    <Window title={tab === 'pets' ? 'Sell Pets' : 'Sell Eggs'} theme="red" className="sell" icon={tab === 'pets' ? <span className="p3-paw">🐾</span> : <EggArt color="#ffb27d" size={40} />}>
      <div className="p3-sell">
        <div className="p3-sell-side">
          <small>Sort By:</small>
          <button type="button" className={`p3-btn ${sort === 'weight' ? 'green' : 'dark'} small`} onClick={() => setSort('weight')}>↓ Weight</button>
          <button type="button" className={`p3-btn ${sort === 'value' ? 'green' : 'dark'} small`} onClick={() => setSort('value')}>↓ Value</button>
          <button type="button" className={`p3-btn ${all ? 'green' : 'dark'} small`} onClick={() => setPicked(all ? new Set() : new Set(items.map((i) => i.key)))}>{all ? '✓ ' : ''}Select All</button>
        </div>
        <div className="p3-sell-grid">
          {!items.length && <p className="p3-empty">{tab === 'pets' ? 'No characters yet: hatch an egg in your frame!' : 'No eggs growing in your frame.'}</p>}
          {items.map((i) => (
            <button type="button" key={i.key} className={`p3-sellcard${picked.has(i.key) ? ' on' : ''}`} onClick={() => toggle(i.key)}>
              {i.kg != null && <small className="p3-kg">({i.kg} Kg)</small>}
              <span className="p3-sellpic">
                {i.spec ? <CharacterArt spec={i.spec} size={56} /> : <EggArt color={i.color} size={56} />}
                <em>PLACED</em>
              </span>
              <b>{i.name}</b>
              <span className="green">{i.sub}</span>
              <span className="p3-sellval">${fmt(i.value)}</span>
            </button>
          ))}
        </div>
        <div className="p3-sell-tabs">
          <button type="button" className={tab === 'eggs' ? 'on' : ''} onClick={() => switchTab('eggs')}><b>Eggs</b><EggArt color="#ffb27d" size={44} /></button>
          <button type="button" className={tab === 'pets' ? 'on' : ''} onClick={() => switchTab('pets')}><b>Pets</b><span className="p3-paw big">🐾</span></button>
        </div>
      </div>
      <div className="p3-sell-foot">
        <b>Total Value:</b>
        <CashStackArt size={52} stacks={1} />
        <b className="p3-sell-total">${fmt(total)}</b>
        <button type="button" className={`p3-btn ${chosen.length ? 'green' : 'dark'} big`} disabled={!chosen.length} onClick={sell}>Sell{chosen.length ? ` (${chosen.length})` : ''}</button>
      </div>
    </Window>
  );
}

// FREE chest: the community gift, Speed for joining (claimed once)
function StepCard({ title, children }) {
  return (
    <div className="p3-step">
      <b>{title}</b>
      <div className="p3-step-pic">{children}</div>
    </div>
  );
}
export function CommunityPopup() {
  const { meta } = useUi();
  const done = !!meta?.communityGift;
  return (
    <Window title="COMMUNITY GIFT" theme="night" className="community">
      <div className="p3-gift">
        <div className="p3-gift-art"><WingShoeArt size={170} color="#3aa8ff" dark="#1a5ad8" /><span className="p3-gift-bag" /></div>
        <div className="p3-gift-text">
          <h3>A THANK-YOU FOR JOINING</h3>
          <div className="p3-gift-amount"><span>{fmt(COMMUNITY_GIFT_SPEED)}</span> <em>SPEED!</em></div>
          <div className="p3-gift-amount"><span>+${fmt(COMMUNITY_GIFT_CASH)}</span> <em>CASH!</em></div>
        </div>
      </div>
      <div className="p3-steps">
        <StepCard title="Like the game (optional)"><span className="p3-step-ico">👍</span><span className="p3-step-line">100%</span></StepCard>
        <StepCard title="Favorite (optional)"><span className="p3-step-ico">★</span><span className="p3-step-line">Favorite</span></StepCard>
        <StepCard title="Join our community"><span className="p3-step-ico">👥</span><span className="p3-step-line btn">Join</span></StepCard>
      </div>
      <button type="button" className={`p3-btn ${done ? 'grey' : 'teal'} huge p3-gift-claim`} disabled={done} onClick={() => act().claimCommunity?.()}>{done ? 'CLAIMED ✓' : 'CLAIM!'}</button>
    </Window>
  );
}

// ---------------------------------------------------------------- the side panels
function SidePanel({ title, theme, head, children, foot }) {
  return (
    <div className={`p3-side-panel ${theme}`}>
      <button type="button" className="p3-panel-close" onClick={close} aria-label="Close">›</button>
      <div className="p3-panel">
        <div className="p3-panel-head"><h3>{title}</h3>{head}</div>
        <div className="p3-panel-list">{children}</div>
      </div>
      {foot}
    </div>
  );
}

export function GrowingPanel() {
  const { pen = [], stats } = useUi();
  return (
    <SidePanel
      title="Growing Eggs" theme="gold"
      head={<button type="button" className="p3-btn gold small" disabled={!pen.some((e) => !e.ready)} onClick={() => act().growAll?.()}>Grow All ${fmt(growAllPrice(stats?.perSec, pen.filter((e) => !e.ready).length))}</button>}
    >
      {!pen.length && <p className="p3-empty">No eggs growing. Steal an egg and press E in your frame!</p>}
      {pen.map((e) => (
        <div key={e.id} className="p3-item tan">
          <EggArt color={e.color} size={38} />
          <b>{e.name}</b>
          {e.ready
            ? <button type="button" className="p3-btn green small" onClick={() => act().hatchFromPanel?.(e.id)}>Hatch!</button>
            : <span className="p3-timer">{e.left}s</span>}
        </div>
      ))}
    </SidePanel>
  );
}

export function CrewPanel() {
  const { crew = [], meta, stats } = useUi();
  const slots = meta?.slots || 5;
  const active = crew.filter((c) => c.active).length;
  const price = slotPrice(meta?.slotsBought || 0);
  return (
    <SidePanel
      title={`${active}/${slots} Active`} theme="brown"
      head={<button type="button" className="p3-btn white small" disabled={(stats?.cash || 0) < price} onClick={() => act().buySlots?.()}>+2 EQUIP [${fmt(price)}]</button>}
      foot={<button type="button" className="p3-btn green p3-panel-foot" disabled={!crew.length} onClick={() => act().equipBest?.()}>Equip Best</button>}
    >
      {!crew.length && <p className="p3-empty">No characters yet. Hatch an egg in your frame!</p>}
      {crew.map((c) => (
        <div key={c.id} className={`p3-item dark${c.active ? '' : ' off'}`}>
          <span className="p3-item-pic"><CharacterArt spec={c.spec} size={30} /></span>
          <b>{c.name} <small>(${fmt(c.rate)}/s)</small></b>
          {c.active
            ? <button type="button" className="p3-btn red small" onClick={() => act().toggleCrew?.(c.id)}>UNEQUIP</button>
            : <button type="button" className="p3-btn green small" disabled={active >= slots} onClick={() => act().toggleCrew?.(c.id)}>EQUIP</button>}
        </div>
      ))}
    </SidePanel>
  );
}

