// Petalbrook — keyboard and mouse: which click means what, and nothing else.
// Keys 1-4 pick a seed, 5 or W picks the watering can, B buys one of the
// selected seed, Space ends the day, R restarts, M mutes, Esc pauses.
// A click on a seed card picks that seed; a click on the can card picks the
// can; a click on a bed does the bed's own action (see actions.clickPlot).

import { CARDS, CROPS, END_DAY_BTN } from './config.js';
import { plotAt } from './state.js';

export const ACTION_CONFIRM = 'confirm';
export const ACTION_END_DAY = 'end-day';
export const ACTION_RESTART = 'restart';
export const ACTION_MUTE = 'mute';
export const ACTION_PAUSE = 'pause';
export const ACTION_BUY = 'buy';

function inside(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

/** Seed-card rectangle for crop index i (0..3). */
export function seedCardRect(i) {
  return {
    x: CARDS.seeds.x,
    y: CARDS.seeds.y + i * (CARDS.seeds.h + CARDS.seeds.gap),
    w: CARDS.seeds.w,
    h: CARDS.seeds.h,
  };
}

/**
 * What a click at garden coordinates (x, y) means. Returns one of:
 * {kind: 'plot', index}, {kind: 'tool', tool}, {kind: 'buy', crop},
 * {kind: 'end-day'}, {kind: 'none'}.
 */
export function clickAt(x, y) {
  if (inside(x, y, CARDS.can)) return { kind: 'tool', tool: 'can' };
  for (let i = 0; i < CROPS.length; i += 1) {
    const r = seedCardRect(i);
    if (inside(x, y, r)) {
      // The small BUY corner (right 64 px) buys; the rest selects.
      if (x >= r.x + r.w - 64) return { kind: 'buy', crop: CROPS[i].id };
      return { kind: 'tool', tool: CROPS[i].id };
    }
  }
  if (inside(x, y, END_DAY_BTN)) return { kind: 'end-day' };
  const index = plotAt(x, y);
  if (index >= 0) return { kind: 'plot', index };
  return { kind: 'none' };
}

/** Map a key press to an action name, or null when the key does nothing. */
export function keyAction(key) {
  if (key === 'Enter' || key === ' ') return ACTION_CONFIRM;
  if (key === 'Escape' || key === 'p' || key === 'P') return ACTION_PAUSE;
  if (key === 'r' || key === 'R') return ACTION_RESTART;
  if (key === 'm' || key === 'M') return ACTION_MUTE;
  if (key === 'b' || key === 'B') return ACTION_BUY;
  return null;
}

/** Tool picked by a digit key: '1'..'4' seeds, '5' or 'w' the can. */
export function keyTool(key) {
  if (key >= '1' && key <= '4') return CROPS[Number(key) - 1].id;
  if (key === '5' || key === 'w' || key === 'W') return 'can';
  return null;
}
