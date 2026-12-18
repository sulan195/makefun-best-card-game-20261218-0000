// Deterministic screenshot scenes behind ?shot=cover|title|decision|result.
// Each stages a real engine state (real cards in real lanes, real totals, real HUD)
// at the moment that best shows the game, so the four dossier screenshots are honest
// renders of the game's own code: the cover is a mid-climax table, never a menu.

import { cardById } from './cardCatalog48.js';
import { createMatch } from './duelEngine.js';
import { captainById, readIntent } from './rivalCaptainsAi.js';
import { Effects } from './effectsAndSound.js';

function place(match, side, lane, ids, ignitedId = null) {
  match.lanes[lane][side] = ids.map((id) => ({
    ...cardById(id), ignited: id === ignitedId, bonus: 0, frozen: 0,
  }));
}

function setHand(match, side, ids) {
  match.hands[side] = ids.map((id) => cardById(id));
}

function baseView(match, captain) {
  return {
    screen: 'play', match, captain, captainChoice: 0,
    selected: null, hoverCard: null, hoverLane: null, igniteArmed: false,
    intent: readIntent(match, captain),
    log: [], effects: new Effects(), anims: [],
    helpOpen: false, muted: false, time: 2.4, buttons: [], handRects: [],
  };
}

/** Cover: round 4 climax — full lanes, an ignited queen, combos lit, pool hot. */
export function stageCover() {
  const captain = captainById('vex');
  const match = createMatch(20261219, 'vex');
  match.round = 4;
  match.life = [17, 13];
  match.heat = 7;
  match.roundWins = [2, 1];
  match.laneWins = [5, 4];
  match.turn = 0;
  place(match, 1, 0, ['ember-8', 'ember-6', 'thorn-9']);
  place(match, 0, 0, ['tide-9', 'tide-7', 'tide-court-brother-brine']);
  place(match, 1, 1, ['gilt-9', 'gilt-7', 'gilt-court-captain-sovereign']);
  place(match, 0, 1, ['thorn-8', 'thorn-6', 'ember-court-the-ashen-queen'], 'ember-court-the-ashen-queen');
  place(match, 1, 2, ['tide-8', 'ember-9']);
  place(match, 0, 2, ['gilt-8', 'thorn-court-captain-rootmaw', 'thorn-7']);
  setHand(match, 0, ['ember-9', 'tide-court-the-drowned-king', 'gilt-6', 'thorn-5', 'ember-4']);
  setHand(match, 1, ['ember-7', 'gilt-5', 'tide-6', 'thorn-4']);
  match.discard = match.deck.slice(0, 14);
  match.deck = match.deck.slice(14, 23);
  const view = baseView(match, captain);
  view.log = [
    'Captain Vex plays Crown of Sovereigns to FLANK',
    'You play The Ashen Queen to FLANK',
    'The Ashen Queen IGNITES (+4)',
    'Wildfire: The Ashen Queen +2',
    'Full Court of Tide lights the VANGUARD',
  ];
  view.effects.burst(640, 400, '#ff7a26', 42, 260, 1.0, 4);
  view.effects.burst(640, 400, '#ffd76a', 26, 190, 0.9, 3);
  view.effects.embers(640, 430, 22);
  view.effects.update(0.28);
  view.effects.popup(640, 300, 'IGNITE +4', '#ffb03a', 1.25);
  view.effects.popup(361, 300, 'FULL COURT +4', '#7ed9ff', 0.95);
  view.effects.popups.forEach((p) => { p.age = 0.35; });
  return view;
}

/** Title: the pitch screen — hook, counted content, three rival captains. */
export function stageTitle() {
  const captain = captainById('vex');
  const match = createMatch(7, 'vex');
  const view = baseView(match, captain);
  view.screen = 'title';
  view.captainChoice = 0;
  return view;
}

/** Decision: your move with a card selected, Ignite armed, lane previews showing. */
export function stageDecision() {
  const captain = captainById('brine');
  const match = createMatch(4242, 'brine');
  match.round = 3;
  match.life = [21, 19];
  match.heat = 5;
  match.roundWins = [1, 1];
  match.laneWins = [3, 3];
  match.turn = 0;
  place(match, 1, 0, ['tide-8', 'tide-6']);
  place(match, 0, 0, ['ember-7', 'thorn-6']);
  place(match, 1, 1, ['tide-court-captain-saltmere', 'gilt-7']);
  place(match, 0, 1, ['thorn-9', 'thorn-7']);
  place(match, 1, 2, ['gilt-8']);
  place(match, 0, 2, ['ember-6', 'ember-5']);
  setHand(match, 0, ['ember-court-captain-cindervane', 'tide-9', 'gilt-court-the-gilt-widow', 'thorn-8', 'ember-8', 'tide-4']);
  setHand(match, 1, ['tide-7', 'ember-6', 'gilt-9', 'thorn-5', 'tide-5']);
  match.discard = match.deck.slice(0, 10);
  match.deck = match.deck.slice(10, 22);
  const view = baseView(match, captain);
  view.selected = 0;
  view.igniteArmed = true;
  view.hoverLane = 1;
  view.log = [
    'Mother Brine plays Captain Saltmere to FLANK',
    'Freeze: rival lane loses 3 power',
    'You play Thorn Knight to FLANK',
    'The pool gains +1 Heat',
  ];
  view.effects.embers(115, 320, 12);
  view.effects.update(0.2);
  return view;
}

/** Result: the season ledger — VICTORY and DEFEAT both on the table. */
export function stageResult() {
  const captain = captainById('widow');
  const match = createMatch(99, 'widow');
  match.phase = 'matchEnd';
  match.winner = 0;
  match.round = 5;
  match.life = [11, 0];
  match.roundWins = [3, 2];
  match.laneWins = [8, 6];
  match.stats = { ignites: [4, 3], courtsPlayed: [5, 4], combos: [11, 8], biggestLane: 31 };
  const view = baseView(match, captain);
  view.screen = 'result';
  view.effects.burst(325, 240, '#ffd76a', 40, 240, 1.1, 3.6);
  view.effects.burst(325, 240, '#9fe8b0', 24, 180, 1.0, 3);
  view.effects.update(0.3);
  return view;
}

export const SHOT_SCENES = {
  cover: stageCover,
  title: stageTitle,
  decision: stageDecision,
  result: stageResult,
};
