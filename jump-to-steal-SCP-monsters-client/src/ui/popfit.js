// Fits every popup window (.v-win) to the screen it is on, so the whole window is always seen:
//
//   - it is scaled to the screen's width (never past MAX), centred on the screen;
//   - on a narrow screen (a phone held upright) where that would make the letters too small, the
//     window is laid out narrower instead (class v-narrow: its rows wrap, see responsive.css) and
//     scaled to that width, so it stays readable;
//   - when it is then taller than the screen, it is shrunk a little more (down to MIN_H tall) and
//     past that its body scrolls (class v-fit, --fh = the height it may take);
//   - it stays under Boxity's own menu bar (the bar would cover its title and its X);
//   - the list windows (shop, index, pets, stalls) fill the height of an upright phone (v-tall).
//
// It runs when a window opens, when what is in it changes, and when the screen turns or resizes.

import { safeArea, screenSize, toolbarBottom, toolbarRight } from './fit.js';

const MAX = 1.25;      // never bigger than this on a 1920 x 1080 screen (bigger monitors: more)
const MIN = 0.6;       // below this the letters get too small: lay the window out narrower instead
const SLIM = 590;      // ... but no narrower than this (its rows need it): a very small phone shrinks it instead
const MIN_H = 380;     // shrink a tall window until it is this tall (in its own px); past that, scroll
const READ = 0.8;      // a tall window shrunk to fit whole stays readable down to this: past it, scroll
const READ_SHORT = 0.5;  // ... on a phone held sideways (its Rebirth and Claim buttons in sight at once)
const SHORT_MAX = 0.68;  // ... where a window that scrolls is no bigger than this: more of its rows in sight
const PAD = 10;        // room kept free round the window (px on the screen)
const LISTS = '.v-shop, .v-index, .v-list, .v-pets, .np-shop, .np-index, .sp-gears, .sp-ups, .sp-sell, .k-shop, .k-index, .k-trade.open, .s-grades';

// windows with a button hanging over their lower edge, which cannot scroll: always seen whole
const WHOLE = '.s-foot, .s-fuse, .s-world2, .m-spin, .m-gift';
// what of the k-win windows stands out over their top edge and corners (their own px)
const OUT_TOP = 0, OUT_SIDE = 0;

// (a phone held sideways: a window that cannot be seen whole under Boxity's menu bar goes beside the bar
// instead, where it has the screen's whole height, if it is seen whole there)
function fitWin(el) {
  const { w, h } = screenSize();
  fitIn(el, 0);
  if (h < 520 && w > h && toolbarBottom() && !el.matches(LISTS) && el.classList.contains('v-fit')) {
    fitIn(el, toolbarRight());
    if (el.classList.contains('v-fit')) fitIn(el, 0);
  }
}

