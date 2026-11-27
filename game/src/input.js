// Keyboard and mouse input for Gobble Dash. Jump is Space / ArrowUp / W / click,
// slide is ArrowDown / S, dash is Shift / X, pause is P, restart is R. The module
// keeps an edge-triggered queue: a press is consumed once by the world, so a held
// key never double-jumps, and a click on a button never also jumps.

export const ACTION_JUMP = 'jump';
export const ACTION_SLIDE = 'slide';
export const ACTION_DASH = 'dash';
export const ACTION_START = 'start';
export const ACTION_RESTART = 'restart';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';

const KEY_ACTIONS = {
  Space: ACTION_JUMP,
  ArrowUp: ACTION_JUMP,
  KeyW: ACTION_JUMP,
  ArrowDown: ACTION_SLIDE,
  KeyS: ACTION_SLIDE,
  ShiftLeft: ACTION_DASH,
  ShiftRight: ACTION_DASH,
  KeyX: ACTION_DASH,
  Enter: ACTION_START,
  KeyR: ACTION_RESTART,
  KeyP: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
};

export function createInput(canvas) {
  const queue = [];
  const held = new Set();
  let onAction = null;
  let lastPointer = { x: 0, y: 0 };

  function push(action) {
    queue.push(action);
    if (onAction) onAction(action);
  }

  function keyDown(event) {
    if (event.repeat) return;
    const action = KEY_ACTIONS[event.code];
    if (!action) return;
    event.preventDefault();
    held.add(action);
    push(action);
  }

  function keyUp(event) {
    const action = KEY_ACTIONS[event.code];
    if (action) held.delete(action);
  }

  function pointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    lastPointer = {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
    push(ACTION_JUMP);
  }

  canvas.addEventListener('pointerdown', pointerDown);
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);

  return {
    /** Drain every action queued since the last call, oldest first. */
    drain() {
      return queue.splice(0, queue.length);
    },
    /** True while the named action's key is held down. */
    isHeld(action) {
      return held.has(action);
    },
    /** Where the last click/tap landed, in logical 1280x720 coordinates. */
    pointer() {
      return lastPointer;
    },
    /** Called the moment an action is pressed (for instant UI response). */
    set onPress(handler) {
      onAction = handler;
    },
    destroy() {
      canvas.removeEventListener('pointerdown', pointerDown);
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
    },
  };
}
