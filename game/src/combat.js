// combat.js — the forecast and the blow. Every attack is previewed before
// it lands: damage, hit chance, crit, and whether the defender strikes
// back. When a shot misses, the log says why (woods, hill, fort, ford).

import { terrainAt, terrainChar } from './pathfinding.js';
import { inWeaponRange } from './pathfinding.js';
import { say } from './state.js';

function magicClass(unit) {
  return unit.cls === 'mage' || unit.cls === 'hexer';
}

// Attack power from a given tile: hills help shooters, a lancer who built
// up speed hits like a falling gate.
export function attackPower(unit, fromX, fromY) {
  let atk = unit.atk;
  if (unit.ranged && terrainChar(fromX, fromY) === 'H') atk += 1;
  if (unit.cls === 'lancer' && unit.movedTiles >= 3) atk += 3;
  return atk;
}

export function previewAttack(state, attacker, defender, fromX, fromY) {
  const fx = fromX === undefined ? attacker.x : fromX;
  const fy = fromY === undefined ? attacker.y : fromY;
  const ground = terrainAt(defender.x, defender.y);
  const rawDef = defender.def + ground.def + (defender.braced > 0 ? 4 : 0);
  const effectiveDef = magicClass(attacker) ? Math.floor(rawDef / 2) : rawDef;
  const damage = Math.max(1, attackPower(attacker, fx, fy) - effectiveDef);
  const evade = ground.evade + (defender.braced > 0 ? 20 : 0);
  const hit = Math.max(35, Math.min(100, attacker.hit - evade));
  const counter = !defender.dead && defender.hp > damage &&
    inWeaponRange(defender, defender.x, defender.y, fx, fy);
  let counterDamage = 0;
  let counterHit = 0;
  if (counter) {
    const atkGround = terrainAt(fx, fy);
    const cDef = attacker.def + atkGround.def + (attacker.braced > 0 ? 4 : 0);
    const cEff = magicClass(defender) ? Math.floor(cDef / 2) : cDef;
    counterDamage = Math.max(1, attackPower(defender, defender.x, defender.y) - cEff);
    counterHit = Math.max(35, Math.min(100, defender.hit - atkGround.evade));
  }
  return {
    damage, hit, crit: attacker.crit, lethal: damage >= defender.hp,
    counter, counterDamage, counterHit,
    groundName: ground.name, evade,
    why: evade > 0 ? defender.name + ' has ' + ground.name + ' cover (-' + evade + ' hit)'
      : evade < 0 ? defender.name + ' is exposed in the ford (+' + (-evade) + ' hit)'
        : 'No cover — a clean shot.',
  };
}

export function addFloater(state, x, y, text, color, big) {
  state.floaters.push({ x, y, text, color, big: !!big, t: 0, life: big ? 1.5 : 1.1 });
}

// Resolve one strike. Returns an event the animator and the log both use.
export function strike(state, attacker, defender, opts) {
  const options = opts || {};
  const scale = options.scale === undefined ? 1 : options.scale;
  const preview = previewAttack(state, attacker, defender);
  const roll = state.rng() * 100;
  if (roll >= preview.hit) {
    addFloater(state, defender.x, defender.y, 'MISS', '#cfd8e3');
    say(state, attacker.name + ' misses ' + defender.name + ' — ' + preview.why);
    return { hit: false, damage: 0, killed: false, preview };
  }
  const crit = state.rng() * 100 < preview.crit;
  let damage = Math.max(1, Math.round(preview.damage * scale));
  if (crit) damage = Math.round(damage * 1.5);
  defender.hp = Math.max(0, defender.hp - damage);
  defender.flash = 0.35;
  if (attacker.side === 'player') state.stats.damageDealt += damage;
  else state.stats.damageTaken += damage;
  addFloater(state, defender.x, defender.y, (crit ? 'CRIT ' : '') + '-' + damage,
    crit ? '#ffd166' : defender.side === 'player' ? '#ff8a7a' : '#ffe9a8', crit);
  let killed = false;
  if (defender.hp <= 0 && !defender.dead) {
    defender.dead = true;
    defender.deathT = 0;
    killed = true;
    if (defender.side === 'enemy') state.stats.kills += 1;
    else state.stats.losses += 1;
    addFloater(state, defender.x, defender.y, 'FALLEN', '#ffffff', true);
    say(state, defender.name + ' (' + defender.title + ') falls to ' + attacker.name + '!');
  } else {
    say(state, attacker.name + ' hits ' + defender.name + ' for ' + damage +
      (crit ? ' — a critical blow!' : '') + ' (' + defender.hp + '/' + defender.maxHp + ' HP)');
  }
  return { hit: true, damage, crit, killed, preview };
}

export function healUnit(state, healer, target, amount) {
  const restored = Math.min(amount, target.maxHp - target.hp);
  target.hp += restored;
  state.stats.heals += restored;
  addFloater(state, target.x, target.y, '+' + restored, '#8ef0a8', true);
  say(state, healer.name + ' mends ' + target.name + ' for ' + restored + ' HP.');
  return restored;
}
