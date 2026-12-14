// render-units.js — every class a distinct silhouette: the knight's shield
// wall, the archer's hood and bow, the mage's ember staff, the cleric's
// dawn halo, the lancer on her mire-horse, and on the far bank a brute, a
// hexer, an ash wolf, and Captain Vess in her rust-red cape.

import { BOARD_X, BOARD_Y, TILE } from './config.js';
import { moraleStatus } from './state.js';

// High-contrast faction colours: dawn-teal and gold against toll-crimson,
// readable at a glance even in a thumbnail.
const PALETTES = {
  player: { main: '#0e7d99', dark: '#0a4a63', trim: '#ffd166', skin: '#f0c096', cloth: '#17a8c8' },
  enemy: { main: '#a82e1e', dark: '#641a10', trim: '#f0e2c8', skin: '#e0a878', cloth: '#c94a2e' },
};

function shadow(ctx, cx, cy, w) {
  ctx.fillStyle = 'rgba(20,30,16,0.38)';
  ctx.beginPath(); ctx.ellipse(cx, cy, w, w * 0.32, 0, 0, 7); ctx.fill();
}

function head(ctx, cx, cy, r, pal, hair) {
  ctx.fillStyle = pal.skin;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  if (hair) {
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.arc(cx, cy - r * 0.25, r, Math.PI, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#26221c';
  ctx.beginPath(); ctx.arc(cx + r * 0.45, cy, 1.3, 0, 7); ctx.fill();
}

function robe(ctx, cx, baseY, w, h, pal) {
  const g = ctx.createLinearGradient(cx - w, baseY - h, cx + w, baseY);
  g.addColorStop(0, pal.cloth);
  g.addColorStop(1, pal.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx - w, baseY);
  ctx.quadraticCurveTo(cx - w * 0.75, baseY - h * 0.7, cx - w * 0.42, baseY - h);
  ctx.lineTo(cx + w * 0.42, baseY - h);
  ctx.quadraticCurveTo(cx + w * 0.75, baseY - h * 0.7, cx + w, baseY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx - w + 2, baseY - 3); ctx.lineTo(cx + w - 2, baseY - 3); ctx.stroke();
}

function sword(ctx, x, y, len, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#dfe6ee';
  ctx.beginPath();
  ctx.moveTo(0, -2.4); ctx.lineTo(len - 5, -2.4); ctx.lineTo(len, 0); ctx.lineTo(len - 5, 2.4); ctx.lineTo(0, 2.4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9a45c';
  ctx.fillRect(-2, -5, 3.4, 10);
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(-8, -1.8, 6, 3.6);
  ctx.restore();
}

function bow(ctx, x, y, r, pal) {
  ctx.strokeStyle = '#6b4a2a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, -Math.PI * 0.42, Math.PI * 0.42); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,240,230,0.85)';
  ctx.lineWidth = 1.2;
  const ax = x + Math.cos(-Math.PI * 0.42) * r;
  const ay = y + Math.sin(-Math.PI * 0.42) * r;
  const bx = x + Math.cos(Math.PI * 0.42) * r;
  const by = y + Math.sin(Math.PI * 0.42) * r;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(x - 4, y); ctx.lineTo(bx, by); ctx.stroke();
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + r + 6, y); ctx.stroke();
  ctx.fillStyle = pal.trim;
  ctx.beginPath();
  ctx.moveTo(x + r + 6, y); ctx.lineTo(x + r - 1, y - 3.4); ctx.lineTo(x + r - 1, y + 3.4);
  ctx.closePath(); ctx.fill();
}

function staff(ctx, x, baseY, h, orb, glow) {
  ctx.strokeStyle = '#5a4028';
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(x, baseY); ctx.lineTo(x + 3, baseY - h); ctx.stroke();
  if (glow) {
    const g = ctx.createRadialGradient(x + 3, baseY - h - 4, 1, x + 3, baseY - h - 4, 15);
    g.addColorStop(0, glow);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x + 3, baseY - h - 4, 15, 0, 7); ctx.fill();
  }
  ctx.fillStyle = orb;
  ctx.beginPath(); ctx.arc(x + 3, baseY - h - 4, 5.4, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath(); ctx.arc(x + 1, baseY - h - 6, 1.8, 0, 7); ctx.fill();
}

function shield(ctx, x, y, w, h, pal, emblem) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#c8d2dc');
  g.addColorStop(1, '#7e8b98');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h * 0.55);
  ctx.quadraticCurveTo(x + w, y + h * 0.85, x + w / 2, y + h);
  ctx.quadraticCurveTo(x, y + h * 0.85, x, y + h * 0.55);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = pal.main;
  if (emblem === 'thorn') {
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 4);
    ctx.lineTo(x + w / 2 + 4.5, y + h * 0.45);
    ctx.lineTo(x + w / 2, y + h * 0.72);
    ctx.lineTo(x + w / 2 - 4.5, y + h * 0.45);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(x + w / 2, y + h * 0.38, 4.6, 0, 7); ctx.fill();
  }
}

