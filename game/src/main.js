// Cinder Court — boot, game loop, turn flow, and animation scheduling.
// The rules live in duelEngine.js, the captains in rivalCaptainsAi.js, the painting
// in tableRenderer.js; this file only conducts them. Screenshot scenes (?shot=...)
// stage a deterministic state and render it, for the dossier images.

import { beginNextRound, createMatch, passTurn, playCard } from './duelEngine.js';
import { CAPTAINS, captainById, chooseMove, readIntent } from './rivalCaptainsAi.js';
import { VIEW_H, VIEW_W, drawScene, handCardRects, laneRect } from './tableRenderer.js';
import { CourtSound, Effects } from './effectsAndSound.js';
import { attachInput } from './inputControls.js';
import { SHOT_SCENES } from './screenshotScenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const sound = new CourtSound();
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

let view;
let aiTimer = null;
let inputLocked = false;

function freshView() {
  const captain = CAPTAINS[0];
  const match = createMatch(Date.now() % 100000000, captain.id);
  return {
    screen: 'title', match, captain, captainChoice: 0,
    selected: null, hoverCard: null, hoverLane: null, igniteArmed: false,
    intent: null, log: [], effects: new Effects(), anims: [],
    helpOpen: false, muted: false, time: 0, buttons: [], handRects: [],
  };
}

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function refreshIntent() {
  view.intent = view.match.phase === 'play' ? readIntent(view.match, view.captain) : null;
}

function laneCenter(laneIndex, side) {
  const rect = laneRect(laneIndex);
  return { x: rect.x + rect.w / 2, y: side === 0 ? 421 : 257 };
}

function flyCard(card, from, to, faceUp, delay = 0) {
  view.anims.push({
    card, x: from.x, y: from.y, w: 92, h: 128, rot: 0,
    from, to, t: -delay, dur: 0.42, faceUp, flip: faceUp ? undefined : 0,
  });
}

/** Translate engine events into log lines, particles, popups, and sound. */
function applyEvents(events) {
  for (const event of events) {
    if (event.kind !== 'heat') view.log.push(event.text);
    if (event.kind === 'play') {
      const to = laneCenter(event.lane, event.side);
      const from = event.side === 0 ? { x: 640, y: 615 } : { x: 640, y: 104 };
      flyCard(event.card, from, to, event.side === 0);
      sound.flip();
      setTimeout(() => sound.snap(), 380);
      view.effects.burst(to.x, to.y + 40, '#ffd76a', 10, 110, 0.5, 2.4);
    } else if (event.kind === 'ignite') {
      const c = laneCenter(event.lane, event.side);
      view.effects.burst(c.x, c.y, '#ff7a26', 40, 270, 1.0, 4);
      view.effects.embers(c.x, c.y, 20);
      view.effects.popup(c.x, c.y - 84, 'IGNITE +4', '#ffb03a', 1.2);
      view.effects.addShake(7);
      sound.ignite();
    } else if (event.kind === 'burn') {
      const c = laneCenter(event.lane, event.side);
      view.effects.burst(c.x, c.y, '#ff4a1a', 34, 220, 0.9, 3.6);
      view.effects.popup(c.x, c.y - 80, 'BURNED', '#ff9d7a', 1.05);
      sound.burn();
    } else if (event.kind === 'ability') {
      sound.chime();
    } else if (event.kind === 'pass') {
      sound.pass();
    } else if (event.kind === 'roundEnd') {
      sound.drum();
      const last = view.match.lastRound;
      if (last) {
        if (last.damage[1] > 0) view.effects.popup(115, 150, `-${last.damage[1]}`, '#9fe8b0', 1.15);
        if (last.damage[0] > 0) { view.effects.popup(115, 496, `-${last.damage[0]}`, '#ff9d7a', 1.15); sound.hurt(); }
      }
    } else if (event.kind === 'matchEnd') {
      const won = view.match.winner === 0;
      if (won) { sound.win(); view.effects.burst(640, 300, '#ffd76a', 70, 330, 1.4, 4); }
      else sound.lose();
      announce(event.text);
      setTimeout(() => { view.screen = 'result'; }, 1100);
    }
  }
  view.log = view.log.slice(-14);
  const last = events[events.length - 1];
  if (last) announce(last.text);
}

function afterAction() {
  view.selected = null;
  if (view.match.heat < 3) view.igniteArmed = false;
  refreshIntent();
  if (view.match.phase === 'play' && view.match.turn === 1) {
    inputLocked = true;
    aiTimer = setTimeout(aiStep, 820);
  } else {
    inputLocked = false;
  }
}

