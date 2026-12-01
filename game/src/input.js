// Keyboard and mouse input: movement keys, action keys, seed selection,
// and clicks on the garden. takeActions() returns what happened since the
// last call, so the loop never misses a keypress.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_WATER = 8;
export const ACTION_HARVEST = 16;
export const ACTION_BUY_CAN = 32;
export const ACTION_FERTILIZE = 64;

const KEY_ACTIONS = {
  Space: ACTION_CONFIRM | ACTION_WATER,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  KeyR: ACTION_RESTART,
  KeyE: ACTION_HARVEST,
  KeyB: ACTION_BUY_CAN,
  KeyF: ACTION_FERTILIZE,
};

export function createInput(canvas) {
  const keys = new Set();
  let queued = 0;
  let seed = 0;
  let click = null;

  function viewPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Digit1') seed = 0;
    else if (event.code === 'Digit2') seed = 1;
    else if (event.code === 'Digit3') seed = 2;
    else if (event.code === 'Digit4') seed = 3;
    const action = KEY_ACTIONS[event.code];
    if (action !== undefined) {
      queued |= action;
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  canvas.addEventListener('mousedown', (event) => {
    const point = viewPoint(event);
    click = point;
    queued |= ACTION_CONFIRM;
  });

  function direction() {
    let dx = 0;
    let dy = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
    return { dx, dy };
  }

  function takeActions() {
    const actions = queued;
    queued = 0;
    return actions;
  }

  function takeClick() {
    const point = click;
    click = null;
    return point;
  }

  function takeSeed() {
    return seed;
  }

  return { direction, takeActions, takeClick, takeSeed };
}
