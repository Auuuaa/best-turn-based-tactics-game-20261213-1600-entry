// config.js — THORNWARD: the board, the terrain, and every unit class.
// One map, the Sunken Ford: a river split by a stone bridge and a shallow
// ford, woods and hills on both banks, and a ruined watch-fort in the east
// where Captain Vess holds the crossing. Terrain is the plan.

export const COLS = 12;
export const ROWS = 8;
export const TILE = 60;
export const BOARD_X = 20;
export const BOARD_Y = 72;
export const VIEW_W = 1280;
export const VIEW_H = 720;

// . plain   F forest   H hill   W river   B bridge   S shallow ford
// R road    T ruined fort        M crags (impassable)
export const MAP_ROWS = [
  '..FF..W..HH.',
  '.F....W.F.M.',
  '...HH.W...F.',
  '.RRRRRBRRT..',
  '..F...S..F..',
  '.H..F.W..HH.',
  '...F..W.F...',
  '.FF...W...F.',
];

export const TERRAIN = {
  '.': { name: 'Meadow', cost: 1, def: 0, evade: 0, pass: true, note: 'Open ground.' },
  F: { name: 'Thornwood', cost: 2, def: 2, evade: 20, pass: true, note: '+2 DEF, +20 evade. Slow going.' },
  H: { name: 'Hill', cost: 2, def: 1, evade: 10, pass: true, note: '+1 DEF, +10 evade. Archers & mages: +1 range, +1 ATK.' },
  W: { name: 'River', cost: 99, def: 0, evade: 0, pass: false, note: 'Too deep to cross. Use the bridge or the ford.' },
  B: { name: 'Stone Bridge', cost: 1, def: 0, evade: 0, pass: true, note: 'The fast crossing — and a killing ground.' },
  S: { name: 'Shallow Ford', cost: 2, def: 0, evade: -10, pass: true, note: 'Wading: slow, -10 evade. On surge turns (every 3rd) cost 4, -25 evade, and the current bites.' },
  R: { name: 'Old Road', cost: 1, def: 0, evade: 0, pass: true, note: 'Firm footing, no cover.' },
  T: { name: 'Ruined Fort', cost: 1, def: 3, evade: 15, pass: true, note: '+3 DEF, +15 evade, heals 4 HP each dawn.' },
  M: { name: 'Crags', cost: 99, def: 0, evade: 0, pass: false, note: 'Sheer rock. Nobody crosses here.' },
};

// Every class is a different silhouette and a different job: the knight is a
// wall, the archer deletes from the hill, the mage splashes packed ranks,
// the cleric keeps the line alive, the lancer punishes anyone who strays.
export const CLASSES = {
  knight: {
    title: 'Thorn Knight', hp: 30, atk: 10, def: 5, move: 4, rangeMin: 1, rangeMax: 1,
    speed: 5, hit: 92, crit: 8, weapon: 'Thornblade', ranged: false,
    ability: 'Shieldwall', abilityNote: 'Brace: +4 DEF and +20 evade until your next turn.',
    blurb: 'A wall with a sword. Holds the bridge alone.',
  },
  archer: {
    title: 'Ford Archer', hp: 20, atk: 9, def: 2, move: 4, rangeMin: 2, rangeMax: 3,
    speed: 8, hit: 88, crit: 15, weapon: 'Yew Longbow', ranged: true,
    ability: 'Volley', abilityNote: 'Rain arrows on a tile and its neighbours at 70% damage.',
    blurb: 'Deadly from a hill, helpless up close.',
  },
  mage: {
    title: 'Ember Mage', hp: 18, atk: 11, def: 1, move: 3, rangeMin: 1, rangeMax: 2,
    speed: 6, hit: 90, crit: 10, weapon: 'Ember Staff', ranged: true,
    ability: 'Ember Nova', abilityNote: 'Blast a foe; neighbours take half the damage.',
    blurb: 'Ignores half of enemy DEF. Punishes packed ranks.',
  },
  cleric: {
    title: 'Dawn Cleric', hp: 21, atk: 6, def: 2, move: 4, rangeMin: 1, rangeMax: 2,
    speed: 7, hit: 90, crit: 5, weapon: 'Dawn Mace', ranged: true,
    ability: 'Mend', abilityNote: 'Restore 12 HP to an ally within 2 tiles.',
    blurb: 'Her mace stings; her prayers win battles.',
  },
  lancer: {
    title: 'Mire Lancer', hp: 24, atk: 9, def: 3, move: 6, rangeMin: 1, rangeMax: 1,
    speed: 9, hit: 90, crit: 12, weapon: 'Ash Lance', ranged: false,
    ability: 'Charge', abilityNote: 'Passive: +3 ATK after moving 3+ tiles. Strike: a full-power blow.',
    blurb: 'Six tiles of trouble. Never let her build speed.',
  },
  brute: {
    title: 'Ford Brute', hp: 32, atk: 11, def: 3, move: 3, rangeMin: 1, rangeMax: 1,
    speed: 4, hit: 86, crit: 8, weapon: 'Gate Maul', ranged: false,
    ability: '—', abilityNote: '', blurb: 'Slow, enormous, and standing on your bridge.',
  },
  skirmisher: {
    title: 'Reed Skirmisher', hp: 19, atk: 8, def: 1, move: 5, rangeMin: 2, rangeMax: 3,
    speed: 9, hit: 87, crit: 12, weapon: 'Reed Bow', ranged: true,
    ability: '—', abilityNote: '', blurb: 'Shoots from the reeds, gone before you answer.',
  },
  hexer: {
    title: 'Bog Hexer', hp: 18, atk: 10, def: 1, move: 3, rangeMin: 1, rangeMax: 2,
    speed: 6, hit: 89, crit: 10, weapon: 'Bog Hex', ranged: true,
    ability: '—', abilityNote: '', blurb: 'Her hexes ignore half your DEF, like your mage.',
  },
  wolf: {
    title: 'Ash Wolf', hp: 16, atk: 8, def: 1, move: 6, rangeMin: 1, rangeMax: 1,
    speed: 10, hit: 92, crit: 15, weapon: 'Fangs', ranged: false,
    ability: '—', abilityNote: '', blurb: 'Fastest thing on the field. Hunts the wounded.',
  },
  spearman: {
    title: 'Toll Spearman', hp: 24, atk: 9, def: 4, move: 4, rangeMin: 1, rangeMax: 1,
    speed: 6, hit: 90, crit: 8, weapon: 'Toll Pike', ranged: false,
    ability: '—', abilityNote: '', blurb: 'Paid to hold ground, and good at it.',
  },
  captain: {
    title: 'Captain Vess', hp: 38, atk: 12, def: 5, move: 4, rangeMin: 1, rangeMax: 1,
    speed: 7, hit: 93, crit: 12, weapon: 'Vessbrand', ranged: false,
    ability: 'Enrage', abilityNote: 'At half health Vess enrages: +2 ATK, +1 move, and she stops holding back.',
    blurb: 'Took the ford, burned the tollhouse. End her — before she snaps.',
  },
};