function aiStep() {
  if (view.screen !== 'play' || view.match.phase !== 'play' || view.match.turn !== 1) {
    inputLocked = false;
    return;
  }
  const move = chooseMove(view.match, 1, view.captain);
  const events = move.type === 'pass'
    ? passTurn(view.match, 1)
    : playCard(view.match, 1, move.handIndex, move.laneIndex, move.ignite);
  if (events) applyEvents(events);
  afterAction();
}

function startMatch() {
  view.captain = CAPTAINS[view.captainChoice];
  view.match = createMatch((Date.now() % 90000000) + 17, view.captain.id);
  view.screen = 'play';
  view.selected = null;
  view.igniteArmed = false;
  view.log = [`${view.captain.name} takes the far chair. Round 1 — your move.`];
  view.effects = new Effects();
  const rects = handCardRects(view.match.hands[0].length);
  rects.forEach((r, i) => {
    flyCard(view.match.hands[0][i], { x: 115, y: 640 }, { x: r.x + r.w / 2, y: r.y + r.h / 2 }, true, i * 0.09);
  });
  sound.flip();
  refreshIntent();
  announce(`Duel against ${view.captain.name} begins.`);
  inputLocked = false;
}

const actions = {
  unlockSound: () => sound.unlock(),
  toggleMute: () => { view.muted = sound.toggleMute(); },
  toggleHelp: () => { view.helpOpen = !view.helpOpen; },
  chooseCaptain: (i) => { view.captainChoice = i; sound.select(); },
  startMatch,
  rematch: () => { view.screen = 'title'; },
  continueRound: () => {
    beginNextRound(view.match);
    view.log.push(`Round ${view.match.round} — ${view.match.turn === 0 ? 'your move' : `${view.captain.name} leads`}.`);
    sound.drum();
    afterAction();
  },
  selectCard: (i) => {
    if (inputLocked || view.match.phase !== 'play' || view.match.turn !== 0) return;
    if (i === null || i >= view.match.hands[0].length) { view.selected = null; return; }
    view.selected = view.selected === i ? null : i;
    sound.select();
  },
  playToLane: (lane) => {
    if (inputLocked || view.screen !== 'play') return;
    if (view.match.phase !== 'play' || view.match.turn !== 0 || view.selected === null) return;
    const events = playCard(view.match, 0, view.selected, lane, view.igniteArmed);
    if (events) { applyEvents(events); afterAction(); }
  },
  toggleIgnite: () => {
    if (view.match.heat >= 3) { view.igniteArmed = !view.igniteArmed; sound.select(); }
  },
  pass: () => {
    if (inputLocked || view.screen !== 'play') return;
    if (view.match.phase !== 'play' || view.match.turn !== 0) return;
    const events = passTurn(view.match, 0);
    if (events) { applyEvents(events); afterAction(); }
  },
  pressButton: (id) => {
    if (id.startsWith('captain-')) {
      const i = Number(id.slice('captain-'.length));
      if (view.captainChoice === i) startMatch();
      else actions.chooseCaptain(i);
    } else if (id === 'ignite') actions.toggleIgnite();
    else if (id === 'pass') actions.pass();
    else if (id === 'continue') actions.continueRound();
    else if (id === 'rematch') actions.rematch();
    else if (id === 'close-help') actions.toggleHelp();
  },
};

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = Math.round(VIEW_W * scale);
  canvas.height = Math.round(VIEW_H * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

function updateAnims(dt) {
  for (const anim of view.anims) {
    anim.t += dt;
    if (anim.t < 0) continue;
    const k = Math.min(1, anim.t / anim.dur);
    const ease = 1 - Math.pow(1 - k, 3);
    anim.x = anim.from.x + (anim.to.x - anim.from.x) * ease;
    anim.y = anim.from.y + (anim.to.y - anim.from.y) * ease - Math.sin(k * Math.PI) * 46;
    anim.rot = (1 - ease) * 0.24;
    if (anim.flip !== undefined) anim.flip = k;
  }
  view.anims = view.anims.filter((a) => a.t < a.dur);
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  view.time += dt;
  view.effects.update(dt);
  updateAnims(dt);
  // Ambient embers drifting off the pool keep the table alive.
  if (view.screen === 'play' && Math.random() < dt * 2.2) view.effects.embers(115, 330, 1);
  const scale = canvas.width / VIEW_W;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  drawScene(ctx, view);
  requestAnimationFrame(frame);
}

if (shotName && SHOT_SCENES[shotName]) {
  view = SHOT_SCENES[shotName]();
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = `${VIEW_W}px`;
  canvas.style.height = `${VIEW_H}px`;
  requestAnimationFrame(frame);
  window.__shotReady = true;
} else {
  view = freshView();
  resize();
  window.addEventListener('resize', resize);
  attachInput(canvas, view, actions, toLogical);
  requestAnimationFrame(frame);
}
