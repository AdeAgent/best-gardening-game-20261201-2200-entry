// Petalbrook — the garden's state: plots, seeds, harvest, coins, day and
// season. Pure data and small helpers; the rules live in actions.js.

import {
  CROPS, DAYS_PER_SEASON, GARDEN, SEASONS, START_COINS, START_SEEDS,
  WATER_PER_DAY,
} from './config.js';

export const PLOT_EMPTY = 'empty';
export const PLOT_WEED = 'weed';

/** One bed. crop is null when empty; age counts watered days so far. */
export function createPlot() {
  return { crop: null, age: 0, moisture: 0, weed: false };
}

/** A fresh garden: 12 empty beds, starting coins and seeds, day 1 of Spring. */
export function createGarden(random) {
  const plots = [];
  for (let i = 0; i < GARDEN.cols * GARDEN.rows; i += 1) plots.push(createPlot());
  return {
    plots,
    day: 1, // 1..28, the day of the year
    coins: START_COINS,
    earned: 0, // coins earned over the whole year (the score)
    earnedThisSeason: 0,
    seasonStar: [false, false, false, false],
    seeds: { ...START_SEEDS },
    harvest: { sunpear: 0, moonmelon: 0, emberberry: 0, starroot: 0 },
    seasonHarvest: { sunpear: 0, moonmelon: 0, emberberry: 0, starroot: 0 },
    harvestedCount: 0,
    water: WATER_PER_DAY,
    tool: 'can', // 'can' or a crop id
    clock: 0, // seconds since load; floats, toasts and droplets stamp it
    yearOver: false,
    random,
    // Transient feedback the renderer reads (not part of the rules).
    floats: [], // {x, y, text, color, born, life}
    toast: null, // {text, born, life}
    lastWatered: null, // {plot, at} for the droplet burst
  };
}

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

/** 0-based season index for a day of the year (1..28). */
export function seasonIndexOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function seasonOf(day) {
  return SEASONS[seasonIndexOf(day)];
}

/** Day inside the current season, 1..7. */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** A crop's favourite season index. */
export function favouriteSeason(crop) {
  return SEASONS.findIndex((s) => s.id === crop.season);
}

/** Growth stage 0..3 of a planted plot: sprout, stem, buds, mature. */
export function growthStage(plot) {
  if (!plot.crop) return -1;
  const crop = cropById(plot.crop);
  if (plot.age >= crop.days) return 3;
  return Math.min(2, Math.floor((plot.age / crop.days) * 3));
}

export function isMature(plot) {
  return plot.crop !== null && growthStage(plot) === 3;
}

/** Centre of a bed in screen pixels. */
export function plotCenter(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.bedW + GARDEN.gapX) + GARDEN.bedW / 2,
    y: GARDEN.y + row * (GARDEN.bedH + GARDEN.gapY) + GARDEN.bedH / 2,
  };
}

/** Bed index under a point, or -1 when the point is not on a bed. */
export function plotAt(x, y) {
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      const bx = GARDEN.x + col * (GARDEN.bedW + GARDEN.gapX);
      const by = GARDEN.y + row * (GARDEN.bedH + GARDEN.gapY);
      if (x >= bx && x < bx + GARDEN.bedW && y >= by && y < by + GARDEN.bedH) {
        return row * GARDEN.cols + col;
      }
    }
  }
  return -1;
}

/** Coins the whole harvest basket is worth if sold now (it sells itself). */
export function harvestValue(garden) {
  let total = 0;
  for (const crop of CROPS) total += garden.harvest[crop.id] * crop.sell;
  return total;
}
