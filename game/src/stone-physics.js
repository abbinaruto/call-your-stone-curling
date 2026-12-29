// Stone physics: ice friction, rotation curl that grows as the stone
// slows, sweeping that carries the stone farther and straightens its
// line, and granite-on-granite collisions with spin transfer.

import { ICE, PHYSICS, SHEET, clamp } from './sheet-geometry.js';

let nextStoneId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextStoneId++, team, x, y, vx: 0, vy: 0,
    turn: 1, angle: 0, moving: false, removed: false,
    trail: [], brushed: [],
  };
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function isInHouse(stone) {
  return Math.hypot(stone.x - ICE.buttonX, stone.y - ICE.centreY)
    <= ICE.houseRadius + ICE.stoneRadius;
}

export function isInFreeGuardZone(stone) {
  // Between the far hog line and the tee line, outside the house.
  return stone.x > ICE.hogFarX && stone.x < ICE.teeX && !isInHouse(stone)
    && Math.abs(stone.y - ICE.centreY) < SHEET.height / 2;
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - ICE.buttonX, stone.y - ICE.centreY);
}

// One physics step for every stone on the sheet. `sweeping` applies only
// to the delivered stone while it slides: less drag, less curl.
export function stepStones(stones, dt, delivered, sweeping, events) {
  for (const stone of stones) {
    if (stone.removed || !stone.moving) continue;
    const speed = stoneSpeed(stone);
    if (speed <= PHYSICS.stopSpeed) { stopStone(stone); continue; }
    const swept = sweeping && stone === delivered;
    const drag = swept ? PHYSICS.sweptFriction : PHYSICS.friction;
    const ux = stone.vx / speed, uy = stone.vy / speed;
    // Curl: lateral acceleration, weak at release, strong late — the
    // bend you must plan for. Sweeping visibly straightens it.
    const lateFactor = clamp(1.25 - speed / 320, 0.22, 1.25);
    const curl = stone.turn * PHYSICS.curlStrength * lateFactor
      * (swept ? PHYSICS.sweptCurlFactor : 1);
    stone.vx += (-uy * curl - ux * drag) * dt;
    stone.vy += (ux * curl - uy * drag) * dt;
    stone.x += stone.vx * dt;
    stone.y += stone.vy * dt;
    stone.angle += stone.turn * dt * (1.6 + speed / 160);
    if (stone === delivered) {
      stone.trail.push({ x: stone.x, y: stone.y });
      if (stone.trail.length > 420) stone.trail.shift();
      if (swept) {
        stone.brushed.push({ x: stone.x, y: stone.y, life: 1 });
        if (stone.brushed.length > 300) stone.brushed.shift();
      }
    }
    if (stoneSpeed(stone) <= PHYSICS.stopSpeed) stopStone(stone);
  }
  resolveStoneCollisions(stones, events);
  removeOutOfPlayStones(stones, events);
}

function stopStone(stone) {
  stone.vx = 0; stone.vy = 0; stone.moving = false;
}

// Equal-mass elastic collisions along the line of centres, with a touch
// of tangential spin transfer so a thin hit rolls the struck stone.
export function resolveStoneCollisions(stones, events) {
  const diameter = ICE.stoneRadius * 2;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (a.removed) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (b.removed) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist === 0 || dist >= diameter) continue;
      const nx = dx / dist, ny = dy / dist;
      const overlap = (diameter - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const relative = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (relative <= 0) continue;
      const impulse = relative * (1 + PHYSICS.restitution) / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      const spinKick = a.turn * relative * 0.012;
      b.vx += -ny * spinKick; b.vy += nx * spinKick;
      b.turn = a.turn;
      a.moving = stoneSpeed(a) > PHYSICS.stopSpeed;
      b.moving = stoneSpeed(b) > PHYSICS.stopSpeed;
      if (events) events.push({ type: 'hit', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: relative, a, b });
    }
  }
}

export function removeOutOfPlayStones(stones, events) {
  for (const stone of stones) {
    if (stone.removed) continue;
    const outSide = stone.y < SHEET.top + 6 || stone.y > SHEET.bottom - 6;
    const outBack = stone.x > ICE.backX + ICE.stoneRadius;
    if (outSide || outBack) {
      stone.removed = true; stone.moving = false;
      if (events) events.push({ type: 'out', stone });
    }
  }
}

export function anyStoneMoving(stones) {
  return stones.some((s) => !s.removed && s.moving);
}

// Simulate a delivery on a clone of the sheet — used for the aim preview
// arc and by the AI skip to search weights and lines before throwing.
export function simulateDelivery(stones, team, angle, speed, turn, sweepPlan) {
  const clones = stones.filter((s) => !s.removed).map((s) => ({ ...s, trail: [], brushed: [] }));
  const thrown = makeStone(team, ICE.hackX, ICE.centreY);
  thrown.vx = Math.cos(angle) * speed;
  thrown.vy = Math.sin(angle) * speed;
  thrown.turn = turn; thrown.moving = true;
  clones.push(thrown);
  const path = [{ x: thrown.x, y: thrown.y }];
  const events = [];
  const dt = 1 / 120;
  for (let step = 0; step < 120 * 14; step++) {
    const sweeping = sweepPlan ? sweepPlan(thrown, step * dt) : false;
    stepStones(clones, dt, thrown, sweeping, events);
    if (step % 6 === 0) path.push({ x: thrown.x, y: thrown.y });
    if (!anyStoneMoving(clones)) break;
  }
  path.push({ x: thrown.x, y: thrown.y });
  return { stones: clones, thrown, path, events };
}
