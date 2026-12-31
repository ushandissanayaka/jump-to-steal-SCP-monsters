// The track is a giant staircase of 10 stages, every one higher than the one before it. Each stage
// has two parts (like the video):
//
//   the lower field   where its country guardian roams
//   the upper part    past a ledge (LEDGE, one jump up from anywhere near it), where the lucky blocks are
//
// and from the end of its upper part a sheer wall climbs to the next stage. The walls get taller
// stage by stage (STAGE_CLIMB): the first one an ordinary jump gets up, every later one needs a
// higher jump, so you have to bounce on your trampoline (the Jump it gives makes you jump higher)
// before you can get onto the next stage. Stage 10 stands nearly 1500 high: from the hub you look up
// the whole tower of stages (StartingPlace.buildTowerLod keeps it in view from afar).
//
// Everything on the track (the floor, the walls, the lucky blocks, the guardians, the night walls)
// stands at trackY(z): the floor's height there. The hub (z >= WORLD.wallZ) is flat, at height 0.

import { WORLD } from '../../shared/gameData.js';

// how long each stage of the track is, from the hub's north wall onwards (stage 1 first)
export const STAGE_LENGTHS = [250, 260, 280, 280, 280, 280, 280, 280, 280, 280];

// the ledge between a stage's lower field and its upper part: taller than the stage's name written across
// it. An ordinary jump lifts the feet only about 6.5, so a jump made just in front of a ledge is helped up
// onto it, whatever your Jump (see ledgeAhead and Player.update)
export const LEDGE = 15;
const LEDGE_HELP = 24;   // (from this far in front of it)
// how far past a stage's start its upper part begins
const UPPER_AT = 120;
// the wall up onto each stage, from the upper part of the stage before (stage 1 has none)
export const STAGE_CLIMB = [0, 10, 22, 40, 65, 100, 145, 200, 270, 360];

// where each stage begins (z), stage 1 first
export const STAGE_STARTS = STAGE_LENGTHS
  .reduce((a, len) => [...a, a[a.length - 1] - len], [WORLD.wallZ])
  .slice(0, STAGE_LENGTHS.length);

// the floor height of stage i's lower field (0 = stage 1)
const HEIGHTS = STAGE_CLIMB.reduce((a, c, i) => [...a, i ? a[i - 1] + LEDGE + c : 0], []);
export const stageHeight = (i) => HEIGHTS[Math.max(0, Math.min(HEIGHTS.length - 1, i))];

// every stage's upper part: its front edge (z) and its floor's height, by stage number (1 = stage 1)
export const STAGE_UPPERS = Object.fromEntries(STAGE_STARTS.map((z, i) => [i + 1, { z: z - UPPER_AT, y: stageHeight(i) + LEDGE }]));
export const STAGE1_UPPER = STAGE_UPPERS[1];
export const STAGE2_UPPER = STAGE_UPPERS[2];

// (the old flights of steps between stages are gone: a stage's upper part runs right to its end)
export const FLIGHT_LENGTH = 0;

// where stage n (1 = stage 1) begins and ends (z), and whether z is in it / in its lower field
export const stageStart = (n) => STAGE_STARTS[n - 1];
export const stageEnd = (n) => STAGE_STARTS[n - 1] - STAGE_LENGTHS[n - 1];
export const inStage = (n, z) => z < stageStart(n) && z > stageEnd(n);
export const inStageLower = (n, z) => z < stageStart(n) && z > (STAGE_UPPERS[n]?.z ?? stageEnd(n));
export const inStage1Lower = (z) => inStageLower(1, z);
export const inStage1 = (z) => inStage(1, z);

// How much Jump (the stat the trampoline gives) it takes to get up the wall onto stage n. A jump
// reaches 6.56 x jumpMul² (jumpMul² = 1 + Jump / 150, up to 56: see Game.applyJump), and an edge 2 above the
// feet can be stepped onto. (A little over that: a real jump, frame by frame, comes out a touch lower, and
// whoever has the Jump a stage asks for must always get up its wall.)
export const JUMP_REACH = 6.56;
export function climbJump(n) {
  const c = STAGE_CLIMB[n - 1] || 0;
  return Math.max(0, Math.ceil(150 * (((c - 2) * 1.004 + 0.5) / JUMP_REACH - 1)));
}

// how high a jump from (y, z) has to reach to get up the ledge just ahead (0: no ledge there)
export function ledgeAhead(y, z) {
  if (!(z < WORLD.wallZ)) return 0;
  const i = stageIndexAt(z), gap = z - STAGE_UPPERS[i + 1].z, top = stageHeight(i) + LEDGE;
  return gap > 0 && gap < LEDGE_HELP && y < top ? top - y : 0;
}

// standing (at height y) at the foot of something to jump up on the way into the track: the ledge of the stage
// you are in, or the wall onto the next one (the guide says to jump there)
export function jumpAhead(y, z) {
  if (!(z < WORLD.wallZ)) return false;
  if (ledgeAhead(y, z)) return true;
  const i = stageIndexAt(z), next = STAGE_STARTS[i + 1];
  return next != null && z - next < LEDGE_HELP && y < stageHeight(i + 1) - 1;
}

// which stage z is in (0 = stage 1)
export function stageIndexAt(z) {
  let i = 0;
  while (i < STAGE_STARTS.length - 1 && z <= STAGE_STARTS[i + 1]) i++;
  return i;
}

// the height of the track's floor at z (0 in the hub)
export function trackY(z) {
  if (!(z < WORLD.wallZ)) return 0;
  const i = stageIndexAt(z);
  return stageHeight(i) + (z <= STAGE_UPPERS[i + 1].z ? LEDGE : 0);
}
