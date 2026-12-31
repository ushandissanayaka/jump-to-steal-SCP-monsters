// The windows behind the screen's own buttons, built like the reference video of 31 December
// (Screen Recording 2026-12-31 092323): a dark see-through window with a thick black edge, a studded
// bar in its own colour across the top with the icon and the title, and a square red X at its end.
//
//   Prime Shop       three Lucky Blocks, the Starter and Pro Packs, V.I.P, Auto Collect, x2 Money, cash;
//                    further down the other blocks, boosts and passes
//   SCP Index        every monster, black until found; the mutations' buttons stand left of the window
//   Rebirth          Rebirth n -> n + 1, how near your Jump is, Rebirth / Skip Rebirth
//   Trading          the players in your room, and the trade itself; requests on / off under it
//   Daily Rewards    seven days: cash, then a better character every day
//   Set Jump         a slider for how much of your Jump to use, and MAX
//
// Everything is paid with the player's own cash ($). They read the ui store and call uiStore.actions
// (Game; systems/ShopExtras.js); the numbers are in shared/worldCatalog.js and storeCatalog.js.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useUi, uiStore } from '../store.js';
import { STORE_PASSES, JUMP2X, BUNDLE, BOOSTS, PRESENTS, PET_EXTRAS, PACKS, MUTATIONS, MUT_MULT, DAILY, DAILY_EVERY } from '../../shared/storeCatalog.js';
import {
  WORLD_BLOCKS, COOL_BLOCK, SHOP_HEROES, FREE_HERO, passById, passPrice, GIFT_PASSES, CASH_BAGS, MONEY_BOOSTS, FREE_MONEY, freeMoneyLeft,
  TIME_SKIPS, skipAdd, skipPrice, JAIL, COLLECT_EVERY, collectReward, rebirthSkipPrice, TRADE_MAX,
} from '../../shared/worldCatalog.js';
import { rebirthNeed, rebirthMult } from '../../shared/shopCatalog.js';
import { TIER_BY_ID } from '../../game/entities/RemotePlayer.js';
import { SUPER_BY_ID } from '../../game/entities/BlockHeroes.js';
import { blockOdds, ALL_TIERS } from '../../game/util/blockOdds.js';
import { foundCount, heroOfTier } from '../../game/systems/ShopExtras.js';
import { HeroPic, keyOfTier } from './HeroPic.jsx';
import { Icon3D } from './Icon3D.jsx';
import { luckOf, isOn } from './VidUI.jsx';
import { act, fmt, pct, clock, close, useSecond, keyOfHero, WinBar } from './WorldPops.jsx';
import './primepop.css';

const buy = (kind, id, n) => act().storeBuy?.(kind, id, n);
const blockById = (id) => WORLD_BLOCKS.find((b) => b.id === id);
const dollars = (n) => `$${n.toLocaleString('en-US')}`;
const nameOf = (id) => heroOfTier(TIER_BY_ID.get(id)).name;

// ---------------------------------------------------------------- bits

// side: what stands beside the window; under: what hangs below it; note: words in the bar, left of the X
export function Win({ title, icon, tone = 'orange', className = '', style, note, side, under, over, children, onClose = close }) {
  return (
    <div className={`v-wrap k-wrap${className.includes('k-jump') ? ' clear' : ''}`} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`v-win k-win ${className}`} style={style} role="dialog" aria-label={title}>
        <WinBar {...{ title, icon, tone, onClose }}>{note && <span className="kt q-note">{note}</span>}</WinBar>
        {side}
        <div className="v-body k-body">{children}</div>
        {over}
        {under && <div className="k-under">{under}</div>}
      </div>
    </div>
  );
}

// a glossy studded button
export const Btn = ({ tone = 'lime', short, className = '', children, ...rest }) => <button type="button" className={`k-btn ${tone}${short ? ' short' : ''} ${className}`} {...rest}>{children}</button>;

// the price in your own dollars: paler while you cannot pay it, grey once it is yours; was: the old price in red
export function Price({ cash, was, owned, label, foot, onClick, className = '' }) {
  const { stats } = useUi();
  if (owned) return <Btn tone="grey" disabled className={className}><b className="kt">{label || 'OWNED'}</b></Btn>;
  return (
    <Btn className={`${foot ? 'footed ' : ''}${className}`} short={(stats?.cash || 0) < cash} onClick={onClick}>
      {was && <s className="kt">${fmt(was)}</s>}
      <b className="kt">{cash === 0 ? 'FREE' : `$${fmt(cash)}`}</b>
      {foot && <small className="kt">{foot}</small>}
    </Btn>
  );
}

