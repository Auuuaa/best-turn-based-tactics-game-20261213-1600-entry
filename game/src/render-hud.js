// render-hud.js — everything around the board: the banner header, the
// unit card with its forecast, the turn-order bar, the battle log, and
// the title / help / victory overlays. Buttons register themselves in
// ui.buttons each frame; main.js reads the clicks back out.

import { BOARD_X, BOARD_Y, COLS, DIFFICULTIES, TILE, VIEW_H, VIEW_W } from './config.js';
import { previewAttack } from './combat.js';
import { terrainAt } from './pathfinding.js';
import { drawUnitFigure } from './render-units.js';
import { battleRating, living, turnOrder } from './state.js';

const PANEL_X = 756;
const PANEL_W = VIEW_W - PANEL_X - 20;

export function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#2c2620');
  g.addColorStop(1, '#1e1a15');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#8a6f42';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,200,90,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 7); ctx.stroke();
}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH);
      lines++;
      if (maxLines && lines >= maxLines) return y + lines * lineH;
      line = word;
    } else line = test;
  }
  if (line) { ctx.fillText(line, x, y + lines * lineH); lines++; }
  return y + lines * lineH;
}

export function drawButton(ctx, ui, id, x, y, w, h, label, opts) {
  const o = opts || {};
  const hover = ui.mouse && ui.mouse.x >= x && ui.mouse.x <= x + w && ui.mouse.y >= y && ui.mouse.y <= y + h;
  ui.buttons.push({ id, x, y, w, h, enabled: o.enabled !== false });
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (o.enabled === false) { g.addColorStop(0, '#3a352c'); g.addColorStop(1, '#2c2822'); }
  else if (o.primary) { g.addColorStop(0, hover ? '#e0b558' : '#c9a45c'); g.addColorStop(1, hover ? '#b08a3e' : '#9a7838'); }
  else { g.addColorStop(0, hover ? '#4c4436' : '#3d362b'); g.addColorStop(1, hover ? '#3a332a' : '#2e2921'); }
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 7); ctx.fill();
  ctx.strokeStyle = o.primary ? '#ffe9a8' : '#8a6f42';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 7); ctx.stroke();
  ctx.fillStyle = o.enabled === false ? '#7a7264' : o.primary ? '#2a1f0e' : '#f0e4c8';
  ctx.font = 'bold ' + (o.fontSize || 15) + 'px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

export function drawHeader(ctx, state, ui) {
  const g = ctx.createLinearGradient(0, 0, 0, 60);
  g.addColorStop(0, '#33291c');
  g.addColorStop(1, '#211a12');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, 60);
  ctx.fillStyle = '#c9a45c';
  ctx.fillRect(0, 60, VIEW_W, 2);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2d98c';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('⚔ THORNWARD', 20, 34);
  ctx.fillStyle = '#c9b98f';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText('Tactics of the Sunken Ford', 22, 53);

  const phaseText = state.phase === 'player' ? 'YOUR TURN'
    : state.phase === 'enemy' ? 'ENEMY TURN'
      : state.phase === 'won' ? 'VICTORY'
        : state.phase === 'lost' ? 'DEFEAT' : 'THE SUNKEN FORD';
  ctx.textAlign = 'center';
  ctx.fillStyle = state.phase === 'enemy' ? '#ff9a86' : '#ffe9a8';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText('Turn ' + state.turn + '  ·  ' + phaseText, 560, 33);
  ctx.fillStyle = '#c9b98f';
  ctx.font = '13px Georgia, serif';
  const heroes = living(state, 'player').length;
  const foes = living(state, 'enemy').length;
  ctx.fillText('Thornwardens ' + heroes + '  vs  Bandits ' + foes +
    (state.reinforcementsArrived ? '' : '  (+ reserve)') +
    '  ·  ' + DIFFICULTIES[state.difficulty].label, 560, 52);

  drawButton(ctx, ui, 'threat', 852, 12, 118, 36, ui.threatOn ? 'Threat: ON' : 'Threat (T)', { fontSize: 14 });
  drawButton(ctx, ui, 'help', 980, 12, 92, 36, 'Help (H)', { fontSize: 14 });
  drawButton(ctx, ui, 'sound', 1082, 12, 92, 36, ui.muted ? 'Sound: OFF' : 'Sound (M)', { fontSize: 14 });
  drawButton(ctx, ui, 'restart', 1184, 12, 82, 36, 'Restart', { fontSize: 14 });
}

