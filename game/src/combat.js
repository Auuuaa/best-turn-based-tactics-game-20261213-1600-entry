// combat.js — the forecast and the blow. Every attack is previewed before
// it lands: damage, hit chance, crit, flanking, morale, and whether the
// defender strikes back. When a shot misses, the log says why (woods,
// hill, fort, ford). Kills and crits shake nerve; Vess enrages at half
// health; bandits whose morale collapses rout off the field.

import { groundAt, terrainAt, terrainChar } from './pathfinding.js';
import { inWeaponRange, manhattan } from './pathfinding.js';
import {
  addEffect, chainBonus, living, moraleStatus, resetChain, say, shiftMorale,
  surgeActive,
} from './state.js';

function magicClass(unit) {
  return unit.cls === 'mage' || unit.cls === 'hexer';
}

// Morale bends the arm: Inspired +1 ATK / +5 hit, Shaken -1 / -10,
// Routed bandits barely fight back at all.
export function moraleAtk(unit) {
  const status = moraleStatus(unit);
  if (status === 'Inspired') return 1;
  if (status === 'Shaken') return -1;
  if (status === 'Routed') return -3;
  return 0;
}

export function moraleHit(unit) {
  const status = moraleStatus(unit);
  if (status === 'Inspired') return 5;
  if (status === 'Shaken') return -10;
  if (status === 'Routed') return -25;
  return 0;
}

// Flanking: every other ally of the attacker standing beside the defender
// pins him — +1 damage and +5 hit each, capped at two. Positioning pays.
export function flankers(state, attacker, defender) {
  return living(state, attacker.side).filter((u) =>
    u.id !== attacker.id && manhattan(u.x, u.y, defender.x, defender.y) === 1).length;
}

// Attack power from a given tile: hills help shooters, a lancer who built
// up speed hits like a falling gate, nerve adds or subtracts its share.
export function attackPower(unit, fromX, fromY) {
  let atk = unit.atk + moraleAtk(unit);
  if (unit.ranged && terrainChar(fromX, fromY) === 'H') atk += 1;
  if (unit.cls === 'lancer' && unit.movedTiles >= 3) atk += 3;
  return atk;
}

export function previewAttack(state, attacker, defender, fromX, fromY) {
  const fx = fromX === undefined ? attacker.x : fromX;
  const fy = fromY === undefined ? attacker.y : fromY;
  const ground = groundAt(state, defender.x, defender.y);
  const rawDef = defender.def + ground.def + (defender.braced > 0 ? 4 : 0);
  const effectiveDef = magicClass(attacker) ? Math.floor(rawDef / 2) : rawDef;
  const flank = Math.min(2, flankers(state, attacker, defender));
  // Chain momentum: consecutive landed hits this turn hit harder.
  const chain = chainBonus(state, attacker.side);
  const damage = Math.max(1, attackPower(attacker, fx, fy) + flank + chain - effectiveDef);
  const evade = ground.evade + (defender.braced > 0 ? 20 : 0);
  const hit = Math.max(35, Math.min(100,
    attacker.hit + moraleHit(attacker) + flank * 5 - evade));
  const counter = !defender.dead && defender.hp > damage &&
    moraleStatus(defender) !== 'Routed' &&
    inWeaponRange(defender, defender.x, defender.y, fx, fy);
  let counterDamage = 0;
  let counterHit = 0;
  if (counter) {
    const atkGround = terrainAt(fx, fy);
    const cDef = attacker.def + atkGround.def + (attacker.braced > 0 ? 4 : 0);
    const cEff = magicClass(defender) ? Math.floor(cDef / 2) : cDef;
    counterDamage = Math.max(1, attackPower(defender, defender.x, defender.y) - cEff);
    counterHit = Math.max(35, Math.min(100,
      defender.hit + moraleHit(defender) - atkGround.evade));
  }
  const notes = [];
  if (defender.braced > 0) notes.push(defender.name + ' is braced behind Shieldwall (-20 hit)');
  else if (evade > 0) notes.push(defender.name + ' has ' + ground.name + ' cover (-' + evade + ' hit)');
  else if (evade < 0) notes.push(defender.name + ' is exposed in the ford (+' + (-evade) + ' hit)');
  if (flank > 0) notes.push('FLANKED x' + flank + ' (+' + flank + ' dmg)');
  if (chain > 0) notes.push('CHAIN x' + (state.chain.count + 1) + ' (+' + chain + ' dmg)');
  if (surgeActive(state) && terrainChar(defender.x, defender.y) === 'S') {
    notes.push('FORD SURGE: exposed (+25 hit)');
  }
  const atkStatus = moraleStatus(attacker);
  if (atkStatus !== 'Steady') {
    notes.push(attacker.name + ' is ' + atkStatus + ' (' +
      (moraleAtk(attacker) >= 0 ? '+' : '') + moraleAtk(attacker) + ' ATK)');
  }
  return {
    damage, hit, crit: attacker.crit, lethal: damage >= defender.hp,
    counter, counterDamage, counterHit, flank, chain,
    groundName: ground.name, evade,
    why: notes.length ? notes.join(' · ') : 'No cover — a clean shot.',
  };
}

