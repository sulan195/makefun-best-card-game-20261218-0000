// Mouse and keyboard for Cinder Court. Hit-tests reuse the renderer's own layout
// rectangles (hand cards, lanes, buttons), so what you see is exactly what you click.
// Keys: 1-8 select a hand card (1-3 pick a captain on the title), Q/W/E play the
// selected card to Vanguard/Flank/Shrine, I arms Ignite, Space passes, Enter
// confirms, H toggles rules, M mutes.

import { laneRect } from './tableRenderer.js';

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** Topmost hand card under the point (later cards paint above earlier ones). */
export function handCardAt(view, x, y) {
  const rects = view.handRects || [];
  for (let i = rects.length - 1; i >= 0; i -= 1) {
    const r = rects[i];
    const lift = view.selected === i ? -30 : 0;
    if (pointInRect(x, y, { x: r.x, y: r.y + lift, w: r.w, h: r.h })) return i;
  }
  return null;
}

export function laneAt(x, y) {
  for (let i = 0; i < 3; i += 1) {
    if (pointInRect(x, y, laneRect(i))) return i;
  }
  return null;
}

export function buttonAt(view, x, y) {
  for (let i = view.buttons.length - 1; i >= 0; i -= 1) {
    const b = view.buttons[i];
    if (b.enabled && pointInRect(x, y, b)) return b.id;
  }
  return null;
}

/**
 * Wire pointer + keyboard to the game's action callbacks.
 * `toLogical` converts client pixels to the 1280x720 logical table.
 */
export function attachInput(canvas, view, actions, toLogical) {
  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = toLogical(event);
    view.hoverCard = view.screen === 'play' ? handCardAt(view, x, y) : null;
    view.hoverLane = view.screen === 'play' ? laneAt(x, y) : null;
    canvas.style.cursor = (view.hoverCard !== null || buttonAt(view, x, y)) ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = toLogical(event);
    actions.unlockSound();
    const button = buttonAt(view, x, y);
    if (button) { actions.pressButton(button); return; }
    if (view.screen !== 'play' || view.helpOpen) return;
    const card = handCardAt(view, x, y);
    if (card !== null) { actions.selectCard(card); return; }
    const lane = laneAt(x, y);
    if (lane !== null) actions.playToLane(lane);
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    actions.unlockSound();
    if (key === 'm') { actions.toggleMute(); return; }
    if (key === 'h') { actions.toggleHelp(); return; }
    if (view.helpOpen) { if (key === 'escape' || key === 'enter') actions.toggleHelp(); return; }
    if (view.screen === 'title') {
      if (key >= '1' && key <= '3') actions.chooseCaptain(Number(key) - 1);
      else if (key === 'enter' || key === ' ') { event.preventDefault(); actions.startMatch(); }
      return;
    }
    if (view.screen === 'result') {
      if (key === 'enter' || key === ' ') { event.preventDefault(); actions.rematch(); }
      return;
    }
    if (view.match.phase === 'roundEnd') {
      if (key === 'enter' || key === ' ') { event.preventDefault(); actions.continueRound(); }
      return;
    }
    if (key >= '1' && key <= '8') actions.selectCard(Number(key) - 1);
    else if (key === 'q') actions.playToLane(0);
    else if (key === 'w') actions.playToLane(1);
    else if (key === 'e') actions.playToLane(2);
    else if (key === 'i') actions.toggleIgnite();
    else if (key === ' ') { event.preventDefault(); actions.pass(); }
    else if (key === 'escape') actions.selectCard(null);
  });
}
