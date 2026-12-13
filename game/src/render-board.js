// render-board.js — the Sunken Ford itself: meadow, thornwood, hills, the
// river with its bridge and ford, the old road, and Vess's ruined fort.
// All procedural canvas art; a hash of the tile coords keeps every blade
// of grass in the same place every frame.

import { BOARD_X, BOARD_Y, COLS, ROWS, TILE } from './config.js';
import { key, terrainChar } from './pathfinding.js';

export function tileCenter(x, y) {
  return { cx: BOARD_X + x * TILE + TILE / 2, cy: BOARD_Y + y * TILE + TILE / 2 };
}

function hash(x, y, n) {
  let h = (x * 374761393 + y * 668265263 + n * 974634211) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function meadow(ctx, px, py, x, y, tone) {
  const grad = ctx.createLinearGradient(px, py, px, py + TILE);
  grad.addColorStop(0, tone ? '#7fa653' : '#86ad58');
  grad.addColorStop(1, tone ? '#6d9447' : '#749c4b');
  ctx.fillStyle = grad;
  ctx.fillRect(px, py, TILE, TILE);
  if (hash(x, y, 55) > 0.55) {
    ctx.fillStyle = 'rgba(122,102,62,0.20)';
    ctx.beginPath();
    ctx.ellipse(px + 14 + hash(x, y, 56) * 32, py + 16 + hash(x, y, 57) * 30,
      10 + hash(x, y, 58) * 9, 5 + hash(x, y, 59) * 4, hash(x, y, 60), 0, 7);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(46,74,28,0.5)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 7; i++) {
    const gx = px + 5 + hash(x, y, i) * (TILE - 10);
    const gy = py + 8 + hash(x, y, i + 20) * (TILE - 14);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + 2, gy - 6, gx + 4 + hash(x, y, i + 40) * 3, gy - 9);
    ctx.stroke();
  }
  if (hash(x, y, 77) > 0.72) {
    ctx.fillStyle = hash(x, y, 78) > 0.5 ? '#f2d16b' : '#e8e4f5';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(px + 10 + hash(x, y, 80 + i) * 40, py + 10 + hash(x, y, 90 + i) * 40, 2.2, 0, 7);
      ctx.fill();
    }
  }
}

function thornTree(ctx, cx, cy, s, seed) {
  ctx.fillStyle = 'rgba(30,45,20,0.35)';
  ctx.beginPath(); ctx.ellipse(cx + 3, cy + 12 * s, 15 * s, 5 * s, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#4a3520';
  ctx.lineWidth = 4 * s;
  ctx.beginPath(); ctx.moveTo(cx, cy + 13 * s); ctx.lineTo(cx + (seed - 0.5) * 6, cy - 4 * s); ctx.stroke();
  const blobs = [[0, -14, 15], [-11, -6, 11], [11, -7, 12], [-4, -20, 10], [6, -18, 9]];
  for (const [ox, oy, r] of blobs) {
    const g = ctx.createRadialGradient(cx + ox * s - 4, cy + oy * s - 5, 2, cx + ox * s, cy + oy * s, r * s);
    g.addColorStop(0, '#4e7d3a');
    g.addColorStop(1, '#2c5226');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx + ox * s, cy + oy * s, r * s, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(214,120,90,0.8)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(cx + (hash(seed * 99, i, 3) - 0.5) * 30 * s, cy - 8 * s + (hash(i, seed * 77, 4) - 0.5) * 20 * s, 1.8, 0, 7);
    ctx.fill();
  }
}

function hill(ctx, px, py, x, y) {
  meadow(ctx, px, py, x, y, true);
  const cx = px + TILE / 2;
  const cy = py + TILE / 2 + 8;
  const g = ctx.createLinearGradient(px, py, px, py + TILE);
  g.addColorStop(0, '#b7a06b');
  g.addColorStop(0.55, '#9a8552');
  g.addColorStop(1, '#7c6c40');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(px + 4, py + TILE - 6);
  ctx.quadraticCurveTo(cx - 16, py + 8, cx, py + 7);
  ctx.quadraticCurveTo(cx + 18, py + 9, px + TILE - 4, py + TILE - 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,72,38,0.55)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(cx, cy + 16, 12 + i * 9, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  }
  ctx.fillStyle = '#8d8d84';
  ctx.beginPath();
  ctx.moveTo(cx - 13, py + 30); ctx.lineTo(cx - 6, py + 20); ctx.lineTo(cx + 1, py + 30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a9a99d';
  ctx.beginPath();
  ctx.moveTo(cx + 8, py + 36); ctx.lineTo(cx + 14, py + 27); ctx.lineTo(cx + 20, py + 36);
  ctx.closePath(); ctx.fill();
}

function river(ctx, px, py, x, y, time, shallow) {
  const g = ctx.createLinearGradient(px, py, px + TILE, py);
  g.addColorStop(0, shallow ? '#5d9db8' : '#2e6d96');
  g.addColorStop(0.5, shallow ? '#7db8cc' : '#3d86b3');
  g.addColorStop(1, shallow ? '#5d9db8' : '#2a6288');
  ctx.fillStyle = g;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = 'rgba(220,245,255,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const wy = py + 12 + i * 18 + Math.sin(time * 1.6 + x + y * 2 + i * 2.1) * 2.5;
    ctx.beginPath();
    for (let s = 0; s <= 4; s++) {
      const wx = px + 6 + s * 12;
      const yy = wy + Math.sin(time * 2.2 + s * 1.4 + y) * 2;
      if (s === 0) ctx.moveTo(wx, yy); else ctx.lineTo(wx, yy);
    }
    ctx.stroke();
  }
  if (shallow) {
    ctx.fillStyle = '#9b968a';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(px + 10 + hash(x, y, i + 5) * 40, py + 10 + hash(x, y, i + 15) * 40,
        6 + hash(x, y, i) * 5, 4, hash(x, y, i + 30), 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 9px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('FORD', px + TILE / 2, py + TILE - 5);
  }
  ctx.fillStyle = 'rgba(240,230,190,0.5)';
  ctx.fillRect(px, py, 3, TILE);
  ctx.fillRect(px + TILE - 3, py, 3, TILE);
}

function bridge(ctx, px, py, x, y, time) {
  river(ctx, px, py, x, y, time, false);
  ctx.fillStyle = '#8a7a63';
  ctx.fillRect(px, py + 10, TILE, TILE - 20);
  ctx.fillStyle = '#9c8a6f';
  ctx.fillRect(px, py + 14, TILE, TILE - 28);
  ctx.strokeStyle = 'rgba(70,58,40,0.6)';
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(px + i * 15, py + 14); ctx.lineTo(px + i * 15, py + TILE - 14); ctx.stroke();
  }
  ctx.fillStyle = '#6f5f49';
  ctx.fillRect(px, py + 7, TILE, 5);
  ctx.fillRect(px, py + TILE - 12, TILE, 5);
  for (const ox of [4, 26, 48]) {
    ctx.fillRect(px + ox, py + 4, 6, 10);
    ctx.fillRect(px + ox, py + TILE - 14, 6, 10);
  }
}

function road(ctx, px, py, x, y) {
  meadow(ctx, px, py, x, y, false);
  ctx.fillStyle = '#c2ab7d';
  ctx.fillRect(px, py + 16, TILE, 28);
  ctx.fillStyle = '#b19868';
  ctx.fillRect(px, py + 16, TILE, 4);
  ctx.fillRect(px, py + 40, TILE, 4);
  ctx.fillStyle = 'rgba(120,96,58,0.7)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(px + 6 + hash(x, y, i + 3) * 48, py + 22 + hash(x, y, i + 13) * 16, 2, 0, 7);
    ctx.fill();
  }
}

