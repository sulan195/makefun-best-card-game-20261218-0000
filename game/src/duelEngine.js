// Pure rules of Cinder Court, no rendering and no DOM: the browser game and the
// Node AI-vs-AI simulation both drive this exact engine.
//
// The one rule everything hangs on: the Ember Pool is shared. Playing an Ember card
// (or any court card) feeds the pool +1 Heat. On your turn you may spend 3 Heat to
// Ignite the card you play (+4 power, burning). Whatever Heat you leave behind, your
// rival may spend against you on the very next turn.
//
// A match is a season of up to 5 rounds over 3 lanes (Vanguard, Flank, Shrine).
// Players alternate playing one card or passing; two passes (or empty hands) end the
// round. Each lane compares power: the lane winner deals the margin (capped at 9) as
// damage to the rival's 30 life. Lane power is card power plus combos:
//   House Bond  - 2+ cards of one house in a lane: +2 per extra card
//   Full Court  - 3+ cards of one house in a lane: a further +4
//   Run of Three- three consecutive ranks in a lane: +4
//   Elemental Edge - your majority house beats their majority house: +3
//   Ignite      - a burning card carries +4
//   Charter     - Captain Sovereign doubles House Bond in her lane

import { HOUSES, buildDeck48 } from './cardCatalog48.js';

export const LANES = [
  { id: 'vanguard', name: 'VANGUARD', note: 'the open clash' },
  { id: 'flank', name: 'FLANK', note: 'the quiet knife' },
  { id: 'shrine', name: 'SHRINE', note: 'where courts kneel' },
];
export const START_LIFE = 30;
export const MAX_ROUNDS = 5;
export const IGNITE_COST = 3;
export const IGNITE_BONUS = 4;
export const LANE_DAMAGE_CAP = 9;
export const HAND_START = 6;
export const HAND_DRAW_PER_ROUND = 3;
export const HAND_MAX = 8;

/** Deterministic RNG so screenshot scenes and simulations reproduce exactly. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(deck, rng) {
  const cards = deck.slice();
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

/** A fresh match. side 0 is the player, side 1 is the rival captain. */
export function createMatch(seed, captainId) {
  const rng = mulberry32(seed);
  const state = {
    seed, captainId, rng,
    deck: shuffled(buildDeck48(), rng),
    discard: [],
    hands: [[], []],
    lanes: LANES.map(() => [[], []]), // lanes[lane][side] = played card instances
    life: [START_LIFE, START_LIFE],
    heat: 2,
    round: 1,
    turn: 0,
    passes: 0,
    passed: [false, false],
    roundWins: [0, 0],
    laneWins: [0, 0],
    log: [],
    stats: { ignites: [0, 0], courtsPlayed: [0, 0], combos: [0, 0], biggestLane: 0 },
    phase: 'play', // play | roundEnd | matchEnd
    winner: null,
    lastRound: null,
    turnCount: 0,
  };
  drawCards(state, 0, HAND_START);
  drawCards(state, 1, HAND_START);
  return state;
}

export function drawCards(state, side, count) {
  const drawn = [];
  for (let i = 0; i < count && state.hands[side].length < HAND_MAX; i += 1) {
    if (state.deck.length === 0) break;
    const card = state.deck.pop();
    state.hands[side].push(card);
    drawn.push(card);
  }
  return drawn;
}

/** Majority house of a lane side (most cards; ties break to the strongest card). */
export function majorityHouse(allCards) {
  const cards = allCards.filter((c) => !c.marker);
  if (cards.length === 0) return null;
  const counts = {};
  for (const c of cards) counts[c.house] = (counts[c.house] || 0) + 1;
  let best = null; let bestCount = -1; let bestPower = -1;
  for (const c of cards) {
    if (counts[c.house] > bestCount || (counts[c.house] === bestCount && c.power > bestPower)) {
      best = c.house; bestCount = counts[c.house]; bestPower = c.power;
    }
  }
  return best;
}

/**
 * Full power breakdown of one lane side, combos named for the HUD teaching panel.
 * Returns { total, base, combos: [{name, value}] }.
 */
