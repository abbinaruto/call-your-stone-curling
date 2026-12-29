// Call Your Stone — Lantern Rink Curling.
// Call the shot, deliver with line, weight and turn, then sweep:
// sweeping carries the stone farther and straightens its curl.
// Eight stones a side, hammer to the team that did not score,
// guards protected until the fifth stone, style stars for calls made.

import {
  VIEW, ICE, PHYSICS, AI_SKIPS, MODES, SHOT_CALLS, clamp, seededRandom,
} from './sheet-geometry.js';
import {
  makeStone, stepStones, anyStoneMoving, simulateDelivery, stoneSpeed,
} from './stone-physics.js';
import {
  newMatchState, teamToThrow, endIsComplete, scoreEnd,
  freeGuardViolation, judgeCalledShot, describeEndResult, matchWinner,
} from './match-scoring.js';
import { chooseAiShot } from './ai-skip.js';
import {
  drawNightRink, drawIceSheet, drawBrushTrail, drawStone,
  drawSweepers, drawAimPreview,
} from './render-sheet.js';
import {
  drawTopBar, drawScorePanel, drawBottomBar, drawBanner, drawMenuOverlay,
} from './render-hud.js';
import { RinkSound } from './sound-synth.js';
import { SHOT_STAGES, stageCover } from './shot-staging.js';

const canvas = document.getElementById('sheet-canvas');
const ctx = canvas.getContext('2d');
document.getElementById('loading-note').remove();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const demoMode = params.get('demo') === '1' || Boolean(shotName);
const random = demoMode ? seededRandom(4242) : Math.random;
const sound = new RinkSound();

const state = {
  match: newMatchState(MODES[1], AI_SKIPS[1]),
  stones: [], delivered: null,
  call: 'draw', angle: 0, speed: PHYSICS.drawSpeed, turn: 1,
  sweeping: false, banner: '', phaseText: '', overlay: null,
  modeId: 'match', skipIndex: 1, muted: false,
  callRects: [], menuRects: [], countingIds: new Set(),
  before: [], thrownTeam: 0, thrownCall: 'draw',
  aiTimer: 0, phaseTimer: 0, sweepSoundTimer: 0,
};
state.match.phase = 'menu';
state.banner = 'Choose a match and a rival skip.';

if (shotName && SHOT_STAGES[shotName]) {
  SHOT_STAGES[shotName](state);
} else if (demoMode) {
  stageCover(state);
}

// ---------- match flow ----------

function startMatch() {
  const mode = MODES.find((m) => m.id === state.modeId) || MODES[1];
  const skip = mode.id === 'cup' ? AI_SKIPS[0] : AI_SKIPS[state.skipIndex];
  state.match = newMatchState(mode, skip);
  beginEnd(0);
  state.banner = mode.id === 'cup'
    ? `Lantern Cup quarter-final vs ${skip.name}. You have hammer.`
    : `End 1 vs ${skip.name}. You have hammer — call your first shot.`;
}

function beginEnd(hammer) {
  const match = state.match;
  match.hammer = hammer;
  match.stonesThrown = [0, 0];
  match.phase = 'aim';
  state.stones = [];
  state.delivered = null;
  state.countingIds = new Set();
  state.overlay = null;
  prepareNextThrow();
}

function prepareNextThrow() {
  const match = state.match;
  if (endIsComplete(match)) { finishEnd(); return; }
  const team = teamToThrow(match);
  state.thrownTeam = team;
  if (team === 1) {
    match.phase = 'ai-thinking';
    state.aiTimer = 1.15;
    state.phaseText = `${match.aiSkip.name} is reading the house…`;
  } else {
    match.phase = 'aim';
    state.phaseText = '';
    if (!state.banner) state.banner = 'Your stone. Call it, then deliver.';
  }
}

