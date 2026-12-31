// The popups' pictures (Shop, Daily Rewards, Rebirth, Set Jump): chunky toy-like 3D drawings in
// SVG, each lit from the top left (a light top face, a darker side), with a white shine, a thick
// dark outline and a drop shadow.

import { useId } from 'react';

const INK = '#16131c';

function Svg({ size, children, vb = '0 0 100 100' }) {
  return (
    <svg width={size} height={size} viewBox={vb} aria-hidden="true" style={{ overflow: 'visible', filter: 'drop-shadow(0 4px 0 rgba(0,0,0,0.35))' }}>
      {children}
    </svg>
  );
}
const useIds = (...names) => {
  const base = useId().replace(/:/g, '');
  return Object.fromEntries(names.map((n) => [n, `${base}${n}`]));
};
function Lin({ id, stops, x2 = 0, y2 = 1 }) {
  return <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>{stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>;
}

// a brick of green bills with an orange band round it, seen from above at an angle
export function CashBrick({ size = 90 }) {
  const g = useIds('t', 's', 'f', 'b', 'bs');
  return (
    <Svg size={size}>
      <defs>
        <Lin id={g.t} stops={[[0, '#7cf06a'], [1, '#2fbf46']]} />
        <Lin id={g.s} stops={[[0, '#1f9a36'], [1, '#137a28']]} />
        <Lin id={g.f} stops={[[0, '#2aae40'], [1, '#18862e']]} />
        <Lin id={g.b} stops={[[0, '#ffc23a'], [1, '#ff8a1a']]} />
        <Lin id={g.bs} stops={[[0, '#f07a12'], [1, '#c85a0a']]} />
      </defs>
      {/* the side faces, then the top */}
      <path d="M8 52 L50 74 L50 92 L8 70 Z" fill={`url(#${g.f})`} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d="M50 74 L92 48 L92 66 L50 92 Z" fill={`url(#${g.s})`} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d="M8 52 L50 30 L92 48 L50 74 Z" fill={`url(#${g.t})`} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      {/* the bills' edges on the sides */}
      {[58, 64].map((y) => <path key={y} d={`M12 ${y} L48 ${y + 19}`} stroke="rgba(255,255,255,0.35)" strokeWidth="2" />)}
      {/* the band */}
      <path d="M30 41 L50 31 L72 40 L52 51 Z" fill={`url(#${g.b})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M52 51 L72 40 L72 54 L52 66 Z" fill={`url(#${g.bs})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M44 38 L60 44" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.9" />
      <path d="M18 52 L40 40" stroke="rgba(255,255,255,0.5)" strokeWidth="3" strokeLinecap="round" />
    </Svg>
  );
}

// a golden crown with red jewels, tilted
export function CrownArt({ size = 100 }) {
  const g = useIds('a', 'b');
  return (
    <Svg size={size}>
      <defs>
        <Lin id={g.a} stops={[[0, '#ffe66a'], [0.6, '#ffb21a'], [1, '#f08a12']]} />
        <Lin id={g.b} stops={[[0, '#ff7a9a'], [1, '#d81a4a']]} />
      </defs>
      <g transform="rotate(-8 50 50)">
        <path d="M14 74 L10 30 L32 48 L50 18 L68 48 L90 30 L86 74 Z" fill={`url(#${g.a})`} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
        <path d="M14 74 L86 74 L84 86 L16 86 Z" fill="#f08a12" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
        <path d="M50 22 L58 46 L50 40 Z" fill="#fff" opacity="0.85" />
        {[[28, 60], [50, 56], [72, 60]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="7" ry="9" fill={`url(#${g.b})`} stroke={INK} strokeWidth="3.5" />)}
        <path d="M20 40 L24 66" stroke="rgba(255,255,255,0.6)" strokeWidth="4" strokeLinecap="round" />
      </g>
    </Svg>
  );
}

// a red horseshoe magnet with white tips
export function MagnetArt({ size = 100 }) {
  const g = useIds('a', 'b');
  return (
    <Svg size={size}>
      <defs>
        <Lin id={g.a} stops={[[0, '#ff4a6a'], [1, '#b8102e']]} x2={1} y2={0} />
        <Lin id={g.b} stops={[[0, '#ffffff'], [1, '#bfe8f4']]} />
      </defs>
      <path d="M18 14 L40 14 L40 56 Q40 70 50 70 Q60 70 60 56 L60 14 L82 14 L82 56 Q82 90 50 90 Q18 90 18 56 Z" fill={`url(#${g.a})`} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <rect x="18" y="8" width="22" height="18" rx="2" fill={`url(#${g.b})`} stroke={INK} strokeWidth="5" />
      <rect x="60" y="8" width="22" height="18" rx="2" fill={`url(#${g.b})`} stroke={INK} strokeWidth="5" />
      <path d="M26 34 L26 58 Q28 76 44 82" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="5" strokeLinecap="round" />
    </Svg>
  );
}

// a green spring coil, leaning (the Speedy Coil / jump)
export function SpringArt({ size = 100, color = '#5dff4a', dark = '#14a83a' }) {
  const rings = [22, 34, 46, 58, 70];
  return (
    <Svg size={size}>
      <g transform="rotate(-28 50 50)">
        {rings.map((y) => <ellipse key={`o${y}`} cx="50" cy={y} rx="26" ry="9" fill="none" stroke={INK} strokeWidth="10" />)}
        {rings.map((y) => <ellipse key={`d${y}`} cx="50" cy={y} rx="26" ry="9" fill="none" stroke={dark} strokeWidth="6" />)}
        {rings.map((y) => <path key={`l${y}`} d={`M26 ${y} Q50 ${y - 12} 74 ${y}`} fill="none" stroke={color} strokeWidth="4" />)}
      </g>
    </Svg>
  );
}

// a speedometer: a red-yellow-green arc and a white needle (Set Jump)
export function GaugeArt({ size = 60 }) {
  return (
    <Svg size={size}>
      <path d="M8 70 A42 42 0 0 1 92 70 Z" fill="#fff" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <path d="M16 66 A34 34 0 0 1 30 40 L50 66 Z" fill="#3ad83a" />
      <path d="M30 40 A34 34 0 0 1 70 40 L50 66 Z" fill="#ffd21a" />
      <path d="M70 40 A34 34 0 0 1 84 66 L50 66 Z" fill="#ff3a3a" />
      <path d="M50 66 L76 50" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <path d="M50 66 L76 50" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <circle cx="50" cy="66" r="7" fill="#fff" stroke={INK} strokeWidth="4" />
    </Svg>
  );
}

// a lucky block with wings: a cube with "?" faces in its colours, wings (white with coloured tips,
// or a demon's), for the shop's lucky blocks and the daily rewards
export function WingedBlock({ size = 120, face = ['#ff5a5a', '#ffb21a', '#ffe14a', '#5dff4a', '#3ab0ff', '#b05aff'], wing = 'angel', tip = null, q = '#ffffff' }) {
  const g = useIds('f', 's', 'r');
  const rainbow = face.length > 2;
  const wingPath = 'M20 48 C4 36 0 22 6 12 C14 20 22 22 30 22 C26 30 28 38 34 44 Z';
  return (
    <Svg size={size} vb="-10 -6 120 112">
      <defs>
        <Lin id={g.f} stops={rainbow ? face.map((c, i) => [i / (face.length - 1), c]) : [[0, face[0]], [1, face[1]]]} x2={1} y2={1} />
        <Lin id={g.s} stops={[[0, rainbow ? '#7a3ad8' : face[1]], [1, '#16131c']]} />
        <Lin id={g.r} stops={[[0, '#ffffff'], [1, '#c8d0e0']]} />
      </defs>
      {/* wings, both sides */}
      {[1, -1].map((s) => (
        <g key={s} transform={s < 0 ? 'translate(100 0) scale(-1 1)' : ''}>
          {wing === 'demon'
            ? <path d="M24 56 C6 50 -6 30 0 8 C8 18 14 20 22 18 C18 26 22 34 28 36 C24 42 26 50 30 54 Z" fill="#b8142a" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            : (<>
              <path d={wingPath} fill={`url(#${g.r})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
              <path d="M22 52 C8 46 4 38 6 30 C14 36 22 38 30 38 Z" fill={`url(#${g.r})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
              {tip && <path d="M6 12 C10 18 14 20 18 21" fill="none" stroke={tip} strokeWidth="5" strokeLinecap="round" />}
              {tip && <path d="M6 30 C10 34 14 36 18 37" fill="none" stroke={tip} strokeWidth="5" strokeLinecap="round" />}
            </>)}
        </g>
      ))}
      {/* the block: a front face and a darker top and side */}
      <path d="M30 34 L42 24 L82 24 L70 34 Z" fill={`url(#${g.f})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" opacity="0.95" />
      <path d="M70 34 L82 24 L82 66 L70 78 Z" fill={`url(#${g.s})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <rect x="28" y="34" width="44" height="44" rx="4" fill={`url(#${g.f})`} stroke={INK} strokeWidth="5" />
      <rect x="36" y="42" width="28" height="28" rx="3" fill="#fff" stroke={INK} strokeWidth="3" />
      <text x="50" y="65" textAnchor="middle" fontSize="26" fontWeight="900" fill={q === '#ffffff' ? INK : q} fontFamily="Fredoka, sans-serif">?</text>
      <path d="M32 40 L32 60" stroke="rgba(255,255,255,0.6)" strokeWidth="3" strokeLinecap="round" />
    </Svg>
  );
}

// light rays turning slowly behind a picture (put inside a positioned box)
export function Rays({ color = 'rgba(255,255,255,0.18)' }) {
  return <i className="np-rays" style={{ '--ray': color }} />;
}