const Rays = () => <i className="k-rays" />;
const RARE = { Common: 'common', Uncommon: 'uncommon', Rare: 'rare', Epic: 'epic', Legendary: 'legendary', Mythic: 'mythic', Secret: 'secret', Cosmic: 'cosmic' };
export const Rank = ({ children, className = '' }) => <b className={`k-grad r-${String(children).toLowerCase()} ${className}`} data-t={children}>{children}</b>;
const Rainbow = ({ children, className = '' }) => <b className={`k-grad r-rainbow ${className}`} data-t={children}>{children}</b>;

// ---------------------------------------------------------------- shop

// the wide panel at the top: the block, its four characters with their chances, and the three prices
function CoolPanel() {
  const b = COOL_BLOCK, tone = ['epic', 'epic', 'gold', 'red'];
  return (
    <section className="k-card k-cool">
      <Icon3D name="block-cool" size={190} className="k-bob k-cool-pic" />
      <h3 className="kt">{b.name} Lucky Block</h3>
      <Rainbow className="k-limited">Limited!</Rainbow>
      <div className="k-cool-odds">
        {b.odds.map(([id, p], i) => <span key={id} className={`k-cell ${tone[i]}`} title={nameOf(id)}><HeroPic k={keyOfTier(TIER_BY_ID.get(id))} view="full" size={82} /><b className="kt">{Math.round(p * 100)}%</b></span>)}
      </div>
      <div className="k-cool-buys">{b.buys.map((x) => <Price key={x.n} cash={x.cash} was={x.was} foot={`${x.n} Block${x.n > 1 ? 's' : ''}`} onClick={() => buy('world', b.id, x.n)} />)}</div>
    </section>
  );
}

// a Lucky Block's card: the block on its rays, what it can give running past in black, the price.
// The little chip takes one, three or nine at once (three and nine come cheaper each)
const BLOCK_TONE = { secret: 'sunset', eternal: 'red', divine: 'orange', ethereal: 'violet', zenith: 'blue', cosmic: 'epic', omniversal: 'pink', primordial: 'mint', transcendent: 'gold' };
function BlockCard({ b, luck, one }) {
  const odds = useMemo(() => blockOdds(b.stages, luck), [b, luck]);
  const [k, setK] = useState(0);
  return (
    <div className={`k-card k-block ${BLOCK_TONE[b.id]}`}>
      <Rays />
      <h3 className="kt"><small>{b.name}</small>Lucky Block</h3>
      <Icon3D name={`block-${b.id}`} size={132} className="k-bob k-block-pic" />
      <div className="w-run k-run"><div className="w-run-in" style={{ '--n': odds.length }}>
        {[...odds, ...odds].map(({ t, p }, i) => <span key={i} title={heroOfTier(t).name}><HeroPic k={keyOfTier(t)} view="full" size={46} /><em className="kt">{pct(p)}</em></span>)}
      </div></div>
      <div className="k-block-buy">
        <Price cash={b.buys[k].cash} onClick={() => buy('world', b.id, b.buys[k].n)} />
        {!one && <Btn tone="violet" className="k-many" onClick={() => setK((k + 1) % b.buys.length)} aria-label="How many"><b className="kt">x{b.buys[k].n}</b></Btn>}
      </div>
    </div>
  );
}

// three characters painted in every colour
function RainbowPack({ p }) {
  const { meta } = useUi();
  return (
    <section className="k-card k-rainbow">
      <em className="kt gold k-tag-top">LIMITED OFFER!</em>
      <h3><Rainbow>{`${p.name.toUpperCase()} [OP]`}</Rainbow></h3>
      <ul>{p.heroes.map(([id]) => <li key={id}><Rainbow>{`- RAINBOW ${nameOf(id).toUpperCase()} [${TIER_BY_ID.get(id).name.toUpperCase()}]`}</Rainbow></li>)}</ul>
      <Price cash={p.cash} was={p.was} owned={!!meta?.bought?.[p.id]} onClick={() => buy('pack', p.id)} />
      <div className="k-rainbow-pics">{p.heroes.map(([id]) => <HeroPic key={id} k={keyOfTier(TIER_BY_ID.get(id))} view="full" size={180} className="hue" />)}</div>
    </section>
  );
}

