// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and year over.
//
// The title screen is a live demo: the autopilot gardens on its own, so
// the page shows a real game the moment it opens. Any key or click hands
// control to the player.
//
// ?seed=N fixes the weather and pest pattern. ?shot=start|play|boss|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, GRID, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HARVEST, EVENT_OVER } from './world.js';
import {
  ACTION_BUY_CAN, ACTION_CONFIRM, ACTION_FERTILIZE, ACTION_HARVEST,
  ACTION_PAUSE, ACTION_RESTART, ACTION_WATER, createInput,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

/** Which bed, if any, a point in the playfield falls on. */
function bedAt(x, y) {
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      const bx = GRID.x + col * (GRID.w + GRID.gapX);
      const by = GRID.y + row * (GRID.h + GRID.gapY);
      if (x >= bx && x < bx + GRID.w && y >= by && y < by + GRID.h) {
        return row * GRID.cols + col;
      }
    }
  }
  return -1;
}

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
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, performance.now());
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

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant, water and harvest through four seasons.');
  }

  function endYear() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Harvest year complete. Final score ${world.state.score}. Best ${best}.`);
  }

  function contextAction(point) {
    const bedIndex = bedAt(point.x, point.y);
    if (bedIndex < 0) return null;
    const bed = world.state.beds[bedIndex];
    if (bed.crop < 0) return 'plant';
    if (world.stageOf(bed) === 3) return 'harvest';
    if (bed.moist < 1) return 'water';
    return null;
  }

  function handleActions() {
    const actions = input.takeActions();
    const click = input.takeClick();
    if (screen === SCREEN_TITLE) {
      if (actions || click) startGame();
      return;
    }
    if (screen === SCREEN_OVER) {
      if (actions & ACTION_RESTART) startGame();
      return;
    }
    if (actions & ACTION_PAUSE) {
      screen = screen === SCREEN_PAUSED ? SCREEN_PLAY : SCREEN_PAUSED;
      announce(screen === SCREEN_PAUSED ? 'Paused.' : 'Playing.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    world.state.selectedSeed = input.takeSeed();
    if (click) {
      const bedIndex = bedAt(click.x, click.y);
      if (bedIndex >= 0) {
        const centre = world.bedCenter(bedIndex);
        world.state.gardener.gotoX = centre.x;
        world.state.gardener.gotoY = centre.y + GRID.h / 2 + 24;
      } else {
        world.state.gardener.gotoX = click.x;
        world.state.gardener.gotoY = click.y;
      }
      const action = contextAction(click);
      if (action) world.state.gardener.queuedAction = action;
    }
    if (actions & ACTION_BUY_CAN) world.state.buyCanRequested = true;
    if (actions & ACTION_FERTILIZE) world.state.gardener.queuedAction = 'fertilize';
    if (actions & ACTION_WATER) world.state.gardener.queuedAction = 'water';
    if (actions & ACTION_HARVEST) world.state.gardener.queuedAction = 'harvest';
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The demo gardens itself behind the title panel.
      world.step(STEP, { dx: 0, dy: 0, gotoX: null, gotoY: null, act: null }, true);
      if (world.state.over) world.reset();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const move = input.direction();
    const events = world.step(STEP, {
      dx: move.dx,
      dy: move.dy,
      buyCan: world.state.buyCanRequested === true,
    }, false);
    world.state.buyCanRequested = false;
    if (events & EVENT_HARVEST) announce(`Harvested. Coins ${world.state.coins}.`);
    if (events & EVENT_OVER) endYear();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, now);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunpatch Garden. Press any key or click to start gardening.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
