// Gobble Dash — the entry point. Runs the fixed-step loop, routes input to the
// world, plays the synthesised sounds for the world's events, and paints the
// canvas. ?seed=N fixes the farm's layout. ?shot=start|play|kitchen|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { FIELD, STEP } from './config.js';
import { createWorld, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER,
  EVENT_HIT, EVENT_PICKUP, EVENT_STAGE, EVENT_OVER, EVENT_ESCAPED, EVENT_LIFE } from './world.js';
import { createInput, ACTION_JUMP, ACTION_SLIDE, ACTION_DASH,
  ACTION_START, ACTION_RESTART, ACTION_PAUSE, ACTION_MUTE } from './input.js';
import { createAudio } from './audio.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const context = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 1) || 1;
const shot = params.get('shot');

const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();
const state = world.state;

let paused = false;
let lastStatus = '';

function resize() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
}

function paint() {
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  const offsetX = (canvas.width - FIELD.width * scale) / 2;
  const offsetY = (canvas.height - FIELD.height * scale) / 2;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = '#3a2412';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  draw(context, state, audio.isMuted());
}

function announce(text) {
  if (text === lastStatus) return;
  lastStatus = text;
  status.textContent = text;
}

function handleEvents(events) {
  if (events & EVENT_PICKUP) audio.pickup(state.combo);
  if (events & EVENT_LIFE) audio.feather();
  if (events & EVENT_HIT) {
    audio.hit();
    audio.gobble();
  }
  if (events & EVENT_STAGE) audio.stage();
  if (events & EVENT_ESCAPED) audio.escaped();
  if (events & EVENT_OVER && !(events & EVENT_ESCAPED)) audio.caught();
}

function handleAction(action, playActions) {
  audio.unlock();
  if (action === ACTION_MUTE) {
    audio.toggleMute();
    return;
  }
  if (action === ACTION_PAUSE && state.screen === SCREEN_PLAY) {
    paused = !paused;
    return;
  }
  if (state.screen === SCREEN_TITLE) {
    if (action === ACTION_START || action === ACTION_JUMP) {
      audio.gobble();
      world.start();
    }
    return;
  }
  if (state.screen === SCREEN_OVER) {
    if (action === ACTION_RESTART || action === ACTION_JUMP) {
      world.start();
      paused = false;
    }
    return;
  }
  if (action === ACTION_RESTART) {
    world.start();
    paused = false;
    return;
  }
  if (action === ACTION_JUMP || action === ACTION_SLIDE || action === ACTION_DASH) {
    playActions.push(action);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  // Drain and route every action first, so pause and mute always answer, even
  // while paused, and no stale press fires after unpausing.
  const actions = input.drain();
  const playActions = [];
  for (const action of actions) handleAction(action, playActions);
  if (paused) {
    paint();
    return;
  }
  if (state.screen === SCREEN_TITLE) {
    world.attract(STEP);
  } else if (state.screen === SCREEN_PLAY) {
    const events = world.step(STEP, playActions);
    handleEvents(events);
    announce(`Score ${Math.floor(state.score)}, distance ${Math.floor(state.distance)} metres, ${state.lives} lives.`);
  }
  paint();
}
function runShot(name) {
  const staged = stageShot(name, world);
  // Paint twice: the first warms the canvas, the second is the frame.
  paint();
  paint();
  announce(
    staged.screen === SCREEN_TITLE ? 'Gobble Dash title screen'
      : staged.screen === SCREEN_OVER ? 'Gobble Dash end screen'
        : 'Gobble Dash in play',
  );
  window.__shotReady = true;
}

window.addEventListener('resize', resize);
resize();

if (shot) {
  runShot(shot);
} else {
  requestAnimationFrame(frame);
}
