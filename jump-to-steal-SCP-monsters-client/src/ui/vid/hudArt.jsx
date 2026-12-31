// The HUD's icons (like the reference video's): chunky toy-like 3D pictures drawn in SVG, each with a
// light top face, a darker side, a soft shine, a thick dark outline and a drop shadow.

import { useId } from 'react';

const INK = '#16131c';

function Svg({ size, children, vb = '0 0 100 100' }) {
  return (
    <svg width={size} height={size} viewBox={vb} aria-hidden="true" style={{ overflow: 'visible', filter: 'drop-shadow(0 3px 0 rgba(0,0,0,0.35))' }}>
      {children}
    </svg>
  );
}

// a vertical gradient
function Lin({ id, stops, x2 = 0, y2 = 1 }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
      {stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
    </linearGradient>
  );
}

const useIds = (...names) => {
  const base = useId().replace(/:/g, '');
  return Object.fromEntries(names.map((n) => [n, `${base}${n}`]));
};

// a red shopping basket with a handle, seen a little from above
export function BasketIcon({ size = 56 }) {
  const g = useIds('f', 't', 'h');
  return (
    <Svg size={size}>
      <defs>
        <Lin id={g.f} stops={[[0, '#ff5a6e'], [1, '#c81a3a']]} />
        <Lin id={g.t} stops={[[0, '#ff9aa8'], [1, '#e8405a']]} />
        <Lin id={g.h} stops={[[0, '#7ad8ff'], [1, '#2a8ad8']]} />
      </defs>
      <path d="M30 44 C30 14 70 14 70 44" fill="none" stroke={INK} strokeWidth="13" strokeLinecap="round" />
      <path d="M30 44 C30 14 70 14 70 44" fill="none" stroke={`url(#${g.h})`} strokeWidth="6" strokeLinecap="round" />
      <path d="M12 46 L88 46 L80 88 L20 88 Z" fill={`url(#${g.f})`} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <path d="M8 38 L92 38 L90 50 L10 50 Z" fill={`url(#${g.t})`} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      {[32, 50, 68].map((x) => <path key={x} d={`M${x} 56 L${x - (x - 50) * 0.12} 80`} stroke="#8a0e24" strokeWidth="5" strokeLinecap="round" />)}
      <path d="M16 41 L60 41" stroke="rgba(255,255,255,0.7)" strokeWidth="3" strokeLinecap="round" />
    </Svg>
  );
}

// a fat blue book lying tilted, white pages showing on its side
export function BookIcon({ size = 56 }) {
  const g = useIds('c', 's');
  return (
    <Svg size={size}>
      <defs>
        <Lin id={g.c} stops={[[0, '#7ac8ff'], [1, '#2a6ad8']]} x2={1} y2={1} />
        <Lin id={g.s} stops={[[0, '#ffffff'], [1, '#c8d4e8']]} />
      </defs>
      <g transform="rotate(-18 50 50)">
        <path d="M14 58 L84 58 L84 76 L14 76 Z" fill={`url(#${g.s})`} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
        {[63, 68, 72].map((y) => <path key={y} d={`M20 ${y} L80 ${y}`} stroke="#9aa8c0" strokeWidth="2" />)}
        <path d="M10 26 L84 26 L90 58 L14 58 Z" fill={`url(#${g.c})`} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
        <path d="M10 26 L14 58 L14 80 L8 80 L6 28 Z" fill="#1a4aa8" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <path d="M30 36 L72 36" stroke="rgba(255,255,255,0.75)" strokeWidth="5" strokeLinecap="round" />
        <path d="M33 46 L60 46" stroke="rgba(255,255,255,0.45)" strokeWidth="4" strokeLinecap="round" />
      </g>
    </Svg>
  );
}

// a gold star inside two curved arrows going round (start again, stronger)
export function RebirthIcon({ size = 56 }) {
  const g = useIds('s', 'a');
  return (
    <Svg size={size}>
      <defs>
        <Lin id={g.s} stops={[[0, '#fff27a'], [1, '#ffae1a']]} />
        <Lin id={g.a} stops={[[0, '#ff7a8a'], [1, '#d81a3a']]} />
      </defs>
      {[0, 180].map((r) => (
        <g key={r} transform={`rotate(${r} 50 50)`}>
          <path d="M18 54 A32 32 0 0 1 72 22" fill="none" stroke={INK} strokeWidth="16" strokeLinecap="round" />
          <path d="M18 54 A32 32 0 0 1 72 22" fill="none" stroke={`url(#${g.a})`} strokeWidth="8" strokeLinecap="round" />
          <path d="M64 8 L88 24 L62 36 Z" fill={`url(#${g.a})`} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        </g>
      ))}
      <path d="M50 28 L56 43 L72 44 L60 54 L64 70 L50 61 L36 70 L40 54 L28 44 L44 43 Z" fill={`url(#${g.s})`} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d="M46 40 L50 32" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </Svg>
  );
}

