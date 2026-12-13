// state.js — one battle of THORNWARD: units, turn, phase, log, and the
// seeded dice. Everything the renderers and the AI read lives here.

import { CLASSES, DIFFICULTIES, OBJECTIVE, REINFORCEMENTS, ROSTER } from './config.js';

// Small deterministic PRNG so a seed always fights the same battle.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeUnit(spec, difficulty) {
  const base = CLASSES[spec.cls];
  const foe = spec.side === 'enemy';
  const hpScale = foe ? DIFFICULTIES[difficulty].enemyHp : 1;
  const maxHp = Math.max(8, Math.round(base.hp * hpScale));
  return {
    id: spec.id, side: spec.side, cls: spec.cls, name: spec.name,
    title: base.title, boss: !!spec.boss,
    x: spec.x, y: spec.y, px: spec.x, py: spec.y, // px/py: drawn position
    maxHp, hp: maxHp,
    atk: base.atk + (foe ? DIFFICULTIES[difficulty].enemyAtk : 0),
    def: base.def, move: base.move, speed: base.speed,
    rangeMin: base.rangeMin, rangeMax: base.rangeMax,
    hit: base.hit, crit: base.crit, ranged: base.ranged,
    weapon: base.weapon, ability: base.ability, abilityNote: base.abilityNote,
    blurb: base.blurb,
    acted: false, moved: false, movedTiles: 0, cooldown: 0, braced: 0,
    flash: 0, dead: false, deathT: 0, lungeX: 0, lungeY: 0,
  };
}

export function createBattle(seed, difficulty) {
  const state = {
    seed, difficulty,
    rng: makeRng(seed),
    units: ROSTER.map((spec) => makeUnit(spec, difficulty)),
    turn: 1,
    phase: 'title', // title | player | enemy | won | lost
    reinforcementsArrived: false,
    log: [],
    floaters: [], // damage numbers, heals, misses
    projectiles: [],
    banner: null, // { text, sub, t }
    shake: 0,
    stats: { kills: 0, losses: 0, damageDealt: 0, damageTaken: 0, heals: 0 },
    objective: OBJECTIVE,
    time: 0,
    frozen: false,
  };
  say(state, 'Dawn at the Sunken Ford. Captain Vess holds the bridge.');
  say(state, 'Select a Thornwarden — blue tiles are moves, red are attacks.');
  return state;
}

export function say(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function unitAt(state, x, y) {
  return state.units.find((u) => !u.dead && u.x === x && u.y === y) || null;
}

export function living(state, side) {
  return state.units.filter((u) => !u.dead && (!side || u.side === side));
}

export function byId(state, id) {
  return state.units.find((u) => u.id === id) || null;
}

// Initiative order for the turn-order bar: fastest first, both sides mixed,
// so the player can see exactly who is still to act this round.
export function turnOrder(state) {
  return living(state).slice().sort((a, b) =>
    b.speed - a.speed || (a.side === b.side ? a.name.localeCompare(b.name) : a.side === 'player' ? -1 : 1));
}

export function spawnReinforcements(state) {
  for (const spec of REINFORCEMENTS) {
    if (!unitAt(state, spec.x, spec.y)) state.units.push(makeUnit(spec, state.difficulty));
  }
  state.reinforcementsArrived = true;
  state.banner = { text: 'REINFORCEMENTS', sub: 'Vess whistles up the toll-road reserve!', t: 2.2 };
  say(state, 'Horns on the toll road — three more bandits arrive from the east!');
}

// Win/lose is checked after every blow: the map always ends.
export function checkBattleEnd(state) {
  if (state.phase === 'won' || state.phase === 'lost') return state.phase;
  if (living(state, 'player').length === 0) {
    state.phase = 'lost';
    state.banner = { text: 'THE FORD FALLS', sub: 'No Thornwarden stands. Vess keeps her toll.', t: 99 };
    say(state, 'The last Thornwarden falls. The ford is lost.');
    return 'lost';
  }
  if (living(state, 'enemy').length === 0 && state.reinforcementsArrived) {
    state.phase = 'won';
    state.banner = { text: 'THE FORD IS FREE', sub: 'Captain Vess is beaten and the crossing is yours.', t: 99 };
    say(state, 'Silence on the bridge. The Sunken Ford is free again.');
    return 'won';
  }
  return null;
}

export function battleRating(state) {
  if (state.phase !== 'won') return '—';
  const score = 100 - (state.turn - 6) * 4 - state.stats.losses * 18;
  if (score >= 92) return 'S';
  if (score >= 78) return 'A';
  if (score >= 60) return 'B';
  return 'C';
}