function drawKnight(ctx, cx, baseY, pal, t) {
  robe(ctx, cx - 2, baseY, 13, 30, pal);
  ctx.fillStyle = '#aeb9c6';
  ctx.beginPath(); ctx.arc(cx - 2, baseY - 34, 8.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#39424e';
  ctx.fillRect(cx - 2, baseY - 36, 8, 3);
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(cx - 4, baseY - 42);
  ctx.quadraticCurveTo(cx - 14, baseY - 46 + Math.sin(t * 3) * 1.5, cx - 17, baseY - 36);
  ctx.stroke();
  shield(ctx, cx + 3, baseY - 30, 17, 27, pal, 'thorn');
  sword(ctx, cx - 12, baseY - 22, 24, -0.5);
}

function drawArcher(ctx, cx, baseY, pal) {
  robe(ctx, cx - 3, baseY, 11.5, 29, pal);
  head(ctx, cx - 2, baseY - 34, 7, pal, null);
  ctx.fillStyle = pal.dark;
  ctx.beginPath();
  ctx.arc(cx - 3, baseY - 35, 9, Math.PI * 0.85, Math.PI * 2.05);
  ctx.quadraticCurveTo(cx - 13, baseY - 24, cx - 8, baseY - 25);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6b4a2a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx - 11, baseY - 28); ctx.lineTo(cx - 14, baseY - 12); ctx.stroke();
  bow(ctx, cx + 6, baseY - 24, 15, pal);
}

function drawMage(ctx, cx, baseY, pal, t, hexer) {
  robe(ctx, cx - 3, baseY, 12.5, 30, pal);
  head(ctx, cx - 2, baseY - 34, 7, pal, hexer ? '#3c4a34' : '#5a4632');
  ctx.fillStyle = hexer ? '#33402c' : '#274b63';
  ctx.beginPath();
  ctx.moveTo(cx - 13, baseY - 38);
  ctx.quadraticCurveTo(cx - 2, baseY - 62, cx + (hexer ? 10 : 3), baseY - 56);
  ctx.quadraticCurveTo(cx + 6, baseY - 44, cx + 9, baseY - 38);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(cx - 13, baseY - 40, 23, 4);
  ctx.fillStyle = pal.trim;
  ctx.fillRect(cx - 10, baseY - 43, 17, 3.4);
  staff(ctx, cx + 10, baseY, 44, hexer ? '#9fe870' : '#ffb347',
    hexer ? 'rgba(140,255,120,0.5)' : 'rgba(255,150,60,0.55)');
  if (!hexer) {
    ctx.fillStyle = 'rgba(255,190,90,' + (0.55 + Math.sin(t * 6) * 0.25) + ')';
    ctx.beginPath(); ctx.arc(cx - 12, baseY - 18 + Math.sin(t * 4) * 2, 3, 0, 7); ctx.fill();
  }
}

function drawCleric(ctx, cx, baseY, pal, t) {
  const white = { main: pal.main, dark: '#b8a888', trim: '#e8c85a', skin: pal.skin, cloth: '#f0e8d8' };
  robe(ctx, cx - 2, baseY, 12, 30, white);
  head(ctx, cx - 1, baseY - 34, 7, pal, '#7a5a34');
  ctx.strokeStyle = 'rgba(255,215,110,' + (0.75 + Math.sin(t * 3.2) * 0.2) + ')';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(cx - 1, baseY - 46, 8.5, 3, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.moveTo(cx + 8, baseY - 8); ctx.lineTo(cx + 14, baseY - 30); ctx.stroke();
  const g = ctx.createRadialGradient(cx + 13, baseY - 33, 1, cx + 15, baseY - 32, 9);
  g.addColorStop(0, '#ffeeb0');
  g.addColorStop(1, '#c9a45c');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx + 15, baseY - 32, 6.4, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 2, baseY - 24); ctx.lineTo(cx - 2, baseY - 14);
  ctx.moveTo(cx - 6, baseY - 20); ctx.lineTo(cx + 2, baseY - 20);
  ctx.stroke();
}