// a desk calendar: red top with two rings, a white page with "31"
export function CalendarIcon({ size = 56 }) {
  const g = useIds('r', 'p');
  return (
    <Svg size={size}>
      <defs>
        <Lin id={g.r} stops={[[0, '#ff6a7a'], [1, '#c8142e']]} />
        <Lin id={g.p} stops={[[0, '#ffffff'], [1, '#d8dce8']]} />
      </defs>
      <rect x="12" y="24" width="76" height="66" rx="10" fill={`url(#${g.p})`} stroke={INK} strokeWidth="6" />
      <path d="M12 46 L12 34 Q12 24 22 24 L78 24 Q88 24 88 34 L88 46 Z" fill={`url(#${g.r})`} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      {[32, 68].map((x) => (
        <g key={x}>
          <rect x={x - 5} y="12" width="10" height="22" rx="5" fill="#c8ccd8" stroke={INK} strokeWidth="4" />
        </g>
      ))}
      <text x="50" y="82" textAnchor="middle" fontSize="34" fontWeight="900" fontFamily="'Luckiest Guy', Fredoka, sans-serif" fill="#2a2e3a">31</text>
      <path d="M20 30 L50 30" stroke="rgba(255,255,255,0.6)" strokeWidth="3" strokeLinecap="round" />
    </Svg>
  );
}

// a green bill with an orange middle (the cash)
export function BillIcon({ size = 40 }) {
  const g = useIds('b', 'm');
  return (
    <Svg size={size}>
      <defs>
        <Lin id={g.b} stops={[[0, '#7aff6a'], [1, '#18a83a']]} />
        <Lin id={g.m} stops={[[0, '#ffd23a'], [1, '#ff8a1a']]} />
      </defs>
      <rect x="6" y="20" width="88" height="60" rx="8" fill={`url(#${g.b})`} stroke={INK} strokeWidth="6" />
      <rect x="36" y="24" width="28" height="52" fill={`url(#${g.m})`} />
      <rect x="6" y="20" width="88" height="60" rx="8" fill="none" stroke={INK} strokeWidth="6" />
      <circle cx="20" cy="50" r="5" fill="#0e7a26" /><circle cx="80" cy="50" r="5" fill="#0e7a26" />
      <path d="M14 28 L44 28" stroke="rgba(255,255,255,0.6)" strokeWidth="3" strokeLinecap="round" />
    </Svg>
  );
}

// a stack of green bills (the money boost)
export function MoneyStackIcon({ size = 50 }) {
  const g = useIds('b');
  return (
    <Svg size={size}>
      <defs><Lin id={g.b} stops={[[0, '#8aff7a'], [1, '#1aa83a']]} /></defs>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${i * 4} ${-i * 10}) rotate(${-14 + i * 6} 50 60)`}>
          <rect x="8" y="48" width="80" height="34" rx="6" fill={`url(#${g.b})`} stroke={INK} strokeWidth="5" />
          <circle cx="48" cy="65" r="9" fill="#d8ffc8" stroke="#0e7a26" strokeWidth="3" />
        </g>
      ))}
    </Svg>
  );
}

// a yellow pencil, tilted (the Custom Jump button's picture)
export function PencilIcon({ size = 50 }) {
  const g = useIds('w');
  return (
    <Svg size={size}>
      <defs><Lin id={g.w} stops={[[0, '#ffe14a'], [1, '#ff9a1a']]} x2={1} y2={0} /></defs>
      <g transform="rotate(40 50 50)">
        <rect x="38" y="4" width="24" height="16" rx="4" fill="#ff7aa8" stroke={INK} strokeWidth="5" />
        <rect x="38" y="18" width="24" height="8" fill="#c8ccd8" stroke={INK} strokeWidth="5" />
        <rect x="38" y="26" width="24" height="48" fill={`url(#${g.w})`} stroke={INK} strokeWidth="5" />
        <path d="M38 74 L62 74 L50 96 Z" fill="#ffd8a8" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <path d="M46 88 L54 88 L50 96 Z" fill={INK} />
        <path d="M44 30 L44 70" stroke="rgba(255,255,255,0.6)" strokeWidth="4" strokeLinecap="round" />
      </g>
    </Svg>
  );
}

// an orange paw (pets)
export function PawIcon({ size = 44 }) {
  const g = useIds('p');
  return (
    <Svg size={size}>
      <defs><Lin id={g.p} stops={[[0, '#ffc87a'], [1, '#ff7a1a']]} /></defs>
      <ellipse cx="50" cy="66" rx="24" ry="20" fill={`url(#${g.p})`} stroke={INK} strokeWidth="6" />
      {[[24, 40], [40, 26], [60, 26], [76, 40]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="10" ry="12" fill={`url(#${g.p})`} stroke={INK} strokeWidth="5" />)}
    </Svg>
  );
}

// a rainbow swoosh (trails)
export function TrailIcon({ size = 44 }) {
  const cols = ['#ff3a4a', '#ffb21a', '#ffe14a', '#5dff4a', '#3ab0ff', '#b05aff'];
  return (
    <Svg size={size}>
      <path d="M10 80 C30 30 60 20 92 18" fill="none" stroke={INK} strokeWidth="34" strokeLinecap="round" />
      {cols.map((c, i) => <path key={c} d="M10 80 C30 30 60 20 92 18" fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" transform={`translate(0 ${(i - 2.5) * 4})`} />)}
      <circle cx="90" cy="18" r="9" fill="#fff" stroke={INK} strokeWidth="4" />
    </Svg>
  );
}

// a green hexagon gem (the price marker on offers)
export function GemIcon({ size = 20 }) {
  return (
    <Svg size={size}>
      <path d="M50 6 L88 28 L88 72 L50 94 L12 72 L12 28 Z" fill="#5dff4a" stroke={INK} strokeWidth="8" strokeLinejoin="round" />
      <path d="M50 26 L70 38 L70 62 L50 74 L30 62 L30 38 Z" fill="#c8ffb8" stroke="#1aa83a" strokeWidth="6" strokeLinejoin="round" />
    </Svg>
  );
}