export function addFloater(state, x, y, text, color, big) {
  state.floaters.push({ x, y, text, color, big: !!big, t: 0, life: big ? 1.6 : 1.15 });
}

// Captain Vess does not go quietly: at half health she snaps — faster,
// harder, wreathed in toll-fire, and done holding her fort.
function checkEnrage(state, unit) {
  if (!unit.boss || unit.enraged || unit.dead) return;
  if (unit.hp > unit.maxHp / 2) return;
  unit.enraged = true;
  unit.atk += 2;
  unit.move += 1;
  unit.morale = 100;
  addEffect(state, 'flare', unit.x, unit.y, { color: '#ff6a3a', life: 1.5, radius: 1.8 });
  addFloater(state, unit.x, unit.y, 'VESS ENRAGES!', '#ff8a5a', true);
  state.banner = {
    text: 'VESS ENRAGES', sub: 'Bloodied, Captain Vess snaps — +2 ATK, +1 move. Finish her fast!', t: 2.2,
  };
  say(state, 'Captain Vess enrages at half health: +2 ATK, +1 move!');
}

// Resolve one strike. Returns an event the animator and the log both use.
export function strike(state, attacker, defender, opts) {
  const options = opts || {};
  const scale = options.scale === undefined ? 1 : options.scale;
  const preview = previewAttack(state, attacker, defender);
  const chainEligible = options.chain !== false;
  const roll = state.rng() * 100;
  if (roll >= preview.hit) {
    addFloater(state, defender.x, defender.y, 'MISS', '#cfd8e3', true);
    say(state, attacker.name + ' misses ' + defender.name + ' — ' + preview.why);
    shiftMorale(state, attacker, -3, 'a wasted blow');
    // A miss snaps the chain: momentum dies with the wasted blow.
    if (chainEligible && state.chain.side === attacker.side && state.chain.count > 0) {
      say(state, 'The chain breaks at x' + state.chain.count + '!');
      addFloater(state, attacker.x, attacker.y, 'CHAIN BROKEN', '#c9b8e8');
      resetChain(state);
    }
    return { hit: false, damage: 0, killed: false, preview };
  }
  const crit = state.rng() * 100 < preview.crit;
  // Counterattacks (chain:false) never spend or earn chain bonus.
  const baseDamage = chainEligible ? preview.damage : Math.max(1, preview.damage - preview.chain);
  let damage = Math.max(1, Math.round(baseDamage * scale));
  if (crit) damage = Math.round(damage * 1.5);
  defender.hp = Math.max(0, defender.hp - damage);
  defender.flash = 0.35;
  if (attacker.side === 'player') state.stats.damageDealt += damage;
  else state.stats.damageTaken += damage;
  addFloater(state, defender.x, defender.y, (crit ? 'CRIT ' : '') + '-' + damage,
    crit ? '#ffd166' : defender.side === 'player' ? '#ff8a7a' : '#ffe9a8', true);
  // Melee lands as a slash arc, ranged as an impact burst — either way
  // the blow reads across the whole board.
  addEffect(state, attacker.ranged ? (crit ? 'burst' : 'hit') : 'slash',
    defender.x, defender.y,
    { color: crit ? '#ffd166' : '#fff3c4', life: crit ? 0.85 : 0.6, radius: crit ? 1.45 : 1.1 });
  // Chain: this landed hit feeds the next one.
  if (chainEligible) {
    if (state.chain.side !== attacker.side) state.chain = { side: attacker.side, count: 0 };
    state.chain.count += 1;
    if (attacker.side === 'player') {
      state.stats.bestChain = Math.max(state.stats.bestChain, state.chain.count);
    }
    if (state.chain.count >= 2) {
      const bonus = chainBonus(state, attacker.side);
      state.floaters.push({
        x: attacker.x, y: attacker.y, text: '⚔ CHAIN x' + state.chain.count +
          (bonus > 0 ? '  next +' + bonus : ''),
        color: attacker.side === 'player' ? '#ffd166' : '#ff9a86',
        big: state.chain.count >= 3, t: 0, life: 1.4,
      });
      say(state, 'Chain x' + state.chain.count + '! ' +
        (attacker.side === 'player' ? 'Thornwardens' : 'Bandits') +
        ' hit +' + bonus + ' harder while it lasts.');
    }
  }
  let killed = false;
  if (defender.hp <= 0 && !defender.dead) {
    defender.dead = true;
    defender.deathT = 0;
    killed = true;
    if (defender.side === 'enemy') state.stats.kills += 1;
    else state.stats.losses += 1;
    addFloater(state, defender.x, defender.y, 'FALLEN', '#ffffff', true);
    say(state, defender.name + ' (' + defender.title + ') falls to ' + attacker.name + '!');
    // A death moves every heart on the field: killers surge, witnesses
    // of their own side's fall lose nerve — bandits can rout from it.
    shiftMorale(state, attacker, 10, 'a kill');
    for (const ally of living(state, attacker.side)) {
      if (ally.id !== attacker.id) shiftMorale(state, ally, 5, defender.name + ' fell');
    }
    for (const witness of living(state, defender.side)) {
      const before = moraleStatus(witness);
      shiftMorale(state, witness, witness.boss ? -4 : -14, defender.name + ' fell');
      if (before !== 'Routed' && moraleStatus(witness) === 'Routed') state.stats.routs += 1;
    }
  } else {
    say(state, attacker.name + ' hits ' + defender.name + ' for ' + damage +
      (crit ? ' — a critical blow!' : '') + ' (' + defender.hp + '/' + defender.maxHp + ' HP)');
    if (crit) {
      const before = moraleStatus(defender);
      shiftMorale(state, defender, -12, 'a critical blow');
      if (before !== 'Routed' && moraleStatus(defender) === 'Routed') state.stats.routs += 1;
      shiftMorale(state, attacker, 6, 'a critical blow');
    } else if (damage >= defender.maxHp * 0.4) {
      shiftMorale(state, defender, -7, 'a heavy wound');
    }
    checkEnrage(state, defender);
  }
  return { hit: true, damage, crit, killed, preview };
}

export function healUnit(state, healer, target, amount) {
  const restored = Math.min(amount, target.maxHp - target.hp);
  target.hp += restored;
  state.stats.heals += restored;
  addFloater(state, target.x, target.y, '+' + restored, '#8ef0a8', true);
  addEffect(state, 'mend', target.x, target.y, { color: '#8ef0a8', life: 1.0, radius: 1.1 });
  say(state, healer.name + ' mends ' + target.name + ' for ' + restored + ' HP.');
  shiftMorale(state, target, 8, 'mended');
  return restored;
}
