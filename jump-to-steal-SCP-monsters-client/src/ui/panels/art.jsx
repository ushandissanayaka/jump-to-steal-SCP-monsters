// Chunky, shaded "3D toy" art for the shop, index, rebirth and welcome back popups: block-built cash
// stacks, a treasure chest of cash, a money bag, winged shoes, an egg with a stopwatch, a VIP crown,
// a rebirth badge and little block characters drawn from the game's own roster. All SVG (crisp at any
// size), each shaded with gradients and outlined like the 3D models in the world.

import { useId } from 'react';
import { HeroPic } from '../vid/HeroPic.jsx';
import { ROSTER } from '../../game/entities/Heroes.js';

const O = '#14141a';   // outline

// a light-to-dark vertical gradient
function Grad({ id, top, bottom, x2 = 0, y2 = 1 }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
      <stop offset="0" stopColor={top} />
      <stop offset="1" stopColor={bottom} />
    </linearGradient>
  );
}

// one block-built bill (a green slab with studs, a gold band and a $ coin), drawn in an iso view
function Bill({ x, y, s = 1, id }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 14 L36 0 L72 14 L36 28 Z" fill={`url(#${id}t)`} stroke={O} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M0 14 V24 L36 38 V28 Z" fill="#1f8a3a" stroke={O} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M72 14 V24 L36 38 V28 Z" fill="#16702e" stroke={O} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M24 4.6 L48 23.4" stroke="#ffcf3a" strokeWidth="7" />
      <ellipse cx="36" cy="14" rx="7" ry="4" fill="#ffe14a" stroke={O} strokeWidth="1.5" />
      {[[14, 12], [58, 12], [36, 6], [36, 21]].map(([cx, cy]) => <ellipse key={`${cx}${cy}`} cx={cx} cy={cy} rx="2.6" ry="1.4" fill="#5ccc5a" />)}
    </g>
  );
}

export function CashStackArt({ size = 110, stacks = 1 }) {
  const id = useId().replace(/:/g, '');
  const layers = stacks === 1 ? [[14, 52], [14, 40], [14, 28]] : stacks === 2 ? [[2, 56], [2, 44], [26, 48], [26, 36], [14, 24]] : [[0, 58], [0, 46], [28, 58], [28, 46], [14, 34], [14, 22], [14, 10]];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <defs><Grad id={`${id}t`} top="#5cdc5a" bottom="#2aa84a" /></defs>
      {layers.map(([x, y], i) => <Bill key={i} x={x} y={y} id={id} />)}
    </svg>
  );
}

export function MoneyBagArt3D({ size = 110 }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}b`} cx="0.38" cy="0.35" r="0.75"><stop offset="0" stopColor="#5cdc5a" /><stop offset="1" stopColor="#167a30" /></radialGradient>
        <Grad id={`${id}g`} top="#ffe86a" bottom="#e0a01a" />
      </defs>
      <path d="M36 28 Q30 14 40 10 Q50 16 60 10 Q70 14 64 28 Z" fill={`url(#${id}b)`} stroke={O} strokeWidth="3" strokeLinejoin="round" />
      <path d="M50 26 C18 34 12 62 18 78 Q22 92 50 92 Q78 92 82 78 C88 62 82 34 50 26 Z" fill={`url(#${id}b)`} stroke={O} strokeWidth="3" />
      <rect x="33" y="24" width="34" height="7" rx="3" fill={`url(#${id}g)`} stroke={O} strokeWidth="2.5" />
      <text x="50" y="76" textAnchor="middle" fontSize="38" fontWeight="900" fill={`url(#${id}g)`} stroke={O} strokeWidth="2.5" fontFamily="Fredoka, sans-serif">$</text>
      {[[30, 44], [70, 48], [26, 64], [74, 66], [50, 40]].map(([cx, cy]) => <circle key={`${cx}${cy}`} cx={cx} cy={cy} r="2.4" fill="#7aee6a" opacity="0.8" />)}
      <Bill x={-4} y={78} s={0.45} id={id} /><Bill x={66} y={80} s={0.45} id={id} />
      <defs><Grad id={`${id}t`} top="#5cdc5a" bottom="#2aa84a" /></defs>
    </svg>
  );
}