// what is in a pack: [picture, words]
function packItems(p) {
  const t = TIER_BY_ID.get(p.hero), hero = [<HeroPic key="h" k={keyOfTier(t)} view="full" size={82} />, `${nameOf(p.hero)} (${t.name} SCP)`];
  const cash = p.add ? [[<Icon3D key="c" name="greysafe" size={68} />, `${dollars(p.add)} Cash`]] : [];
  const pass = p.pass ? [[<Icon3D key="p" name="purplecoil" size={68} />, passById(p.pass).name]] : [];
  const blocks = p.blocks.map((id) => [<Icon3D key={id} name={`block-${id}`} size={76} />, `${blockById(id).name} Lucky Block`]);
  return p.id === 'pro' ? [...blocks, hero] : [hero, ...cash, ...blocks, ...pass];
}
function Pack({ p, note }) {
  const { meta } = useUi();
  return (
    <section className={`k-card k-pack ${p.id}`}>
      <div className="k-pack-in">{packItems(p).map(([pic, name]) => <span key={name} className="k-cell item">{pic}<b className="kt">{name}</b></span>)}</div>
      <div className="k-side"><h3 className="kt">{p.name}</h3><em className={`kt ${p.id === 'pro' ? 'sky' : 'peach'}`}>{note}</em><Price cash={p.cash} was={p.was} owned={!!meta?.bought?.[p.id]} onClick={() => buy('pack', p.id)} /></div>
    </section>
  );
}

// a wide row: its icon on rays, name, words, a tag and the price
const Wide = ({ tone, icon, name, text, tag, left, children, deal }) => (
  <section data-deal={deal || undefined} className={`k-card k-wide ${tone}${left ? ' left' : ''}`}>
    <span className="k-wide-pic"><Rays /><Icon3D name={icon} size={122} /></span>
    <div className="k-wide-txt"><h3 className="kt">{name}</h3>{typeof text === 'string' ? <p className="kt">{text}</p> : text}</div>
    <div className="k-side">{tag && <em className="kt red">{tag}</em>}<span className="k-pay">{children}</span></div>
  </section>
);
const PASS_LOOK = {
  vip: ['gold', 'vip', 'V.I.P', '+50% Cash, 1.5x Jump and a V.I.P Tag!', 'OP!'],
  money2x: ['green', 'brick', 'x2 Money Boost', 'Earn Double the Cash from SCPs!', 'Awesome Offer!'],
  collectAll: ['red', 'magnet', 'Auto Collect', 'Your ready boxes get opened for you!', 'New!'],
  money3x: ['green', 'bricks6', '+3x Money Boost', 'Boost your money even more!'],
  money4x: ['green', 'bricks9', '+4x Money Boost', 'A huge boost for your money!'],
  rebirth2x: ['pink', 'turn', 'x2 Rebirths', 'Every rebirth counts twice!'],
  boxSafe: ['blue', 'shield', 'Block Protection', '50% chance to keep your block when you are hit!'],
};
function Pass({ id, onGift }) {
  const { meta } = useUi();
  const passes = meta?.passes || {}, p = passById(id), cash = passPrice(p, passes), deal = cash < p.cash;
  const [tone, icon, name, text, tag] = PASS_LOOK[id];
  return (
    <Wide {...{ tone, icon, name, text, deal }} tag={deal ? '50% OFF!' : tag}>
      <Price cash={cash} was={deal ? p.cash : null} owned={!!passes[id]} onClick={() => buy('pass', id)} />
      {GIFT_PASSES.includes(id) && <Btn tone="violet" className="k-gift" onClick={() => onGift(id)} aria-label={`Give ${p.name} to a player`}><Icon3D name="present" size={40} /></Btn>}
    </Wide>
  );
}

// a small card: picture, name, a line of words, the price
const Card = ({ tone, icon, pic, name, desc, top, price, deal }) => (
  <div data-deal={deal || undefined} className={`k-card k-small ${tone}`}>
    <Rays /><b className="kt k-small-name" style={{ fontSize: Math.min(22, 300 / name.length) }}>{name}</b>{top && <em className="kt k-small-top">{top}</em>}
    <span className="k-small-pic">{pic || <Icon3D name={icon} size={92} />}</span>
    {desc && <small className="kt">{desc}</small>}
    {price}
  </div>
);
const EXTRA_ICON = { speed2x: 'blueshoe', coil: 'purplecoil', galaxyTrail: 'trail', cash2x: 'brick', train2x: 'bolt', carpet: 'carpet', invis: 'ghost', storage: 'backpack', equips: 'paw', hatch2x: 'egghatch' };
const Line = ({ children }) => <h3 className="kt k-line">{children}</h3>;

// who in the room gets the pass
function GiftPick({ id, onClose }) {
  const { traders } = useUi();
  const p = passById(id);
  useEffect(() => { act().listPlayers?.(); const t = setInterval(() => act().listPlayers?.(), 1000); return () => clearInterval(t); }, []);
  return (
    <div className="k-ask" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div>
        <h3 className="kt">Give {p.name} to ...</h3>
        <div className="v-scroll k-people">
          {(traders?.list || []).map((x) => <Person key={x.sid} p={x}><Btn onClick={() => { act().giftPass?.(x.sid, id); onClose(); }}><b className="kt">${fmt(p.cash)}</b></Btn></Person>)}
          {!traders?.list?.length && <p className="kt">{traders?.online ? 'You are alone in this room. Invite a friend!' : 'You are playing offline: no one to give it to.'}</p>}
        </div>
        <Btn tone="red" onClick={onClose}><b className="kt">Back</b></Btn>
      </div>
    </div>
  );
}

