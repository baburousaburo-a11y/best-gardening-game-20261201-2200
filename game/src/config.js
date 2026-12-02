// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
// SUNGROVE is a cosy gardening game: till beds, sow seeds, keep the soil damp, pull weeds and
// sell the harvest before the year runs out. Four seasons, ten days each; a day lasts 24 seconds.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds of real play in one in-game day; a season is ten days, a year is four seasons. */
export const DAY_SECONDS = 24;
export const DAYS_PER_SEASON = 10;

export const SEASONS = [
  { name: 'Spring', skyTop: '#8ec9ee', skyBottom: '#dff3d8', ground: '#7fae5a', leaf: '#5d9b43' },
  { name: 'Summer', skyTop: '#6db7f2', skyBottom: '#fde9a8', ground: '#86b364', leaf: '#4e8f38' },
  { name: 'Autumn', skyTop: '#e8a56b', skyBottom: '#f7dcb0', ground: '#a98a4e', leaf: '#c07a2e' },
  { name: 'Winter', skyTop: '#aebfd4', skyBottom: '#e8eef4', ground: '#9aa78e', leaf: '#7d8a76' },
];

/** The garden grid: 6 columns by 4 rows of beds on the left of the screen. */
export const GRID = { cols: 6, rows: 4, x: 36, y: 108, cellW: 148, cellH: 118, bedW: 132, bedH: 96 };

/** The side panel (seed and harvest inventory) and the bottom tool belt. */
export const PANEL = { x: 952, y: 96, w: 292, h: 500 };
export const BELT = { y: 636, h: 64 };

export const TOOLS = ['hoe', 'seed', 'water', 'harvest'];
export const TOOL_NAMES = { hoe: 'Hoe', seed: 'Seeds', water: 'Watering can', harvest: 'Harvest' };

/**
 * The five crops. growth is the seconds of watered growing a plant needs to be ready;
 * seasonMult says how fast it grows in each season (Spring, Summer, Autumn, Winter).
 * value is what one harvested crop sells for; seedPrice is what one seed costs.
 */
export const CROPS = {
  tomato: {
    label: 'Tomato', seedPrice: 4, value: 12, growth: 42,
    seasonMult: [0.7, 1.0, 0.6, 0.15],
    colours: { sprout: '#6fbf4a', leaf: '#3f8f2f', fruit: '#e8483f', flower: '#ffd94d' },
  },
  carrot: {
    label: 'Carrot', seedPrice: 3, value: 8, growth: 30,
    seasonMult: [1.0, 0.7, 1.0, 0.15],
    colours: { sprout: '#79c94f', leaf: '#4a9e35', fruit: '#f08a2e', flower: '#ffffff' },
  },
  pumpkin: {
    label: 'Pumpkin', seedPrice: 6, value: 20, growth: 58,
    seasonMult: [0.5, 0.8, 1.0, 0.15],
    colours: { sprout: '#6fbf4a', leaf: '#3c7d2c', fruit: '#f08a1d', flower: '#ffcf3f' },
  },
  sunflower: {
    label: 'Sunflower', seedPrice: 3, value: 10, growth: 34,
    seasonMult: [0.7, 1.0, 0.5, 0.15],
    colours: { sprout: '#79c94f', leaf: '#4a9e35', fruit: '#f2b705', flower: '#7a4a21' },
  },
  berry: {
    label: 'Berry', seedPrice: 5, value: 15, growth: 48,
    seasonMult: [1.0, 1.0, 0.6, 0.15],
    colours: { sprout: '#6fbf4a', leaf: '#3f8f2f', fruit: '#c94f7c', flower: '#ffb3d1' },
  },
};
export const CROP_ORDER = ['tomato', 'carrot', 'pumpkin', 'sunflower', 'berry'];

/** Growth stage cut-offs, as fractions of the crop's growth time. */
export const STAGES = { seed: 0, sprout: 0.22, growing: 0.5, mature: 0.8, ready: 1.0 };

/** Moisture 0..1. Growth needs damp soil; sun dries beds out, rain soaks them all. */
export const MOISTURE = {
  start: 0.35,       // a freshly tilled bed
  afterWater: 1.0,
  afterHarvest: 0.5,
  drainPerSecond: 0.012,   // base drying
  sunnyExtra: 0.010,
  rainPerSecond: 0.25,     // rain re-wets every bed
  growthNeeds: 0.15,       // below this a plant stops growing
};

export const WEATHERS = ['sunny', 'cloudy', 'rain'];
export const WEATHER_LABEL = { sunny: 'Sunny', cloudy: 'Cloudy', rain: 'Rain' };

/** Each morning, a tilled empty bed has this chance to sprout a weed (weeds halve growth). */
export const WEED_CHANCE = 0.16;

/** Starting purse and seed pouch. */
export const START = { coins: 24, seeds: { tomato: 4, carrot: 4, pumpkin: 2, sunflower: 4, berry: 2 } };

/** The gardener walks one bed per step of the keys; the mouse jumps straight there. */
export const GARDENER = { speed: 420, radius: 20 };

export const PALETTE = {
  soilUntilled: '#8a6b46',
  soilUntilledEdge: '#6f5435',
  soilTilled: '#5d4126',
  soilTilledEdge: '#4a3319',
  soilWet: '#3f2a16',
  grass: '#7fae5a',
  panel: 'rgba(20, 28, 20, 0.82)',
  panelEdge: 'rgba(255, 255, 255, 0.16)',
  text: '#f4f1e6',
  muted: '#c9c4ae',
  gold: '#f2c94c',
  water: '#4fc3f7',
  danger: '#e5534b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best season tally is kept between visits (this browser only). */
export const BEST_KEY = 'sungrove.best';