export function CashChestArt({ size = 160 }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 120 100" width={size} height={size * (100 / 120)} aria-hidden="true">
      <defs>
        <Grad id={`${id}w`} top="#a8683a" bottom="#6a3a1a" />
        <Grad id={`${id}g`} top="#ffe86a" bottom="#d8901a" />
        <Grad id={`${id}t`} top="#5cdc5a" bottom="#2aa84a" />
      </defs>
      {/* the lid, open */}
      <path d="M22 40 L30 10 L94 10 L100 40 Z" fill={`url(#${id}w)`} stroke={O} strokeWidth="3" strokeLinejoin="round" />
      <path d="M22 40 L30 10 L36 10 L28 40 Z M94 10 L100 40 L94 40 L88 10 Z" fill={`url(#${id}g)`} stroke={O} strokeWidth="2" />
      <rect x="54" y="12" width="14" height="10" rx="2" fill={`url(#${id}g)`} stroke={O} strokeWidth="2" />
      {/* the cash heaped inside */}
      {[[26, 30], [44, 26], [62, 28], [36, 36], [56, 36], [72, 34]].map(([x, y], i) => <Bill key={i} x={x} y={y} s={0.42} id={id} />)}
      {/* the box */}
      <path d="M18 44 H102 V86 Q102 92 96 92 H24 Q18 92 18 86 Z" fill={`url(#${id}w)`} stroke={O} strokeWidth="3" />
      {[30, 46, 62, 78, 94].map((x) => <path key={x} d={`M${x - 8} 50 V86`} stroke="#5a2a10" strokeWidth="1.5" opacity="0.5" />)}
      <path d="M18 44 H102 V52 H18 Z" fill={`url(#${id}g)`} stroke={O} strokeWidth="2.5" />
      <path d="M18 44 H28 V92 H24 Q18 92 18 86 Z M92 44 H102 V86 Q102 92 96 92 H92 Z" fill={`url(#${id}g)`} stroke={O} strokeWidth="2.5" />
      <rect x="52" y="54" width="16" height="18" rx="3" fill={`url(#${id}g)`} stroke={O} strokeWidth="2.5" />
      <circle cx="60" cy="61" r="2.6" fill={O} /><path d="M60 62 V68" stroke={O} strokeWidth="2.5" />
      <Bill x={0} y={78} s={0.48} id={id} /><Bill x={86} y={80} s={0.48} id={id} />
    </svg>
  );
}

// a running shoe with gold wings (in any colour)
export function WingShoeArt({ size = 120, color = '#2a8aff', dark = '#1a5ab8' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 120 90" width={size} height={size * 0.75} aria-hidden="true">
      <defs>
        <Grad id={`${id}s`} top={color} bottom={dark} />
        <Grad id={`${id}w`} top="#ffe86a" bottom="#e0a01a" />
      </defs>
      {[0, 1, 2].map((i) => <path key={i} d={`M30 ${40 - i * 4} L${4 + i * 4} ${18 - i * 8} L${18 + i * 4} ${22 - i * 6} Z`} fill={`url(#${id}w)`} stroke={O} strokeWidth="2.5" strokeLinejoin="round" />)}
      <path d="M26 36 Q30 22 48 26 Q56 40 76 44 Q100 48 106 60 Q108 70 96 72 H34 Q20 72 22 56 Z" fill={`url(#${id}s)`} stroke={O} strokeWidth="3" strokeLinejoin="round" />
      <path d="M22 64 H104 Q108 72 100 78 H30 Q18 78 22 64 Z" fill="#f4f4f8" stroke={O} strokeWidth="3" strokeLinejoin="round" />
      {[34, 48, 62, 76, 90].map((x) => <rect key={x} x={x} y="70" width="8" height="5" rx="1.5" fill="#d8dce8" />)}
      {[[46, 34], [54, 38], [62, 41]].map(([x, y]) => <path key={x} d={`M${x} ${y} l8 -6`} stroke="#ffcf3a" strokeWidth="3.5" strokeLinecap="round" />)}
      {[[36, 50], [50, 54], [70, 56], [86, 58], [30, 42]].map(([cx, cy]) => <circle key={`${cx}${cy}`} cx={cx} cy={cy} r="2.4" fill="#ffffff" opacity="0.35" />)}
    </svg>
  );
}

