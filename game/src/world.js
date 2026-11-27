// Gobble Dash's simulation: the turkey runs, jumps, slides and dashes through four
// stages of the farm, chased by Farmer Bram, dodging fences, knives and ovens and
// grabbing corn on the way to the forest. A fixed 1/60 s step keeps the rules the
// same on every display; the renderer only draws what this module decides.

import {
  FIELD, STEP, ESCAPE_DISTANCE, TURKEY, RUN, LIVES, FARMER, SPAWN, POINTS,
  STAGES, OBSTACLES, PICKUPS,
} from './config.js';
import { makeRandom, randomPick, randomRange } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_STAGE = 4;
export const EVENT_OVER = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_LIFE = 32;

/** The turkey's hitbox: a little narrower than the drawing, so a graze is not a hit. */
function turkeyBox(state) {
  const sliding = state.turkey.slideTimer > 0;
  return {
    x: TURKEY.x + 3,
    y: state.turkey.y,
    width: sliding ? TURKEY.slideWidth : TURKEY.width - 6,
    height: sliding ? TURKEY.slideHeight : TURKEY.height,
  };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/** The top y of a flying obstacle, from its bottom offset above the ground. */
function flyTop(def) {
  return FIELD.groundY - def.flyBottom - def.height;
}

export function createWorld(seed = 1) {
  let random = makeRandom(seed);
  const state = freshState();

  function freshState() {
    return {
      screen: SCREEN_TITLE,
      endKind: null,
      time: 0,
      distance: 0,
      score: 0,
      best: 0,
      lives: LIVES,
      combo: 0,
      comboTimer: 0,
      speed: RUN.startSpeed,
      stageIndex: 0,
      banner: { text: 'THE FARMYARD', timer: 0 },
      hitFlash: 0,
      shake: 0,
      farmerGap: FARMER.startGap,
      turkey: {
        y: FIELD.groundY - TURKEY.height,
        vy: 0,
        onGround: true,
        slideTimer: 0,
        dashTimer: 0,
        dashCooldown: 0,
        invuln: 0,
        runPhase: 0,
      },
      obstacles: [],
      pickups: [],
      particles: [],
      spawnTimer: 1.2,
      pickupTimer: 1.4,
      scroll: 0,
    };
  }

  function stageFor(distance) {
    let index = 0;
    for (let i = 0; i < STAGES.length; i += 1) {
      if (distance >= STAGES[i].from) index = i;
    }
    return index;
  }

  function spawnObstacleGroup() {
    const stage = STAGES[state.stageIndex];
    const kind = randomPick(random, stage.obstacles);
    const def = OBSTACLES[kind];
    const x = FIELD.width + 60;
    let y = FIELD.groundY - def.height;
    if (def.flyBottom !== undefined) y = flyTop(def);
    state.obstacles.push({
      kind, x, y, width: def.width, height: def.height,
      move: def.move, spin: random() * Math.PI * 2, passed: false,
    });
    let groupWidth = 0;
    // A third of the time a second obstacle trails the first, far enough to
    // land between the two and jump again.
    if (random() < SPAWN.pairChance) {
      const kind2 = randomPick(random, stage.obstacles);
      const def2 = OBSTACLES[kind2];
      let y2 = FIELD.groundY - def2.height;
      if (def2.flyBottom !== undefined) y2 = flyTop(def2);
      groupWidth = randomRange(random, SPAWN.pairMinGapPx, SPAWN.pairMaxGapPx);
      state.obstacles.push({
        kind: kind2, x: x + groupWidth, y: y2,
        width: def2.width, height: def2.height, move: def2.move,
        spin: random() * Math.PI * 2, passed: false,
      });
    }
    // Corn arcing over the obstacle rewards a well-timed jump.
    if (random() < 0.7) {
      for (let i = 0; i < 3; i += 1) {
        state.pickups.push({
          kind: 'corn', x: x + 10 + i * 42,
          y: FIELD.groundY - 90 - Math.sin((i / 2) * Math.PI) * 70,
          size: PICKUPS.corn.size, bob: random() * Math.PI * 2, taken: false,
        });
      }
    }
    return groupWidth;
  }

  function spawnPickupLine() {
    const roll = random();
    if (roll < 0.12 && state.lives < LIVES) {
      state.pickups.push({
        kind: 'pie', x: FIELD.width + 60, y: FIELD.groundY - PICKUPS.pie.size,
        size: PICKUPS.pie.size, bob: 0, taken: false,
      });
      return;
    }
    if (roll < 0.3) {
      state.pickups.push({
        kind: 'feather', x: FIELD.width + 60, y: FIELD.groundY - 210,
        size: PICKUPS.feather.size, bob: random() * Math.PI * 2, taken: false,
      });
      return;
    }
    const count = 3 + Math.floor(random() * 3);
    const baseY = FIELD.groundY - PICKUPS.corn.size - randomRange(random, 0, 60);
    for (let i = 0; i < count; i += 1) {
      state.pickups.push({
        kind: 'corn', x: FIELD.width + 60 + i * 44, y: baseY,
        size: PICKUPS.corn.size, bob: random() * Math.PI * 2, taken: false,
      });
    }
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const v = randomRange(random, speed * 0.4, speed);
      state.particles.push({
        x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 120,
        life: randomRange(random, 0.4, 0.9), maxLife: 0.9, color,
        size: randomRange(random, 3, 7),
      });
    }
  }

  function endRun(kind) {
    state.screen = SCREEN_OVER;
    state.endKind = kind;
    if (kind === 'escaped') {
      state.score += POINTS.escapeBonus;
      burst(TURKEY.x + 26, FIELD.groundY - 80, '#f1c40f', 60, 420);
      burst(TURKEY.x + 26, FIELD.groundY - 80, '#e07b39', 40, 340);
    }
    return kind === 'escaped' ? EVENT_ESCAPED | EVENT_OVER : EVENT_OVER;
  }

  function applyAction(action, events) {
    const turkey = state.turkey;
    if (action === 'jump') {
      // A jump cancels a slide: sliding into a jump obstacle must stay escapable.
      if (turkey.onGround) {
        turkey.slideTimer = 0;
        turkey.y = FIELD.groundY - TURKEY.height;
        turkey.vy = -TURKEY.jumpVelocity;
        turkey.onGround = false;
        return EVENT_NONE;
      }
      return EVENT_NONE;
    }
    if (action === 'slide') {
      if (turkey.onGround && turkey.slideTimer <= 0) {
        turkey.slideTimer = TURKEY.slideSeconds;
      }
      return EVENT_NONE;
    }
    if (action === 'dash') {
      if (turkey.dashCooldown <= 0 && turkey.dashTimer <= 0) {
        turkey.dashTimer = TURKEY.dashSeconds;
        turkey.dashCooldown = TURKEY.dashCooldownSeconds;
        burst(TURKEY.x, FIELD.groundY - 30, '#fff3d6', 10, 200);
      }
      return EVENT_NONE;
    }
    return events;
  }

  function step(dt, actions) {
    let events = EVENT_NONE;
    const turkey = state.turkey;
    state.time += dt;

    for (const action of actions) {
      if (action === 'jump' || action === 'slide' || action === 'dash') {
        events |= applyAction(action, events);
      }
    }

    // Timers.
    if (turkey.slideTimer > 0) turkey.slideTimer -= dt;
    if (turkey.dashTimer > 0) turkey.dashTimer -= dt;
    if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;
    if (turkey.invuln > 0) turkey.invuln -= dt;
    if (state.hitFlash > 0) state.hitFlash -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (state.banner.timer > 0) state.banner.timer -= dt;
    state.farmerGap = Math.min(
      FARMER.startGap,
      state.farmerGap + FARMER.recoverPerSecond * dt,
    );

    // Vertical physics.
    if (!turkey.onGround) {
      turkey.vy += TURKEY.gravity * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y + TURKEY.height >= FIELD.groundY) {
        turkey.y = FIELD.groundY - TURKEY.height;
        turkey.vy = 0;
        turkey.onGround = true;
        burst(TURKEY.x + 26, FIELD.groundY, '#c9a227', 6, 120);
      }
    }
    if (turkey.slideTimer > 0) turkey.y = FIELD.groundY - TURKEY.slideHeight;
    else if (turkey.onGround) turkey.y = FIELD.groundY - TURKEY.height;

    // Speed grows with distance; dash multiplies the scroll.
    state.speed = Math.min(RUN.maxSpeed, RUN.startSpeed + state.distance * RUN.speedPerMetre);
    const scrollSpeed = state.speed * (turkey.dashTimer > 0 ? RUN.dashMultiplier : 1);
    const dx = scrollSpeed * dt;
    state.scroll += dx;
    state.distance += dx / 40;
    state.score += (dx / 40) * POINTS.perMetre;
    turkey.runPhase += dt * (scrollSpeed / 28);

    // Stage changes.
    const stageIndex = stageFor(state.distance);
    if (stageIndex !== state.stageIndex) {
      state.stageIndex = stageIndex;
      state.banner = { text: STAGES[stageIndex].name, timer: 2.4 };
      events |= EVENT_STAGE;
    }

    // Spawning: the next group waits until the turkey could have landed from
    // this group's last obstacle and jumped again (see SPAWN in config.js).
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      const groupWidth = spawnObstacleGroup();
      const gapPx = groupWidth
        + (SPAWN.jumpAirSeconds + SPAWN.triggerSeconds) * state.speed
        + SPAWN.slackPx;
      state.spawnTimer = (gapPx / state.speed) * randomRange(random, 1.0, 1.15);
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickupLine();
      state.pickupTimer = SPAWN.pickupInterval + randomRange(random, -SPAWN.pickupJitter, SPAWN.pickupJitter);
    }

    // Move the world left.
    for (const obstacle of state.obstacles) {
      obstacle.x -= dx;
      if (obstacle.kind === 'knifeLow' || obstacle.kind === 'knifeHigh') obstacle.spin += dt * 9;
      if (obstacle.kind === 'rollingpin') obstacle.spin += dt * 12;
    }
    for (const pickup of state.pickups) pickup.x -= dx;
    state.obstacles = state.obstacles.filter((o) => o.x + o.width > -80);
    state.pickups = state.pickups.filter((p) => p.x + p.size > -80 && !p.taken);

    // Particles.
    for (const particle of state.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 900 * dt;
      particle.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);

    // Pickups.
    const box = turkeyBox(state);
    for (const pickup of state.pickups) {
      if (pickup.taken) continue;
      const bobY = pickup.y + Math.sin(state.time * 3 + pickup.bob) * 5;
      const pickupBox = { x: pickup.x, y: bobY, width: pickup.size, height: pickup.size };
      if (boxesOverlap(box, pickupBox)) {
        pickup.taken = true;
        state.combo = Math.min(POINTS.comboMax, state.combo + 1);
        state.comboTimer = POINTS.comboWindowSeconds;
        const base = PICKUPS[pickup.kind].points;
        state.score += base * state.combo;
        if (pickup.kind === 'pie' && state.lives < LIVES) {
          state.lives += 1;
          events |= EVENT_LIFE;
        }
        burst(pickup.x + pickup.size / 2, bobY + pickup.size / 2,
          pickup.kind === 'feather' ? '#f1c40f' : pickup.kind === 'pie' ? '#e07b39' : '#ffd94a', 12, 220);
        events |= EVENT_PICKUP;
      }
    }

    // Obstacles: passing one cleanly is worth points; hitting one costs a life.
    for (const obstacle of state.obstacles) {
      if (!obstacle.passed && obstacle.x + obstacle.width < TURKEY.x) {
        obstacle.passed = true;
        state.score += OBSTACLES[obstacle.kind].points;
      }
      if (turkey.invuln > 0 || turkey.dashTimer > 0) continue;
      if (boxesOverlap(box, obstacle)) {
        state.lives -= 1;
        state.farmerGap = Math.max(FARMER.minGap, state.farmerGap - FARMER.hitCloses);
        turkey.invuln = TURKEY.invulnerableSeconds;
        state.hitFlash = 0.5;
        state.shake = 0.4;
        state.combo = 0;
        burst(TURKEY.x + 26, turkey.y + 30, '#fff3d6', 22, 320);
        events |= EVENT_HIT;
        if (state.lives <= 0) {
          state.best = Math.max(state.best, Math.floor(state.score));
          return events | endRun('caught');
        }
      }
    }

    // Escape: the forest gate at the end of the road.
    if (state.distance >= ESCAPE_DISTANCE) {
      state.best = Math.max(state.best, Math.floor(state.score));
      return events | endRun('escaped');
    }
    return events;
  }

  return {
    state,
    reset(seedValue = 1) {
      const fresh = freshState();
      state.screen = fresh.screen;
      state.endKind = fresh.endKind;
      state.time = fresh.time;
      state.distance = fresh.distance;
      state.score = fresh.score;
      state.best = Math.max(state.best, fresh.best);
      state.lives = fresh.lives;
      state.combo = fresh.combo;
      state.comboTimer = fresh.comboTimer;
      state.speed = fresh.speed;
      state.stageIndex = fresh.stageIndex;
      state.banner = fresh.banner;
      state.hitFlash = fresh.hitFlash;
      state.shake = fresh.shake;
      state.farmerGap = fresh.farmerGap;
      state.turkey = fresh.turkey;
      state.obstacles = fresh.obstacles;
      state.pickups = fresh.pickups;
      state.particles = fresh.particles;
      state.spawnTimer = fresh.spawnTimer;
      state.pickupTimer = fresh.pickupTimer;
      state.scroll = fresh.scroll;
      // A fresh generator keeps a reset run deterministic.
      random = makeRandom(seedValue);
    },
    start() {
      const best = state.best;
      const fresh = freshState();
      Object.assign(state, fresh);
      state.best = best;
      state.screen = SCREEN_PLAY;
      state.banner = { text: 'THE FARMYARD — RUN!', timer: 2.4 };
    },
    /** One fixed step of play. Returns an EVENT_* bitmask. */
    step,
    /** The title screen's attract mode: the farm scrolls and the turkey runs on its own. */
    attract(dt) {
      state.time += dt;
      state.scroll += RUN.startSpeed * 0.6 * dt;
      state.turkey.runPhase += dt * 8;
      if (state.banner.timer > 0) state.banner.timer -= dt;
      return EVENT_NONE;
    },
  };
}
