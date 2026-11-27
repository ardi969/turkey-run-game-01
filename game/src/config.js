// Gobble Dash — tuning numbers and the autumn palette, all in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Distance, in metres, the turkey must cover to reach the forest and escape. */
export const ESCAPE_DISTANCE = 1200;

export const TURKEY = {
  x: 300,
  width: 52,
  height: 62,
  slideWidth: 74,
  slideHeight: 30,
  jumpVelocity: 1250,
  gravity: 3000,
  slideSeconds: 0.9,
  dashSeconds: 0.35,
  dashCooldownSeconds: 2.5,
  invulnerableSeconds: 1.6,
};

export const RUN = {
  startSpeed: 290,
  speedPerMetre: 0.22,
  maxSpeed: 640,
  dashMultiplier: 1.65,
};

export const LIVES = 3;

/** How far behind the turkey the farmer starts, in metres of gap; a hit closes it. */
export const FARMER = {
  startGap: 70,
  hitCloses: 22,
  recoverPerSecond: 1.6,
  minGap: 14,
};

/**
 * Spawn pacing, in the language of the jump: consecutive obstacles must be far
 * enough apart that the turkey can land from one jump and jump again before the
 * next arrives. A jump lasts jumpAirSeconds and is triggered triggerSeconds
 * before an obstacle, so a group is followed by (groupWidth + jumpAirSeconds
 * and triggerSeconds of scrolling, plus slackPx) before the next group starts.
 */
export const SPAWN = {
  jumpAirSeconds: 0.83,
  triggerSeconds: 0.3,
  slackPx: 60,
  pairMinGapPx: 280,
  pairMaxGapPx: 360,
  pairChance: 0.3,
  pickupInterval: 1.9,
  pickupJitter: 0.9,
};

export const POINTS = {
  perMetre: 1,
  corn: 10,
  feather: 25,
  pie: 50,
  escapeBonus: 500,
  comboWindowSeconds: 3,
  comboMax: 5,
};

/**
 * The four stages of the escape. Each names the stretch of road it covers, the
 * obstacles it may throw, the palette it paints the world in, and the banner
 * that announces it.
 */
export const STAGES = [
  {
    name: 'THE FARMYARD',
    from: 0,
    obstacles: ['fence', 'haybale', 'puddle'],
    skyTop: '#f7b267',
    skyBottom: '#f4845f',
    hills: '#c96f4a',
    ground: '#8a5a2b',
    grass: '#7fae4c',
  },
  {
    name: 'THE CORNFIELD',
    from: 300,
    obstacles: ['stalkwall', 'scarecrow', 'knifeLow', 'knifeHigh'],
    skyTop: '#f2a65a',
    skyBottom: '#e07856',
    hills: '#b25a3c',
    ground: '#7d4f24',
    grass: '#c9a227',
  },
  {
    name: 'THE KITCHEN',
    from: 600,
    obstacles: ['oven', 'rollingpin', 'knifeHigh', 'pot', 'knifeLow'],
    skyTop: '#e8b04b',
    skyBottom: '#c96a3b',
    hills: '#8a4a2b',
    ground: '#6e3f1d',
    grass: '#a87c3f',
  },
  {
    name: 'THE FOREST EDGE',
    from: 900,
    obstacles: ['log', 'branch', 'thorn', 'knifeLow'],
    skyTop: '#e8956b',
    skyBottom: '#b65a4a',
    hills: '#5d4a2e',
    ground: '#4a3a1e',
    grass: '#4f7a35',
  },
];

/** Every obstacle kind: its size, whether it is jumped or slid under, and its look. */
export const OBSTACLES = {
  fence: { width: 26, height: 74, move: 'jump', points: 5 },
  haybale: { width: 56, height: 58, move: 'jump', points: 5 },
  puddle: { width: 96, height: 14, move: 'jump', points: 5 },
  stalkwall: { width: 30, height: 96, move: 'jump', points: 8 },
  scarecrow: { width: 46, height: 118, move: 'jump', points: 8 },
  knifeLow: { width: 66, height: 22, move: 'jump', flyBottom: 48, points: 10 },
  knifeHigh: { width: 66, height: 22, move: 'slide', flyBottom: 40, points: 10 },
  oven: { width: 62, height: 132, move: 'jump', points: 12 },
  rollingpin: { width: 58, height: 30, move: 'jump', points: 12 },
  pot: { width: 56, height: 52, move: 'jump', points: 12 },
  log: { width: 64, height: 40, move: 'jump', points: 15 },
  branch: { width: 70, height: 20, move: 'slide', flyBottom: 40, points: 15 },
  thorn: { width: 58, height: 48, move: 'jump', points: 15 },
};

export const PICKUPS = {
  corn: { size: 30, points: POINTS.corn },
  feather: { size: 30, points: POINTS.feather },
  pie: { size: 34, points: POINTS.pie },
};

/** Autumn palette shared by the turkey, the farmer and the HUD. */
export const PALETTE = {
  turkeyBody: '#8b5a2b',
  turkeyDark: '#6b4423',
  turkeyLight: '#a9713d',
  tailOrange: '#e07b39',
  tailRed: '#c0392b',
  tailGold: '#f1c40f',
  beak: '#e67e22',
  wattle: '#c0392b',
  farmerShirt: '#c0392b',
  farmerOveralls: '#2e5fa3',
  farmerHat: '#d9b380',
  cream: '#fff3d6',
  ink: '#3a2412',
  hudBg: 'rgba(58, 36, 18, 0.72)',
};