function statChip(ctx, x, y, label, value, color) {
  ctx.fillStyle = 'rgba(255,246,220,0.07)';
  ctx.beginPath(); ctx.roundRect(x, y, 104, 40, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(201,164,92,0.4)';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a99a78';
  ctx.font = 'bold 10px Georgia, serif';
  ctx.fillText(label, x + 52, y + 15);
  ctx.fillStyle = color || '#f5ecd2';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(value, x + 52, y + 34);
}

export function drawSidePanel(ctx, state, ui) {
  panel(ctx, PANEL_X, BOARD_Y, PANEL_W, VIEW_H - BOARD_Y - 14);
  const x = PANEL_X + 18;
  let y = BOARD_Y + 30;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2d98c';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('OBJECTIVE', x, y);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '14.5px Georgia, serif';
  y = wrapText(ctx, state.objective, x, y + 20, PANEL_W - 36, 18, 2) + 8;

  const unit = ui.focusUnit;
  if (unit) y = drawUnitCard(ctx, state, ui, unit, x, y);
  else {
    ctx.fillStyle = '#a99a78';
    ctx.font = 'italic 15px Georgia, serif';
    y = wrapText(ctx, 'Select a Thornwarden to see moves (blue) and attacks (red). Hover any unit or tile to inspect it.', x, y + 6, PANEL_W - 36, 20, 3) + 10;
  }

  if (ui.forecast) y = drawForecast(ctx, state, ui, x, y);
  else if (ui.cursor) y = drawTileInfo(ctx, state, ui, x, y);

  // Terrain legend fills the panel foot gap and teaches the ground.
  const by = VIEW_H - 14 - 118;
  if (y + 52 < by) {
    ctx.fillStyle = 'rgba(255,246,220,0.05)';
    ctx.beginPath(); ctx.roundRect(x, y, PANEL_W - 36, by - y - 12, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(201,164,92,0.35)';
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f2d98c';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText('THE GROUND IS ARMOUR', x + 14, y + 20);
    ctx.font = '12.5px Georgia, serif';
    ctx.fillStyle = '#e8dcc0';
    const legend = [
      '♣ Thornwood +2 DEF, +20 evade',
      '▲ Hill: shooters +1 range & ATK',
      '♜ Fort +3 DEF, heals 4 HP',
      '≈ Ford: exposed, -10 evade',
    ];
    legend.forEach((line, i) => {
      ctx.fillText(line, x + 14 + (i % 2) * 232, y + 40 + Math.floor(i / 2) * 18);
    });
  }

  // Action buttons pinned to the panel foot.
  const sel = ui.selected;
  const canAct = state.phase === 'player' && sel && !sel.acted && !ui.busy;
  drawButton(ctx, ui, 'ability', x, by, 224, 46,
    sel ? '✦ ' + sel.ability + (sel.cooldown > 0 ? ' (' + sel.cooldown + ')' : '') + '  [Q]' : '✦ Ability  [Q]',
    { enabled: !!(canAct && sel.cooldown <= 0), fontSize: 15 });
  drawButton(ctx, ui, 'wait', x + 236, by, 224, 46, 'Wait  [Space]', { enabled: !!canAct, fontSize: 15 });
  const ready = living(state, 'player').filter((u) => !u.acted).length;
  drawButton(ctx, ui, 'endturn', x, by + 56, PANEL_W - 36, 50,
    state.phase === 'enemy' ? 'Enemy is moving…' : '▶  END TURN  [E]' + (ready ? '   (' + ready + ' still ready)' : ''),
    { primary: true, enabled: state.phase === 'player' && !ui.busy, fontSize: 18 });
}

function drawUnitCard(ctx, state, ui, unit, x, y) {
  const foe = unit.side === 'enemy';
  // Portrait medallion with the real figure renderer.
  ctx.save();
  ctx.beginPath(); ctx.arc(x + 44, y + 44, 42, 0, 7); ctx.clip();
  const g = ctx.createLinearGradient(x, y, x, y + 88);
  g.addColorStop(0, foe ? '#5e3428' : '#2c5a66');
  g.addColorStop(1, foe ? '#3a2018' : '#1c3a42');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, 88, 88);
  ctx.fillStyle = 'rgba(255,240,200,0.16)';
  ctx.beginPath(); ctx.ellipse(x + 44, y + 82, 34, 8, 0, 0, 7); ctx.fill();
  drawUnitFigure(ctx, unit, x + 44, y + 80, 1.05, state.time);
  ctx.restore();
  ctx.strokeStyle = foe ? '#c9542e' : '#40c8dc';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(x + 44, y + 44, 42, 0, 7); ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff3d0';
  ctx.font = 'bold 23px Georgia, serif';
  ctx.fillText(unit.name, x + 100, y + 28);
  ctx.fillStyle = foe ? '#ffab94' : '#9fe3f0';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText(unit.title + (unit.boss ? '  ★ BOSS' : '') + '  ·  ' + unit.weapon, x + 100, y + 50);
  // HP bar
  const bw = PANEL_W - 36 - 100;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x + 100, y + 60, bw, 15);
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#62d66e' : frac > 0.25 ? '#e8c85a' : '#e84a3a';
  ctx.fillRect(x + 101, y + 61, (bw - 2) * frac, 13);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(unit.hp + ' / ' + unit.maxHp + ' HP', x + 100 + bw / 2, y + 72);
  ctx.textAlign = 'left';

  y += 100;
  const ground = terrainAt(unit.x, unit.y);
  const range = unit.rangeMin === unit.rangeMax ? String(unit.rangeMax) : unit.rangeMin + '–' + unit.rangeMax;
  statChip(ctx, x, y, 'ATK', String(unit.atk));
  statChip(ctx, x + 112, y, 'DEF', String(unit.def + ground.def + (unit.braced > 0 ? 4 : 0)));
  statChip(ctx, x + 224, y, 'MOVE', String(unit.move));
  statChip(ctx, x + 336, y, 'RANGE', range);
  y += 50;
  statChip(ctx, x, y, 'HIT', unit.hit + '%');
  statChip(ctx, x + 112, y, 'CRIT', unit.crit + '%');
  statChip(ctx, x + 224, y, 'SPEED', String(unit.speed));
  statChip(ctx, x + 336, y, 'GROUND', ground.name.split(' ').pop(), '#9fe3f0');
  y += 52;
  ctx.fillStyle = '#d8cba6';
  ctx.font = 'italic 13.5px Georgia, serif';
  y = wrapText(ctx, unit.blurb + '  ' + ground.name + ': ' + ground.note, x, y + 4, PANEL_W - 36, 17, 3);
  if (!foe && unit.abilityNote) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 13.5px Georgia, serif';
    y = wrapText(ctx, '✦ ' + unit.ability + ' — ' + unit.abilityNote, x, y + 4, PANEL_W - 36, 17, 2);
  }
  if (unit.acted && state.phase === 'player') {
    ctx.fillStyle = '#a99a78';
    ctx.font = 'italic 13px Georgia, serif';
    ctx.fillText(unit.name + ' has acted this turn.', x, y + 4);
    y += 18;
  }
  return y + 12;
}

