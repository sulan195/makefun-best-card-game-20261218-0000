// Drawing the whole court: candle-lit wood-and-felt table, three lanes with live
// totals, both hands, life and Heat HUD, the rival-intent teaching panel, and the
// title / round / result screens. Layout constants are exported so input hit-tests
// use exactly the rectangles that were painted.

import { HOUSES, HOUSE_IDS, cardById } from './cardCatalog48.js';
import { IGNITE_COST, LANES, lanePower, laneTotals, previewPlay } from './duelEngine.js';
import { CAPTAINS } from './rivalCaptainsAi.js';
import { drawCardBack, drawCardFace, drawGlyph, drawPortrait, roundRect } from './cardPainter.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const LANE_X = [228, 507, 786];
export const LANE_W = 266;
export const RIVAL_ZONE_Y = 196;
export const PLAYER_ZONE_Y = 360;
export const ZONE_H = 122;
export const HAND_Y = 530;
export const HAND_CARD_W = 116;
export const HAND_CARD_H = 162;

const GOLD = '#ffd76a';
const PARCH = '#f3e5c3';

export function laneRect(i) {
  return { x: LANE_X[i], y: 150, w: LANE_W, h: 342 };
}

export function handCardRects(count) {
  const rects = [];
  if (count === 0) return rects;
  const maxSpan = 832;
  // A small gap between hand cards keeps every name plate fully readable;
  // only a very full hand (8) is allowed to overlap, and then only slightly.
  const step = count === 1 ? 0 : Math.min(HAND_CARD_W + 3, (maxSpan - HAND_CARD_W) / (count - 1));
  const totalW = HAND_CARD_W + step * (count - 1);
  const startX = 640 - totalW / 2;
  for (let i = 0; i < count; i += 1) {
    const tilt = count > 1 ? (i / (count - 1) - 0.5) * 0.05 : 0;
    rects.push({ x: startX + i * step, y: HAND_Y + Math.abs(i - (count - 1) / 2) * 2, w: HAND_CARD_W, h: HAND_CARD_H, tilt });
  }
  return rects;
}

