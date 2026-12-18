// AI-vs-AI simulation of the exact duelEngine the browser runs.
// Usage: node tests/simulate-duels.mjs [matchesPerPairing]
import { beginNextRound, createMatch, passTurn, playCard } from '../game/src/duelEngine.js';
import { CAPTAINS, chooseMove } from '../game/src/rivalCaptainsAi.js';

const perPairing = Number(process.argv[2] || 150);
let totalMatches = 0; let totalTurns = 0; let totalRounds = 0; let stalls = 0; let errors = 0;
const wins = {}; const lifeLeft = [];

for (const a of CAPTAINS) {
  for (const b of CAPTAINS) {
    let aWins = 0;
    for (let i = 0; i < perPairing; i += 1) {
      try {
        const state = createMatch(100000 + totalMatches * 7919, b.id);
        let guard = 0;
        while (state.phase !== 'matchEnd') {
          if (state.phase === 'roundEnd') { beginNextRound(state); continue; }
          const side = state.turn;
          const move = chooseMove(state, side, side === 0 ? a : b);
          const events = move.type === 'pass'
            ? passTurn(state, side)
            : playCard(state, side, move.handIndex, move.laneIndex, move.ignite);
          if (!events) { errors += 1; break; }
          guard += 1;
          if (guard > 400) { stalls += 1; break; }
        }
        totalMatches += 1;
        totalTurns += state.turnCount;
        totalRounds += state.round;
        if (state.winner === 0) aWins += 1;
        wins[a.id] = (wins[a.id] || 0) + (state.winner === 0 ? 1 : 0);
        wins[b.id] = (wins[b.id] || 0) + (state.winner === 1 ? 1 : 0);
        lifeLeft.push(Math.max(state.life[0], state.life[1]));
      } catch (err) {
        errors += 1;
        console.error('match error', err.message);
      }
    }
    console.log(`${a.name} (first) vs ${b.name}: ${a.name} wins ${aWins}/${perPairing} (${(100 * aWins / perPairing).toFixed(1)}%)`);
  }
}
console.log(`TOTAL matches=${totalMatches} avgTurns=${(totalTurns / totalMatches).toFixed(1)} avgRounds=${(totalRounds / totalMatches).toFixed(2)} stalls=${stalls} errors=${errors}`);
console.log(`avg winner life left=${(lifeLeft.reduce((s, v) => s + v, 0) / lifeLeft.length).toFixed(1)}`);
console.log('captain win totals (both seats):', wins);
