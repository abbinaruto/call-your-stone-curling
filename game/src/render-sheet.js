// Drawing the sheet from above: lantern-lit night ice, wooden boards,
// the house with its rings, hog lines, guards, stones of both teams,
// the brush trail behind a swept stone and the predicted curl arc.

import { SHEET, ICE, TEAMS, seededRandom } from './sheet-geometry.js';

const snowSpecks = (() => {
  const rand = seededRandom(20261229);
  return Array.from({ length: 260 }, () => ({
    x: SHEET.left + rand() * SHEET.width,
    y: SHEET.top + rand() * SHEET.height,
    r: 0.6 + rand() * 1.7, a: 0.05 + rand() * 0.16,
  }));
})();

export function drawNightRink(ctx, time) {
  const bg = ctx.createLinearGradient(0, 0, 0, 720);
  bg.addColorStop(0, '#0d2a3a'); bg.addColorStop(0.55, '#0a1f2c'); bg.addColorStop(1, '#06141e');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1280, 720);
  drawPineSilhouettes(ctx);
  drawLanternString(ctx, time);
}

function drawPineSilhouettes(ctx) {
  ctx.fillStyle = 'rgba(4,18,24,0.85)';
  const rand = seededRandom(77);
  for (let x = -10; x < 1300; x += 34) {
    const h = 34 + rand() * 46;
    ctx.beginPath();
    ctx.moveTo(x, 96); ctx.lineTo(x + 13, 96 - h); ctx.lineTo(x + 26, 96);
    ctx.closePath(); ctx.fill();
  }
}

export function drawLanternString(ctx, time) {
  for (let i = 0; i < 15; i++) {
    const x = 46 + i * 85;
    const sag = Math.sin((i / 14) * Math.PI) * 10;
    const y = 84 + sag + Math.sin(time * 0.0012 + i) * 1.6;
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 30);
    glow.addColorStop(0, 'rgba(255,196,96,0.85)');
    glow.addColorStop(0.35, 'rgba(255,160,60,0.28)');
    glow.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffca7a';
    ctx.beginPath(); ctx.ellipse(x, y, 5.5, 7.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a4b16'; ctx.fillRect(x - 4, y - 10, 8, 3);
  }
}

export function drawIceSheet(ctx) {
  // Wooden boards around the sheet.
  ctx.fillStyle = '#4a2f1c';
  roundRect(ctx, SHEET.left - 14, SHEET.top - 14, SHEET.width + 28, SHEET.height + 28, 16); ctx.fill();
  ctx.fillStyle = '#5d3b22';
  roundRect(ctx, SHEET.left - 9, SHEET.top - 9, SHEET.width + 18, SHEET.height + 18, 12); ctx.fill();
  // Ice with a cold sheen.
  const ice = ctx.createLinearGradient(SHEET.left, SHEET.top, SHEET.right, SHEET.bottom);
  ice.addColorStop(0, '#dceef2'); ice.addColorStop(0.45, '#c3dde8');
  ice.addColorStop(0.8, '#d8ecf0'); ice.addColorStop(1, '#b9d6e2');
  ctx.fillStyle = ice;
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.width, SHEET.height, 8); ctx.fill();
  // Pebbled texture and skate-worn lanes.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (const speck of snowSpecks) {
    ctx.globalAlpha = speck.a;
    ctx.beginPath(); ctx.arc(speck.x, speck.y, speck.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(120,160,180,0.10)'; ctx.lineWidth = 20;
  for (const offset of [-120, -40, 40, 120]) {
    ctx.beginPath();
    ctx.moveTo(SHEET.left + 30, ICE.centreY + offset);
    ctx.lineTo(SHEET.right - 30, ICE.centreY + offset);
    ctx.stroke();
  }
  drawSheetLines(ctx);
  drawHouse(ctx);
  drawHackAndStonesWaiting(ctx);
}

function drawSheetLines(ctx) {
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(38,84,110,0.55)';
  line(ctx, SHEET.left + 8, ICE.centreY, SHEET.right - 8, ICE.centreY); // centre line
  ctx.strokeStyle = '#b03a44'; ctx.lineWidth = 5;
  line(ctx, ICE.hogNearX, SHEET.top + 6, ICE.hogNearX, SHEET.bottom - 6);
  line(ctx, ICE.hogFarX, SHEET.top + 6, ICE.hogFarX, SHEET.bottom - 6);
  ctx.fillStyle = '#8c2b34';
  ctx.font = '700 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', ICE.hogFarX, SHEET.top + 24);
  ctx.fillText('HOG LINE', ICE.hogNearX, SHEET.top + 24);
  ctx.strokeStyle = 'rgba(38,84,110,0.7)'; ctx.lineWidth = 2.5;
  line(ctx, ICE.teeX, SHEET.top + 6, ICE.teeX, SHEET.bottom - 6);   // tee line
  line(ctx, ICE.backX, SHEET.top + 6, ICE.backX, SHEET.bottom - 6); // back line
  ctx.fillStyle = 'rgba(38,84,110,0.8)';
  ctx.fillText('TEE', ICE.teeX, SHEET.bottom - 12);
  ctx.fillText('BACK', ICE.backX - 16, SHEET.top + 24);
  // Free-guard zone shading between far hog and tee, outside the house.
  ctx.fillStyle = 'rgba(232,179,60,0.10)';
  ctx.fillRect(ICE.hogFarX, SHEET.top + 4, ICE.teeX - ICE.hogFarX, SHEET.height - 8);
  ctx.fillStyle = 'rgba(122,84,10,0.75)';
  ctx.font = '700 12px Georgia, serif';
  ctx.fillText('FREE-GUARD ZONE', (ICE.hogFarX + ICE.teeX) / 2, SHEET.bottom - 12);
}