export function WorldShop() {
  const { meta, stats, shopTab, crew = [] } = useUi();
  useSecond();
  const [gift, setGift] = useState(null);
  const luck = luckOf(meta) / 100, perSec = stats?.perSec || 0;
  const passes = meta?.passes || {}, bought = meta?.bought || {}, stock = meta?.stock || {};
  const body = useRef(null), parts = useRef({});
  const part = (k) => (el) => { parts.current[k] = el; };
  // (a button on the HUD can open the shop at one of its parts)
  useEffect(() => {
    if (!shopTab) return undefined;
    const k = { boosts: 'items', pets: 'items', heroes: 'items', money: 'cash' }[shopTab] || shopTab;
    const t = setTimeout(() => { const el = k === 'deal' ? body.current?.querySelector('[data-deal]') : parts.current[k]; if (el && body.current) body.current.scrollTop = el.offsetTop - 8; uiStore.set({ shopTab: null }); }, 60);
    return () => clearTimeout(t);
  }, [shopTab]);
  const wait = (id) => (stock[id] || 0) - Date.now();
  const stockPrice = (it, cash, kind, was) => (wait(it.id) > 0 ? <Price owned label={clock(wait(it.id))} /> : <Price cash={cash} was={was} onClick={() => buy(kind, it.id)} />);
  const free = freeMoneyLeft(meta), mine = new Set(crew.map((c) => c.spec?.id));
  const giftHero = TIER_BY_ID.get(FREE_HERO), luckBoost = BOOSTS.find((b) => b.id === 'luck2x');
  const pack = (id) => PACKS.find((p) => p.id === id);
  const passesOf = (list) => list.map((id) => <Pass key={id} id={id} onGift={setGift} />);
  const blocks = (small) => <div className="k-three">{WORLD_BLOCKS.filter((b) => !!b.small === small).map((b) => <BlockCard key={b.id} b={b} luck={luck} one={small} />)}</div>;
  return (
    <Win title="Prime Shop!" icon="basket" className="k-shop" note={<span className="k-have">${fmt(Math.floor(stats?.cash || 0))}</span>} over={gift && <GiftPick id={gift} onClose={() => setGift(null)} />}>
      <div className="v-scroll k-scroll" ref={body}>
        <div ref={part('top')} className="k-col">{blocks(true)}</div>
        <section className="k-card gold k-warn"><Icon3D name="warn" size={50} /><b className="kt">Lucky Blocks may also roll mutations!</b><Icon3D name="warn" size={50} /></section>
        <div ref={part('starter')} className="k-col"><Pack p={pack('starter')} note="Limited Time!" /><Pack p={pack('pro')} note="Limited Time!" /></div>
        <div ref={part('passes')} className="k-col">{passesOf(['vip', 'collectAll', 'money2x'])}</div>
        <div ref={part('cash')} className="k-col">
          {CASH_BAGS.filter((b) => b.mega).slice(0, 1).map((b) => <Wide key={b.id} left tone="lime" icon="greysafe" name={`+${dollars(b.add)}`} text="Mega Cash Pack" tag={b.tag}>{stockPrice(b, b.cash, 'bag', b.was)}</Wide>)}
          <div className="k-three">{CASH_BAGS.filter((b) => !b.mega).map((b) => {
            const off = wait(b.id) > 0;
            return <button type="button" key={b.id} className="k-card lime k-cash" disabled={off} onClick={() => buy('bag', b.id)}><b className="kt">+{dollars(b.add)}</b><Icon3D name={b.art} size={124} /><em className="k-btn lime"><b className="kt">{off ? clock(wait(b.id)) : `$${fmt(b.cash)}`}</b></em></button>;
          })}</div>
          {CASH_BAGS.filter((b) => b.mega).slice(1).map((b) => <Wide key={b.id} left tone="lime" icon="greysafe" name={`+${dollars(b.add)}`} text="Giga Cash Pack" tag={b.tag}>{stockPrice(b, b.cash, 'bag')}</Wide>)}
        </div>

        <div ref={part('blocks')} className="k-col"><Line>More Lucky Blocks</Line><CoolPanel />{blocks(false)}</div>
        <div ref={part('packs')} className="k-col"><RainbowPack p={pack('rainbow')} /></div>

        <div ref={part('items')} className="k-col">
          <Line>Characters & Boosts</Line>
          <Wide tone="lime" icon="clover" name="Lucky Boost" tag={isOn(meta, 'luck2x') ? 'ON!' : 'New!'} text="x2 Luck for every Lucky Block you open!">
            <Price cash={luckBoost.cash} foot="10 minutes" onClick={() => buy('boost', 'luck2x')} />
          </Wide>
          <div className="k-three">
            <Card tone="green" icon="brick" name="x2 Money 5 min" top="FREE!" price={free > 0 ? <Price owned label={clock(free)} /> : <Price cash={0} onClick={() => buy('freeMoney')} />} desc={`Free again every ${FREE_MONEY.wait / 60_000} minutes`} />
            <Card tone="red" icon="jail" name="Jail Guardians" desc={`Every guardian locked up for ${JAIL.secs} seconds`} price={<Price cash={JAIL.cash} onClick={() => buy('jail')} />} />
            {MONEY_BOOSTS.map((m) => <Card key={m.id} tone="green" icon="bricks3" name={m.name} desc="Adds to the time you have" price={<Price cash={m.cash} onClick={() => buy('money', m.id)} />} />)}
            {!bought.freeHero && <Card tone="mint" name={heroOfTier(giftHero).name} top="FREE!" pic={<HeroPic k={keyOfTier(giftHero)} view="full" size={146} />} desc={`+$${fmt(giftHero.rate)}/s`} price={<Price cash={0} onClick={() => buy('freeHero')} />} />}
            {SHOP_HEROES.map(({ tier, cash }) => {
              const t = TIER_BY_ID.get(tier), h = heroOfTier(t);
              return <Card key={tier} tone="red" name={h.name} pic={<HeroPic k={keyOfTier(t)} view="full" size={146} />} desc={`+$${fmt(t.rate)}/s`} price={<Price cash={cash} owned={mine.has(h.id)} onClick={() => buy('hero', tier)} />} />;
            })}
            {BOOSTS.filter((b) => EXTRA_ICON[b.id]).map((b) => <Card key={b.id} tone="violet" icon={EXTRA_ICON[b.id]} name={b.name} desc={b.desc} price={<Price cash={b.cash} onClick={() => buy('boost', b.id)} />} />)}
            {PET_EXTRAS.filter((x) => EXTRA_ICON[x.id]).map((x) => <Card key={x.id} tone="blue" icon={EXTRA_ICON[x.id]} name={x.name.replace('Pet ', 'Character ')} desc={x.desc} price={<Price cash={x.cash} owned={!!(x.id === 'hatch2x' ? passes.hatch2x : bought[x.id])} onClick={() => buy('petExtra', x.id)} />} />)}
            {PRESENTS.map((p) => <Card key={p.id} tone="blue" icon="speedbox" name={p.name} price={<Price cash={p.cash} onClick={() => buy('present', p.id)} />} />)}
          </div>
        </div>

        <div ref={part('more')} className="k-col">
          <Line>More Passes</Line>
          {passesOf(['money3x', 'money4x', 'rebirth2x', 'boxSafe'])}
          <div className="k-three">
            {STORE_PASSES.filter((p) => EXTRA_ICON[p.id]).map((p) => {
              const cash = passPrice(p, passes), deal = cash < p.cash;
              return <Card key={p.id} deal={deal} tone="gold" icon={EXTRA_ICON[p.id]} name={p.name} desc={p.desc} price={<Price cash={cash} was={deal ? p.cash : null} owned={!!passes[p.id]} onClick={() => buy('pass', p.id)} />} />;
            })}
            <Card tone="gold" icon="coil" name={JUMP2X.name} desc={JUMP2X.desc} price={<Price cash={JUMP2X.cash} owned={!!passes.jump2x} onClick={() => buy('jump2x', 'jump2x')} />} />
            <Card tone="gold" icon="present" name="6 Pass Bundle" desc={STORE_PASSES.map((p) => p.name).join(', ')} price={<Price cash={BUNDLE.cash} owned={STORE_PASSES.every((p) => passes[p.id])} onClick={() => buy('bundle', 'bundle')} />} />
          </div>
        </div>

        <div ref={part('skips')} className="k-col">
          <Line>Time Skips</Line>
          <div className="k-three two">{TIME_SKIPS.map((t) => <Card key={t.id} tone="blue" icon="clock" name={t.name} desc={`+$${fmt(skipAdd(t, perSec))}`} price={stockPrice(t, skipPrice(t, perSec), 'skip')} />)}</div>
        </div>
      </div>
    </Win>
  );
}

