// What the living block characters look like (how a look is written: see BlockFolk.js). Our own characters.

import { words } from './BlockFolk.js';
import { FLAT } from './BlockKit.js';

const W = '#f6f4fb', G = '#d9d8e6';     // white arms and legs, and their joints
const P = 1.3;
// a leaf standing up from (x, y), leaning
const leaf = (v, x, y, z, w, h, c, rz = 0, rx = 0) => v.box(x, y, z, w, h, w * 0.6, c, { rz, rx });
// a crown round (x, y): r wide
const crown = (v, x, y, r, c = '#ffd23a', gem = '#ff3a5a') => {
  v.box(x, y, 0, r * 2, 1.2, r * 1.5, c);
  for (const k of [-1, -0.5, 0, 0.5, 1]) v.box(x + k * (r - 0.5), y + 1.2, r * 0.75 - 0.4, 0.9, k % 1 ? 1 : 1.9, 0.8, c).box(x + k * (r - 0.5), y + 1.2, -r * 0.75 + 0.4, 0.9, k % 1 ? 1 : 1.9, 0.8, c);
  v.box(x, y + 0.3, r * 0.75, 0.9, 0.7, 0.3, gem, FLAT);
};

// ---------------------------------------------------------------- the characters of the lucky blocks
export const FOLK = {
  banana: {
    art: ['...bb.....', '...yl.....', '..yyyl....', '..yyyyl...', '.oyyyyl...', '.oyyyyyl..', '.oyyyyyl..', '.oyyyyyl..', '.oyyyyyyl.', '.oyyyyyyl.', '..oyyyyyyl', '..oyyyyyyy', '...ooyyyyy', '....oooyyy'],
    c: { y: '#ffdf2e', l: '#fff08a', o: '#e8a908', b: '#6a4318' }, d: 5.2, puff: 1,
    eyes: [5.2, 1.5, 2.5, { x: -1.5, iris: '#5aa82a', brow: '#6a4318', tilt: -0.15 }], mouth: [8, 'open', 0.46, { x: -1.2 }], limb: ['#ffdf2e', '#e8a908'], shoe: ['shoe', '#38b83a'], arm: [9.4], leg: 1.8,
    extra: (v) => {   // (its tip curls up)
      v.box(7.2, 0, 0, 2.6, 3.4, 3.6, '#ffdf2e', { rz: -0.2 }).box(9, 1.7, 0, 2.2, 3, 2.8, '#ffdf2e', { rz: -0.45 }).box(10.2, 3.6, 0, 1.4, 1.5, 1.8, '#6a4318', { rz: -0.45 });
      for (const [x, r] of [[-4.4, 9], [1.6, 2.6], [3.4, 13]]) v.box(x, r, 1.6, 0.6, 1, 0.3, '#b07a10', FLAT);
    },
  },
  seven: {
    art: ['ssssssssss', 'ssssssssss', 'ssssssssss', 'ssssssssss', 'ssssssssss', '.....sssss', '....sssss.', '...sssss..', '...sssss..', '..sssss...', '..sssss...'],
    c: { s: '#2a8cf4' }, d: 5.2, eyes: [1.6, 2.5, 3, { iris: '#ff9a1a', brow: '#0e3a86', tilt: 0.25 }], mouth: [3.9, 'grin', 0.4], limb: [W, G], shoe: ['shoe', '#2a8cf4', '#ffd23a'], arm: [7.2, 4.6], leg: 1.7,
    extra: (v, at) => { for (let i = 0; i < 10; i++) if (i % 3 === 0) v.box((i - 4.5) * P, at(0) + 0.15, 0, 0.8, 0.8, 5.6, '#7ac0ff'); },
  },
  chair: {
    art: ['.wwwwwww.', 'wwwwwwwww', 'wllllllww', 'wlllllllw', 'wlllllllw', 'wlllllllw', 'wlllllllw', 'wwwwwwwww', 'wwwwwwwww', 'wwwwwwwww'],
    c: { w: '#a5602a', l: '#d9964e' }, d: 2.6, eyes: [3, 1.9, 2.8, { iris: '#3a9a4a', brow: '#5a2e10', tilt: -0.2 }], mouth: [5.4, 'smile', 0.5], limb: ['#8a4c1e', '#6a3812'], shoe: ['boot', '#5a2e10', '#2e1808'], arm: [6, 6.6],
    extra: (v) => {   // (the seat, its red cushion, and the back legs)
      v.box(0, -0.6, 3.4, 11.7, 1.5, 7.4, '#a5602a').box(0, 0.9, 3.6, 10.2, 1, 6.4, '#e23a44');
      for (const x of [-4.9, 4.9]) v.box(x, -8.5, -0.8, 1.3, 8, 1.3, '#8a4c1e');
      for (const x of [-4.4, 4.4]) v.box(x, 12.6, 0, 1.6, 1.4, 1.8, '#ffcf3a');
    },
  },
  bat: {
    art: ['.bbbbbb.', 'bbbbbbbb', 'bbbbbbbb', 'bbbbbbbb', 'bbbbbbbb', 'bbbbbbbb', 'bbbbbbbb', '.bbbbbb.', '.bbbbbb.', '..bbbb..', '..rrrr..', '..wwww..', '..rrrr..', '.kkkkkk.'],
    c: { b: '#eab268', r: '#e0303c', w: '#ffffff', k: '#9a6228' }, d: 7.8, puff: 1, eyes: [3, 1.9, 2.6, { style: 'dot', brow: '#5a3410', tilt: 0.4 }], mouth: [5.9, 'evil', 0.46], limb: ['#eab268', '#c88c42'], shoe: ['shoe', '#e0303c'], arm: [8.6, 4.8], hold: ['bat', '#eab268', '#e0303c'],
  },
  star: {
    art: ['.....y.....', '.....y.....', '....yyy....', '....yyy....', 'yyyyyyyyyyy', '.yyyyyyyyy.', '..yyyyyyy..', '..yyyyyyy..', '.yyyyyyyyy.', '.yyyy.yyyy.', '.yy.....yy.'],
    c: { y: '#ffd21f' }, d: 5.2, puff: 1, eyes: [5.2, 1.7, 2.6, { iris: '#8a3af0' }], mouth: [7.6, 'tongue', 0.42], limb: ['#ffb300', '#f09000'], shoe: ['shoe', '#8a3af0'], arm: [6.4, 5.6], leg: 4,
    extra: (v, at, z) => { for (const x of [-3.2, 3.2]) v.box(x, at(6.8), z + 0.05, 1.1, 0.6, 0.3, '#ff9a5a', FLAT); },
  },
  cactus: {
    art: ['...ggggg...', '..ggGgGgg..', '..ggggggg..', 'gg.gGgGgg..', 'gg.ggggg.gg', 'gg.ggggg.gg', 'ggggGgGg.gg', '.gggggggggg', '..ggGgGggg.', '..ggggggg..', '.ttttttttt.', '.ttttttttt.', '..ttttttt..'],
    c: { g: '#35b04a', G: '#8ae06a', t: '#d8703a' }, d: 6.5, puff: 1, eyes: [3.2, 1.6, 2.4, { iris: '#1a7a2a', brow: '#145a24', tilt: 0.3 }], mouth: [6, 'teeth', 0.42], limb: ['#35b04a', '#24863a'], shoe: ['boot', '#b0562a', '#7a3818'], arm: [9.2, 6],
    extra: (v, at, z) => {
      for (const [x, y, zz] of [[0, 0, 0], [0.9, 0.5, 0.4], [-0.9, 0.5, 0.4], [0, 0.5, -0.9], [0, 0.5, 1.1]]) v.box(x * 1.1, at(0) + 0.6 + y * 0.4, zz, 1.1, 1, 1.1, '#ff5ab0');
      v.box(0, at(0) + 1.2, 0, 0.9, 0.9, 0.9, '#ffe04a').box(0, at(10) - 0.6, 0, 12.4, 1.3, 7.4, '#eb8a52');
      for (const [x, r] of [[-2.6, 8.4], [2.8, 7.4], [-2.7, 2], [2.7, 1.6]]) v.box(x, at(r), z, 0.3, 0.3, 1.2, '#f4ffe0', FLAT);
    },
  },
  apple: {
    art: ['..rrr..rrr..', '.rrrrrrrrrr.', 'rrprrrrrrrrr', 'rpprrrrrrrrr', 'rprrrrrrrrrr', 'rrrrrrrrrrrr', 'rrrrrrrrrrrR', '.rrrrrrrrrR.', '.rrrrrrrrRR.', '..rrrRRrRR..'],
    c: { r: '#ea2432', p: '#ff8a86', R: '#b8101e' }, d: 9.1, puff: 1, eyes: [3.4, 2.4, 3.2, { iris: '#c81a1a', brow: '#5a0a10', tilt: 0.42 }], mouth: [6.8, 'evil', 0.52], limb: ['#ea2432', '#b8101e'], shoe: ['boot', '#6a3a1a'], arm: [5],
    extra: (v, at) => { v.box(0, at(0.6), 0, 1.1, 3, 1.1, '#6a3a1a', { rz: 0.12 }); leaf(v, 1.9, at(0) + 0.6, 0, 1.7, 3.2, '#4ac83a', -1.05); },
  },
  strawberry: {
    art: ['...gg.gg...', '.ggggggggg.', 'rggrgggrggr', 'rrgrrgrrgrr', 'rrrrrrrrrrr', 'rrrrrrrrrrr', '.rrrrrrrrr.', '.rrrrrrrrr.', '..rrrrrrr..', '...rrrrr...', '...rrrrr...'],
    c: { r: '#ff3d5e', g: '#3cc04a' }, d: 7.8, puff: 1, eyes: [4.7, 1.9, 2.9, { iris: '#e0287a', brow: '#8a1030', tilt: -0.25 }], mouth: [7.3, 'open', 0.42], limb: ['#ffd6de', '#ff9ab0'], shoe: ['shoe', '#ff3d8e'], arm: [5.4],
    extra: (v, at, z) => {
      for (const [x, r, k] of [[-4.6, 5, 0.6], [4.6, 5, 0.6], [-4, 7.2, 0.6], [4, 7.2, 0.6], [-2.4, 9.2, 0.85], [2.4, 9.2, 0.85], [0, 9.6, 0.85], [0, 3.6, 1]]) v.box(x, at(r) - 0.4, z * k + 0.1, 0.5, 0.8, 0.3, '#ffe88a', FLAT);
      for (const x of [-1, 1]) leaf(v, x * 1.6, at(0) + 0.4, 0, 1.4, 2, '#58dc5a', -x * 0.5);
    },
  },
  lamp: {
    art: ['...yyyyy...', '..yyyyyyy..', '..yyyyyyy..', '.yyyyyyyyy.', '.yyyyyyyyy.', 'yyyyyyyyyyy', 'yyyyyyyyyyy', 'ooooooooooo', '....ggg....', '....ggg....', '...ggggg...', '..ggggggg..'],
    c: { y: '#ffe88a', o: '#f0a83a', g: '#c8902a' }, d: 10.4, puff: 1, eyes: [3.6, 2, 3, { iris: '#e08a1a', lid: '#ffd45a' }], mouth: [6, 'smirk', 0.46], limb: ['#d8a83a', '#a87a1e'], shoe: ['boot', '#8a5a14', '#5a380a'], arm: [9, 3.6], aura: '#ffd86a',
    extra: (v, at) => v.box(0, at(0) + 0.6, 0, 2.2, 0.8, 2.2, '#c8902a').box(0, at(0) + 1.4, 0, 1, 1, 1, '#ffcf3a').box(3.6, at(9.4), 2, 0.25, 2.6, 0.25, '#f4f4f8', FLAT).box(3.6, at(9.8), 2, 0.7, 0.7, 0.7, '#ff5a5a', FLAT),
  },
  three: {
    art: ['.pppppppp.', 'pppppppppp', 'pppppppppp', 'pppppppppp', '......pppp', '...ppppppp', '...pppppp.', '......pppp', 'pppppppppp', 'pppppppppp', 'pppppppppp', '.pppppppp.'],
    c: { p: '#ff5ab4' }, d: 5.2, eyes: [1.7, 2.4, 3, { iris: '#2ab8d8', brow: '#8a1458', tilt: -0.1 }], mouth: [9.7, 'grin', 0.5], limb: ['#ffc4e4', '#ff8acc'], shoe: ['shoe', '#7a3af0'], arm: [7.4, 7.6],
    extra: (v, at) => { for (const [x, r] of [[-3.9, 0], [3.9, 0], [-3.9, 11], [3.9, 11]]) v.box(x, at(r) - 0.4, 0, 0.8, 0.8, 5.6, '#ffd0ea'); },
  },
  homework: {
    art: ['bbbbbbbbbbb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bbbbbbbbbbb'],
    c: { b: '#1c8cf0', w: '#fbfbff' }, d: 3.9, eyes: [5, 2.2, 3.4, { iris: '#7ad81a', rim: '#9ae03a', brow: '#4a2410', tilt: -0.35 }], mouth: [8.6, 'worry', 0.54], limb: [W, G], shoe: ['shoe', '#1c8cf0', '#a4ee1c', '#a4ee1c'], arm: [8], hold: ['pen'],
    extra: (v, at, z) => {
      const q = z + 0.05, i = '#2a7ad8', g = '#7ad81a';
      words(v, 'MATH', -0.9, at(1.7), q, 0.46, i); words(v, 'A+', 4.2, at(1.8), q, 0.36, g);
      words(v, '7+2', -4, at(3.4), q, 0.26, i); words(v, '5X3', 4.2, at(3.4), q, 0.26, i); words(v, '=9', -4.8, at(8), q, 0.26, i); words(v, '=15', 4.4, at(8), q, 0.26, i); words(v, '12+3=15', 0, at(10.9), q, 0.3, i);
      for (const y of [2, 5, 8, 11]) v.box(-6.6, at(y), 0, 0.5, 0.8, 4.4, '#c8d2e0');   // (its rings)
    },
  },
  pineapple: {
    art: ['...yyyyyy...', '..yoyyoyyo..', '..oyyoyyoy..', '.yyoyyoyyoy.', '.yoyyoyyoyy.', '.oyyoyyoyyo.', '.yyoyyoyyoy.', '.yoyyoyyoyy.', '..yyoyyoyy..', '..yoyyoyyo..', '...yyoyyo...'],
    c: { y: '#ffc42a', o: '#e08a14' }, d: 9.1, puff: 1, tall: 5, eyes: [3.6, 2, 2.9, { style: 'shades', iris: '#1a1a24', rim: '#ff4aa0' }], mouth: [6.8, 'grin', 0.44], limb: ['#ffc42a', '#e08a14'], shoe: ['bare', '#ffc42a', '#e08a14'], arm: [6],
    extra: (v, at) => { for (const [x, z, h, r, t] of [[0, 0, 6, 0, 0], [-1.6, 0, 5, 0.35, 0], [1.6, 0, 5, -0.35, 0], [-2.8, 0, 3.6, 0.75, 0], [2.8, 0, 3.6, -0.75, 0], [0, 1.6, 4.4, 0, 0.45], [0, -1.6, 4.4, 0, -0.45]]) leaf(v, x, at(0) + 0.4, z, 1.6, h, h > 4.6 ? '#2ea84a' : '#54d05a', r, t); },
  },
  melon: {
    art: ['.....r.....', '....rrr....', '....rrr....', '...rrrrr...', '...rrrrr...', '..rrrrrrr..', '..rrrrrrr..', '.rrrrrrrrr.', '.rrrrrrrrr.', 'rrrrrrrrrrr', 'wwwwwwwwwww', 'ggggggggggg', '.ggggggggg.'],
    c: { r: '#ff4a5a', w: '#eaffd0', g: '#1f9a3e' }, d: 3.9, eyes: [6, 1.7, 2.6, { iris: '#22a042', brow: '#6a1020', tilt: 0.3 }], mouth: [8.2, 'fangs', 0.44], limb: ['#2cb850', '#1a7a34'], shoe: ['boot', '#14602a', '#0c3a1a'], arm: [9.6], hold: ['sword', '#ff6a78', '#1f9a3e', '#0c3a1a'],
    extra: (v, at, z) => { for (const [x, r] of [[0, 2.4], [-1.2, 4], [1.3, 4.2], [-4, 8.6], [4, 8.6], [-5, 9.6], [5, 9.6]]) v.box(x, at(r) - 0.4, 0, 0.5, 0.9, z * 2 + 0.3, '#20141a', FLAT); },
  },
  table: {
    art: ['wwwwwwwwwwwww', '.crcrcrcrcrc.', '.rcrcrcrcrcr.', '.crcrcrcrcrc.', '.rcrcrcrcrcr.', '.crcrcrcrcrc.', '.r.r.r.r.r.r.'],
    c: { w: '#b87036', c: '#ffffff', r: '#ff5a5a' }, d: 7.8, tall: 4, eyes: [2.3, 2.4, 3.2, { iris: '#3a6af0', brow: '#5a2e10', tilt: -0.3 }], mouth: [4.9, 'oh', 0.46], limb: ['#b87036', '#8a4e20'], shoe: ['boot', '#8a4e20', '#4a260c'], arm: [3.2, 8.2], leg: 4.4, hold: ['fork'],
    extra: (v, at) => {   // (the top, a cup and a cake on it, the back legs)
      const y = at(0) + 0.6;
      v.box(0, y - 1.2, 0, 17.4, 1.2, 10.4, '#c8823e').box(-3.6, y, 0, 5, 0.4, 5, '#f4f4fa').box(-3.6, y + 0.4, 0, 3.6, 1.8, 3.6, '#8a4a24').box(-3.6, y + 2.2, 0, 3.8, 0.8, 3.8, '#ffb4d8').box(-3.6, y + 3, 0, 0.9, 0.9, 0.9, '#e8202e');
      v.box(4, y, 0, 2.4, 2.8, 2.4, '#3ab0ff').box(5.6, y + 0.8, 0, 0.9, 1.4, 0.5, '#3ab0ff').box(4, y + 2.8, 0, 1.8, 0.1, 1.8, '#5a3018');
      for (const x of [-7, 7]) v.box(x, -8.5, -3.4, 1.4, 9, 1.4, '#8a4e20');
    },
  },
  icepop: {
    art: ['..bbbbbb..', '.bbbbbbbb.', '.blbbbbbb.', 'bblbbbbbbb', 'bblbbbbbbb', 'pppppppppp', 'pppppppppp', 'pppppppppp', 'yyyyyyyyyy', 'yyyyyyyyyy', 'yyyyyyyyyy', '...ssss...'],
    c: { b: '#4ac8ff', l: '#c8f2ff', p: '#ff7ac8', y: '#ffd84a', s: '#e0b070' }, d: 5.2, puff: 1, eyes: [4.2, 2.1, 3, { iris: '#1a8ad8', brow: '#1a5a9a', tilt: -0.2 }], mouth: [7.2, 'tongue', 0.5], limb: ['#c8f2ff', '#8ad8ff'], shoe: ['shoe', '#ff5ab4'], arm: [7.6], aura: '#8ae4ff',
    extra: (v, at) => { for (const [x, r, h] of [[-4, 11.4, 1.4], [3.4, 11.8, 1.9]]) v.box(x, at(r), 0, 1, h, 2, '#ffd84a'); },
  },
  eight: {
    art: ['.gggggggg.', 'gggggggggg', 'gggggggggg', 'gggggggggg', 'gggggggggg', '.gggggggg.', 'gggggggggg', 'gggggggggg', 'gggggggggg', 'gggggggggg', 'gggggggggg', '.gggggggg.'],
    c: { g: '#2fc84a' }, d: 5.2, eyes: [2.4, 2.1, 3.3, { iris: '#1a9a3a', brow: '#0e5a20', tilt: 0.3 }], mouth: [8.6, 'fangs', 0.6], limb: ['#8af08a', '#4ad85a'], shoe: ['shoe', '#ff8a1a'], arm: [6.4, 7.1],
    extra: (v, at) => { for (const [x, r] of [[-3.9, 0], [3.9, 0], [-3.9, 11], [3.9, 11], [-5.2, 5.4], [5.2, 5.4]]) v.box(x, at(r) - 0.4, 0, 0.8, 0.8, 5.6, '#b0ffb0'); },
  },
  orange: {
    art: ['...oooooo...', '..oooooooo..', '.ooOooooOoo.', 'oooooooooooo', 'ooooooooooOo', 'oOoooooooooo', 'oooooooooooo', 'oooooooooooo', '.oooOooooOo.', '..oooooooo..', '...oooooo...'],
    c: { o: '#ff8f1a', O: '#ffb45a' }, d: 10.4, puff: 1, eyes: [4.4, 2.3, 3.2, { style: 'dot', brow: '#8a3a06', tilt: -0.3 }], mouth: [7.4, 'grin', 0.56], limb: ['#ffd9a8', '#ffae5a'], shoe: ['shoe', '#38b83a'], arm: [5.6],
    extra: (v, at) => { v.box(0, at(0) + 0.5, 0, 1, 1.6, 1, '#5a7a1e'); leaf(v, 1.7, at(0) + 0.3, 0, 1.8, 3.6, '#3cbc3c', -1); leaf(v, -1.5, at(0) + 0.3, 0, 1.5, 2.8, '#58d84e', 1.05); },
  },
  burger: {
    art: ['...uuuuuuu...', '..uuuuuuuuu..', '.uuuuuuuuuuu.', 'uuuuuuuuuuuuu', 'uuuuuuuuuuuuu', 'glglglglglglg', 'rrrrrrrrrrrrr', 'yyyyyyyyyyyyy', 'mmmmmmmmmmmmm', 'mmmmmmmmmmmmm', 'uuuuuuuuuuuuu', '.uuuuuuuuuuu.'],
    c: { u: '#eda648', g: '#4ac83a', l: '#8af05a', r: '#f0383c', y: '#ffd02a', m: '#6e381c' }, d: 11.7, puff: 1, eyes: [3.4, 2.5, 3.3, { iris: '#8a4a1a', brow: '#7a3a10', tilt: 0.3 }], mouth: [8.6, 'teeth', 0.62], limb: ['#eda648', '#c87e28'], shoe: ['shoe', '#e8302e', '#ffd02a'], arm: [7.6], hold: ['fork'],
    extra: (v, at, z) => {
      for (const [x, r, k] of [[-3, 1.4, 0.6], [0.4, 0.6, 0.6], [3.4, 1.6, 0.6], [-5.6, 2.8, 0.6], [5.6, 2.9, 0.6]]) v.box(x, at(r), z * k + 0.05, 0.8, 0.45, 0.3, '#fff2c8', FLAT);
      for (const x of [-4.2, 4.6]) v.box(x, at(8) - 0.6, z * 0.9, 1.8, 1.4, 1.6, '#ffd02a', { rz: 0.78 });
    },
  },
  cupcake: {
    art: ['.....f.....', '....fff....', '...fffff...', '..fFfffFf..', '.fffffffff.', 'fffFffffFff', 'FFfffFfffFF', 'fffffffffff', '.vwvwvwvwv.', '.vwvwvwvwv.', '.vwvwvwvwv.', '..wvwvwvw..'],
    c: { f: '#ff9ad4', F: '#ffc4e8', v: '#8a4ae0', w: '#c49aff' }, d: 9.1, puff: 1, tall: 2, eyes: [5.2, 2, 3, { iris: '#b03af0', brow: '#a02a78', tilt: -0.25 }], mouth: [7.6, 'smile', 0.46, { z: 0.1 }], limb: ['#ffd0ec', '#ff9ad4'], shoe: ['shoe', '#8a4ae0'], arm: [8.2, 7],
    extra: (v, at, z) => {
      v.box(0, at(0) + 0.4, 0, 2.2, 2.2, 2.2, '#ee1c34').box(0.3, at(0) + 2.5, 0, 0.35, 1.6, 0.35, '#3a7a2a', { rz: -0.3 });
      for (const [x, r, k, c] of [[-2.6, 3.2, 0.6, '#ffe04a'], [2.2, 2.6, 0.6, '#5ae0ff'], [4.8, 5, 0.6, '#8aff6a'], [-4.8, 5, 0.6, '#ff5a5a'], [0.2, 2.6, 0.7, '#8aff6a']]) v.box(x, at(r), z * k + 0.1, 0.45, 1, 0.35, c, { ...FLAT, rz: x });
    },
  },
  sofa: {
    art: ['..ttttttttttt..', '.ttttttttttttt.', '.tttttttTttttt.', '.tttttttTttttt.', '.tttttttTttttt.', '.tttttttTttttt.', '.tttttttTttttt.', '.ttttttttttttt.', '.ttttttttttttt.'],
    c: { t: '#18b4a4', T: '#0f8c80' }, d: 3.9, eyes: [2.8, 2.7, 3.6, { iris: '#ff8a1a', lid: '#18b4a4' }], mouth: [5.4, 'open', 0.5], limb: ['#0f8c80', '#0a6a60'], shoe: ['boot', '#8a5426', '#4a2a10'], arm: [4, 9.8], leg: 5,
    extra: (v) => {
      v.box(0, -0.6, 4, 15.4, 2.4, 8, '#0f8c80');
      for (const s of [-1, 1]) v.box(s * 3.9, 1.8, 4.2, 7.4, 1.2, 7.4, '#2ed8c6').box(s * 8.4, -0.6, 3.2, 2.2, 6, 9.4, '#18b4a4').box(s * 8.4, 5.4, 3.2, 2.8, 1.2, 10, '#2ed8c6').box(s * 6.4, -8.5, -0.6, 1.4, 8, 1.4, '#8a5426');
      v.box(-5, 3, 2.8, 4, 3.6, 1.4, '#ffd23a', { rx: -0.25, rz: 0.15 });
    },
  },
  eggplant: {
    art: ['....ggg....', '..ggggggg..', '..gpgpgpg..', '..ppppppp..', '..pllpppp..', '.pplpppppp.', '.pplpppppp.', 'ppppppppppp', 'ppppppppppp', 'pppppppppPp', '.pppppppPP.', '..pppPPPP..'],
    c: { g: '#3cb04a', p: '#6a2ab8', l: '#a870f0', P: '#481a88' }, d: 9.1, puff: 1, tall: 1.6, eyes: [5.2, 1.9, 3, { iris: '#a83af0', brow: '#2a0c58', tilt: 0.38 }], mouth: [8.2, 'evil', 0.46], limb: ['#7a38cc', '#54209a'], shoe: ['boot', '#2a1458', '#120828', '#ffcf3a'], arm: [7.6], hold: ['bat', '#3cb04a', '#24702e'], aura: '#b06aff',
    extra: (v, at) => v.box(0.3, at(0) + 0.4, 0, 1.3, 2.4, 1.3, '#2a8a38', { rz: -0.25 }),
  },
  tv: {
    art: ['kkkkkkkkkkkkk', 'ksssssssssskk', 'kssssssssssrk', 'ksssssssssskk', 'kssssssssssyk', 'ksssssssssskk', 'ksssssssssskk', 'kssssssssssgk', 'ksssssssssskk', 'kkkkkkkkkkkkk'],
    c: { k: '#3a3e4c', s: '#58e0f4', r: '#ff4a4a', y: '#ffd23a', g: '#5aff6a' }, d: 7.8, tall: 4, eyes: [3.6, 2.3, 3.3, { x: -0.6, style: 'dot', brow: '#1a4a7a', tilt: -0.2 }], mouth: [6.6, 'grin', 0.56, { x: -0.6 }], limb: ['#545a6c', '#363a48'], shoe: ['shoe', '#ff4a4a'], arm: [6], aura: '#5ae4ff',
    extra: (v, at, z) => {
      for (const s of [-1, 1]) v.box(s * 2.3, at(0) + 0.3, 0, 0.45, 5, 0.45, '#c8d0dc', { rz: -s * 0.5 }).box(s * 3.5, at(0) + 4.8, 0, 1.1, 1.1, 1.1, '#ff4a4a');
      v.box(0, at(0) + 0.6, 0, 3.4, 0.8, 3, '#2a2d38').box(-5, at(2), z, 0.5, 2, 0.2, '#e8ffff', { ...FLAT, rz: -0.5 });
    },
  },
  panda: {
    art: ['.kk.....kk.', 'kkkwwwwwkkk', '.wwwwwwwww.', '.wkkwwwkkw.', '.wkkwwwkkw.', '.wwwwwwwww.', '..wwwwwww..', '.nnnwrwnnn.', 'nnnnwrwnnnn', 'nnnnwrwnnnn', 'nnnnnrnnnnn', 'nnnnnynnnnn', 'nnnnnnnnnnn', 'nnnn...nnnn'],
    c: { k: '#1e1e28', w: '#f8f8fc', n: '#22306a', r: '#e02a3a', y: '#ffd23a' }, d: 6.5, tall: 2, eyes: [3.6, 2.1, 2.6, { style: 'shades', iris: '#1a1a22', rim: '#ffc83a' }], mouth: [5.8, 'smirk', 0.32], limb: ['#22306a', '#18224e'], hand: '#1e1e28', shoe: ['shoe', '#1e1e28', '#e8e8f0'], arm: [8.4], thick: 1.5, hold: ['bat', '#2a2a36', '#ffc83a'],
    extra: (v, at, z) => {
      v.box(0, at(1) + 0.5, 0, 9, 0.7, 9, '#3a3e58').box(0, at(1) + 1.2, 0, 6.2, 3, 6, '#3a3e58').box(0, at(1) + 1.2, 0, 6.5, 0.9, 6.3, '#e02a3a');
      v.box(0, at(5), z + 0.1, 1.4, 0.9, 0.8, '#1e1e28', FLAT);
      for (const s of [-1, 1]) v.box(s * 1.9, at(8.6), z + 0.1, 0.9, 3.6, 0.4, '#182250', { rz: s * 0.4 });
    },
  },
  donut: {
    art: ['...pppppp...', '..pppppppp..', '.pppppppppp.', 'pppppppppppp', 'pppppppppppp', 'pppppppppppp', 'pppppppppppp', 'pppppppppppp', 'tppptttpppt.', '.tttttttttt.', '..tttttttt..', '...tttttt...'],
    c: { p: '#ff6ec4', t: '#e8a85a' }, d: 6.5, puff: 1, eyes: [3, 2.4, 3.4, { iris: '#2a9af0', brow: '#a01a70', tilt: -0.2 }], mouth: [6.7, 'oh', 0.8], limb: ['#f4c88a', '#e0a04a'], shoe: ['shoe', '#28c8e8'], arm: [6], aura: '#ff9ae0',
    extra: (v, at, z) => { for (const [x, r, k, c] of [[-1, 0.6, 0.6, '#ffe04a'], [2.6, 0.9, 0.6, '#5ae0ff'], [-4.4, 2.4, 0.6, '#8aff6a'], [5.2, 3.4, 0.6, '#ffe04a'], [-5.9, 5.4, 0.6, '#5ae0ff'], [4.6, 6.6, 0.88, '#ffffff'], [-4.4, 6.8, 0.88, '#ffe04a'], [6, 6.4, 0.6, '#ff4a5a']]) v.box(x, at(r), z * k + 0.12, 0.5, 1.2, 0.4, c, { ...FLAT, rz: x * 1.3 }); },
  },
  nine: {
    art: ['.vvvvvvvv.', 'vvvvvvvvvv', 'vvvvvvvvvv', 'vvvvvvvvvv', 'vvvvvvvvvv', 'vvvvvvvvvv', '.vvvvvvvvv', '......vvvv', 'vvvvvvvvvv', 'vvvvvvvvvv', 'vvvvvvvvvv', '.vvvvvvvv.'],
    c: { v: '#e0283c' }, d: 5.2, eyes: [2.6, 2.3, 3.4, { iris: '#ffc81a', rim: '#4a0610', brow: '#3a0610', tilt: 0.42 }], mouth: [9.7, 'fangs', 0.52], limb: ['#3a1420', '#22080f'], shoe: ['boot', '#1c0a12', '#e0283c', '#e0283c'], arm: [6.6, 7.6], hold: ['club', '#3a1420', '#22080f', '#ff5a6a'], aura: '#ff4a5a',
    extra: (v, at) => { for (const s of [-1, 1]) v.box(s * 4.4, at(0) + 0.3, 0, 1.6, 2.4, 1.8, '#ffe0c8', { rz: -s * 0.35 }).box(s * 5.2, at(0) + 2.2, 0, 1, 1.8, 1.1, '#ffffff', { rz: -s * 0.1 }); },
  },
  fridge: {
    art: ['.sssssssss.', 'sssssssssss', 'sssssssssss', 'sssssssssss', 'sssssssssss', 'kkkkkkkkkkk', 'sssssssssss', 'sssssssssss', 'sssssssssss', 'sssssssssss', 'sssssssssss', 'sssssssssss', 'sssssssssss'],
    c: { s: '#a8dcf4', k: '#5a8eb0' }, d: 9.1, eyes: [2.8, 2.4, 3.3, { iris: '#1a6af0', brow: '#1e4a70', tilt: 0.15 }], mouth: [7.6, 'teeth', 0.56], limb: ['#8ac4e0', '#5a8eb0'], shoe: ['boot', '#3a6a8a', '#1e3a50'], arm: [7], thick: 1.5, aura: '#9ae8ff',
    extra: (v, at, z) => {
      v.box(5.6, at(3.6), z + 0.4, 0.7, 3.4, 0.9, '#f0f6fa').box(5.6, at(9.6), z + 0.4, 0.7, 4, 0.9, '#f0f6fa');
      words(v, 'ICE', -3, at(11), z + 0.02, 0.5, '#2a6ad8');
      for (const [x, r, c] of [[-5.4, 9.4, '#ff5a5a'], [3.4, 10.6, '#ffd23a'], [2, 11.6, '#5ad86a']]) v.box(x, at(r), z + 0.1, 1, 1, 0.3, c, FLAT);
      for (const x of [-5, -1.4, 3.2]) v.box(x, at(5) - 1.6, z + 0.1, 0.7, 1.6, 0.6, '#e8fbff', FLAT);     // (icicles)
    },
  },
  clock: {
    art: ['....rrrrr....', '..rrrrrrrrr..', '.rrwwwwwwwrr.', '.rwwwwwwwwwr.', 'rrwwwwwwwwwrr', 'rwwwwwwwwwwwr', 'rwwwwwwwwwwwr', 'rwwwwwwwwwwwr', 'rrwwwwwwwwwrr', '.rwwwwwwwwwr.', '.rrwwwwwwwrr.', '..rrrrrrrrr..', '....rrrrr....'],
    c: { r: '#ff4632', w: '#fff8ea' }, d: 6.5, tall: 3.4, eyes: [4.8, 2.4, 3.4, { iris: '#ff7a1a', brow: '#a01e10', tilt: 0.36 }], mouth: [8.6, 'fangs', 0.5], limb: ['#c8d0dc', '#8e98a8'], shoe: ['shoe', '#ff4632'], arm: [6.4], hold: ['hammer', '#c8d0dc'],
    extra: (v, at, z) => {
      for (const s of [-1, 1]) v.box(s * 4.6, at(0.6), 0, 4, 2.4, 4, '#ffcf3a', { rz: -s * 0.5 }).box(s * 5, at(0) + 1.6, 0, 2.6, 1, 2.6, '#ffe88a', { rz: -s * 0.5 });
      v.box(0, at(0) + 0.6, 0, 0.8, 2.6, 0.8, '#8e98a8').box(0, at(0) + 3, 0, 2.6, 1, 1, '#8e98a8');
      words(v, '12', 0, at(2.7), z + 0.02, 0.36, '#2a2a34'); words(v, '3', 6.1, at(6), z + 0.02, 0.36, '#2a2a34'); words(v, '9', -6.1, at(6), z + 0.02, 0.36, '#2a2a34');
    },
  },
  grapes: {
    art: ['..uvuvuvu..', '.uvuvuvuvu.', 'uvuvuvuvuvu', 'vuvuvuvuvuv', 'uvuvuvuvuvu', '.uvuvuvuvu.', '.vuvuvuvuv.', '..uvuvuvu..', '..vuvuvuv..', '...uvuvu...', '....uvu....'],
    c: { u: '#8a2ee0', v: '#a854f8' }, d: 7.8, puff: 1, tall: 3, eyes: [3.4, 2, 3.1, { iris: '#5ad81a', brow: '#3a0e6a', tilt: -0.3 }], mouth: [6, 'open', 0.42], limb: ['#5aa838', '#3c7a22'], shoe: ['bare', '#7acc4a', '#5aa838'], arm: [4.4], leg: 1.5, aura: '#c07aff',
    extra: (v, at, z) => {
      v.box(0, at(0) + 0.4, 0, 1.1, 3.2, 1.1, '#6a4a1e', { rz: 0.1 }); leaf(v, 2.2, at(0) + 0.4, 0, 2.4, 3.6, '#4cc040', -1.1); leaf(v, -2, at(0) + 0.3, 0, 2, 3, '#6ae05a', 1.1);
      for (const [x, r, k] of [[-3.9, 5.4, 0.9], [3.9, 5.6, 0.9], [-2.6, 7.6, 0.9], [2.6, 7.8, 0.9], [0, 8.6, 1], [0, 1.4, 0.95], [-2.7, 1.5, 0.95], [2.7, 1.5, 0.95]]) v.box(x, at(r) - 0.8, z * k - 0.2, 1.7, 1.7, 1.4, '#b870ff').box(x - 0.4, at(r) + 0.2, z * k + 0.52, 0.4, 0.4, 0.1, '#f0dcff', FLAT);
    },
  },
  fries: {
    art: ['.y..y....y..', '.y.yy.y..yy.', 'yy.yyyy.yyy.', 'yyYyyyyYyyyy', 'yyYyyYyYyYyy', 'yyYyyYyYyYyy', 'rrrrrrrrrrrr', 'rrrrrrrrrrrr', 'rrrrrrrrrrrr', '.rrrrrrrrrr.', '.rrrrrrrrrr.', '.wwrrwwrrww.', '..rrrrrrrr..'],
    c: { y: '#ffd83a', Y: '#e8ae14', r: '#f0263a', w: '#ffffff' }, d: 6.5, eyes: [6.8, 2.3, 3.1, { iris: '#ff9a1a', brow: '#6a0812', tilt: -0.35 }], mouth: [9.2, 'grin', 0.46], limb: ['#ffd83a', '#e8ae14'], shoe: ['shoe', '#f0263a', '#ffd83a'], arm: [7.6], aura: '#ffd86a',
    extra: (v, at) => { for (const [x, z, h, rz, rx] of [[-4.4, 1.6, 5.6, 0.2, 0.1], [-1.8, 2, 7.2, 0.05, 0.12], [1.2, -1.8, 7.8, -0.06, -0.1], [3.6, 1.6, 6.6, -0.16, 0.1], [-3, -1.8, 6.6, 0.12, -0.12]]) v.box(x, at(6), z, 1.2, h + 2, 1.2, '#ffe26a', { rz, rx }); },
  },
  avocado: {
    art: ['....ddd....', '...dllld...', '..dlllllld.', '..dllllllld', '.dllllllld.', '.dllllllld.', 'dllllllllld', 'dlllbbbllld', 'dllbbbbblld', 'dllbbbbblld', 'dllbbbbblld', '.dllbbblld.', '..ddddddd..'],
    c: { d: '#1f6a34', l: '#d8f07a', b: '#8a4a1e' }, d: 6.5, puff: 1, eyes: [4, 1.8, 2.9, { iris: '#2a9a4a', brow: '#164a22', tilt: -0.2 }], mouth: [6.1, 'smile', 0.36], limb: ['#2c8a46', '#1f6a34'], shoe: ['shoe', '#ffcf3a'], arm: [6.4], hold: ['mace', '#ffd23a', '#1f6a34', '#4aff9a'], aura: '#8aff9a',
    extra: (v, at, z) => { v.box(0, at(10.6), z - 0.4, 4.2, 3.9, 1.6, '#9a5626').box(-1, at(8.4), z + 1.2, 0.9, 0.9, 0.1, '#e0a070', FLAT); crown(v, 0, at(0) + 0.5, 2.6, '#ffd23a', '#2ae88a'); },
  },
  carrot: {
    art: ['..oooooo..', '.oooooooo.', 'oooooooooo', 'oooooooooo', 'oooOOooooo', 'oooooooooo', '.oooooooo.', '.oooooOOo.', '.oooooooo.', '..oooooo..', '..oOOooo..', '...oooo...', '...oooo...'],
    c: { o: '#ff7a1a', O: '#d8560a' }, d: 7.8, puff: 1, tall: 5, eyes: [3, 2, 3, { iris: '#ff3a1a', brow: '#7a2a04', tilt: 0.42 }], mouth: [6.2, 'evil', 0.44], limb: ['#ff9a4a', '#d8560a'], shoe: ['boot', '#2a7a2a', '#123a14'], arm: [6], hold: ['sword', '#ffe8a0', '#ff4a1a', '#5a1a0a'], aura: '#ff8a3a',
    extra: (v, at) => { for (const [x, h, r, t] of [[0, 6, 0, 0], [-1.4, 5.4, 0.35, 0], [1.4, 5.4, -0.35, 0], [-2.2, 3.8, 0.75, 0], [2.2, 3.8, -0.75, 0], [0, 4.4, 0, 0.45]]) leaf(v, x, at(0) + 0.3, 0, 1.3, h, h > 5 ? '#36b43c' : '#62dc52', r, t); },
  },
  pizza: {
    art: ['.uuuuuuuuuuu.', 'uuuuuuuuuuuuu', 'uuuuuuuuuuuuu', 'yyyyyyyyyyyyy', '.yyyyyyyyyyy.', '.yyyyyyyyyyy.', '..yyyyyyyyy..', '..yyyyyyyyy..', '...yyyyyyy...', '...yyyyyyy...', '....yyyyy....', '....yyyyy....'],
    c: { u: '#d08a3c', y: '#ffc62a' }, d: 3.9, eyes: [4.4, 2.2, 3.2, { iris: '#e8301a', brow: '#7a2a0a', tilt: 0.38 }], mouth: [7.4, 'fangs', 0.44], limb: ['#ffb02a', '#d8860e'], shoe: ['shoe', '#e8301a'], arm: [6.8, 6.8], hold: ['hammer', '#e8301a', '#d08a3c'], aura: '#ff7a2a',
    extra: (v, at, z) => {
      v.box(0, at(1) - 0.7, 0.3, 17.4, 2.4, 5.4, '#e09c4a');
      for (const [x, r] of [[-6, 4.3], [5.9, 4.5], [0.2, 9.4], [-3.6, 8.8]]) v.box(x, at(r) - 0.9, z, 1.9, 1.9, 0.5, '#d8281e').box(x - 0.3, at(r), z + 0.2, 0.5, 0.5, 0.2, '#ff8a6a', FLAT);
      for (const [x, r, h] of [[-3.8, 10.2, 2], [3.6, 10.4, 2.6]]) v.box(x, at(r), 0.6, 0.8, h, 2, '#ffd85a');  // (dripping cheese)
    },
  },
  rocket: {
    art: ['....rr....', '...rrrr...', '..rrrrrr..', '..wwwwww..', '.wwwwwwww.', '.wwwwwwww.', '.wwwwwwww.', '.wwwwwwww.', '.wwwwwwww.', '.bbbbbbbb.', '.wwwwwwww.', 'rrwwwwwwrr', 'rr.gggg.rr'],
    c: { r: '#f0302a', w: '#f4f6fb', b: '#2a5af0', g: '#6a7284' }, d: 7.8, puff: 1, eyes: [5.2, 2, 3.1, { iris: '#2a9af0', rim: '#2a5af0', brow: '#8a1410', tilt: 0.36 }], mouth: [7.6, 'grin', 0.44], limb: ['#c8d0de', '#98a2b4'], shoe: ['boot', '#f0302a', '#7a1410', '#ffcf3a'], arm: [7.6], aura: '#ff8a2a',
    extra: (v, at, z) => {
      v.box(0, at(0) + 0.5, 0, 0.9, 2.2, 0.9, '#ffcf3a').box(0, at(12), -z + 0.4, 1.3, 4.4, 3.4, '#f0302a');
      for (const [y, w, c] of [[-2, 3, '#ffd23a'], [-3.8, 2, '#ff8a1a'], [-5.2, 1.1, '#ff3a1a']]) v.box(0, y, -1.6, w, 1.8, w, c, FLAT);
      for (const x of [-3.6, -1.2, 1.2, 3.6]) v.box(x, at(9) - 0.3, z * 0.9, 0.7, 0.7, 0.5, '#ffcf3a', FLAT);
    },
  },
  pencil: {
    art: ['....kk....', '...kkkk...', '...tttt...', '..tttttt..', '.tttttttt.', '.yYyyyyYy.', '.yYyyyyYy.', '.yYyyyyYy.', '.yYyyyyYy.', '.yYyyyyYy.', '.yYyyyyYy.', '.ssssssss.', '.pppppppp.'],
    c: { k: '#33333e', t: '#f4d6a0', y: '#ffd21f', Y: '#f0ae0a', s: '#c4ccd8', p: '#ff7a9a' }, d: 7.8, puff: 1, eyes: [6, 2, 3, { iris: '#e8a01a', brow: '#7a4a04', tilt: -0.15 }], mouth: [8.6, 'grin', 0.44], limb: ['#ffd21f', '#f0ae0a'], shoe: ['shoe', '#ff7a9a'], arm: [8], hold: ['sword', '#ffe88a', '#ff7a9a', '#c4ccd8'], aura: '#ffe88a',
    extra: (v, at, z) => { for (const x of [-3.2, -1.1, 1.1, 3.2]) v.box(x, at(11) - 0.5, z * 0.86, 0.5, 1, 0.5, '#8e98a8', FLAT); },
  },
  dice: {
    art: ['.rrrrrrrrr.', 'rrrrrrrrrrr', 'rrrrrrrrrrr', 'rrrrrrrrrrr', 'rrrrrrrrrrr', 'rrrrrrrrrrr', 'rrrrrrrrrrr', 'rrrrrrrrrrr', 'rrrrrrrrrrr', '.rrrrrrrrr.'],
    c: { r: '#c01028' }, d: 13, eyes: [3.2, 2.6, 3.6, { iris: '#ff3a1a', rim: '#ffd23a', brow: '#ffd23a', tilt: 0.3 }], mouth: [6.7, 'fangs', 0.6], limb: ['#2a1016', '#16080c'], shoe: ['boot', '#ffcf3a', '#7a4a0a'], arm: [5.4], hold: ['mace', '#ffcf3a', '#7a0a18', '#ff2a3a'], thick: 1.45, aura: '#ff3a4a',
    extra: (v, at, z) => {
      const w = '#fff4d8';
      for (const s of [-1, 1]) {
        for (const [a, b] of [[-3.4, 3.4], [3.4, 3.4], [0, 0], [-3.4, -3.4], [3.4, -3.4]]) v.box(s * 7.15, 5.2 + b, a, 0.3, 1.9, 1.9, w, FLAT);
        v.box(s * 5.6, at(0) - 0.4, z + 0.05, 1.5, 1.5, 0.3, w, FLAT).box(s * 5.6, at(9) - 0.4, z + 0.05, 1.5, 1.5, 0.3, w, FLAT);
      }
      for (const a of [-3.2, 0, 3.2]) for (const s of [-1, 1]) v.box(s * 3, at(0) + 0.6, a, 1.8, 0.3, 1.8, w, FLAT);
    },
  },
  one: {
    art: ['...bbbbb..', '..bbbbbb..', '.bbbbbbb..', 'bbbbbbbb..', 'bbbbbbbb..', '..bbbbbb..', '..bbbbbb..', '..bbbbbb..', '..bbbbbb..', '..bbbbbb..', 'bbbbbbbbbb', 'bbbbbbbbbb'],
    c: { b: '#2f6af8' }, d: 6.5, tall: 3.4, eyes: [3.3, 1.8, 2.9, { x: 0, iris: '#ffc81a', brow: '#0c2a80', tilt: 0.3 }], mouth: [6.6, 'evil', 0.44, { x: 0 }], limb: ['#eef2ff', '#b8c8f4'], shoe: ['boot', '#ffcf3a', '#a8720a'], arm: [7, 5], hold: ['sword', '#d8f0ff', '#ffcf3a', '#2f6af8'], aura: '#6aa8ff',
    extra: (v, at) => {
      crown(v, 0.6, at(0) + 0.6, 3.4, '#ffd23a', '#3ae0ff');
      v.box(0, at(11) - 0.7, 0, 13.4, 0.9, 7, '#ffd23a').box(0.6, 1, -3.8, 8.4, 11.4, 0.7, '#e0283c', { rx: 0.12 });
    },
  },
  trophy: {
    art: ['yyyyyyyyyyy', 'ylyyyyyyyoy', 'ylyyyyyyyoy', 'ylyyyyyyyoy', 'ylyyyyyyyoy', 'ylyyyyyyyoy', '.ylyyyyyoy.', '.yyyyyyyyy.', '...yyyyy...', '....yyy....', '..yyyyyyy..', '.wwwwwwwww.', '.wwwwwwwww.'],
    c: { y: '#ffc91f', l: '#fff2a0', o: '#e09a0a', w: '#f4f4fc' }, d: 9.1, puff: 1, tall: 3, eyes: [2.8, 2.2, 3.2, { iris: '#ff9a1a', brow: '#9a5a04', tilt: -0.12 }], mouth: [5.4, 'grin', 0.46], limb: ['#fff0b0', '#ffc91f'], shoe: ['shoe', '#ffffff', '#ffc91f', '#ffc91f'], arm: [8.6, 4.2], aura: '#fff0a0',
    extra: (v, at, z) => {
      for (const s of [-1, 1]) v.box(s * 8.2, at(1.4), 0, 2.4, 1.2, 1.6, '#ffc91f').box(s * 9, at(4.6), 0, 1.2, 4.6, 1.6, '#ffc91f').box(s * 8, at(5.4), 0, 2.6, 1.2, 1.6, '#e09a0a');
      words(v, '1', 0, at(11.5), z * 0.9, 0.5, '#e09a0a');
      v.box(0, at(0) + 1.2, 0, 1.4, 3.6, 1.4, '#ffffff', { rz: 0.78 }).box(0, at(0) + 1.2, 0, 1.4, 3.6, 1.4, '#ffffff', { rz: -0.78 }).box(0, at(0) + 1.9, 0, 2, 2, 2, '#fff6c0');
    },
  },
  chest: {
    art: ['..uuyuuuyuu..', '.uuuyuuuyuuu.', 'uuuuyuuuyuuuu', 'uuuuyuuuyuuuu', 'yyyyyyyyyyyyy', 'uuuuyuuuyuuuu', 'uuuuyuuuyuuuu', 'uuuuyuuuyuuuu', 'uuuuyuuuyuuuu', 'yyyyyyyyyyyyy'],
    c: { u: '#4a1f78', y: '#ffc42a' }, d: 10.4, tall: 3.6, eyes: [2, 3, 3.5, { iris: '#ff2aff', rim: '#1a0830', brow: '#ffc42a', tilt: 0.42 }], mouth: [6.3, 'fangs', 0.78], limb: ['#2a1048', '#ffc42a'], shoe: ['boot', '#2a1048', '#120620', '#ffc42a'], arm: [5.4], hold: ['club', '#ffc42a', '#4a1f78', '#ff4aff'], thick: 1.6, aura: '#e04aff',
    extra: (v, at, z) => {
      for (const s of [-1, 1]) {
        v.box(s * 5.4, at(0) - 0.4, 0, 2, 2.6, 2, '#fff0d8', { rz: -s * 0.5 }).box(s * 7, at(0) + 1.4, 0, 1.4, 2.4, 1.4, '#ffffff', { rz: -s * 0.1 });
        for (const y of [0.4, 10.6]) v.box(s * 7.6, y, z - 0.8, 1.8, 1.8, 1.8, '#ffe07a');
      }
      crown(v, 0, at(0) + 0.6, 3.2, '#ffe04a', '#ff2aff');
    },
  },
};