function fort(ctx, px, py, x, y) {
  meadow(ctx, px, py, x, y, true);
  ctx.fillStyle = '#7e7a72';
  ctx.fillRect(px + 7, py + 12, TILE - 14, TILE - 20);
  ctx.fillStyle = '#948f84';
  ctx.fillRect(px + 7, py + 12, TILE - 14, 10);
  for (const ox of [7, 22, 37]) ctx.fillRect(px + ox, py + 4, 10, 12);
  ctx.fillStyle = '#5d594f';
  ctx.fillRect(px + 24, py + 32, 12, 20);
  ctx.strokeStyle = 'rgba(50,46,40,0.55)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(px + 7, py + 26 + i * 9); ctx.lineTo(px + TILE - 7, py + 26 + i * 9); ctx.stroke();
  }
  // Vess's toll banner: a black coin on rust-red.
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(px + TILE / 2, py + 2); ctx.lineTo(px + TILE / 2, py + 26); ctx.stroke();
  ctx.fillStyle = '#a03c2e';
  ctx.beginPath();
  ctx.moveTo(px + TILE / 2, py + 3);
  ctx.lineTo(px + TILE / 2 + 17, py + 8);
  ctx.lineTo(px + TILE / 2, py + 15);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath(); ctx.arc(px + TILE / 2 + 6, py + 8.5, 3, 0, 7); ctx.fill();
}

