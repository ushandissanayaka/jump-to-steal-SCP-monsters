// The new HUD's and popups' art (like the reference video 100534): chunky 3D-looking icons, each
// drawn as an SVG with shaded faces, a glossy highlight, a thick dark outline and a soft shadow.
// Every icon takes a size (px).

import { useId } from 'react';

const INK = '#16121e';

// gradient ids unique to each icon instance
function useIds(...names) {
  const base = useId().replace(/:/g, '');
  return Object.fromEntries(names.map((n) => [n, `${base}${n}`]));
}
const lin = (id, stops, x2 = 0, y2 = 1) => (
  <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
    {stops.map(([o, c], i) => <stop key={i} offset={o} stopColor={c} />)}
  </linearGradient>
);
const rad = (id, stops, cx = 0.35, cy = 0.3) => (
  <radialGradient id={id} cx={cx} cy={cy} r="0.8">
    {stops.map(([o, c], i) => <stop key={i} offset={o} stopColor={c} />)}
  </radialGradient>
);
const Shadow = ({ cx = 50, cy = 92, rx = 34, ry = 6 }) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#000" opacity="0.22" />;
const Svg = ({ size, children, vb = '0 0 100 100' }) => <svg viewBox={vb} width={size} height={size} aria-hidden="true" style={{ overflow: 'visible' }}>{children}</svg>;

// ---------------------------------------------------------------- HUD buttons

