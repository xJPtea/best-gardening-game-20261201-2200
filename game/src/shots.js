// The screenshot scenes behind ?shot=start|play|boss|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by the demo autopilot, so the frame is what a real game looks
// like and the same seed always gives the same frame.
import { DAY_SECONDS, DAYS_PER_SEASON, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 19.5;
const BOSS_SECONDS = DAYS_PER_SEASON * DAY_SECONDS - 1;
const END_LIMIT_SECONDS = 4 * DAYS_PER_SEASON * DAY_SECONDS + 5;
const SAMPLE = STEP;

/** Step the world forward for `seconds` of play with the autopilot on. */
function playForward(world, seconds) {
  for (let t = 0; t < seconds; t += SAMPLE) {
    if (world.step(SAMPLE, { dx: 0, dy: 0, gotoX: null, gotoY: null, act: null }, true) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene (start, play, boss or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    playForward(world, PLAY_SECONDS);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'boss') {
    playForward(world, BOSS_SECONDS);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    playForward(world, END_LIMIT_SECONDS);
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  playForward(world, START_SECONDS);
  return { screen: SCREEN_TITLE, best: 0 };
}
