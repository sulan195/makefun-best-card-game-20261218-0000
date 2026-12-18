// The 48-card catalogue of Cinder Court: four houses of twelve named cards each.
// Every house holds ranks 1-9 plus three court cards (power 7-9) with a named ability.
// Houses beat each other in a cycle: Ember burns Thorn, Thorn roots Gilt, Gilt dams Tide,
// Tide quenches Ember. Colour AND shape tell the houses apart, never text alone.

export const HOUSES = {
  ember: {
    id: 'ember', name: 'Ember', glyph: 'flame', beats: 'thorn',
    deep: '#4a1206', mid: '#a83208', bright: '#ff7a26', pale: '#ffd9a8', ink: '#fff3e2',
    motto: 'Feed the pool, then spend it first.',
  },
  tide: {
    id: 'tide', name: 'Tide', glyph: 'wave', beats: 'ember',
    deep: '#06283d', mid: '#0d5f86', bright: '#2fb6e8', pale: '#c4ecff', ink: '#eaf8ff',
    motto: 'What the fire takes, the water returns.',
  },
  thorn: {
    id: 'thorn', name: 'Thorn', glyph: 'leaf', beats: 'gilt',
    deep: '#0d2b12', mid: '#2c6e2e', bright: '#7ed957', pale: '#e2ffc9', ink: '#f2ffe8',
    motto: 'Roots remember every debt.',
  },
  gilt: {
    id: 'gilt', name: 'Gilt', glyph: 'star', beats: 'tide',
    deep: '#3a2a04', mid: '#9a7410', bright: '#ffc93c', pale: '#fff0bd', ink: '#fffbe8',
    motto: 'Every coin is a small, patient knife.',
  },
};

export const HOUSE_IDS = ['ember', 'tide', 'thorn', 'gilt'];

// Rank names shared by all houses; the house prefix makes each of the 36 cards its own name.
const RANK_TITLES = [
  'Spark', 'Emberling', 'Cinder Fox', 'Ash Runner', 'Coal Knight',
  'Forge Herald', 'Pyre Dancer', 'Magma Hound', 'Crown of Coals',
];
const HOUSE_RANK_NAMES = {
  ember: RANK_TITLES,
  tide: ['Droplet', 'Puddle Imp', 'Reef Fox', 'Foam Runner', 'Wave Knight',
    'Tide Herald', 'Surf Dancer', 'Kelp Hound', 'Crown of Pearls'],
  thorn: ['Seedling', 'Sprout Imp', 'Briar Fox', 'Root Runner', 'Thorn Knight',
    'Grove Herald', 'Petal Dancer', 'Moss Hound', 'Crown of Antlers'],
  gilt: ['Copper Bit', 'Coin Imp', 'Vault Fox', 'Ledger Runner', 'Mint Knight',
    'Tithe Herald', 'Vault Dancer', 'Bullion Hound', 'Crown of Sovereigns'],
};

// The twelve court cards: a named character, a power, and one readable ability each.
// Ability kinds are resolved by duelEngine.applyCourtAbility.
const COURTS = {
  ember: [
    { name: 'Sister Pyra', power: 7, ability: 'stoke', text: 'Stoke: gain 3 Heat.' },
    { name: 'Captain Cindervane', power: 8, ability: 'burn', text: 'Burn: destroy the weakest rival card here.' },
    { name: 'The Ashen Queen', power: 9, ability: 'wildfire', text: 'Wildfire: +2 power for every Ember card here.' },
  ],
  tide: [
    { name: 'Brother Brine', power: 7, ability: 'draw', text: 'Undertow: draw a card.' },
    { name: 'Captain Saltmere', power: 8, ability: 'freeze', text: 'Freeze: rival lane loses 3 power.' },
    { name: 'The Drowned King', power: 9, ability: 'heal', text: 'Second Breath: restore 4 life.' },
  ],
  thorn: [
    { name: 'Sister Briar', power: 7, ability: 'shield', text: 'Barkshield: this lane cannot be burned, +2.' },
    { name: 'Captain Rootmaw', power: 8, ability: 'grow', text: 'Overgrow: +1 power per Thorn card you hold in play.' },
    { name: 'The Antlered Mother', power: 9, ability: 'revive', text: 'Regrowth: return your strongest fallen card here.' },
  ],
  gilt: [
    { name: 'Sister Ledger', power: 7, ability: 'stealHeat', text: 'Tithe: steal 2 Heat from the pool bonus.' },
    { name: 'Captain Sovereign', power: 8, ability: 'doubleBond', text: 'Charter: House Bonds here count double.' },
    { name: 'The Gilt Widow', power: 9, ability: 'jackpot', text: 'Jackpot: +1 power per Heat in the pool.' },
  ],
};

/** Build the full 48-card deck definition (fresh objects every call). */
export function buildDeck48() {
  const deck = [];
  for (const houseId of HOUSE_IDS) {
    const names = HOUSE_RANK_NAMES[houseId];
    for (let rank = 1; rank <= 9; rank += 1) {
      deck.push({
        id: `${houseId}-${rank}`, house: houseId, rank, power: rank,
        name: names[rank - 1], court: false, ability: null, text: '',
      });
    }
    for (const court of COURTS[houseId]) {
      deck.push({
        id: `${houseId}-court-${court.name.toLowerCase().replace(/[^a-z]+/g, '-')}`,
        house: houseId, rank: court.power + 3, power: court.power,
        name: court.name, court: true, ability: court.ability, text: court.text,
      });
    }
  }
  return deck;
}

/** Look up one card definition by id (used to stage screenshot scenes). */
export function cardById(id) {
  return buildDeck48().find((card) => card.id === id) || null;
}

export const CONTENT_COUNTS = {
  cards: 48, houses: 4, courts: 12, lanes: 3, captains: 3, rounds: 5, combos: 6,
};
