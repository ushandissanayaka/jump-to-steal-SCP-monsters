// The icons of the screen and its windows, drawn like the reference video of 31 December (Screen
// Recording 2026-12-31 092323): fat cartoon pictures with a thick black outline. They are plain SVG, so
// they are there at once. Icon3D.jsx shows one of these when there is one with that name, and its own
// 3D picture for everything else (the lucky blocks, the machines, ...).

const INK = '#15131a';
const line = { stroke: INK, strokeWidth: 5, strokeLinejoin: 'round', strokeLinecap: 'round' };
const pts = (l) => l.map((p) => p.map((n) => Math.round(n * 10) / 10).join(',')).join(' ');

// ---------------------------------------------------------------- bundles of notes
// one bundle seen from above, its front corner at x, y: L runs back to the left, W back to the right
const L = [-40, -21], W = [27, -17], H = 25;
function brick(x, y, k, key) {
  const at = (l, w, h) => [x + (L[0] * l + W[0] * w) * k, y + (L[1] * l + W[1] * w - H * h) * k];
  const quad = (a, b, c, d, fill) => <polygon points={pts([a, b, c, d])} fill={fill} />;
  const hull = pts([at(0, 0, 0), at(1, 0, 0), at(1, 0, 1), at(1, 1, 1), at(0, 1, 1), at(0, 1, 0)]);
  return {
    ink: <polygon key={key} points={hull} fill={INK} stroke={INK} strokeWidth={7.5} strokeLinejoin="round" />,
    art: (
      <g key={key}>
        <polygon points={hull} fill={INK} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
        {quad(at(0, 0, 1), at(1, 0, 1), at(1, 1, 1), at(0, 1, 1), '#5fe08c')}
        {quad(at(0, 0, 0), at(1, 0, 0), at(1, 0, 1), at(0, 0, 1), '#2fbf63')}
        {quad(at(0, 0, 0), at(0, 1, 0), at(0, 1, 1), at(0, 0, 1), '#1d9a4c')}
        {[0.25, 0.5, 0.75].map((h) => <polyline key={h} points={pts([at(1, 0, h), at(0, 0, h), at(0, 1, h)])} fill="none" stroke="#0f6e35" strokeWidth={2.6 * k} />)}
        {quad(at(0.32, 0, 1), at(0.68, 0, 1), at(0.68, 1, 1), at(0.32, 1, 1), '#ffd84a')}
        {quad(at(0.32, 0, 0), at(0.68, 0, 0), at(0.68, 0, 1), at(0.32, 0, 1), '#ffb01f')}
        {quad(at(0.4, 0.2, 1), at(0.5, 0.2, 1), at(0.5, 0.8, 1), at(0.4, 0.8, 1), '#fff2b0')}
      </g>
    ),
  };
}
// a heap: the back ones first, one outline round all of them
function heap(list, k) {
  const all = list.map(([x, y], i) => brick(x, y, k, i));
  return <>{all.map((b) => b.ink)}{all.map((b) => b.art)}</>;
}
const HEAP3 = [[72, 62], [46, 88], [60, 50]].map(([x, y]) => [x, y + 4]);
const HEAP6 = [[52, 60], [86, 68], [44, 86], [70, 93], [66, 48], [58, 70]];
const HEAP9 = [[50, 56], [88, 62], [36, 74], [66, 76], [92, 84], [54, 94], [60, 40], [48, 58], [74, 62]];

// ---------------------------------------------------------------- the rest

// a spring lying aslant
const coilPath = (() => {
  const l = [];
  for (let i = 0; i <= 260; i++) {
    const t = i / 260, a = t * Math.PI * 2 * 6.5 + 2.6, along = (t - 0.5) * 66 + Math.sin(a) * 7, across = Math.cos(a) * 25;
    l.push([50 + along * 0.76 + across * 0.62, 50 - along * 0.65 + across * 0.76]);
  }
  return `M${l.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}`;
})();
const coil = (a, b) => (
  <>
    <path d={coilPath} fill="none" stroke={INK} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
    <path d={coilPath} fill="none" stroke={a} strokeWidth="7.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d={coilPath} fill="none" stroke={b} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" transform="translate(-1.2 -1.4)" />
  </>
);