// left: how much of the screen's left side is taken (0: the window opens under the menu bar)
function fitIn(el, left) {
  const { w: vw, h: full } = screenSize();
  const sa = { ...safeArea() };
  if (left) sa.l = Math.max(sa.l, left);
  const bar = left ? 0 : Math.max(0, toolbarBottom() - sa.t);     // (Boxity's menu bar: the screen starts under it)
  const vh = full - bar;
  const max = MAX * Math.max(1, Math.min(vw / 1920, vh / 1080));
  const aw = vw - PAD * 2 - sa.l - sa.r;
  const ah = vh - PAD * 2 - sa.t - sa.b;

  // its natural size first (scale does not change offsetWidth / offsetHeight)
  el.classList.remove('v-narrow', 'v-fit', 'v-tall');
  el.style.removeProperty('width');
  el.style.removeProperty('--fh');
  el.style.removeProperty('max-height');
  const all = el.matches(WHOLE), white = el.matches('.k-win');
  const top = white ? OUT_TOP : 0, foot = el.querySelector(':scope > .k-under') ? 68 : 0, wide = white ? OUT_SIDE : 0;
  if (all) el.style.maxHeight = 'none';
  // (scrollHeight: a body that does not scroll can run past the window's own max-height)
  let w = el.offsetWidth, h = Math.max(el.offsetHeight, el.scrollHeight);
  if (!w || !h) return;
  w += wide; h += top + foot;
  // the Index's mutation buttons stand to its left (when shown): leave room for them both sides
  const side = el.parentElement?.querySelector('.v-index-side');
  if (side && side.offsetWidth) w += 2 * (side.offsetWidth + 14);

  // (the Index's mutations and the Trade window's switch stand beside it)
  const beside = el.querySelector(':scope > .w-side');
  if (beside) w += 2 * (beside.offsetWidth + 18);

  let s = Math.min(max, aw / w);
  // (on a computer the HUD stays in sight round a window)
  if (vh >= 520 && vw > vh) s = Math.min(s, (vh * (el.matches('.k-jump') ? 0.2 : white ? 0.84 : 0.88)) / h);
  // (... on both sides too, as in the reference video)
  if (vh >= 520 && vw >= 1000 && vw > vh && !beside) s = Math.min(s, Math.max(0.6, (vw * 0.66) / w));
  if (s < MIN && !el.matches('.v-fuse')) {
    el.classList.add('v-narrow');
    el.style.width = `${Math.floor(Math.max(aw / MIN, SLIM)) - Math.round(wide / 2)}px`;
    // (the X and the icon stand out less there)
    w = white ? el.offsetWidth + wide / 2 : Math.max(el.offsetWidth, el.scrollWidth);
    h = (white ? el.offsetHeight : Math.max(el.offsetHeight, el.scrollHeight)) + top + foot;
    s = Math.min(max, aw / w);
  }
  // (a phone held sideways: a whole row of the Shop's cards with its prices in sight, and Set Jump small
  // enough to see the game behind it)
  if (vh < 520 && vw > vh) {
    if (el.matches('.k-jump')) s = Math.min(s, (vh * 0.27) / h, (vw * 0.54) / w);   // (between the joystick and the buttons)
  }
  if (all) h += 34;                                    // (the hanging button)
  const tall = !all && el.classList.contains('v-narrow') && el.matches(LISTS);
  if (h * s > ah || tall) {
    const whole = ah / h;
    // (a phone held sideways is short: there a window may shrink further to be seen whole)
    const read = vw > vh && vh < 520 ? READ_SHORT : READ;
    if (all) s = whole;
    else if (!tall) s = whole >= Math.min(s, read) ? whole : Math.max(whole, Math.min(s, ah / MIN_H, vw > vh && vh < 520 ? SHORT_MAX : Infinity));
    if (!all && (h * s > ah + 1 || tall)) {
      el.classList.add('v-fit');
      if (tall) el.classList.add('v-tall');
      el.style.setProperty('--fh', `${Math.floor(ah / s - top - foot)}px`);
    }
  }
  // (content that runs past the window's own max-height: let the window grow round it, so it is centred whole)
  if (!el.classList.contains('v-fit') && el.scrollHeight > el.offsetHeight + 1) el.style.maxHeight = 'none';
  el.style.setProperty('--fs', s.toFixed(4));
  el.style.setProperty('--fy', `${((bar + sa.t - sa.b + (top - foot) * s) / 2).toFixed(1)}px`);
  el.style.setProperty('--fx', `${((sa.l - sa.r) / 2).toFixed(1)}px`);
  // the X: always big enough to see and tap
  const x = el.querySelector('.w-x, .np-x, .v-x, .k-x');
  if (x?.offsetWidth) el.style.setProperty('--xk', Math.min(1.5, Math.max(1, 34 / (Math.min(x.offsetWidth, x.offsetHeight) * s))).toFixed(3));
  el.style.setProperty('--inv', (1 / s).toFixed(3));
  // (the Index's mutation buttons sit beside the window, sized with it)
  el.parentElement?.style.setProperty('--pop', s.toFixed(4));
  if (side?.offsetHeight) el.parentElement.style.setProperty('--side', Math.min(s, ah / side.offsetHeight).toFixed(4));
}

function fitAll() {
  document.querySelectorAll('.v-win').forEach(fitWin);
}

let queued = 0;
const soon = () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(fitAll); };

export function startPopFit() {
  // a window opening, or its insides changing (a tab switched, a list filling): fit it before it
  // is drawn (the observer runs before the next paint)
  new MutationObserver((list) => {
    for (const m of list) {
      const t = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      if (t?.closest?.('.v-wrap') || [...m.addedNodes].some((n) => n.nodeType === 1 && (n.matches('.v-wrap, .v-win') || n.querySelector?.('.v-win')))) {
        fitAll();
        return;
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('resize', soon);
  window.addEventListener('orientationchange', () => { soon(); setTimeout(fitAll, 300); });
  window.addEventListener('hud-areas', soon);
  window.visualViewport?.addEventListener('resize', soon);
  document.fonts?.ready.then(fitAll);
}
