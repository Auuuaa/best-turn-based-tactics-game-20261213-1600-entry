// input.js — mouse and keyboard, translated into plain intents.
// main.js decides what a click or a key means in the current phase;
// this file only reports where and what.

import { BOARD_X, BOARD_Y, COLS, ROWS, TILE, VIEW_H, VIEW_W } from './config.js';

export function tileFromPoint(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE);
  const y = Math.floor((py - BOARD_Y) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}

export function bindInput(canvas, handlers) {
  function toGame(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }
  canvas.addEventListener('pointermove', (event) => {
    const p = toGame(event);
    handlers.onHover(p.x, p.y, tileFromPoint(p.x, p.y));
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toGame(event);
    handlers.onClick(p.x, p.y, tileFromPoint(p.x, p.y));
  });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    handlers.onCancel();
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const handled = handlers.onKey(key, event);
    if (handled) event.preventDefault();
  });
}
