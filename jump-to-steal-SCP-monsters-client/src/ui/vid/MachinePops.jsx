// The windows of the lobby's stalls and machines, built like the player's own pictures of them: the
// white studded window of PrimePops.jsx with big coloured rows in it.
//
//   Jump Upgrade    +10 / +50 / +100 Jump (one, two, three shoes) and more Speed
//   Carry Upgrades  one more block at a time, and faster feet with one
//   Coil Shop       coils: more Speed and bouncy jumps; wear one, sell one, switch it off
//   Base Skins      the base in each skin's colours, each with more cash
//   Craft           this hour's recipes: three characters make one of the next rarity
//   Sell Inventory  your characters for cash
//   Sun Spinner     a wheel of six prizes, for Sun Coins or cash
//   Admin Machine   dancers, a rain of cash, treasure chests
//
// Everything is bought with the player's own cash. They read the ui store and call uiStore.actions
// (Game; systems/Machines.js); the numbers are in shared/machineCatalog.js and shopCatalog.js.

import { useEffect, useRef, useState } from 'react';
import { useUi } from '../store.js';
import { CARRY_SLOW } from '../../shared/gameData.js';
import {
  GEARS, GEAR_SELL, COIL_BOUNCES, JUMP_UPS, JUMP_MAX, jumpUpPrice, speedUpAdd, speedUpPrice, UP_BULK, jumpBulkPrice, speedBulk,
  CARRY_MORE, CARRY_UPS, carryCapOf, craftOdds, COMMUNITY_GIFT_SPEED, COMMUNITY_GIFT_CASH,
} from '../../shared/shopCatalog.js';
import { BASE_SKINS } from '../../shared/worldCatalog.js';
import {
  SPIN_COINS, SPIN_PRIZES, SPIN_BUYS, SPIN_MS, spinBuyPrice, spinCash, ADMIN_EVENTS, adminPrice, adminLeft,
  craftRecipes, craftLeft, craftRefreshPrice,
} from '../../shared/machineCatalog.js';
import { ALL_TIERS } from '../../game/util/blockOdds.js';
import { characterFor } from '../../game/entities/Heroes.js';
import { TIER_BY_ID } from '../../game/entities/RemotePlayer.js';
import { rarityFound, heroOfTier } from '../../game/systems/ShopExtras.js';
import { spinsOf } from '../../game/systems/Machines.js';
import { HeroPic, keyOfTier } from './HeroPic.jsx';
import { Icon3D } from './Icon3D.jsx';
import { Win, Btn, Price, Rank } from './PrimePops.jsx';
import { act, fmt, clock, close, useSecond, keyOfHero } from './WorldPops.jsx';
import './machinepop.css';

const keyOf = (c) => keyOfHero(c.spec?.id) || (TIER_BY_ID.has(c.tierId) ? keyOfTier(TIER_BY_ID.get(c.tierId)) : 'char:1:0');

// ---------------------------------------------------------------- bits

// your cash, standing in the window's top edge (the HUD's own is behind the window on a phone)
export function Purse({ children }) {
  const { stats } = useUi();
  return <div className="k-money">{children}<span className="k-purse"><Icon3D name="cash" size={34} /><b className="kt green">${fmt(Math.floor(stats?.cash || 0))}</b></span></div>;
}

// a row: a white tile with its picture, the name and words, the buttons at the right
function Row({ tone, pic, title, children, acts, on, className = '' }) {
  return (
    <section className={`k-card m-row ${tone} ${on ? 'on ' : ''}${className}`}>
      <span className="m-tile">{pic}</span>
      <div className="m-txt"><h3 className="kt">{title}</h3>{children}</div>
      <div className="m-acts">{acts}</div>
    </section>
  );
}
const Step = ({ a, b }) => <p className="kt m-step">{a} <i>➜</i> <b>{b}</b></p>;
// the orange price: many at once
function Bulk({ cash, note, onClick }) {
  const { stats } = useUi();
  return <Btn tone="orange" short={(stats?.cash || 0) < cash} onClick={onClick}><b className="kt">${fmt(cash)}</b><em className="kt m-many">{note}</em></Btn>;
}

// ---------------------------------------------------------------- jump and speed