export function lanePower(state, laneIndex, side) {
  const cards = state.lanes[laneIndex][side].filter((c) => !c.marker);
  const markers = state.lanes[laneIndex][side].filter((c) => c.marker);
  const rivalCards = state.lanes[laneIndex][1 - side];
  const combos = [];
  let base = 0;
  for (const c of cards) base += c.power + (c.ignited ? IGNITE_BONUS : 0) + (c.bonus || 0);

  const counts = {};
  for (const c of cards) counts[c.house] = (counts[c.house] || 0) + 1;
  const charter = cards.some((c) => c.ability === 'doubleBond');
  for (const house of Object.keys(counts)) {
    const n = counts[house];
    if (n >= 2) {
      const value = (n - 1) * 2 * (charter ? 2 : 1);
      combos.push({ name: `${HOUSES[house].name} Bond x${n}`, value });
    }
    if (n >= 3) combos.push({ name: `Full Court of ${HOUSES[house].name}`, value: 4 });
  }
  const ranks = [...new Set(cards.map((c) => c.rank))].sort((a, b) => a - b);
  for (let i = 0; i + 2 < ranks.length; i += 1) {
    if (ranks[i + 1] === ranks[i] + 1 && ranks[i + 2] === ranks[i] + 2) {
      combos.push({ name: `Run of Three (${ranks[i]}-${ranks[i + 2]})`, value: 4 });
      break;
    }
  }
  const mine = majorityHouse(cards);
  const theirs = majorityHouse(rivalCards);
  if (mine && theirs && HOUSES[mine].beats === theirs) {
    combos.push({ name: `Elemental Edge: ${HOUSES[mine].name} over ${HOUSES[theirs].name}`, value: 3 });
  }
  const frozen = markers.reduce((sum, c) => sum + (c.frozen || 0), 0);
  if (frozen) combos.push({ name: 'Frozen', value: frozen });
  const total = Math.max(0, base + combos.reduce((s, c) => s + c.value, 0));
  return { total, base, combos };
}

export function laneTotals(state) {
  return LANES.map((_, i) => [lanePower(state, i, 0).total, lanePower(state, i, 1).total]);
}

/** What playing `card` to `laneIndex` (optionally ignited) would make that lane total. */
export function previewPlay(state, side, card, laneIndex, ignite) {
  const instance = { ...card, ignited: !!ignite, bonus: 0, frozen: 0 };
  state.lanes[laneIndex][side].push(instance);
  const total = lanePower(state, laneIndex, side).total;
  state.lanes[laneIndex][side].pop();
  return total;
}