function deliverStone(team, angle, speed, turn, call) {
  const match = state.match;
  state.before = state.stones.filter((s) => !s.removed)
    .map((s) => ({ id: s.id, team: s.team, x: s.x, y: s.y, removed: false }));
  const stone = makeStone(team, ICE.hackX, ICE.centreY);
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.turn = turn; stone.moving = true;
  state.stones.push(stone);
  state.delivered = stone;
  state.thrownTeam = team;
  state.thrownCall = call;
  match.stonesThrown[team] += 1;
  match.callsTaken[team] += 1;
  match.phase = 'sliding';
  const label = SHOT_CALLS.find((c) => c.id === call).label;
  state.banner = team === 0
    ? `CALL: ${label} — sweep with SPACE or held mouse!`
    : `${match.aiSkip.name} calls ${label}.`;
  state.phaseText = team === 0
    ? 'Sweeping carries it farther and straightens the curl.'
    : 'Her sweepers are on it…';
}

function settleAfterDelivery() {
  const match = state.match;
  const thrown = state.delivered;
  // Hog-line rule: a stone that never crosses the far hog line and
  // touches nothing is removed.
  const touched = state.before.some((was) => {
    const now = state.stones.find((s) => s.id === was.id);
    return now && (now.removed || Math.hypot(now.x - was.x, now.y - was.y) > 3);
  });
  if (thrown && !thrown.removed && thrown.x <= ICE.hogFarX && !touched) {
    thrown.removed = true;
    state.banner = 'Hogged! The stone never crossed the far hog line.';
  }
  // Free-guard rule.
  const violation = freeGuardViolation(match, state.before, state.stones, state.thrownTeam);
  if (violation && thrown) {
    const guard = state.stones.find((s) => s.id === violation.id);
    if (guard) {
      guard.x = violation.x; guard.y = violation.y;
      guard.vx = 0; guard.vy = 0; guard.moving = false; guard.removed = false;
    }
    thrown.removed = true;
    state.banner = 'Free-guard rule! Guard replaced, delivered stone removed.';
  }
  // Called-shot verdict.
  if (thrown && !violation) {
    const verdict = judgeCalledShot(state.thrownCall, thrown, state.before, state.stones);
    if (verdict) {
      match.style[state.thrownTeam] += 1;
      match.callsMade[state.thrownTeam] += 1;
      state.banner = `${state.thrownTeam === 0 ? '' : match.aiSkip.name + ': '}${verdict} ★`;
      if (state.thrownTeam === 0) sound.callMadeChime();
    } else if (!state.banner.startsWith('Hogged')) {
      state.banner = state.thrownTeam === 0
        ? 'Call missed — no style star. The house still counts.'
        : `${match.aiSkip.name} misses her call.`;
    }
  }
  state.sweeping = false;
  sound.setRumble(0, false);
  if (endIsComplete(match)) { finishEnd(); return; }
  prepareNextThrow();
}

function finishEnd() {
  const match = state.match;
  const result = scoreEnd(state.stones);
  const row = [0, 0];
  if (result.team !== null) {
    row[result.team] = result.points;
    match.score[result.team] += result.points;
  }
  match.endScores[match.end - 1] = row;
  state.countingIds = new Set(result.counting.map((s) => s.id));
  match.phase = 'end-scored';
  state.phaseTimer = 4.2;
  state.banner = describeEndResult(result, match);
  state.overlay = {
    title: `END ${match.end} · ${result.team === null ? 'BLANK END'
      : result.team === 0 ? `YOU SCORE ${result.points}`
        : `${match.aiSkip.name.toUpperCase()} SCORES ${result.points}`}`,
    subtitle: `Score ${match.score[0]} — ${match.score[1]} · style ★ ${match.style[0]} — ${match.style[1]}`
      + (result.team === null ? ' · hammer stays' : ' · hammer passes'),
  };
  sound.endScoredTone(result.team === 0);
}

function advanceAfterEnd() {
  const match = state.match;
  state.overlay = null;
  const lastRow = match.endScores[match.end - 1] || [0, 0];
  const scoredTeam = lastRow[0] > 0 ? 0 : lastRow[1] > 0 ? 1 : null;
  const nextHammer = scoredTeam === null ? match.hammer : 1 - scoredTeam;
  if (match.end >= match.totalEnds) {
    if (match.score[0] === match.score[1]) {
      match.totalEnds += 1; // extra end, hammer as earned
      match.end += 1;
      state.banner = 'Tied — extra end! Style stars break a second tie.';
      beginEnd(nextHammer);
      return;
    }
    finishMatch();
    return;
  }
  match.end += 1;
  beginEnd(nextHammer);
  state.banner = `End ${match.end}. ${nextHammer === 0 ? 'You have' : match.aiSkip.name + ' has'} hammer.`;
}