export function EggClockArt({ size = 120 }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 120 110" width={size} height={size * (110 / 120)} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}e`} cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#fff8e0" /><stop offset="1" stopColor="#e8b860" /></radialGradient>
        <Grad id={`${id}c`} top="#5ab8ff" bottom="#1a5ad8" />
      </defs>
      <ellipse cx="46" cy="56" rx="34" ry="44" fill={`url(#${id}e)`} stroke={O} strokeWidth="3" />
      <path d="M14 52 L26 42 L38 54 L50 42 L62 54 L74 42 L80 50" fill="none" stroke="#ffb020" strokeWidth="6" strokeLinejoin="round" />
      <path d="M14 70 L26 60 L38 72 L50 60 L62 72 L74 60 L80 66" fill="none" stroke="#ffb020" strokeWidth="6" strokeLinejoin="round" />
      <circle cx="84" cy="72" r="26" fill={`url(#${id}c)`} stroke={O} strokeWidth="3" />
      <circle cx="84" cy="72" r="19" fill="#ffffff" stroke={O} strokeWidth="2.5" />
      <path d="M84 72 V58 M84 72 L94 78" stroke={O} strokeWidth="3.5" strokeLinecap="round" />
      <rect x="78" y="40" width="12" height="7" rx="2" fill="#ffcf3a" stroke={O} strokeWidth="2.5" />
    </svg>
  );
}

export function DoubleCashArt({ size = 120 }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 120 100" width={size} height={size * (100 / 120)} aria-hidden="true">
      <defs><Grad id={`${id}t`} top="#5cdc5a" bottom="#2aa84a" /><Grad id={`${id}g`} top="#ffe86a" bottom="#d8901a" /></defs>
      {[[4, 56], [4, 44], [30, 50], [30, 38], [16, 26]].map(([x, y], i) => <Bill key={i} x={x} y={y} s={0.8} id={id} />)}
      <circle cx="90" cy="62" r="24" fill={`url(#${id}g)`} stroke={O} strokeWidth="3" />
      <circle cx="90" cy="62" r="17" fill="none" stroke="#b87a10" strokeWidth="2.5" />
      <text x="90" y="73" textAnchor="middle" fontSize="30" fontWeight="900" fill="#1f8a3a" stroke={O} strokeWidth="1.5" fontFamily="Fredoka, sans-serif">$</text>
    </svg>
  );
}

export function VipCrownArt({ size = 130 }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 130 120" width={size} height={size * (120 / 130)} aria-hidden="true">
      <defs><Grad id={`${id}g`} top="#ffe86a" bottom="#d8901a" /><Grad id={`${id}d`} top="#3a3a48" bottom="#14141a" /></defs>
      {[[16, 60], [114, 60], [30, 98], [100, 98]].map(([x, y]) => <path key={x} d={`M${x} ${y - 10} l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 z`} fill={`url(#${id}g)`} stroke={O} strokeWidth="2" />)}
      <path d="M26 54 L36 18 L52 40 L65 10 L78 40 L94 18 L104 54 Z" fill={`url(#${id}g)`} stroke={O} strokeWidth="3" strokeLinejoin="round" />
      <path d="M61 22 L65 14 L69 22 L65 30 Z" fill="#5ff4ff" stroke={O} strokeWidth="2" />
      <circle cx="65" cy="80" r="34" fill={`url(#${id}g)`} stroke={O} strokeWidth="3" />
      <circle cx="65" cy="80" r="27" fill={`url(#${id}d)`} stroke={O} strokeWidth="2.5" />
      <text x="65" y="92" textAnchor="middle" fontSize="30" fontWeight="900" fill={`url(#${id}g)`} stroke={O} strokeWidth="2" fontFamily="Fredoka, sans-serif">VIP</text>
    </svg>
  );
}

