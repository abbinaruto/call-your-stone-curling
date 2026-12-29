// Scoreboard and controls panel: end, hammer and score always on
// screen, the called-shot menu, weight meter, stone pips and banners.

import { TEAMS, SHOT_CALLS, AI_SKIPS, MODES, clamp } from './sheet-geometry.js';
import { roundRect } from './render-sheet.js';
import { stonesLeftInEnd } from './match-scoring.js';

export const PANEL = { x: 1006, y: 96, width: 240, height: 512 };

export function drawTopBar(ctx, match, state) {
  ctx.fillStyle = 'rgba(7,22,32,0.88)';
  ctx.fillRect(0, 0, 1280, 62);
  ctx.fillStyle = '#f3d9a4';
  ctx.font = '700 27px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('CALL YOUR STONE', 26, 40);
  ctx.font = 'italic 15px Georgia, serif'; ctx.fillStyle = '#b9d6e2';
  ctx.fillText('Lantern Rink Curling', 330, 40);
  const hammerTeam = TEAMS[match.hammer];
  ctx.textAlign = 'center';
  const cup = match.mode.id === 'cup'
    ? `CUP ${['QUARTER', 'SEMI', 'FINAL'][match.cupRound] || 'FINAL'} · ` : '';
  ctx.font = cup ? '700 19px Georgia, serif' : '700 21px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(
    `${cup}END ${Math.min(match.end, match.totalEnds)} / ${match.totalEnds}`
    + `   ·   HAMMER: ${match.hammer === 0 ? 'YOU' : match.aiSkip.name.split(' ')[0].toUpperCase()}`
    + `   ·   SCORE  ${match.score[0]} — ${match.score[1]}`,
    cup ? 800 : 760, 40);
  // Hammer marker in the hammer team's colour.
  ctx.fillStyle = hammerTeam.stone;
  ctx.beginPath(); ctx.arc(478, 33, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0a1f2c'; ctx.font = '700 11px Georgia, serif';
  ctx.fillText('H', 478, 37);
  ctx.textAlign = 'right'; ctx.font = '14px Georgia, serif'; ctx.fillStyle = '#8fb4c4';
  ctx.fillText(state.muted ? 'M · sound off' : 'M · sound on', 1254, 40);
}