// ---------------------------------------------------------------- rebirth

export function WorldRebirth() {
  const { meta, stats } = useUi();
  const n = meta?.rebirths || 0, need = rebirthNeed(n), jump = Math.floor(stats?.jump || 0), cash = stats?.cash || 0;
  const by = meta?.passes?.rebirth2x ? 2 : 1, price = rebirthSkipPrice(n);
  const side = (k) => <div><b className="kt">Rebirth {k}</b><span className="k-btn lime k-rtile"><Icon3D name="brick" size={150} /><b className="kt">x{rebirthMult(k * by)} Money</b></span></div>;
  return (
    <Win title="Rebirth" icon="turn" tone="pink" className="k-rebirth">
      <div className="k-rb">{side(n)}<Icon3D name="goarrow" size={58} />{side(n + 1)}</div>
      <p className="kt red">Rebirthing resets your jump level, and Cash!</p>
      <div className="k-prog"><i style={{ width: `${Math.min(1, jump / need) * 100}%` }} /><b className="kt">{fmt(jump)}/{fmt(need)} Jump</b></div>
      <div className="k-rbtns">
        <span><Btn className="k-go" short={jump < need} onClick={() => act().rebirth?.()}><b className="kt">Rebirth!</b></Btn></span>
        <span><small className="kt">Keep your <i>Jump</i> & <u>Cash</u></small>
          <Btn tone="rainbow" className="k-skip" short={cash < price} onClick={() => act().rebirthSkip?.()}><b className="kt">Skip Rebirth!</b><em className="kt">${fmt(price)}</em></Btn></span>
      </div>
    </Win>
  );
}

