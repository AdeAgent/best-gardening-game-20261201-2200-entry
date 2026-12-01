// Petalbrook — the rules, as pure functions on the garden state so they can
// be tested in Node without a browser. Every action answers at once: plant,
// water, harvest and pull give feedback in the same frame they are pressed.
//
// Water and soil carry between days: a watered bed keeps its moisture into
// the next morning (it only dries by half each night), so watering late is
// never wasted. A bed with no moisture does not grow overnight.

import {
  CROPS, DAYS_PER_SEASON, SEASON_GOAL_BONUS, SEASONS, START_COINS, START_SEEDS,
  WATER_PER_DAY,
} from './config.js';
import {
  cropById, dayInSeason, favouriteSeason, growthStage, isMature, plotCenter,
  seasonIndexOf, seasonOf,
} from './state.js';

export const ACT_OK = 'ok';
export const ACT_NO_SEED = 'no-seed';
export const ACT_NO_COINS = 'no-coins';
export const ACT_NO_WATER = 'no-water';
export const ACT_NOT_EMPTY = 'not-empty';
export const ACT_NOT_PLANTED = 'not-planted';
export const ACT_NOT_MATURE = 'not-mature';
export const ACT_NO_WEED = 'no-weed';
export const ACT_YEAR_OVER = 'year-over';

function addFloat(garden, x, y, text, color) {
  garden.floats.push({ x, y, text, color, born: garden.clock ?? 0, life: 1.4 });
  if (garden.floats.length > 24) garden.floats.shift();
}

function setToast(garden, text) {
  garden.toast = { text, born: garden.clock ?? 0, life: 3 };
}

/** Plant one seed of the selected crop in an empty, weed-free bed. */
export function plantSeed(garden, index) {
  if (garden.yearOver) return ACT_YEAR_OVER;
  const plot = garden.plots[index];
  if (plot.weed) return ACT_NOT_EMPTY;
  if (plot.crop) return ACT_NOT_EMPTY;
  const crop = cropById(garden.tool);
  if (!crop) return ACT_NOT_PLANTED;
  if ((garden.seeds[crop.id] ?? 0) <= 0) return ACT_NO_SEED;
  garden.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.age = 0;
  plot.moisture = 0;
  const c = plotCenter(index);
  addFloat(garden, c.x, c.y - 30, `Planted ${crop.name}`, '#2e7d32');
  return ACT_OK;
}

/** Water a planted bed: moisture to full, one unit from the day's can. */
export function waterPlot(garden, index) {
  if (garden.yearOver) return ACT_YEAR_OVER;
  const plot = garden.plots[index];
  if (!plot.crop) return ACT_NOT_PLANTED;
  if (garden.water <= 0) return ACT_NO_WATER;
  if (plot.moisture >= 100) return ACT_OK; // already soaked, no water spent
  garden.water -= 1;
  plot.moisture = 100;
  garden.lastWatered = { plot: index, at: garden.clock ?? 0 };
  const c = plotCenter(index);
  addFloat(garden, c.x, c.y - 30, 'Watered', '#2d9cdb');
  return ACT_OK;
}

/** Pick a mature crop: fruit into the basket, coins at once. */
export function harvestPlot(garden, index) {
  if (garden.yearOver) return ACT_YEAR_OVER;
  const plot = garden.plots[index];
  if (!plot.crop) return ACT_NOT_PLANTED;
  if (!isMature(plot)) return ACT_NOT_MATURE;
  const crop = cropById(plot.crop);
  const bonus = favouriteSeason(crop) === seasonIndexOf(garden.day) ? 1 : 0;
  const count = 1 + bonus;
  garden.harvest[crop.id] += count;
  garden.seasonHarvest[crop.id] += count;
  garden.harvestedCount += count;
  const coins = count * crop.sell;
  garden.coins += coins;
  garden.earned += coins;
  garden.earnedThisSeason += coins;
  const c = plotCenter(index);
  addFloat(garden, c.x, c.y - 30, `+${coins} coins`, '#b8860b');
  if (bonus > 0) addFloat(garden, c.x, c.y - 52, 'Season bonus +1!', '#7b2fbe');
  garden.plots[index] = { crop: null, age: 0, moisture: plot.moisture, weed: false };
  return ACT_OK;
}

/** Pull a weed out of a bed. Free, and the bed is plantable again. */
export function pullWeed(garden, index) {
  if (garden.yearOver) return ACT_YEAR_OVER;
  const plot = garden.plots[index];
  if (!plot.weed) return ACT_NO_WEED;
  plot.weed = false;
  const c = plotCenter(index);
  addFloat(garden, c.x, c.y - 30, 'Weed pulled', '#2e7d32');
  return ACT_OK;
}

/** Buy one seed of a crop with coins. */
export function buySeed(garden, cropId) {
  if (garden.yearOver) return ACT_YEAR_OVER;
  const crop = cropById(cropId);
  if (!crop) return ACT_NOT_PLANTED;
  if (garden.coins < crop.cost) return ACT_NO_COINS;
  garden.coins -= crop.cost;
  garden.seeds[cropId] = (garden.seeds[cropId] ?? 0) + 1;
  return ACT_OK;
}