export function JumpShop() {
  const { meta, stats } = useUi();
  const jump = meta?.jump || 0, speed = Math.floor(stats?.speed || 0), max = jump >= JUMP_MAX, add = speedUpAdd(speed);
  return (
    <Win title="Jump Upgrade" icon="blueshoe" tone="blue" className="m-list" over={<Purse />}>
      <div className="v-scroll k-scroll">
        {JUMP_UPS.map((u, i) => (
          <Row key={u.id} tone="blue" title={`+${u.add} Jump`} pic={<span className={`m-shoes n${i + 1}`}>{Array.from({ length: i + 1 }, (_, k) => <Icon3D key={k} name="blueshoe" size={[104, 76, 66][i]} />)}</span>}
            acts={max ? <Btn tone="grey" disabled><b className="kt">MAX</b></Btn> : <>
              <Price cash={jumpUpPrice(jump, u.add)} onClick={() => act().buyUpgrade?.(u.id)} />
              <Bulk cash={jumpBulkPrice(jump, u.add)} note={`+${u.add * UP_BULK}`} onClick={() => act().buyUpgrade?.(u.id, false, UP_BULK)} />
            </>}>
            <Step a={fmt(jump)} b={max ? 'MAX' : fmt(Math.min(JUMP_MAX, jump + u.add))} />
          </Row>
        ))}
        <Row tone="gold" title={`+${fmt(add)} Speed`} pic={<Icon3D name="bolt" size={104} />}
          acts={<>
            <Price cash={speedUpPrice(speed)} onClick={() => act().buyUpgrade?.('speed')} />
            <Bulk cash={speedBulk(speed).price} note={`x${UP_BULK}`} onClick={() => act().buyUpgrade?.('speed', false, UP_BULK)} />
          </>}>
          <Step a={fmt(speed)} b={fmt(speed + add)} />
        </Row>
      </div>
    </Win>
  );
}

// ---------------------------------------------------------------- carry

export function CarryShop() {
  const { meta } = useUi();
  const cap = carryCapOf(meta), up = CARRY_MORE[cap - 1], lv = meta?.carry || 0, fast = CARRY_UPS[lv];
  const run = (i) => `${Math.round((i < 0 ? CARRY_SLOW : CARRY_UPS[i].speed) * 100)}%`;
  return (
    <Win title="Carry Upgrades" icon="arm" className="m-list m-short" over={<Purse />}>
      <div className="v-scroll k-scroll">
        <Row tone="blue" className="big" title={up ? '+1 Carry' : 'Carry is MAX!'} pic={<Icon3D name="arm" size={134} />}
          acts={<Price cash={up?.cash} owned={!up} label="MAX" onClick={() => act().buyCarryMore?.(false)} />}>
          {up ? <Step a={cap} b={cap + 1} /> : <p className="kt m-step"><b>{cap}</b></p>}
          <p className="kt m-say">Lucky Blocks carried at once</p>
        </Row>
        <Row tone="gold" className="big" title="Carry Speed" pic={<Icon3D name="shoe" size={124} />}
          acts={<Price cash={fast?.cash} owned={!fast} label="MAX" onClick={() => act().buyCarry?.()} />}>
          {fast ? <Step a={run(lv - 1)} b={run(lv)} /> : <p className="kt m-step"><b>100%</b></p>}
          <p className="kt m-say">Your speed with a block · Level {lv}/{CARRY_UPS.length}</p>
        </Row>
      </div>
    </Win>
  );
}

// ---------------------------------------------------------------- coils

export function CoilShop() {
  const { meta } = useUi();
  const owned = meta?.gears || {}, off = !!meta?.coilOff, any = GEARS.some((g) => owned[g.id]) || meta?.passes?.coil;
  return (
    <Win title="Gear Shop" icon="purplecoil" tone="purple" className="m-list m-coils" over={<Purse />}>
      <div className="v-scroll k-scroll">
        {any && (
          <Row tone={off ? 'greyrow' : 'green'} className="slim" title={off ? 'Your coil is OFF' : 'Your coil is ON'} pic={<Icon3D name="gear" size={64} />}
            acts={<Btn tone={off ? 'lime' : 'red'} onClick={() => act().toggleCoil?.()}><b className="kt">{off ? 'Turn ON' : 'Disable'}</b></Btn>} />
        )}
        {GEARS.map((g) => {
          const has = !!owned[g.id], on = has && meta?.gear === g.id;
          return (
            <Row key={g.id} tone="orange" on={on} title={g.name} pic={<Icon3D name={`coil-${g.id}`} size={108} />}
              acts={has ? <>
                <Btn tone={on ? 'orange' : 'lime'} disabled={on} onClick={() => act().equipGear?.(g.id)}><b className="kt">{on ? 'Equipped' : 'Equip'}</b></Btn>
                <Btn tone="red" onClick={() => act().sellGear?.(g.id)}><b className="kt">Sell ${fmt(Math.round(g.cash * GEAR_SELL))}</b></Btn>
              </> : <Price cash={g.cash} onClick={() => act().buyGear?.(g.id)} />}>
              <p className="kt m-pct">+{g.pct}% Speed</p>
              <p className="kt m-say">Every jump bounces {COIL_BOUNCES} more times</p>
            </Row>
          );
        })}
      </div>
    </Win>
  );
}

