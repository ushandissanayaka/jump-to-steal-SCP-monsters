// The Invite Friends window (the characters dancing on the Invite Friends stage in the lobby, and the HUD's Friends
// button): the dancer again, the player's Bloxity friends, the ones online first, each with an Invite button that sends
// them a game invite into this very room; and a link for everybody else.

import { useEffect, useState } from 'react';
import { bloxity, defaultPfp } from '../../bloxity/bloxity.js';
import { FRIEND_BOOST } from '../../shared/worldCatalog.js';
import { useUi } from '../store.js';
import { Win, act } from './WorldPops.jsx';
import { DancerView } from './DancerView.jsx';
import './invitepop.css';

const REFRESH_MS = 10_000;        // the list is read again this often while the window is open
const AGAIN_MS = 60_000;          // the same friend can be invited again after this long
const ORDER = { 'in-game': 0, online: 1, away: 2, offline: 3 };
const sentAt = new Map();         // friend id -> when they were invited (kept while the game is open)

const nameOf = (f) => f.displayName || f.username || 'Player';
const statusOf = (f) => (f.presence?.status in ORDER ? f.presence.status : 'offline');
const saysOf = (f) => ({ 'in-game': f.presence?.gameName ? `Playing ${f.presence.gameName}` : 'In a game', online: 'Online', away: 'Away', offline: 'Offline' }[statusOf(f)]);

function Friend({ f, room }) {
  const [state, setState] = useState(() => (Date.now() - (sentAt.get(f._id) || 0) < AGAIN_MS ? 'sent' : ''));   // '' | 'busy' | 'sent' | 'failed'
  useEffect(() => {
    if (state !== 'sent') return undefined;
    const t = setTimeout(() => setState(''), Math.max(0, (sentAt.get(f._id) || 0) + AGAIN_MS - Date.now()));
    return () => clearTimeout(t);
  }, [state, f._id]);
  const here = !!room && f.presence?.currentRoom === room;
  const invite = async () => {
    setState('busy');
    const ok = await act().inviteFriend?.(f._id, nameOf(f));
    if (ok) sentAt.set(f._id, Date.now());
    setState(ok ? 'sent' : 'failed');
  };
  return (
    <div className="iv-row">
      <span className={`iv-pic ${statusOf(f)}`}><img src={f.pfp || defaultPfp()} alt="" draggable={false} onError={(e) => { if (e.target.src !== defaultPfp()) e.target.src = defaultPfp(); }} /></span>
      <div><b className="ws">{nameOf(f)}</b><small className={`ws ${statusOf(f)}`}>{here ? 'In your server' : saysOf(f)}</small></div>
      <button type="button" className={`w-price iv-btn ${here ? 'sent' : state}`} disabled={here || state === 'busy' || state === 'sent'} onClick={invite}>
        <b className="ws">{here ? 'Here!' : { busy: 'Sending...', sent: 'Invited!', failed: 'Try again' }[state] || 'Invite'}</b>
      </button>
    </div>
  );
}

export function InviteFriends() {
  const { meta } = useUi();
  const [me, setMe] = useState(() => bloxity.userId());
  const [friends, setFriends] = useState(null);       // null: still loading
  const [copied, setCopied] = useState(false);
  useEffect(() => bloxity.onUser(() => setMe(bloxity.userId())), []);
  useEffect(() => {
    if (!me) return undefined;
    let on = true;
    setFriends(null);
    const load = async () => { const l = await bloxity.friends(); if (on) setFriends((old) => (l.length || !old ? l : old)); };
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => { on = false; clearInterval(id); };
  }, [me]);
  const room = act().roomId?.();
  const list = (friends || []).filter((f) => f?._id).sort((a, b) => ORDER[statusOf(a)] - ORDER[statusOf(b)] || nameOf(a).localeCompare(nameOf(b)));
  return (
    <Win title="Invite Friends" icon="gift" tone="lime" className="w-invite">
      <DancerView className="iv-dancer" />
      <div className="iv-main">
      <p className="iv-gift ws">{meta?.invited ? 'Bonus on: ' : 'Your first invite: '}<b>+10% Luck</b> and <b>+{FRIEND_BOOST.invite}% Cash</b>{' '}<br />Every player in your server: <b>+{FRIEND_BOOST.each}% Cash</b></p>
      <div className="v-scroll iv-list">
        {!me ? (
          <div className="iv-note"><p className="ws">Sign in to Bloxity to see your friends here!</p>{/* (inside Bloxity its own toolbar signs players in) */}{!bloxity.embedded && <button type="button" className="w-price" onClick={() => bloxity.login()}><b className="ws">Sign in</b></button>}</div>
        ) : !friends ? <div className="iv-note"><i className="iv-spin" /><p className="ws">Loading your friends...</p></div>
          : !list.length ? <div className="iv-note"><p className="ws">No Bloxity friends yet. Send your link to anyone!</p></div>
            : list.map((f) => <Friend key={f._id} f={f} room={room} />)}
      </div>
      <div className="iv-link"><span className="ws">Or send a link to your server</span>
        <button type="button" className="w-price iv-copy" onClick={async () => setCopied(!!(await act().invite?.()))}><b className="ws">{copied ? 'Copied!' : 'Copy link'}</b></button>
        <button type="button" className="w-price iv-copy iv-trade" onClick={() => act().openTrade?.()}><b className="ws">Trade</b></button></div>
      </div>
    </Win>
  );
}
