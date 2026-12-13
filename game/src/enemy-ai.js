// enemy-ai.js — how the toll-bandits think. Each foe weighs every tile it
// can reach against every Thornwarden it could strike from there: expected
// damage, a kill bonus, cover to stand in, and the danger of the tile
// itself. Wolves hunt the wounded; Captain Vess holds her fort until the
// player crosses the river or presses her.

import { previewAttack } from './combat.js';
import { attackTilesFrom, inWeaponRange, key, manhattan, reachableTiles, terrainAt } from './pathfinding.js';
import { living } from './state.js';

// Rough danger of standing on a tile: how much player damage could land
// there next turn. The AI avoids ending its move in a firing squad.
function dangerAt(state, x, y, foe) {
  let danger = 0;
  for (const hero of living(state, 'player')) {
    const reach = reachableTiles(state, hero);
    let canHit = false;
    for (const tile of reach.values()) {
      if (inWeaponRange(hero, tile.x, tile.y, x, y)) { canHit = true; break; }
    }
    if (canHit) {
      const ghost = Object.assign({}, foe, { x, y });
      const p = previewAttack(state, hero, ghost);
      danger += (p.damage * p.hit) / 100;
    }
  }
  return danger;
}

export function chooseEnemyAction(state, foe) {
  const heroes = living(state, 'player');
  if (!heroes.length) return null;
  const reach = reachableTiles(state, foe);
  const crossedRiver = heroes.some((h) => h.x >= 6);
  const holdFort = foe.boss && !crossedRiver && state.turn < 6;

  let best = null;
  for (const tile of reach.values()) {
    if (holdFort && manhattan(tile.x, tile.y, foe.x, foe.y) > 1) continue;
    const ground = terrainAt(tile.x, tile.y);
    const cover = ground.def * 1.6 + ground.evade * 0.06;
    const danger = dangerAt(state, tile.x, tile.y, foe) * 0.55;
    for (const hero of heroes) {
      if (!inWeaponRange(foe, tile.x, tile.y, hero.x, hero.y)) continue;
      const p = previewAttack(state, foe, hero, tile.x, tile.y);
      let score = (p.damage * p.hit) / 100 + cover - danger;
      if (p.lethal) score += 14;
      if (hero.hp <= hero.maxHp * 0.4) score += 3; // finish the wounded
      if (foe.cls === 'wolf') score += (1 - hero.hp / hero.maxHp) * 5;
      if (hero.cls === 'cleric' || hero.cls === 'mage') score += 2.2; // kill the support
      if (p.counter) score -= (p.counterDamage * p.counterHit) / 160;
      if (!best || score > best.score) {
        best = { score, moveTo: tile, target: hero, path: tile.path };
      }
    }
    // No shot from here: score the tile as an approach toward the fight.
    const nearest = Math.min.apply(null, heroes.map((h) => manhattan(tile.x, tile.y, h.x, h.y)));
    const approach = -nearest * 1.4 + cover - danger * 0.7 - tile.cost * 0.05;
    if (!best || approach > best.score) {
      if (!best || !best.target) best = { score: approach, moveTo: tile, target: null, path: tile.path };
    }
  }
  return best;
}

// Enemy turn order: fastest first, matching the turn-order bar.
export function enemyTurnQueue(state) {
  return living(state, 'enemy').slice().sort((a, b) => b.speed - a.speed);
}

export function attackableFrom(state, unit, x, y) {
  const tiles = new Set(attackTilesFrom(unit, x, y).map((t) => key(t.x, t.y)));
  return living(state, unit.side === 'player' ? 'enemy' : 'player')
    .filter((u) => tiles.has(key(u.x, u.y)));
}
