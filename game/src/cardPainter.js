// Painting the cards themselves: jewel-deep house faces with double gilt frames,
// big readable rank + glyph corners, a layered emblem per house, named court cards
// with crowns and ability text, ornate card backs, and procedural captain portraits.
// No image assets anywhere: every mark is drawn, so the game loads offline whole.

import { HOUSES } from './cardCatalog48.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** One house glyph (flame / wave / leaf / star) centred at cx,cy with radius r. */
export function drawGlyph(ctx, glyph, cx, cy, r, fill, glow) {
  ctx.save();
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = r * 0.55; }
  ctx.fillStyle = fill;
  ctx.strokeStyle = fill;
  if (glyph === 'flame') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.bezierCurveTo(cx + r * 0.72, cy - r * 0.25, cx + r * 0.62, cy + r * 0.55, cx, cy + r * 0.92);
    ctx.bezierCurveTo(cx - r * 0.62, cy + r * 0.55, cx - r * 0.72, cy - r * 0.25, cx, cy - r);
    ctx.fill();
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.28);
    ctx.bezierCurveTo(cx + r * 0.4, cy + r * 0.12, cx + r * 0.34, cy + r * 0.6, cx, cy + r * 0.86);
    ctx.bezierCurveTo(cx - r * 0.34, cy + r * 0.6, cx - r * 0.4, cy + r * 0.12, cx, cy - r * 0.28);
    ctx.fill();
  } else if (glyph === 'wave') {
    ctx.lineWidth = r * 0.34;
    ctx.lineCap = 'round';
    for (const dy of [-0.45, 0.05, 0.55]) {
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.95, cy + r * dy);
      ctx.bezierCurveTo(cx - r * 0.45, cy + r * (dy - 0.55), cx + r * 0.05, cy + r * (dy + 0.45), cx + r * 0.5, cy + r * dy);
      ctx.bezierCurveTo(cx + r * 0.72, cy + r * (dy - 0.28), cx + r * 0.88, cy + r * (dy - 0.1), cx + r * 0.98, cy + r * dy);
      ctx.stroke();
    }
  } else if (glyph === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.bezierCurveTo(cx + r * 0.85, cy - r * 0.35, cx + r * 0.8, cy + r * 0.6, cx, cy + r);
    ctx.bezierCurveTo(cx - r * 0.8, cy + r * 0.6, cx - r * 0.85, cy - r * 0.35, cx, cy - r);
    ctx.fill();
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = r * 0.13;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.92);
    ctx.quadraticCurveTo(cx + r * 0.16, cy, cx, cy + r * 0.95);
    ctx.stroke();
    for (const t of [-0.45, -0.05, 0.35]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + r * t);
      ctx.lineTo(cx + r * 0.48, cy + r * (t - 0.3));
      ctx.moveTo(cx, cy + r * t);
      ctx.lineTo(cx - r * 0.48, cy + r * (t - 0.3));
      ctx.stroke();
    }
  } else { // star: a four-point gilt sparkle over a coin ring
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const rad = i % 2 === 0 ? r * 0.98 : r * 0.3;
      const px = cx + Math.cos(angle) * rad;
      const py = cy + Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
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

/**
 * Draw one card face in a w x h box at x,y. Options: selected (lifted glow),
 * dimmed, ignited comes from the card instance itself.
 */
export function drawCardFace(ctx, card, x, y, w, h, opts = {}) {
  const house = HOUSES[card.house];
  ctx.save();
  if (opts.selected) { ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 26; }
  else if (card.ignited) { ctx.shadowColor = '#ff6a1a'; ctx.shadowBlur = 22; }
  else { ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4; }
  const grad = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
  grad.addColorStop(0, house.mid);
  grad.addColorStop(0.55, house.deep);
  grad.addColorStop(1, '#120a08');
  roundRect(ctx, x, y, w, h, w * 0.09);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

  // Double gilt frame with corner rivets.
  ctx.strokeStyle = card.court ? '#ffd76a' : 'rgba(255,215,106,0.75)';
  ctx.lineWidth = Math.max(1.6, w * 0.022);
  roundRect(ctx, x + 3, y + 3, w - 6, h - 6, w * 0.075);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,243,214,0.4)';
  ctx.lineWidth = 1;
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, w * 0.06);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  for (const [rx, ry] of [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]]) {
    ctx.beginPath(); ctx.arc(rx, ry, Math.max(1.6, w * 0.02), 0, Math.PI * 2); ctx.fill();
  }

  // Corner rank + glyph, readable at thumbnail size; mirrored at bottom right.
  const rankLabel = card.court ? '★' : String(card.rank);
  ctx.fillStyle = house.ink;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.round(w * 0.3)}px Georgia, 'Times New Roman', serif`;
  ctx.fillText(rankLabel, x + w * 0.19, y + h * 0.13);
  drawGlyph(ctx, house.glyph, x + w * 0.19, y + h * 0.27, w * 0.1, house.bright, house.bright);
  ctx.save();
  ctx.translate(x + w * 0.81, y + h * 0.87);
  ctx.rotate(Math.PI);
  ctx.fillStyle = house.ink;
  ctx.font = `900 ${Math.round(w * 0.24)}px Georgia, serif`;
  ctx.fillText(rankLabel, 0, 0);
  ctx.restore();

  // Power gem, top right.
  const gemR = w * 0.155;
  const gemX = x + w * 0.82; const gemY = y + h * 0.125;
  const gemGrad = ctx.createRadialGradient(gemX - gemR * 0.3, gemY - gemR * 0.3, 1, gemX, gemY, gemR);
  gemGrad.addColorStop(0, '#fff7dd'); gemGrad.addColorStop(0.5, house.bright); gemGrad.addColorStop(1, house.deep);
  ctx.beginPath(); ctx.arc(gemX, gemY, gemR, 0, Math.PI * 2);
  ctx.fillStyle = gemGrad; ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#1c0f04';
  ctx.font = `900 ${Math.round(w * 0.24)}px Georgia, serif`;
  ctx.fillText(String(card.power + (card.bonus || 0)), gemX, gemY + 1);

  // Central emblem over a sunburst, with a crown for court cards.
  const cx = x + w / 2; const cy = y + h * 0.44;
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = house.pale;
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, w * 0.42, a, a + 0.16);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  drawGlyph(ctx, house.glyph, cx, cy, w * 0.3, house.bright, house.bright);
  drawGlyph(ctx, house.glyph, cx, cy, w * 0.17, house.pale, null);
  if (card.court) {
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    const cw = w * 0.34; const chh = h * 0.075; const cyy = y + h * 0.155;
    ctx.moveTo(cx - cw / 2, cyy + chh);
    ctx.lineTo(cx - cw / 2, cyy);
    ctx.lineTo(cx - cw / 6, cyy + chh * 0.55);
    ctx.lineTo(cx, cyy - chh * 0.35);
    ctx.lineTo(cx + cw / 6, cyy + chh * 0.55);
    ctx.lineTo(cx + cw / 2, cyy);
    ctx.lineTo(cx + cw / 2, cyy + chh);
    ctx.closePath(); ctx.fill();
  }

  // Name plate + ability text. The name is auto-fitted (font shrinks until it
  // wraps inside the plate in at most two lines) so it is never clipped, and
  // small lane cards carry a concise ability line instead of the full text.
  const plateY = y + h * 0.625;
  ctx.fillStyle = 'rgba(10,5,3,0.78)';
  roundRect(ctx, x + w * 0.05, plateY, w * 0.9, h * 0.345, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.55)'; ctx.lineWidth = 1; ctx.stroke();
  const textW = w * 0.8;
  let nameSize = Math.max(9, w * 0.118);
  let nameLines = [];
  for (;;) {
    ctx.font = `700 ${nameSize}px Georgia, serif`;
    nameLines = wrapText(ctx, card.name, textW);
    const widest = Math.max(...nameLines.map((line) => ctx.measureText(line).width));
    if ((nameLines.length <= 2 && widest <= textW) || nameSize <= 6) break;
    nameSize -= 0.5;
  }
  nameLines = nameLines.slice(0, 2);
  const SHORT_ABILITY = {
    stoke: 'Stoke: +3 Heat', burn: 'Burn: kill weakest rival',
    wildfire: 'Wildfire: +2 per Ember', draw: 'Undertow: draw 1',
    freeze: 'Freeze: rival lane −3', heal: 'Second Breath: +4 life',
    shield: 'Barkshield: no burn, +2', grow: 'Overgrow: +1 per Thorn',
    revive: 'Regrowth: revive fallen', stealHeat: 'Tithe: steal 2 Heat',
    doubleBond: 'Charter: Bonds ×2', jackpot: 'Jackpot: +1 per Heat',
  };
  let sub;
  if (!card.court) sub = w < 95 ? `${house.name} · pow ${card.power}` : `${house.name} · power ${card.power}`;
  else if (w < 56) sub = (SHORT_ABILITY[card.ability] || card.text).split(':')[0];
  else if (w < 132) sub = SHORT_ABILITY[card.ability] || card.text;
  else sub = card.text;
  let subSize = Math.max(7, w * 0.084);
  let subLines = [];
  for (;;) {
    ctx.font = `${subSize}px Georgia, serif`;
    subLines = wrapText(ctx, sub, textW);
    const widest = Math.max(...subLines.map((line) => ctx.measureText(line).width));
    if ((subLines.length <= 2 && widest <= textW) || subSize <= 6) break;
    subSize -= 0.5;
  }
  subLines = subLines.slice(0, 2);
  // Vertical fit: name + ability together must sit inside the plate.
  let nameStep = nameSize * 1.12;
  let subStep = subSize * 1.14;
  const totalTextH = nameLines.length * nameStep + subLines.length * subStep + 5;
  const availH = h * 0.345 - 3;
  if (totalTextH > availH) {
    const f = availH / totalTextH;
    nameSize *= f; subSize *= f; nameStep *= f; subStep *= f;
  }
  ctx.fillStyle = house.pale;
  ctx.font = `700 ${nameSize}px Georgia, serif`;
  let textY = plateY + (h * 0.345 - (nameLines.length * nameStep + subLines.length * subStep)) / 2 + nameStep * 0.52;
  nameLines.forEach((line) => { ctx.fillText(line, cx, textY); textY += nameStep; });
  ctx.fillStyle = 'rgba(255,243,214,0.92)';
  ctx.font = `${subSize}px Georgia, serif`;
  textY += subStep * 0.1;
  subLines.forEach((line) => { ctx.fillText(line, cx, textY); textY += subStep; });

  if (card.ignited) {
    ctx.strokeStyle = '#ff8c2e'; ctx.lineWidth = 3;
    roundRect(ctx, x + 1.5, y + 1.5, w - 3, h - 3, w * 0.09); ctx.stroke();
    drawGlyph(ctx, 'flame', x + w * 0.82, y + h * 0.3, w * 0.11, '#ffb03a', '#ff6a1a');
    ctx.fillStyle = '#ffb03a';
    ctx.font = `900 ${Math.max(8, Math.round(w * 0.09))}px Georgia, serif`;
    ctx.fillText('+4', x + w * 0.82, y + h * 0.42);
  }
  if (opts.dimmed) {
    ctx.fillStyle = 'rgba(8,6,10,0.45)';
    roundRect(ctx, x, y, w, h, w * 0.09); ctx.fill();
  }
  ctx.restore();
}

/** Ornate plum-and-gilt card back for the rival's hidden hand and the deck. */
export function drawCardBack(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 9; ctx.shadowOffsetY = 4;
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#3d1430'); grad.addColorStop(0.6, '#24102b'); grad.addColorStop(1, '#12081a');
  roundRect(ctx, x, y, w, h, w * 0.09);
  ctx.fillStyle = grad; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(255,215,106,0.8)'; ctx.lineWidth = 1.8;
  roundRect(ctx, x + 3, y + 3, w - 6, h - 6, w * 0.075); ctx.stroke();
  ctx.save();
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, w * 0.06); ctx.clip();
  ctx.strokeStyle = 'rgba(255,215,106,0.22)'; ctx.lineWidth = 1;
  const step = w * 0.22;
  for (let d = -h; d < w + h; d += step) {
    ctx.beginPath(); ctx.moveTo(x + d, y); ctx.lineTo(x + d + h, y + h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + d + h, y); ctx.lineTo(x + d, y + h); ctx.stroke();
  }
  ctx.restore();
  const cx = x + w / 2; const cy = y + h / 2;
  ctx.beginPath(); ctx.arc(cx, cy, w * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(12,4,16,0.85)'; ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 1.6; ctx.stroke();
  drawGlyph(ctx, 'flame', cx, cy, w * 0.19, '#ffb03a', '#ff6a1a');
  ctx.restore();
}

/** Procedural captain portrait medallion: horned helm, wave hair, or gilt veil. */
export function drawPortrait(ctx, portrait, cx, cy, r, color) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const bg = ctx.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r);
  bg.addColorStop(0, '#3a2a1c'); bg.addColorStop(1, '#140c08');
  ctx.fillStyle = bg; ctx.fill();
  ctx.clip();
  // Shoulders / cloak.
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 1.05, r * 0.85, r * 0.62, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Face.
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.08, r * 0.42, r * 0.52, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(120,60,30,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.3, r * 0.3, r * 0.18, 0, 0, Math.PI); ctx.fill();
  // Eyes + brow.
  ctx.fillStyle = '#20120a';
  for (const dx of [-0.16, 0.16]) {
    ctx.beginPath(); ctx.ellipse(cx + r * dx, cy - r * 0.14, r * 0.055, r * 0.04, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#20120a'; ctx.lineWidth = r * 0.045; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.26, cy - r * 0.26); ctx.lineTo(cx - r * 0.06, cy - r * 0.21);
  ctx.moveTo(cx + r * 0.26, cy - r * 0.26); ctx.lineTo(cx + r * 0.06, cy - r * 0.21);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.18, r * 0.14, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  // Nose + cheek shading, shared by every portrait.
  ctx.strokeStyle = 'rgba(120,60,30,0.55)'; ctx.lineWidth = r * 0.035;
  ctx.beginPath();
  ctx.moveTo(cx + r * 0.02, cy - r * 0.02);
  ctx.lineTo(cx - r * 0.03, cy + r * 0.1);
  ctx.lineTo(cx + r * 0.05, cy + r * 0.13);
  ctx.stroke();
  ctx.fillStyle = 'rgba(190,90,60,0.22)';
  for (const dx of [-0.27, 0.27]) {
    ctx.beginPath(); ctx.ellipse(cx + r * dx, cy + r * 0.1, r * 0.1, r * 0.06, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (portrait === 'vex') {
    ctx.fillStyle = '#5a3a20';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.22, r * 0.5, Math.PI, Math.PI * 2);
    ctx.lineTo(cx + r * 0.5, cy - r * 0.18); ctx.lineTo(cx - r * 0.5, cy - r * 0.18);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#d9c9a8'; ctx.lineWidth = r * 0.13;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * r * 0.44, cy - r * 0.42);
      ctx.quadraticCurveTo(cx + s * r * 0.95, cy - r * 0.62, cx + s * r * 0.9, cy - r * 0.08);
      ctx.stroke();
    }
    drawGlyph(ctx, 'flame', cx, cy - r * 0.52, r * 0.2, '#ffb03a', '#ff6a1a');
    // Helm band rivets, a cheek scar, and a gilt ear-ring: Vex has seen rounds.
    ctx.fillStyle = '#ffd76a';
    for (const dx of [-0.34, -0.17, 0.17, 0.34]) {
      ctx.beginPath(); ctx.arc(cx + r * dx, cy - r * 0.24, r * 0.045, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,230,200,0.85)'; ctx.lineWidth = r * 0.04;
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.24, cy + r * 0.02); ctx.lineTo(cx + r * 0.32, cy + r * 0.2);
    ctx.stroke();
    ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = r * 0.045;
    ctx.beginPath(); ctx.arc(cx - r * 0.44, cy + r * 0.14, r * 0.09, 0, Math.PI * 2); ctx.stroke();
  } else if (portrait === 'brine') {
    ctx.fillStyle = '#0d5f86';
    for (let i = 0; i < 5; i += 1) {
      const a = Math.PI + (i / 4) * Math.PI;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * r * 0.52, cy - r * 0.1 + Math.sin(a) * r * 0.5, r * 0.24, r * 0.4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c4ecff';
    for (const dx of [-0.34, 0, 0.34]) {
      ctx.beginPath(); ctx.arc(cx + r * dx, cy - r * 0.58, r * 0.07, 0, Math.PI * 2); ctx.fill();
    }
    drawGlyph(ctx, 'wave', cx, cy + r * 0.62, r * 0.24, '#c4ecff', null);
    // Pearl drops in the wave-hair and a shell clasp at the throat.
    ctx.fillStyle = '#eaf8ff';
    for (const [dx, dy] of [[-0.52, 0.18], [0.52, 0.18], [-0.44, 0.42], [0.44, 0.42]]) {
      ctx.beginPath(); ctx.arc(cx + r * dx, cy + r * dy, r * 0.055, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#c4ecff'; ctx.lineWidth = r * 0.04;
    ctx.beginPath(); ctx.arc(cx, cy + r * 0.5, r * 0.13, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
  } else if (portrait === 'you') {
    // The challenger: teal hood, a plain circlet with one ember stone, cloak clasp.
    ctx.fillStyle = '#14586e';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.14, r * 0.56, Math.PI * 0.95, Math.PI * 2.05);
    ctx.lineTo(cx + r * 0.56, cy + r * 0.5); ctx.lineTo(cx + r * 0.4, cy + r * 0.5);
    ctx.lineTo(cx + r * 0.4, cy - r * 0.3); ctx.lineTo(cx - r * 0.4, cy - r * 0.3);
    ctx.lineTo(cx - r * 0.4, cy + r * 0.5); ctx.lineTo(cx - r * 0.56, cy + r * 0.5);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = r * 0.07;
    ctx.beginPath(); ctx.arc(cx, cy - r * 0.16, r * 0.44, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    drawGlyph(ctx, 'flame', cx, cy - r * 0.58, r * 0.15, '#ffb03a', '#ff6a1a');
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = r * 0.05;
    ctx.beginPath(); ctx.arc(cx, cy + r * 0.66, r * 0.11, 0, Math.PI * 2); ctx.stroke();
    drawGlyph(ctx, 'flame', cx, cy + r * 0.66, r * 0.07, '#ffb03a', null);
  } else {
    ctx.fillStyle = 'rgba(20,12,4,0.88)';
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 0.3, r * 0.58, r * 0.5, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(cx + r * 0.58, cy + r * 0.55); ctx.lineTo(cx - r * 0.58, cy + r * 0.55);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8b98d';
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.05, r * 0.36, r * 0.46, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#20120a';
    for (const dx of [-0.14, 0.14]) {
      ctx.beginPath(); ctx.ellipse(cx + r * dx, cy - r * 0.12, r * 0.05, r * 0.038, 0, 0, Math.PI * 2); ctx.fill();
    }
    drawGlyph(ctx, 'star', cx, cy - r * 0.62, r * 0.22, '#ffc93c', '#ffc93c');
    ctx.fillStyle = '#ffc93c';
    for (const dx of [-0.4, -0.2, 0, 0.2, 0.4]) {
      ctx.beginPath(); ctx.arc(cx + r * dx, cy + r * 0.58, r * 0.06, 0, Math.PI * 2); ctx.fill();
    }
    // Veil trim, gilt drops, and a beauty mark: mourning, worn as jewellery.
    ctx.fillStyle = 'rgba(255,201,60,0.8)';
    for (let i = 0; i < 7; i += 1) {
      const a = Math.PI + (i / 6) * Math.PI;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r * 0.55, cy - r * 0.28 + Math.sin(a) * r * 0.48, r * 0.04, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#20120a';
    ctx.beginPath(); ctx.arc(cx + r * 0.2, cy + r * 0.12, r * 0.035, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(150,40,50,0.8)'; ctx.lineWidth = r * 0.045;
    ctx.beginPath(); ctx.arc(cx, cy + r * 0.2, r * 0.1, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,215,106,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}