export function StarterPackArt({ size = 130 }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 130 110" width={size} height={size * (110 / 130)} aria-hidden="true">
      <defs><Grad id={`${id}r`} top="#5ab8ff" bottom="#1a4ad8" /><Grad id={`${id}g`} top="#ffe86a" bottom="#d8901a" /></defs>
      <path d="M4 60 Q40 30 70 52 Q96 70 126 42 L126 66 Q96 94 70 76 Q40 56 4 84 Z" fill={`url(#${id}r)`} stroke={O} strokeWidth="3" strokeLinejoin="round" />
      <rect x="48" y="40" width="34" height="40" rx="6" fill="#ff5a5a" stroke={O} strokeWidth="3" />
      <rect x="62" y="40" width="6" height="40" fill={`url(#${id}g)`} />
      <rect x="44" y="34" width="42" height="10" rx="3" fill="#ff7a7a" stroke={O} strokeWidth="3" />
      <path d="M65 34 C56 18 44 26 56 34 M65 34 C74 18 86 26 74 34" fill="none" stroke={`url(#${id}g)`} strokeWidth="5" />
    </svg>
  );
}

export function RebirthCashArt({ size = 150 }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 120 110" width={size} height={size * (110 / 120)} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}h`}><stop offset="0" stopColor="#5dff4a" stopOpacity="0.45" /><stop offset="1" stopColor="#5dff4a" stopOpacity="0" /></radialGradient>
        <Grad id={`${id}t`} top="#5cdc5a" bottom="#2aa84a" />
      </defs>
      <circle cx="60" cy="55" r="52" fill={`url(#${id}h)`} />
      {Array.from({ length: 10 }, (_, i) => <path key={i} d="M60 6 L62 18 L58 18 Z" fill="#9aff8a" opacity="0.7" transform={`rotate(${i * 36} 60 55)`} />)}
      {[[24, 62], [24, 50], [24, 38]].map(([x, y], i) => <Bill key={i} x={x} y={y} id={id} />)}
      {[[18, 30], [100, 36], [96, 86], [14, 82]].map(([x, y]) => <path key={x} d={`M${x} ${y - 5} l3 5 -3 5 -3 -5 z`} fill="#c8ffb8" />)}
    </svg>
  );
}

export function GemArt({ size = 22 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d="M12 2 L21 7 V17 L12 22 L3 17 V7 Z" fill="#ffffff" stroke={O} strokeWidth="2" />
      <path d="M12 6 L17 9 V15 L12 18 L7 15 V9 Z" fill="none" stroke={O} strokeWidth="2" />
    </svg>
  );
}

// A little block character (from the game's roster: { hair: [colour, style], top: [style, main, accent],
// legs: [colour, boots] }), standing, shaded like a toy. dark: drawn as a black silhouette (not found yet).
export function CharacterArt({ spec, size = 80, dark = false }) {
  if (spec?.sup) for (const [st, list] of Object.entries(ROSTER)) { const i = list.indexOf(spec); if (i >= 0) return <HeroPic k={`char:${st}:${i}`} size={size * 1.2} dark={dark} />; }
  return <DrawnCharacter spec={spec} size={size} dark={dark} />;
}

