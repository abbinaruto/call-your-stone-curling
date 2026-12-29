// Match rules: ends, hammer, free-guard zone, house scoring and the
// called-shot verdict that gives the Lantern Rink its name.

import { ICE, distance } from './sheet-geometry.js';
import { isInHouse, isInFreeGuardZone, distanceToButton } from './stone-physics.js';

export const STONES_PER_END = 8; // per team, alternating deliveries

export function newMatchState(mode, aiSkip) {
  return {
    mode, aiSkip,
    end: 1, totalEnds: mode.ends,
    score: [0, 0], endScores: [],
    style: [0, 0], callsMade: [0, 0], callsTaken: [0, 0],
    hammer: 0, // team with last stone this end
    stonesThrown: [0, 0],
    phase: 'menu', // menu | aim | sliding | end-scored | match-over | cup-over
    message: '',
    cupRound: 0, cupWins: 0,
    winner: null,
  };
}

export function teamToThrow(match) {
  const thrown = match.stonesThrown[0] + match.stonesThrown[1];
  const first = 1 - match.hammer; // hammer team throws last
  return thrown % 2 === 0 ? first : match.hammer;
}

export function stonesLeftInEnd(match, team) {
  return STONES_PER_END - match.stonesThrown[team];
}

export function endIsComplete(match) {
  return match.stonesThrown[0] >= STONES_PER_END
    && match.stonesThrown[1] >= STONES_PER_END;
}

// Closest stone to the button scores one for every own stone nearer
// than the rival's best. Blank end: hammer stays where it was.
export function scoreEnd(stones) {
  const inHouse = stones
    .filter((s) => !s.removed && isInHouse(s))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (inHouse.length === 0) return { team: null, points: 0, counting: [] };
  const scoringTeam = inHouse[0].team;
  const counting = [];
  for (const stone of inHouse) {
    if (stone.team !== scoringTeam) break;
    counting.push(stone);
  }
  return { team: scoringTeam, points: counting.length, counting };
}

// Free-guard rule: until the fifth stone of the end, a guard in the
// zone may not be removed by the opposition. If it is, the guard is
// replaced and the delivered stone is taken off.
export function freeGuardViolation(match, before, after, thrownTeam) {
  const totalThrown = match.stonesThrown[0] + match.stonesThrown[1];
  if (totalThrown > 4) return null;
  for (const was of before) {
    if (was.team === thrownTeam || !isInFreeGuardZone(was)) continue;
    const now = after.find((s) => s.id === was.id);
    if (now && (now.removed || distance(was.x, was.y, now.x, now.y) > 4)) {
      return was;
    }
  }
  return null;
}

// Did the delivered stone do what its skip called?
export function judgeCalledShot(call, thrown, before, after) {
  const rivalsBefore = before.filter((s) => s.team !== thrown.team && !s.removed);
  const rivalsAfter = after.filter((s) => s.team !== thrown.team && !s.removed);
  if (call === 'draw') {
    return !thrown.removed && isInHouse(thrown)
      ? 'Drawn into the house — call made!'
      : null;
  }
  if (call === 'guard') {
    return !thrown.removed && isInFreeGuardZone(thrown)
      ? 'Guard posted in the zone — call made!'
      : null;
  }
  if (call === 'takeout') {
    const removed = rivalsBefore.filter(
      (was) => !rivalsAfter.some((now) => now.id === was.id));
    return removed.length > 0
      ? `Takeout! ${removed.length} rival stone${removed.length > 1 ? 's' : ''} gone — call made!`
      : null;
  }
  if (call === 'freeze') {
    if (thrown.removed) return null;
    const touching = rivalsAfter.some(
      (r) => distance(thrown.x, thrown.y, r.x, r.y) <= ICE.stoneRadius * 2 + 7);
    return touching && isInHouse(thrown)
      ? 'Frozen onto their stone — call made!'
      : null;
  }
  return null;
}

export function describeEndResult(result, match) {
  if (result.team === null) return 'Blank end — hammer stays.';
  const who = result.team === 0 ? 'You score' : `${match.aiSkip.name} scores`;
  return `${who} ${result.points}.`;
}

export function matchWinner(match) {
  if (match.score[0] !== match.score[1]) return match.score[0] > match.score[1] ? 0 : 1;
  if (match.style[0] !== match.style[1]) return match.style[0] > match.style[1] ? 0 : 1;
  return 0;
}