function panel(ctx, x, y, w, h, fill = 'rgba(24,13,8,0.88)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(255,215,106,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,215,106,0.22)'; ctx.lineWidth = 1;
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 11); ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, color = PARCH, align = 'center', weight = 700, font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, maxWidth, size, weight = 400) {
  ctx.font = `${weight} ${size}px Georgia, serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

/** Candle-lit tavern table: wood rim with grain, deep teal felt, vignette, banners. */
export function drawTableBackdrop(ctx, time) {
  const wood = ctx.createLinearGradient(0, 0, VIEW_W, VIEW_H);
  wood.addColorStop(0, '#4a2c16'); wood.addColorStop(0.5, '#33200f'); wood.addColorStop(1, '#241407');
  ctx.fillStyle = wood;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2;
  for (let y = 36; y < VIEW_H; y += 72) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,190,110,0.07)'; ctx.lineWidth = 1;
  for (let i = 0; i < 46; i += 1) {
    const y = ((i * 167) % VIEW_H) + Math.sin(i * 7.3) * 6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(320, y + Math.sin(i) * 9, 900, y - Math.sin(i * 2) * 9, VIEW_W, y);
    ctx.stroke();
  }
  // Felt field with brass rim.
  const felt = ctx.createRadialGradient(640, 350, 120, 640, 360, 760);
  felt.addColorStop(0, '#175263'); felt.addColorStop(0.55, '#0e3a47'); felt.addColorStop(1, '#07222c');
  roundRect(ctx, 10, 10, VIEW_W - 20, VIEW_H - 20, 42);
  ctx.fillStyle = felt; ctx.fill();
  ctx.strokeStyle = '#8a6a2a'; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,215,106,0.5)'; ctx.lineWidth = 1.6;
  roundRect(ctx, 20, 20, VIEW_W - 40, VIEW_H - 40, 36); ctx.stroke();
  // Felt speckle + centre court seal.
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let i = 0; i < 420; i += 1) {
    const x = (i * 613) % VIEW_W; const y = (i * 389) % VIEW_H;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.save();
  ctx.globalAlpha = 0.13;
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(640, 336, 104, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(640, 336, 88, 0, Math.PI * 2); ctx.stroke();
  drawGlyph(ctx, 'flame', 640, 336, 52, GOLD, null);
  ctx.restore();
  // Candle glows in the corners, breathing with time.
  for (const [x, y] of [[64, 64], [VIEW_W - 64, 64], [64, VIEW_H - 64], [VIEW_W - 64, VIEW_H - 64]]) {
    const flicker = 0.82 + Math.sin(time * 7 + x) * 0.08 + Math.sin(time * 13.7 + y) * 0.05;
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 190 * flicker);
    glow.addColorStop(0, 'rgba(255,180,80,0.34)');
    glow.addColorStop(0.4, 'rgba(255,140,50,0.12)');
    glow.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 200, y - 200, 400, 400);
    drawGlyph(ctx, 'flame', x, y, 15 * flicker, '#ffb03a', '#ff7a26');
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(x - 5, y + 12, 10, 20);
  }
  // House banners along the top rim.
  HOUSE_IDS.forEach((id, i) => {
    const x = 470 + i * 116;
    ctx.fillStyle = HOUSES[id].deep;
    ctx.beginPath();
    ctx.moveTo(x - 30, 16); ctx.lineTo(x + 30, 16); ctx.lineTo(x + 30, 58);
    ctx.lineTo(x, 44); ctx.lineTo(x - 30, 58); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,106,0.65)'; ctx.lineWidth = 1.4; ctx.stroke();
    drawGlyph(ctx, HOUSES[id].glyph, x, 34, 13, HOUSES[id].bright, HOUSES[id].bright);
  });
}

function drawLifeBar(ctx, x, y, w, life, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, 17, 8); ctx.fill();
  const frac = Math.max(0, Math.min(1, life / 30));
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color); grad.addColorStop(1, '#ffd76a');
  ctx.fillStyle = grad;
  if (frac > 0) { roundRect(ctx, x + 2, y + 2, (w - 4) * frac, 13, 6); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,215,106,0.6)'; ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, 17, 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  for (let i = 1; i < 6; i += 1) {
    ctx.beginPath(); ctx.moveTo(x + (w / 6) * i, y + 2); ctx.lineTo(x + (w / 6) * i, y + 15); ctx.stroke();
  }
}

function drawHeatPool(ctx, match, x, y, w, time) {
  panel(ctx, x, y, w, 168, 'rgba(38,16,6,0.92)');
  text(ctx, 'EMBER POOL', x + w / 2, y + 22, 17, '#ffb03a', 'center', 900);
  text(ctx, 'shared by both duelists', x + w / 2, y + 42, 11.5, 'rgba(243,229,195,0.75)', 'center', 400);
  const cx = x + w / 2; const cy = y + 88;
  const heatFrac = match.heat / 12;
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 62);
  glow.addColorStop(0, `rgba(255,${120 + Math.round(heatFrac * 80)},40,${0.35 + heatFrac * 0.45})`);
  glow.addColorStop(1, 'rgba(255,90,20,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy, 62, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, 40, 0, Math.PI * 2);
  ctx.fillStyle = '#1c0d04'; ctx.fill();
  ctx.strokeStyle = '#ff8c2e'; ctx.lineWidth = 2.5; ctx.stroke();
  const flameScale = 0.55 + heatFrac * 0.75 + Math.sin(time * 9) * 0.04;
  drawGlyph(ctx, 'flame', cx, cy + 4, 30 * flameScale, '#ffb03a', '#ff6a1a');
  // Heat count on a dark pill with a dark outline, so it never drowns in the flame.
  ctx.fillStyle = 'rgba(20,8,2,0.9)';
  roundRect(ctx, cx - 17, cy + 17, 34, 25, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.85)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.font = '900 21px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 5; ctx.strokeStyle = '#140802'; ctx.lineJoin = 'round';
  ctx.strokeText(String(match.heat), cx, cy + 30);
  text(ctx, String(match.heat), cx, cy + 30, 21, '#fff3d6', 'center', 900);
  // Heat pips: the first three are the Ignite price.
  for (let i = 0; i < 12; i += 1) {
    const px = x + 18 + i * ((w - 36) / 11);
    ctx.beginPath(); ctx.arc(px, y + 140, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = i < match.heat ? (i < IGNITE_COST ? '#ffd76a' : '#ff7a26') : 'rgba(255,255,255,0.14)';
    ctx.fill();
    if (i < IGNITE_COST) { ctx.strokeStyle = 'rgba(255,215,106,0.8)'; ctx.lineWidth = 1; ctx.stroke(); }
  }
  text(ctx, match.heat >= IGNITE_COST ? 'IGNITE READY: spend 3 for +4' : `Ignite costs ${IGNITE_COST} Heat (+4 power)`,
    cx, y + 157, 11, match.heat >= IGNITE_COST ? '#ffd76a' : 'rgba(243,229,195,0.7)', 'center', 700);
}

function drawSidePanels(ctx, view) {
  const { match, captain } = view;
  // Left: rival card, heat pool, player card.
  panel(ctx, 14, 66, 202, 158);
  drawPortrait(ctx, captain.portrait, 56, 122, 38, captain.color);
  text(ctx, captain.name, 152, 92, 15.5, '#fff3d6', 'center', 900);
  text(ctx, captain.title, 152, 112, 10.5, 'rgba(243,229,195,0.8)', 'center', 400);
  drawGlyph(ctx, HOUSES[captain.house].glyph, 152, 136, 12, HOUSES[captain.house].bright, HOUSES[captain.house].bright);
  text(ctx, `${match.life[1]}`, 62, 186, 34, '#ff9d7a', 'center', 900);
  text(ctx, 'LIFE', 62, 208, 11, 'rgba(243,229,195,0.75)', 'center', 700);
  drawLifeBar(ctx, 104, 172, 100, match.life[1], '#e84e1b');
  text(ctx, `rounds ${match.roundWins[1]} · lanes ${match.laneWins[1]}`, 154, 204, 11.5, PARCH, 'center', 400);

  drawHeatPool(ctx, match, 14, 234, 202, view.time);

  panel(ctx, 14, 412, 202, 158);
  drawPortrait(ctx, 'you', 56, 468, 38, '#2fb6e8');
  text(ctx, 'YOU', 152, 438, 19, '#fff3d6', 'center', 900);
  text(ctx, 'the challenger', 152, 458, 11, 'rgba(243,229,195,0.8)', 'center', 400);
  text(ctx, `${match.life[0]}`, 62, 532, 34, '#9fe8b0', 'center', 900);
  text(ctx, 'LIFE', 62, 554, 11, 'rgba(243,229,195,0.75)', 'center', 700);
  drawLifeBar(ctx, 104, 518, 100, match.life[0], '#3fae5a');
  text(ctx, `rounds ${match.roundWins[0]} · lanes ${match.laneWins[0]}`, 154, 550, 11.5, PARCH, 'center', 400);

  panel(ctx, 14, 580, 202, 126);
  text(ctx, `ROUND ${match.round} OF 5`, 115, 604, 17, GOLD, 'center', 900);
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath(); ctx.arc(63 + i * 26, 632, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < match.round - 1 ? '#8a6a2a' : i === match.round - 1 ? '#ffd76a' : 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,106,0.7)'; ctx.lineWidth = 1; ctx.stroke();
  }
  text(ctx, `deck ${match.deck.length} · fallen ${match.discard.length}`, 115, 660, 12, PARCH, 'center', 400);
  text(ctx, view.muted ? 'M: sound off' : 'M: sound · H: rules', 115, 684, 11.5, 'rgba(243,229,195,0.7)', 'center', 400);

  // Right: rival intent (teaching panel), combo ledger, chronicle.
  panel(ctx, 1064, 66, 202, 168, 'rgba(30,10,26,0.92)');
  text(ctx, 'RIVAL INTENT', 1165, 90, 16, '#ffb0d9', 'center', 900);
  drawGlyph(ctx, 'star', 1092, 90, 10, '#ffb0d9', null);
  drawGlyph(ctx, 'star', 1238, 90, 10, '#ffb0d9', null);
  const intentLines = wrap(ctx, view.intent ? view.intent.text : '', 176, 13.5, 400);
  intentLines.slice(0, 6).forEach((line, i) => text(ctx, line, 1165, 118 + i * 19, 13.5, PARCH, 'center', 400));
  if (view.intent && view.intent.laneIndex >= 0) {
    text(ctx, `watch the ${LANES[view.intent.laneIndex].name}`, 1165, 214, 12.5, '#ffd76a', 'center', 700);
  }

  panel(ctx, 1064, 244, 202, 196);
  text(ctx, 'LANE LEDGER', 1165, 266, 15, GOLD, 'center', 900);
  const totals = laneTotals(match);
  LANES.forEach((lane, i) => {
    const y = 294 + i * 46;
    const [mine, theirs] = totals[i];
    text(ctx, lane.name, 1080, y, 12.5, PARCH, 'left', 700);
    text(ctx, `${mine}`, 1196, y, 21, mine > theirs ? '#9fe8b0' : PARCH, 'center', 900);
    text(ctx, ':', 1218, y, 16, 'rgba(243,229,195,0.6)', 'center', 700);
    text(ctx, `${theirs}`, 1240, y, 21, theirs > mine ? '#ff9d7a' : PARCH, 'center', 900);
    const combos = [...lanePower(match, i, 0).combos.map((c) => `+${c.value} ${c.name}`)];
    text(ctx, combos.length ? combos[0].slice(0, 34) : lane.note, 1080, y + 19, 10.5, 'rgba(243,229,195,0.72)', 'left', 400);
  });

  panel(ctx, 1064, 450, 202, 256);
  text(ctx, 'CHRONICLE', 1165, 472, 15, GOLD, 'center', 900);
  const lines = [];
  for (const entry of view.log.slice(-7)) lines.push(...wrap(ctx, entry, 178, 11.5, 400));
  lines.slice(-11).forEach((line, i) => text(ctx, line, 1078, 498 + i * 18, 11.5, 'rgba(243,229,195,0.88)', 'left', 400));
}

function drawLaneCards(ctx, view, laneIndex, side, zoneY) {
  const cards = view.match.lanes[laneIndex][side].filter((c) => !c.marker);
  const frost = view.match.lanes[laneIndex][side].some((c) => c.marker);
  const x0 = LANE_X[laneIndex];
  if (cards.length === 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,215,106,0.28)'; ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 6]);
    roundRect(ctx, x0 + 66, zoneY + 6, 134, 110, 12); ctx.stroke();
    ctx.restore();
    text(ctx, side === 0 ? 'play here' : 'empty', x0 + LANE_W / 2, zoneY + 61, 13, 'rgba(243,229,195,0.45)', 'center', 400);
  } else {
    // Cards sit side by side with a gap — never overlapping — so every name
    // and ability line stays fully readable. A crowded lane shrinks its
    // cards (the painter auto-fits the text) instead of stacking them.
    const n = cards.length;
    const cw = n <= 2 ? 86 : Math.min(80, Math.floor((LANE_W - 16 - (n - 1) * 4) / n));
    const ch = Math.round(cw * 1.4);
    const step = cw + 4;
    const totalW = cw + step * (n - 1);
    cards.forEach((card, i) => {
      drawCardFace(ctx, card, x0 + (LANE_W - totalW) / 2 + i * step,
        zoneY + Math.round((ZONE_H - ch) / 2), cw, ch);
    });
  }
  if (frost) {
    ctx.fillStyle = 'rgba(120,210,255,0.16)';
    roundRect(ctx, x0 + 8, zoneY, LANE_W - 16, ZONE_H, 12); ctx.fill();
    text(ctx, 'FROZEN -3', x0 + LANE_W / 2, zoneY + 14, 13, '#bfe9ff', 'center', 900);
  }
}

function drawDuelTable(ctx, view) {
  const { match, captain } = view;
  drawSidePanels(ctx, view);

  // Rival hand: ornate backs, count readable.
  const rivalHand = match.hands[1].length;
  const backW = 62; const backH = 88;
  const step = rivalHand <= 1 ? 0 : Math.min(48, 430 / rivalHand);
  const totalW = backW + step * Math.max(0, rivalHand - 1);
  for (let i = 0; i < rivalHand; i += 1) {
    ctx.save();
    ctx.translate(640 - totalW / 2 + i * step + backW / 2, 104);
    ctx.rotate((i - (rivalHand - 1) / 2) * 0.045);
    drawCardBack(ctx, -backW / 2, -backH / 2, backW, backH);
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(16,8,6,0.88)';
  roundRect(ctx, 548, 40, 184, 24, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
  text(ctx, `${captain.name} holds ${rivalHand}`, 640, 53, 13, '#fff3d6', 'center', 700);

  // Lanes.
  const totals = laneTotals(match);
  LANES.forEach((lane, i) => {
    const rect = laneRect(i);
    const isIntent = view.intent && view.intent.laneIndex === i;
    const isHover = view.hoverLane === i && view.selected !== null;
    panel(ctx, rect.x, rect.y, rect.w, rect.h,
      isHover ? 'rgba(52,38,10,0.92)' : 'rgba(10,26,32,0.78)');
    if (isIntent) {
      ctx.strokeStyle = 'rgba(255,120,190,0.85)'; ctx.lineWidth = 2.4;
      roundRect(ctx, rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 13); ctx.stroke();
      text(ctx, '◉ RIVAL EYES', rect.x + 10, rect.y + 41, 10.5, '#ffb0d9', 'left', 900);
    }
    text(ctx, lane.name, rect.x + rect.w / 2, rect.y + 22, 19, GOLD, 'center', 900);
    text(ctx, lane.note, rect.x + rect.w / 2, rect.y + 41, 11, 'rgba(243,229,195,0.7)', 'center', 400);
    drawLaneCards(ctx, view, i, 1, RIVAL_ZONE_Y);
    // Centre divider with both totals as big badges.
    const [mine, theirs] = totals[i];
    const cy = 340;
    ctx.strokeStyle = 'rgba(255,215,106,0.4)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(rect.x + 14, cy); ctx.lineTo(rect.x + rect.w - 14, cy); ctx.stroke();
    for (const [value, dx, winning, label] of [
      [theirs, -52, theirs > mine, 'rival'], [mine, 52, mine > theirs, 'you'],
    ]) {
      ctx.beginPath(); ctx.arc(rect.x + rect.w / 2 + dx, cy, 25, 0, Math.PI * 2);
      ctx.fillStyle = winning ? (label === 'you' ? '#1d5c2e' : '#6e2410') : '#1a120a';
      ctx.fill();
      ctx.strokeStyle = winning ? GOLD : 'rgba(255,215,106,0.45)'; ctx.lineWidth = winning ? 2.6 : 1.4; ctx.stroke();
      text(ctx, String(value), rect.x + rect.w / 2 + dx, cy - 3, 25, '#fff3d6', 'center', 900);
      text(ctx, label, rect.x + rect.w / 2 + dx, cy + 15, 9.5, 'rgba(243,229,195,0.8)', 'center', 700);
    }
    if (view.selected !== null && match.hands[0][view.selected]) {
      const preview = previewPlay(match, 0, match.hands[0][view.selected], i, view.igniteArmed);
      const delta = preview - mine;
      text(ctx, `→${preview}`, rect.x + rect.w / 2, cy - 9, 15,
        preview > theirs ? '#9fe8b0' : '#ffd76a', 'center', 900);
      text(ctx, `${delta >= 0 ? '+' : ''}${delta}`, rect.x + rect.w / 2, cy + 11, 11.5,
        'rgba(243,229,195,0.85)', 'center', 700);
    }
    drawLaneCards(ctx, view, i, 0, PLAYER_ZONE_Y);
  });

  // Turn banner + action buttons.
  const yourTurn = match.phase === 'play' && match.turn === 0;
  text(ctx, match.phase === 'roundEnd' ? `ROUND ${match.round - 1} DECIDED`
    : yourTurn ? 'YOUR MOVE — pick a card, then a lane' : `${captain.name} is thinking…`,
  640, 508, 15.5, yourTurn ? '#9fe8b0' : '#ffb0d9', 'center', 900);
  drawButton(ctx, view, 'ignite', 838, 492, 196, 34,
    view.igniteArmed ? 'IGNITE ARMED (+4)' : `IGNITE: spend ${IGNITE_COST} Heat`,
    view.igniteArmed ? '#a83208' : match.heat >= IGNITE_COST ? '#5c2c08' : '#2a2018',
    match.heat >= IGNITE_COST);
  drawButton(ctx, view, 'pass', 246, 492, 150, 34, 'PASS  (Space)', '#173a47', yourTurn);

  // Player hand, fanned; selected card lifted and glowing.
  const hand = match.hands[0];
  const rects = handCardRects(hand.length);
  view.handRects = rects;
  hand.forEach((card, i) => {
    const r = rects[i];
    const lift = view.selected === i ? -12 : view.hoverCard === i ? -6 : 0;
    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2 + lift);
    ctx.rotate(view.selected === i ? 0 : r.tilt);
    drawCardFace(ctx, card, -r.w / 2, -r.h / 2, r.w, r.h, { selected: view.selected === i });
    ctx.restore();
    // Hotkey badge sits BELOW the card on the felt, never over the name plate.
    const badgeY = r.y + r.h + 10 + lift;
    ctx.beginPath(); ctx.arc(r.x + r.w / 2, badgeY, 9, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(16,8,6,0.92)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,106,0.85)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, String(i + 1), r.x + r.w / 2, badgeY + 0.5, 11.5, '#fff3d6', 'center', 900);
  });
  if (hand.length === 0) text(ctx, 'your hand is spent — pass to close the round', 640, 612, 16, PARCH, 'center', 400);
}

export function drawButton(ctx, view, id, x, y, w, h, label, fill, enabled = true) {
  view.buttons.push({ id, x, y, w, h, enabled });
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = enabled ? GOLD : 'rgba(255,215,106,0.3)'; ctx.lineWidth = 1.8; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, Math.min(16, h * 0.44), enabled ? '#fff3d6' : 'rgba(243,229,195,0.45)', 'center', 900);
  ctx.restore();
}

function drawTitleScreen(ctx, view) {
  // Fanned court cards behind the title, one per house.
  const courts = ['ember-court-the-ashen-queen', 'tide-court-the-drowned-king',
    'thorn-court-the-antlered-mother', 'gilt-court-the-gilt-widow'];
  courts.forEach((id, i) => {
    const card = cardById(id);
    ctx.save();
    // Wide fan, gentle tilt: each court card's name and ability stay readable.
    ctx.translate(955 + (i - 1.5) * 120, 224 + Math.abs(i - 1.5) * 12);
    ctx.rotate((i - 1.5) * 0.075);
    drawCardFace(ctx, card, -63, -90, 126, 180);
    ctx.restore();
  });
  text(ctx, 'CINDER COURT', 400, 124, 78, GOLD, 'center', 900);
  text(ctx, 'a duel of four houses over one shared fire', 400, 176, 20, PARCH, 'center', 400);
  const hook = 'Every Ember card feeds the shared pool — spend its Heat to Ignite your play (+4), '
    + 'but whatever Heat you leave, your rival spends against you.';
  wrap(ctx, hook, 600, 18.5, 700).forEach((line, i) => text(ctx, line, 400, 218 + i * 26, 18.5, '#ffb03a', 'center', 700));
  // Counted-content badges.
  const badges = ['48 NAMED CARDS', '4 HOUSES', '12 COURT ABILITIES', '3 LANES', '3 CAPTAINS', '5 ROUNDS', '6 COMBOS'];
  let bx = 70; let by = 278;
  badges.forEach((badge) => {
    ctx.font = '900 13.5px Georgia, serif';
    const bw = ctx.measureText(badge).width + 22;
    if (bx + bw > 730) { bx = 70; by += 40; }
    roundRect(ctx, bx, by, bw, 31, 15);
    ctx.fillStyle = 'rgba(24,13,8,0.9)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,106,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, badge, bx + bw / 2, by + 16, 13.5, '#fff3d6', 'center', 900);
    bx += bw + 9;
  });
  text(ctx, 'CHOOSE YOUR RIVAL  (keys 1-3, then ENTER)', 640, 368, 19, GOLD, 'center', 900);
  CAPTAINS.forEach((captain, i) => {
    const x = 150 + i * 340; const y = 392; const w = 310; const h = 216;
    const chosen = view.captainChoice === i;
    panel(ctx, x, y, w, h, chosen ? 'rgba(66,40,10,0.95)' : 'rgba(18,12,10,0.92)');
    if (chosen) {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
      roundRect(ctx, x + 2, y + 2, w - 4, h - 4, 13); ctx.stroke();
    }
    drawPortrait(ctx, captain.portrait, x + 66, y + 74, 48, captain.color);
    text(ctx, captain.name, x + 196, y + 44, 21, '#fff3d6', 'center', 900);
    text(ctx, captain.title, x + 196, y + 70, 13.5, 'rgba(243,229,195,0.85)', 'center', 400);
    drawGlyph(ctx, HOUSES[captain.house].glyph, x + 196, y + 98, 14, HOUSES[captain.house].bright, HOUSES[captain.house].bright);
    wrap(ctx, captain.blurb, w - 36, 14.5, 400)
      .forEach((line, j) => text(ctx, line, x + w / 2, y + 142 + j * 21, 14.5, PARCH, 'center', 400));
    text(ctx, chosen ? 'ENTER — BEGIN THE DUEL' : `press ${i + 1}`, x + w / 2, y + h - 20, 13.5,
      chosen ? '#9fe8b0' : 'rgba(243,229,195,0.65)', 'center', 900);
    view.buttons.push({ id: `captain-${i}`, x, y, w, h, enabled: true });
  });
  text(ctx, 'Click a card, then a lane · keys 1-8 select · Q/W/E play to a lane · I arms Ignite · Space passes · H rules · M sound',
    640, 652, 15.5, 'rgba(243,229,195,0.9)', 'center', 400);
  text(ctx, 'Win lanes to deal their margin as damage. First to break 30 life — or lead after 5 rounds — takes the Cinder Crown.',
    640, 682, 15.5, '#ffb03a', 'center', 700);
}

function drawRoundOverlay(ctx, view) {
  const { match } = view;
  if (!match.lastRound) return;
  ctx.fillStyle = 'rgba(6,4,8,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 340, 150, 600, 400, 'rgba(26,14,8,0.97)');
  text(ctx, `ROUND ${match.lastRound.round} DECIDED`, 640, 196, 36, GOLD, 'center', 900);
  match.lastRound.laneResults.forEach((r, i) => {
    const y = 256 + i * 58;
    text(ctx, r.lane, 430, y, 17, PARCH, 'left', 700);
    text(ctx, `${r.mine} : ${r.theirs}`, 640, y, 26, '#fff3d6', 'center', 900);
    text(ctx, r.winner === null ? 'drawn — no damage'
      : r.winner === 0 ? `you deal ${r.dealt}` : `rival deals ${r.dealt}`,
    850, y, 16, r.winner === 0 ? '#9fe8b0' : r.winner === 1 ? '#ff9d7a' : PARCH, 'right', 700);
  });
  text(ctx, `Life — you ${match.life[0]} · rival ${match.life[1]}   ·   Heat cools to ${match.heat}, draw 3`,
    640, 446, 17, PARCH, 'center', 400);
  drawButton(ctx, view, 'continue', 520, 476, 240, 48, 'NEXT ROUND  (Enter)', '#5c2c08', true);
}

function drawResultScreen(ctx, view) {
  const { match, captain } = view;
  const won = match.winner === 0;
  panel(ctx, 90, 64, 470, 436, won ? 'rgba(16,44,24,0.96)' : 'rgba(44,14,10,0.96)');
  panel(ctx, 720, 64, 470, 436, won ? 'rgba(44,14,10,0.96)' : 'rgba(16,44,24,0.96)');
  text(ctx, won ? 'VICTORY' : 'DEFEAT', 325, 126, 62, won ? '#9fe8b0' : '#ff9d7a', 'center', 900);
  text(ctx, won ? 'DEFEAT' : 'VICTORY', 955, 126, 62, won ? '#ff9d7a' : '#9fe8b0', 'center', 900);
  drawPortrait(ctx, 'you', 325, 248, 74, '#2fb6e8');
  drawPortrait(ctx, captain.portrait, 955, 248, 74, captain.color);
  text(ctx, 'YOU', 325, 352, 26, '#fff3d6', 'center', 900);
  text(ctx, captain.name.toUpperCase(), 955, 352, 26, '#fff3d6', 'center', 900);
  text(ctx, `${match.life[0]} life left`, 325, 384, 19, PARCH, 'center', 400);
  text(ctx, `${match.life[1]} life left`, 955, 384, 19, PARCH, 'center', 400);
  if (won) drawGlyph(ctx, 'star', 325, 182, 26, GOLD, GOLD);
  else drawGlyph(ctx, 'star', 955, 182, 26, GOLD, GOLD);
  text(ctx, 'VS', 640, 248, 44, GOLD, 'center', 900);
  // Both endings are written in the same ledger: the player's DEFEAT screen
  // mirrors this VICTORY one, captain and challenger swapping panels.
  text(ctx, won ? 'your banner flies over the court' : 'your banner falls — the rematch awaits',
    325, 476, 13.5, won ? '#9fe8b0' : '#ff9d7a', 'center', 700);
  text(ctx, won ? 'the captain yields the crown' : 'the captain keeps the crown',
    955, 476, 13.5, won ? '#ff9d7a' : '#9fe8b0', 'center', 700);
  ctx.fillStyle = 'rgba(16,8,6,0.88)';
  roundRect(ctx, 512, 288, 256, 26, 13); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
  text(ctx, 'WIN OR LOSE, THE LEDGER REMEMBERS', 640, 302, 11, '#fff3d6', 'center', 900);
  HOUSE_IDS.forEach((id, i) => {
    drawGlyph(ctx, HOUSES[id].glyph, 235 + i * 60, 448, 17, HOUSES[id].bright, HOUSES[id].bright);
    drawGlyph(ctx, HOUSES[id].glyph, 865 + i * 60, 448, 17, HOUSES[id].bright, HOUSES[id].bright);
  });
  text(ctx, won ? 'The Cinder Crown is yours.' : 'The court keeps its crown — this time.',
    640, 522, 19, '#ffb03a', 'center', 700);
  const rows = [
    ['Rounds won', match.roundWins[0], match.roundWins[1]],
    ['Lanes won', match.laneWins[0], match.laneWins[1]],
    ['Ignites spent', match.stats.ignites[0], match.stats.ignites[1]],
    ['Court cards played', match.stats.courtsPlayed[0], match.stats.courtsPlayed[1]],
    ['Combos lit', match.stats.combos[0], match.stats.combos[1]],
  ];
  rows.forEach(([label, a, b], i) => {
    const y = 552 + i * 27;
    text(ctx, String(a), 480, y, 19, '#fff3d6', 'center', 900);
    text(ctx, label, 640, y, 15.5, PARCH, 'center', 400);
    text(ctx, String(b), 800, y, 19, '#fff3d6', 'center', 900);
  });
  text(ctx, `Biggest lane of the match: ${match.stats.biggestLane} power`, 640, 686, 14.5, 'rgba(243,229,195,0.85)', 'center', 400);
  drawButton(ctx, view, 'rematch', 1050, 660, 200, 42, 'REMATCH  (Enter)', '#5c2c08', true);
}

function drawHelpOverlay(ctx, view) {
  ctx.fillStyle = 'rgba(6,4,8,0.68)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 290, 84, 700, 552, 'rgba(22,13,8,0.98)');
  text(ctx, 'HOW CINDER COURT IS PLAYED', 640, 126, 28, GOLD, 'center', 900);
  const lines = [
    'Season of 5 rounds · 3 lanes (Vanguard, Flank, Shrine) · 30 life each.',
    'On your turn play ONE card to a lane, or pass. Two passes end the round.',
    'Each lane compares power; the winner deals the margin (max 9) as damage.',
    '',
    'THE EMBER POOL IS SHARED. Ember cards and court cards feed it +1 Heat.',
    'Spend 3 Heat to IGNITE your play: +4 power. Heat you leave, rival spends.',
    '',
    'COMBOS: House Bond +2 per extra same-house card · Full Court (3+) +4 ·',
    'Run of Three consecutive ranks +4 · Elemental Edge +3 when your majority',
    'house beats theirs: Ember > Thorn > Gilt > Tide > Ember.',
    '',
    '12 court cards carry named abilities: burn, freeze, shield, revive, tithe…',
    'The RIVAL INTENT panel tells you which lane the captain eyes. Counter it.',
    'Passing banks cards for later rounds — sometimes the strongest move.',
    '',
    'Click card then lane · 1-8 select · Q/W/E lanes · I ignite · Space pass',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 172 + i * 30, 16.5,
    line.startsWith('THE EMBER') ? '#ffb03a' : PARCH, 'center', line.startsWith('THE') ? 700 : 400));
  drawButton(ctx, view, 'close-help', 540, 576, 200, 42, 'CLOSE  (H)', '#173a47', true);
}

/** Paint one full frame for the current view state. */
export function drawScene(ctx, view) {
  view.buttons = [];
  ctx.save();
  if (view.effects && view.effects.shake > 0) {
    ctx.translate((Math.random() - 0.5) * view.effects.shake, (Math.random() - 0.5) * view.effects.shake);
  }
  drawTableBackdrop(ctx, view.time);
  if (view.screen === 'title') drawTitleScreen(ctx, view);
  else if (view.screen === 'result') drawResultScreen(ctx, view);
  else {
    drawDuelTable(ctx, view);
    if (view.match.phase === 'roundEnd') drawRoundOverlay(ctx, view);
  }
  // Flying cards (deal / play / flip animations) ride above the table.
  for (const anim of view.anims || []) {
    ctx.save();
    ctx.translate(anim.x, anim.y);
    ctx.rotate(anim.rot || 0);
    const flipScale = anim.flip !== undefined ? Math.max(0.06, Math.abs(Math.cos(anim.flip * Math.PI))) : 1;
    ctx.scale(flipScale, 1);
    if (anim.faceUp === false || (anim.flip !== undefined && anim.flip < 0.5)) {
      drawCardBack(ctx, -anim.w / 2, -anim.h / 2, anim.w, anim.h);
    } else {
      drawCardFace(ctx, anim.card, -anim.w / 2, -anim.h / 2, anim.w, anim.h);
    }
    ctx.restore();
  }
  if (view.helpOpen) drawHelpOverlay(ctx, view);
  if (view.effects) view.effects.draw(ctx);
  ctx.restore();
}