// (someone without a 3D picture)
function DrawnCharacter({ spec, size, dark }) {
  const id = useId().replace(/:/g, '');
  const hair = dark ? '#0c0c10' : spec?.hair?.[0] || '#3a2a1a';
  const style = spec?.hair?.[1] || 'short';
  const main = dark ? '#0c0c10' : spec?.top?.[1] || '#2a6ad8';
  const accent = dark ? '#16161c' : spec?.top?.[2] || '#ffffff';
  const legs = dark ? '#0c0c10' : spec?.legs?.[0] || '#1e2a5a';
  const boots = dark ? '#0c0c10' : spec?.legs?.[1] || '#16161c';
  const skin = dark ? '#0c0c10' : '#ffd8b0';
  const st = dark ? '#000000' : O;
  return (
    <svg viewBox="0 0 80 100" width={size} height={size * 1.25} aria-hidden="true">
      <defs>
        <Grad id={`${id}m`} top={main} bottom={dark ? main : shade(main)} x2="1" y2="0" />
        <Grad id={`${id}s`} top={skin} bottom={dark ? skin : '#e8b890'} x2="1" y2="0" />
      </defs>
      {style === 'long' && <rect x="20" y="16" width="40" height="44" rx="6" fill={hair} stroke={st} strokeWidth="2.5" />}
      {/* legs and boots */}
      <rect x="27" y="68" width="12" height="22" fill={legs} stroke={st} strokeWidth="2.5" />
      <rect x="41" y="68" width="12" height="22" fill={legs} stroke={st} strokeWidth="2.5" />
      <rect x="25" y="86" width="15" height="8" rx="2" fill={boots} stroke={st} strokeWidth="2.5" />
      <rect x="40" y="86" width="15" height="8" rx="2" fill={boots} stroke={st} strokeWidth="2.5" />
      {/* arms and body */}
      <rect x="13" y="44" width="11" height="24" rx="3" fill={`url(#${id}m)`} stroke={st} strokeWidth="2.5" />
      <rect x="56" y="44" width="11" height="24" rx="3" fill={`url(#${id}m)`} stroke={st} strokeWidth="2.5" />
      <rect x="14" y="64" width="9" height="7" rx="2" fill={skin} stroke={st} strokeWidth="2" />
      <rect x="57" y="64" width="9" height="7" rx="2" fill={skin} stroke={st} strokeWidth="2" />
      <rect x="23" y="42" width="34" height="28" rx="4" fill={`url(#${id}m)`} stroke={st} strokeWidth="2.5" />
      <path d="M36 42 L40 54 L44 42" fill={accent} stroke={st} strokeWidth="2" />
      <rect x="23" y="60" width="34" height="5" fill={accent} opacity={dark ? 1 : 0.9} />
      {/* head */}
      <rect x="22" y="12" width="36" height="32" rx="7" fill={`url(#${id}s)`} stroke={st} strokeWidth="2.5" />
      {!dark && <><rect x="30" y="26" width="5" height="7" rx="1.5" fill={O} /><rect x="45" y="26" width="5" height="7" rx="1.5" fill={O} /><path d="M35 37 Q40 40 45 37" stroke={O} strokeWidth="2" fill="none" /></>}
      {/* hair */}
      {style === 'spiky' && <path d="M18 24 L22 6 L30 14 L36 2 L42 13 L50 3 L54 14 L62 8 L60 24 Q40 16 18 24 Z" fill={hair} stroke={st} strokeWidth="2.5" strokeLinejoin="round" />}
      {style === 'short' && <path d="M20 26 Q20 8 40 8 Q60 8 60 26 L54 18 Q40 22 26 18 Z" fill={hair} stroke={st} strokeWidth="2.5" strokeLinejoin="round" />}
      {style === 'long' && <path d="M19 30 Q18 8 40 8 Q62 8 61 30 L56 20 Q40 24 24 20 Z" fill={hair} stroke={st} strokeWidth="2.5" strokeLinejoin="round" />}
      {dark && <text x="40" y="36" textAnchor="middle" fontSize="22" fontWeight="900" fill="#ffffff" fontFamily="Fredoka, sans-serif">?</text>}
    </svg>
  );
}

function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  const k = 0.68;
  const r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k);
  return `rgb(${r},${g},${b})`;
}
