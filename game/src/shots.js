// shots.js — deterministic screenshot setups (?shot=battle|enemy|nova|victory).
// Each stages a real moment of the battle — same state, same renderers —
// frozen mid-action so the cover and panels can be captured exactly:
// braziers lit, morale showing, ability effects mid-burst, Vess enraged.

import { BOARD_X, BOARD_Y, TILE } from './config.js';
import { addFloater } from './combat.js';
import { addEffect, byId, say, spawnReinforcements } from './state.js';

function place(state, id, x, y, hp, morale) {
  const unit = byId(state, id);
  unit.x = x; unit.y = y; unit.px = x; unit.py = y;
  if (hp !== undefined) unit.hp = hp;
  if (morale !== undefined) unit.morale = morale;
  return unit;
}

function midBattle(state) {
  state.phase = 'player';
  state.turn = 3;
  place(state, 'p-knight', 6, 3, 24, 88); // on the bridge, flanking the brute
  place(state, 'p-archer', 4, 2, 20, 92); // on the west brazier hill, Inspired
  place(state, 'p-mage', 3, 5, 18, 78);
  place(state, 'p-cleric', 2, 4, 21, 80);
  place(state, 'p-lancer', 4, 6, 19, 84);
  place(state, 'e-brute', 7, 3, 22, 30); // Shaken, pinned on the bridge
  place(state, 'e-spear', 7, 4, 24, 62);
  place(state, 'e-skirm', 8, 1, 15, 66);
  place(state, 'e-hexer', 9, 5, 18, 70);
  place(state, 'e-wolf', 8, 6, 16, 58);
  place(state, 'e-captain', 10, 3, 38, 100);
  // Wren has lit the west Dawn Brazier; the east one still waits cold.
  state.braziers[0].lit = true;
  state.stats.braziersLit = 1;
  // Turn 3: the ford is surging and the Thornwardens are mid-chain.
  state.surge.active = true;
  state.stats.surges = 1;
  state.chain = { side: 'player', count: 3 };
  state.stats.bestChain = 3;
  state.log = [];
  say(state, 'FORD SURGE! The current rises: ford cost 4, -25 evade in the water.');
  say(state, 'Chain x3! Bram pins Hogg on the bridge — Wren prices the flank shot at +3 damage.');
}