function drawLancer(ctx, cx, baseY, pal, t) {
  // The mire-horse first: body, neck, legs mid-gallop, flowing tail.
  const bob = Math.sin(t * 5 + cx) * 1.2;
  ctx.strokeStyle = '#4c3a28';
  ctx.lineWidth = 4.4;
  ctx.lineCap = 'round';
  for (const [ox, bend] of [[-14, -6], [-8, 5], [10, 7], [16, -4]]) {
    ctx.beginPath();
    ctx.moveTo(cx + ox, baseY - 14 + bob);
    ctx.lineTo(cx + ox + bend, baseY - 1);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  const g = ctx.createLinearGradient(cx - 20, baseY - 30, cx + 20, baseY - 10);
  g.addColorStop(0, '#7a5a3c');
  g.addColorStop(1, '#543e28');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(cx, baseY - 20 + bob, 21, 10.5, 0, 0, 7); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + 13, baseY - 26 + bob);
  ctx.quadraticCurveTo(cx + 24, baseY - 38 + bob, cx + 30, baseY - 34 + bob);
  ctx.lineTo(cx + 27, baseY - 26 + bob);
  ctx.quadraticCurveTo(cx + 20, baseY - 20 + bob, cx + 16, baseY - 16 + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#33261a';
  ctx.beginPath();
  ctx.moveTo(cx + 12, baseY - 28 + bob);
  ctx.quadraticCurveTo(cx + 20, baseY - 42 + bob, cx + 27, baseY - 38 + bob);
  ctx.quadraticCurveTo(cx + 18, baseY - 34 + bob, cx + 15, baseY - 24 + bob);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#33261a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 20, baseY - 24 + bob);
  ctx.quadraticCurveTo(cx - 30, baseY - 16, cx - 27, baseY - 4);
  ctx.stroke();
  ctx.fillStyle = pal.main;
  ctx.fillRect(cx - 9, baseY - 31 + bob, 17, 9);
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(cx - 9, baseY - 31 + bob, 17, 9);
  // Rider with couched lance.
  robe(ctx, cx - 1, baseY - 26 + bob, 9.5, 20, pal);
  head(ctx, cx, baseY - 50 + bob, 6.4, pal, '#2e2a24');
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 8, baseY - 38 + bob);
  ctx.lineTo(cx + 34, baseY - 34 + bob);
  ctx.stroke();
  ctx.fillStyle = '#dfe6ee';
  ctx.beginPath();
  ctx.moveTo(cx + 34, baseY - 36.4 + bob);
  ctx.lineTo(cx + 42, baseY - 34 + bob);
  ctx.lineTo(cx + 34, baseY - 31.6 + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.trim;
  ctx.beginPath();
  ctx.moveTo(cx + 6, baseY - 37 + bob);
  ctx.lineTo(cx - 3, baseY - 33 + bob);
  ctx.lineTo(cx + 6, baseY - 31 + bob);
  ctx.closePath(); ctx.fill();
}

function drawBrute(ctx, cx, baseY, pal) {
  robe(ctx, cx - 2, baseY, 17, 34, pal);
  ctx.fillStyle = '#6b4a34';
  ctx.beginPath(); ctx.arc(cx - 2, baseY - 40, 8.6, 0, 7); ctx.fill();
  ctx.fillStyle = '#2e2118';
  ctx.fillRect(cx - 10, baseY - 47, 17, 6);
  ctx.fillStyle = '#26221c';
  ctx.beginPath(); ctx.arc(cx + 3, baseY - 39, 1.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#5a4028';
  ctx.lineWidth = 4.4;
  ctx.beginPath(); ctx.moveTo(cx + 10, baseY - 14); ctx.lineTo(cx + 18, baseY - 38); ctx.stroke();
  ctx.fillStyle = '#7e7a72';
  ctx.save();
  ctx.translate(cx + 19, baseY - 42);
  ctx.rotate(0.5);
  ctx.fillRect(-11, -7, 22, 14);
  ctx.fillStyle = '#948f84';
  ctx.fillRect(-11, -7, 22, 5);
  ctx.restore();
  shield(ctx, cx - 22, baseY - 26, 15, 24, pal, 'coin');
}

function drawSpearman(ctx, cx, baseY, pal) {
  robe(ctx, cx - 3, baseY, 12, 30, pal);
  ctx.fillStyle = '#9aa5b1';
  ctx.beginPath(); ctx.arc(cx - 2, baseY - 35, 8, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(cx - 10, baseY - 36, 16, 3);
  head(ctx, cx - 2, baseY - 32, 6.4, pal, null);
  shield(ctx, cx + 2, baseY - 28, 15, 25, pal, 'coin');
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx + 12, baseY); ctx.lineTo(cx + 17, baseY - 52); ctx.stroke();
  ctx.fillStyle = '#dfe6ee';
  ctx.beginPath();
  ctx.moveTo(cx + 14.6, baseY - 52); ctx.lineTo(cx + 17.6, baseY - 62); ctx.lineTo(cx + 19.6, baseY - 52);
  ctx.closePath(); ctx.fill();
}

function drawWolf(ctx, cx, baseY, pal, t) {
  const prowl = Math.sin(t * 4 + cx * 0.1) * 1;
  ctx.strokeStyle = '#3c3a38';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const [ox, bend] of [[-13, -4], [-7, 4], [9, 5], [15, -3]]) {
    ctx.beginPath();
    ctx.moveTo(cx + ox, baseY - 12 + prowl);
    ctx.lineTo(cx + ox + bend, baseY);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  const g = ctx.createLinearGradient(cx - 18, baseY - 26, cx + 18, baseY - 8);
  g.addColorStop(0, '#5c5852');
  g.addColorStop(1, '#35322e');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(cx, baseY - 17 + prowl, 19, 9.5, 0, 0, 7); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + 12, baseY - 22 + prowl);
  ctx.lineTo(cx + 26, baseY - 19 + prowl);
  ctx.lineTo(cx + 29, baseY - 13 + prowl);
  ctx.lineTo(cx + 18, baseY - 10 + prowl);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + 13, baseY - 23 + prowl);
  ctx.lineTo(cx + 15, baseY - 31 + prowl);
  ctx.lineTo(cx + 19, baseY - 24 + prowl);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#35322e';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(cx - 18, baseY - 20 + prowl);
  ctx.quadraticCurveTo(cx - 28, baseY - 24, cx - 29, baseY - 12);
  ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.arc(cx + 21, baseY - 18 + prowl, 1.9, 0, 7); ctx.fill();
  ctx.fillStyle = '#f0ead8';
  ctx.beginPath();
  ctx.moveTo(cx + 26, baseY - 13 + prowl);
  ctx.lineTo(cx + 24.4, baseY - 9 + prowl);
  ctx.lineTo(cx + 23, baseY - 13 + prowl);
  ctx.closePath(); ctx.fill();
  // Ember collar: the bandits' brand.
  ctx.strokeStyle = '#c9542e';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx + 14, baseY - 17 + prowl, 7, -0.6, 1.9); ctx.stroke();
}