function applyCourtAbility(state, side, card, laneIndex, events) {
  const rival = 1 - side;
  const myLane = state.lanes[laneIndex][side];
  const rivalLane = state.lanes[laneIndex][rival];
  switch (card.ability) {
    case 'stoke':
      state.heat = Math.min(12, state.heat + 3);
      events.push({ kind: 'ability', text: `${card.name} stokes the pool: +3 Heat` });
      break;
    case 'burn': {
      const shielded = rivalLane.some((c) => c.ability === 'shield');
      if (shielded || rivalLane.length === 0) {
        events.push({ kind: 'ability', text: `${card.name} finds nothing to burn` });
      } else {
        let weakest = 0;
        rivalLane.forEach((c, i) => { if (c.power < rivalLane[weakest].power) weakest = i; });
        const [burned] = rivalLane.splice(weakest, 1);
        state.discard.push(burned);
        events.push({ kind: 'burn', text: `${card.name} burns ${burned.name}!`, lane: laneIndex, side: rival });
      }
      break;
    }
    case 'wildfire': {
      const embers = myLane.filter((c) => c.house === 'ember').length;
      card.bonus = (card.bonus || 0) + embers * 2;
      events.push({ kind: 'ability', text: `Wildfire: ${card.name} +${embers * 2}` });
      break;
    }
    case 'draw': {
      const drawn = drawCards(state, side, 1);
      events.push({ kind: 'ability', text: drawn.length ? `${card.name}: draw a card` : `${card.name}: the deck is spent` });
      break;
    }
    case 'freeze':
      state.lanes[laneIndex][rival].push({ id: 'frost-marker', house: 'tide', rank: 0, power: 0, name: 'Frost', court: false, frozen: -3, marker: true });
      events.push({ kind: 'ability', text: `${card.name} freezes the rival lane: -3` });
      break;
    case 'heal':
      state.life[side] = Math.min(START_LIFE, state.life[side] + 4);
      events.push({ kind: 'ability', text: `${card.name}: restore 4 life` });
      break;
    case 'shield':
      card.bonus = (card.bonus || 0) + 2;
      events.push({ kind: 'ability', text: `Barkshield: lane guarded, +2` });
      break;
    case 'grow': {
      let thorns = 0;
      for (const lane of state.lanes) thorns += lane[side].filter((c) => c.house === 'thorn').length;
      card.bonus = (card.bonus || 0) + thorns;
      events.push({ kind: 'ability', text: `Overgrow: ${card.name} +${thorns}` });
      break;
    }
    case 'revive': {
      const fallen = state.discard.filter((c) => !c.marker).sort((a, b) => b.power - a.power)[0];
      if (fallen) {
        state.discard.splice(state.discard.indexOf(fallen), 1);
        myLane.push({ ...fallen, ignited: false, bonus: 0, frozen: 0 });
        events.push({ kind: 'ability', text: `Regrowth returns ${fallen.name}` });
      } else {
        events.push({ kind: 'ability', text: 'Regrowth finds no fallen card' });
      }
      break;
    }
    case 'stealHeat':
      card.bonus = (card.bonus || 0) + Math.min(2, state.heat);
      state.heat = Math.max(0, state.heat - 2);
      events.push({ kind: 'ability', text: `Tithe: ${card.name} banks the pool's heat` });
      break;
    case 'doubleBond':
      events.push({ kind: 'ability', text: 'Charter: House Bonds here count double' });
      break;
    case 'jackpot':
      card.bonus = (card.bonus || 0) + state.heat;
      events.push({ kind: 'ability', text: `Jackpot: ${card.name} +${state.heat} from the pool` });
      break;
    default:
      break;
  }
}

/**
 * Play hand[handIndex] of `side` into a lane. Returns an events array for animation,
 * or null when the move is illegal. Igniting spends shared Heat before the card lands.
 */
export function playCard(state, side, handIndex, laneIndex, ignite) {
  if (state.phase !== 'play' || state.turn !== side) return null;
  const hand = state.hands[side];
  if (handIndex < 0 || handIndex >= hand.length) return null;
  if (laneIndex < 0 || laneIndex >= LANES.length) return null;
  const events = [];
  const [raw] = hand.splice(handIndex, 1);
  const card = { ...raw, ignited: false, bonus: 0, frozen: 0 };
  if (ignite && state.heat >= IGNITE_COST) {
    state.heat -= IGNITE_COST;
    card.ignited = true;
    state.stats.ignites[side] += 1;
    events.push({ kind: 'ignite', text: `${card.name} IGNITES (+${IGNITE_BONUS})`, lane: laneIndex, side });
  }
  state.lanes[laneIndex][side].push(card);
  if (card.house === 'ember' || card.court) {
    state.heat = Math.min(12, state.heat + 1);
    events.push({ kind: 'heat', text: 'The pool gains +1 Heat' });
  }
  if (card.court) {
    state.stats.courtsPlayed[side] += 1;
    applyCourtAbility(state, side, card, laneIndex, events);
  }
  const combos = lanePower(state, laneIndex, side).combos;
  if (combos.length) state.stats.combos[side] += combos.length;
  state.passes = 0;
  state.passed[side] = false;
  state.turnCount += 1;
  events.unshift({ kind: 'play', text: `${side === 0 ? 'You play' : 'Rival plays'} ${card.name} to ${LANES[laneIndex].name}`, lane: laneIndex, side, card });
  advanceTurn(state, events);
  return events;
}

