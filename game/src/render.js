// Gobble Dash's renderer: every pixel is drawn on a canvas — the turkey, Farmer
// Bram, the farm, the kitchen and the forest, the HUD and the menus. Nothing is
// loaded from a file, so the game plays with the network off.

import { FIELD, ESCAPE_DISTANCE, TURKEY, STAGES, PALETTE } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './world.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A little autumn leaf drifting in the background, for depth. */
function drawLeaf(ctx, x, y, size, color, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size, 0, 0, size);
  ctx.quadraticCurveTo(-size, 0, 0, -size);
  ctx.fill();
  ctx.restore();
}

function drawSky(ctx, state) {
  const stage = STAGES[state.stageIndex];
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  gradient.addColorStop(0, stage.skyTop);
  gradient.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

  // Low autumn sun.
  ctx.fillStyle = '#fff2b0';
  ellipse(ctx, 1080, 110, 52, 52);
  ctx.fillStyle = 'rgba(255, 242, 176, 0.35)';
  ellipse(ctx, 1080, 110, 78, 78);

  // Clouds drift slower than the world (parallax).
  ctx.fillStyle = 'rgba(255, 243, 214, 0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 - state.scroll * 0.15) % 1400 + 1400) % 1400 - 60;
    const cy = 70 + i * 42;
    ellipse(ctx, cx, cy, 62, 20);
    ellipse(ctx, cx + 42, cy + 6, 46, 16);
    ellipse(ctx, cx - 44, cy + 8, 40, 14);
  }

  // Rolling hills and the farm's silhouette.
  ctx.fillStyle = stage.hills;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  for (let x = 0; x <= FIELD.width; x += 40) {
    const hillX = x + ((state.scroll * 0.3) % 320);
    ctx.lineTo(x, FIELD.groundY - 90 - Math.sin((hillX / 320) * Math.PI) * 46);
  }
  ctx.lineTo(FIELD.width, FIELD.groundY);
  ctx.closePath();
  ctx.fill();

  // Barn silhouette on the farmyard, a cornfield row, a kitchen window, pines.
  if (state.stageIndex === 0) {
    const bx = 900 - ((state.scroll * 0.5) % 1600);
    ctx.fillStyle = '#7a3b22';
    ctx.fillRect(bx, FIELD.groundY - 150, 150, 90);
    ctx.beginPath();
    ctx.moveTo(bx - 12, FIELD.groundY - 148);
    ctx.lineTo(bx + 75, FIELD.groundY - 205);
    ctx.lineTo(bx + 162, FIELD.groundY - 148);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(bx + 62, FIELD.groundY - 96, 26, 36);
  } else if (state.stageIndex === 1) {
    ctx.strokeStyle = '#8a6d1f';
    ctx.lineWidth = 4;
    for (let i = 0; i < 14; i += 1) {
      const sx = ((i * 96 - state.scroll * 0.5) % 1400 + 1400) % 1400 - 40;
      ctx.beginPath();
      ctx.moveTo(sx, FIELD.groundY - 60);
      ctx.lineTo(sx + 12, FIELD.groundY - 130);
      ctx.moveTo(sx + 24, FIELD.groundY - 60);
      ctx.lineTo(sx + 12, FIELD.groundY - 130);
      ctx.stroke();
    }
  } else if (state.stageIndex === 2) {
    // The farmhouse kitchen: tiled walls and a window that stays in view.
    ctx.strokeStyle = 'rgba(58, 36, 18, 0.12)';
    ctx.lineWidth = 2;
    for (let y = 46; y < FIELD.groundY; y += 46) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD.width, y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 243, 214, 0.9)';
    ctx.fillRect(950, 110, 150, 170);
    ctx.strokeStyle = '#6e3f1d';
    ctx.lineWidth = 6;
    ctx.strokeRect(950, 110, 150, 170);
    ctx.beginPath();
    ctx.moveTo(1025, 110);
    ctx.lineTo(1025, 280);
    ctx.moveTo(950, 195);
    ctx.lineTo(1100, 195);
    ctx.stroke();
    ctx.fillStyle = '#f7b267';
    ellipse(ctx, 1025, 150, 28, 28);
    // Hanging pots and pans.
    ctx.strokeStyle = '#3f3a38';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i += 1) {
      const px = 140 + i * 90;
      ctx.beginPath();
      ctx.moveTo(px, 90);
      ctx.lineTo(px, 130);
      ctx.stroke();
      ctx.fillStyle = '#2f3336';
      ellipse(ctx, px, 150, 26, 18);
    }
  } else {
    ctx.fillStyle = '#2f4a24';
    for (let i = 0; i < 8; i += 1) {
      const tx = ((i * 190 - state.scroll * 0.5) % 1400 + 1400) % 1400 - 40;
      ctx.beginPath();
      ctx.moveTo(tx, FIELD.groundY - 60);
      ctx.lineTo(tx + 34, FIELD.groundY - 190);
      ctx.lineTo(tx + 68, FIELD.groundY - 60);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawGround(ctx, state) {
  const stage = STAGES[state.stageIndex];
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 14);
  // Dirt speckles and grass tufts scrolling with the world.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let i = 0; i < 40; i += 1) {
    const x = ((i * 173 - state.scroll) % 1400 + 1400) % 1400 - 60;
    const y = FIELD.groundY + 24 + ((i * 37) % 70);
    ctx.fillRect(x, y, 10, 4);
  }
  ctx.strokeStyle = stage.grass;
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i += 1) {
    const x = ((i * 211 - state.scroll * 1.0) % 1400 + 1400) % 1400 - 60;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY);
    ctx.lineTo(x + 4, FIELD.groundY - 10);
    ctx.moveTo(x + 8, FIELD.groundY);
    ctx.lineTo(x + 12, FIELD.groundY - 8);
    ctx.stroke();
  }
  // The forest gate at the end of the road: its world x is the escape distance.
  const remaining = ESCAPE_DISTANCE * 40 - state.scroll;
  if (remaining < FIELD.width + 200 && remaining > -200) {
    const drawX = remaining;
    ctx.fillStyle = '#3a2412';
    ctx.fillRect(drawX, FIELD.groundY - 210, 18, 210);
    ctx.fillRect(drawX + 150, FIELD.groundY - 210, 18, 210);
    ctx.fillStyle = '#4f7a35';
    ctx.fillRect(drawX - 10, FIELD.groundY - 240, 188, 40);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = `bold 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('FOREST GATE', drawX + 84, FIELD.groundY - 212);
  }
}

function drawKnife(ctx, x, y, width, height, spin) {
  ctx.save();
  ctx.translate(x + width / 2, y + height / 2);
  ctx.rotate(spin);
  ctx.fillStyle = '#dfe6ea';
  ctx.beginPath();
  ctx.moveTo(-width / 2, -height / 2 + 4);
  ctx.lineTo(width / 2 - 14, -height / 2);
  ctx.lineTo(width / 2 - 2, 0);
  ctx.lineTo(width / 2 - 14, height / 2);
  ctx.lineTo(-width / 2, height / 2 - 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a2412';
  ctx.fillRect(-width / 2 - 12, -height / 2 + 2, 16, height - 4);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(-width / 2 + 4, -height / 2 + 3, width / 2 - 10, 3);
  ctx.restore();
}

function drawObstacle(ctx, obstacle) {
  const { kind, x, y, width, height } = obstacle;
  ctx.save();
  if (kind === 'fence') {
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(x, y, 8, height);
    ctx.fillRect(x + width - 8, y, 8, height);
    ctx.fillRect(x - 6, y + 14, width + 12, 10);
    ctx.fillRect(x - 6, y + 40, width + 12, 10);
  } else if (kind === 'haybale') {
    ctx.fillStyle = '#d9a441';
    ellipse(ctx, x + width / 2, y + height / 2, width / 2, height / 2);
    ctx.strokeStyle = '#a87c2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height / 2, width / 2 - 8, height / 2 - 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height / 2, width / 4, height / 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'puddle') {
    ctx.fillStyle = '#5b8dc9';
    ellipse(ctx, x + width / 2, y + height / 2, width / 2, height / 2);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ellipse(ctx, x + width / 2 - 14, y + height / 2 - 2, 22, 4);
  } else if (kind === 'stalkwall') {
    for (let i = 0; i < 3; i += 1) {
      const sx = x + 4 + i * 9;
      ctx.strokeStyle = '#4f7a35';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(sx, y + height);
      ctx.lineTo(sx + 3, y + 8);
      ctx.stroke();
      ctx.fillStyle = '#c9a227';
      ellipse(ctx, sx + 3, y + 26, 7, 16);
    }
  } else if (kind === 'scarecrow') {
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + width / 2, y + height);
    ctx.lineTo(x + width / 2, y + 10);
    ctx.moveTo(x + 4, y + 34);
    ctx.lineTo(x + width - 4, y + 34);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(x + 8, y + 34, width - 16, 44);
    ctx.fillStyle = '#f2c98a';
    ellipse(ctx, x + width / 2, y + 16, 13, 13);
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.fillRect(x + width / 2 - 16, y + 2, 32, 8);
    ctx.fillRect(x + width / 2 - 10, y - 8, 20, 12);
  } else if (kind === 'knifeLow' || kind === 'knifeHigh') {
    drawKnife(ctx, x, y, width, height, obstacle.spin);
  } else if (kind === 'oven') {
    ctx.fillStyle = '#3f3a38';
    roundRect(ctx, x, y, width, height, 8);
    ctx.fill();
    ctx.fillStyle = '#ff9d00';
    roundRect(ctx, x + 12, y + height - 58, width - 24, 40, 6);
    ctx.fill();
    ctx.fillStyle = '#ff5e00';
    ellipse(ctx, x + width / 2, y + height - 38, 18, 10);
    ctx.fillStyle = '#dfe6ea';
    ctx.fillRect(x + 10, y + 12, width - 20, 8);
    ctx.fillStyle = '#c0392b';
    ellipse(ctx, x + width - 18, y + 16, 6, 6);
    ctx.fillStyle = 'rgba(255, 157, 0, 0.25)';
    ellipse(ctx, x + width / 2, y + height + 6, width / 2 + 10, 10);
  } else if (kind === 'rollingpin') {
    ctx.save();
    ctx.translate(x + width / 2, y + height / 2);
    ctx.rotate(obstacle.spin);
    ctx.fillStyle = '#d9b380';
    roundRect(ctx, -width / 2, -height / 2, width, height, height / 2);
    ctx.fill();
    ctx.fillStyle = '#a87c3f';
    ctx.fillRect(-width / 2 - 8, -5, 8, 10);
    ctx.fillRect(width / 2, -5, 8, 10);
    ctx.restore();
  } else if (kind === 'pot') {
    ctx.fillStyle = '#2f3336';
    roundRect(ctx, x, y + 8, width, height - 8, 6);
    ctx.fill();
    ctx.fillStyle = '#4a4f52';
    ellipse(ctx, x + width / 2, y + 8, width / 2, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ellipse(ctx, x + width / 2 - 8, y - 6, 8, 10);
    ellipse(ctx, x + width / 2 + 10, y - 14, 6, 8);
  } else if (kind === 'log') {
    ctx.fillStyle = '#6b4423';
    roundRect(ctx, x, y, width, height, height / 2);
    ctx.fill();
    ctx.fillStyle = '#8b5a2b';
    ellipse(ctx, x + width - 4, y + height / 2, 8, height / 2 - 4);
    ctx.strokeStyle = '#4a2f16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x + width - 4, y + height / 2, 4, height / 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'branch') {
    ctx.strokeStyle = '#4a2f16';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x - 6, y + height / 2);
    ctx.lineTo(x + width + 6, y + height / 2);
    ctx.stroke();
    ctx.fillStyle = '#4f7a35';
    for (let i = 0; i < 4; i += 1) {
      ellipse(ctx, x + 10 + i * 16, y - 4 + (i % 2) * 8, 12, 7);
    }
  } else if (kind === 'thorn') {
    ctx.fillStyle = '#3d5a26';
    for (let i = 0; i < 5; i += 1) {
      const tx = x + 8 + i * 13;
      ctx.beginPath();
      ctx.moveTo(tx - 8, y + height);
      ctx.lineTo(tx, y + (i % 2 === 0 ? 2 : 14));
      ctx.lineTo(tx + 8, y + height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#c0392b';
    ellipse(ctx, x + 18, y + 16, 5, 5);
    ellipse(ctx, x + 46, y + 10, 5, 5);
  }
  ctx.restore();
}

function drawPickup(ctx, pickup, time) {
  const bobY = pickup.y + Math.sin(time * 3 + pickup.bob) * 5;
  const cx = pickup.x + pickup.size / 2;
  const cy = bobY + pickup.size / 2;
  if (pickup.kind === 'corn') {
    ctx.fillStyle = '#ffd94a';
    ellipse(ctx, cx, cy, 9, 15);
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 5, cy - 12);
      ctx.lineTo(cx + i * 5, cy + 12);
      ctx.stroke();
    }
    ctx.fillStyle = '#4f7a35';
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 8);
    ctx.lineTo(cx, cy + 18);
    ctx.lineTo(cx + 8, cy + 8);
    ctx.closePath();
    ctx.fill();
  } else if (pickup.kind === 'feather') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.5 + Math.sin(time * 2 + pickup.bob) * 0.15);
    ctx.fillStyle = PALETTE.tailGold;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 14);
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 10);
    ctx.lineTo(cx + 16, cy + 10);
    ctx.lineTo(cx + 10, cy - 12);
    ctx.lineTo(cx - 10, cy - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ellipse(ctx, cx, cy - 2, 9, 6);
    ctx.fillStyle = '#fff3d6';
    ellipse(ctx, cx - 3, cy - 4, 3, 2);
  }
}

/** The turkey, drawn mid-stride: fanned tail, bobbing body, flapping wing, running legs. */
function drawTurkey(ctx, state) {
  const turkey = state.turkey;
  const sliding = turkey.slideTimer > 0;
  const dashing = turkey.dashTimer > 0;
  const blinking = turkey.invuln > 0 && Math.floor(state.time * 12) % 2 === 0;
  const runPhase = turkey.runPhase;
  const bob = turkey.onGround ? Math.sin(runPhase * 2) * 3 : 0;
  const cx = TURKEY.x + TURKEY.width / 2;
  const feetY = FIELD.groundY;

  ctx.save();
  if (blinking) ctx.globalAlpha = 0.35;

  if (dashing) {
    ctx.strokeStyle = 'rgba(255, 243, 214, 0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx - 40 - i * 14, turkey.y + 18 + i * 12);
      ctx.lineTo(cx - 70 - i * 14, turkey.y + 18 + i * 12);
      ctx.stroke();
    }
  }

  if (sliding) {
    // Low and flat, beak first.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, cx, feetY - 16, 38, 15);
    ctx.fillStyle = PALETTE.turkeyLight;
    ellipse(ctx, cx + 26, feetY - 22, 12, 10);
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(cx + 36, feetY - 24);
    ctx.lineTo(cx + 48, feetY - 19);
    ctx.lineTo(cx + 36, feetY - 15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.tailOrange;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(cx - 34 - i * 6, feetY - 14 - i * 3, 12, 5, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Tail fan, spread wide behind the body.
  const tailColors = [PALETTE.tailRed, PALETTE.tailOrange, PALETTE.tailGold, PALETTE.tailOrange, PALETTE.tailRed];
  const bodyY = turkey.y + 34 + bob;
  for (let i = 0; i < 5; i += 1) {
    const angle = -0.9 + i * 0.45 + Math.sin(runPhase) * 0.03;
    ctx.save();
    ctx.translate(cx - 12, bodyY);
    ctx.rotate(angle);
    ctx.fillStyle = tailColors[i];
    ctx.beginPath();
    ctx.ellipse(-26, 0, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 214, 0.85)';
    ctx.beginPath();
    ctx.ellipse(-44, 0, 6, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Body and wing.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, cx, bodyY, 26, 24);
  ctx.fillStyle = PALETTE.turkeyDark;
  const wingFlap = turkey.onGround ? Math.sin(runPhase * 2) * 4 : -10;
  ctx.beginPath();
  ctx.ellipse(cx - 4, bodyY + 2 + wingFlap * 0.3, 14, 10 + wingFlap * 0.4, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Head, beak, wattle, eye.
  const headX = cx + 20;
  const headY = turkey.y + 8 + bob;
  ctx.fillStyle = PALETTE.turkeyLight;
  ellipse(ctx, headX, headY, 13, 12);
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(headX + 10, headY - 2);
  ctx.lineTo(headX + 24, headY + 3);
  ctx.lineTo(headX + 10, headY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.ellipse(headX + 8, headY + 10, 4, 7, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1210';
  ellipse(ctx, headX + 5, headY - 3, 2.5, 2.5);
  ctx.fillStyle = '#fff';
  ellipse(ctx, headX + 6, headY - 4, 1, 1);

  // Legs, running.
  ctx.strokeStyle = '#e67e22';
  ctx.lineWidth = 4;
  const legSwing = turkey.onGround ? Math.sin(runPhase * 2) * 10 : 6;
  ctx.beginPath();
  ctx.moveTo(cx - 6, bodyY + 20);
  ctx.lineTo(cx - 6 + legSwing, feetY);
  ctx.moveTo(cx + 8, bodyY + 20);
  ctx.lineTo(cx + 8 - legSwing, feetY);
  ctx.stroke();

  ctx.restore();
}

/** Farmer Bram, chasing from the left with his pitchfork, closing in after every hit. */
function drawFarmer(ctx, state) {
  const gap = state.farmerGap;
  const lunge = state.hitFlash > 0 ? 26 : 0;
  const x = 30 + (gap - 14) * 1.1 - lunge;
  if (x < -90) return;
  const phase = state.time * 9;
  const feetY = FIELD.groundY;
  const bob = Math.abs(Math.sin(phase)) * 4;
  const bodyY = feetY - 52 - bob;

  ctx.save();
  // Pitchfork, held high.
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 44, bodyY - 30);
  ctx.lineTo(x + 58, bodyY - 78);
  ctx.stroke();
  ctx.strokeStyle = '#dfe6ea';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 58 + i * 7, bodyY - 78);
    ctx.lineTo(x + 58 + i * 9, bodyY - 94);
    ctx.stroke();
  }
  // Legs in overalls.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  const swing = Math.sin(phase) * 12;
  ctx.beginPath();
  ctx.moveTo(x + 18, bodyY + 22);
  ctx.lineTo(x + 18 + swing, feetY);
  ctx.moveTo(x + 32, bodyY + 22);
  ctx.lineTo(x + 32 - swing, feetY);
  ctx.stroke();
  // Body: red shirt, overalls.
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, x + 6, bodyY - 8, 38, 34, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(x + 12, bodyY + 10, 26, 16);
  // Head and straw hat.
  ctx.fillStyle = '#f2c98a';
  ellipse(ctx, x + 26, bodyY - 20, 13, 13);
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.fillRect(x + 8, bodyY - 30, 36, 6);
  ctx.fillRect(x + 16, bodyY - 42, 20, 14);
  // Angry eye and moustache.
  ctx.fillStyle = '#1c1210';
  ellipse(ctx, x + 32, bodyY - 22, 2.5, 2.5);
  ctx.strokeStyle = '#3a2412';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 28, bodyY - 12);
  ctx.lineTo(x + 38, bodyY - 12);
  ctx.stroke();
  ctx.restore();

  // "GOTCHA!" when he lunges after a hit.
  if (state.hitFlash > 0.2) {
    ctx.fillStyle = '#fff';
    roundRect(ctx, x + 10, bodyY - 108, 96, 34, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('GOTCHA!', x + 58, bodyY - 84);
  }
}

function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
}

function drawHearts(ctx, x, y, lives) {
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < lives ? '#e74c3c' : 'rgba(255, 243, 214, 0.25)';
    const hx = x + i * 30;
    ctx.beginPath();
    ctx.moveTo(hx + 11, y + 20);
    ctx.bezierCurveTo(hx, y + 8, hx + 4, y, hx + 11, y + 6);
    ctx.bezierCurveTo(hx + 18, y, hx + 22, y + 8, hx + 11, y + 20);
    ctx.fill();
  }
}

function drawHUD(ctx, state, muted) {
  ctx.fillStyle = PALETTE.hudBg;
  roundRect(ctx, 16, 12, 1248, 64, 12);
  ctx.fill();

  ctx.fillStyle = PALETTE.cream;
  ctx.textAlign = 'left';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('SCORE', 36, 32);
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(String(Math.floor(state.score)), 36, 60);

  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('DISTANCE', 240, 32);
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(`${Math.floor(state.distance)} m / ${ESCAPE_DISTANCE} m`, 240, 60);

  // Progress bar to the forest gate.
  ctx.fillStyle = 'rgba(255, 243, 214, 0.25)';
  roundRect(ctx, 520, 28, 300, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#4f7a35';
  roundRect(ctx, 520, 28, 300 * Math.min(1, state.distance / ESCAPE_DISTANCE), 14, 7);
  ctx.fill();
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(STAGES[state.stageIndex].name, 520, 60);

  // Lives.
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('LIVES', 880, 32);
  drawHearts(ctx, 880, 38, state.lives);

  // Farmer proximity: how close Bram is behind you.
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(`FARMER ${Math.round(state.farmerGap)}m`, 1030, 32);
  ctx.fillStyle = 'rgba(255, 243, 214, 0.25)';
  roundRect(ctx, 1030, 44, 130, 12, 6);
  ctx.fill();
  ctx.fillStyle = state.farmerGap < 30 ? '#e74c3c' : '#e67e22';
  roundRect(ctx, 1030, 44, 130 * (1 - state.farmerGap / 70), 12, 6);
  ctx.fill();

  if (state.combo > 1) {
    ctx.fillStyle = 'rgba(58, 36, 18, 0.6)';
    roundRect(ctx, 1130, 82, 122, 30, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.tailGold;
    ctx.font = `bold 22px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`COMBO x${state.combo}`, 1244, 104);
    ctx.textAlign = 'left';
  }

  ctx.fillStyle = 'rgba(58, 36, 18, 0.6)';
  roundRect(ctx, 12, 692, 190, 22, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 243, 214, 0.85)';
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(muted ? 'MUTED (M)' : 'M mute · P pause', 20, 707);

  if (state.banner.timer > 0) {
    ctx.globalAlpha = Math.min(1, state.banner.timer);
    ctx.fillStyle = 'rgba(58, 36, 18, 0.8)';
    roundRect(ctx, 390, 300, 500, 64, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.tailGold;
    ctx.font = `bold 34px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(state.banner.text, 640, 343);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(58, 36, 18, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.cream;
  ctx.textAlign = 'center';
  ctx.font = `bold 84px ${FONT}`;
  ctx.fillText('GOBBLE DASH', 640, 190);
  ctx.fillStyle = PALETTE.tailGold;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText('THE GREAT THANKSGIVING ESCAPE', 640, 238);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `22px ${FONT}`;
  ctx.fillText('Farmer Bram wants you for dinner. Run 1200 m to the forest gate!', 640, 300);
  ctx.fillText('Jump the fences, slide under the knives, dash past the oven.', 640, 332);

  ctx.fillStyle = PALETTE.hudBg;
  roundRect(ctx, 380, 370, 520, 150, 14);
  ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `bold 19px ${FONT}`;
  ctx.fillText('SPACE / CLICK — jump      ↓ / S — slide', 640, 408);
  ctx.fillText('SHIFT / X — dash      P — pause      M — mute', 640, 442);
  ctx.fillText('Grab corn, feathers and pie. Don\'t let Bram catch you!', 640, 478);

  const pulse = 0.65 + Math.sin(state.time * 4) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.tailGold;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText('PRESS SPACE OR CLICK TO RUN', 640, 580);
  ctx.globalAlpha = 1;
  if (state.best > 0) {
    ctx.fillStyle = PALETTE.cream;
    ctx.font = `20px ${FONT}`;
    ctx.fillText(`Best score: ${state.best}`, 640, 622);
  }
  ctx.textAlign = 'left';
}

function drawEnd(ctx, state) {
  const escaped = state.endKind === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(47, 74, 36, 0.55)' : 'rgba(58, 36, 18, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#b8e986' : '#ff8a7a';
  ctx.font = `bold 76px ${FONT}`;
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', 640, 200);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `24px ${FONT}`;
  ctx.fillText(
    escaped
      ? 'You made it to the forest — no Thanksgiving dinner for Bram this year!'
      : 'Farmer Bram got you... Thanksgiving dinner it is. Gobble gobble.',
    640, 252,
  );

  ctx.fillStyle = PALETTE.hudBg;
  roundRect(ctx, 440, 300, 400, 170, 14);
  ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(`SCORE  ${Math.floor(state.score)}`, 640, 342);
  ctx.fillText(`DISTANCE  ${Math.floor(state.distance)} m`, 640, 378);
  ctx.fillText(`BEST  ${state.best}`, 640, 414);
  ctx.fillStyle = PALETTE.tailGold;
  ctx.font = `bold 24px ${FONT}`;
  const pulse = 0.65 + Math.sin(state.time * 4) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS R OR CLICK TO RUN AGAIN', 640, 530);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

export const SCREEN = { title: SCREEN_TITLE, play: SCREEN_PLAY, over: SCREEN_OVER };

export function draw(ctx, state, muted) {
  ctx.save();
  if (state.shake > 0) {
    const magnitude = state.shake * 14;
    ctx.translate((Math.random() - 0.5) * magnitude, (Math.random() - 0.5) * magnitude);
  }
  drawSky(ctx, state);
  drawGround(ctx, state);
  for (const pickup of state.pickups) drawPickup(ctx, pickup, state.time);
  for (const obstacle of state.obstacles) drawObstacle(ctx, obstacle);
  drawFarmer(ctx, state);
  drawTurkey(ctx, state);
  drawParticles(ctx, state);
  if (state.hitFlash > 0) {
    ctx.fillStyle = `rgba(192, 57, 43, ${state.hitFlash * 0.45})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();

  if (state.screen === SCREEN_PLAY) drawHUD(ctx, state, muted);
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state);
  if (state.screen === SCREEN_OVER) drawEnd(ctx, state);
}
