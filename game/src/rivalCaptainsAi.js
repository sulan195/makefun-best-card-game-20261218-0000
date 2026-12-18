// The three rival captains of Cinder Court and the brain they share.
// Each captain has a readable personality: the HUD telegraphs the lane they are
// eyeing before your turn, so their plan can be read and countered. The same
// chooseMove drives the rival in the browser and both sides of the Node simulation.

import { IGNITE_COST, LANES, lanePower, laneTotals, previewPlay } from './duelEngine.js';

export const CAPTAINS = [
  {
    id: 'vex', name: 'Captain Vex', title: 'the Balanced Blade', house: 'ember',
    blurb: 'Fights for every lane. Ignites early, never wastes Heat.',
    weights: { margin: 1.0, combo: 1.2, court: 1.0, ignite: 1.0, hoard: 0.55, passAhead: 0.5 },
    color: '#ff7a26', portrait: 'vex',
  },
  {
    id: 'brine', name: 'Mother Brine', title: 'the Patient Tide', house: 'tide',
    blurb: 'Concedes a lane to drown you in the other two. Hoards courts.',
    weights: { margin: 0.8, combo: 1.6, court: 1.5, ignite: 0.7, hoard: 0.8, passAhead: 0.9 },
    color: '#2fb6e8', portrait: 'brine',
  },
  {
    id: 'widow', name: 'The Gilt Widow', title: 'the Greedy Crown', house: 'gilt',
    blurb: 'All-in on one lane for a crushing margin. Starve her Heat.',
    weights: { margin: 1.5, combo: 0.9, court: 0.8, ignite: 1.5, hoard: 0.3, passAhead: 0.25 },
    color: '#ffc93c', portrait: 'widow',
  },
];

export function captainById(id) {
  return CAPTAINS.find((c) => c.id === id) || CAPTAINS[0];
}

/** Lane margins from `side`'s point of view: positive means that side leads the lane. */
function margins(state, side) {
  return laneTotals(state).map(([a, b]) => (side === 0 ? a - b : b - a));
}

/** Rough value of holding a card for a later round (courts and high ranks keep). */
function keepValue(card, weights) {
  return (card.power * 0.32 + (card.court ? 2.2 * weights.court : 0)) * weights.hoard;
}

/**
 * Score one candidate play. The heart of the AI: how much the lane margin swings,
 * whether it flips a lane, combo growth, court timing, and the shared-Heat price
 * of igniting (heat left in the pool is a gift to the other side).
 */
export function scorePlay(state, side, handIndex, laneIndex, ignite, captain) {
  const card = state.hands[side][handIndex];
  const w = captain.weights;
  const before = margins(state, side)[laneIndex];
  const myTotal = previewPlay(state, side, card, laneIndex, ignite);
  const rivalTotal = lanePower(state, laneIndex, 1 - side).total;
  const after = myTotal - rivalTotal;
  let score = (after - before) * w.margin;
  if (before <= 0 && after > 0) score += 5; // flipping a lane is worth real damage
  if (before > 0 && after > before) score += Math.min(after, 9) * 0.18; // press a won lane, capped
  if (after > 9) score -= (after - 9) * 0.35; // margin past the damage cap is waste
  const combosBefore = lanePower(state, laneIndex, side).combos.length;
  state.lanes[laneIndex][side].push({ ...card, ignited: !!ignite, bonus: 0, frozen: 0 });
  const combosAfter = lanePower(state, laneIndex, side).combos;
  state.lanes[laneIndex][side].pop();
  score += Math.max(0, combosAfter.length - combosBefore) * 1.6 * w.combo;
  if (card.house === captain.house) score += 0.5;
  if (card.court) score += 1.1 * w.court;
  if (ignite) score += 2.4 * w.ignite - 1.2; // burning shared heat denies the rival too
  if (card.house === 'ember' && state.heat >= IGNITE_COST - 1) score -= 0.8; // do not arm the rival
  score -= keepValue(card, w) * (state.round >= 4 ? 0.25 : 1);
  return score;
}

/**
 * Choose a move for `side`: {type:'play', handIndex, laneIndex, ignite} or {type:'pass'}.
 * Passing is a real weapon: ahead in two lanes with a weak hand, a captain banks cards.
 */
export function chooseMove(state, side, captain) {
  const hand = state.hands[side];
  if (hand.length === 0) return { type: 'pass' };
  const w = captain.weights;
  const laneMargins = margins(state, side);
  const lanesAhead = laneMargins.filter((m) => m > 0).length;
  const rivalPassed = state.passed[1 - side];
  let best = null;
  for (let h = 0; h < hand.length; h += 1) {
    for (let lane = 0; lane < LANES.length; lane += 1) {
      for (const ignite of state.heat >= IGNITE_COST ? [false, true] : [false]) {
        const score = scorePlay(state, side, h, lane, ignite, captain)
          + (state.rng ? state.rng() * 0.35 : 0);
        if (!best || score > best.score) best = { type: 'play', handIndex: h, laneIndex: lane, ignite, score };
      }
    }
  }
  const handStrength = hand.reduce((s, c) => s + c.power, 0) / hand.length;
  let passScore = -2;
  if (lanesAhead >= 2) passScore += 6 * w.passAhead + (rivalPassed ? 5 : 0);
  if (lanesAhead === 3) passScore += 8;
  if (state.round <= 2 && handStrength >= 6) passScore += 2.5 * w.hoard; // save the good stuff
  if (rivalPassed && lanesAhead >= 2) passScore += 6;
  if (best && best.score < passScore) return { type: 'pass', score: passScore };
  return best || { type: 'pass' };
}

/**
 * The telegraphed intent shown to the player: which lane the captain most wants,
 * in words. Computed from the same scoring, so the tell is honest.
 */
export function readIntent(state, captain) {
  const side = 1;
  const hand = state.hands[side];
  if (hand.length === 0) return { laneIndex: -1, text: `${captain.name} has no cards left — the round is yours to close.` };
  let bestLane = 0; let bestScore = -Infinity; let bestCard = null;
  for (let h = 0; h < hand.length; h += 1) {
    for (let lane = 0; lane < LANES.length; lane += 1) {
      const score = scorePlay(state, side, h, lane, state.heat >= IGNITE_COST, captain);
      if (score > bestScore) { bestScore = score; bestLane = lane; bestCard = hand[h]; }
    }
  }
  const laneName = LANES[bestLane].name;
  const heatNote = state.heat >= IGNITE_COST ? ' The pool is hot enough to Ignite — spend it or lose it.' : '';
  const courtNote = bestCard && bestCard.court ? ' A court card is coming.' : '';
  return {
    laneIndex: bestLane,
    text: `${captain.name} eyes your ${laneName}.${courtNote}${heatNote}`,
  };
}