function drawCaptain(ctx, cx, baseY, pal, t) {
  ctx.fillStyle = '#7e2a20';
  ctx.beginPath();
  ctx.moveTo(cx - 6, baseY - 38);
  ctx.quadraticCurveTo(cx - 24, baseY - 20 + Math.sin(t * 2.6) * 2, cx - 20, baseY);
  ctx.lineTo(cx - 4, baseY);
  ctx.closePath(); ctx.fill();
  robe(ctx, cx, baseY, 13.5, 33, pal);
  ctx.fillStyle = '#3c3a38';
  ctx.fillRect(cx - 9, baseY - 33, 19, 12);
  ctx.strokeStyle = '#e8c85a';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 9, baseY - 33, 19, 12);
  head(ctx, cx, baseY - 40, 7.4, pal, '#1e1a16');
  ctx.fillStyle = '#e8c85a';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(cx - 7 + i * 6, baseY - 45);
    ctx.lineTo(cx - 4 + i * 6, baseY - 53);
    ctx.lineTo(cx - 1 + i * 6, baseY - 45);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillRect(cx - 8, baseY - 46, 17, 3.4);
  sword(ctx, cx + 10, baseY - 24, 30, -0.25);
  shield(ctx, cx - 20, baseY - 27, 14, 23, pal, 'coin');
}

const DRAWERS = {
  knight: drawKnight,
  archer: drawArcher,
  skirmisher: drawArcher,
  mage: (ctx, cx, y, pal, t) => drawMage(ctx, cx, y, pal, t, false),
  hexer: (ctx, cx, y, pal, t) => drawMage(ctx, cx, y, pal, t, true),
  cleric: drawCleric,
  lancer: drawLancer,
  brute: drawBrute,
  spearman: drawSpearman,
  wolf: drawWolf,
  captain: drawCaptain,
};

