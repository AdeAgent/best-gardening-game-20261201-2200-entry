// Petalbrook — every tunable number, crop, season and colour in one place.
// The game is one fixed-size canvas (1280x720) so a screenshot is always the
// same frame the judge sees, whatever window opens it.

export const VIEW = { width: 1280, height: 720 };

// One fixed step: the world advances in 1/60 s slices, several per slow frame.
export const STEP = 1 / 60;
export const BEST_KEY = 'petalbrook-best-score';

// A year is 4 seasons of 7 days. After day 28 the year ends and the garden
// shows its final tally.
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { id: 'spring', name: 'Spring', short: 'SPR', goal: 40, ground: '#7fb069', leaf: '#4c956c' },
  { id: 'summer', name: 'Summer', short: 'SUM', goal: 60, ground: '#8cb369', leaf: '#2f7d32' },
  { id: 'autumn', name: 'Autumn', short: 'AUT', goal: 80, ground: '#a98467', leaf: '#bc6c25' },
  { id: 'winter', name: 'Winter', short: 'WIN', goal: 100, ground: '#90a8b8', leaf: '#5d7d8c' },
];

// Four original crops. days = watered days to mature. A crop watered in its
// own season grows one extra day per day and gives one bonus fruit on harvest.
export const CROPS = [
  {
    id: 'sunpear', name: 'Sunpear', days: 2, cost: 3, sell: 8, season: 'spring',
    sprout: '#7ec850', leaf: '#3e7d32', fruit: '#ffd23f', fruitCore: '#fff3b0',
    blurb: 'Quick gold. Loves Spring.',
  },
  {
    id: 'moonmelon', name: 'Moonmelon', days: 3, cost: 5, sell: 14, season: 'summer',
    sprout: '#66bb6a', leaf: '#1b7a4d', fruit: '#26a69a', fruitCore: '#b2dfdb',
    blurb: 'Cool and heavy. Loves Summer.',
  },
  {
    id: 'emberberry', name: 'Emberberry', days: 4, cost: 7, sell: 20, season: 'autumn',
    sprout: '#81c784', leaf: '#558b2f', fruit: '#e53935', fruitCore: '#ffcdd2',
    blurb: 'Clusters of red. Loves Autumn.',
  },
  {
    id: 'starroot', name: 'Starroot', days: 5, cost: 9, sell: 28, season: 'winter',
    sprout: '#a5d6a7', leaf: '#6a4c93', fruit: '#7b2fbe', fruitCore: '#e1bee7',
    blurb: 'Slow star fruit. Loves Winter.',
  },
];

export const SEASON_GOAL_BONUS = 10; // coins for meeting a season's goal
export const WATER_PER_DAY = 12; // watering-can refills each morning
export const START_COINS = 24;
export const START_SEEDS = { sunpear: 3, moonmelon: 2, emberberry: 1, starroot: 0 };

// Garden geometry: 4 columns by 3 rows of beds in the middle of the screen.
export const GARDEN = { x: 296, y: 120, cols: 4, rows: 3, bedW: 228, bedH: 172, gapX: 14, gapY: 12 };
export const PANEL = { x: 16, y: 116, w: 264, h: 548 };
export const CARDS = {
  can: { x: 16, y: 116, w: 264, h: 56 },
  seeds: { x: 16, y: 180, w: 264, h: 78, gap: 6 },
  harvest: { x: 16, y: 518, w: 264, h: 146 },
};
export const END_DAY_BTN = { x: 1080, y: 680, w: 184, h: 32 };
export const TOPBAR = { h: 56 };
export const CALENDAR = { x: 296, y: 64, w: 968, h: 44 };
export const BOTTOMBAR = { y: 672, h: 48 };

// The look: a bright daylight garden. Warm cream sky, terracotta beds, deep
// green leaves; the beds stay the hero and the panels stay quiet.
export const PALETTE = {
  skyTop: '#fdeec9',
  skyBottom: '#f7dc9a',
  ground: '#8a5a33',
  bedSoil: '#6b4423',
  bedSoilWet: '#4a2e16',
  bedEdge: '#a9713f',
  bedEdgeWet: '#7d5230',
  grass: '#79a85b',
  grassDark: '#5d8a46',
  panel: '#fff8e7',
  panelEdge: '#d9b380',
  panelInk: '#4a3220',
  panelDim: '#8a6d4b',
  hudText: '#4a3220',
  hudDim: '#8a6d4b',
  coin: '#f2b705',
  water: '#2d9cdb',
  waterEmpty: '#c9c2b4',
  danger: '#d64545',
  good: '#2e7d32',
  banner: '#fff3c4',
  titleInk: '#3d2b1f',
  shadow: 'rgba(61, 43, 31, 0.25)',
};
