// render-board.js — the Sunken Ford itself, painted rich: mottled meadow
// with dirt, stone and wildflowers; thornwood canopies; contour hills; a
// deep river with foam banks and reeds; a torch-lit stone bridge; a
// cobbled road; Vess's ruined fort with its toll banner; the two Dawn
// Braziers; dawn light, drifting pollen and a vignette over it all.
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

const MEADOW_TONES = [
  ['#93bc62', '#6f9a44'], ['#86b256', '#648c3e'], ['#9ec46e', '#779e4a'],
  ['#7fae52', '#5d8638'], ['#8fb25c', '#6a9442'], ['#a8c878', '#7fa653'],
];

function meadow(ctx, px, py, x, y, tone) {
  const pair = MEADOW_TONES[Math.floor(hash(x, y, 61) * MEADOW_TONES.length)];
  const grad = ctx.createLinearGradient(px, py, px + TILE * 0.4, py + TILE);
  grad.addColorStop(0, tone ? pair[1] : pair[0]);
  grad.addColorStop(1, tone ? pair[0] : pair[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(px, py, TILE, TILE);
  // Mottled patches of darker and sunlit grass.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2
      ? 'rgba(44,78,28,0.30)' : 'rgba(212,232,140,0.24)';
    ctx.beginPath();
    ctx.ellipse(px + 8 + hash(x, y, 50 + i) * 44, py + 8 + hash(x, y, 54 + i) * 44,
      9 + hash(x, y, 58 + i) * 13, 5 + hash(x, y, 62 + i) * 7, hash(x, y, 66 + i) * 3, 0, 7);
    ctx.fill();
  }
  // Worn dirt showing through.
  if (hash(x, y, 55) > 0.45) {
    ctx.fillStyle = 'rgba(128,104,64,0.34)';
    ctx.beginPath();
    ctx.ellipse(px + 12 + hash(x, y, 56) * 36, py + 14 + hash(x, y, 57) * 34,
      8 + hash(x, y, 58) * 10, 4 + hash(x, y, 59) * 5, hash(x, y, 60), 0, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(96,76,44,0.5)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(px + 10 + hash(x, y, 120 + i) * 40, py + 12 + hash(x, y, 130 + i) * 36, 1.6, 0, 7);
      ctx.fill();
    }
  }
  // Grass tufts, two strokes each, sunlit tips.
  for (let i = 0; i < 16; i++) {
    const gx = px + 4 + hash(x, y, i) * (TILE - 8);
    const gy = py + 9 + hash(x, y, i + 20) * (TILE - 13);
    const lean = (hash(x, y, i + 40) - 0.5) * 6;
    ctx.strokeStyle = i % 3 ? 'rgba(46,80,30,0.55)' : 'rgba(140,180,84,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + lean * 0.4, gy - 6, gx + lean, gy - 10);
    ctx.moveTo(gx + 3, gy);
    ctx.quadraticCurveTo(gx + 3 - lean * 0.3, gy - 5, gx + 3 - lean, gy - 8);
    ctx.stroke();
  }
  // Wildflowers and a stray stone here and there.
  if (hash(x, y, 77) > 0.55) {
    const petal = ['#f2d16b', '#e8e4f5', '#e88bb0', '#ffffff'][Math.floor(hash(x, y, 78) * 4)];
    for (let i = 0; i < 4; i++) {
      const fx = px + 8 + hash(x, y, 80 + i) * 44;
      const fy = py + 8 + hash(x, y, 90 + i) * 44;
      ctx.fillStyle = petal;
      for (let p = 0; p < 4; p++) {
        ctx.beginPath();
        ctx.arc(fx + Math.cos(p * 1.57) * 2.2, fy + Math.sin(p * 1.57) * 2.2, 1.9, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = '#e8a83a';
      ctx.beginPath(); ctx.arc(fx, fy, 1.5, 0, 7); ctx.fill();
    }
  }
  if (hash(x, y, 101) > 0.72) {
    const sx = px + 10 + hash(x, y, 102) * 40;
    const sy = py + 42 + hash(x, y, 103) * 12;
    ctx.fillStyle = 'rgba(30,45,20,0.3)';
    ctx.beginPath(); ctx.ellipse(sx + 2, sy + 3, 8, 3, 0, 0, 7); ctx.fill();
    const g = ctx.createLinearGradient(sx, sy - 7, sx, sy + 3);
    g.addColorStop(0, '#a8a89c');
    g.addColorStop(1, '#6e6e64');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(sx - 8, sy + 3); ctx.lineTo(sx - 4, sy - 6); ctx.lineTo(sx + 3, sy - 8);
    ctx.lineTo(sx + 8, sy + 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(120,160,80,0.55)';
    ctx.beginPath(); ctx.ellipse(sx - 1, sy - 5, 4.5, 2.2, -0.4, 0, 7); ctx.fill();
  }
}

// Corner decor so open ground never reads empty: bush, stump, mushrooms,
// broken pillar, fence run — kept to the tile edges, clear of the unit.
function decor(ctx, px, py, x, y) {
  const kind = hash(x, y, 201);
  const cx = px + (hash(x, y, 202) > 0.5 ? 11 : TILE - 11);
  const cy = py + (hash(x, y, 203) > 0.5 ? 12 : TILE - 10);
  ctx.fillStyle = 'rgba(30,45,20,0.32)';
  ctx.beginPath(); ctx.ellipse(cx + 2, cy + 5, 11, 4, 0, 0, 7); ctx.fill();
  if (kind < 0.34) {
    // Berry bush.
    for (const [ox, oy, r] of [[0, -4, 9], [-7, 1, 7], [7, 1, 7], [0, 2, 8]]) {
      const g = ctx.createRadialGradient(cx + ox - 3, cy + oy - 4, 1, cx + ox, cy + oy, r);
      g.addColorStop(0, '#5d8f42');
      g.addColorStop(1, '#33582a');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#c94a5a';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(cx + (hash(x, y, 210 + i) - 0.5) * 18, cy - 2 + (hash(x, y, 220 + i) - 0.5) * 12, 1.8, 0, 7);
      ctx.fill();
    }
  } else if (kind < 0.55) {
    // Old stump with rings and mushrooms.
    ctx.fillStyle = '#7a5c3a';
    ctx.fillRect(cx - 7, cy - 4, 14, 9);
    ctx.fillStyle = '#c9a878';
    ctx.beginPath(); ctx.ellipse(cx, cy - 4, 7.5, 3.4, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(122,92,58,0.8)';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.ellipse(cx, cy - 4, 4.6, 2, 0, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy - 4, 2.2, 1, 0, 0, 7); ctx.stroke();
    for (const ox of [-10, 9]) {
      ctx.fillStyle = '#e8ddc8';
      ctx.fillRect(cx + ox - 1.2, cy + 1, 2.4, 4);
      ctx.fillStyle = '#b84a3a';
      ctx.beginPath(); ctx.arc(cx + ox, cy + 1, 3.6, Math.PI, 0); ctx.fill();
    }
  } else if (kind < 0.76) {
    // Broken pillar of the old toll road.
    const g = ctx.createLinearGradient(cx - 6, cy - 16, cx + 6, cy + 6);
    g.addColorStop(0, '#b0aa9c');
    g.addColorStop(1, '#777264');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 5.5, cy - 14, 11, 19);
    ctx.fillRect(cx - 7.5, cy + 3, 15, 4);
    ctx.fillStyle = '#8f8a7c';
    ctx.beginPath();
    ctx.moveTo(cx - 5.5, cy - 14); ctx.lineTo(cx + 1, cy - 19); ctx.lineTo(cx + 5.5, cy - 13);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(70,66,58,0.6)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy - 12); ctx.lineTo(cx + 1, cy - 4); ctx.lineTo(cx - 1, cy + 3);
    ctx.stroke();
    ctx.fillStyle = 'rgba(96,140,70,0.65)';
    ctx.beginPath(); ctx.ellipse(cx + 4, cy - 8, 3.4, 6, 0.3, 0, 7); ctx.fill();
  } else {
    // Split-rail fence corner.
    ctx.strokeStyle = '#6b4e2e';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    const dir = cx < px + TILE / 2 ? 1 : -1;
    for (const oy of [-7, -1]) {
      ctx.beginPath();
      ctx.moveTo(cx - dir * 2, cy + oy);
      ctx.lineTo(cx + dir * 17, cy + oy + 3);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#543e24';
    ctx.fillRect(cx - 2.4, cy - 11, 4.8, 17);
    ctx.fillRect(cx + dir * 14 - 2.4, cy - 8, 4.8, 15);
  }
}

function thornTree(ctx, cx, cy, s, seed) {
  ctx.fillStyle = 'rgba(24,40,18,0.42)';
  ctx.beginPath(); ctx.ellipse(cx + 5, cy + 14 * s, 18 * s, 6 * s, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#43301c';
  ctx.lineWidth = 5 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 15 * s);
  ctx.quadraticCurveTo(cx + (seed - 0.5) * 8, cy + 2 * s, cx + (seed - 0.5) * 7, cy - 6 * s);
  ctx.stroke();
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 4 * s); ctx.lineTo(cx - 10 * s, cy - 6 * s);
  ctx.moveTo(cx, cy + 2 * s); ctx.lineTo(cx + 11 * s, cy - 8 * s);
  ctx.stroke();
  ctx.lineCap = 'butt';
  const blobs = [[0, -17, 17], [-13, -8, 12.5], [13, -9, 13.5], [-5, -24, 11], [7, -22, 10], [0, -8, 13]];
  for (const [ox, oy, r] of blobs) {
    const g = ctx.createRadialGradient(cx + ox * s - 5, cy + oy * s - 6, 2, cx + ox * s, cy + oy * s, r * s);
    g.addColorStop(0, '#63924a');
    g.addColorStop(0.6, '#3f6d32');
    g.addColorStop(1, '#264a22');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx + ox * s, cy + oy * s, r * s, 0, 7); ctx.fill();
  }
  // Sunlit leaf sparkle and thorn-berries.
  ctx.fillStyle = 'rgba(190,225,140,0.5)';
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(cx + (hash(seed * 99, i, 3) - 0.5) * 34 * s,
      cy - 14 * s + (hash(i, seed * 77, 4) - 0.5) * 24 * s, 2, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(224,110,80,0.9)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(cx + (hash(seed * 55, i, 8) - 0.5) * 32 * s,
      cy - 10 * s + (hash(i, seed * 33, 9) - 0.5) * 22 * s, 2, 0, 7);
    ctx.fill();
  }
}

function forest(ctx, px, py, x, y) {
  meadow(ctx, px, py, x, y, true);
  // Deep shade under the canopy, underbrush at the roots.
  ctx.fillStyle = 'rgba(26,48,26,0.4)';
  ctx.beginPath(); ctx.ellipse(px + 30, py + 42, 28, 13, 0, 0, 7); ctx.fill();
  thornTree(ctx, px + 19, py + 36, 1.02, hash(x, y, 1));
  thornTree(ctx, px + 43, py + 42, 0.78, hash(x, y, 2));
  thornTree(ctx, px + 34, py + 26, 0.6, hash(x, y, 3));
  ctx.strokeStyle = 'rgba(40,70,34,0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const gx = px + 6 + hash(x, y, 140 + i) * 48;
    ctx.beginPath();
    ctx.moveTo(gx, py + 56);
    ctx.quadraticCurveTo(gx + 3, py + 48, gx + 7, py + 45 + hash(x, y, 150 + i) * 5);
    ctx.stroke();
  }
}

function hill(ctx, px, py, x, y) {
  meadow(ctx, px, py, x, y, true);
  const cx = px + TILE / 2;
  // Layered mound with a lit crest and shadowed foot.
  const g = ctx.createLinearGradient(px, py, px + TILE * 0.3, py + TILE);
  g.addColorStop(0, '#b3a468');
  g.addColorStop(0.45, '#97854f');
  g.addColorStop(1, '#6e6038');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(px + 2, py + TILE - 4);
  ctx.quadraticCurveTo(cx - 20, py + 6, cx, py + 5);
  ctx.quadraticCurveTo(cx + 22, py + 7, px + TILE - 2, py + TILE - 4);
  ctx.closePath(); ctx.fill();
  // Grassy cap so the hill reads as ground, not canvas.
  ctx.fillStyle = 'rgba(110,152,74,0.55)';
  ctx.beginPath();
  ctx.moveTo(px + 12, py + 30);
  ctx.quadraticCurveTo(cx - 14, py + 8, cx, py + 7);
  ctx.quadraticCurveTo(cx + 16, py + 9, px + TILE - 12, py + 30);
  ctx.quadraticCurveTo(cx, py + 20, px + 12, py + 30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,190,0.3)';
  ctx.beginPath();
  ctx.moveTo(px + 14, py + TILE - 16);
  ctx.quadraticCurveTo(cx - 14, py + 12, cx, py + 8);
  ctx.quadraticCurveTo(cx - 4, py + 24, px + 26, py + TILE - 14);
  ctx.closePath(); ctx.fill();
  // Contour rings and a worn path to the crest.
  ctx.strokeStyle = 'rgba(90,72,38,0.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(cx, py + TILE + 4, 20 + i * 11, Math.PI * 1.14, Math.PI * 1.86);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(214,192,140,0.75)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px + 12, py + TILE - 5);
  ctx.quadraticCurveTo(px + 20, py + 34, cx - 2, py + 14);
  ctx.stroke();
  ctx.lineCap = 'butt';
  // Crest rocks and dry grass.
  for (const [ox, oy, s] of [[-14, 30, 1], [9, 37, 0.8], [16, 24, 0.6]]) {
    ctx.fillStyle = '#8d8d84';
    ctx.beginPath();
    ctx.moveTo(cx + ox - 7 * s, py + oy);
    ctx.lineTo(cx + ox, py + oy - 10 * s);
    ctx.lineTo(cx + ox + 7 * s, py + oy);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b5b5a8';
    ctx.beginPath();
    ctx.moveTo(cx + ox, py + oy - 10 * s);
    ctx.lineTo(cx + ox + 7 * s, py + oy);
    ctx.lineTo(cx + ox + 1, py + oy);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(190,168,96,0.85)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    const gx = px + 8 + hash(x, y, 160 + i) * 44;
    const gy = py + 18 + hash(x, y, 170 + i) * 34;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 7); ctx.stroke();
  }
}

