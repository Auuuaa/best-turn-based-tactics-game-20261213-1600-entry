// shots.js — deterministic screenshot setups (?shot=battle|enemy|nova|victory).
// Each stages a real moment of the battle — same state, same renderers —
// frozen mid-action so the cover and panels can be captured exactly.

import { BOARD_X, BOARD_Y, TILE } from './config.js';
import { addFloater } from './combat.js';
import { byId, say, spawnReinforcements } from './state.js';

function place(state, id, x, y, hp) {
  const unit = byId(state, id);
  unit.x = x; unit.y = y; unit.px = x; unit.py = y;
  if (hp !== undefined) unit.hp = hp;
  return unit;
}

function midBattle(state) {
  state.phase = 'player';
  state.turn = 3;
  place(state, 'p-knight', 5, 3, 24);
  place(state, 'p-archer', 4, 2, 20);
  place(state, 'p-mage', 3, 5, 18);
  place(state, 'p-cleric', 2, 4, 21);
  place(state, 'p-lancer', 4, 6, 19);
  place(state, 'e-brute', 7, 3, 22);
  place(state, 'e-spear', 7, 4, 24);
  place(state, 'e-skirm', 8, 1, 15);
  place(state, 'e-hexer', 9, 5, 18);
  place(state, 'e-wolf', 8, 6, 16);
  place(state, 'e-captain', 10, 3, 38);
  state.log = [];
  say(state, 'Bram holds the road; Wren takes the hill for +1 range.');
  say(state, 'Hogg the brute blocks the bridge. Forecast before you commit!');
}

export function setupShot(state, name) {
  state.frozen = true;
  state.time = 4.2;
  const hints = { selectedId: null, cursor: null, forecast: null, threatOn: false };

  if (name === 'battle') {
    // Cover: Wren on the hill, move tiles blue, weapon range red, the
    // forecast panel pricing her shot at the brute on the bridge.
    midBattle(state);
    hints.selectedId = 'p-archer';
    hints.cursor = { x: 7, y: 3 };
    hints.forecast = { attackerId: 'p-archer', defenderId: 'e-brute' };
    hints.threatOn = false;
  } else if (name === 'enemy') {
    // The bandits answer: Cinder lunges, a reed arrow is mid-flight, and
    // the log explains the miss in the thornwood.
    midBattle(state);
    state.phase = 'enemy';
    place(state, 'p-knight', 6, 3, 17);
    place(state, 'e-wolf', 7, 6, 11);
    const wolf = byId(state, 'e-wolf');
    wolf.lungeX = -16;
    const knight = byId(state, 'p-knight');
    knight.flash = 0.3;
    addFloater(state, 6, 3, 'CRIT -9', '#ffd166', true);
    addFloater(state, 4, 6, 'MISS', '#cfd8e3');
    state.floaters.forEach((f) => { f.t = 0.25; });
    state.projectiles.push({
      kind: 'arrow', t: 0.22, life: 0.45, arc: 46,
      x0: BOARD_X + 8 * TILE + 30, y0: BOARD_Y + 1 * TILE + 34,
      x1: BOARD_X + 4 * TILE + 30, y1: BOARD_Y + 2 * TILE + 34,
    });
    state.log = [];
    say(state, 'Pell shoots at Wren — MISS: Wren has Hill cover (-10 hit)');
    say(state, 'Cinder the ash wolf lunges at Tamsin for 7!');
    hints.cursor = { x: 6, y: 3 };
    hints.forecast = { attackerId: 'e-hexer', defenderId: 'p-knight' };
  } else if (name === 'nova') {
    // Turn 5: the reserve has arrived, Odile's mend lands, and Solace
    // lines up an Ember Nova on the packed toll line.
    midBattle(state);
    state.turn = 5;
    spawnReinforcements(state);
    state.banner = null;
    place(state, 'p-knight', 7, 3, 26);
    place(state, 'p-mage', 6, 4, 14);
    place(state, 'p-lancer', 7, 5, 22);
    place(state, 'e-brute', 8, 3, 9);
    place(state, 'e-spear', 8, 4, 13);
    place(state, 'e-captain', 9, 3, 31);
    const brute = byId(state, 'e-wolf');
    brute.dead = true; brute.deathT = 5;
    const skirm = byId(state, 'e-skirm');
    skirm.dead = true; skirm.deathT = 5;
    addFloater(state, 7, 3, '+12', '#8ef0a8', true);
    state.floaters.forEach((f) => { f.t = 0.2; });
    state.stats = { kills: 2, losses: 0, damageDealt: 86, damageTaken: 41, heals: 12 };
    state.log = [];
    say(state, 'Horns on the toll road — three more bandits arrive from the east!');
    say(state, 'Odile mends Bram for 12 HP. Solace gathers ember…');
    hints.selectedId = 'p-mage';
    hints.cursor = { x: 8, y: 4 };
    hints.forecast = { attackerId: 'p-mage', defenderId: 'e-spear' };
  } else if (name === 'victory') {
    midBattle(state);
    state.turn = 7;
    spawnReinforcements(state);
    state.banner = null;
    for (const unit of state.units) {
      if (unit.side === 'enemy') { unit.dead = true; unit.deathT = 5; unit.hp = 0; }
    }
    place(state, 'p-knight', 8, 3, 21);
    place(state, 'p-archer', 7, 2, 15);
    place(state, 'p-mage', 7, 4, 12);
    place(state, 'p-cleric', 6, 3, 21);
    place(state, 'p-lancer', 9, 4, 18);
    state.stats = { kills: 9, losses: 0, damageDealt: 214, damageTaken: 73, heals: 24 };
    state.phase = 'won';
    state.log = [];
    say(state, 'Captain Vess yields the bridge. The ford is free.');
  }
  return hints;
}