export function setupShot(state, name) {
  state.frozen = true;
  state.time = 4.2;
  const hints = { selectedId: null, cursor: null, forecast: null, threatOn: false };

  if (name === 'battle') {
    // Cover: Wren Inspired on the lit-brazier hill, blue move tiles, red
    // weapon range, and the forecast pricing her flank shot at the
    // Shaken brute Bram has pinned on the torch-lit bridge.
    midBattle(state);
    // Bram's slash still hangs over Hogg; surge foam bursts in the ford.
    addEffect(state, 'slash', 7, 3, { color: '#ffd166', life: 0.85, radius: 1.45, t: 0.3 });
    addEffect(state, 'splash', 6, 4, { color: '#8cdcff', life: 1.0, radius: 1.3, t: 0.35 });
    addFloater(state, 7, 3, 'CRIT -12', '#ffd166', true);
    state.floaters.forEach((f) => { f.t = 0.18; f.dy = -34; });
    hints.selectedId = 'p-archer';
    hints.cursor = { x: 7, y: 3 };
    hints.forecast = { attackerId: 'p-archer', defenderId: 'e-brute' };
    hints.threatOn = false;
  } else if (name === 'enemy') {
    // The bandits answer under their phase banner: Cinder lunges, a reed
    // arrow and a bog hex are mid-flight, Bram's Shieldwall dome holds,
    // and the log explains the miss in the thornwood.
    midBattle(state);
    state.phase = 'enemy';
    state.chain = { side: 'enemy', count: 2 }; // bandits chaining back
    state.banner = { text: 'ENEMY TURN', sub: 'The toll-bandits answer — chain x2 and rising!', t: 1.4 };
    addEffect(state, 'slash', 6, 3, { color: '#ff9a7a', life: 0.85, radius: 1.3, t: 0.32 });
    place(state, 'p-knight', 6, 3, 17, 88);
    place(state, 'p-lancer', 5, 6, 12, 44);
    place(state, 'e-wolf', 6, 6, 11, 28);
    const wolf = byId(state, 'e-wolf');
    wolf.lungeX = -18;
    const knight = byId(state, 'p-knight');
    knight.flash = 0.3;
    knight.braced = 2;
    addEffect(state, 'shield', 6, 3, { color: '#8cdcff', life: 1.0, radius: 1.2, t: 0.3 });
    addFloater(state, 6, 3, 'CRIT -9', '#ffd166', true);
    addFloater(state, 5, 6, '-7', '#ff8a7a');
    addFloater(state, 4, 2, 'MISS', '#cfd8e3');
    state.floaters.forEach((f) => { f.t = 0.22; });
    state.projectiles.push({
      kind: 'arrow', t: 0.24, life: 0.45, arc: 46,
      x0: BOARD_X + 8 * TILE + 30, y0: BOARD_Y + 1 * TILE + 30,
      x1: BOARD_X + 4 * TILE + 30, y1: BOARD_Y + 2 * TILE + 30,
    });
    state.projectiles.push({
      kind: 'hex', t: 0.3, life: 0.5, arc: 20,
      x0: BOARD_X + 9 * TILE + 30, y0: BOARD_Y + 5 * TILE + 28,
      x1: BOARD_X + 6 * TILE + 30, y1: BOARD_Y + 3 * TILE + 30,
    });
    state.log = [];
    say(state, 'Pell shoots at Wren — MISS: Wren has Hill cover (-10 hit)');
    say(state, 'Cinder the ash wolf, Shaken, lunges at Tamsin for 7!');
    hints.cursor = { x: 6, y: 3 };
    hints.forecast = { attackerId: 'e-hexer', defenderId: 'p-knight' };
  } else if (name === 'nova') {
    // Turn 5: the reserve has arrived, both braziers burn (Dawnlight),
    // Odile's mend lands, Solace's Ember Nova bursts on the flanked
    // toll line, and bloodied Vess has enraged behind her fort.
    midBattle(state);
    state.turn = 5;
    state.surge.active = false; // surge returns next turn — header warns
    state.chain = { side: 'player', count: 4 };
    state.stats.bestChain = 4;
    spawnReinforcements(state);
    state.banner = null;
    state.braziers[1].lit = true;
    state.stats.braziersLit = 2;
    place(state, 'p-knight', 7, 4, 26, 90);
    place(state, 'p-mage', 6, 4, 14, 94);
    place(state, 'p-lancer', 8, 5, 22, 86);
    place(state, 'p-cleric', 5, 4, 21, 82);
    place(state, 'e-brute', 8, 3, 9, 24);
    place(state, 'e-spear', 8, 4, 13, 18);
    const vess = place(state, 'e-captain', 9, 3, 16, 100);
    vess.enraged = true;
    vess.atk += 2;
    vess.move += 1;
    const wolf = byId(state, 'e-wolf');
    wolf.dead = true; wolf.deathT = 5;
    const skirm = byId(state, 'e-skirm');
    skirm.dead = true; skirm.deathT = 5;
    addEffect(state, 'nova', 8, 4, { color: '#ff8a3a', life: 1.0, radius: 1.7, t: 0.34 });
    addEffect(state, 'mend', 7, 4, { color: '#8ef0a8', life: 1.0, radius: 1.1, t: 0.3 });
    addFloater(state, 7, 4, '+12', '#8ef0a8', true);
    addFloater(state, 8, 3, 'CRIT -11', '#ffd166', true);
    state.floaters.forEach((f) => { f.t = 0.2; });
    state.stats = {
      kills: 2, losses: 0, damageDealt: 96, damageTaken: 41, heals: 16,
      braziersLit: 2, routs: 1, bestChain: 4, surges: 1,
    };
    state.log = [];
    say(state, 'Both Dawn Braziers burn: Dawnlight! Chain x4 — every hit lands harder.');
    say(state, 'Vess enrages! Solace unleashes Ember Nova on the flanked line…');
    hints.selectedId = 'p-mage';
    hints.cursor = { x: 8, y: 4 };
    hints.forecast = { attackerId: 'p-mage', defenderId: 'e-spear' };
  } else if (name === 'victory') {
    midBattle(state);
    state.turn = 7;
    spawnReinforcements(state);
    state.banner = null;
    state.braziers[1].lit = true;
    for (const unit of state.units) {
      if (unit.side === 'enemy') { unit.dead = true; unit.deathT = 5; unit.hp = 0; }
    }
    place(state, 'p-knight', 8, 3, 21, 95);
    place(state, 'p-archer', 7, 2, 15, 92);
    place(state, 'p-mage', 7, 4, 12, 90);
    place(state, 'p-cleric', 6, 3, 21, 88);
    place(state, 'p-lancer', 9, 4, 18, 93);
    addEffect(state, 'flare', 9, 2, { color: '#ffd166', life: 1.4, radius: 1.6, t: 0.4 });
    state.surge.active = false;
    state.chain = { side: null, count: 0 };
    state.stats = {
      kills: 8, losses: 0, damageDealt: 226, damageTaken: 73, heals: 28,
      braziersLit: 2, routs: 1, bestChain: 5, surges: 2,
    };
    state.phase = 'won';
    state.log = [];
    say(state, 'Captain Vess yields the bridge. Both braziers burn over a free ford.');
  }
  return hints;
}