export function drawUnitFigure(ctx, unit, cx, baseY, scale, time) {
  const pal = PALETTES[unit.side];
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale((unit.side === 'enemy' ? -1 : 1) * scale, scale);
  ctx.translate(-cx, -baseY);
  DRAWERS[unit.cls](ctx, cx, baseY, pal, time);
  ctx.restore();
}

export function drawUnits(ctx, state, ui) {
  const sorted = state.units.slice().sort((a, b) => a.py - b.py);
  for (const unit of sorted) {
    if (unit.dead && unit.deathT > 1.1) continue;
    const cx = BOARD_X + unit.px * TILE + TILE / 2 + unit.lungeX;
    const baseY = BOARD_Y + unit.py * TILE + TILE - 6 + unit.lungeY;
    const scale = unit.boss ? 1.58 : unit.cls === 'lancer' || unit.cls === 'wolf' ? 1.32 : 1.42;
    ctx.save();
    if (unit.dead) ctx.globalAlpha = Math.max(0, 1 - unit.deathT / 1.1);
    if (unit.acted && state.phase === 'player' && unit.side === 'player') ctx.globalAlpha *= 0.68;
    shadow(ctx, cx, baseY + 3, unit.cls === 'lancer' || unit.cls === 'wolf' ? 27 : 19);
    // Faction base disc with a brass rim: allegiance reads at a glance,
    // and every figure stands on its own little stage.
    const disc = ctx.createRadialGradient(cx, baseY + 1, 2, cx, baseY + 3, 21);
    disc.addColorStop(0, unit.side === 'player' ? 'rgba(23,168,200,0.5)' : 'rgba(201,74,46,0.52)');
    disc.addColorStop(1, unit.side === 'player' ? 'rgba(10,74,99,0.28)' : 'rgba(100,26,16,0.3)');
    ctx.fillStyle = disc;
    ctx.beginPath(); ctx.ellipse(cx, baseY + 3, 21, 7.5, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = unit.side === 'player' ? '#3fd2f0' : '#ff7a52';
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.ellipse(cx, baseY + 3, 21, 7.5, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,209,102,0.75)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(cx, baseY + 3, 17.5, 5.8, 0, 0, 7); ctx.stroke();
    // Enraged Vess burns; inspired heroes glow gold; the shaken waver.
    if (unit.enraged && !unit.dead) {
      const flick = 0.75 + Math.sin(state.time * 10) * 0.25;
      const aura = ctx.createRadialGradient(cx, baseY - 30, 4, cx, baseY - 30, 46);
      aura.addColorStop(0, 'rgba(255,106,58,' + 0.4 * flick + ')');
      aura.addColorStop(1, 'rgba(255,60,30,0)');
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(cx, baseY - 30, 46, 0, 7); ctx.fill();
    } else if (!unit.dead && moraleStatus(unit) === 'Inspired') {
      const aura = ctx.createRadialGradient(cx, baseY - 28, 4, cx, baseY - 28, 40);
      aura.addColorStop(0, 'rgba(255,217,102,0.32)');
      aura.addColorStop(1, 'rgba(255,217,102,0)');
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(cx, baseY - 28, 40, 0, 7); ctx.fill();
    }
    if (unit.braced > 0) {
      ctx.strokeStyle = 'rgba(140,220,255,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, baseY - 24, 29, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
      ctx.strokeStyle = 'rgba(140,220,255,0.35)';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(cx, baseY - 24, 29, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
    // Rim-light pass: a faction-coloured halo silhouette behind the
    // crisp figure, so every unit pops off the meadow at a glance.
    ctx.save();
    ctx.shadowColor = unit.side === 'player' ? 'rgba(63,210,240,0.95)' : 'rgba(255,106,66,0.95)';
    ctx.shadowBlur = unit.boss ? 20 : 13;
    drawUnitFigure(ctx, unit, cx, baseY, scale, state.time);
    ctx.restore();
    ctx.save();
    ctx.shadowColor = 'rgba(8,14,8,0.85)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    drawUnitFigure(ctx, unit, cx, baseY, scale, state.time);
    ctx.restore();
    if (unit.flash > 0) {
      ctx.globalAlpha = Math.min(0.75, unit.flash * 2);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(cx, baseY - 28, 21, 30, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (!unit.dead) {
      drawHpBar(ctx, unit, cx, baseY);
      drawNameplate(ctx, unit, cx, baseY, scale, state.time);
    }
  }
  drawEffects(ctx, state);
  drawProjectiles(ctx, state);
  drawFloaters(ctx, state);
}

function drawHpBar(ctx, unit, cx, baseY) {
  const w = 56;
  const x = cx - w / 2;
  const y = baseY + 9;
  ctx.fillStyle = 'rgba(10,14,8,0.92)';
  ctx.beginPath(); ctx.roundRect(x - 2.5, y - 2.5, w + 5, 15, 5); ctx.fill();
  ctx.strokeStyle = unit.side === 'player' ? '#3fd2f0' : '#ff7a52';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x - 2.5, y - 2.5, w + 5, 15, 5); ctx.stroke();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  const barGrad = ctx.createLinearGradient(x, y, x, y + 9);
  if (frac > 0.5) { barGrad.addColorStop(0, '#8ef08e'); barGrad.addColorStop(1, '#3fae4e'); }
  else if (frac > 0.25) { barGrad.addColorStop(0, '#ffe28a'); barGrad.addColorStop(1, '#d8a83a'); }
  else { barGrad.addColorStop(0, '#ff9a7a'); barGrad.addColorStop(1, '#d83a2a'); }
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = barGrad;
  ctx.fillRect(x, y, w * frac, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x, y, w * frac, 3);
  // Segment ticks every 10 HP.
  ctx.fillStyle = 'rgba(12,16,10,0.55)';
  for (let hp = 10; hp < unit.maxHp; hp += 10) {
    ctx.fillRect(x + (w * hp) / unit.maxHp - 0.7, y, 1.4, 10);
  }
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3.6;
  ctx.strokeStyle = 'rgba(10,14,8,0.92)';
  ctx.strokeText(unit.hp + '/' + unit.maxHp, cx, y + 9.4);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(unit.hp + '/' + unit.maxHp, cx, y + 9.4);
}

function drawNameplate(ctx, unit, cx, baseY, scale, time) {
  const label = unit.boss ? '★ ' + unit.name.toUpperCase() : unit.name;
  ctx.font = 'bold ' + (unit.boss ? 13 : 12.5) + 'px Georgia, serif';
  const w = ctx.measureText(label).width + 16;
  const y = baseY - 74 * scale + 4;
  ctx.fillStyle = unit.side === 'player' ? 'rgba(6,44,64,0.9)' : 'rgba(66,16,8,0.92)';
  ctx.beginPath(); ctx.roundRect(cx - w / 2, y - 13, w, 19, 9); ctx.fill();
  ctx.strokeStyle = unit.boss ? '#ffd166' : unit.side === 'player' ? '#3fd2f0' : '#ff7a52';
  ctx.lineWidth = unit.boss ? 2.4 : 1.8;
  ctx.beginPath(); ctx.roundRect(cx - w / 2, y - 13, w, 19, 9); ctx.stroke();
  ctx.fillStyle = '#fff6dc';
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, y + 1.6);
  // Morale marker beside the name: gold star, violet drop, rout flag.
  const status = moraleStatus(unit);
  if (status !== 'Steady') {
    const mx = cx + w / 2 + 9;
    const bob = Math.sin(time * 4 + cx) * 1.6;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(10,14,8,0.85)';
    const glyph = status === 'Inspired' ? '✦' : status === 'Shaken' ? '▼' : '⚑';
    ctx.strokeText(glyph, mx, y + 2 + bob);
    ctx.fillStyle = status === 'Inspired' ? '#ffd166' : status === 'Shaken' ? '#c9b8e8' : '#ff9a86';
    ctx.fillText(glyph, mx, y + 2 + bob);
  }
  if (unit.enraged) {
    ctx.font = 'bold 10px Georgia, serif';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(60,16,6,0.9)';
    ctx.strokeText('ENRAGED', cx, y - 15);
    ctx.fillStyle = '#ffab7a';
    ctx.fillText('ENRAGED', cx, y - 15);
  }
}

// Ability bursts: expanding rings, ember shards, mend sparkles, shield
// domes, volley rain, brazier flares. Aged in main's frame loop; frozen
// mid-burst for screenshots.
function drawEffects(ctx, state) {
  for (const e of state.effects) {
    const t = Math.min(1, e.t / e.life);
    const cx = BOARD_X + e.x * TILE + TILE / 2;
    const cy = BOARD_Y + e.y * TILE + TILE / 2;
    ctx.save();
    if (e.kind === 'nova' || e.kind === 'burst' || e.kind === 'flare') {
      const r = (14 + t * 52) * e.radius;
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 6 * (1 - t) + 1.5;
      ctx.beginPath(); ctx.ellipse(cx, cy + 12, r, r * 0.42, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,243,196,0.9)';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(cx, cy + 12, r * 0.72, r * 0.3, 0, 0, 7); ctx.stroke();
      // Ember shards flying outward.
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + e.x;
        const dist = r * (0.55 + (i % 3) * 0.22);
        const sx = cx + Math.cos(ang) * dist;
        const sy = cy + 6 + Math.sin(ang) * dist * 0.55 - t * 26;
        ctx.fillStyle = i % 2 ? e.color : '#fff3c4';
        ctx.beginPath(); ctx.arc(sx, sy, 3.4 * (1 - t) + 1, 0, 7); ctx.fill();
      }
      const core = ctx.createRadialGradient(cx, cy, 1, cx, cy, 30 * e.radius);
      core.addColorStop(0, 'rgba(255,240,200,' + 0.75 * (1 - t) + ')');
      core.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = core;
      ctx.beginPath(); ctx.arc(cx, cy, 30 * e.radius, 0, 7); ctx.fill();
    } else if (e.kind === 'mend') {
      ctx.globalAlpha = 1 - t * 0.7;
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + state.time * 1.5;
        const sx = cx + Math.cos(ang) * 20;
        const sy = cy + 18 - t * 52 - (i % 3) * 9;
        ctx.fillStyle = i % 2 ? '#8ef0a8' : '#fff3c4';
        ctx.beginPath(); ctx.arc(sx, sy, 2.8, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(142,240,168,0.8)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(sx - 4, sy); ctx.lineTo(sx + 4, sy);
        ctx.moveTo(sx, sy - 4); ctx.lineTo(sx, sy + 4);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(142,240,168,' + (1 - t) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy + 20, 12 + t * 20, 5 + t * 8, 0, 0, 7); ctx.stroke();
    } else if (e.kind === 'shield') {
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = '#8cdcff';
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(cx, cy + 8, 20 + t * 16, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
      ctx.strokeStyle = 'rgba(140,220,255,0.45)';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(cx, cy + 8, 20 + t * 16, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else if (e.kind === 'volley') {
      ctx.globalAlpha = 1 - t * 0.5;
      for (let i = 0; i < 14; i++) {
        const ox = ((i * 37) % 74) - 37;
        const oy = ((i * 23) % 44) - 22;
        const fall = (t * 90 + i * 9) % 70;
        const ax = cx + ox + fall * 0.35;
        const ay = cy - 64 + fall + oy * 0.4;
        ctx.strokeStyle = '#e8ddc0';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(ax - 7, ay - 12); ctx.lineTo(ax, ay); ctx.stroke();
        ctx.fillStyle = '#dfe6ee';
        ctx.beginPath();
        ctx.moveTo(ax - 2.6, ay - 1); ctx.lineTo(ax + 1.6, ay + 2.6); ctx.lineTo(ax + 1, ay - 3);
        ctx.closePath(); ctx.fill();
      }
    } else if (e.kind === 'slash') {
      // A crescent slash arc sweeping across the victim, with impact
      // sparks — melee you can feel from the thumbnail.
      ctx.globalAlpha = 1 - t * 0.85;
      const sweep = -0.9 + t * 1.9;
      for (const [r, width, alpha] of [[34, 11, 0.35], [34, 6, 0.75], [30, 2.6, 1]]) {
        ctx.strokeStyle = e.color;
        ctx.globalAlpha = (1 - t * 0.85) * alpha;
        ctx.lineWidth = width * e.radius;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy - 14, r * e.radius, sweep - 0.85, sweep + 0.25);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + 0.3;
        const r0 = 10 + t * 26;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r0, cy - 14 + Math.sin(ang) * r0 * 0.85);
        ctx.lineTo(cx + Math.cos(ang) * (r0 + 13), cy - 14 + Math.sin(ang) * (r0 + 13) * 0.85);
        ctx.stroke();
      }
    } else if (e.kind === 'splash') {
      // Surge water erupting around a wader: foam ring + droplets.
      ctx.globalAlpha = 1 - t * 0.6;
      ctx.strokeStyle = 'rgba(220,245,255,0.95)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 20, (14 + t * 30) * e.radius, (6 + t * 12) * e.radius, 0, 0, 7);
      ctx.stroke();
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2;
        const dist = (10 + t * 30) * e.radius;
        const sx = cx + Math.cos(ang) * dist;
        const sy = cy + 16 + Math.sin(ang) * dist * 0.4 - Math.sin(t * Math.PI) * 30 - (i % 3) * 6;
        ctx.fillStyle = i % 2 ? '#c8ecff' : '#ffffff';
        ctx.beginPath(); ctx.arc(sx, sy, 3.2, 0, 7); ctx.fill();
      }
    } else if (e.kind === 'hit') {
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + 0.4;
        const r0 = 8 + t * 16;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r0, cy - 8 + Math.sin(ang) * r0 * 0.8);
        ctx.lineTo(cx + Math.cos(ang) * (r0 + 9), cy - 8 + Math.sin(ang) * (r0 + 9) * 0.8);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawProjectiles(ctx, state) {
  for (const p of state.projectiles) {
    const t = p.t / p.life;
    const pos = (tt) => ({
      x: p.x0 + (p.x1 - p.x0) * tt,
      y: p.y0 + (p.y1 - p.y0) * tt - Math.sin(tt * Math.PI) * p.arc,
    });
    const here = pos(t);
    // Motion trail: fading ghosts along the arc just flown.
    for (let i = 1; i <= 5; i++) {
      const ghost = pos(Math.max(0, t - i * 0.045));
      ctx.save();
      ctx.globalAlpha = 0.32 - i * 0.055;
      ctx.fillStyle = p.kind === 'arrow' ? '#f5ecd2' : p.kind === 'hex' ? '#9fe870' : '#ffb347';
      ctx.beginPath(); ctx.arc(ghost.x, ghost.y, 5.5 - i * 0.7, 0, 7); ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(here.x, here.y);
    const ahead = pos(Math.min(1, t + 0.03));
    ctx.rotate(Math.atan2(ahead.y - here.y, ahead.x - here.x));
    if (p.kind === 'arrow') {
      ctx.strokeStyle = '#8a6a42';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(11, 0); ctx.stroke();
      ctx.fillStyle = '#e8f0f8';
      ctx.beginPath(); ctx.moveTo(11, -4); ctx.lineTo(19, 0); ctx.lineTo(11, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c94a3a';
      ctx.beginPath();
      ctx.moveTo(-15, 0); ctx.lineTo(-21, -6); ctx.lineTo(-18, 0); ctx.lineTo(-21, 6);
      ctx.closePath(); ctx.fill();
    } else {
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 19);
      g.addColorStop(0, p.kind === 'hex' ? 'rgba(190,255,160,0.95)' : 'rgba(255,220,140,0.95)');
      g.addColorStop(0.45, p.kind === 'hex' ? 'rgba(120,230,90,0.55)' : 'rgba(255,150,60,0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 19, 0, 7); ctx.fill();
      ctx.fillStyle = p.kind === 'hex' ? '#c8ffb0' : '#fff0c0';
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.fill();
      ctx.fillStyle = p.kind === 'hex' ? '#9fe870' : '#ffb347';
      ctx.beginPath(); ctx.arc(-2, 2, 3.4, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
}

function drawFloaters(ctx, state) {
  for (const f of state.floaters) {
    const t = f.t / f.life;
    const cx = BOARD_X + f.x * TILE + TILE / 2 + (f.dx || 0);
    const cy = BOARD_Y + f.y * TILE + 8 - t * 40 + (f.dy || 0);
    // Pop in oversized, settle, then fade — damage you cannot miss.
    const pop = t < 0.16 ? 0.75 + (t / 0.16) * 0.37 : t < 0.3 ? 1.12 - ((t - 0.16) / 0.14) * 0.12 : 1;
    ctx.save();
    ctx.globalAlpha = t < 0.72 ? 1 : 1 - (t - 0.72) / 0.28;
    ctx.translate(cx, cy);
    ctx.scale(pop, pop);
    ctx.font = 'bold ' + (f.big ? 30 : 21) + 'px Georgia, serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(f.text).width + 20;
    ctx.fillStyle = 'rgba(14,10,6,0.72)';
    ctx.beginPath(); ctx.roundRect(-w / 2, -27, w, 36, 10); ctx.fill();
    ctx.strokeStyle = f.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(-w / 2, -27, w, 36, 10); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(20,16,10,0.9)';
    ctx.strokeText(f.text, 0, 0);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, 0, 0);
    ctx.restore();
  }
}