function reeds(ctx, px, py, x, y, side) {
  ctx.strokeStyle = 'rgba(74,110,58,0.9)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const rx = px + (side < 0 ? 3 + hash(x, y, 180 + i) * 5 : TILE - 3 - hash(x, y, 180 + i) * 5);
    const ry = py + 12 + hash(x, y, 190 + i) * 42;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + side * 2, ry - 10, rx + side * 5, ry - 16);
    ctx.stroke();
    ctx.fillStyle = '#7a5c34';
    ctx.beginPath(); ctx.ellipse(rx + side * 5, ry - 17, 2, 4.4, side * 0.3, 0, 7); ctx.fill();
  }
  ctx.lineCap = 'butt';
}

function river(ctx, px, py, x, y, time, shallow, surge) {
  const g = ctx.createLinearGradient(px, py, px + TILE, py);
  if (shallow && surge) {
    // Surge: the ford deepens to angry whitewater.
    g.addColorStop(0, '#2e74a6');
    g.addColorStop(0.5, '#4a9ec8');
    g.addColorStop(1, '#256a96');
  } else if (shallow) {
    g.addColorStop(0, '#6faec4');
    g.addColorStop(0.5, '#93c8d8');
    g.addColorStop(1, '#6faec4');
  } else {
    g.addColorStop(0, '#1d5278');
    g.addColorStop(0.35, '#2e74a6');
    g.addColorStop(0.55, '#3d8dbc');
    g.addColorStop(1, '#1a4a6e');
  }
  ctx.fillStyle = g;
  ctx.fillRect(px, py, TILE, TILE);
  // Sun glitter on the current.
  for (let i = 0; i < 6; i++) {
    const gx = px + 8 + hash(x, y, 230 + i) * 44;
    const gy = py + ((hash(x, y, 240 + i) * 60 + time * 14) % 60);
    ctx.fillStyle = 'rgba(220,245,255,' + (0.25 + 0.3 * Math.abs(Math.sin(time * 2 + i))) + ')';
    ctx.beginPath(); ctx.ellipse(gx, gy, 4.5, 1.4, 0, 0, 7); ctx.fill();
  }
  // Flowing wave lines.
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 4; i++) {
    const wy = py + 9 + i * 15 + Math.sin(time * 1.6 + x + y * 2 + i * 2.1) * 2.5;
    ctx.strokeStyle = i % 2 ? 'rgba(220,245,255,0.5)' : 'rgba(160,215,245,0.42)';
    ctx.beginPath();
    for (let s = 0; s <= 4; s++) {
      const wx = px + 5 + s * 12.5;
      const yy = wy + Math.sin(time * 2.4 + s * 1.4 + y + i) * 2.2;
      if (s === 0) ctx.moveTo(wx, yy); else ctx.lineTo(wx, yy);
    }
    ctx.stroke();
  }
  // Sandy, foamy banks.
  for (const bx of [px, px + TILE - 6]) {
    const bg = ctx.createLinearGradient(bx, py, bx + 6, py);
    bg.addColorStop(0, 'rgba(232,216,170,0.85)');
    bg.addColorStop(1, 'rgba(232,216,170,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(bx, py, 6, TILE);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.8;
  for (const bx of [px + 5, px + TILE - 5]) {
    ctx.beginPath();
    for (let s = 0; s <= 5; s++) {
      const yy = py + s * 12;
      const xx = bx + Math.sin(time * 2 + s * 1.7 + y * 3) * 1.8;
      if (s === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
  }
  reeds(ctx, px, py, x, y, -1);
  reeds(ctx, px, py, x, y, 1);
  if (shallow) {
    // Stepping stones big enough to wade by, splashes around them.
    const stones = [[16, 16, 11], [34, 28, 13], [20, 44, 10], [44, 46, 9], [46, 14, 8]];
    for (const [ox, oy, r] of stones) {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(px + ox, py + oy + 3, r + 3 + Math.sin(time * 3 + ox) * 1.4, (r + 3) * 0.42, 0, 0, 7);
      ctx.stroke();
      const sg = ctx.createLinearGradient(px + ox, py + oy - r * 0.6, px + ox, py + oy + r * 0.6);
      sg.addColorStop(0, '#b8b2a2');
      sg.addColorStop(1, '#7e786a');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.ellipse(px + ox, py + oy, r, r * 0.62, 0.2, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(120,160,90,0.5)';
      ctx.beginPath(); ctx.ellipse(px + ox - 3, py + oy - 2, r * 0.45, r * 0.24, 0.2, 0, 7); ctx.fill();
    }
    if (surge) {
      // Whitecap chevrons racing downstream + foam bursting on stones.
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const wy = py + 8 + ((i * 17 + time * 46) % 48);
        ctx.beginPath();
        ctx.moveTo(px + 10, wy);
        ctx.lineTo(px + TILE / 2, wy + 9);
        ctx.lineTo(px + TILE - 10, wy);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 10; i++) {
        const fx = px + 6 + hash(x, y, 300 + i) * 48;
        const fy = py + ((hash(x, y, 320 + i) * 60 + time * 52) % 60);
        ctx.beginPath(); ctx.arc(fx, fy, 2.6, 0, 7); ctx.fill();
      }
    }
    ctx.font = 'bold ' + (surge ? 13 : 10) + 'px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = surge ? 'rgba(120,30,10,0.9)' : 'rgba(20,50,70,0.8)';
    const fordLabel = surge ? '⚠ SURGE!' : 'FORD';
    ctx.strokeText(fordLabel, px + TILE / 2, py + TILE - 4);
    ctx.fillStyle = surge ? '#ffd166' : '#ffffff';
    ctx.fillText(fordLabel, px + TILE / 2, py + TILE - 4);
  }
}

function torch(ctx, cx, cy, time, seed) {
  const flick = 0.8 + Math.sin(time * 11 + seed * 9) * 0.2;
  const glow = ctx.createRadialGradient(cx, cy - 8, 1, cx, cy - 8, 22 * flick);
  glow.addColorStop(0, 'rgba(255,180,80,0.55)');
  glow.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy - 8, 22 * flick, 0, 7); ctx.fill();
  ctx.strokeStyle = '#4a3520';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy + 8); ctx.lineTo(cx, cy - 4); ctx.stroke();
  ctx.fillStyle = '#ff9a3a';
  ctx.beginPath();
  ctx.moveTo(cx - 4, cy - 4);
  ctx.quadraticCurveTo(cx - 3, cy - 13 * flick, cx + Math.sin(time * 9 + seed) * 1.6, cy - 16 * flick);
  ctx.quadraticCurveTo(cx + 4, cy - 11, cx + 4, cy - 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.ellipse(cx, cy - 7, 2.2, 3.6 * flick, 0, 0, 7); ctx.fill();
}

function bridge(ctx, px, py, x, y, time) {
  river(ctx, px, py, x, y, time, false);
  // Arch shadow in the water beneath the span.
  ctx.fillStyle = 'rgba(10,36,54,0.45)';
  ctx.beginPath(); ctx.ellipse(px + TILE / 2, py + TILE / 2, 26, 17, 0, 0, 7); ctx.fill();
  // Stone deck with slab joints, wear and moss.
  const deck = ctx.createLinearGradient(px, py + 8, px, py + TILE - 8);
  deck.addColorStop(0, '#a08c6e');
  deck.addColorStop(0.5, '#b49c78');
  deck.addColorStop(1, '#8a7658');
  ctx.fillStyle = deck;
  ctx.fillRect(px - 2, py + 9, TILE + 4, TILE - 18);
  ctx.strokeStyle = 'rgba(70,58,40,0.65)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath(); ctx.moveTo(px + i * 15, py + 11); ctx.lineTo(px + i * 15, py + TILE - 11); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(px, py + TILE / 2); ctx.lineTo(px + TILE, py + TILE / 2); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(90,130,66,0.4)' : 'rgba(70,58,40,0.3)';
    ctx.beginPath();
    ctx.ellipse(px + 6 + hash(x, y, 260 + i) * 48, py + 14 + hash(x, y, 270 + i) * 32,
      4 + hash(x, y, 280 + i) * 4, 2.4, hash(x, y, 290 + i), 0, 7);
    ctx.fill();
  }
  // Parapets with capstones and posts.
  for (const oy of [4, TILE - 13]) {
    ctx.fillStyle = '#6f5f49';
    ctx.fillRect(px - 2, py + oy, TILE + 4, 9);
    ctx.fillStyle = '#94805f';
    ctx.fillRect(px - 2, py + oy, TILE + 4, 3.4);
    ctx.strokeStyle = 'rgba(50,40,26,0.6)';
    ctx.lineWidth = 1.2;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(px + i * 12, py + oy); ctx.lineTo(px + i * 12, py + oy + 9); ctx.stroke();
    }
  }
  for (const ox of [3, 27, 51]) {
    ctx.fillStyle = '#7e6c52';
    ctx.fillRect(px + ox, py + 1, 7, 13);
    ctx.fillRect(px + ox, py + TILE - 14, 7, 13);
    ctx.fillStyle = '#a08c6e';
    ctx.fillRect(px + ox - 1, py, 9, 3.4);
    ctx.fillRect(px + ox - 1, py + TILE - 3.4, 9, 3.4);
  }
  torch(ctx, px + 6.5, py + 6, time, 1);
  torch(ctx, px + TILE - 6.5, py + TILE - 6, time, 2);
}