// a red shopping basket, seen from above and the side
export function ShopIcon({ size = 56 }) {
  const g = useIds('a', 'b', 'c');
  return (
    <Svg size={size}>
      <defs>{lin(g.a, [[0, '#ff6a8a'], [1, '#c8143a']])}{lin(g.b, [[0, '#a80a2a'], [1, '#6a0418']])}{lin(g.c, [[0, '#ff9ab0'], [1, '#ff4a6a']])}</defs>
      <Shadow />
      <path d="M12 38 L50 26 L88 38 L50 52 Z" fill={`url(#${g.c})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M12 38 L50 52 L50 88 L18 74 Z" fill={`url(#${g.a})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M50 52 L88 38 L82 74 L50 88 Z" fill={`url(#${g.b})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M20 44 L46 55 M22 56 L46 66 M24 67 L46 77" stroke="#ff9ab0" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
      <path d="M56 55 L82 45 M56 66 L80 57" stroke="#d81a4a" strokeWidth="3" strokeLinecap="round" />
      <path d="M26 40 Q50 4 74 40" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <path d="M26 40 Q50 4 74 40" fill="none" stroke="#ff5a7a" strokeWidth="5" strokeLinecap="round" />
    </Svg>
  );
}

// two curved arrows chasing each other round a ball (red and white)
export function RebirthIcon({ size = 56 }) {
  const g = useIds('a', 'b', 'c');
  return (
    <Svg size={size}>
      <defs>{rad(g.a, [[0, '#ffffff'], [1, '#b8d4ee']])}{lin(g.b, [[0, '#ff5a6a'], [1, '#b8102a']])}{lin(g.c, [[0, '#ffffff'], [1, '#a8c8e8']])}</defs>
      <Shadow />
      <circle cx="50" cy="52" r="30" fill={`url(#${g.a})`} stroke={INK} strokeWidth="4" />
      <path d="M18 46 A33 33 0 0 1 76 26 L84 16 L88 46 L60 40 L68 33 A22 22 0 0 0 30 48 Z" fill={`url(#${g.b})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M82 58 A33 33 0 0 1 24 78 L16 88 L12 58 L40 64 L32 71 A22 22 0 0 0 70 56 Z" fill={`url(#${g.c})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M26 42 A26 26 0 0 1 64 26" fill="none" stroke="#ffb0b8" strokeWidth="3" strokeLinecap="round" />
    </Svg>
  );
}

// a thick blue book with a bookmark
export function IndexIcon({ size = 56 }) {
  const g = useIds('a', 'b');
  return (
    <Svg size={size}>
      <defs>{lin(g.a, [[0, '#4aa8ff'], [1, '#1a4ab8']], 1, 1)}{lin(g.b, [[0, '#ffffff'], [1, '#c8d4e4']])}</defs>
      <Shadow />
      <path d="M22 18 L70 10 L80 74 L32 84 Z" fill={`url(#${g.b})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M16 22 L66 14 L76 78 L26 88 Z" fill={`url(#${g.a})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M16 22 L26 88 L20 90 L10 26 Z" fill="#12307a" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M24 26 L60 20" stroke="#9ad4ff" strokeWidth="4" strokeLinecap="round" />
      <path d="M52 16 L56 40 L61 34 L66 38 L62 14 Z" fill="#ff3a4a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    </Svg>
  );
}

// a desk calendar on day 31: red top with rings
export function DailyIcon({ size = 56 }) {
  const g = useIds('a', 'b');
  return (
    <Svg size={size}>
      <defs>{lin(g.a, [[0, '#ff5a6a'], [1, '#c8142a']])}{lin(g.b, [[0, '#ffffff'], [1, '#d8dce8']])}</defs>
      <Shadow />
      <rect x="14" y="20" width="70" height="66" rx="10" fill={`url(#${g.b})`} stroke={INK} strokeWidth="4" transform="rotate(-6 50 50)" />
      <path d="M14 22 L82 15 L84 36 L16 43 Z" fill={`url(#${g.a})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      {[28, 46, 64].map((x) => <rect key={x} x={x} y="8" width="7" height="18" rx="3.5" fill="#cfd4e0" stroke={INK} strokeWidth="3" transform="rotate(-6 50 50)" />)}
      <text x="50" y="76" textAnchor="middle" fontFamily="Luckiest Guy, Fredoka, sans-serif" fontSize="34" fill="#16121e" transform="rotate(-6 50 50)">31</text>
    </Svg>
  );
}

// a big yellow smiley with a green plus
export function InviteIcon({ size = 56 }) {
  const g = useIds('a');
  return (
    <Svg size={size}>
      <defs>{rad(g.a, [[0, '#fff6a0'], [0.5, '#ffd23a'], [1, '#e89a10']])}</defs>
      <Shadow />
      <circle cx="54" cy="44" r="32" fill={`url(#${g.a})`} stroke={INK} strokeWidth="4" />
      <ellipse cx="44" cy="40" rx="7" ry="9" fill="#fff" stroke={INK} strokeWidth="3" /><ellipse cx="66" cy="40" rx="7" ry="9" fill="#fff" stroke={INK} strokeWidth="3" />
      <circle cx="46" cy="42" r="4" fill={INK} /><circle cx="68" cy="42" r="4" fill={INK} />
      <path d="M42 56 Q56 66 70 56" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M14 62 h12 v-12 h12 v12 h12 v12 h-12 v12 h-12 v-12 h-12 z" fill="#5dff4a" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M28 52 v10 M18 66 h8" stroke="#c8ffb0" strokeWidth="3" strokeLinecap="round" />
    </Svg>
  );
}

// an orange block cat face (the pets)
export function PetsIcon({ size = 56 }) {
  const g = useIds('a', 'b');
  return (
    <Svg size={size}>
      <defs>{lin(g.a, [[0, '#ffa04a'], [1, '#d8601a']])}{lin(g.b, [[0, '#ffd8b0'], [1, '#ffb070']])}</defs>
      <Shadow />
      <path d="M18 30 L22 8 L40 24 Z M82 30 L78 8 L60 24 Z" fill={`url(#${g.a})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M24 22 L26 14 L33 21 Z M76 22 L74 14 L67 21 Z" fill="#ff7aa0" />
      <rect x="14" y="22" width="72" height="62" rx="14" fill={`url(#${g.a})`} stroke={INK} strokeWidth="4" />
      <ellipse cx="50" cy="66" rx="20" ry="13" fill={`url(#${g.b})`} />
      <ellipse cx="36" cy="48" rx="8" ry="9" fill="#fff" stroke={INK} strokeWidth="3" /><ellipse cx="64" cy="48" rx="8" ry="9" fill="#fff" stroke={INK} strokeWidth="3" />
      <circle cx="37" cy="50" r="4.5" fill={INK} /><circle cx="65" cy="50" r="4.5" fill={INK} />
      <path d="M46 60 h8 l-4 5 z" fill="#ff5a8a" stroke={INK} strokeWidth="2" />
      <path d="M50 65 q-6 6 -11 2 M50 65 q6 6 11 2" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M22 30 h18" stroke="#ffc080" strokeWidth="4" strokeLinecap="round" />
    </Svg>
  );
}

export function CloverIcon({ size = 22 }) {
  return (
    <Svg size={size}>
      {[0, 90, 180, 270].map((a) => <circle key={a} cx="50" cy="30" r="20" fill="#3ac84a" stroke={INK} strokeWidth="6" transform={`rotate(${a + 45} 50 50)`} />)}
      <circle cx="50" cy="50" r="10" fill="#5dff4a" />
    </Svg>
  );
}

// a shield with a padlock (a locked luck bonus)
export function LockBadge({ size = 40, color = '#2a3a5a', open = false }) {
  return (
    <Svg size={size}>
      <path d="M50 6 L88 18 Q90 62 50 94 Q10 62 12 18 Z" fill={color} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d="M50 12 L82 22 Q82 40 74 54" fill="none" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="5" strokeLinecap="round" />
      {open
        ? <text x="50" y="66" textAnchor="middle" fontSize="40" fill="#5dff4a">✓</text>
        : (<>
          <path d="M38 48 v-8 a12 12 0 0 1 24 0 v8" fill="none" stroke="#fff" strokeWidth="6" />
          <rect x="32" y="46" width="36" height="28" rx="5" fill="#fff" stroke={INK} strokeWidth="3" />
          <circle cx="50" cy="58" r="4" fill={INK} /><rect x="48" y="58" width="4" height="9" fill={INK} />
        </>)}
    </Svg>
  );
}

// the coin in front of every price: a green bill
export function CashIcon({ size = 26 }) {
  const g = useIds('a');
  return (
    <Svg size={size}>
      <defs>{lin(g.a, [[0, '#7aff6a'], [1, '#1fa83a']])}</defs>
      <rect x="8" y="24" width="84" height="52" rx="8" fill={`url(#${g.a})`} stroke={INK} strokeWidth="6" />
      <circle cx="50" cy="50" r="15" fill="#c8ffb8" stroke={INK} strokeWidth="4" />
      <text x="50" y="60" textAnchor="middle" fontSize="28" fontWeight="900" fill="#14681e" fontFamily="Fredoka, sans-serif">$</text>
    </Svg>
  );
}

// the Gems coin (for the few Gem buys)
export function GemCoin({ size = 26 }) {
  return (
    <Svg size={size}>
      <circle cx="50" cy="50" r="42" fill="#fff6d8" stroke={INK} strokeWidth="6" />
      <path d="M50 22 L74 36 L74 64 L50 78 L26 64 L26 36 Z" fill="none" stroke="#b8901a" strokeWidth="8" strokeLinejoin="round" />
    </Svg>
  );
}

// ---------------------------------------------------------------- shop art

// a lucky block: a cube with "?" faces, in its colours; imperial wears a silver spiked crown,
// winter has a silver ribbon and bow
export function LuckyBlockArt({ size = 110, kind = 'fire', color }) {
  const g = useIds('t', 'l', 'r');
  const C = {
    fire: ['#ffb04a', '#ff8a1e', '#c85a0a'], crimson: ['#ff4a5a', '#d8202e', '#8a0a18'], rose: ['#ffa0e0', '#ff5bc8', '#c02a90'],
    imperial: ['#f4f4f8', '#c8c8d4', '#8a1020'], winter: ['#5a7ad8', '#2a3a8a', '#16205a'], basic: ['#ffe36a', '#ffd23a', '#c89a10'],
  }[kind] || [color, color, color];
  const q = kind === 'winter' ? '#ffcf33' : kind === 'imperial' ? '#8a1020' : '#ffffff';
  return (
    <Svg size={size}>
      <defs>{lin(g.t, [[0, '#ffffff'], [0.15, C[0]], [1, C[1]]])}{lin(g.l, [[0, C[1]], [1, C[2]]])}{lin(g.r, [[0, C[2]], [1, C[2]]])}</defs>
      <Shadow cy={94} />
      <path d="M50 14 L88 30 L50 46 L12 30 Z" fill={`url(#${g.t})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M12 30 L50 46 L50 92 L12 74 Z" fill={`url(#${g.l})`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M50 46 L88 30 L88 74 L50 92 Z" fill={C[2]} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <text x="31" y="76" textAnchor="middle" fontSize="34" fontWeight="900" fill={q} stroke={INK} strokeWidth="2" fontFamily="Fredoka, sans-serif" transform="skewY(24) translate(0 -14)">?</text>
      <text x="69" y="76" textAnchor="middle" fontSize="34" fontWeight="900" fill={q} stroke={INK} strokeWidth="2" fontFamily="Fredoka, sans-serif" transform="skewY(-24) translate(0 30)">?</text>
      <text x="50" y="36" textAnchor="middle" fontSize="16" fontWeight="900" fill={q} fontFamily="Fredoka, sans-serif" transform="matrix(1 0.4 -1 0.4 36 6)">?</text>
      {kind === 'imperial' && [16, 30, 44, 58, 72].map((x, i) => (
        <path key={x} d={`M${x + 2} ${26 - (i === 2 ? 4 : 0)} l6 -${i === 2 ? 18 : 12} l6 ${i === 2 ? 18 : 12} z`} fill="#e8eaf2" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      ))}
      {kind === 'imperial' && <path d="M50 2 v8 M46 5 h8" stroke={INK} strokeWidth="3" />}
      {kind === 'winter' && (<>
        <path d="M50 46 L50 92 M12 30 L50 46 L88 30" fill="none" stroke="#cfd6e4" strokeWidth="7" />
        <path d="M50 22 q-14 -16 -18 -4 q4 10 18 4 q14 -16 18 -4 q-4 10 -18 4" fill="#e8eef8" stroke={INK} strokeWidth="3" />
        <circle cx="50" cy="22" r="5" fill="#4ad8ff" stroke={INK} strokeWidth="2" />
      </>)}
    </Svg>
  );
}

// an egg: sparkle (blue-green swirl), glitched (black with cyan circuits), basic (tan)
export function EggArt3D({ size = 100, kind = 'basic' }) {
  const g = useIds('a');
  const fill = { sparkle: [['0', '#5aff9a'], ['0.45', '#2ab8c8'], ['1', '#3a2ad8']], glitched: [['0', '#2a3a5a'], ['1', '#0a0e1a']], basic: [['0', '#d8c088'], ['1', '#9a7a40']] }[kind];
  return (
    <Svg size={size}>
      <defs>{rad(g.a, fill.map(([o, c]) => [Number(o), c]), 0.38, 0.3)}</defs>
      <Shadow cy={95} rx={26} />
      <path d="M50 6 C76 6 88 46 86 64 C84 84 68 94 50 94 C32 94 16 84 14 64 C12 46 24 6 50 6 Z" fill={`url(#${g.a})`} stroke={INK} strokeWidth="4" />
      {kind === 'sparkle' && <path d="M22 50 Q40 36 52 52 T82 50 M20 66 Q38 56 52 68 T84 64" fill="none" stroke="#9affc8" strokeWidth="3" opacity="0.7" />}
      {kind === 'glitched' && <path d="M30 30 h16 v14 h12 M28 60 h20 v-8 h18 M40 76 h22" fill="none" stroke="#3af4ff" strokeWidth="4" />}
      {kind === 'glitched' && <path d="M62 34 h12 v10" fill="none" stroke="#ff3a6a" strokeWidth="4" />}
      <ellipse cx="38" cy="28" rx="8" ry="12" fill="#fff" opacity="0.45" transform="rotate(-20 38 28)" />
    </Svg>
  );
}

// a round medal (the passes): a glossy disc in its colour with art inside
function Medal({ size, c1, c2, children }) {
  const g = useIds('a');
  return (
    <Svg size={size}>
      <defs>{rad(g.a, [[0, c1], [1, c2]], 0.4, 0.3)}</defs>
      <Shadow cy={95} rx={30} />
      <circle cx="50" cy="50" r="42" fill={`url(#${g.a})`} stroke={INK} strokeWidth="5" />
      {[...Array(6)].map((_, i) => <path key={i} d="M50 14 l3 7 -3 7 -3 -7 z" fill="#fff" opacity="0.8" transform={`rotate(${i * 60 + 20} 50 50)`} />)}
      {children}
      <path d="M22 36 A30 30 0 0 1 50 18" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.5" />
    </Svg>
  );
}
const Bills = ({ x = 30, y = 38, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 18 L22 8 L44 18 L22 28 Z" fill="#7aff6a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <path d="M0 18 L22 28 L22 40 L0 30 Z" fill="#2ac83a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <path d="M22 28 L44 18 L44 30 L22 40 Z" fill="#1a8a2a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <path d="M14 12 L30 24 L30 36" fill="none" stroke="#ffd23a" strokeWidth="5" />
  </g>
);
export function PassArt({ size = 110, kind }) {
  if (kind === 'vip') return (
    <Medal size={size} c1="#ffd86a" c2="#ff8a1a">
      <path d="M24 64 L20 34 L36 48 L50 26 L64 48 L80 34 L76 64 Z" fill="#ffe14a" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <rect x="24" y="62" width="52" height="10" rx="3" fill="#ffc21a" stroke={INK} strokeWidth="4" />
      <path d="M50 38 l8 10 -8 10 -8 -10 z" fill="#ff3a6a" stroke={INK} strokeWidth="3" /><circle cx="50" cy="24" r="5" fill="#ff3a6a" stroke={INK} strokeWidth="3" />
    </Medal>
  );
  if (kind === 'collect' || kind === 'money2x') return (
    <Medal size={size} c1="#8aff6a" c2="#1a9a3a">
      <Bills x={28} y={24} s={1} />
      <text x="50" y="84" textAnchor="middle" fontSize="16" fontWeight="900" fill="#fff" stroke={INK} strokeWidth="1.5" fontFamily="Fredoka, sans-serif">{kind === 'collect' ? 'AUTO!' : 'x2'}</text>
    </Medal>
  );
  if (kind === 'shoe') return (
    <Medal size={size} c1="#ffe8ee" c2="#d8c8d0">
      <path d="M18 62 Q20 42 34 40 L46 36 Q52 46 62 48 L80 52 Q86 56 84 66 L22 70 Z" fill="#ff3a5a" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M20 66 L84 64 L84 72 L22 74 Z" fill="#fff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M36 42 l6 6 M42 40 l6 6" stroke="#fff" strokeWidth="3" />
      <text x="58" y="88" textAnchor="middle" fontSize="16" fontWeight="900" fill="#fff" stroke={INK} strokeWidth="1.5" fontFamily="Fredoka, sans-serif">X2</text>
    </Medal>
  );
  if (kind === 'coil') return (
    <Medal size={size} c1="#8ad8ff" c2="#1a5ad8">
      {[30, 42, 54, 66].map((y) => <ellipse key={y} cx="50" cy={y} rx="22" ry="7" fill="none" stroke={INK} strokeWidth="7" />)}
      {[30, 42, 54, 66].map((y) => <ellipse key={y} cx="50" cy={y} rx="22" ry="7" fill="none" stroke="#5ab8ff" strokeWidth="4" />)}
    </Medal>
  );
  if (kind === 'trail') return (
    <Svg size={size}>
      <Shadow cy={92} />
      <path d="M8 70 Q30 40 62 44 L70 58 Q40 60 12 80 Z" fill="#ff5a3a" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M14 64 Q36 48 60 50" fill="none" stroke="#4a8aff" strokeWidth="6" />
      <circle cx="70" cy="48" r="20" fill="#5a3a8a" stroke={INK} strokeWidth="4" />
      <circle cx="64" cy="44" r="6" fill="#fff" stroke={INK} strokeWidth="2" /><circle cx="78" cy="44" r="6" fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx="65" cy="45" r="3" fill={INK} /><circle cx="79" cy="45" r="3" fill={INK} />
      {[[30, 30], [50, 26], [88, 30]].map(([x, y]) => <path key={x} d={`M${x} ${y - 5} l2 5 -2 5 -2 -5 z`} fill="#ffe14a" />)}
    </Svg>
  );
  if (kind === 'jump2x') return (
    <Medal size={size} c1="#ff9ae8" c2="#8a2ad8">
      <path d="M50 18 L76 48 L60 48 L60 78 L40 78 L40 48 L24 48 Z" fill="#ff9a1a" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    </Medal>
  );
  return null;
}

export function MiscArt({ size = 100, kind }) {
  const g = useIds('a', 'b');
  switch (kind) {
    case 'planet': return (
      <Svg size={size}>
        <circle cx="50" cy="50" r="40" fill="#0a0a14" stroke="#fff" strokeWidth="3" />
        {[[30, 30], [70, 36], [40, 72], [66, 68], [24, 56]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2" fill="#fff" />)}
        <circle cx="50" cy="50" r="16" fill="#ffd23a" stroke={INK} strokeWidth="3" />
        <ellipse cx="50" cy="50" rx="46" ry="10" fill="none" stroke="#fff" strokeWidth="5" transform="rotate(-24 50 50)" />
        <ellipse cx="50" cy="50" rx="46" ry="10" fill="none" stroke={INK} strokeWidth="2" transform="rotate(-24 50 50)" />
        <circle cx="30" cy="64" r="5" fill="#4ad8ff" /><circle cx="72" cy="30" r="4" fill="#ff5a8a" />
      </Svg>
    );
    case 'backpack': return (
      <Svg size={size}>
        <defs>{lin(g.a, [[0, '#ffc04a'], [1, '#ff7a1a']])}</defs>
        <Shadow />
        <path d="M34 24 Q34 8 50 8 Q66 8 66 24" fill="none" stroke={INK} strokeWidth="7" />
        <rect x="18" y="20" width="64" height="70" rx="18" fill={`url(#${g.a})`} stroke={INK} strokeWidth="4" />
        <rect x="28" y="54" width="44" height="28" rx="8" fill="#ff5a1a" stroke={INK} strokeWidth="4" />
        <path d="M40 66 q10 -14 20 0 q-10 14 -20 0" fill="#ffd23a" stroke={INK} strokeWidth="3" />
      </Svg>
    );
    case 'pets': case 'autohatch': return (
      <Svg size={size}>
        <Shadow />
        {(kind === 'pets' ? [[8, 30, 0.8], [36, 20, 1]] : [[22, 24, 1]]).map(([x, y, s], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
            <path d="M4 8 L10 -6 L20 6 Z M50 8 L44 -6 L34 6 Z" fill="#ff9a4a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <rect x="0" y="4" width="54" height="50" rx="8" fill="#ff8a3a" stroke={INK} strokeWidth="4" />
            <circle cx="16" cy="26" r="5" fill={INK} /><circle cx="38" cy="26" r="5" fill={INK} />
            <ellipse cx="27" cy="40" rx="10" ry="6" fill="#ffd8b0" />
            <path d="M24 38 h6 l-3 3 z" fill="#ff5a8a" />
          </g>
        ))}
        {kind === 'autohatch' && <path d="M60 70 a16 16 0 1 0 22 -18 l6 -6 2 18 -18 -2 6 -6 a10 10 0 1 1 -12 10 z" fill="#5dff4a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />}
      </Svg>
    );
    case 'potion': return (
      <Svg size={size}>
        <Shadow />
        <rect x="38" y="6" width="24" height="12" rx="3" fill="#d88a4a" stroke={INK} strokeWidth="4" />
        <path d="M36 18 h28 v12 Q84 40 84 62 Q84 90 50 90 Q16 90 16 62 Q16 40 36 30 Z" fill="#eef8ff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <path d="M20 56 Q50 48 80 56 Q82 86 50 86 Q18 86 20 56 Z" fill="#3ad84a" />
        <path d="M50 52 L80 56 Q82 86 50 86 Z" fill="#1a9a2a" />
        <path d="M28 40 Q24 52 26 64" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />
      </Svg>
    );
    case 'arrow': return (
      <Svg size={size}>
        <defs>{lin(g.a, [[0, '#ffd23a'], [1, '#ff7a1a']])}</defs>
        <Shadow />
        <path d="M50 6 L88 48 L64 48 L64 90 L36 90 L36 48 L12 48 Z" fill={`url(#${g.a})`} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <path d="M50 16 L76 44" stroke="#fff2a0" strokeWidth="5" strokeLinecap="round" />
      </Svg>
    );
    case 'carpet': return (
      <Svg size={size}>
        <defs>{lin(g.a, [[0, '#ff4a4a'], [0.25, '#ffd23a'], [0.5, '#5dff4a'], [0.75, '#4ab4ff'], [1, '#b45bff']], 1, 0)}</defs>
        <path d="M8 56 Q30 40 52 52 T96 48 L92 64 Q70 72 50 64 T4 70 Z" fill={`url(#${g.a})`} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        {[6, 94].map((x) => <path key={x} d={`M${x} ${x < 50 ? 64 : 56} l-4 8 M${x} ${x < 50 ? 64 : 56} l4 8`} stroke="#ffd23a" strokeWidth="3" />)}
      </Svg>
    );
    case 'ghost': return (
      <Svg size={size}>
        <path d="M20 88 L20 44 Q20 12 50 12 Q80 12 80 44 L80 88 L68 78 L58 88 L50 78 L42 88 L32 78 Z" fill="#eef2ff" fillOpacity="0.8" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <ellipse cx="40" cy="44" rx="6" ry="9" fill={INK} /><ellipse cx="62" cy="44" rx="6" ry="9" fill={INK} />
      </Svg>
    );
    case 'present': return (
      <Svg size={size}>
        <defs>{lin(g.a, [[0, '#ff5a7a'], [1, '#c8143a']])}</defs>
        <Shadow />
        <rect x="18" y="40" width="64" height="48" rx="6" fill={`url(#${g.a})`} stroke={INK} strokeWidth="4" transform="rotate(-8 50 64)" />
        <rect x="12" y="30" width="76" height="16" rx="5" fill="#ff7a9a" stroke={INK} strokeWidth="4" transform="rotate(-8 50 38)" />
        <rect x="44" y="30" width="12" height="58" fill="#ffc21a" stroke={INK} strokeWidth="3" transform="rotate(-8 50 60)" />
        <path d="M50 30 Q30 4 24 20 Q26 34 50 30 Q70 4 76 20 Q74 34 50 30" fill="#ffd23a" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      </Svg>
    );
    case 'bill': return (
      <Svg size={size}>
        <Shadow />
        <rect x="14" y="20" width="72" height="62" rx="6" fill="#1fa83a" stroke={INK} strokeWidth="5" />
        <rect x="40" y="20" width="22" height="62" fill="#ff9a1a" stroke={INK} strokeWidth="4" />
        <path d="M48 26 l8 24" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      </Svg>
    );
    case 'chest': return (
      <Svg size={size}>
        <Shadow />
        <path d="M14 46 Q14 16 50 16 Q86 16 86 46 Z" fill="#ff3a5a" stroke={INK} strokeWidth="4" />
        <rect x="14" y="44" width="72" height="42" rx="5" fill="#ffb02a" stroke={INK} strokeWidth="4" />
        <rect x="42" y="44" width="16" height="20" rx="3" fill="#ffe14a" stroke={INK} strokeWidth="3" />
        <path d="M14 58 h28 M58 58 h28" stroke="#c87a10" strokeWidth="3" />
      </Svg>
    );
    case 'stack': return (
      <Svg size={size}>
        <Shadow />
        <Bills x={12} y={28} s={1.7} />
      </Svg>
    );
    case 'trampoline': return (
      <Svg size={size}>
        {[24, 50, 76].map((x) => <rect key={x} x={x - 3} y="56" width="6" height="26" fill={INK} />)}
        <ellipse cx="50" cy="52" rx="44" ry="16" fill="#111" stroke="#ff2a2a" strokeWidth="5" />
      </Svg>
    );
    case 'coin': return (
      <Svg size={size}>
        <circle cx="50" cy="50" r="40" fill="#3a1418" stroke="#8a2a2a" strokeWidth="6" />
        {[34, 46, 58, 70].map((y) => <ellipse key={y} cx="50" cy={y} rx="20" ry="6" fill="none" stroke="#b83a3a" strokeWidth="5" />)}
      </Svg>
    );
    default: return null;
  }
}

// a country-shaped blob for the odds tiles and the index (a silhouette, or in its colour)
export function CountryBlob({ size = 60, color = '#14141a', seed = 1 }) {
  const pts = [];
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, r = 26 + rnd() * 16;
    pts.push(`${50 + Math.cos(a) * r * (0.7 + rnd() * 0.3)},${50 + Math.sin(a) * r}`);
  }
  return <Svg size={size}><polygon points={pts.join(' ')} fill={color} stroke={color === '#14141a' ? '#000' : INK} strokeWidth="3" strokeLinejoin="round" /></Svg>;
}
