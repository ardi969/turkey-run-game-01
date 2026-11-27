// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump what must be jumped, slide under what flies at head height, dash
// when the farmer closes in), so the frame is what a short game really looks like
// and the same seed always gives the same frame.

import { FIELD, STEP, TURKEY } from './config.js';
import {
  SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, EVENT_OVER,
} from './world.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const KITCHEN_SECONDS = 18;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
/** How far ahead, in seconds, the autopilot checks each way it could move. */
const HORIZON_PLAY = 0.6;
const HORIZON_END = 0.2;

/** The nearest obstacle ahead of the turkey, or null. */
function nearestObstacle(state) {
  let nearest = null;
  for (const obstacle of state.obstacles) {
    if (obstacle.x + obstacle.width < TURKEY.x) continue;
    if (nearest === null || obstacle.x < nearest.x) nearest = obstacle;
  }
  return nearest;
}

/** Seconds until the obstacle's leading edge reaches the turkey's front: the
 * moment the turkey must already be airborne (jump) or low (slide). */
function secondsTo(state, obstacle) {
  return Math.max(0, (obstacle.x - (TURKEY.x + TURKEY.width)) / state.speed);
}

/**
 * The autopilot's move: jump what must be jumped once it is close, slide under
 * what flies at head height, dash when the farmer is near. It never slides into
 * a jump obstacle, so the play scene keeps its lives.
 */
function autopilot(state, horizon) {
  const turkey = state.turkey;
  const obstacle = nearestObstacle(state);
  if (!obstacle || !turkey.onGround) return null;
  const seconds = secondsTo(state, obstacle);
  if (seconds > horizon) return null;
  if (obstacle.move === 'jump' && seconds < 0.3) return 'jump';
  if (obstacle.move === 'slide' && seconds < 0.3) return 'slide';
  if (state.farmerGap < 26 && turkey.dashCooldown <= 0) return 'dash';
  return null;
}

/**
 * Set `world` to the named scene (start, play, kitchen or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  const state = world.state;
  if (name === 'kitchen') {
    // Jump the world straight to the kitchen stage, then play it until an oven
    // is on screen, so the frame shows the stage's signature danger.
    world.start();
    state.distance = 620;
    state.scroll = 620 * 40;
    state.stageIndex = 2;
    state.banner = { text: 'THE KITCHEN', timer: 2.4 };
    const maxSteps = 45 / STEP;
    for (let index = 0; index < maxSteps; index += 1) {
      const action = autopilot(state, HORIZON_PLAY);
      if (world.step(STEP, action ? [action] : []) & EVENT_OVER) break;
      if (index >= KITCHEN_SECONDS / STEP) {
        const ovenOnScreen = state.obstacles.some(
          (o) => o.kind === 'oven' && o.x > 250 && o.x < 900,
        );
        if (ovenOnScreen) break;
      }
    }
    return { screen: state.lives === 0 ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'play') {
    world.start();
    for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
      const action = autopilot(state, HORIZON_PLAY);
      if (world.step(STEP, action ? [action] : []) & EVENT_OVER) break;
    }
    return { screen: state.lives === 0 ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'end') {
    world.start();
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      const action = autopilot(state, HORIZON_END);
      if (world.step(STEP, action ? [action] : []) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER };
  }
  world.reset(1);
  for (let index = 0; index < START_SECONDS / STEP; index += 1) {
    world.attract(STEP);
  }
  return { screen: SCREEN_TITLE };
}
