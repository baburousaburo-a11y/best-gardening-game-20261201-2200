// The screenshot scenes behind ?shot=start|morning|midday|harvest. Each one plays the real
// rules forward from a fresh world for a fixed amount of game time, steered by a simple
// gardener autopilot (till every bed, sow a mixed pattern, water any bed going dry, pick what
// is ripe and sow again), so the frame is what a real game looks like and the same seed
// always gives the same frame. The staging tops the seed pouch up first — a scene needs
// more seed than a fresh game starts with — and the renderer then draws the genuine state.
import { CROP_ORDER, GRID, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageOf } from './world.js';

const TOOL_HOE = 0;
const TOOL_SEED = 1;
const TOOL_WATER = 2;
const TOOL_HARVEST = 3;

// A mixed planting pattern: each bed gets a crop, spread so neighbours differ.
const LAYOUT = [
  'tomato', 'carrot', 'pumpkin', 'sunflower', 'berry', 'tomato',
  'carrot', 'sunflower', 'tomato', 'berry', 'carrot', 'pumpkin',
  'pumpkin', 'berry', 'carrot', 'tomato', 'sunflower', 'carrot',
  'sunflower', 'tomato', 'berry', 'pumpkin', 'sunflower', 'berry',
];

function tillAll(world) {
  const s = world.state;
  s.tool = TOOL_HOE;
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) world.applyAt(col, row);
  }
}

function plantWave(world, plots, when) {
  const s = world.state;
  s.tool = TOOL_SEED;
  for (const index of plots) {
    s.seedType = LAYOUT[index];
    const col = index % GRID.cols;
    const row = Math.floor(index / GRID.cols);
    world.applyAt(col, row);
  }
}

function waterDry(world) {
  const s = world.state;
  s.tool = TOOL_WATER;
  for (let index = 0; index < s.plots.length; index += 1) {
    const plot = s.plots[index];
    if (plot.tilled && plot.crop && plot.moisture < 0.6) {
      world.applyAt(index % GRID.cols, Math.floor(index / GRID.cols));
    }
  }
}

function harvestReady(world) {
  const s = world.state;
  s.tool = TOOL_HARVEST;
  for (let index = 0; index < s.plots.length; index += 1) {
    const plot = s.plots[index];
    if (plot.crop && stageOf(plot) === 4) {
      world.applyAt(index % GRID.cols, Math.floor(index / GRID.cols));
    }
  }
}

function replantEmpty(world) {
  const s = world.state;
  s.tool = TOOL_SEED;
  for (let index = 0; index < s.plots.length; index += 1) {
    const plot = s.plots[index];
    if (plot.tilled && !plot.crop && !plot.weed) {
      s.seedType = LAYOUT[index];
      world.applyAt(index % GRID.cols, Math.floor(index / GRID.cols));
    }
  }
}

/**
 * Pick up to `max` ripe beds into the basket. The beds are visited in a strided order
 * (step 5 through the 24 beds) so the picked beds spread across the garden instead of
 * emptying one whole row.
 */
function harvestSome(world, max) {
  const s = world.state;
  s.tool = TOOL_HARVEST;
  let picked = 0;
  for (let k = 0; k < s.plots.length && picked < max; k += 1) {
    const index = (k * 5) % s.plots.length;
    const plot = s.plots[index];
    if (plot.crop && stageOf(plot) === 4) {
      world.applyAt(index % GRID.cols, Math.floor(index / GRID.cols));
      picked += 1;
    }
  }
  return picked;
}

function clearWeeds(world) {
  const s = world.state;
  s.tool = TOOL_HOE;
  for (let index = 0; index < s.plots.length; index += 1) {
    if (s.plots[index].weed) world.applyAt(index % GRID.cols, Math.floor(index / GRID.cols));
  }
}

/**
 * Play `seconds` of game time. Every half second the autopilot tends the garden; `tend`
 * says what it does (water always; harvest and replant only when asked, so a scene can
 * end with ripe crops still standing).
 */
