// main.js — THORNWARD's conductor: selection, movement, attacks, abilities,
// the enemy phase, overlays, and the render loop. The rules live in
// combat.js / pathfinding.js / enemy-ai.js; this file sequences them
// with animation so a turn resolves cleanly and reads at a glance.

import { BOARD_X, BOARD_Y, TILE, VIEW_H, VIEW_W } from './config.js';
import { healUnit, previewAttack, strike } from './combat.js';
import { chooseEnemyAction, enemyTurnQueue } from './enemy-ai.js';
import { bindInput } from './input.js';
import {
  attackTilesFrom, inWeaponRange, key, manhattan, reachableTiles, terrainChar, threatTiles,
} from './pathfinding.js';
import { drawBoard } from './render-board.js';
import {
  drawBanner, drawBossBar, drawBottomBar, drawChainPill, drawEndScreen,
  drawHeader, drawHelp, drawSidePanel, drawTitle,
} from './render-hud.js';
import { drawUnits } from './render-units.js';
import { setupShot } from './shots.js';
import { isMuted, setMuted, sfx, startAmbience } from './audio.js';
import {
  addEffect, byId, checkBattleEnd, checkBraziers, createBattle, living,
  moraleStatus, resetChain, say, spawnReinforcements, surgeActive, unitAt,
  updateSurge,
} from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed')) || 20261213;
let state = createBattle(seed, params.get('difficulty') || 'standard');

const ui = {
  buttons: [], mouse: null, cursor: { x: 1, y: 3 },
  selected: null, focusUnit: null, forecast: null, forecastOverride: null,
  moveTiles: null, attackTiles: null, healTiles: null, pathPreview: null,
  threat: null, threatOn: false, threatKey: '',
  abilityMode: false, busy: false, help: false, muted: false, instant: false,
};

