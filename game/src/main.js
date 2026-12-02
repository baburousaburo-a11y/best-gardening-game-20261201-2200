// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the weather and weed pattern. ?shot=start|morning|midday|harvest (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, GRID, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_DAY, EVENT_ERROR, EVENT_HARVEST, EVENT_OVER, EVENT_PLANT, EVENT_SEASON,
  EVENT_SELL, EVENT_TILL, EVENT_WATER, EVENT_WEED, createWorld,
} from './world.js';
import {
  ACTION_BUY, ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_SEED_NEXT,
  ACTION_SEED_PREV, ACTION_SELL, createInput,
} from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best tally then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    const hover = null;
    renderer.draw(world.state, scene.screen, scene.best, hover, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let muted = false;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each harvest.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Spring, day 1. Till a bed, sow a seed, keep it watered.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.earned > best) {
      best = world.state.earned;
      saveBest(best);
    }
    announce(`The year is done. You earned ${world.state.earned} coins. Best ${best}.`);
  }

  function playEvent(events) {
    if (events & EVENT_TILL) audio.till();
    if (events & EVENT_PLANT) audio.plant();
    if (events & EVENT_WATER) audio.water();
    if (events & EVENT_HARVEST) {
      audio.harvest();
      announce(`Picked a crop. Basket holds ${world.harvestCount()}.`);
    }
    if (events & EVENT_SELL) {
      audio.sell();
      announce(`Sold the basket for ${world.state.sold} coins in all.`);
    }
    if (events & EVENT_WEED) audio.weed();
    if (events & EVENT_SEASON) {
      audio.season();
      announce(`A new season begins.`);
    }
    if (events & EVENT_DAY) {
      // A quiet new-day note is enough; the calendar shows the rest.
    }
    if (events & EVENT_ERROR) audio.error();
    if (events & EVENT_OVER) endGame();
  }

  /** A click on a bed uses the current tool there; a click on the panel or belt works that control. */
  function handleClicks() {
    for (const click of input.takeClicks()) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        startGame();
        continue;
      }
      if (screen !== SCREEN_PLAY) continue;
      const ui = renderer.uiAt(click.x, click.y, world.state);
      if (ui) {
        if (ui.kind === 'tool') {
          world.state.tool = ui.index;
        } else if (ui.kind === 'seed') {
          world.state.seedType = ui.type;
          world.state.tool = 1;
        } else if (ui.kind === 'buy') {
          if (world.buySeed(ui.type)) {
            audio.sell();
            announce(`Bought one ${ui.type} seed.`);
          } else audio.error();
        } else if (ui.kind === 'sell') {
          playEvent(world.sell());
        }
        continue;
      }
      const plot = renderer.plotAt(click.x, click.y);
      if (plot) {
        // Walk over there and use the tool on that bed.
        const g = world.state.gardener;
        g.col = plot.col;
        g.row = plot.row;
        const cx = GRID.x + plot.col * GRID.cellW + GRID.cellW / 2;
        const cy = GRID.y + plot.row * GRID.cellH + GRID.cellH / 2;
        g.tx = cx;
        g.ty = cy;
        playEvent(world.applyAt(plot.col, plot.row));
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const toolKey = input.takeToolKey();
    if (toolKey >= 0) world.state.tool = toolKey;
    if (actions & ACTION_SEED_PREV) {
      world.cycleSeed(-1);
      world.state.tool = 1;
    }
    if (actions & ACTION_SEED_NEXT) {
      world.cycleSeed(1);
      world.state.tool = 1;
    }
    if (actions & ACTION_SELL) playEvent(world.sell());
    if (actions & ACTION_BUY) {
      if (world.buySeed(world.state.seedType)) audio.sell();
      else audio.error();
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The title screen's backdrop: a quiet garden that tends itself, nothing scores.
      world.step(STEP, null, false);
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    // Walk one bed per glide: a held key only steers once the gardener has arrived.
    const g = world.state.gardener;
    const dir = g.moving ? { dx: 0, dy: 0 } : input.direction();
    const events = world.step(STEP, dir, false);
    playEvent(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // Actions first, so a tool key pressed just before a click already applies to it.
    handleActions();
    handleClicks();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const hover = screen === SCREEN_PLAY ? renderer.plotAt(input.hover().x, input.hover().y) : null;
    renderer.draw(world.state, screen, best, hover, muted);
  }

  // Leaving the tab pauses a running game rather than letting a season pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // Space also uses the tool on the bed the gardener stands on.
  window.addEventListener('keydown', (event) => {
    if ((event.code === 'Space' || event.code === 'Enter') && screen === SCREEN_PLAY && !event.repeat) {
      playEvent(world.applyAt(world.state.gardener.col, world.state.gardener.row));
    }
  });

  announce('Sungrove. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