function runFor(world, seconds, tend) {
  const steps = Math.round(seconds / STEP);
  let nextTend = 0;
  for (let step = 0; step < steps; step += 1) {
    const t = step * STEP;
    if (t >= nextTend) {
      nextTend += 0.5;
      clearWeeds(world);
      waterDry(world);
      if (tend.harvest) harvestReady(world);
      if (tend.replant) replantEmpty(world);
      if (tend.sell && world.harvestCount() >= 6) world.sell();
    }
    world.step(STEP, null, false);
    if (world.state.over) break;
  }
}

function placeGardener(world, col, row, tool) {
  const s = world.state;
  const x = 36 + col * 148 + 74;
  const y = 108 + row * 118 + 48;
  s.gardener.col = col;
  s.gardener.row = row;
  s.gardener.x = x;
  s.gardener.y = y;
  s.gardener.tx = x;
  s.gardener.ty = y;
  s.gardener.moving = false;
  s.tool = tool;
}

/**
 * Set `world` to the named scene (start, morning, midday or harvest; any other name is
 * start) and return the screen to draw over it and the best tally to show.
 */
export function stageShot(name, world) {
  const s = world.state;
  world.reset();
  // The staging pouch: a scene sows far more than a fresh game's opening seeds.
  for (const type of CROP_ORDER) s.seeds[type] = 30;
  s.coins = 60;

  if (name !== 'morning' && name !== 'midday' && name !== 'harvest') {
    // Title: a young garden, half sown, sprouts and young plants showing.
    tillAll(world);
    plantWave(world, [0, 1, 2, 3, 6, 7, 8, 12, 13, 14, 18, 19], 0);
    runFor(world, 20, { harvest: false, replant: false, sell: false });
    placeGardener(world, 3, 1, TOOL_WATER);
    return { screen: SCREEN_TITLE, best: 86 };
  }

  if (name === 'morning') {
    // Spring, day 3: beds at several stages, the can in hand, a few seeds left to sow.
    tillAll(world);
    plantWave(world, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 0);
    runFor(world, 14, { harvest: false, replant: false, sell: false });
    plantWave(world, [12, 13, 14, 15, 18, 19], 0);
    runFor(world, 34, { harvest: false, replant: false, sell: false });
    // Pick a couple of the earliest carrots so the basket is not empty.
    harvestSome(world, 2);
    placeGardener(world, 2, 2, TOOL_WATER);
    return { screen: SCREEN_PLAY, best: 86 };
  }

  if (name === 'midday') {
    // Summer: the year is well under way, ripe crops, a basket filling, coins coming in.
    tillAll(world);
    plantWave(world, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23], 0);
    runFor(world, 220, { harvest: true, replant: true, sell: true });
    // Summer now: pick a few beds to free them, top the pouch up, then stop picking for
    // a while — the freed beds sprout young plants while the older ones ripen.
    harvestSome(world, 6);
    for (const type of CROP_ORDER) s.seeds[type] = 10;
    runFor(world, 25, { harvest: false, replant: true, sell: false });
    harvestSome(world, 4);
    placeGardener(world, 4, 1, TOOL_WATER);
    return { screen: SCREEN_PLAY, best: 132 };
  }

  // Autumn: the last wave left standing, beds full of ripe crops and a full basket.
  tillAll(world);
  plantWave(world, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23], 0);
  runFor(world, 430, { harvest: true, replant: true, sell: true });
  // A fresh pouch and a fresh wave, then time to ripen without picking or selling.
  for (const type of CROP_ORDER) s.seeds[type] = 30;
  clearWeeds(world);
  replantEmpty(world);
  runFor(world, 70, { harvest: false, replant: false, sell: false });
  // Pick a few ripe beds into the basket and leave the rest standing.
  harvestSome(world, 8);
  // The staging pouch for the shot: a few seeds of each kind left to sow.
  s.seeds.tomato = 6;
  s.seeds.carrot = 5;
  s.seeds.pumpkin = 4;
  s.seeds.sunflower = 6;
  s.seeds.berry = 3;
  placeGardener(world, 2, 1, TOOL_HARVEST);
  return { screen: SCREEN_PLAY, best: 210 };
}