// ---------------------------------------------------------------- the protectors of stages 5 to 10
// (stages 1 to 4: see BlockGuardian.js)
export const GUARDS = {
  pumpkin: {
    art: ['...oOooOooOo...', '.ooOooOOooOooo.', 'oOoOooOOooOooOo', 'oOoOooOOooOooOo', 'oOoOooOOooOooOo', 'oOoOooOOooOooOo', 'oOoOooOOooOooOo', 'oOoOooOOooOooOo', 'oOoOooOOooOooOo', '.ooOooOOooOooo.', '..oOooOOooOoo..'],
    c: { o: '#ff7e14', O: '#d8560a' }, d: 14.3, puff: 1, tall: 3.6, eyes: [3.6, 3.6, 4.6, { iris: '#ff5a0a', white: '#ffe04a', rim: '#3a1204', brow: '#3a1204', tilt: 0.5 }], mouth: [7.4, 'fangs', 0.92, { c: { '#': '#3a1204', w: '#ffd23a', k: '#5a1c02' } }], limb: ['#3f7a2a', '#28561a'], shoe: ['boot', '#5a2e10', '#2a1206', '#ff7e14'], thick: 1.9, hold: ['club', '#6a3c18', '#3e2210', '#ffb02a'],
    extra: (v, at) => { v.box(0, at(0) + 0.4, 0, 2.2, 3.4, 2.2, '#4f8a2a', { rz: 0.25 }); leaf(v, 3.4, at(0) + 0.4, 0, 3, 4.4, '#58b83a', -1.15); leaf(v, -3, at(0) + 0.4, 1.4, 2.4, 3.6, '#3f9a2e', 1.15); },
  },
  ten: {
    art: ['.yyyy..yyyyyyyyyy.', 'yyyyy.yyyyyyyyyyyy', 'yyyyy.yyyyyyyyyyyy', '.yyyy.yyyyyyyyyyyy', '.yyyy.yyyyyyyyyyyy', '.yyyy.yyyyyyyyyyyy', '.yyyyyyyyyyyyyyyyy', '.yyyyyyyyyyyyyyyyy', '.yyyy.yyyyyyyyyyyy', '.yyyy.yyyyyyyyyyyy', 'yyyyyyyyyyyyyyyyyy', 'yyyyyyyyyyyyyyyyyy', 'yyyyyy.yyyyyyyyyy.'],
    c: { y: '#ffc21a' }, d: 6.5, tall: 3, eyes: [3, 2.9, 4, { x: 3.9, iris: '#e8200e', brow: '#7a4204', tilt: 0.42 }], mouth: [7.8, 'fangs', 0.84, { x: 3.9 }], limb: ['#fff0b8', '#e8a80e'], shoe: ['boot', '#c87a08', '#6a3a04', '#fff0b8'], thick: 1.8, arm: [6.4], hold: ['hammer', '#ffd84a', '#8a4e10'],
    extra: (v, at) => { crown(v, 3.9, at(0) + 0.6, 4.6, '#fff0a0', '#ff2a3a'); for (const [x, r] of [[-8.6, 1], [-8.6, 11], [10.4, 1], [10.4, 11]]) v.box(x, at(r), 0, 0.9, 0.9, 7, '#fff4b8'); },
  },
  wardrobe: {
    art: ['bbbbbbbbbbbbb', 'bllllbbbllllb', 'bllllbbbllllb', 'bllllbbbllllb', 'bllllbbbllllb', 'bllllbbbllllb', 'bbbbbbbbbbbbb', 'bbbbbbbbbbbbb', 'bbbbbbbbbbbbb', 'bbbbbbbbbbbbb', 'bbbbbbbbbbbbb', 'bLLLLLLLLLLLb', 'bbbbbbbbbbbbb'],
    c: { b: '#2440c4', l: '#4a74f8', L: '#3658e0' }, d: 9.1, tall: 2.6, eyes: [3.4, 4, 4.8, { iris: '#2ae0ff', rim: '#0a1450', brow: '#ffcf3a', tilt: 0.38 }], mouth: [8.4, 'fangs', 1.02, { c: { '#': '#0a1450' } }], limb: ['#3658e0', '#1a2c90'], shoe: ['boot', '#1a2c90', '#0a1450', '#ffcf3a'], thick: 1.9, arm: [6.4], hold: ['club', '#3a4a8a', '#1a2450', '#8af0ff'],
    extra: (v, at, z) => {
      v.box(0, at(0) + 0.5, 0, 19, 1.3, 11, '#ffcf3a').box(0, at(0) + 1.8, 0, 12, 1.3, 8, '#2440c4').box(0, at(0) + 1.6, 3, 3, 2.4, 3, '#8af0ff', { ry: 0.78 });
      for (const x of [-2, 2]) v.box(x, at(11) - 0.4, z + 0.3, 1, 1, 0.8, '#ffcf3a');
      v.box(0, -1.2, 0, 18.2, 1, 10.4, '#1a2c90');
    },
  },
  chili: {
    art: ['...gggggg...', '..gggggggg..', '.gGggggggGg.', '.rrrrrrrrrr.', 'rrlrrrrrrrrr', 'rrlrrrrrrrrr', 'rrlrrrrrrrrr', 'rrlrrrrrrrrR', '.rrrrrrrrrrR', '.rrrrrrrrrRR', '..rrrrrrrrRR', '..rrrrrrrrRR', '...rrrrrrRRR', '....rrrrRRRr', '.....rrRRRr.'],
    c: { r: '#ff4a14', l: '#ffa07a', R: '#c42404', g: '#3cae3a', G: '#2a842a' }, d: 9.1, puff: 1, tall: 4, eyes: [5.6, 2.9, 3.9, { x: -0.3, iris: '#ff2a00', white: '#ffe88a', rim: '#4a0a00', brow: '#4a0a00', tilt: 0.48 }], mouth: [9, 'evil', 0.66, { x: -0.3 }], limb: ['#ff4a14', '#c42404'], shoe: ['boot', '#6a1202', '#2a0600', '#ffc02a'], thick: 1.8, arm: [7.6], leg: 2.6, hold: ['bat', '#ffb02a', '#c42404'],
    extra: (v, at, z) => {
      v.box(0.6, at(0) + 0.4, 0, 1.9, 4.4, 1.9, '#2a842a', { rz: -0.35 });
      v.box(4.6, -1.4, 0, 3, 2.4, 3.4, '#ff4a14').box(6.6, -1, 0, 2.4, 2.4, 2.6, '#ff4a14', { rz: 0.4 }).box(8, 0.4, 0, 1.6, 2.4, 1.8, '#c42404', { rz: -0.3 });   // (its tip curls up)
      for (const [x, h, zz] of [[-4.6, 3.4, 0], [4.8, 3.8, 0], [-2.8, 2.8, -2.6], [3, 3, -2.8]]) v.box(x, at(1.4), zz, 1.7, h + 1.6, 1.7, '#ffb01a', FLAT).box(x, at(1.4) + h + 1, zz, 1, 1.8, 1, '#ffe86a', FLAT);   // (flames)
    },
  },
  titan: {
    art: ['....gGggGgg....', '..gGggGggGggG..', '.ggGggGggGggGg.', 'gGggGggGggGggGg', 'gGggGggGggGggGg', 'gGggGggGggGggGg', 'gGggGggGggGggGg', 'gGggGggGggGggGg', 'gGggGggGggGggGg', 'gGggGggGggGggGg', '.ggGggGggGggGg.', '..gGggGggGggG..', '....gGggGgg....'],
    c: { g: '#48c84a', G: '#157a34' }, d: 14.3, puff: 1, tall: 2.4, eyes: [4.4, 3.4, 4.6, { iris: '#ff2a4a', rim: '#062a12', brow: '#062a12', tilt: 0.46 }], mouth: [8.6, 'fangs', 1, { c: { '#': '#eaffd0', k: '#e0203c', w: '#ffffff' } }], limb: ['#2aa040', '#157a34'], shoe: ['boot', '#0e5a26', '#062a12', '#ff4a5a'], thick: 2.1, hold: ['club', '#ff5a6a', '#157a34', '#20141a'],
    extra: (v, at, z) => { v.box(0, at(0) + 0.4, 0, 1.3, 2.6, 1.3, '#8a9a3a', { rz: -0.4 }); for (const [x, r, h] of [[-7.4, 3.2, 3], [-6.6, 2.4, 2.4], [6.8, 9.4, 3]]) v.box(x, at(r) - 1, z * 0.6, 0.9, h, 0.6, '#ff5a6a', { ...FLAT, rz: 0.5 }); },
  },
  throne: {
    art: ['..y....y....y..', '.kykk.kyk.kkyk.', '.kkkkkkkkkkkkk.', '.kpppppppppppk.', '.kpppppppppppk.', '.kpppppppppppk.', '.kpppppppppppk.', '.kpppppppppppk.', '.kpppppppppppk.', '.kpppppppppppk.', '.kpppppppppppk.', '.kkkkkkkkkkkkk.', '.yyyyyyyyyyyyy.', '.kkkkkkkkkkkkk.'],
    c: { k: '#241c30', p: '#a01230', y: '#ffc22a' }, d: 5.2, eyes: [5.2, 3.7, 4.8, { iris: '#ff3a0a', white: '#ffd84a', rim: '#160a1c', brow: '#ffc22a', tilt: 0.46 }], mouth: [9, 'fangs', 0.94], limb: ['#3a2c4c', '#ffc22a'], shoe: ['boot', '#241c30', '#0e0a14', '#ffc22a'], thick: 2.1, arm: [7, 11.6], leg: 5, hold: ['mace', '#ffc22a', '#241c30', '#ff4a1a'],
    extra: (v, at, z) => {
      v.box(0, -0.6, 4.6, 18, 2.4, 9.4, '#241c30').box(0, 1.8, 4.8, 13, 1.1, 8.4, '#c81a3c').box(0, -0.2, 9.4, 18.2, 1, 0.6, '#ffc22a');
      for (const s of [-1, 1]) {
        v.box(s * 9.2, -0.6, 4.4, 2.6, 7, 10, '#241c30').box(s * 9.2, 6.4, 4.4, 3.2, 1.3, 10.8, '#ffc22a').box(s * 9.2, 5.6, 9.8, 2.4, 2.4, 1.6, '#ffe07a');
        v.box(s * 8.4, at(1) - 0.6, 0, 2, 5.6, 2, '#ff6a1a', { rz: -s * 0.35 }).box(s * 10, at(1) + 4, 0, 1.4, 3.4, 1.4, '#ffd23a', { rz: -s * 0.1 });   // (horns of fire)
        v.box(s * 7.6, -8.5, -1.4, 2, 8.2, 2, '#241c30');
      }
      v.box(0, at(1.4), z - 0.3, 2.6, 2.6, 1.4, '#ff3a1a', { rz: 0.78 });
    },
  },
};