// ---------------------------------------------------------------- index

// the pages (a mutation's number is its place in MUTATIONS): the button's colours, then the cards'
const PAGES = [
  { m: 0, a: '#d2cfca', b: '#a5a19c' }, { m: 1, a: '#f4bc22', b: '#c98c10', card: '#f8a91e' }, { m: 2, a: '#2ad4f4', b: '#1290dc', card: '#06dcf6' },
  { m: 9, rainbow: true, card: '#4068f4' }, { m: 10, a: '#b428f0', b: '#7a10c8', card: '#a80cf0' },
];
// (ones a character can only have from before, or from a trade: a page of their own once one is found)
const OLD_PAGES = [
  { m: 3, a: '#ff6a80', b: '#d81c3c', card: '#f03a58' }, { m: 4, a: '#a8f03a', b: '#4cb81c', card: '#7ad82a' }, { m: 5, a: '#ffb0ba', b: '#f0607a', card: '#ff94a4' },
  { m: 6, a: '#a47aff', b: '#5a22c8', card: '#7a4af0' }, { m: 7, a: '#5a94ff', b: '#1e40bc', card: '#3a6af0' }, { m: 8, a: '#ff8a3a', b: '#b8300c', card: '#e85a1a' },
];
const RANKS = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Secret', 'Cosmic'];
const rankOf = (t) => { const i = RANKS.indexOf(t.name); return i < 0 ? RANKS.length : i; };

export function WorldIndex() {
  const { meta } = useUi();
  const [mut, setMut] = useState(0);
  const list = useMemo(() => [...ALL_TIERS].sort((a, b) => rankOf(a) - rankOf(b) || a.rate - b.rate), []);
  const pages = useMemo(() => { const got = new Set(Object.keys(meta?.foundMut || {}).map((k) => +k.split(':')[1])); return [...PAGES, ...OLD_PAGES.filter((p) => got.has(p.m))]; }, [meta]);
  const page = pages.find((p) => p.m === mut) || pages[0];
  const all = foundCount(meta), k = meta?.collected || 0, goal = (k + 1) * COLLECT_EVERY, r = collectReward(k);
  const has = (t) => (mut === 0 ? !!meta?.discovered?.[t.id] : !!meta?.foundMut?.[`${t.id}:${mut}`]);
  const side = (
    <nav className="w-side k-tabs">
      {pages.map((p) => (
        <button type="button" key={p.m} className={`k-btn${p === page ? ' on' : ''}${p.rainbow ? ' rainbow' : ''}`} style={p.rainbow ? undefined : { '--a': p.a, '--b': p.b }} aria-pressed={p === page} onClick={() => setMut(p.m)}>
          <b className="kt">{MUTATIONS[p.m][0]}</b>
        </button>
      ))}
    </nav>
  );
  return (
    <Win title="SCP Index" icon="book" tone="magenta" side={side} className={`k-index${page.card ? ' lit' : ''}${page.rainbow ? ' rainbow' : ''}`} style={page.card && !page.rainbow ? { '--glow': page.card } : undefined}
      note={<span className="k-found">{list.filter(has).length}/{list.length} Found</span>}>
      <div className="v-scroll k-cells">
        {list.map((t) => {
          const got = has(t), claim = mut === 0 && got && !meta?.claimed?.[t.id], name = heroOfTier(t).name;
          return (
            <button type="button" key={t.id} className={`k-found-card r${rankOf(t)}`} disabled={!claim} onClick={() => act().indexClaim?.(t.id)}>
              <em className="kt">{t.name}</em>
              <span><HeroPic k={keyOfTier(t)} view="full" size={128} dark={!got} />{got && <i className="kt">${fmt(t.rate * MUT_MULT[mut])}/s</i>}{claim && <u className="kt k-claim">CLAIM!</u>}</span>
              <b className="kt" style={{ fontSize: name.length > 14 ? 16 : name.length > 11 ? 17.5 : 20 }}>{name}</b>
            </button>
          );
        })}
      </div>
      <button type="button" className={`k-prog k-coll${all >= goal ? ' go' : ''}`} onClick={() => act().claimCollection?.()}>
        <i style={{ width: `${Math.min(1, all / goal) * 100}%` }} /><b className="kt">{all >= goal ? 'CLAIM' : `${all}/${goal} found:`} ${fmt(r.cash)} and +{r.jump} Jump{all >= goal ? '!' : ''}</b>
      </button>
    </Win>
  );
}