// The Thornwardens (west bank) and the toll-bandits (east bank + fort).
export const ROSTER = [
  { id: 'p-knight', side: 'player', cls: 'knight', name: 'Bram', x: 1, y: 3 },
  { id: 'p-archer', side: 'player', cls: 'archer', name: 'Wren', x: 0, y: 2 },
  { id: 'p-mage', side: 'player', cls: 'mage', name: 'Solace', x: 1, y: 5 },
  { id: 'p-cleric', side: 'player', cls: 'cleric', name: 'Odile', x: 0, y: 4 },
  { id: 'p-lancer', side: 'player', cls: 'lancer', name: 'Tamsin', x: 2, y: 6 },
  { id: 'e-brute', side: 'enemy', cls: 'brute', name: 'Hogg', x: 7, y: 3 },
  { id: 'e-skirm', side: 'enemy', cls: 'skirmisher', name: 'Pell', x: 8, y: 1 },
  { id: 'e-hexer', side: 'enemy', cls: 'hexer', name: 'Mother Silt', x: 9, y: 5 },
  { id: 'e-wolf', side: 'enemy', cls: 'wolf', name: 'Cinder', x: 8, y: 6 },
  { id: 'e-spear', side: 'enemy', cls: 'spearman', name: 'Rook', x: 7, y: 4 },
  { id: 'e-captain', side: 'enemy', cls: 'captain', name: 'Captain Vess', x: 10, y: 3, boss: true },
];

// When the bandits are thinned out, Vess whistles up the toll-road reserve.
export const REINFORCEMENTS = [
  { id: 'e-wolf2', side: 'enemy', cls: 'wolf', name: 'Ember', x: 11, y: 1 },
  { id: 'e-spear2', side: 'enemy', cls: 'spearman', name: 'Dace', x: 11, y: 4 },
  { id: 'e-skirm2', side: 'enemy', cls: 'skirmisher', name: 'Fenn', x: 11, y: 6 },
];

export const DIFFICULTIES = {
  story: { label: 'Story', enemyHp: 0.8, enemyAtk: -2, note: 'A gentler ford. Learn the ground.' },
  standard: { label: 'Standard', enemyHp: 1, enemyAtk: 0, note: 'The battle as intended.' },
  hard: { label: 'Hard', enemyHp: 1.2, enemyAtk: 2, note: 'Vess brought her best. Good luck.' },
};

export const OBJECTIVE = 'Defeat Captain Vess and her toll-bandits. Hold the ford.';

// Secondary objective: two cold Dawn Braziers flank the crossing — one on
// the west hill, one on the east rise above the fort road. A Thornwarden
// who ends a move on a brazier lights it: the whole party steadies
// (+morale, mended), and with both lit the dawn itself fights for you
// (+1 ATK for every Thornwarden, and a better battle rating).
export const BRAZIERS = [
  { id: 'brazier-west', name: 'West Brazier', x: 4, y: 2 },
  { id: 'brazier-east', name: 'East Brazier', x: 9, y: 2 },
];

// Morale runs 0–100 and bends every blow: Inspired (85+) hits harder and
// truer, Shaken (35 or less) falters, and a bandit at 15 or less Routs —
// he breaks and runs east instead of fighting. Heroes never rout.
// Chain attacks: consecutive landed hits by one side in a single turn
// build a chain — the 2nd hit +1 damage, 3rd +2, up to +4. A miss
// breaks the chain. Counterattacks never build it. Momentum is a weapon.
export const CHAIN = { maxBonus: 4 };

// Ford surge: every 3rd turn the river rises for the whole round. The
// ford costs 4 to enter, anyone wading is at -25 evade, and units
// caught standing in it when the surge hits take 3 damage and lose
// nerve. The header warns you the turn before — cross early or wait.
export const SURGE = { every: 3, fordCost: 4, fordEvade: -25, biteDamage: 3, biteMorale: -6 };

export const MORALE = {
  startHero: 75,
  startFoe: 70,
  startBoss: 100,
  inspiredAt: 85,
  shakenAt: 35,
  routAt: 15,
};
