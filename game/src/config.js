// Blacktide Ledger — tuning constants. One place for every number the
// rules use, so a balance change never means hunting through the sim.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const BEST_KEY = 'blacktide-ledger-best';

// The player's brig, the Salt Ledger.
export const SHIP = {
  length: 64,
  beam: 26,
  hull: 100, // hull points per ship
  ships: 3, // ships (lives) per game
  turnRate: 2.1, // radians per second at full way
  maxSpeed: 150, // px/s with full sail, wind astern, no cargo
  sailLevels: 3, // 0 furled, 1 half, 2 full
  accel: 90, // px/s^2 toward target speed
  invulnerable: 2.5, // seconds after losing a ship
  ramDamage: 25,
};

// Wind: direction is where the wind blows TOWARD (radians). Sailing with
// it is fast; straight into it is a crawl, never a standstill.
export const WIND = {
  startDir: Math.PI * 0.25, // blowing toward the south-east
  minStrength: 0.45,
  maxStrength: 1.0,
  shiftEvery: 18, // seconds between new wind targets
  maxShift: 0.9, // radians a shift may turn the wind
  intoWindFactor: 0.15, // speed factor dead into the wind
  gustEvery: 7, // seconds between gusts
  gustBoost: 0.25,
};

// Cannon: one ball per shot, arced on the water, wind pushing it a little.
export const CANNON = {
  range: 360,
  ballSpeed: 540,
  reloadBase: 1.15, // seconds with no gunners assigned
  reloadPerGunner: 0.055, // seconds shaved per gunner (floor 0.5)
  reloadMin: 0.5,
  damage: 34,
  spread: 0.045, // radians of aim error
  windDrift: 26, // px/s of sideways push from the wind
  splashRadius: 26,
};

// Enemy sloops and brigs. A sloop falls to two good hits; a brig to four.
export const ENEMY = {
  sloop: { length: 52, beam: 22, hull: 68, speed: 118, turnRate: 1.7, fireRange: 300, reload: 2.6, aimError: 0.19, score: 150 },
  brig: { length: 62, beam: 25, hull: 136, speed: 104, turnRate: 1.4, fireRange: 320, reload: 2.2, aimError: 0.15, score: 300 },
  ballDamage: 10,
  ballSpeed: 460,
  preferRange: 250, // enemies hold about this distance and fire
  spawnGap: 2.0, // seconds between spawns in a wave
};

// Floating pickups. A chest is gold and cargo (cargo slows the ship);
// a powder barrel reloads faster for a while; a crate is cargo and score.
export const PICKUP = {
  chestScore: 50,
  crateScore: 30,
  powderSeconds: 10,
  powderReloadFactor: 0.65,
  cargoPerTon: 0.04, // max-speed lost per ton of cargo
  maxCargo: 6,
  bobAmp: 3,
};

export const CREW = {
  total: 12,
  sailBonusPerHand: 0.05, // speed per sailor above 4 hands
  sailBaseHands: 4,
  repairPerHand: 1.6, // hull points per second per carpenter
  repairDelay: 5, // seconds after the last hit before repairs start
  minSails: 1,
};

// Waves: wave n sails n + 1 sloops; every third wave adds a brig.
export const WAVE = {
  clearBonus: 100, // gold per wave number on clearing
  calmSeconds: 4, // breather between waves
};

// Islands and rocks drawn on the chart. Circles the ships must not cross.
export const ISLANDS = [
  { x: 215, y: 150, r: 62, name: 'Dead Man\u2019s Cay' },
  { x: 1065, y: 560, r: 70, name: 'Rum Barrel Rock' },
  { x: 1080, y: 140, r: 44, name: 'Widow\u2019s Tooth' },
];
export const ROCKS = [
  { x: 430, y: 560, r: 22 },
  { x: 700, y: 120, r: 18 },
  { x: 880, y: 380, r: 16 },
];

// The sea's decorative chart marks.
export const CHART = {
  monsterX: 1180,
  monsterY: 660,
  roseX: 90,
  roseY: 640,
};