// ---------------------------------------------------------------- trading

const keyOfItem = (it) => (it.c && SUPER_BY_ID[it.c] && keyOfHero(it.c)) || (TIER_BY_ID.has(it.t) ? keyOfTier(TIER_BY_ID.get(it.t)) : 'char:1:0');
const mutOf = (m) => (m > 0 && MUTATIONS[m] ? MUTATIONS[m][0] : '');
const itemRate = (i) => (TIER_BY_ID.get(i.t)?.rate || 0) * (MUT_MULT[i.m || 0] || 1);

// one player: round picture, name, what they have, and a button
const Person = ({ p, children }) => (
  <div className="k-person">
    <span className="k-face">{p.pfp ? <img src={p.pfp} alt="" draggable={false} /> : <b className="kt">{(p.name || '?')[0]}</b>}</span>
    <span className="k-who"><b className="kt">{p.name}</b><small className="kt">${fmt(p.cash)}</small></span>
    {children}
  </div>
);

function Offer({ title, side, ready }) {
  return (
    <div className={`k-card k-offer ${ready ? 'lime' : 'blue'}`}>
      <h4 className="kt">{title}{ready ? ' ✓' : ''}</h4>
      <div>{Array.from({ length: TRADE_MAX }, (_, i) => {
        const it = side.items[i];
        return <span key={i}>{it && <><HeroPic k={keyOfItem(it)} view="bust" size={84} /><small className="kt">{mutOf(it.m) || SUPER_BY_ID[it.c]?.name}</small><em className="kt">${fmt(itemRate(it))}/s</em></>}</span>;
      })}</div>
      <b className="kt green">+ ${fmt(side.cash)}</b>
    </div>
  );
}

export function WorldTrade() {
  const { traders, trade, crew = [], meta, stats } = useUi();
  const allow = !meta?.noTrades;
  const leave = () => { if (trade) act().cancelTrade?.(); close(); };
  if (trade) {
    const toggle = (id) => {
      const has = trade.uids.includes(id);
      if (!has && trade.uids.length >= TRADE_MAX) return;
      act().offerTrade?.(has ? trade.uids.filter((u) => u !== id) : [...trade.uids, id], trade.mine.cash);
    };
    const have = stats?.cash || 0;
    return (
      <Win title={`Trade with ${trade.with}`} icon="arrows" tone="lime" className="k-trade open" onClose={leave}>
        <div className="k-offers"><Offer title="You give" side={trade.mine} ready={trade.ready} /><Offer title="You get" side={trade.theirs} ready={trade.theirReady} /></div>
        <div className="k-tcash"><span className="kt">Your cash:</span>{[0, 0.1, 0.25, 0.5, 1].map((k) => <Btn key={k} onClick={() => act().offerTrade?.(trade.uids, Math.floor(have * k))}><b className="kt">{k === 0 ? 'None' : `${k * 100}%`}</b></Btn>)}</div>
        <div className="v-scroll k-tcrew">
          {!crew.length && <p className="kt">You have no characters yet.</p>}
          {crew.map((c) => <button type="button" key={c.id} className={`k-cell ${trade.uids.includes(c.id) ? 'common' : 'rare'}`} onClick={() => toggle(c.id)}><HeroPic k={keyOfHero(c.spec?.id) || 'char:1:0'} view="bust" size={92} /><b className="kt">{c.name}</b></button>)}
        </div>
        <div className="k-tfoot">
          <Btn tone="red" onClick={leave}><b className="kt">Cancel</b></Btn>
          <Btn onClick={() => act().readyTrade?.(!trade.ready)}><b className="kt">{trade.ready ? 'Waiting...' : 'Accept'}</b></Btn>
        </div>
      </Win>
    );
  }
  const list = traders?.list || [];
  return (
    <Win title="Trading" icon="arrows" tone="lime" className="k-trade" under={
      <button type="button" className="k-req" role="switch" aria-checked={allow} onClick={() => act().allowTrades?.(!allow)}><span className="kt">Trade Requests:</span><Icon3D name={allow ? 'tick' : 'cross'} size={58} /></button>
    }>
      <div className="v-scroll k-people">
        {list.map((p) => <Person key={p.sid} p={p}><Btn onClick={() => act().askTrade?.(p.sid)}><b className="kt">Trade</b></Btn></Person>)}
        {!list.length && <p className="kt">{!traders?.online ? 'You are playing offline: no one to trade with.' : 'You are alone in this room. Invite a friend to trade!'}</p>}
      </div>
    </Win>
  );
}