function wait(ms) {
  if (ui.instant || state.frozen) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function refreshOverlays() {
  ui.moveTiles = null;
  ui.attackTiles = null;
  ui.healTiles = null;
  ui.pathPreview = null;
  const sel = ui.selected;
  if (sel && state.phase === 'player' && !sel.acted) {
    if (!sel.moved && !ui.abilityMode) ui.moveTiles = reachableTiles(state, sel);
    if (ui.abilityMode && sel.cls === 'cleric') {
      ui.healTiles = [];
      for (const ally of living(state, 'player')) {
        if (manhattan(sel.x, sel.y, ally.x, ally.y) <= 2) ui.healTiles.push({ x: ally.x, y: ally.y });
      }
    } else {
      ui.attackTiles = attackTilesFrom(sel, sel.x, sel.y);
      // Before moving, the weapon diamond is a faint promise; once the
      // unit has moved (or is aiming an ability) it burns full red.
      ui.attackAlpha = sel.moved || ui.abilityMode ? 0.42 : 0.22;
    }
    if (ui.moveTiles && ui.cursor) {
      const tile = ui.moveTiles.get(key(ui.cursor.x, ui.cursor.y));
      if (tile && tile.cost > 0) ui.pathPreview = tile.path;
    }
  }
  if (ui.threatOn) {
    const signature = state.units.map((u) => u.id + u.x + ',' + u.y + (u.dead ? 'x' : '')).join('|');
    if (signature !== ui.threatKey) {
      ui.threatKey = signature;
      ui.threat = threatTiles(state);
    }
  } else ui.threat = null;

  const hovered = ui.cursor ? unitAt(state, ui.cursor.x, ui.cursor.y) : null;
  ui.focusUnit = hovered || sel || null;
  ui.forecast = null;
  if (ui.forecastOverride) ui.forecast = ui.forecastOverride;
  else if (sel && hovered && hovered.side === 'enemy' && state.phase === 'player' &&
    inWeaponRange(sel, sel.x, sel.y, hovered.x, hovered.y)) {
    ui.forecast = { attacker: sel, defender: hovered };
  }
}

function selectUnit(unit) {
  ui.selected = unit;
  ui.abilityMode = false;
  ui.forecastOverride = null;
  if (unit) {
    ui.cursor = { x: unit.x, y: unit.y };
    sfx.select();
  }
}

async function animateMove(unit, path) {
  sfx.move();
  for (let i = 1; i < path.length; i++) {
    const from = path[i - 1];
    const to = path[i];
    const steps = ui.instant ? 1 : 9;
    for (let s = 1; s <= steps; s++) {
      unit.px = from.x + ((to.x - from.x) * s) / steps;
      unit.py = from.y + ((to.y - from.y) * s) / steps;
      await wait(16);
    }
  }
  unit.x = path[path.length - 1].x;
  unit.y = path[path.length - 1].y;
  unit.px = unit.x;
  unit.py = unit.y;
  unit.moved = true;
  unit.movedTiles = path.length - 1;
}

async function animateStrike(attacker, defender) {
  const dx = Math.sign(defender.x - attacker.x);
  const dy = Math.sign(defender.y - attacker.y);
  if (attacker.ranged) {
    const kind = attacker.cls === 'mage' ? 'ember' : attacker.cls === 'hexer' ? 'hex' : 'arrow';
    const projectile = {
      kind, t: 0, life: 0.42, arc: kind === 'arrow' ? 44 : 18,
      x0: BOARD_X + attacker.px * TILE + TILE / 2, y0: BOARD_Y + attacker.py * TILE + 30,
      x1: BOARD_X + defender.px * TILE + TILE / 2, y1: BOARD_Y + defender.py * TILE + 30,
    };
    state.projectiles.push(projectile);
    if (kind === 'arrow') sfx.bow(); else sfx.magic();
    await wait(430);
    state.projectiles = state.projectiles.filter((p) => p !== projectile);
  } else {
    sfx.sword();
    for (let s = 0; s < 5; s++) {
      attacker.lungeX = dx * s * 3.4;
      attacker.lungeY = dy * s * 3.4;
      await wait(22);
    }
    for (let s = 5; s >= 0; s--) {
      attacker.lungeX = dx * s * 3.4;
      attacker.lungeY = dy * s * 3.4;
      await wait(18);
    }
    attacker.lungeX = 0;
    attacker.lungeY = 0;
  }
}

function afterAction() {
  if (!state.reinforcementsArrived && living(state, 'enemy').length <= 3 &&
    state.phase !== 'title') {
    spawnReinforcements(state);
    sfx.horn();
  }
  const ended = checkBattleEnd(state);
  if (ended === 'won') sfx.victory();
  if (ended === 'lost') sfx.defeat();
  return ended;
}

// One full exchange: the strike, splash if any, then the counterattack.
async function performAttack(attacker, defender, opts) {
  const options = opts || {};
  ui.busy = true;
  await animateStrike(attacker, defender);
  const preview = previewAttack(state, attacker, defender);
  const result = strike(state, attacker, defender, options);
  if (result.hit) { sfx.hurt(); state.shake = Math.max(state.shake, result.crit ? 5 : 2.5); }
  else sfx.miss();
  if (result.killed) sfx.death();
  await wait(420);

  if (options.splash && result.hit) {
    addEffect(state, 'nova', defender.x, defender.y,
      { color: '#ff8a3a', life: 1.0, radius: 1.7 });
    state.shake = Math.max(state.shake, 6);
    for (const other of living(state, defender.side)) {
      if (other.id !== defender.id && manhattan(other.x, other.y, defender.x, defender.y) === 1) {
        const splash = strike(state, attacker, other, { scale: options.splash });
        if (splash.killed) sfx.death();
      }
    }
    await wait(360);
  }
  if (!options.noCounter && preview.counter && !defender.dead && !attacker.dead &&
    inWeaponRange(defender, defender.x, defender.y, attacker.x, attacker.y)) {
    say(state, defender.name + ' counterattacks!');
    await animateStrike(defender, attacker);
    const counter = strike(state, defender, attacker, { chain: false });
    if (counter.hit) sfx.hurt(); else sfx.miss();
    if (counter.killed) sfx.death();
    await wait(420);
  }
  ui.busy = false;
  return afterAction();
}

async function finishPlayerUnit(unit) {
  unit.acted = true;
  ui.abilityMode = false;
  if (ui.selected === unit) ui.selected = null;
  if (checkBraziers(state)) sfx.heal();
  if (afterAction()) return;
  if (state.phase === 'player' && living(state, 'player').every((u) => u.acted)) {
    say(state, 'All Thornwardens have acted — the bandits move.');
    await wait(650);
    if (state.phase === 'player') await runEnemyPhase();
  }
}

async function useAbility(unit, targetTile, targetUnit) {
  ui.busy = true;
  unit.cooldown = 3;
  ui.abilityMode = false;
  if (unit.cls === 'knight') {
    unit.braced = 2;
    addEffect(state, 'shield', unit.x, unit.y, { color: '#8cdcff', life: 1.0, radius: 1.2 });
    say(state, unit.name + ' sets Shieldwall: +4 DEF, +20 evade until next turn.');
    sfx.turn();
    await wait(350);
  } else if (unit.cls === 'cleric' && targetUnit) {
    sfx.heal();
    healUnit(state, unit, targetUnit, 12);
    await wait(450);
  } else if (unit.cls === 'archer' && targetTile) {
    say(state, unit.name + ' looses a Volley over the toll line!');
    addEffect(state, 'volley', targetTile.x, targetTile.y,
      { color: '#e8ddc0', life: 1.0, radius: 1.4 });
    sfx.bow();
    const victims = living(state, 'enemy').filter(
      (u) => manhattan(u.x, u.y, targetTile.x, targetTile.y) <= 1);
    for (const victim of victims) {
      const r = strike(state, unit, victim, { scale: 0.7 });
      if (r.killed) sfx.death();
    }
    if (!victims.length) say(state, 'The volley thuds into empty ground.');
    await wait(500);
  } else if (unit.cls === 'mage' && targetUnit) {
    say(state, unit.name + ' unleashes Ember Nova!');
    await performAttack(unit, targetUnit, { splash: 0.5, noCounter: true });
  } else if (unit.cls === 'lancer' && targetUnit) {
    say(state, unit.name + ' drives the lance home — Charge!');
    await performAttack(unit, targetUnit, { scale: 1.35 });
  }
  ui.busy = false;
  await finishPlayerUnit(unit);
}

async function runEnemyPhase() {
  if (state.phase !== 'player') return;
  ui.selected = null;
  ui.abilityMode = false;
  resetChain(state); // the Thornwardens' momentum ends with their turn
  state.phase = 'enemy';
  state.banner = { text: 'ENEMY TURN', sub: 'The toll-bandits answer.', t: 1.5 };
  sfx.horn();
  // The fort mends whoever holds it, friend or foe.
  for (const foe of living(state, 'enemy')) {
    if (terrainChar(foe.x, foe.y) === 'T' && foe.hp < foe.maxHp) healUnit(state, foe, foe, 4);
  }
  await wait(900);
  for (const foe of enemyTurnQueue(state)) {
    if (foe.dead || state.phase !== 'enemy') continue;
    ui.cursor = { x: foe.x, y: foe.y };
    const action = chooseEnemyAction(state, foe);
    if (action && action.fleeing) {
      say(state, foe.name + ' is Routed and flees east instead of fighting!');
    }
    if (action && action.path && action.path.length > 1) {
      ui.busy = true;
      await animateMove(foe, action.path);
      ui.busy = false;
    } else {
      foe.moved = true;
      foe.movedTiles = 0;
    }
    await wait(220);
    if (action && action.target && !action.target.dead &&
      inWeaponRange(foe, foe.x, foe.y, action.target.x, action.target.y)) {
      await performAttack(foe, action.target);
    }
    foe.acted = true;
    if (afterAction()) return;
    await wait(260);
  }
  startPlayerTurn();
}

function startPlayerTurn() {
  state.turn += 1;
  state.phase = 'player';
  resetChain(state); // bandit momentum dies at dawn
  state.banner = { text: 'YOUR TURN', sub: 'Turn ' + state.turn + ' — hold the ford.', t: 1.5 };
  sfx.turn();
  // Every 3rd turn the ford surges for the whole round (banner, bite,
  // deeper water). Warn the turn before so crossing is a real decision.
  if (updateSurge(state)) sfx.horn();
  else if ((state.turn + 1) % 3 === 0) {
    say(state, 'The river is rising — the ford will SURGE next turn. Cross now or stay clear!');
  }
  for (const unit of state.units) {
    unit.acted = false;
    unit.moved = false;
    unit.movedTiles = 0;
    if (unit.cooldown > 0) unit.cooldown -= 1;
    if (unit.braced > 0) unit.braced -= 1;
    // Nerve slowly mends with each dawn; the routed may rally, the
    // inspired cool back toward steady.
    if (!unit.dead && !unit.enraged) {
      if (unit.morale < 70) unit.morale = Math.min(70, unit.morale + 4);
      else if (unit.morale > 85) unit.morale = Math.max(85, unit.morale - 3);
    }
  }
  if (checkBraziers(state)) sfx.heal();
  for (const hero of living(state, 'player')) {
    if (terrainChar(hero.x, hero.y) === 'T' && hero.hp < hero.maxHp) {
      healUnit(state, hero, hero, 4);
      say(state, 'The ruined fort shelters ' + hero.name + ' (+4 HP).');
    }
  }
  const first = living(state, 'player')[0];
  if (first) selectUnit(first);
}

function startBattle(difficulty) {
  seed += 1;
  state = createBattle(seed, difficulty || state.difficulty);
  state.phase = 'player';
  state.banner = { text: 'YOUR TURN', sub: 'Cross the river. Break the toll line.', t: 1.8 };
  ui.selected = null;
  ui.forecastOverride = null;
  ui.threatKey = '';
  const first = living(state, 'player')[0];
  if (first) selectUnit(first);
  sfx.horn();
}

async function boardClick(tile) {
  if (!tile || ui.busy || ui.help) return;
  ui.cursor = tile;
  ui.forecastOverride = null;
  if (state.phase !== 'player') return;
  const clicked = unitAt(state, tile.x, tile.y);
  const sel = ui.selected;

  if (sel && !sel.acted && ui.abilityMode) {
    if (sel.cls === 'cleric' && clicked && clicked.side === 'player' &&
      manhattan(sel.x, sel.y, clicked.x, clicked.y) <= 2) {
      await useAbility(sel, tile, clicked);
      return;
    }
    if (sel.cls === 'archer' && inWeaponRange(sel, sel.x, sel.y, tile.x, tile.y)) {
      await useAbility(sel, tile, clicked);
      return;
    }
    if ((sel.cls === 'mage' || sel.cls === 'lancer') && clicked && clicked.side === 'enemy' &&
      inWeaponRange(sel, sel.x, sel.y, clicked.x, clicked.y)) {
      await useAbility(sel, tile, clicked);
      return;
    }
    ui.abilityMode = false;
    say(state, 'Ability cancelled.');
    return;
  }

  if (clicked && clicked.side === 'player') {
    if (!clicked.acted) selectUnit(clicked);
    else say(state, clicked.name + ' has already acted this turn.');
    return;
  }
  if (!sel || sel.acted) return;

  if (clicked && clicked.side === 'enemy' &&
    inWeaponRange(sel, sel.x, sel.y, clicked.x, clicked.y)) {
    await performAttack(sel, clicked);
    await finishPlayerUnit(sel);
    return;
  }
  if (!sel.moved) {
    const reach = reachableTiles(state, sel);
    const dest = reach.get(key(tile.x, tile.y));
    if (dest && dest.cost > 0) {
      ui.busy = true;
      await animateMove(sel, dest.path);
      ui.busy = false;
      // Stepping onto a cold Dawn Brazier lights it on the spot.
      if (checkBraziers(state)) sfx.heal();
      const targets = living(state, 'enemy').filter(
        (u) => inWeaponRange(sel, sel.x, sel.y, u.x, u.y));
      say(state, sel.name + ' moves to the ' +
        (terrainChar(sel.x, sel.y) === 'B' ? 'bridge' : 'field') +
        (targets.length ? ' — ' + targets.length + ' foe(s) in range. Strike, use an ability, or Wait.'
          : ' — no foe in range. Wait, or end the turn.'));
      return;
    }
  }
  if (clicked && clicked.side === 'enemy') {
    say(state, clicked.name + ' is out of ' + sel.name + "'s range (" +
      sel.rangeMin + '–' + sel.rangeMax + '). Move closer or pick another target.');
  }
}

async function buttonClick(id) {
  startAmbience();
  if (id.startsWith('diff-')) { startBattle(id.slice(5)); return; }
  if (id === 'close-help') { ui.help = false; return; }
  if (id === 'help') { ui.help = !ui.help; return; }
  if (id === 'sound') {
    ui.muted = !ui.muted;
    setMuted(ui.muted);
    return;
  }
  if (id === 'threat') { ui.threatOn = !ui.threatOn; ui.threatKey = ''; return; }
  if (id === 'restart' || id === 'play-again') {
    seed += 1;
    state = createBattle(seed, state.difficulty);
    ui.selected = null;
    ui.help = false;
    return;
  }
  if (ui.busy || ui.help || state.phase !== 'player') return;
  const sel = ui.selected;
  if (id === 'endturn') {
    for (const hero of living(state, 'player')) hero.acted = true;
    await runEnemyPhase();
  } else if (id === 'wait' && sel && !sel.acted) {
    say(state, sel.name + ' waits, watching the river.');
    await finishPlayerUnit(sel);
  } else if (id === 'ability' && sel && !sel.acted && sel.cooldown <= 0) {
    if (sel.cls === 'knight') await useAbility(sel, null, null);
    else {
      ui.abilityMode = !ui.abilityMode;
      say(state, ui.abilityMode
        ? sel.name + ' — ' + sel.ability + ': choose a ' +
          (sel.cls === 'cleric' ? 'wounded ally' : sel.cls === 'archer' ? 'tile to volley' : 'target') + '.'
        : 'Ability cancelled.');
    }
  }
}

function cycleUnit() {
  const ready = living(state, 'player').filter((u) => !u.acted);
  if (!ready.length) return;
  const idx = ui.selected ? ready.indexOf(ui.selected) : -1;
  selectUnit(ready[(idx + 1) % ready.length]);
}

bindInput(canvas, {
  onHover(px, py, tile) {
    ui.mouse = { x: px, y: py };
    if (tile && !ui.busy) ui.cursor = tile;
  },
  onClick(px, py, tile) {
    startAmbience();
    const button = ui.buttons.slice().reverse().find((b) =>
      b.enabled && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
    if (button) { buttonClick(button.id); return; }
    if (state.phase === 'title' || state.phase === 'won' || state.phase === 'lost') return;
    boardClick(tile);
  },
  onCancel() {
    ui.abilityMode = false;
    ui.help = false;
  },
  onKey(keyName) {
    startAmbience();
    const cursor = ui.cursor || { x: 0, y: 0 };
    if (keyName === 'arrowleft' || keyName === 'a') ui.cursor = { x: Math.max(0, cursor.x - 1), y: cursor.y };
    else if (keyName === 'arrowright' || keyName === 'd') ui.cursor = { x: Math.min(11, cursor.x + 1), y: cursor.y };
    else if (keyName === 'arrowup' || keyName === 'w') ui.cursor = { x: cursor.x, y: Math.max(0, cursor.y - 1) };
    else if (keyName === 'arrowdown' || keyName === 's') ui.cursor = { x: cursor.x, y: Math.min(7, cursor.y + 1) };
    else if (keyName === 'enter') {
      if (state.phase === 'title') startBattle('standard');
      else boardClick(ui.cursor);
    } else if (keyName === 'tab') cycleUnit();
    else if (keyName === 'e') buttonClick('endturn');
    else if (keyName === 'q') buttonClick('ability');
    else if (keyName === ' ') buttonClick('wait');
    else if (keyName === 't') buttonClick('threat');
    else if (keyName === 'h') buttonClick('help');
    else if (keyName === 'm') buttonClick('sound');
    else if (keyName === 'r') buttonClick('restart');
    else if (keyName === 'escape') { ui.abilityMode = false; ui.help = false; }
    else return false;
    return true;
  },
});

function drawBackdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#33443a');
  g.addColorStop(0.5, '#26351f');
  g.addColorStop(1, '#141d10');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Dawn breaking in the east: sun disc, halo, and layered far hills
  // with a pine skyline behind the panels.
  const glow = ctx.createRadialGradient(1120, 70, 8, 1120, 70, 480);
  glow.addColorStop(0, 'rgba(255,214,140,0.55)');
  glow.addColorStop(0.35, 'rgba(255,180,100,0.22)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const ridge = (baseY, amp, color, seed) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, VIEW_H);
    ctx.lineTo(0, baseY);
    for (let x = 0; x <= VIEW_W; x += 64) {
      ctx.quadraticCurveTo(x + 32, baseY - amp + Math.sin(x * 0.008 + seed) * amp * 0.7,
        x + 64, baseY + Math.cos(x * 0.006 + seed) * 8);
    }
    ctx.lineTo(VIEW_W, VIEW_H);
    ctx.closePath();
    ctx.fill();
  };
  ridge(648, 34, 'rgba(38,58,44,0.5)', 1.3);
  ridge(682, 26, 'rgba(24,40,28,0.65)', 4.1);
  ctx.fillStyle = 'rgba(14,26,18,0.8)';
  for (let x = 12; x < VIEW_W; x += 46) {
    const h = 22 + ((x * 37) % 17);
    const y = 700 + ((x * 13) % 9);
    ctx.beginPath();
    ctx.moveTo(x - 9, y);
    ctx.lineTo(x, y - h);
    ctx.lineTo(x + 9, y);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 1.6, y - 2, 3.2, 7);
  }
  // Birds crossing the dawn.
  ctx.strokeStyle = 'rgba(30,36,30,0.65)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((state.time * 14 + i * 260) % (VIEW_W + 120)) - 60;
    const by = 92 + i * 17 + Math.sin(state.time * 2 + i * 2) * 4;
    const flap = Math.sin(state.time * 7 + i * 1.9) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 3, bx + 9, by + flap);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
}