function drawForecast(ctx, state, ui, x, y) {
  const { attacker, defender } = ui.forecast;
  const p = previewAttack(state, attacker, defender);
  const h = 118;
  ctx.fillStyle = 'rgba(120,40,28,0.35)';
  ctx.beginPath(); ctx.roundRect(x, y, PANEL_W - 36, h, 8); ctx.fill();
  ctx.strokeStyle = '#e8734a';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.roundRect(x, y, PANEL_W - 36, h, 8); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd9c9';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('⚔ FORECAST — ' + attacker.name + ' → ' + defender.name, x + 14, y + 26);
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(p.damage + ' dmg', x + 14, y + 56);
  ctx.fillStyle = '#f5ecd2';
  ctx.font = '16px Georgia, serif';
  ctx.fillText(p.hit + '% hit · ' + p.crit + '% crit' + (p.lethal ? ' · LETHAL!' : ''), x + 118, y + 56);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#e8dcc0';
  ctx.fillText(p.why, x + 14, y + 80);
  ctx.fillStyle = p.counter ? '#ffab94' : '#9fe8a8';
  ctx.fillText(p.counter
    ? '↩ Counter: ' + defender.name + ' strikes back for ' + p.counterDamage + ' (' + p.counterHit + '% hit)'
    : '✓ No counterattack — ' + defender.name + ' cannot reach back.', x + 14, y + 102);
  return y + h + 12;
}

