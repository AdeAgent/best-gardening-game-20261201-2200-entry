// Petalbrook — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the renderer paints what is there. The game moves between four
// screens: title, play, paused and year over.
//
// ?seed=N fixes the garden's weeds and layout. ?shot=cover|harvest|title|
// season (with &seed=N) stages that scene instead of running the loop,
// paints it once with a frozen clock and sets window.__shotReady for a
// screenshot.

import { BEST_KEY, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createGarden, isMature } from './state.js';
import {
  ACT_NO_COINS, ACT_NO_SEED, ACT_NO_WATER, ACT_OK, buySeed, clickPlot,
  endDay, resetGarden,
} from './actions.js';
import {
  ACTION_BUY, ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART,
  clickAt, keyAction, keyTool,
} from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { SHOT_NOW, stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

// A small handle for playtests and screenshots: the live garden and screen.
window.__petalbrook = {
  garden,
  get screen() { return screen; },
  get best() { return best; },
};

let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
} catch {
  best = 0;
}

const mouse = { x: VIEW.width / 2, y: VIEW.height / 2, inside: false };
let now = 0; // seconds since load; the garden's clock follows it

function saveBest() {
  if (garden.earned <= best) return;
  best = garden.earned;
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // The hosted site blocks storage; the best score is a nicety, not the game.
  }
}

function announce(text) {
  status.textContent = text;
}

/** A season just ended: put its card up for a few seconds. */
function showSeasonCard(result) {
  if (!result || !result.seasonEnded) return;
  garden.seasonCard = {
    season: result.seasonName,
    earned: result.seasonEarned,
    goal: result.seasonGoal,
    met: result.seasonMet,
    bonus: 10,
    bestCrop: result.bestCrop,
    born: now,
    life: 6,
  };
  if (result.seasonMet) audio.seasonStar();
}

function doEndDay() {
  const result = endDay(garden);
  if (!result) return;
  showSeasonCard(result);
  audio.dayEnd();
  announce(result.summary);
  if (garden.yearOver) {
    screen = SCREEN_OVER;
    saveBest();
    announce(`The year is over. You earned ${garden.earned} coins and harvested ${garden.harvestedCount} crops.`);
  }
}

function doClick(x, y) {
  audio.unlock();
  if (garden.seasonCard) {
    garden.seasonCard = null;
    return;
  }
  if (screen === SCREEN_TITLE) {
    screen = SCREEN_PLAY;
    announce('Day 1 of Spring. Pick a seed, then click an empty bed to plant it.');
    return;
  }
  if (screen === SCREEN_PAUSED) {
    screen = SCREEN_PLAY;
    return;
  }
  if (screen === SCREEN_OVER) return;
  const hit = clickAt(x, y);
  if (hit.kind === 'tool') {
    garden.tool = hit.tool;
    return;
  }
  if (hit.kind === 'buy') {
    const res = buySeed(garden, hit.crop);
    if (res === ACT_OK) audio.plant();
    else audio.error();
    return;
  }
  if (hit.kind === 'end-day') {
    doEndDay();
    return;
  }
  if (hit.kind === 'plot') {
    const plot = garden.plots[hit.index];
    const wasWeed = plot.weed;
    const wasPlanted = plot.crop !== null;
    const wasMature = wasPlanted && isMature(plot);
    const res = clickPlot(garden, hit.index);
    if (res === ACT_OK) {
      if (wasWeed) audio.weed();
      else if (!wasPlanted) audio.plant();
      else if (wasMature) audio.harvest();
      else audio.water();
    } else if (res === ACT_NO_SEED || res === ACT_NO_COINS || res === ACT_NO_WATER) {
      audio.error();
    }
  }
}

function doKey(key) {
  const tool = keyTool(key);
  if (tool) {
    garden.tool = tool;
    return;
  }
  const action = keyAction(key);
  if (!action) return;
  if (action === ACTION_MUTE) {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound off.' : 'Sound on.');
    return;
  }
  if (action === ACTION_RESTART) {
    resetGarden(garden);
    screen = SCREEN_TITLE;
    announce('A new year begins. Press Enter to start.');
    return;
  }
  if (action === ACTION_PAUSE) {
    if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
    else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    return;
  }
  if (action === ACTION_BUY) {
    if (garden.tool !== 'can') {
      const res = buySeed(garden, garden.tool);
      if (res === ACT_OK) audio.plant();
      else audio.error();
    }
    return;
  }
  if (action === ACTION_CONFIRM) {
    if (garden.seasonCard) {
      garden.seasonCard = null;
      return;
    }
    if (screen === SCREEN_TITLE) {
      screen = SCREEN_PLAY;
      announce('Day 1 of Spring. Pick a seed, then click an empty bed to plant it.');
    } else if (screen === SCREEN_PLAY) {
      doEndDay();
    }
  }
}

/** Canvas pixels under the pointer, in the game's 1280x720 coordinates. */
function toGardenCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const p = toGardenCoords(event);
  mouse.x = p.x;
  mouse.y = p.y;
  mouse.inside = true;
});
canvas.addEventListener('mouseleave', () => { mouse.inside = false; });
canvas.addEventListener('click', (event) => {
  const p = toGardenCoords(event);
  doClick(p.x, p.y);
});
window.addEventListener('keydown', (event) => {
  if (event.key === ' ' || event.key.startsWith('Arrow')) event.preventDefault();
  doKey(event.key);
});

function step(dt) {
  now += dt;
  garden.clock = now;
  // Age the transient feedback on the garden's own clock.
  if (garden.seasonCard && now - garden.seasonCard.born > garden.seasonCard.life) {
    garden.seasonCard = null;
  }
}

function frame(time) {
  const dt = Math.min(MAX_FRAME, (time - frame.last) / 1000 || 0);
  frame.last = time;
  if (screen === SCREEN_PLAY || screen === SCREEN_TITLE) step(dt);
  renderer.draw(garden, screen, now, mouse, best);
  window.requestAnimationFrame(frame);
}
frame.last = 0;

if (shot) {
  // Screenshot mode: stage the scene, paint it once with a frozen clock.
  const staged = stageShot(shot, garden);
  screen = staged.screen;
  now = SHOT_NOW;
  garden.clock = SHOT_NOW;
  renderer.draw(garden, screen, SHOT_NOW, staged.mouse, staged.best);
  window.__shotReady = true;
} else {
  window.requestAnimationFrame(frame);
}