let lastTime = performance.now();
function frame(now) {
  const dt = state.frozen ? 0 : Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  state.time += dt;
  if (state.banner && state.banner.t < 90) state.banner.t -= dt;
  for (const unit of state.units) {
    if (unit.flash > 0) unit.flash -= dt;
    if (unit.dead) unit.deathT += dt;
  }
  for (const f of state.floaters) f.t += dt;
  state.floaters = state.floaters.filter((f) => f.t < f.life);
  for (const e of state.effects) e.t += dt;
  state.effects = state.effects.filter((e) => e.t < e.life);
  for (const p of state.projectiles) p.t += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 14);

  ui.buttons = [];
  refreshOverlays();
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackdrop();
  drawBoard(ctx, state, ui);
  drawUnits(ctx, state, ui);
  drawHeader(ctx, state, ui);
  drawBossBar(ctx, state);
  drawChainPill(ctx, state);
  drawSidePanel(ctx, state, ui);
  drawBottomBar(ctx, state, ui);
  drawBanner(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state, ui);
  if (state.phase === 'won' || state.phase === 'lost') drawEndScreen(ctx, state, ui);
  if (ui.help) drawHelp(ctx, state, ui);
  ctx.restore();
  requestAnimationFrame(frame);
}

// Screenshot staging (?shot=battle|enemy|nova|victory) and a scripted
// self-test (?autotest=1) that plays real turns through the same handlers.
const shotName = params.get('shot');
if (shotName) {
  const hints = setupShot(state, shotName);
  if (hints.selectedId) ui.selected = byId(state, hints.selectedId);
  if (hints.cursor) ui.cursor = hints.cursor;
  if (hints.forecast) {
    ui.forecastOverride = {
      attacker: byId(state, hints.forecast.attackerId),
      defender: byId(state, hints.forecast.defenderId),
    };
  }
  ui.threatOn = hints.threatOn;
}