function drawTileInfo(ctx, state, ui, x, y) {
  const ground = terrainAt(ui.cursor.x, ui.cursor.y);
  ctx.fillStyle = 'rgba(255,246,220,0.06)';
  ctx.beginPath(); ctx.roundRect(x, y, PANEL_W - 36, 74, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(201,164,92,0.45)';
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2d98c';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('⌖ ' + ground.name, x + 14, y + 26);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '14px Georgia, serif';
  wrapText(ctx, ground.note + (ground.pass ? '  Move cost ' + ground.cost + '.' : ''), x + 14, y + 48, PANEL_W - 64, 17, 2);
  return y + 86;
}

// The turn-order bar: initiative for the whole field, fastest first.
// Acted units dim; the side to move glows.
export function drawBottomBar(ctx, state, ui) {
  const y = BOARD_Y + 8 * TILE + 8;
  panel(ctx, BOARD_X - 6, y, COLS * TILE + 12, VIEW_H - y - 14);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2d98c';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('TURN ORDER', BOARD_X + 8, y + 22);
  ctx.fillStyle = '#a99a78';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('(fastest first — dim = already acted)', BOARD_X + 96, y + 22);

  const order = turnOrder(state);
  const slotW = Math.min(64, (COLS * TILE - 16) / Math.max(1, order.length));
  order.forEach((unit, i) => {
    const cx = BOARD_X + 8 + slotW * i + slotW / 2;
    const cy = y + 46;
    const activeSide = state.phase === 'player' ? 'player' : 'enemy';
    const isNext = unit.side === activeSide && !unit.acted;
    ctx.save();
    if (unit.acted) ctx.globalAlpha = 0.38;
    ctx.beginPath(); ctx.arc(cx, cy, 21, 0, 7); ctx.clip();
    ctx.fillStyle = unit.side === 'player' ? '#234a54' : '#4a2a20';
    ctx.fillRect(cx - 21, cy - 21, 42, 42);
    drawUnitFigure(ctx, unit, cx, cy + 18, 0.52, state.time);
    ctx.restore();
    ctx.strokeStyle = isNext ? '#ffd166' : unit.side === 'player' ? '#40c8dc' : '#c9542e';
    ctx.lineWidth = isNext ? 3 : 1.8;
    ctx.beginPath(); ctx.arc(cx, cy, 21, 0, 7); ctx.stroke();
    ctx.fillStyle = '#f5ecd2';
    ctx.font = 'bold 10.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(unit.name.split(' ').pop(), cx, cy + 34);
    ctx.fillStyle = '#a99a78';
    ctx.font = '10px Georgia, serif';
    ctx.fillText('⚡' + unit.speed, cx, cy + 46);
  });

  // Battle log, last two lines.
  const logY = y + 112;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2d98c';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('BATTLE LOG', BOARD_X + 8, logY);
  ctx.font = '13.5px Georgia, serif';
  const lines = state.log.slice(-2);
  lines.forEach((line, i) => {
    ctx.fillStyle = i === lines.length - 1 ? '#f5ecd2' : '#b8a888';
    ctx.fillText('• ' + line, BOARD_X + 96, logY + i * 18, COLS * TILE - 110);
  });
}

export function drawBanner(ctx, state) {
  if (!state.banner || state.phase === 'won' || state.phase === 'lost' || state.phase === 'title') return;
  const b = state.banner;
  const alpha = Math.min(1, b.t / 0.5, 2.2 - b.t + 0.5);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = 'rgba(20,14,8,0.72)';
  ctx.fillRect(0, 268, VIEW_W, 96);
  ctx.fillStyle = '#c9a45c';
  ctx.fillRect(0, 268, VIEW_W, 2);
  ctx.fillRect(0, 362, VIEW_W, 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText(b.text, VIEW_W / 2, 314);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText(b.sub, VIEW_W / 2, 342);
  ctx.restore();
}

export function drawTitle(ctx, state, ui) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, 'rgba(16,24,20,0.64)');
  g.addColorStop(0.55, 'rgba(16,20,14,0.84)');
  g.addColorStop(1, 'rgba(10,12,8,0.94)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2d98c';
  ctx.font = 'bold 74px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 16;
  ctx.fillText('THORNWARD', VIEW_W / 2, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e8dcc0';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('Tactics of the Sunken Ford', VIEW_W / 2, 204);
  ctx.font = '16.5px Georgia, serif';
  ctx.fillStyle = '#d8cba6';
  const intro = [
    'Captain Vess and her toll-bandits hold the only bridge for twenty miles.',
    'Lead five Thornwardens — knight, archer, mage, cleric, lancer — across the river.',
    'Woods and hills are armour. The ford is a trap. Every blow is forecast before it lands.',
  ];
  intro.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 248 + i * 25));

  ctx.fillStyle = '#f2d98c';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('CHOOSE YOUR BATTLE', VIEW_W / 2, 356);
  const keys = Object.keys(DIFFICULTIES);
  keys.forEach((keyName, i) => {
    const bx = VIEW_W / 2 - 330 + i * 228;
    drawButton(ctx, ui, 'diff-' + keyName, bx, 376, 204, 58,
      DIFFICULTIES[keyName].label, { primary: keyName === 'standard', fontSize: 21 });
    ctx.fillStyle = '#c9b98f';
    ctx.font = 'italic 13.5px Georgia, serif';
    ctx.fillText(DIFFICULTIES[keyName].note, bx + 102, 456);
  });
  ctx.fillStyle = '#a99a78';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Click a unit · blue = move · red = attack · Q ability · T threat zone · E end turn · H help', VIEW_W / 2, 510);
  ctx.fillText('Keyboard: arrows/WASD cursor · Enter select · Tab next unit · Space wait · M sound', VIEW_W / 2, 534);
}