export function drawScorePanel(ctx, match, state) {
  ctx.fillStyle = 'rgba(10,30,44,0.92)';
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(243,217,164,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  let y = PANEL.y + 34;
  ctx.textAlign = 'center'; ctx.fillStyle = '#f3d9a4';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText('SCOREBOARD', PANEL.x + PANEL.width / 2, y); y += 12;
  y = drawEndByEndTable(ctx, match, y);
  y = drawTeamRows(ctx, match, y);
  y = drawCallMenu(ctx, match, state, y);
  y = drawWeightMeter(ctx, state, y);
  drawPanelMessage(ctx, match, state, y);
}

function drawEndByEndTable(ctx, match, y) {
  const ends = match.totalEnds;
  const cell = Math.min(21, (PANEL.width - 74) / ends);
  const x0 = PANEL.x + 40;
  ctx.font = '700 12px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#8fb4c4';
  for (let e = 0; e < ends; e++) ctx.fillText(String(e + 1), x0 + cell * e + cell / 2, y + 14);
  ctx.fillText('Σ', x0 + cell * ends + 12, y + 14);
  for (let team = 0; team < 2; team++) {
    const rowY = y + 34 + team * 24;
    ctx.fillStyle = TEAMS[team].stone;
    ctx.beginPath(); ctx.arc(PANEL.x + 24, rowY - 4, 8, 0, Math.PI * 2); ctx.fill();
    ctx.font = '700 14px Georgia, serif'; ctx.fillStyle = '#ffffff';
    for (let e = 0; e < ends; e++) {
      const entry = match.endScores[e];
      const text = entry ? String(entry[team]) : (e === match.end - 1 ? '·' : '–');
      ctx.globalAlpha = entry ? 1 : 0.45;
      ctx.fillText(text, x0 + cell * e + cell / 2, rowY);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f3d9a4'; ctx.font = '700 17px Georgia, serif';
    ctx.fillText(String(match.score[team]), x0 + cell * ends + 12, rowY);
  }
  return y + 34 + 2 * 24 + 2;
}

function drawTeamRows(ctx, match, y) {
  for (let team = 0; team < 2; team++) {
    const label = team === 0 ? 'YOU · Lantern Rink' : `${match.aiSkip.name} · ${match.aiSkip.title}`;
    ctx.textAlign = 'left'; ctx.font = '700 14.5px Georgia, serif';
    ctx.fillStyle = TEAMS[team].text;
    ctx.fillText(label, PANEL.x + 16, y + 14);
    if (match.hammer === team) {
      ctx.fillStyle = '#f3d9a4'; ctx.font = '700 12px Georgia, serif';
      ctx.fillText('⚒ HAMMER', PANEL.x + 16, y + 32);
    }
    // Stones still to throw this end, as pips.
    const left = stonesLeftInEnd(match, team);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i < left ? TEAMS[team].stone : 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.arc(PANEL.x + 118 + i * 14, y + 27, 5.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#b9d6e2'; ctx.font = '12.5px Georgia, serif';
    ctx.fillText(`style ★ ${match.style[team]}  ·  calls ${match.callsMade[team]}/${match.callsTaken[team]}`,
      PANEL.x + 16, y + 50);
    y += 56;
  }
  return y + 2;
}

export function callButtonRects() {
  return SHOT_CALLS.map((call, i) => ({
    call, x: PANEL.x + 14 + (i % 2) * 108, y: 0, w: 102, h: 40, row: Math.floor(i / 2),
  }));
}

function drawCallMenu(ctx, match, state, y) {
  ctx.textAlign = 'left'; ctx.fillStyle = '#f3d9a4';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('CALL YOUR SHOT', PANEL.x + 16, y + 14);
  ctx.fillStyle = '#8fb4c4'; ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText('earn ★ style', PANEL.x + 158, y + 14);
  state.callRects = [];
  SHOT_CALLS.forEach((call, i) => {
    const rect = {
      x: PANEL.x + 14 + (i % 2) * 108,
      y: y + 22 + Math.floor(i / 2) * 44, w: 102, h: 37,
    };
    state.callRects.push({ ...rect, id: call.id });
    const active = state.call === call.id;
    ctx.fillStyle = active ? '#c63b47' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9); ctx.fill();
    ctx.strokeStyle = active ? '#ffd9dc' : 'rgba(185,214,226,0.4)';
    ctx.lineWidth = active ? 2.2 : 1.2; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = active ? '#ffffff' : '#dceef2';
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText(`${call.key} ${call.label}`, rect.x + rect.w / 2, rect.y + 24);
  });
  const chosen = SHOT_CALLS.find((c) => c.id === state.call);
  ctx.textAlign = 'center'; ctx.fillStyle = '#b9d6e2';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText(chosen ? chosen.hint : '', PANEL.x + PANEL.width / 2, y + 22 + 2 * 44 + 15);
  return y + 22 + 2 * 44 + 22;
}

function drawWeightMeter(ctx, state, y) {
  ctx.textAlign = 'left'; ctx.fillStyle = '#f3d9a4';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('WEIGHT', PANEL.x + 16, y + 14);
  ctx.fillStyle = '#b9d6e2'; ctx.font = '12.5px Georgia, serif';
  const names = [[0.2, 'guard'], [0.46, 'draw'], [0.72, 'hit'], [0.94, 'peel']];
  const frac = clamp((state.speed - 150) / (480 - 150), 0, 1);
  const x0 = PANEL.x + 16, width = PANEL.width - 32;
  const grad = ctx.createLinearGradient(x0, 0, x0 + width, 0);
  grad.addColorStop(0, '#2e6f8e'); grad.addColorStop(0.5, '#e8b33c'); grad.addColorStop(1, '#c63b47');
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  roundRect(ctx, x0, y + 24, width, 15, 7); ctx.fill();
  ctx.fillStyle = grad;
  roundRect(ctx, x0, y + 24, Math.max(12, width * frac), 15, 7); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x0 + width * frac - 1.5, y + 20, 3, 23);
  ctx.textAlign = 'center'; ctx.font = '11.5px Georgia, serif'; ctx.fillStyle = '#8fb4c4';
  for (const [at, label] of names) ctx.fillText(label, x0 + width * at, y + 56);
  ctx.fillStyle = '#dceef2'; ctx.font = '13px Georgia, serif';
  const turnText = state.turn > 0 ? 'in-turn ↻ curls right' : 'out-turn ↺ curls left';
  ctx.fillText(`${turnText}   ·   A/D to change`, PANEL.x + PANEL.width / 2, y + 76);
  return y + 82;
}

function drawPanelMessage(ctx, match, state, y) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff'; ctx.font = '700 15.5px Georgia, serif';
  wrapText(ctx, state.banner || match.message || '', PANEL.x + PANEL.width / 2, y + 8, PANEL.width - 28, 20, 3);
}

