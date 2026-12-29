// The rival skip. She reads the house, picks a plan — guard, draw,
// takeout or freeze — then searches lines and weights by simulating
// deliveries on a clone of the sheet. Skill sets how much execution
// error she throws with; aggression sets how eagerly she hits.

import { ICE, PHYSICS, clamp } from './sheet-geometry.js';
import { simulateDelivery, isInHouse, distanceToButton } from './stone-physics.js';
import { scoreEnd, stonesLeftInEnd } from './match-scoring.js';

export function chooseAiShot(match, stones, random) {
  const skip = match.aiSkip;
  const plan = planAiEnd(match, stones, skip);
  const candidates = candidateDeliveries(plan, stones);
  let best = null;
  for (const candidate of candidates) {
    const result = simulateDelivery(
      stones, 1, candidate.angle, candidate.speed, candidate.turn,
      (stone) => stone.x > ICE.hogFarX - 60 && candidate.sweepLate);
    const value = evaluateHouseForAi(result.stones, match)
      + planBonus(plan, result);
    if (!best || value > best.value) best = { ...candidate, value };
  }
  // Execution error: a club skip misses her line, a champion barely does.
  const error = (1 - skip.skill);
  best.angle += (random() - 0.5) * 0.028 * error * 2;
  best.speed *= 1 + (random() - 0.5) * 0.09 * error * 2;
  best.call = plan.call;
  best.plan = plan;
  return best;
}

export function planAiEnd(match, stones, skip) {
  const house = stones.filter((s) => !s.removed && isInHouse(s));
  const mine = house.filter((s) => s.team === 1);
  const theirs = house.filter((s) => s.team === 0)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const thrown = match.stonesThrown[0] + match.stonesThrown[1];
  const iHaveHammer = match.hammer === 1;
  const scoreDiff = match.score[1] - match.score[0];
  const lateEnd = stonesLeftInEnd(match, 1) <= 2;

  if (theirs.length > 0 && (lateEnd || skip.aggression > 0.5) && thrown >= 4) {
    const frozen = theirs[0] && mine.some(
      (m) => Math.hypot(m.x - theirs[0].x, m.y - theirs[0].y) < 40);
    if (!frozen) return { call: 'takeout', target: theirs[0], reason: 'hit their shot stone' };
  }
  if (theirs.length > 0 && mine.length === 0 && thrown >= 6) {
    return { call: 'freeze', target: theirs[0], reason: 'freeze and steal the angle' };
  }
  if (mine.length > 0 && thrown < 6 && (iHaveHammer || scoreDiff >= 0)) {
    return { call: 'guard', target: mine[0], reason: 'guard the counting stone' };
  }
  if (theirs.length === 0 && mine.length === 0 && thrown < 4 && !iHaveHammer) {
    return { call: 'guard', target: null, reason: 'centre guard, force the draw' };
  }
  return { call: 'draw', target: null, reason: 'draw to the button' };
}

function candidateDeliveries(plan, stones) {
  const list = [];
  const target = plan.target;
  for (const turn of [1, -1]) {
    for (const lineOffset of [-46, -24, 0, 24, 46]) {
      for (const speedStep of [-18, -8, 0, 8, 18, 34]) {
        let aimY = ICE.centreY + lineOffset;
        let baseSpeed = PHYSICS.drawSpeed;
        if (plan.call === 'guard') {
          baseSpeed = PHYSICS.guardSpeed;
          aimY = target ? target.y + lineOffset * 0.4 : ICE.centreY + lineOffset * 0.5;
        } else if (plan.call === 'takeout' && target) {
          baseSpeed = PHYSICS.takeoutSpeed;
          aimY = target.y + lineOffset * 0.55;
        } else if (plan.call === 'freeze' && target) {
          baseSpeed = PHYSICS.drawSpeed - 14;
          aimY = target.y + lineOffset * 0.4;
        }
        const angle = Math.atan2(aimY - ICE.centreY, ICE.buttonX - ICE.hackX);
        list.push({
          angle, turn, speed: clamp(baseSpeed + speedStep, PHYSICS.minSpeed, PHYSICS.maxSpeed),
          sweepLate: plan.call === 'draw' || plan.call === 'freeze',
        });
      }
    }
  }
  return list;
}

// House value from the AI's seat: points she would score now, stones
// buried behind guards, and danger left for the hammer stone.
export function evaluateHouseForAi(stones, match) {
  const result = scoreEnd(stones);
  let value = 0;
  if (result.team === 1) value += result.points * 100;
  if (result.team === 0) value -= result.points * 115;
  for (const stone of stones) {
    if (stone.removed) continue;
    const closeness = clamp(1 - distanceToButton(stone) / 220, 0, 1);
    if (isInHouse(stone)) value += (stone.team === 1 ? 1 : -1) * closeness * 26;
    if (stone.x > ICE.hogFarX && stone.x < ICE.teeX && !isInHouse(stone)) {
      value += stone.team === 1 ? 7 : -7; // a guard is a promise
    }
  }
  if (match.hammer === 0) value -= 4; // your hammer still to come
  return value;
}

function planBonus(plan, result) {
  const thrown = result.thrown;
  if (plan.call === 'guard' && !thrown.removed
      && thrown.x > ICE.hogFarX && thrown.x < ICE.teeX) return 22;
  if (plan.call === 'takeout') {
    const gone = result.events.filter((e) => e.type === 'out' && e.stone.team === 0).length;
    return gone * 30;
  }
  if (plan.call === 'draw' && isInHouse(thrown)) return 18;
  return 0;
}