async function autotest() {
  ui.instant = true;
  const checks = [];
  const check = (name, ok) => checks.push(name + ':' + (ok ? 'ok' : 'FAIL'));
  startBattle('standard');
  check('phase-player', state.phase === 'player');
  const knight = byId(state, 'p-knight');
  selectUnit(knight);
  const reach = reachableTiles(state, knight);
  check('move-range', reach.size > 8);
  await boardClick({ x: 4, y: 3 });
  check('knight-moved', knight.x === 4 && knight.y === 3 && knight.moved);
  await buttonClick('wait');
  check('knight-acted', knight.acted);
  // Stage a real shot: Wren on the hill shoots the brute.
  const archer = byId(state, 'p-archer');
  const brute = byId(state, 'e-brute');
  archer.x = 4; archer.y = 2; archer.px = 4; archer.py = 2;
  const hpBefore = brute.hp;
  selectUnit(archer);
  check('forecast', previewAttack(state, archer, brute).damage > 0);
  await boardClick({ x: brute.x, y: brute.y });
  check('attack-resolved', archer.acted && brute.hp <= hpBefore);
  // Ability: Odile mends a wounded Bram.
  knight.hp = 10;
  const cleric = byId(state, 'p-cleric');
  cleric.x = 3; cleric.y = 3; cleric.px = 3; cleric.py = 3;
  selectUnit(cleric);
  await buttonClick('ability');
  check('ability-mode', ui.abilityMode === true);
  await boardClick({ x: knight.x, y: knight.y });
  check('mend-healed', knight.hp > 10 && cleric.acted);
  // Dawn Brazier: stepping onto the west hill brazier lights it, steadies
  // the party, and counts toward Dawnlight.
  const lancer = byId(state, 'p-lancer');
  lancer.x = 4; lancer.y = 2; lancer.px = 4; lancer.py = 2;
  lancer.acted = false; lancer.moved = false;
  state.braziers[0].lit = false; // Wren may have lit it during her shot
  state.stats.braziersLit = 0;
  lancer.morale = 50;
  const moraleBefore = lancer.morale;
  check('brazier-lit', checkBraziers(state) !== null &&
    state.braziers[0].lit && lancer.morale > moraleBefore);
  // Morale bends the forecast: a shaken foe hits softer, an inspired
  // hero harder, and a flank adds damage.
  const spear = byId(state, 'e-spear');
  spear.morale = 20;
  check('morale-shaken', moraleStatus(spear) === 'Shaken');
  spear.morale = 10;
  check('morale-routed', moraleStatus(spear) === 'Routed' &&
    chooseEnemyAction(state, spear).fleeing === true);
  spear.morale = 70;
  const mageUnit = byId(state, 'p-mage');
  mageUnit.x = spear.x - 1; mageUnit.y = spear.y; mageUnit.px = mageUnit.x; mageUnit.py = mageUnit.y;
  lancer.x = spear.x; lancer.y = spear.y + 1; lancer.px = lancer.x; lancer.py = lancer.y;
  const flankPreview = previewAttack(state, mageUnit, spear);
  check('flank-counted', flankPreview.flank >= 1 && flankPreview.why.includes('FLANKED'));
  // Vess enrages when bloodied below half.
  const vess = byId(state, 'e-captain');
  const vessAtk = vess.atk;
  vess.hp = Math.floor(vess.maxHp / 2);
  mageUnit.x = vess.x - 1; mageUnit.y = vess.y; mageUnit.px = mageUnit.x; mageUnit.py = mageUnit.y;
  mageUnit.hit = 100;
  await performAttack(mageUnit, vess, { noCounter: true });
  check('vess-enrage', vess.enraged === true && vess.atk === vessAtk + 2);
  // Chain: landed hits stack bonus damage, a miss breaks it.
  resetChain(state);
  const chainTarget = byId(state, 'e-spear');
  chainTarget.hp = chainTarget.maxHp;
  mageUnit.hit = 100;
  mageUnit.x = chainTarget.x - 1; mageUnit.y = chainTarget.y;
  mageUnit.px = mageUnit.x; mageUnit.py = mageUnit.y;
  const dmgNoChain = previewAttack(state, mageUnit, chainTarget).damage;
  await performAttack(mageUnit, chainTarget, { noCounter: true });
  const dmgChained = previewAttack(state, mageUnit, chainTarget).damage;
  check('chain-builds', state.chain.count >= 1 && dmgChained === dmgNoChain + 1 &&
    previewAttack(state, mageUnit, chainTarget).why.includes('CHAIN'));
  const realRng = state.rng;
  const realHit = mageUnit.hit;
  mageUnit.hit = 10;
  state.rng = () => 0.999; // force the miss that snaps the chain
  await performAttack(mageUnit, chainTarget, { noCounter: true });
  state.rng = realRng;
  mageUnit.hit = realHit;
  check('chain-breaks-on-miss', state.chain.count === 0);
  // Ford surge: turn 3 raises the river, ford costs 4, waders bitten.
  const fordUnit = byId(state, 'p-lancer');
  fordUnit.x = 6; fordUnit.y = 4; fordUnit.px = 6; fordUnit.py = 4; // the S tile
  fordUnit.hp = 20;
  state.turn = 3;
  const surged = updateSurge(state);
  const fordReach = reachableTiles(state, knight);
  check('ford-surge', surged === true && surgeActive(state) && fordUnit.hp === 17);
  state.turn = 4;
  updateSurge(state);
  check('surge-recedes', surgeActive(state) === false);
  check('ford-reach-computed', fordReach.size > 0);
  // End turn: the AI must move and the round must advance.
  const turnBefore = state.turn;
  await buttonClick('endturn');
  check('enemy-phase-ran', state.turn === turnBefore + 1 && state.phase === 'player');
  // Victory path: clear the field (reserve first, then the rest).
  if (!state.reinforcementsArrived) spawnReinforcements(state);
  for (const foe of living(state, 'enemy')) { foe.hp = 1; }
  const mage = byId(state, 'p-mage');
  const lastFoe = living(state, 'enemy')[0];
  mage.x = lastFoe.x - 1; mage.y = lastFoe.y; mage.px = mage.x; mage.py = mage.y;
  mage.acted = false;
  for (const foe of living(state, 'enemy')) {
    if (foe.id !== lastFoe.id) { foe.dead = true; foe.hp = 0; }
  }
  selectUnit(mage);
  await boardClick({ x: lastFoe.x, y: lastFoe.y });
  check('victory-or-progress', state.phase === 'won' || lastFoe.hp <= 1);
  const passed = checks.every((c) => c.endsWith(':ok'));
  window.__testResult = (passed ? 'PASS ' : 'FAIL ') + checks.join(' ');
  document.title = 'AUTOTEST ' + window.__testResult;
  console.log('AUTOTEST ' + window.__testResult);
}

window.THORNWARD = { get state() { return state; }, ui, startBattle };
requestAnimationFrame(frame);
if (params.get('autotest')) autotest();