const spikes = (n, R, r, turn = 0) => pts(Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 + turn, d = i % 2 ? r : R; return [50 + Math.cos(a) * d, 50 + Math.sin(a) * d]; }));
const spark = (x, y, s) => <path key={`${x}${y}`} d={`M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z`} fill="#fff" />;
// one of the rebirth's two arrows (the other is the same one turned half round)
const TURN = 'M9 50C9 26 27 8 51 8C62 8 71 12 78 18L88 9L91 46L54 42L64 32C60 29 56 28 51 28C39 28 30 37 30 50Z';

const basket = (
  <>
    <path d="M22 30L37 22H63L78 30L86 38H14Z" fill="#8e1230" {...line} />
    <path d="M8 36H92L90 50H10Z" fill="#ff5f7d" {...line} />
    <path d="M13 50H87L78 88H22Z" fill="#ee2f55" {...line} />
    <path d="M17 54H83L82 60H18.5Z" fill="#b8173a" />
    {[30, 43.5, 57, 70.5].map((x) => <path key={x} d={`M${x} 66L${50 + (x - 50) * 0.9} 82`} stroke="#a01232" strokeWidth="5" strokeLinecap="round" />)}
    <path d="M14 40H62" stroke="#ffb3c1" strokeWidth="4" strokeLinecap="round" />
    <path d="M42 48V16Q42 9 50 9Q58 9 58 16V48Q58 53 50 53Q42 53 42 48Z" fill="#7f9db4" {...line} />
    <path d="M47 45V17" stroke="#d5e8f4" strokeWidth="4" strokeLinecap="round" />
  </>
);
const turn = (
  <>
    <path d={TURN} fill="#eefaff" {...line} strokeWidth="6" transform="rotate(180 50 50)" />
    <path d={TURN} fill="#ff5fb4" {...line} strokeWidth="6" />
    <path d="M18 44C21 27 34 16 51 16" fill="none" stroke="#ffc0e2" strokeWidth="5" strokeLinecap="round" />
    <path d="M82 56C79 73 66 84 49 84" fill="none" stroke="#b4dcf2" strokeWidth="5" strokeLinecap="round" />
  </>
);
const book = (
  <>
    <path d="M34 9L84 17Q89 18 88 23L77 83L67 92L20 84Q13 82 14 75L24 16Q26 8 34 9Z" fill="#1c86dc" {...line} />
    <path d="M21 78L70 86L76 80L27 72Z" fill="#f4fbff" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M35 13L83 21L74 76L26 68Z" fill="#5cc6ff" />
    <path d="M35 13L43 14.300L34 69.300L26 68Z" fill="#a9e6ff" />
    <path d="M52 30L73 33.500L71.500 42L50.500 38.500Z" fill="#fff" />
    <path d="M49 46L64 48.500" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
  </>
);
const safeBox = (
  <>
    <path d="M22 22L36 10H84L88 20V72L74 84H22Z" fill="#59636f" {...line} />
    <path d="M22 22L36 10H84L72 22Z" fill="#a9b6c4" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <path d="M72 22L86 12L88 20V72L74 84H72Z" fill="#4b5562" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <rect x="22" y="22" width="50" height="60" rx="3" fill="#7d8a99" stroke={INK} strokeWidth="3" />
    <rect x="29" y="29" width="36" height="46" rx="3" fill="#93a1b1" stroke="#5a6572" strokeWidth="2.500" />
    <circle cx="47" cy="52" r="14" fill="#e8f1f8" stroke={INK} strokeWidth="4" />
    <path d="M38 43L56 61M56 43L38 61" stroke="#5a6572" strokeWidth="5" strokeLinecap="round" /><circle cx="47" cy="52" r="4.500" fill="#fff" stroke="#5a6572" strokeWidth="2" />
  </>
);