export function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(7,22,32,0.9)';
  ctx.fillRect(0, 656, 1280, 64);
  ctx.textAlign = 'center'; ctx.fillStyle = '#dceef2';
  ctx.font = '15.5px Georgia, serif';
  const text = state.phaseText
    || 'Mouse aims · wheel / ↑↓ weight · A/D turn · 1–4 call the shot · SPACE or hold mouse to sweep · ENTER delivers';
  ctx.fillText(text, 640, 684);
  ctx.fillStyle = '#8fb4c4'; ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText('Sweeping carries the stone farther and straightens its curl. Guards are safe until the fifth stone.', 640, 706);
}

export function drawBanner(ctx, title, subtitle, colour) {
  ctx.fillStyle = 'rgba(6,18,27,0.72)';
  roundRect(ctx, 150, 246, 540, 118, 18); ctx.fill();
  ctx.strokeStyle = colour || '#f3d9a4'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText(title, 420, 300);
  ctx.fillStyle = '#dceef2'; ctx.font = '17px Georgia, serif';
  wrapText(ctx, subtitle || '', 420, 330, 500, 22, 2);
}

export function drawMenuOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(5,15,23,0.78)';
  ctx.fillRect(0, 62, 1280, 594);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3d9a4'; ctx.font = '700 52px Georgia, serif';
  ctx.fillText('CALL YOUR STONE', 640, 168);
  ctx.fillStyle = '#dceef2'; ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText('Lantern-rink curling: name the shot before you throw it, then sweep it home.', 640, 202);
  state.menuRects = [];
  MODES.forEach((mode, i) => {
    const rect = { x: 290 + i * 240, y: 246, w: 220, h: 92, action: 'mode', id: mode.id };
    state.menuRects.push(rect);
    const active = state.modeId === mode.id;
    ctx.fillStyle = active ? '#c63b47' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14); ctx.fill();
    ctx.strokeStyle = active ? '#ffd9dc' : 'rgba(185,214,226,0.45)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '700 22px Georgia, serif';
    ctx.fillText(mode.label, rect.x + rect.w / 2, rect.y + 40);
    ctx.fillStyle = '#dceef2'; ctx.font = '15px Georgia, serif';
    ctx.fillText(mode.id === 'cup' ? '3 skips · knockout' : `${mode.ends} ends · 8 stones each`,
      rect.x + rect.w / 2, rect.y + 66);
  });
  AI_SKIPS.forEach((skip, i) => {
    const rect = { x: 290 + i * 240, y: 372, w: 220, h: 118, action: 'skip', id: i };
    state.menuRects.push(rect);
    const active = state.skipIndex === i;
    ctx.fillStyle = active ? 'rgba(232,179,60,0.28)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14); ctx.fill();
    ctx.strokeStyle = active ? '#e8b33c' : 'rgba(185,214,226,0.4)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffedb8'; ctx.font = '700 19px Georgia, serif';
    ctx.fillText(skip.name, rect.x + rect.w / 2, rect.y + 34);
    ctx.fillStyle = '#b9d6e2'; ctx.font = 'italic 13.5px Georgia, serif';
    ctx.fillText(skip.title, rect.x + rect.w / 2, rect.y + 56);
    wrapText(ctx, skip.blurb, rect.x + rect.w / 2, rect.y + 80, 196, 17, 2);
  });
  const start = { x: 490, y: 526, w: 300, h: 58, action: 'start', id: 'start' };
  state.menuRects.push(start);
  ctx.fillStyle = '#2e7d5b'; roundRect(ctx, start.x, start.y, start.w, start.h, 14); ctx.fill();
  ctx.strokeStyle = '#b8e6cf'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = '700 24px Georgia, serif';
  ctx.fillText('▶  TAKE THE ICE', 640, start.y + 38);
  ctx.fillStyle = '#8fb4c4'; ctx.font = '14.5px Georgia, serif';
  ctx.fillText('In the Cup you face all three skips in turn — quarter, semi, final.', 640, 622);
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = String(text).split(/\s+/).filter(Boolean);
  let lineText = ''; let lines = 0;
  for (const word of words) {
    const trial = lineText ? `${lineText} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && lineText) {
      ctx.fillText(lineText, x, y + lines * lineHeight);
      lines++; lineText = word;
      if (lines >= maxLines) return;
    } else lineText = trial;
  }
  if (lineText && lines < maxLines) ctx.fillText(lineText, x, y + lines * lineHeight);
}
