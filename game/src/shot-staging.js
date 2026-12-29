// Deterministic staged ends for the demo mode (?demo=1) and the
// maker's screenshots (?shot=cover|aim|score|cup). Each stage is a
// real game state — same stones, physics and HUD as live play —
// seeded so it replays identically every time.

import { ICE, AI_SKIPS, MODES } from './sheet-geometry.js';
import { makeStone } from './stone-physics.js';
import { newMatchState } from './match-scoring.js';

function placedStone(team, x, y, angle) {
  const stone = makeStone(team, x, y);
  stone.angle = angle || 0;
  return stone;
}

function slidingStone(team, x, y, vx, vy, turn) {
  const stone = makeStone(team, x, y);
  stone.vx = vx; stone.vy = vy; stone.turn = turn; stone.moving = true;
  // Trail and polished brush lane from the hack to here, curving as
  // a real delivery does: straight early, bending late.
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const px = ICE.hackX + (x - ICE.hackX) * t;
    const bend = Math.sin(t * Math.PI * 0.62) * 34 * turn;
    const py = ICE.centreY + (y - ICE.centreY) * t + bend * (1 - t);
    stone.trail.push({ x: px, y: py });
    if (t > 0.45) stone.brushed.push({ x: px, y: py, life: 0.45 + t * 0.55 });
  }
  return stone;
}

function houseStones() {
  const cy = ICE.centreY;
  return [
    placedStone(0, ICE.buttonX - 16, cy + 10, 0.6),   // red shot stone
    placedStone(1, ICE.buttonX + 30, cy - 26, 2.1),   // gold second
    placedStone(0, ICE.buttonX + 52, cy + 34, 1.2),
    placedStone(1, ICE.buttonX - 58, cy - 40, 2.8),
    placedStone(1, ICE.buttonX - 4, cy + 66, 0.2),
    placedStone(0, 726, cy - 18, 1.7),                // red guard, free-guard zone
    placedStone(1, 700, cy + 44, 2.4),                // gold guard
  ];
}

export function stageCover(state) {
  const match = newMatchState(MODES[1], AI_SKIPS[1]);
  match.phase = 'sliding'; match.end = 6; match.score = [4, 3];
  match.endScores = [[1, 0], [0, 2], [2, 0], [0, 1], [1, 0]];
  match.hammer = 0; match.style = [3, 2];
  match.callsMade = [3, 2]; match.callsTaken = [5, 5];
  match.stonesThrown = [6, 7];
  const delivered = slidingStone(0, 604, ICE.centreY + 30, 196, -14, 1);
  state.match = match;
  state.stones = [...houseStones(), delivered];
  state.delivered = delivered;
  state.call = 'draw'; state.sweeping = true; state.speed = 300; state.turn = 1;
  state.banner = 'CALL: DRAW — sweep! Sweeping straightens the curl.';
  state.phaseText = 'Your stone is sliding — hold SPACE or the mouse to sweep it home.';
  return state;
}

export function stageAim(state) {
  const match = newMatchState(MODES[1], AI_SKIPS[2]);
  match.phase = 'aim'; match.end = 3; match.score = [2, 2];
  match.endScores = [[2, 0], [0, 2]];
  match.hammer = 1; match.style = [2, 3];
  match.callsMade = [2, 3]; match.callsTaken = [4, 4];
  match.stonesThrown = [5, 5];
  state.match = match;
  const cy = ICE.centreY;
  state.stones = [
    placedStone(1, ICE.buttonX - 12, cy - 8, 2.1),   // gold shot stone
    placedStone(0, ICE.buttonX + 44, cy + 30, 0.6),
    placedStone(1, ICE.buttonX + 58, cy - 44, 2.8),
    placedStone(0, ICE.buttonX - 52, cy + 52, 1.2),
    placedStone(1, 712, cy + 58, 2.4),                // gold guard, off the line
    placedStone(0, 738, cy - 64, 1.7),                // red guard
  ];
  state.delivered = null;
  state.call = 'takeout'; state.speed = 428; state.turn = 1;
  state.angle = Math.atan2(-52, ICE.buttonX - ICE.hackX);
  state.banner = 'CALL: TAKEOUT — the dashed line is your predicted curl.';
  state.phaseText = 'Aim with the mouse · wheel sets weight · A/D sets turn · ENTER delivers.';
  return state;
}

export function stageScore(state) {
  const match = newMatchState(MODES[1], AI_SKIPS[1]);
  match.phase = 'end-scored'; match.end = 7; match.score = [6, 3];
  match.endScores = [[1, 0], [0, 2], [2, 0], [0, 1], [1, 0], [2, 0]];
  match.hammer = 1; match.style = [4, 2];
  match.callsMade = [4, 2]; match.callsTaken = [7, 7];
  match.stonesThrown = [8, 8];
  const stones = houseStones();
  const delivered = slidingStone(0, ICE.buttonX - 40, ICE.centreY - 6, 0, 0, 1);
  delivered.moving = false;
  state.match = match;
  state.stones = [...stones, delivered];
  state.delivered = delivered;
  state.call = 'draw'; state.speed = 292; state.turn = 1; state.sweeping = false;
  state.countingIds = new Set([stones[0].id, delivered.id]);
  state.banner = 'You score 2. Hammer passes to Tomas Reber.';
  state.overlay = {
    title: 'END 6 · YOU SCORE 2',
    subtitle: 'Two red stones count inside the gold. Call made: DRAW ★',
  };
  state.phaseText = 'Counting stones are ringed in gold. Next end starts shortly — or press ENTER.';
  return state;
}

export function stageCupFinal(state) {
  const match = newMatchState(MODES[2], AI_SKIPS[2]);
  match.phase = 'sliding'; match.end = 6; match.score = [5, 5];
  match.endScores = [[1, 0], [0, 1], [2, 0], [0, 2], [2, 2]];
  match.hammer = 0; match.cupRound = 2; match.cupWins = 2;
  match.style = [5, 4]; match.callsMade = [5, 4]; match.callsTaken = [9, 9];
  match.stonesThrown = [7, 8];
  const delivered = slidingStone(0, 612, ICE.centreY - 20, 172, 10, -1);
  state.match = match;
  state.stones = [...houseStones(), delivered];
  state.delivered = delivered;
  state.call = 'freeze'; state.sweeping = true; state.speed = 278; state.turn = -1;
  state.banner = 'HAMMER STONE, CUP FINAL — call: FREEZE. Sweep it onto hers!';
  state.phaseText = 'Last stone of the Lantern Cup final. The house is watching.';
  return state;
}

export const SHOT_STAGES = {
  cover: stageCover, aim: stageAim, score: stageScore, cup: stageCupFinal,
};
