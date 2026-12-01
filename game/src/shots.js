// Petalbrook — the screenshot scenes behind ?shot=cover|harvest|title|season.
// Each one plays the real rules forward from a fresh garden for a fixed
// number of days (plant, water, end the day, harvest) with a fixed seed, so
// the frame is what a short game really looks like and the same seed always
// gives the same frame. The clock is frozen at SHOT_NOW so droplets, floats
// and glows are caught mid-motion.

import { SEASON_GOAL_BONUS } from './config.js';
import {
  buySeed, endDay, harvestPlot, plantSeed, pullWeed, waterPlot,
} from './actions.js';
import { isMature, plotCenter } from './state.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

export const SHOT_NOW = 2.5;

function plant(garden, cropId, index) {
  garden.tool = cropId;
  const plot = garden.plots[index];
  if (plot.weed) pullWeed(garden, index);
  return plantSeed(garden, index);
}

function waterAll(garden) {
  garden.tool = 'can';
  for (let i = 0; i < garden.plots.length; i += 1) {
    if (garden.plots[i].crop) waterPlot(garden, i);
  }
}

function harvestMature(garden) {
  for (let i = 0; i < garden.plots.length; i += 1) {
    if (garden.plots[i].crop && isMature(garden.plots[i])) harvestPlot(garden, i);
  }
}

function cleanFrame(garden) {
  garden.toast = null;
  garden.floats = [];
  garden.lastWatered = null;
  garden.seasonCard = null;
}

/**
 * Set `garden` to the named scene and return the screen to draw over it, the
 * best score to show, and where the watering can should hover.
 */
export function stageShot(name, garden) {
  garden.clock = SHOT_NOW;
  if (name === 'title' || !name) {
    // A garden already growing behind the title card.
    plant(garden, 'sunpear', 0);
    plant(garden, 'sunpear', 1);
    plant(garden, 'moonmelon', 4);
    plant(garden, 'emberberry', 8);
    waterAll(garden);
    endDay(garden);
    endDay(garden);
    cleanFrame(garden);
    return { screen: SCREEN_TITLE, best: 0, mouse: { x: 640, y: 360, inside: false } };
  }

  if (name === 'cover') {
    // Day 4 of Spring: beds at every stage, the can watering a sprout, one
    // sunpear already in the basket.
    buySeed(garden, 'sunpear');
    buySeed(garden, 'sunpear');
    buySeed(garden, 'sunpear');
    buySeed(garden, 'moonmelon');
    buySeed(garden, 'starroot');
    plant(garden, 'sunpear', 0);
    plant(garden, 'sunpear', 1);
    plant(garden, 'moonmelon', 4);
    plant(garden, 'emberberry', 8);
    plant(garden, 'starroot', 9);
    waterAll(garden);
    endDay(garden); // day 2: sunpears mature (Spring favourite)
    plant(garden, 'sunpear', 2);
    waterAll(garden);
    endDay(garden); // day 3
    plant(garden, 'moonmelon', 5);
    waterAll(garden);
    endDay(garden); // day 4: moonmelon 4 mature, emberberry budding
    harvestPlot(garden, 0); // one sunpear into the basket
    waterAll(garden);
    garden.tool = 'can';
    cleanFrame(garden);
    garden.lastWatered = { plot: 5, at: SHOT_NOW - 0.35 };
    const c = plotCenter(5);
    return { screen: SCREEN_PLAY, best: 0, mouse: { x: c.x - 10, y: c.y - 20, inside: true } };
  }

  if (name === 'harvest') {
    // Day 4: five mature beds glowing, one harvest just picked.
    buySeed(garden, 'sunpear');
    buySeed(garden, 'sunpear');
    buySeed(garden, 'sunpear');
    buySeed(garden, 'moonmelon');
    plant(garden, 'sunpear', 0);
    plant(garden, 'sunpear', 1);
    plant(garden, 'sunpear', 2);
    plant(garden, 'sunpear', 3);
    plant(garden, 'moonmelon', 4);
    plant(garden, 'moonmelon', 5);
    waterAll(garden);
    endDay(garden); // day 2: sunpears mature
    buySeed(garden, 'emberberry');
    plant(garden, 'emberberry', 8);
    waterAll(garden);
    endDay(garden); // day 3
    waterAll(garden);
    endDay(garden); // day 4: moonmelons mature too
    harvestPlot(garden, 0);
    cleanFrame(garden);
    const c = plotCenter(0);
    garden.floats.push({ x: c.x, y: c.y - 30, text: '+8 coins', color: '#b8860b', born: SHOT_NOW - 0.4, life: 1.4 });
    garden.tool = 'can';
    const m = plotCenter(1);
    return { screen: SCREEN_PLAY, best: 0, mouse: { x: m.x, y: m.y - 10, inside: true } };
  }

  if (name === 'season') {
    // A full Spring of sunpears: the season card over a garden of mature beds.
    let result = null;
    for (let day = 1; day <= 7; day += 1) {
      harvestMature(garden);
      for (let i = 0; i < 4; i += 1) {
        if (garden.seeds.sunpear <= 0) buySeed(garden, 'sunpear');
        plant(garden, 'sunpear', i);
      }
      waterAll(garden);
      result = endDay(garden);
    }
    // Day 8: Summer begins, the Spring card is up, four mature sunpears glow.
    garden.seasonCard = {
      season: result.seasonName,
      earned: result.seasonEarned,
      goal: result.seasonGoal,
      met: result.seasonMet,
      bonus: SEASON_GOAL_BONUS,
      bestCrop: result.bestCrop,
      born: SHOT_NOW - 0.5,
      life: 6,
    };
    garden.toast = null;
    garden.floats = [];
    garden.tool = 'can';
    return { screen: SCREEN_PLAY, best: 0, mouse: { x: 640, y: 620, inside: true } };
  }

  return { screen: SCREEN_TITLE, best: 0, mouse: { x: 640, y: 360, inside: false } };
}