export function drawHouse(ctx) {
  const rings = [
    [ICE.ringRadii[0], '#2e6f8e'], [ICE.ringRadii[1], '#f4ecd8'],
    [ICE.ringRadii[2], '#c63b47'], [ICE.ringRadii[3], '#f4ecd8'],
  ];
  for (const [radius, colour] of rings) {
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(ICE.buttonX, ICE.centreY, radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,70,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.fillStyle = '#17384a';
  ctx.beginPath(); ctx.arc(ICE.buttonX, ICE.centreY, 4, 0, Math.PI * 2); ctx.fill();
  ctx.font = '700 12px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(23,56,74,0.85)';
  ctx.fillText('THE HOUSE', ICE.buttonX, ICE.centreY - ICE.houseRadius - 12);
}

function drawHackAndStonesWaiting(ctx) {
  ctx.fillStyle = '#33424c';
  roundRect(ctx, ICE.hackX - 26, ICE.centreY - 16, 14, 32, 4); ctx.fill();
  ctx.fillStyle = 'rgba(23,56,74,0.85)';
  ctx.font = '700 12px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('HACK', ICE.hackX - 19, ICE.centreY + 34);
}

export function drawBrushTrail(ctx, stone) {
  if (stone.trail.length > 2) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 4.5;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(stone.trail[0].x, stone.trail[0].y);
    for (const point of stone.trail) ctx.lineTo(point.x, point.y);
    ctx.stroke();
  }
  // Polished lane where the brushes worked: warm, glossy, unmistakable.
  for (const mark of stone.brushed) {
    ctx.fillStyle = `rgba(255,205,110,${0.20 * mark.life})`;
    ctx.beginPath(); ctx.ellipse(mark.x, mark.y, 13, 7.5, 0, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawStone(ctx, stone, highlight) {
  const team = TEAMS[stone.team];
  ctx.fillStyle = 'rgba(10,30,45,0.35)';
  ctx.beginPath();
  ctx.ellipse(stone.x + 3, stone.y + 5, ICE.stoneRadius, ICE.stoneRadius * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(
    stone.x - 4, stone.y - 5, 2, stone.x, stone.y, ICE.stoneRadius + 2);
  body.addColorStop(0, '#8d99a2'); body.addColorStop(0.55, '#5c686f'); body.addColorStop(1, '#333d43');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(stone.x, stone.y, ICE.stoneRadius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(15,25,32,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
  // Coloured handle, rotated by the stone's turn.
  ctx.save();
  ctx.translate(stone.x, stone.y); ctx.rotate(stone.angle);
  ctx.fillStyle = team.stone;
  roundRect(ctx, -9, -3.4, 18, 6.8, 3.4); ctx.fill();
  ctx.fillStyle = team.light;
  roundRect(ctx, -9, -3.4, 18, 2.6, 1.3); ctx.fill();
  ctx.fillStyle = team.dark;
  ctx.beginPath(); ctx.arc(0, 0, 3.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (highlight) {
    ctx.strokeStyle = 'rgba(255,214,110,0.95)'; ctx.lineWidth = 2.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(stone.x, stone.y, ICE.stoneRadius + 6, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function drawSweepers(ctx, stone, time, teamId) {
  if (!stone || !stone.moving) return;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < 12) return;
  const ux = stone.vx / speed, uy = stone.vy / speed;
  for (const side of [-1, 1]) {
    const bx = stone.x + ux * 26 - uy * side * 17;
    const by = stone.y + uy * 26 + ux * side * 17;
    const scrub = Math.sin(time * 0.045 + side * 2) * 7;
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    line(ctx, bx - ux * 20, by - uy * 20, bx + ux * scrub * 0.4, by + uy * scrub * 0.4);
    ctx.fillStyle = TEAMS[teamId].stone;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.atan2(uy, ux));
    roundRect(ctx, -4, -11, 9, 22, 3); ctx.fill(); ctx.restore();
    // Skater silhouette trailing the brush.
    ctx.fillStyle = 'rgba(16,34,48,0.9)';
    ctx.beginPath(); ctx.arc(bx - ux * 30, by - uy * 30, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = TEAMS[teamId].stone; ctx.lineWidth = 4;
    line(ctx, bx - ux * 30, by - uy * 30, bx - ux * 18, by - uy * 18);
  }
}

export function drawAimPreview(ctx, path, callLabel) {
  if (!path || path.length < 2) return;
  ctx.strokeStyle = 'rgba(23,80,110,0.85)'; ctx.lineWidth = 3;
  ctx.setLineDash([9, 7]); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(path[0].x, path[0].y);
  for (const point of path) ctx.lineTo(point.x, point.y);
  ctx.stroke(); ctx.setLineDash([]);
  const end = path[path.length - 1];
  ctx.strokeStyle = '#b03a44'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(end.x, end.y, ICE.stoneRadius + 4, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#8c2b34'; ctx.font = '700 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(callLabel, end.x, end.y - ICE.stoneRadius - 12);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