// ---------------------------------------------------------------- base skins

export function BaseSkins() {
  const { meta } = useUi();
  const on = meta?.skin || 'default';
  return (
    <Win title="Base Skins" icon="house" className="m-list" over={<Purse />}>
      <div className="v-scroll k-scroll">
        {BASE_SKINS.map((s) => {
          const f = s.need && rarityFound(meta, s.need), free = !s.need || f.have >= f.all, mine = free || meta?.skins?.[s.id];
          return (
            <Row key={s.id} tone="indigo" on={on === s.id} title={s.name} pic={<Icon3D name={`base-${s.id}`} size={124} />}
              acts={<>
                <span className="kt m-bonus"><Icon3D name="cash" size={36} />+{s.pct}% Cash</span>
                {mine
                  ? <Btn tone={on === s.id ? 'orange' : 'lime'} disabled={on === s.id} onClick={() => act().equipSkin?.(s.id)}><b className="kt">{on === s.id ? 'Equipped' : 'Equip'}</b></Btn>
                  : <Price cash={s.cash} onClick={() => act().storeBuy?.('skin', s.id)} />}
              </>}>
              <p className="kt m-say">{!s.need ? 'Always yours' : mine ? 'Unlocked!' : <>Discover <b>{f.have}/{f.all}</b> {s.need} characters to unlock it for free</>}</p>
            </Row>
          );
        })}
      </div>
    </Win>
  );
}

// ---------------------------------------------------------------- craft

const RANK_TONE = { Uncommon: 'green', Rare: 'blue', Epic: 'epic', Legendary: 'gold', Mythic: 'red' };
export function CraftBench() {
  const { meta, stats, crew = [] } = useUi();
  useSecond();
  const list = craftRecipes(ALL_TIERS, meta);
  const [at, setAt] = useState(0);                  // 0: the Lucky Block; then the recipes
  const r = at ? list[at - 1] : null, n = r ? r.n : 4;
  // the characters that go in: the ones picked, the rest by itself from the poorest
  const fits = crew.filter((c) => !r || TIER_BY_ID.get(c.tierId)?.name === r.from).sort((a, b) => a.rate - b.rate);
  const [out, setOut] = useState([]);               // (tapped away: not these)
  const inside = fits.filter((c) => !out.includes(c.id)).slice(0, n), full = inside.length === n;
  const tiers = inside.map((c) => TIER_BY_ID.get(c.tierId)).filter(Boolean);
  const odds = !r && full ? craftOdds(tiers.map((t) => characterFor(t).stage), new Set(tiers.map((t) => t.name)).size === 1) : null;
  const pick = (i) => { setAt(i); setOut([]); };
  // (a tap on one of them puts the next one in its place)
  const swap = (c) => setOut((o) => (fits.length - o.length > n ? [...o, c.id] : []));
  const made = r && TIER_BY_ID.get(r.id), refresh = craftRefreshPrice(stats?.perSec);
  const go = () => { if (!full) return; if (r) act().craftHero?.(r.id, inside.map((c) => c.id)); else act().craft?.(inside.map((c) => c.id)); setOut([]); };
  return (
    <Win title="Craft" icon="workbench" tone="blue" className="m-craft" over={<Purse><Btn tone="violet" className="m-refresh" short={(stats?.cash || 0) < refresh} onClick={() => act().craftRefresh?.()}><b className="kt">Refresh ${fmt(refresh)}</b></Btn></Purse>}>
      <p className="kt m-clock">New recipes: {clock(craftLeft())}</p>
      <div className="m-bench">
        <div className="v-scroll m-recipes">
          <button type="button" className={`k-card m-recipe mint${at === 0 ? ' sel' : ''}`} onClick={() => pick(0)}><Icon3D name="block-sunny" size={82} /><b className="kt">Lucky Block</b></button>
          {list.map((x, i) => { const t = TIER_BY_ID.get(x.id); return (
            <button type="button" key={i} className={`k-card m-recipe ${RANK_TONE[t.name] || 'blue'}${at === i + 1 ? ' sel' : ''}`} onClick={() => pick(i + 1)}><HeroPic k={keyOfTier(t)} view="full" size={88} /><b className="kt">{heroOfTier(t).name}</b></button>
          ); })}
        </div>
        <div className="m-make">
          <h3 className="kt">Selected:</h3>
          <div className="m-made">
            {made ? <HeroPic k={keyOfTier(made)} view="full" size={128} /> : <Icon3D name="block-sunny" size={122} />}
            <div><b className="kt">{made ? heroOfTier(made).name : 'Lucky Block'}</b>{made ? <><Rank>{made.name}</Rank><em className="kt green">${fmt(made.rate)}/s</em></> : <em className="kt">{odds ? odds.map((o) => `Stage ${o.stage}: ${Math.round(o.p * 100)}%`).join('  ') : 'Better characters, better block'}</em>}</div>
          </div>
          <h3 className="kt">Characters Needed: <span className={full ? 'm-yes' : 'm-no'}>{inside.length}/{n}</span></h3>
          <div className="m-need">
            {Array.from({ length: n }, (_, i) => { const c = inside[i]; return (
              <button type="button" key={i} className={`k-cell ${c ? 'rare' : 'none'}`} disabled={!c} onClick={() => swap(c)}>
                {c ? <HeroPic k={keyOf(c)} view="full" size={92} /> : <span className="kt m-q">?</span>}<b className="kt">{c ? c.name : r ? r.from : 'Any'}</b>
              </button>
            ); })}
          </div>
          <Btn tone={full ? 'lime' : 'grey'} className="m-go" disabled={!full} onClick={go}><b className="kt">Craft</b></Btn>
        </div>
      </div>
    </Win>
  );
}