/**
 * The click on a bed, in one place: weed first, then harvest a mature crop,
 * then water a growing one with the can, then plant the selected seed.
 */
export function clickPlot(garden, index) {
  const plot = garden.plots[index];
  if (plot.weed) return pullWeed(garden, index);
  if (plot.crop && isMature(plot)) return harvestPlot(garden, index);
  if (plot.crop) {
    if (garden.tool === 'can') return waterPlot(garden, index);
    return ACT_NOT_EMPTY;
  }
  if (garden.tool === 'can') return ACT_NOT_PLANTED;
  return plantSeed(garden, index);
}

/**
 * End the day: every watered bed grows (two days in its favourite season),
 * moisture dries by half, the can refills, a weed may sprout on an empty bed,
 * and the season's goal is checked. Returns a summary for the toast.
 */
export function endDay(garden) {
  if (garden.yearOver) return null;
  const season = seasonOf(garden.day);
  const seasonIdx = seasonIndexOf(garden.day);
  let grew = 0;
  let ready = 0;
  for (const plot of garden.plots) {
    if (!plot.crop) continue;
    if (plot.moisture > 0) {
      const crop = cropById(plot.crop);
      const boost = favouriteSeason(crop) === seasonIdx ? 2 : 1;
      const before = growthStage(plot);
      plot.age += boost;
      if (growthStage(plot) !== before) grew += 1;
      if (isMature(plot)) ready += 1;
    }
    plot.moisture = Math.max(0, plot.moisture - 50);
  }
  garden.day += 1;
  garden.water = WATER_PER_DAY;
  garden.lastWatered = null;

  // One weed may sprout overnight on a random empty bed.
  const empty = garden.plots
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => !p.crop && !p.weed);
  let weedSprouted = false;
  if (empty.length > 0 && garden.random.next() < 0.55) {
    const pick = empty[garden.random.int(empty.length)];
    pick.p.weed = true;
    weedSprouted = true;
  }

  // Season goal: earn the season's target before it ends.
  let goalMet = false;
  let seasonEnded = false;
  let seasonEarned = 0;
  let bestCrop = '—';
  if (dayInSeason(garden.day - 1) === DAYS_PER_SEASON) {
    seasonEnded = true;
    seasonEarned = garden.earnedThisSeason;
    if (garden.earnedThisSeason >= season.goal) {
      garden.seasonStar[seasonIdx] = true;
      garden.coins += SEASON_GOAL_BONUS;
      garden.earned += SEASON_GOAL_BONUS;
      goalMet = true;
    }
    let bestCount = 0;
    for (const crop of CROPS) {
      if (garden.seasonHarvest[crop.id] > bestCount) {
        bestCount = garden.seasonHarvest[crop.id];
        bestCrop = crop.name;
      }
    }
    garden.earnedThisSeason = 0;
    garden.seasonHarvest = { sunpear: 0, moonmelon: 0, emberberry: 0, starroot: 0 };
  }

  if (garden.day > SEASONS.length * DAYS_PER_SEASON) {
    garden.yearOver = true;
  }

  const parts = [];
  if (grew > 0) parts.push(`${grew} crop${grew > 1 ? 's' : ''} grew`);
  if (ready > 0) parts.push(`${ready} ready to harvest`);
  if (weedSprouted) parts.push('a weed sprouted');
  if (goalMet) parts.push(`${season.name} goal met! +${SEASON_GOAL_BONUS} coins`);
  const summary = garden.yearOver
    ? 'The year is over — see how your garden did!'
    : `Day ${garden.day} — ${parts.length > 0 ? parts.join(', ') : 'a quiet night'}`;
  setToast(garden, summary);
  return {
    grew, ready, weedSprouted, goalMet, summary,
    seasonEnded, seasonEarned, seasonName: season.name, seasonGoal: season.goal,
    seasonMet: goalMet, bestCrop,
  };
}

/** Start a fresh year, keeping nothing but the best-score memory outside. */
export function resetGarden(garden) {
  const fresh = garden;
  const plots = fresh.plots.map(() => ({ crop: null, age: 0, moisture: 0, weed: false }));
  fresh.plots = plots;
  fresh.day = 1;
  fresh.coins = START_COINS;
  fresh.earned = 0;
  fresh.earnedThisSeason = 0;
  fresh.seasonStar = [false, false, false, false];
  fresh.seeds = { ...START_SEEDS };
  fresh.harvest = { sunpear: 0, moonmelon: 0, emberberry: 0, starroot: 0 };
  fresh.seasonHarvest = { sunpear: 0, moonmelon: 0, emberberry: 0, starroot: 0 };
  fresh.harvestedCount = 0;
  fresh.water = WATER_PER_DAY;
  fresh.tool = 'can';
  fresh.yearOver = false;
  fresh.floats = [];
  fresh.toast = null;
  fresh.seasonCard = null;
  fresh.lastWatered = null;
  return fresh;
}