function road(ctx, px, py, x, y) {
  meadow(ctx, px, py, x, y, false);
  const g = ctx.createLinearGradient(px, py + 13, px, py + 47);
  g.addColorStop(0, '#cbb586');
  g.addColorStop(0.5, '#d8c294');
  g.addColorStop(1, '#b19868');
  ctx.fillStyle = g;
  ctx.fillRect(px, py + 13, TILE, 34);
  // Wheel ruts.
  ctx.strokeStyle = 'rgba(120,96,58,0.55)';
  ctx.lineWidth = 3.4;
  for (const oy of [22, 38]) {
    ctx.beginPath();
    ctx.moveTo(px, py + oy);
    ctx.quadraticCurveTo(px + TILE / 2, py + oy + (hash(x, y, oy) - 0.5) * 4, px + TILE, py + oy);
    ctx.stroke();
  }
  // Cobbles and edge stones.
  for (let i = 0; i < 12; i++) {
    const cx = px + 4 + hash(x, y, 300 + i) * 52;
    const cy = py + 17 + hash(x, y, 320 + i) * 26;
    ctx.fillStyle = i % 3 ? 'rgba(150,130,96,0.8)' : 'rgba(170,152,116,0.85)';
    ctx.beginPath(); ctx.ellipse(cx, cy, 3.6, 2.4, hash(x, y, 340 + i), 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#8f8a7c';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(px + 5 + i * 13 + hash(x, y, 360 + i) * 5, py + 12, 2.6, 0, 7);
    ctx.arc(px + 8 + i * 13 + hash(x, y, 370 + i) * 5, py + 48, 2.6, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(104,84,50,0.5)';
  ctx.fillRect(px, py + 13, TILE, 2.6);
  ctx.fillRect(px, py + 44.4, TILE, 2.6);
}

function fort(ctx, px, py, x, y, time) {
  meadow(ctx, px, py, x, y, true);
  ctx.fillStyle = 'rgba(26,36,22,0.4)';
  ctx.beginPath(); ctx.ellipse(px + 32, py + 54, 27, 7, 0, 0, 7); ctx.fill();
  // Ruined curtain wall with a breached corner.
  const wall = ctx.createLinearGradient(px + 5, py + 10, px + TILE - 5, py + TILE - 6);
  wall.addColorStop(0, '#98938a');
  wall.addColorStop(1, '#6b675e');
  ctx.fillStyle = wall;
  ctx.fillRect(px + 6, py + 16, TILE - 12, TILE - 22);
  ctx.fillStyle = '#7e7a72';
  ctx.fillRect(px + 6, py + 16, TILE - 12, 9);
  for (const ox of [6, 21, 36]) ctx.fillRect(px + ox, py + 7, 11, 13);
  ctx.fillRect(px + 48, py + 11, 6, 9); // broken merlon
  // Stone courses, cracks, ivy, rubble.
  ctx.strokeStyle = 'rgba(50,46,40,0.55)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(px + 6, py + 29 + i * 9); ctx.lineTo(px + TILE - 6, py + 29 + i * 9); ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const vx = px + 12 + i * 12 + (i % 2) * 4;
    ctx.beginPath(); ctx.moveTo(vx, py + 25 + (i % 2) * 9); ctx.lineTo(vx, py + 34 + (i % 2) * 9); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(40,36,30,0.75)';
  ctx.beginPath();
  ctx.moveTo(px + 44, py + 18); ctx.lineTo(px + 40, py + 30); ctx.lineTo(px + 45, py + 42);
  ctx.stroke();
  ctx.fillStyle = 'rgba(74,120,58,0.75)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(px + 9 + hash(x, y, 380 + i) * 12, py + 22 + hash(x, y, 390 + i) * 28,
      4.4, 6.5, hash(x, y, 400 + i), 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#8f8a7c';
  for (const [ox, oy, r] of [[10, 55, 5], [18, 57, 3.6], [48, 56, 4.4]]) {
    ctx.beginPath(); ctx.ellipse(px + ox, py + oy, r, r * 0.6, 0.4, 0, 7); ctx.fill();
  }
  // Gate arch, dark within, torch beside it.
  ctx.fillStyle = '#3a352c';
  ctx.beginPath();
  ctx.moveTo(px + 23, py + TILE - 6);
  ctx.lineTo(px + 23, py + 38);
  ctx.quadraticCurveTo(px + 30, py + 31, px + 37, py + 38);
  ctx.lineTo(px + 37, py + TILE - 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#a8a294';
  ctx.lineWidth = 2;
  ctx.stroke();
  torch(ctx, px + 44, py + 40, time, 3);
  // Vess's toll banner: a gold coin on rust-red, waving.
  const wave = Math.sin(time * 3.2) * 2.4;
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.moveTo(px + 30, py + 1); ctx.lineTo(px + 30, py + 30); ctx.stroke();
  ctx.fillStyle = '#b03a2a';
  ctx.beginPath();
  ctx.moveTo(px + 30, py + 2);
  ctx.quadraticCurveTo(px + 41, py + 4 + wave, px + 50, py + 8 + wave);
  ctx.quadraticCurveTo(px + 41, py + 13 + wave * 0.5, px + 30, py + 17);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath(); ctx.arc(px + 38, py + 9 + wave * 0.6, 3.6, 0, 7); ctx.fill();
  ctx.fillStyle = '#8a6a2a';
  ctx.font = 'bold 6px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('T', px + 38, py + 11.4 + wave * 0.6);
}

function crags(ctx, px, py, x, y) {
  meadow(ctx, px, py, x, y, true);
  ctx.fillStyle = 'rgba(26,36,22,0.38)';
  ctx.beginPath(); ctx.ellipse(px + 32, py + 54, 27, 7, 0, 0, 7); ctx.fill();
  const peaks = [[13, 52, 24, 14], [30, 55, 42, 4], [45, 53, 56, 20]];
  for (const [bx, by, tx, ty] of peaks) {
    const g = ctx.createLinearGradient(px + bx - 14, py + ty, px + tx, py + by);
    g.addColorStop(0, '#a8a8a0');
    g.addColorStop(1, '#55554e');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(px + bx - 15, py + by);
    ctx.lineTo(px + tx - 15, py + ty);
    ctx.lineTo(px + tx - 1, py + by);
    ctx.closePath(); ctx.fill();
    // Lit face and snow cap.
    ctx.fillStyle = 'rgba(220,222,210,0.4)';
    ctx.beginPath();
    ctx.moveTo(px + tx - 15, py + ty);
    ctx.lineTo(px + tx - 1, py + by);
    ctx.lineTo(px + tx - 9, py + by);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.moveTo(px + tx - 20, py + ty + 10);
    ctx.lineTo(px + tx - 15, py + ty);
    ctx.lineTo(px + tx - 10, py + ty + 10);
    ctx.lineTo(px + tx - 15, py + ty + 6.5);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(60,60,56,0.55)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(px + tx - 16, py + ty + 16);
    ctx.lineTo(px + tx - 11, py + ty + 28);
    ctx.stroke();
  }
}

// A Dawn Brazier: stone bowl on a carved stand at the tile's corner.
// Cold it is grey ash; lit it throws real light across the ground.
function brazier(ctx, b, time) {
  const px = BOARD_X + b.x * TILE;
  const py = BOARD_Y + b.y * TILE;
  const cx = px + TILE - 13;
  const cy = py + 17;
  if (b.lit) {
    const flick = 0.85 + Math.sin(time * 9 + b.x) * 0.15;
    const glow = ctx.createRadialGradient(cx, cy - 6, 2, cx, cy - 6, 62 * flick);
    glow.addColorStop(0, 'rgba(255,190,90,0.5)');
    glow.addColorStop(0.5, 'rgba(255,150,60,0.18)');
    glow.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy - 6, 62 * flick, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(26,36,22,0.4)';
  ctx.beginPath(); ctx.ellipse(cx + 2, cy + 14, 12, 4, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#5a5348';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 3); ctx.lineTo(cx - 6, cy + 14);
  ctx.moveTo(cx, cy + 3); ctx.lineTo(cx + 6, cy + 14);
  ctx.moveTo(cx, cy + 3); ctx.lineTo(cx, cy + 14);
  ctx.stroke();
  const bowl = ctx.createLinearGradient(cx - 11, cy - 6, cx + 11, cy + 5);
  bowl.addColorStop(0, b.lit ? '#8a6a4a' : '#7e7a72');
  bowl.addColorStop(1, '#4c463c');
  ctx.fillStyle = bowl;
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy - 5);
  ctx.quadraticCurveTo(cx, cy + 8, cx + 11, cy - 5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = b.lit ? '#ff9a3a' : '#5c5850';
  ctx.beginPath(); ctx.ellipse(cx, cy - 5, 11, 3.4, 0, 0, 7); ctx.fill();
  if (b.lit) {
    const flick = 0.85 + Math.sin(time * 10 + b.x * 3) * 0.18;
    ctx.fillStyle = '#ff8a3a';
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy - 6);
    ctx.quadraticCurveTo(cx - 5, cy - 20 * flick, cx + Math.sin(time * 8) * 2, cy - 26 * flick);
    ctx.quadraticCurveTo(cx + 6, cy - 17, cx + 7, cy - 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(cx - 3.6, cy - 6);
    ctx.quadraticCurveTo(cx, cy - 17 * flick, cx + 3.6, cy - 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    for (let i = 0; i < 4; i++) {
      const rise = ((time * 22 + i * 13) % 26);
      ctx.globalAlpha = 1 - rise / 26;
      ctx.beginPath();
      ctx.arc(cx + Math.sin(time * 4 + i * 2.4) * 5, cy - 12 - rise, 1.7, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else {
    // Cold ash and a gold diamond marker so the objective reads at once.
    ctx.fillStyle = '#a8a294';
    ctx.beginPath(); ctx.ellipse(cx, cy - 5.6, 7, 2.2, 0, 0, 7); ctx.fill();
    const bob = Math.sin(time * 2.6 + b.x) * 2;
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = 'rgba(60,44,16,0.9)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 30 + bob);
    ctx.lineTo(cx + 6.5, cy - 21 + bob);
    ctx.lineTo(cx, cy - 12 + bob);
    ctx.lineTo(cx - 6.5, cy - 21 + bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

export function drawBoard(ctx, state, ui) {
  // Board frame: dark timber, brass line, corner rivets, drop shadow.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#1f2c1a';
  ctx.fillRect(BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16);
  ctx.restore();
  const frame = ctx.createLinearGradient(BOARD_X, BOARD_Y, BOARD_X, BOARD_Y + ROWS * TILE);
  frame.addColorStop(0, '#3a4a2c');
  frame.addColorStop(1, '#24351f');
  ctx.strokeStyle = frame;
  ctx.lineWidth = 7;
  ctx.strokeRect(BOARD_X - 4.5, BOARD_Y - 4.5, COLS * TILE + 9, ROWS * TILE + 9);
  ctx.strokeStyle = '#c9a45c';
  ctx.lineWidth = 2;
  ctx.strokeRect(BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16);
  ctx.strokeRect(BOARD_X - 1, BOARD_Y - 1, COLS * TILE + 2, ROWS * TILE + 2);
  for (const [rx, ry] of [[-8, -8], [COLS * TILE + 8, -8], [-8, ROWS * TILE + 8], [COLS * TILE + 8, ROWS * TILE + 8]]) {
    const g = ctx.createRadialGradient(BOARD_X + rx - 1.5, BOARD_Y + ry - 1.5, 0.5, BOARD_X + rx, BOARD_Y + ry, 5);
    g.addColorStop(0, '#ffe9a8');
    g.addColorStop(1, '#8a6a2a');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(BOARD_X + rx, BOARD_Y + ry, 4.6, 0, 7); ctx.fill();
  }

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const px = BOARD_X + x * TILE;
      const py = BOARD_Y + y * TILE;
      const ch = terrainChar(x, y);
      if (ch === 'F') forest(ctx, px, py, x, y);
      else if (ch === 'H') hill(ctx, px, py, x, y);
      else if (ch === 'W') river(ctx, px, py, x, y, state.time, false);
      else if (ch === 'S') river(ctx, px, py, x, y, state.time, true, state.surge && state.surge.active);
      else if (ch === 'B') bridge(ctx, px, py, x, y, state.time);
      else if (ch === 'R') road(ctx, px, py, x, y);
      else if (ch === 'T') fort(ctx, px, py, x, y, state.time);
      else if (ch === 'M') crags(ctx, px, py, x, y);
      else {
        meadow(ctx, px, py, x, y, (x + y) % 2 === 0);
        if (hash(x, y, 200) > 0.42) decor(ctx, px, py, x, y);
      }
      // Soft tile seam, darker at the foot for depth.
      ctx.strokeStyle = 'rgba(30,45,24,0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
      ctx.fillStyle = 'rgba(255,250,220,0.05)';
      ctx.fillRect(px, py, TILE, 2);
    }
  }
  for (const b of state.braziers) brazier(ctx, b, state.time);
  drawOverlays(ctx, state, ui);
  drawAtmosphere(ctx, state);
}

// Dawn light from the east, drifting pollen, and a vignette that pushes
// the eye to the crossing. Drawn over the ground, under the units.
function drawAtmosphere(ctx, state) {
  const bw = COLS * TILE;
  const bh = ROWS * TILE;
  ctx.save();
  ctx.beginPath();
  ctx.rect(BOARD_X, BOARD_Y, bw, bh);
  ctx.clip();
  const dawn = ctx.createLinearGradient(BOARD_X + bw, BOARD_Y, BOARD_X + bw * 0.25, BOARD_Y + bh);
  dawn.addColorStop(0, 'rgba(255,186,102,0.20)');
  dawn.addColorStop(0.55, 'rgba(255,186,102,0.05)');
  dawn.addColorStop(1, 'rgba(30,40,60,0.10)');
  ctx.fillStyle = dawn;
  ctx.fillRect(BOARD_X, BOARD_Y, bw, bh);
  // Long soft light shafts.
  ctx.fillStyle = 'rgba(255,220,160,0.05)';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    const sx = BOARD_X + bw * (0.55 + i * 0.18);
    ctx.moveTo(sx, BOARD_Y);
    ctx.lineTo(sx + 90, BOARD_Y);
    ctx.lineTo(sx - 190, BOARD_Y + bh);
    ctx.lineTo(sx - 300, BOARD_Y + bh);
    ctx.closePath(); ctx.fill();
  }
  // Drifting pollen motes.
  for (let i = 0; i < 26; i++) {
    const mx = BOARD_X + ((hash(i, 7, 1) * bw + state.time * (6 + hash(i, 7, 2) * 10)) % bw);
    const my = BOARD_Y + hash(i, 7, 3) * bh + Math.sin(state.time * 0.9 + i * 1.7) * 7;
    ctx.fillStyle = 'rgba(255,238,190,' + (0.22 + 0.3 * Math.abs(Math.sin(state.time + i))) + ')';
    ctx.beginPath(); ctx.arc(mx, my, 1.7, 0, 7); ctx.fill();
  }
  // Vignette.
  const vig = ctx.createRadialGradient(
    BOARD_X + bw / 2, BOARD_Y + bh / 2, bh * 0.42,
    BOARD_X + bw / 2, BOARD_Y + bh / 2, bw * 0.72);
  vig.addColorStop(0, 'rgba(10,14,8,0)');
  vig.addColorStop(1, 'rgba(10,14,8,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(BOARD_X, BOARD_Y, bw, bh);
  ctx.restore();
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
      ctx.strokeStyle = 'rgba(214,48,49,0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px + 4, py + TILE - 4); ctx.lineTo(px + TILE - 4, py + 4);
      ctx.stroke();
    }
  }
  if (ui.moveTiles) {
    for (const tile of ui.moveTiles.values()) {
      const px = BOARD_X + tile.x * TILE;
      const py = BOARD_Y + tile.y * TILE;
      ctx.fillStyle = tile.cost === 0 ? 'rgba(255,225,130,0.38)' : 'rgba(24,132,255,0.52)';
      ctx.beginPath(); ctx.roundRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(210,235,255,0.98)';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.roundRect(px + 3.5, py + 3.5, TILE - 7, TILE - 7, 6); ctx.stroke();
      if (tile.cost > 0) {
        ctx.fillStyle = 'rgba(16,36,66,0.72)';
        ctx.beginPath(); ctx.arc(px + 12, py + 12, 8.5, 0, 7); ctx.fill();
        ctx.fillStyle = '#eaf4ff';
        ctx.font = 'bold 12px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(tile.cost), px + 12, py + 16.5);
      }
    }
  }
  if (ui.attackTiles) {
    const pulse = 0.05 * Math.sin(state.time * 5);
    for (const tile of ui.attackTiles) {
      const px = BOARD_X + tile.x * TILE;
      const py = BOARD_Y + tile.y * TILE;
      ctx.fillStyle = 'rgba(255,48,36,' + ((ui.attackAlpha || 0.38) + pulse) + ')';
      ctx.beginPath(); ctx.roundRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,190,170,0.98)';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.roundRect(px + 3.5, py + 3.5, TILE - 7, TILE - 7, 6); ctx.stroke();
      // Corner ticks so attack ground never reads as move ground.
      ctx.strokeStyle = 'rgba(255,220,200,0.9)';
      ctx.lineWidth = 2.4;
      for (const [ox, oy, dx, dy] of [[6, 6, 1, 1], [TILE - 6, 6, -1, 1], [6, TILE - 6, 1, -1], [TILE - 6, TILE - 6, -1, -1]]) {
        ctx.beginPath();
        ctx.moveTo(px + ox + dx * 8, py + oy);
        ctx.lineTo(px + ox, py + oy);
        ctx.lineTo(px + ox, py + oy + dy * 8);
        ctx.stroke();
      }
    }
  }
  if (ui.healTiles) {
    for (const tile of ui.healTiles) {
      const px = BOARD_X + tile.x * TILE;
      const py = BOARD_Y + tile.y * TILE;
      ctx.fillStyle = 'rgba(80,230,140,0.30)';
      ctx.beginPath(); ctx.roundRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(170,255,200,0.95)';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(px + 3.5, py + 3.5, TILE - 7, TILE - 7, 6); ctx.stroke();
    }
  }
  if (ui.pathPreview && ui.pathPreview.length > 1) {
    ctx.strokeStyle = 'rgba(120,84,20,0.55)';
    ctx.lineWidth = 8;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ui.pathPreview.forEach((step, i) => {
      const c = tileCenter(step.x, step.y);
      if (i === 0) ctx.moveTo(c.cx, c.cy); else ctx.lineTo(c.cx, c.cy);
    });
    ctx.stroke();
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ui.pathPreview.forEach((step, i) => {
      const c = tileCenter(step.x, step.y);
      if (i === 0) ctx.moveTo(c.cx, c.cy); else ctx.lineTo(c.cx, c.cy);
    });
    ctx.stroke();
    // Chevrons marching along the path.
    ctx.fillStyle = '#fff8dc';
    for (let i = 1; i < ui.pathPreview.length; i++) {
      const a = tileCenter(ui.pathPreview[i - 1].x, ui.pathPreview[i - 1].y);
      const b = tileCenter(ui.pathPreview[i].x, ui.pathPreview[i].y);
      const mx = (a.cx + b.cx) / 2;
      const my = (a.cy + b.cy) / 2;
      const ang = Math.atan2(b.cy - a.cy, b.cx - a.cx);
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(6, 0); ctx.lineTo(-4, -5); ctx.lineTo(-1, 0); ctx.lineTo(-4, 5);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    const end = ui.pathPreview[ui.pathPreview.length - 1];
    const c = tileCenter(end.x, end.y);
    ctx.fillStyle = '#fff3c4';
    ctx.strokeStyle = '#c9a45c';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(c.cx, c.cy, 7, 0, 7); ctx.fill(); ctx.stroke();
  }
  // Hover / keyboard cursor.
  const cursor = ui.cursor;
  if (cursor) {
    const px = BOARD_X + cursor.x * TILE;
    const py = BOARD_Y + cursor.y * TILE;
    ctx.strokeStyle = 'rgba(60,44,16,0.65)';
    ctx.lineWidth = 5;
    const L = 15;
    for (const [ox, oy, dx, dy] of [[1, 1, 1, 1], [TILE - 1, 1, -1, 1], [1, TILE - 1, 1, -1], [TILE - 1, TILE - 1, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(px + ox + dx * L, py + oy);
      ctx.lineTo(px + ox, py + oy);
      ctx.lineTo(px + ox, py + oy + dy * L);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 3;
    for (const [ox, oy, dx, dy] of [[1, 1, 1, 1], [TILE - 1, 1, -1, 1], [1, TILE - 1, 1, -1], [TILE - 1, TILE - 1, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(px + ox + dx * L, py + oy);
      ctx.lineTo(px + ox, py + oy);
      ctx.lineTo(px + ox, py + oy + dy * L);
      ctx.stroke();
    }
  }
  if (ui.selected) {
    const c = tileCenter(ui.selected.x, ui.selected.y);
    const pulse = 25 + Math.sin(state.time * 5) * 2.5;
    ctx.strokeStyle = 'rgba(255,209,102,0.35)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(c.cx, c.cy + 17, pulse, 10.5, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(c.cx, c.cy + 17, pulse, 10.5, 0, 0, 7); ctx.stroke();
  }
}

export function tileKey(x, y) {
  return key(x, y);
}