export function passTurn(state, side) {
  if (state.phase !== 'play' || state.turn !== side) return null;
  const events = [{ kind: 'pass', text: side === 0 ? 'You pass — the round may end' : 'The rival passes', side }];
  state.passes += 1;
  state.passed[side] = true;
  state.turnCount += 1;
  advanceTurn(state, events);
  return events;
}

function advanceTurn(state, events) {
  const bothEmpty = state.hands[0].length === 0 && state.hands[1].length === 0;
  if (state.passes >= 2 || bothEmpty) {
    resolveRound(state, events);
    return;
  }
  state.turn = 1 - state.turn;
  // A side with an empty hand auto-passes so the other can finish its line.
  if (state.hands[state.turn].length === 0) {
    state.passes += 1;
    state.passed[state.turn] = true;
    events.push({ kind: 'pass', text: state.turn === 0 ? 'Your hand is spent' : 'The rival hand is spent', side: state.turn });
    if (state.passes >= 2) { resolveRound(state, events); return; }
    state.turn = 1 - state.turn;
  }
}

/** Score the round lane by lane, deal damage, then set up the next round or the end. */
export function resolveRound(state, events) {
  const totals = laneTotals(state);
  const damage = [0, 0];
  const laneResults = totals.map(([mine, theirs], i) => {
    const margin = Math.abs(mine - theirs);
    const dealt = Math.min(LANE_DAMAGE_CAP, margin);
    let winner = null;
    if (mine > theirs) { winner = 0; damage[1] += dealt; state.laneWins[0] += 1; }
    if (theirs > mine) { winner = 1; damage[0] += dealt; state.laneWins[1] += 1; }
    state.stats.biggestLane = Math.max(state.stats.biggestLane, mine, theirs);
    return { lane: LANES[i].name, mine, theirs, winner, dealt };
  });
  state.life[0] = Math.max(0, state.life[0] - damage[0]);
  state.life[1] = Math.max(0, state.life[1] - damage[1]);
  const lanesWon = [laneResults.filter((r) => r.winner === 0).length, laneResults.filter((r) => r.winner === 1).length];
  if (lanesWon[0] > lanesWon[1]) state.roundWins[0] += 1;
  if (lanesWon[1] > lanesWon[0]) state.roundWins[1] += 1;
  state.lastRound = { round: state.round, laneResults, damage, lanesWon };
  events.push({ kind: 'roundEnd', text: `Round ${state.round}: you take ${damage[0]}, rival takes ${damage[1]}` });

  for (const lane of state.lanes) {
    for (const side of [0, 1]) {
      for (const card of lane[side]) if (!card.marker) state.discard.push(card);
      lane[side] = [];
    }
  }
  state.passes = 0;
  state.passed = [false, false];
  state.heat = Math.floor(state.heat / 2);

  if (state.life[0] <= 0 || state.life[1] <= 0 || state.round >= MAX_ROUNDS) {
    state.phase = 'matchEnd';
    if (state.life[0] === state.life[1]) {
      state.winner = state.roundWins[0] === state.roundWins[1] ? (state.laneWins[0] >= state.laneWins[1] ? 0 : 1)
        : (state.roundWins[0] > state.roundWins[1] ? 0 : 1);
    } else {
      state.winner = state.life[0] > state.life[1] ? 0 : 1;
    }
    events.push({ kind: 'matchEnd', text: state.winner === 0 ? 'VICTORY — the Cinder Crown is yours' : 'DEFEAT — the court keeps its crown' });
    return;
  }
  state.round += 1;
  state.phase = 'roundEnd';
  drawCards(state, 0, HAND_DRAW_PER_ROUND);
  drawCards(state, 1, HAND_DRAW_PER_ROUND);
  state.turn = state.round % 2 === 0 ? 1 : 0;
}

/** Begin play after the round-end summary has been shown. */
export function beginNextRound(state) {
  if (state.phase === 'roundEnd') state.phase = 'play';
}