export const ART = {
  bucket: basket, basket, turn, rebirth: turn, bluebook: book, book,
  brick: heap([[58, 92]], 1.3), bricks3: heap(HEAP3, 0.95), bricks6: heap(HEAP6, 0.78), bricks9: heap(HEAP9, 0.72),
  greysafe: <>{safeBox}{heap([[86, 82], [22, 84], [40, 95], [80, 97]], 0.42)}</>,
  // the open green safe with money pouring out: x2 Money
  greensafe: (
    <>
      <path d="M12 24L30 9H86L92 15V74L82 84H12Z" fill="#14802f" {...line} />
      <path d="M12 24L30 9H86L72 24Z" fill="#5ee06a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <rect x="12" y="24" width="62" height="58" fill="#0b4a1c" stroke={INK} strokeWidth="3" />
      {heap([[42, 66], [56, 74], [36, 80]], 0.55)}
      <path d="M60 30L88 22V80L60 86Z" fill="#36c44a" {...line} strokeWidth="4" />
      <path d="M66 38L82 33V72L66 77Z" fill="#1f9a35" /><circle cx="74" cy="55" r="5" fill="#eafff0" stroke={INK} strokeWidth="2.500" />
      {heap([[22, 94], [84, 97], [50, 97]], 0.5)}
    </>
  ),
  starter: (
    <>
      {heap([[84, 74], [34, 78]], 0.62)}
      <path d="M44 25C20 38 14 58 20 72C25 85 71 87 78 72C84 56 76 38 60 26Z" fill="#d9935c" {...line} />
      <path d="M30 48C33 40 38 35 44 31" fill="none" stroke="#f4c096" strokeWidth="5" strokeLinecap="round" />
      <path d="M40 27L34 11L47 15L56 7L62 14L71 13L62 28Z" fill="#eeb07a" {...line} />
      <path d="M40 27Q51 33 63 28" fill="none" stroke="#ffd23a" strokeWidth="6" strokeLinecap="round" />
      <text x="49" y="70" textAnchor="middle" fontFamily="Rubik, sans-serif" fontWeight="800" fontSize="34" fill="#9a4a22" transform="rotate(-6 49 60)">$</text>
      {heap([[24, 95], [82, 95], [54, 99]], 0.55)}
    </>
  ),
  pencil: (
    <g transform="rotate(42 50 50)">
      <path d="M37 24H63V72L50 95L37 72Z" fill="#ffd23a" {...line} />
      <path d="M37 72H63L50 95Z" fill="#ffe3bd" stroke={INK} strokeWidth="3" strokeLinejoin="round" /><path d="M46 88L54 88L50 95Z" fill={INK} />
      <path d="M41 27V70" stroke="#fff0a0" strokeWidth="5" /><path d="M59 27V70" stroke="#f09a1c" strokeWidth="6" />
      <path d="M37 6H63V20H37Z" fill="#ff8fa3" {...line} /><path d="M37 17H63V26H37Z" fill="#dfe8f0" stroke={INK} strokeWidth="3.500" />
    </g>
  ),
  purplecoil: coil('#a51cf0', '#dc8cff'), redcoil: coil('#d81e44', '#ff8aa2'),
  magnet: (
    <g transform="rotate(38 50 50)">
      <path d="M20 14V50A30 30 0 0 0 80 50V14H58V50A8 8 0 0 1 42 50V14Z" fill="#ff4468" {...line} strokeWidth="6" />
      <path d="M20 14H42V32H20ZM58 14H80V32H58Z" fill="#e6f7ff" {...line} strokeWidth="4" />
      <path d="M27 38V50A23 23 0 0 0 36 68" fill="none" stroke="#ffb0c0" strokeWidth="5" strokeLinecap="round" /><path d="M26 19V27M64 19V27" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    </g>
  ),
  vip: (
    <>
      <polygon points={spikes(9, 48, 31, 0.2)} fill="#f2305c" {...line} />
      <polygon points={spikes(9, 39, 25, 0.5)} fill="#ff7a96" />
      <g transform="rotate(-11 50 52)">
        <path d="M27 24H73Q71 31 77 34V72Q71 75 73 82H27Q29 75 23 72V34Q29 31 27 24Z" fill="#ffc48a" {...line} />
        <path d="M31 30H69V76H31Z" fill="none" stroke="#f29a4e" strokeWidth="3" />
        <text x="50" y="62" textAnchor="middle" fontFamily="Rubik, sans-serif" fontWeight="800" fontSize="24" fill="#f07a2a">VIP</text>
      </g>
      <path d="M12 34L8 11L22 20L31 6L38 22L53 15L46 38Z" fill="#ffd23a" {...line} /><path d="M17 31L41 34" stroke="#f09a1c" strokeWidth="4" strokeLinecap="round" /><circle cx="29" cy="24" r="3.600" fill="#ff3a6a" />
      {[[82, 30, 9], [84, 74, 12], [16, 70, 7]].map((s) => spark(...s))}
    </>
  ),
  littleman: (
    <>
      <path d="M26 44L38 38H62L74 44L82 62L70 66L64 56V68L70 92H54L50 76L46 92H30L36 68V56L30 66L18 62Z" fill="#ffd84a" {...line} />
      <path d="M36 40H64V70H36Z" fill="#5fe0c8" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <circle cx="50" cy="23" r="17" fill="#ffd84a" {...line} /><path d="M35 17Q50 0 65 17Q50 11 35 17Z" fill="#f0a01c" stroke={INK} strokeWidth="3" /><circle cx="44" cy="24" r="2.600" fill={INK} /><circle cx="56" cy="24" r="2.600" fill={INK} />
    </>
  ),
  gauge: (
    <>
      <path d="M6 74A44 44 0 0 1 94 74V80H6Z" fill="#fff" {...line} strokeWidth="6" />
      <path d="M11 74A39 39 0 0 1 30.500 40.200L41 58.400A18 18 0 0 0 32 74Z" fill="#6ee03a" /><path d="M30.500 40.200A39 39 0 0 1 69.500 40.200L59 58.400A18 18 0 0 0 41 58.400Z" fill="#ffd62e" /><path d="M69.500 40.200A39 39 0 0 1 89 74H68A18 18 0 0 0 59 58.400Z" fill="#f5344a" />
      <path d="M50 74L78 60" stroke={INK} strokeWidth="13" strokeLinecap="round" /><path d="M50 74L77 60.500" stroke="#fff" strokeWidth="6" strokeLinecap="round" /><circle cx="50" cy="74" r="8" fill="#fff" stroke={INK} strokeWidth="5" />
    </>
  ),
  warn: (
    <>
      <path d="M50 12L92 84H8Z" fill="#ffd02e" {...line} strokeWidth="11" /><path d="M50 12L92 84H8Z" fill="#ffd02e" stroke="#fff3b8" strokeWidth="4" strokeLinejoin="round" />
      <path d="M50 38V60" stroke={INK} strokeWidth="10" strokeLinecap="round" /><circle cx="50" cy="74" r="5.600" fill={INK} />
    </>
  ),
  goarrow: <><path d="M22 12L84 50L22 88Z" fill="#8cc6ea" {...line} strokeWidth="9" /><path d="M22 12L82 48L22 76Z" fill="#fff" /></>,
};
// (names the shops and the catalogues use for the same things)
ART.vipmedal = ART.vip; ART.autocash = ART.magnet; ART.chest = ART.greysafe;

export function Art({ name }) {
  return <svg viewBox="0 0 100 100" aria-hidden="true" style={{ overflow: 'visible' }}>{ART[name]}</svg>;
}