export function drawHelp(ctx, state, ui) {
  ctx.fillStyle = 'rgba(10,10,8,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 300, 70, 680, 580);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2d98c';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('How to hold the ford', 340, 122);
  const rows = [
    ['Select & move', 'Click a Thornwarden (or Tab). Blue tiles are moves — the number is the terrain cost. The gold line previews your path.'],
    ['Attack', 'After moving, red tiles are in weapon range. Hover a foe for the full forecast: damage, hit %, crit, and the counterattack. Click to strike.'],
    ['Abilities [Q]', 'Knight braces (+DEF/evade), Archer volleys an area, Mage splashes neighbours, Cleric mends 12 HP, Lancer charges. 3-turn cooldown.'],
    ['Terrain', 'Thornwood +2 DEF/+20 evade · Hill +1 DEF, shooters +1 range & ATK · Ruined fort +3 DEF and heals · Ford exposes you (-10 evade) · River & crags block.'],
    ['Threat zone [T]', 'Red hatch = every tile the bandits could strike next turn. End your move outside it, or in deep cover.'],
    ['Turn order', 'The bar under the board is initiative, fastest first. Dim portraits have already acted.'],
    ['The reserve', 'Thin the bandits out and Vess calls three more from the toll road. The battle ends only when the ford is clear — or your wardens fall.'],
    ['Keys', 'Arrows/WASD cursor · Enter select/confirm · Esc cancel · Space wait · E end turn · M sound · R restart.'],
  ];
  let y = 156;
  for (const [title, body] of rows) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(title, 340, y);
    ctx.fillStyle = '#e8dcc0';
    ctx.font = '14.5px Georgia, serif';
    y = wrapText(ctx, body, 340, y + 20, 600, 18, 3) + 12;
  }
  drawButton(ctx, ui, 'close-help', VIEW_W / 2 - 110, 592, 220, 44, 'Back to battle', { primary: true, fontSize: 17 });
}

export function drawEndScreen(ctx, state, ui) {
  const won = state.phase === 'won';
  ctx.fillStyle = won ? 'rgba(20,32,18,0.66)' : 'rgba(32,14,10,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 360, 96, 560, 516);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffe9a8' : '#ffab94';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText(won ? 'THE FORD IS FREE' : 'THE FORD FALLS', VIEW_W / 2, 168);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText(won
    ? 'Vess yields the bridge. The toll bell rings for travellers again.'
    : 'The last Thornwarden falls, and the toll bell rings on.', VIEW_W / 2, 198);
  if (won) {
    ctx.fillStyle = '#f2d98c';
    ctx.font = 'bold 76px Georgia, serif';
    ctx.fillText(battleRating(state), VIEW_W / 2, 288);
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText('BATTLE RATING', VIEW_W / 2, 312);
  }
  const s = state.stats;
  const rows = [
    ['Turns taken', String(state.turn)],
    ['Bandits defeated', String(s.kills)],
    ['Thornwardens lost', String(s.losses)],
    ['Damage dealt / taken', s.damageDealt + ' / ' + s.damageTaken],
    ['Healing done', String(s.heals) + ' HP'],
    ['Difficulty', DIFFICULTIES[state.difficulty].label],
  ];
  let y = won ? 348 : 280;
  ctx.font = '16px Georgia, serif';
  for (const [label, value] of rows) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a99a78';
    ctx.fillText(label, 470, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f5ecd2';
    ctx.fillText(value, 810, y);
    y += 27;
  }
  drawButton(ctx, ui, 'play-again', VIEW_W / 2 - 150, 528, 300, 52, '↻  Fight again', { primary: true, fontSize: 20 });
}
