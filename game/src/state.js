// state.js — one battle of THORNWARD: units, turn, phase, log, morale,
// the two Dawn Braziers, and the seeded dice. Everything the renderers
// and the AI read lives here.

import {
  BRAZIERS, CHAIN, CLASSES, DIFFICULTIES, MAP_ROWS, MORALE, OBJECTIVE,
  REINFORCEMENTS, ROSTER, SURGE,
} from './config.js';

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
    morale: spec.boss ? MORALE.startBoss : foe ? MORALE.startFoe : MORALE.startHero,
    enraged: false,
    acted: false, moved: false, movedTiles: 0, cooldown: 0, braced: 0,
    flash: 0, dead: false, deathT: 0, lungeX: 0, lungeY: 0,
  };
}

// The word the HUD and log use for a unit's nerve right now.
export function moraleStatus(unit) {
  if (unit.side === 'enemy' && unit.morale <= MORALE.routAt) return 'Routed';
  if (unit.morale <= MORALE.shakenAt) return 'Shaken';
  if (unit.morale >= MORALE.inspiredAt) return 'Inspired';
  return 'Steady';
}

// Shift one unit's morale, announcing the moment nerve breaks or catches
// fire. Returns the new status so callers can react (floaters, banners).
export function shiftMorale(state, unit, delta, why) {
  if (unit.dead || delta === 0) return moraleStatus(unit);
  const before = moraleStatus(unit);
  unit.morale = Math.max(0, Math.min(100, unit.morale + delta));
  const after = moraleStatus(unit);
  if (after !== before) {
    if (after === 'Routed') {
      say(state, unit.name + ' breaks and routs' + (why ? ' — ' + why : '') + '!');
      state.floaters.push({
        x: unit.x, y: unit.y, text: 'ROUTED!', color: '#ff9a86', big: true, t: 0, life: 1.5,
      });
    } else if (after === 'Shaken') {
      say(state, unit.name + ' is Shaken' + (why ? ' (' + why + ')' : '') + ' — -1 ATK, -10 hit.');
      state.floaters.push({
        x: unit.x, y: unit.y, text: 'SHAKEN', color: '#c9b8e8', big: false, t: 0, life: 1.2,
      });
    } else if (after === 'Inspired') {
      say(state, unit.name + ' is Inspired' + (why ? ' (' + why + ')' : '') + ' — +1 ATK, +5 hit!');
      state.floaters.push({
        x: unit.x, y: unit.y, text: 'INSPIRED!', color: '#ffe9a8', big: false, t: 0, life: 1.2,
      });
    }
  }
  return after;
}

// Average nerve of a side, for the header readout.
export function sideMorale(state, side) {
  const units = living(state, side);
  if (!units.length) return 0;
  return Math.round(units.reduce((sum, u) => sum + u.morale, 0) / units.length);
}

// A visual effect burst (nova ring, mend sparkles, shield dome, volley
// rain, brazier flare). Rendered by render-units; aged by main's loop.
export function addEffect(state, kind, x, y, opts) {
  const o = opts || {};
  state.effects.push({
    kind, x, y, t: o.t || 0, life: o.life || 0.9,
    color: o.color || '#ffb347', radius: o.radius || 1,
  });
}

export function createBattle(seed, difficulty) {
  const state = {
    seed, difficulty,
    rng: makeRng(seed),
    units: ROSTER.map((spec) => makeUnit(spec, difficulty)),
    braziers: BRAZIERS.map((b) => ({ id: b.id, name: b.name, x: b.x, y: b.y, lit: false })),
    turn: 1,
    phase: 'title', // title | player | enemy | won | lost
    reinforcementsArrived: false,
    log: [],
    floaters: [], // damage numbers, heals, misses
    projectiles: [],
    effects: [], // ability bursts, rings, sparkles
    banner: null, // { text, sub, t }
    shake: 0,
    // Chain: consecutive landed hits by one side this turn.
    chain: { side: null, count: 0 },
    // Ford surge: active for the whole round every SURGE.every turns.
    surge: { active: false, warned: false },
    stats: {
      kills: 0, losses: 0, damageDealt: 0, damageTaken: 0, heals: 0,
      braziersLit: 0, routs: 0, bestChain: 0, surges: 0,
    },
    objective: OBJECTIVE,
    time: 0,
    frozen: false,
  };
  say(state, 'Dawn at the Sunken Ford. Captain Vess holds the bridge.');
  say(state, 'Select a Thornwarden — blue tiles are moves, red are attacks.');
  say(state, 'Light both Dawn Braziers (◆) to steady the party and gain +1 ATK.');
  say(state, 'Chain your hits: every landed blow in a row adds damage. Mind the ford — it surges every 3rd turn.');
  return state;
}