function finishMatch() {
  const match = state.match;
  match.winner = matchWinner(match);
  if (match.mode.id === 'cup' && match.winner === 0 && match.cupRound < 2) {
    match.cupWins += 1;
    match.cupRound += 1;
    const nextSkip = AI_SKIPS[match.cupRound];
    const carried = { cupRound: match.cupRound, cupWins: match.cupWins };
    state.match = newMatchState(match.mode, nextSkip);
    state.match.cupRound = carried.cupRound;
    state.match.cupWins = carried.cupWins;
    state.banner = `Through! ${['', 'Semi-final', 'FINAL'][carried.cupRound]} vs ${nextSkip.name}.`;
    beginEnd(0);
    return;
  }
  match.phase = 'match-over';
  const won = match.winner === 0;
  state.overlay = {
    title: match.mode.id === 'cup'
      ? (won ? '🏆 LANTERN CUP CHAMPION' : 'CUP RUN OVER')
      : (won ? 'YOU WIN THE MATCH' : `${match.aiSkip.name.toUpperCase()} WINS`),
    subtitle: `Final ${match.score[0]} — ${match.score[1]} · style ★ ${match.style[0]} — ${match.style[1]}`
      + ` · calls made ${match.callsMade[0]}/${match.callsTaken[0]}. Click or ENTER for the menu.`,
  };
  state.banner = state.overlay.subtitle;
  sound.endScoredTone(won);
}

// ---------- per-frame update ----------

function update(dt) {
  const match = state.match;
  if (match.phase === 'ai-thinking') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      const shot = chooseAiShot(match, state.stones, random);
      state.aiSweepPlan = shot.sweepLate;
      deliverStone(1, shot.angle, shot.speed, shot.turn, shot.call);
    }
  }
  if (match.phase === 'sliding') {
    const events = [];
    const aiSweeping = state.thrownTeam === 1 && state.aiSweepPlan
      && state.delivered && state.delivered.x > ICE.hogFarX - 80;
    const sweeping = state.thrownTeam === 0 ? state.sweeping : aiSweeping;
    const steps = Math.max(1, Math.round(dt / (1 / 240)));
    for (let i = 0; i < steps; i++) {
      stepStones(state.stones, dt / steps, state.delivered, sweeping, events);
    }
    for (const stone of state.stones) {
      for (const mark of stone.brushed) mark.life = Math.max(0.25, mark.life - dt * 0.05);
    }
    for (const event of events) {
      if (event.type === 'hit') sound.stoneClick(event.power);
    }
    if (state.delivered) {
      sound.setRumble(stoneSpeed(state.delivered), sweeping);
      if (sweeping) {
        state.sweepSoundTimer -= dt;
        if (state.sweepSoundTimer <= 0) { sound.brushSwish(); state.sweepSoundTimer = 0.28; }
      }
    }
    if (!anyStoneMoving(state.stones) && !demoMode) settleAfterDelivery();
  }
  if (match.phase === 'end-scored' && !demoMode) {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) advanceAfterEnd();
  }
}

// ---------- drawing ----------

function draw(time) {
  const match = state.match;
  drawNightRink(ctx, time);
  drawIceSheet(ctx);
  if (match.phase === 'aim' && state.thrownTeam === 0) {
    const preview = simulateDelivery(
      state.stones, 0, state.angle, state.speed, state.turn, null);
    // Stop the predicted line at first contact: past a hit, physics
    // belongs to the stones, not the preview.
    const firstHit = preview.events.find((e) => e.type === 'hit');
    let previewPath = preview.path;
    if (firstHit) {
      const cut = preview.path.findIndex(
        (p) => Math.hypot(p.x - firstHit.x, p.y - firstHit.y) < 26);
      if (cut > 2) previewPath = [...preview.path.slice(0, cut), { x: firstHit.x, y: firstHit.y }];
    }
    drawAimPreview(ctx, previewPath,
      SHOT_CALLS.find((c) => c.id === state.call).label);
    const ghost = makeStone(0, ICE.hackX, ICE.centreY);
    ghost.angle = state.turn * 0.7;
    drawStone(ctx, ghost, true);
  }
  for (const stone of state.stones) {
    if (!stone.removed) drawBrushTrail(ctx, stone);
  }
  for (const stone of state.stones) {
    if (!stone.removed) drawStone(ctx, stone, state.countingIds.has(stone.id));
  }
  if (match.phase === 'sliding' && state.delivered) {
    const sweepingNow = state.thrownTeam === 0 ? state.sweeping : state.aiSweepPlan;
    if (sweepingNow) drawSweepers(ctx, state.delivered, time, state.thrownTeam);
  }
  drawTopBar(ctx, match, state);
  drawScorePanel(ctx, match, state);
  drawBottomBar(ctx, state);
  if (state.overlay && match.phase !== 'menu') {
    drawBanner(ctx, state.overlay.title, state.overlay.subtitle);
  }
  if (match.phase === 'menu') drawMenuOverlay(ctx, state);
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- input: mouse aim, weight, turn, call, sweep ----------

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * VIEW.width / rect.width,
    y: (event.clientY - rect.top) * VIEW.height / rect.height,
  };
}

