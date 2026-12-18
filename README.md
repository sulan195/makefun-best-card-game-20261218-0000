# Cinder Court — 48-Card Duel of Four Houses, 12 Court Abilities, 3 Rival Captains

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/sulan195/makefun-best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/sulan195/makefun-best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Every Ember card feeds the shared pool — spend its Heat to Ignite your play (+4),
but whatever Heat you leave, your rival spends against you.**

A complete, original card duel for desktop Chrome: static files, no build step, no
network, no assets — every card, portrait, particle, and sound is drawn or synthesized
in code.

## The game

- **48 named cards** in **4 houses** (Ember, Tide, Thorn, Gilt), told apart by colour
  *and* glyph shape: ranks 1–9 plus **3 court cards per house** — **12 named court
  abilities** (burn, freeze, barkshield, regrowth, tithe, jackpot, wildfire…).
- **3 lanes** (Vanguard, Flank, Shrine), a **5-round season**, **30 life** each.
  Play one card or pass; two passes end the round. Each lane's winner deals the
  margin (capped at 9) as damage.
- **The Ember Pool is shared.** Ember and court cards feed it +1 Heat. Spend 3 Heat
  to **Ignite** a play for +4 power — timing the pool is the heart of every hand.
- **6 combo types**: House Bond, Full Court, Run of Three, Elemental Edge
  (Ember > Thorn > Gilt > Tide > Ember), Ignite, and the Charter's doubled bonds.
- **3 rival captains** with readable personalities — Captain Vex (balanced),
  Mother Brine (patient, concedes a lane), The Gilt Widow (all-in greedy). The
  **Rival Intent** panel telegraphs the lane they eye, so their plan can be countered.
- Title screen, table with both hands, readable values/suits/costs, life totals,
  round ledger, and a season-ledger result screen (VICTORY / DEFEAT) — plus a
  chronicle log, lane ledger, procedural WebAudio sound, and particle juice.

## Controls

Click a card, then a lane · keys `1–8` select · `Q/W/E` play to a lane ·
`I` arms Ignite · `Space` passes · `Enter` confirms · `H` rules · `M` sound.
On the title screen, `1–3` choose your rival, `Enter` begins.

## Run it

```sh
node serve.ts          # serves game/ locally
```

Or open `game/index.html` through any static file server. The entry program:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
node tests/simulate-duels.mjs 150                    # AI-vs-AI balance simulation
```

## Structure

| File | Job |
| --- | --- |
| `game/src/cardCatalog48.js` | The 48 named cards, 4 houses, 12 court abilities |
| `game/src/duelEngine.js` | Pure rules: lanes, shared Heat, combos, rounds, damage |
| `game/src/rivalCaptainsAi.js` | 3 captains, move scoring, honest intent telegraph |
| `game/src/cardPainter.js` | Card faces/backs, house glyphs, captain portraits |
| `game/src/tableRenderer.js` | Candle-lit table, HUD, title/round/result screens |
| `game/src/effectsAndSound.js` | Particles, popups, shake, procedural WebAudio |
| `game/src/inputControls.js` | Mouse + keyboard, hit-tests from renderer layout |
| `game/src/screenshotScenes.js` | Deterministic `?shot=` scenes for the dossier |
| `game/src/main.js` | Boot, loop, turn flow, animation scheduling |
| `tests/simulate-duels.mjs` | AI-vs-AI simulation of the exact browser engine |

Screenshots in `screenshots/` are real renders of the game's own code
(`?shot=cover|title|decision|result`, see `shots.json`): 1-cover is a round-4
climax table, then title, a decision moment, and the result ledger.

## License

MIT — see `LICENSE`. Original idea, names, art, and sound.
