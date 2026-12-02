// The game's rules and state, with no drawing and no browser in it: the garden beds, the
// gardener, the seed pouch and harvest basket, the season calendar and the weather. step()
// advances one fixed step and returns what happened as bit flags, so the caller can react
// (sounds, announcements) without the world knowing about screens or sound. Nothing here
// allocates after createWorld returns.
import {
  CROPS, CROP_ORDER, DAYS_PER_SEASON, DAY_SECONDS, GARDENER, GRID, MOISTURE, SEASONS,
  START, STAGES, WEATHERS, WEED_CHANCE,
} from './config.js';

export const TOOL_HOE = 0;
export const TOOL_SEED = 1;
export const TOOL_WATER = 2;
export const TOOL_HARVEST = 3;

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SELL = 8;
export const EVENT_TILL = 16;
export const EVENT_DAY = 32;
export const EVENT_SEASON = 64;
export const EVENT_OVER = 128;
export const EVENT_ERROR = 256;
export const EVENT_WEED = 512;

export function plotIndex(col, row) {
  return row * GRID.cols + col;
}

export function plotRect(col, row) {
  return {
    x: GRID.x + col * GRID.cellW + (GRID.cellW - GRID.bedW) / 2,
    y: GRID.y + row * GRID.cellH + (GRID.cellH - GRID.bedH) / 2,
    w: GRID.bedW,
    h: GRID.bedH,
  };
}

export function plotCentre(col, row) {
  const r = plotRect(col, row);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

/** Growth stage 0..4: seed, sprout, growing, mature, ready. */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const f = plot.crop.growth / CROPS[plot.crop.type].growth;
  if (f >= STAGES.ready) return 4;
  if (f >= STAGES.mature) return 3;
  if (f >= STAGES.growing) return 2;
  if (f >= STAGES.sprout) return 1;
  return 0;
}

export function seasonMult(type, seasonIdx) {
  return CROPS[type].seasonMult[seasonIdx];
}