// --- Chain attacks -----------------------------------------------------
// Bonus the NEXT landed hit by this side would carry (0 for the first).
export function chainBonus(state, side) {
  if (!state.chain || state.chain.side !== side) return 0;
  return Math.min(CHAIN.maxBonus, state.chain.count);
}

export function resetChain(state) {
  state.chain = { side: null, count: 0 };
}

// --- Ford surge ---------------------------------------------------------
export function surgeActive(state) {
  return !!(state.surge && state.surge.active);
}

// Turns until the next surge round starts (0 = surging now).
export function surgeIn(state) {
  if (surgeActive(state)) return 0;
  const rem = state.turn % SURGE.every;
  return rem === 0 ? SURGE.every : SURGE.every - rem;
}

function onFord(unit) {
  return MAP_ROWS[unit.y] && MAP_ROWS[unit.y][unit.x] === 'S';
}

// Called when a new player turn begins: raise (or drop) the river.
// On a surge turn the ford deepens for the whole round and anyone
// caught wading is battered by the current. Returns true if it surged.
export function updateSurge(state) {
  const shouldSurge = state.turn % SURGE.every === 0;
  if (shouldSurge && !state.surge.active) {
    state.surge.active = true;
    state.stats.surges += 1;
    state.banner = {
      text: 'FORD SURGE!', sub: 'The river rises — the ford costs 4, waders are exposed (-25 evade)!', t: 2.2,
    };
    say(state, 'FORD SURGE! The current rises: ford cost 4, -25 evade in the water.');
    for (const unit of living(state)) {
      if (!onFord(unit)) continue;
      unit.hp = Math.max(1, unit.hp - SURGE.biteDamage);
      unit.flash = 0.35;
      state.floaters.push({
        x: unit.x, y: unit.y, text: 'SURGE -' + SURGE.biteDamage,
        color: '#8cdcff', big: true, t: 0, life: 1.5,
      });
      addEffect(state, 'splash', unit.x, unit.y, { color: '#8cdcff', life: 1.0, radius: 1.3 });
      say(state, 'The surge batters ' + unit.name + ' in the ford (-' + SURGE.biteDamage + ' HP)!');
      shiftMorale(state, unit, SURGE.biteMorale, 'the rising ford');
    }
    return true;
  }
  if (!shouldSurge) state.surge.active = false;
  return false;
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

// If a Thornwarden stands on a cold brazier, it catches: the party
// steadies and mends, the bandits flinch, and the second flame brings
// Dawnlight (+1 ATK for every Thornwarden for the rest of the battle).
// Returns the brazier just lit, or null.
export function checkBraziers(state) {
  for (const brazier of state.braziers) {
    if (brazier.lit) continue;
    const lighter = living(state, 'player').find((u) => u.x === brazier.x && u.y === brazier.y);
    if (!lighter) continue;
    brazier.lit = true;
    state.stats.braziersLit += 1;
    addEffect(state, 'flare', brazier.x, brazier.y, { color: '#ffd166', life: 1.4, radius: 1.6 });
    state.floaters.push({
      x: brazier.x, y: brazier.y, text: 'BRAZIER LIT!', color: '#ffd166', big: true, t: 0, life: 1.6,
    });
    say(state, lighter.name + ' lights the ' + brazier.name + ' — dawnfire steadies the Thornwardens!');
    for (const hero of living(state, 'player')) {
      shiftMorale(state, hero, 12, 'brazier light');
      if (hero.hp < hero.maxHp) {
        const restored = Math.min(4, hero.maxHp - hero.hp);
        hero.hp += restored;
        state.stats.heals += restored;
      }
    }
    for (const foe of living(state, 'enemy')) shiftMorale(state, foe, -8, 'the braziers burn');
    if (state.stats.braziersLit >= state.braziers.length) {
      for (const hero of living(state, 'player')) hero.atk += 1;
      state.banner = {
        text: 'DAWNLIGHT', sub: 'Both braziers burn — every Thornwarden gains +1 ATK!', t: 2.2,
      };
      say(state, 'Both Dawn Braziers burn: Dawnlight! Every Thornwarden +1 ATK.');
    }
    return brazier;
  }
  return null;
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
  const score = 100 - (state.turn - 6) * 4 - state.stats.losses * 18
    + state.stats.braziersLit * 5 + state.stats.routs * 2;
  if (score >= 92) return 'S';
  if (score >= 78) return 'A';
  if (score >= 60) return 'B';
  return 'C';
}