function crags(ctx, px, py, x, y) {
  meadow(ctx, px, py, x, y, true);
  const peaks = [[14, 48, 30, 12], [30, 52, 48, 6], [44, 50, 56, 20]];
  for (const [bx, by, tx, ty] of peaks) {
    const g = ctx.createLinearGradient(px + bx, py + ty, px + tx, py + by);
    g.addColorStop(0, '#9a9a92');
    g.addColorStop(1, '#62625c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(px + bx - 12, py + by);
    ctx.lineTo(px + tx - 14, py + ty);
    ctx.lineTo(px + tx - 2, py + by);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.moveTo(px + tx - 19, py + ty + 9);
    ctx.lineTo(px + tx - 14, py + ty);
    ctx.lineTo(px + tx - 9, py + ty + 9);
    ctx.lineTo(px + tx - 14, py + ty + 6);
    ctx.closePath(); ctx.fill();
  }
}

export function drawBoard(ctx, state, ui) {
  // Board frame and drop shadow.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#24351f';
  ctx.fillRect(BOARD_X - 6, BOARD_Y - 6, COLS * TILE + 12, ROWS * TILE + 12);
  ctx.restore();
  ctx.strokeStyle = '#c9a45c';
  ctx.lineWidth = 2;
  ctx.strokeRect(BOARD_X - 6, BOARD_Y - 6, COLS * TILE + 12, ROWS * TILE + 12);

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const px = BOARD_X + x * TILE;
      const py = BOARD_Y + y * TILE;
      const ch = terrainChar(x, y);
      if (ch === 'F') { meadow(ctx, px, py, x, y, true); thornTree(ctx, px + 20, py + 34, 0.95, hash(x, y, 1)); thornTree(ctx, px + 42, py + 40, 0.7, hash(x, y, 2)); }
      else if (ch === 'H') hill(ctx, px, py, x, y);
      else if (ch === 'W') river(ctx, px, py, x, y, state.time, false);
      else if (ch === 'S') river(ctx, px, py, x, y, state.time, true);
      else if (ch === 'B') bridge(ctx, px, py, x, y, state.time);
      else if (ch === 'R') road(ctx, px, py, x, y);
      else if (ch === 'T') fort(ctx, px, py, x, y);
      else if (ch === 'M') crags(ctx, px, py, x, y);
      else meadow(ctx, px, py, x, y, (x + y) % 2 === 0);
      ctx.strokeStyle = 'rgba(30,45,24,0.28)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
    }
  }
  drawOverlays(ctx, state, ui);
}

// Move / attack / threat overlays sit under the units but over the ground,
// translucent enough that the terrain still reads through them.
function drawOverlays(ctx, state, ui) {
  if (ui.threat) {
    ctx.fillStyle = 'rgba(214,48,49,0.13)';
    for (const k of ui.threat) {
      const [x, y] = k.split(',').map(Number);
      const px = BOARD_X + x * TILE;
      const py = BOARD_Y + y * TILE;
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(214,48,49,0.20)';
      ctx.beginPath();
      ctx.moveTo(px + 4, py + TILE - 4); ctx.lineTo(px + TILE - 4, py + 4);
      ctx.stroke();
    }
  }
  if (ui.moveTiles) {
    for (const tile of ui.moveTiles.values()) {
      const px = BOARD_X + tile.x * TILE;
      const py = BOARD_Y + tile.y * TILE;
      ctx.fillStyle = tile.cost === 0 ? 'rgba(255,225,130,0.35)' : 'rgba(64,140,255,0.34)';
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(160,205,255,0.85)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
      if (tile.cost > 0) {
        ctx.fillStyle = 'rgba(235,245,255,0.95)';
        ctx.font = 'bold 11px Georgia, serif';
        ctx.textAlign = 'left';
        ctx.fillText(String(tile.cost), px + 6, py + 15);
      }
    }
  }
  if (ui.attackTiles) {
    for (const tile of ui.attackTiles) {
      const px = BOARD_X + tile.x * TILE;
      const py = BOARD_Y + tile.y * TILE;
      ctx.fillStyle = 'rgba(255,64,52,' + (ui.attackAlpha || 0.3) + ')';
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(255,140,120,0.9)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
  }
  if (ui.healTiles) {
    for (const tile of ui.healTiles) {
      const px = BOARD_X + tile.x * TILE;
      const py = BOARD_Y + tile.y * TILE;
      ctx.fillStyle = 'rgba(80,230,140,0.30)';
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(170,255,200,0.9)';
      ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
  }
  if (ui.pathPreview && ui.pathPreview.length > 1) {
    ctx.strokeStyle = 'rgba(255,240,180,0.95)';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ui.pathPreview.forEach((step, i) => {
      const c = tileCenter(step.x, step.y);
      if (i === 0) ctx.moveTo(c.cx, c.cy); else ctx.lineTo(c.cx, c.cy);
    });
    ctx.stroke();
    const end = ui.pathPreview[ui.pathPreview.length - 1];
    const c = tileCenter(end.x, end.y);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(c.cx, c.cy, 6, 0, 7); ctx.fill();
  }
  // Hover / keyboard cursor.
  const cursor = ui.cursor;
  if (cursor) {
    const px = BOARD_X + cursor.x * TILE;
    const py = BOARD_Y + cursor.y * TILE;
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 3;
    const L = 14;
    for (const [ox, oy, dx, dy] of [[0, 0, 1, 1], [TILE, 0, -1, 1], [0, TILE, 1, -1], [TILE, TILE, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(px + ox + dx * L, py + oy);
      ctx.lineTo(px + ox, py + oy);
      ctx.lineTo(px + ox, py + oy + dy * L);
      ctx.stroke();
    }
  }
  if (ui.selected) {
    const c = tileCenter(ui.selected.x, ui.selected.y);
    const pulse = 24 + Math.sin(state.time * 5) * 2.5;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(c.cx, c.cy + 16, pulse, 10, 0, 0, 7); ctx.stroke();
  }
}

export function tileKey(x, y) {
  return key(x, y);
}