function hitRect(rects, point) {
  return rects.find((r) => point.x >= r.x && point.x <= r.x + r.w
    && point.y >= r.y && point.y <= r.y + r.h);
}

canvas.addEventListener('mousemove', (event) => {
  const point = canvasPoint(event);
  if (state.match.phase === 'aim' && point.x > ICE.hackX + 40 && point.x < 1000) {
    state.angle = clamp(
      Math.atan2(point.y - ICE.centreY, point.x - ICE.hackX), -0.34, 0.34);
  }
});

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  state.speed = clamp(state.speed - Math.sign(event.deltaY) * 7,
    PHYSICS.minSpeed, PHYSICS.maxSpeed);
}, { passive: false });

canvas.addEventListener('mousedown', (event) => {
  sound.ensureStarted();
  const point = canvasPoint(event);
  const match = state.match;
  if (match.phase === 'menu') {
    const hit = hitRect(state.menuRects, point);
    if (!hit) return;
    if (hit.action === 'mode') state.modeId = hit.id;
    if (hit.action === 'skip') state.skipIndex = hit.id;
    if (hit.action === 'start') startMatch();
    return;
  }
  if (match.phase === 'match-over') { match.phase = 'menu'; state.overlay = null; return; }
  if (match.phase === 'end-scored') { advanceAfterEnd(); return; }
  const callHit = hitRect(state.callRects, point);
  if (callHit && match.phase === 'aim') { state.call = callHit.id; return; }
  if (match.phase === 'sliding' && state.thrownTeam === 0) state.sweeping = true;
});
window.addEventListener('mouseup', () => { state.sweeping = false; });

window.addEventListener('keydown', (event) => {
  sound.ensureStarted();
  const match = state.match;
  const key = event.key.toLowerCase();
  if (key === 'm') { state.muted = !state.muted; sound.muted = state.muted; return; }
  if (match.phase === 'menu') {
    if (key === 'enter' || key === ' ') startMatch();
    return;
  }
  if (key === ' ') {
    event.preventDefault();
    if (match.phase === 'sliding' && state.thrownTeam === 0) state.sweeping = true;
    return;
  }
  const call = SHOT_CALLS.find((c) => c.key === key);
  if (call && match.phase === 'aim') state.call = call.id;
  if (key === 'a' || key === 'arrowleft') state.turn = -1;
  if (key === 'd' || key === 'arrowright') state.turn = 1;
  if (key === 'arrowup' || key === 'w') {
    state.speed = clamp(state.speed + 6, PHYSICS.minSpeed, PHYSICS.maxSpeed);
  }
  if (key === 'arrowdown' || key === 's') {
    state.speed = clamp(state.speed - 6, PHYSICS.minSpeed, PHYSICS.maxSpeed);
  }
  if (key === 'enter') {
    if (match.phase === 'aim' && state.thrownTeam === 0) {
      deliverStone(0, state.angle, state.speed, state.turn, state.call);
    } else if (match.phase === 'end-scored') advanceAfterEnd();
    else if (match.phase === 'match-over') { match.phase = 'menu'; state.overlay = null; }
  }
  if (key === 'escape') { match.phase = 'menu'; state.overlay = null; }
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') state.sweeping = false;
});