// ---------------------------------------------------------------- sell

export function SellShop() {
  const { crew = [] } = useUi();
  const [picked, setPicked] = useState([]);
  const live = crew.filter((c) => picked.includes(c.id)), some = live.length > 0;
  const worth = (some ? live : crew).reduce((a, c) => a + (c.value || 0), 0);
  const [sure, setSure] = useState(false);          // (Sell All asks once)
  const sell = () => {
    if (!some && !sure && crew.length > 1) { setSure(true); return; }
    act().sellItems?.((some ? live : crew).map((c) => c.id), []); setPicked([]); setSure(false);
  };
  return (
    <Win title="Sell Inventory" icon="stall" tone="lime" className="m-list m-sell" over={<Purse />}>
      <div className="v-scroll m-items">
        {!crew.length && <p className="kt m-none">No characters to sell yet: steal a Lucky Block from the track!</p>}
        {crew.map((c) => (
          <button type="button" key={c.id} className={`k-cell m-item ${(TIER_BY_ID.get(c.tierId)?.name || 'rare').toLowerCase()}${picked.includes(c.id) ? ' sel' : ''}`} onClick={() => { setSure(false); setPicked((p) => (p.includes(c.id) ? p.filter((x) => x !== c.id) : [...p, c.id])); }}>
            <HeroPic k={keyOf(c)} view="full" size={104} />
            <b className="kt">{c.name}</b><em className="kt green">${fmt(c.value)}</em>
            {picked.includes(c.id) && <i className="kt m-tick">✓</i>}
          </button>
        ))}
      </div>
      <div className="m-foot">
        <p className="kt">{some ? `Sell ${live.length} selected` : 'Sell Inventory'}<br />Worth: <b className="m-yes">${fmt(worth)}</b></p>
        <Btn tone={sure ? 'red' : 'lime'} disabled={!crew.length} onClick={sell}><b className="kt">{some ? 'Sell' : sure ? 'Sure? Sell All' : 'Sell All'}</b></Btn>
      </div>
    </Win>
  );
}

// ---------------------------------------------------------------- the Sun Spinner

