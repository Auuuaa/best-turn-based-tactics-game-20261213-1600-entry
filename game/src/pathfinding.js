// pathfinding.js — where a unit can go and what it can reach.
// Dijkstra over terrain costs for movement (woods and hills are slow, the
// river and crags are walls), Manhattan diamonds for weapon range.

import { COLS, MAP_ROWS, ROWS, SURGE, TERRAIN } from './config.js';
import { surgeActive, unitAt } from './state.js';

// Terrain with the river's mood applied: during a ford surge the
// shallow crossing deepens — dearer to enter, crueller to stand in.
export function groundAt(state, x, y) {
  const ground = terrainAt(x, y);
  if (terrainChar(x, y) === 'S' && surgeActive(state)) {
    return { ...ground, cost: SURGE.fordCost, evade: SURGE.fordEvade };
  }
  return ground;
}

export function inBounds(x, y) {
  return x >= 0 && y >= 0 && x < COLS && y < ROWS;
}

export function terrainChar(x, y) {
  return inBounds(x, y) ? MAP_ROWS[y][x] : 'M';
}

export function terrainAt(x, y) {
  return TERRAIN[terrainChar(x, y)];
}

export function key(x, y) {
  return x + ',' + y;
}

export function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

// All tiles a unit can end its move on, with the cheapest path to each.
// Allies can be passed through but not stopped on; enemies block outright.
export function reachableTiles(state, unit) {
  const best = new Map();
  const start = key(unit.x, unit.y);
  best.set(start, { x: unit.x, y: unit.y, cost: 0, path: [{ x: unit.x, y: unit.y }] });
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    const curBest = best.get(key(cur.x, cur.y));
    if (!curBest || cur.cost > curBest.cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const ground = groundAt(state, nx, ny);
      if (!ground.pass) continue;
      const occupant = unitAt(state, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + ground.cost;
      if (cost > unit.move) continue;
      const old = best.get(key(nx, ny));
      if (old && old.cost <= cost) continue;
      best.set(key(nx, ny), {
        x: nx, y: ny, cost,
        path: curBest.path.concat([{ x: nx, y: ny }]),
      });
      frontier.push({ x: nx, y: ny, cost });
    }
  }
  // Stopping on an ally is not allowed; the start tile stays (stay put).
  for (const [k, tile] of best) {
    const occupant = unitAt(state, tile.x, tile.y);
    if (occupant && occupant.id !== unit.id) best.delete(k);
  }
  return best;
}

// Weapon reach from a tile. Ranged units on a hill shoot one tile farther.
export function effectiveRangeMax(unit, fromX, fromY) {
  const onHill = terrainChar(fromX, fromY) === 'H';
  return unit.rangeMax + (unit.ranged && onHill ? 1 : 0);
}

export function inWeaponRange(unit, fromX, fromY, tx, ty) {
  const d = manhattan(fromX, fromY, tx, ty);
  return d >= unit.rangeMin && d <= effectiveRangeMax(unit, fromX, fromY);
}

export function attackTilesFrom(unit, fromX, fromY) {
  const tiles = [];
  const max = effectiveRangeMax(unit, fromX, fromY);
  for (let y = fromY - max; y <= fromY + max; y++) {
    for (let x = fromX - max; x <= fromX + max; x++) {
      if (inBounds(x, y) && inWeaponRange(unit, fromX, fromY, x, y)) tiles.push({ x, y });
    }
  }
  return tiles;
}

// The danger zone: every tile any enemy could strike next turn. Drawn as a
// red hatch when the player asks (T) — positioning you can actually read.
export function threatTiles(state) {
  const threat = new Set();
  for (const foe of state.units) {
    if (foe.dead || foe.side !== 'enemy') continue;
    const reach = reachableTiles(state, foe);
    for (const tile of reach.values()) {
      for (const t of attackTilesFrom(foe, tile.x, tile.y)) threat.add(key(t.x, t.y));
    }
  }
  return threat;
}