export function createWorld(random) {
  const plots = [];
  for (let index = 0; index < GRID.cols * GRID.rows; index += 1) {
    plots.push({ tilled: false, crop: null, moisture: 0, weed: false });
  }
  const seeds = {};
  const harvest = {};
  for (const type of CROP_ORDER) {
    seeds[type] = START.seeds[type];
    harvest[type] = 0;
  }
  const state = {
    plots,
    gardener: { col: 2, row: 1, x: 0, y: 0, tx: 0, ty: 0, moving: false },
    tool: TOOL_WATER,
    seedType: 'tomato',
    seeds,
    harvest,
    coins: START.coins,
    earned: 0,
    sold: 0,
    harvested: 0,
    planted: 0,
    watered: 0,
    season: 0,
    day: 1,
    dayT: 0,
    weather: 'sunny',
    over: false,
    drops: [], // watering splashes, purely visual, capped
  };

  function centreOf(col, row) {
    return plotCentre(col, row);
  }

  function reset() {
    for (const plot of plots) {
      plot.tilled = false;
      plot.crop = null;
      plot.moisture = 0;
      plot.weed = false;
    }
    for (const type of CROP_ORDER) {
      state.seeds[type] = START.seeds[type];
      state.harvest[type] = 0;
    }
    state.coins = START.coins;
    state.earned = 0;
    state.sold = 0;
    state.harvested = 0;
    state.planted = 0;
    state.watered = 0;
    state.season = 0;
    state.day = 1;
    state.dayT = 0;
    state.weather = 'sunny';
    state.over = false;
    state.drops.length = 0;
    state.tool = TOOL_WATER;
    state.seedType = 'tomato';
    const c = centreOf(2, 1);
    state.gardener.col = 2;
    state.gardener.row = 1;
    state.gardener.x = c.x;
    state.gardener.y = c.y;
    state.gardener.tx = c.x;
    state.gardener.ty = c.y;
    state.gardener.moving = false;
  }

  function harvestCount() {
    let total = 0;
    for (const type of CROP_ORDER) total += state.harvest[type];
    return total;
  }

  function harvestValue() {
    let total = 0;
    for (const type of CROP_ORDER) total += state.harvest[type] * CROPS[type].value;
    return total;
  }

  function rollWeather() {
    const roll = random();
    state.weather = roll < 0.45 ? 'sunny' : roll < 0.8 ? 'cloudy' : 'rain';
  }

  function newDay() {
    state.day += 1;
    if (state.day > DAYS_PER_SEASON) {
      state.day = 1;
      state.season += 1;
      if (state.season >= SEASONS.length) {
        state.season = SEASONS.length - 1;
        state.over = true;
        return EVENT_OVER;
      }
      return EVENT_SEASON;
    }
    return EVENT_DAY;
  }

  function sproutWeeds() {
    for (const plot of plots) {
      if (plot.tilled && !plot.crop && !plot.weed && random() < WEED_CHANCE) plot.weed = true;
    }
  }

  /**
   * Use the current tool on the bed at (col, row). Returns an event flag, or EVENT_ERROR
   * when the tool cannot do anything there (no seed left, dry bed already wet, and so on).
   */
  function applyAt(col, row) {
    if (col < 0 || col >= GRID.cols || row < 0 || row >= GRID.rows) return EVENT_ERROR;
    const plot = plots[plotIndex(col, row)];
    if (state.tool === TOOL_HOE) {
      if (plot.weed) {
        plot.weed = false;
        return EVENT_WEED;
      }
      if (!plot.tilled) {
        plot.tilled = true;
        plot.moisture = MOISTURE.start;
        return EVENT_TILL;
      }
      return EVENT_ERROR;
    }
    if (state.tool === TOOL_SEED) {
      if (!plot.tilled || plot.crop) return EVENT_ERROR;
      if (state.seeds[state.seedType] <= 0) return EVENT_ERROR;
      state.seeds[state.seedType] -= 1;
      plot.crop = { type: state.seedType, growth: 0 };
      state.planted += 1;
      return EVENT_PLANT;
    }
    if (state.tool === TOOL_WATER) {
      if (!plot.tilled) return EVENT_ERROR;
      if (plot.moisture > 0.97) return EVENT_ERROR;
      plot.moisture = MOISTURE.afterWater;
      state.watered += 1;
      const c = centreOf(col, row);
      if (state.drops.length < 40) {
        for (let i = 0; i < 6; i += 1) {
          state.drops.push({ x: c.x + (random() - 0.5) * 70, y: c.y - 20 - random() * 30, vy: 160 + random() * 120, life: 0.5 });
        }
      }
      return EVENT_WATER;
    }
    // Harvest: only a ready plant comes out of the ground, into the basket.
    if (!plot.crop || stageOf(plot) < 4) return EVENT_ERROR;
    state.harvest[plot.crop.type] += 1;
    state.harvested += 1;
    plot.crop = null;
    plot.moisture = MOISTURE.afterHarvest;
    return EVENT_HARVEST;
  }

  /** Sell the whole basket. Returns EVENT_SELL, or EVENT_ERROR when the basket is empty. */
  function sell() {
    const value = harvestValue();
    if (value <= 0) return EVENT_ERROR;
    for (const type of CROP_ORDER) state.harvest[type] = 0;
    state.coins += value;
    state.earned += value;
    state.sold += value;
    return EVENT_SELL;
  }

  /** Buy one seed of `type`. Returns true when the purse covered it. */
  function buySeed(type) {
    if (state.coins < CROPS[type].seedPrice) return false;
    state.coins -= CROPS[type].seedPrice;
    state.seeds[type] += 1;
    return true;
  }

  function cycleSeed(dir) {
    const idx = CROP_ORDER.indexOf(state.seedType);
    state.seedType = CROP_ORDER[(idx + dir + CROP_ORDER.length) % CROP_ORDER.length];
  }

  /**
   * One fixed step. `move` is {dx, dy} from the keys (-1, 0 or 1 each) and `apply` asks the
   * gardener to use the current tool on the bed they stand on. The mouse path sets the
   * gardener's target directly and calls applyAt itself, so it passes neither.
   */
  function step(dt, move, apply) {
    if (state.over) return 0;
    let events = 0;

    // The day clock, the weather and the weeds.
    state.dayT += dt;
    if (state.dayT >= DAY_SECONDS) {
      state.dayT -= DAY_SECONDS;
      const dayEvent = newDay();
      if (dayEvent === EVENT_OVER) return EVENT_OVER;
      events |= dayEvent;
      rollWeather();
      sproutWeeds();
    }

    // Soil dries in the sun; rain soaks every bed a little each step.
    const drain = MOISTURE.drainPerSecond + (state.weather === 'sunny' ? MOISTURE.sunnyExtra : 0);
    for (const plot of plots) {
      if (!plot.tilled) continue;
      if (state.weather === 'rain') plot.moisture = Math.min(1, plot.moisture + MOISTURE.rainPerSecond * dt);
      else plot.moisture = Math.max(0, plot.moisture - drain * dt);
      if (plot.crop && plot.moisture > MOISTURE.growthNeeds) {
        const mult = seasonMult(plot.crop.type, state.season) * (plot.weed ? 0.5 : 1);
        plot.crop.growth += dt * mult;
      }
    }

    // Watering splashes fall and fade.
    for (let i = state.drops.length - 1; i >= 0; i -= 1) {
      const drop = state.drops[i];
      drop.y += drop.vy * dt;
      drop.life -= dt;
      if (drop.life <= 0) state.drops.splice(i, 1);
    }

    // The gardener walks toward the target bed, one smooth glide at a time.
    const g = state.gardener;
    if (move && (move.dx !== 0 || move.dy !== 0)) {
      const nc = Math.min(GRID.cols - 1, Math.max(0, g.col + move.dx));
      const nr = Math.min(GRID.rows - 1, Math.max(0, g.row + move.dy));
      if (nc !== g.col || nr !== g.row) {
        g.col = nc;
        g.row = nr;
        const c = centreOf(nc, nr);
        g.tx = c.x;
        g.ty = c.y;
        g.moving = true;
      }
    }
    const dx = g.tx - g.x;
    const dy = g.ty - g.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 1) {
      const hop = Math.min(dist, GARDENER.speed * dt);
      g.x += (dx / dist) * hop;
      g.y += (dy / dist) * hop;
    } else {
      g.x = g.tx;
      g.y = g.ty;
      g.moving = false;
    }

    if (apply) events |= applyAt(g.col, g.row);
    return events;
  }

  reset();
  return { state, reset, step, applyAt, sell, buySeed, cycleSeed, harvestCount, harvestValue, plotIndex };
}