export function SunSpinner() {
  const { meta, stats } = useUi();
  const perSec = stats?.perSec || 0, spins = spinsOf(meta), coins = meta?.raidCoins || 0;
  const [turn, setTurn] = useState(0), [odds, setOdds] = useState(false), [busy, setBusy] = useState(false), [won, setWon] = useState(-1);
  const t = useRef(0);
  useEffect(() => () => clearTimeout(t.current), []);
  const spin = () => {
    if (busy) return;
    const i = act().spin?.() ?? -1;
    if (i < 0) return;
    setBusy(true); setWon(-1);
    // (to the middle of its piece, a little off it, after five full turns)
    setTurn((a) => Math.ceil(a / 360) * 360 + 1800 - i * 60 + (Math.random() - 0.5) * 36);
    t.current = setTimeout(() => { setBusy(false); setWon(i); }, SPIN_MS + 100);
  };
  const name = (p) => p.name || (p.cash ? `$${fmt(spinCash(p, perSec))}` : heroOfTier(TIER_BY_ID.get(p.tier)).name);
  return (
    <div className="v-wrap k-wrap" onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="v-win k-win m-spin" role="dialog" aria-label="Sun Spinner">
        <h2 className="kt m-spin-title">Sun Spinner</h2>
        <button type="button" className="k-btn grey m-ask" onClick={() => setOdds(!odds)} aria-label="Chances"><b className="kt">?</b></button>
        <button type="button" className="k-x" onClick={close} aria-label="Close"><span className="kt">X</span></button>
        <div className="m-sun">
          <i className="m-beams" />
          <div className="m-wheel" style={{ transform: `rotate(${turn}deg)`, transitionDuration: `${SPIN_MS}ms` }}>
            {SPIN_PRIZES.map((p, i) => (
              <div key={p.id} className={`m-prize${won === i ? ' won' : ''}`} style={{ rotate: `${i * 60}deg` }}>
                <b className={`kt${p.id === 'block' ? ' sky' : ''}`}>{name(p)}</b>{p.sub && <small className="kt">{p.sub}</small>}
                {p.tier ? <HeroPic k={keyOfTier(TIER_BY_ID.get(p.tier))} view="full" size={138} /> : <Icon3D name={p.icon} size={118} />}
              </div>
            ))}
          </div>
          <i className="m-pin" />
          {odds && <div className="m-odds" onClick={() => setOdds(false)}><h3 className="kt">Chances</h3>{SPIN_PRIZES.map((p) => <p key={p.id} className="kt">{name(p)}{p.sub ? ` ${p.sub}` : ''}<b>{Math.round(p.p * 100)}%</b></p>)}</div>}
        </div>
        <p className="kt m-spins">Your Spins: {spins} <span><Icon3D name="suncoin" size={36} />{fmt(coins)}</span></p>
        <div className="m-spin-buys">
          {SPIN_BUYS.map((b, i) => (
            <Btn key={b.n} tone="orange" className="footed" style={{ order: i * 2 }} short={(stats?.cash || 0) < spinBuyPrice(b, perSec)} onClick={() => act().buySpins?.(b.n)}>
              <b className="kt">${fmt(spinBuyPrice(b, perSec))}</b><small className="kt">Buy {b.n}</small>
            </Btn>
          ))}
          <Btn tone="lime" className="m-go" style={{ order: 1 }} disabled={busy} short={!spins && coins < SPIN_COINS} onClick={spin}><b className="kt">Spin</b>{!spins && <><Icon3D name="suncoin" size={46} /><b className="kt">{SPIN_COINS}</b></>}</Btn>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the Admin Machine

export function AdminMachine() {
  const { meta, stats } = useUi();
  useSecond();
  return (
    <Win title="SCP Machine" icon="boom" tone="magenta" className="m-list" over={<Purse />}>
      <div className="v-scroll k-scroll">
        {ADMIN_EVENTS.map((e) => { const left = adminLeft(e, meta); return (
          <Row key={e.id} tone={e.look} className="big" title={e.name} pic={<Icon3D name={e.icon} size={124} />}
            acts={<><span className={`m-tag ${e.tone}`}><b className="kt">{e.tag}</b></span>
              {left > 0 ? <Btn tone="grey" disabled><b className="kt">{clock(left).slice(3)}</b></Btn> : <Bulk cash={adminPrice(e, stats?.perSec)} onClick={() => act().adminEvent?.(e.id)} />}</>}>
            <p className="kt m-say">{e.desc}</p>
          </Row>
        ); })}
      </div>
    </Win>
  );
}

// ---------------------------------------------------------------- Like + Join: a present, once

export function CommunityPopup() {
  const { meta } = useUi();
  const done = !!meta?.communityGift;
  return (
    <Win title="Like + Join Reward" icon="present" className="m-gift">
      <section className="k-card gold m-present">
        <Icon3D name="present" size={170} className="k-bob" />
        <div><h3 className="kt">A thank-you for joining!</h3><p className="kt"><Icon3D name="bolt" size={54} />+{fmt(COMMUNITY_GIFT_SPEED)} Speed</p><p className="kt green"><Icon3D name="cash" size={54} />+${fmt(COMMUNITY_GIFT_CASH)} Cash</p></div>
      </section>
      <div className="m-steps">{[['👍', 'Like the game'], ['⭐', 'Favorite it'], ['👥', 'Join our community']].map(([e, s]) => <span key={s} className="k-card blue"><i>{e}</i><b className="kt">{s}</b></span>)}</div>
      <Btn tone={done ? 'grey' : 'lime'} className="m-go" disabled={done} onClick={() => act().claimCommunity?.()}><b className="kt">{done ? 'CLAIMED ✓' : 'CLAIM!'}</b></Btn>
    </Win>
  );
}