// ---------------------------------------------------------------- daily rewards

// ms until today's reward (0: it is waiting)
export const dailyLeft = (meta, now = Date.now()) => (meta?.daily?.last ? Math.max(0, DAILY_EVERY - (now - meta.daily.last)) : 0);

export function DailyRewards() {
  const { meta } = useUi();
  useSecond();
  const today = (meta?.daily?.n || 0) % DAILY.length, left = dailyLeft(meta), ready = left <= 0;
  const card = (d, i) => {
    const got = i < today, now = i === today && ready, big = d.day === 7, name = d.kind === 'cash' ? dollars(d.add) : nameOf(d.tier);
    return (
      <button type="button" key={d.day} className={`k-card k-day ${big ? 'orange big' : 'epic'}${now ? ' now' : ''}${got ? ' got' : ''}`} disabled={!now} onClick={() => act().dailyClaim?.()}>
        <Rays />
        <h4 className="kt">Day {d.day}</h4>{big && <em className="kt gold">OP!</em>}
        <span className="k-day-pic">{d.kind === 'cash' ? <Icon3D name="brick" size={150} /> : <HeroPic k={keyOfTier(TIER_BY_ID.get(d.tier))} view="full" size={big ? 300 : 168} />}</span>
        <b className={`kt k-state${now || got ? ' go' : ''}`}>{got ? 'Claimed!' : now ? 'Claim!' : 'Not Ready!'}</b>
        <b className="kt k-day-name" style={d.kind === 'cash' ? { fontSize: 36 } : undefined}>{name}</b>
        <Rank className="k-day-rank">{d.rank}</Rank>
      </button>
    );
  };
  return (
    <Win title="Daily Rewards" icon="calendar" tone="pink" className="k-daily">
      <div className="k-days"><div className="k-days-six">{DAILY.slice(0, 6).map(card)}</div>{card(DAILY[6], 6)}</div>
      <p className={`kt k-next${ready ? ' green' : ' gold'}`}>{ready ? 'Next Reward Ready!' : `Next Reward in ${clock(left)}`}</p>
    </Win>
  );
}

// ---------------------------------------------------------------- set jump

export function SetJump() {
  const { meta, stats } = useUi();
  const k = meta?.jumpSet ?? 1, jump = stats?.jump || 0;
  const bar = useRef(null);
  const set = (v) => act().setJump?.(v);
  const at = (e) => { const r = bar.current.getBoundingClientRect(); set(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))); };
  const step = (e) => { const d = { ArrowLeft: -0.05, ArrowRight: 0.05 }[e.key]; if (d) { e.stopPropagation(); e.preventDefault(); set(Math.max(0, Math.min(1, k + d))); } };
  return (
    <Win title="Set Jump" icon="gauge" tone="blue" className="k-jump">
      <div className="k-sj">
        <div className="k-sj-bar" ref={bar} role="slider" tabIndex={0} aria-label="How much of your Jump to use" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(k * 100)} onKeyDown={step}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); at(e); }} onPointerMove={(e) => { if (e.buttons) at(e); }}>
          <u style={{ left: `${k * 100}%` }} />
        </div>
        {/* (how much it is; a tap: all of it) */}
        <button type="button" className="k-sj-max" onClick={() => set(1)} aria-label="Use all of your Jump"><b data-t={k >= 0.995 ? 'MAX' : fmt(Math.round(jump * k))}>{k >= 0.995 ? 'MAX' : fmt(Math.round(jump * k))}</b></button>
        {/* (a coil's own bounces: only once you own one) */}
        {(Object.values(meta?.gears || {}).some(Boolean) || meta?.passes?.coil) && <Btn tone={meta.bounceOff ? 'red' : 'violet'} className="k-sj-bounce" onClick={() => act().toggleBounce?.()}><b className="kt">Bounce {meta.bounceOff ? 'OFF' : 'ON'}</b></Btn>}
      </div>
    </Win>
  );
}
