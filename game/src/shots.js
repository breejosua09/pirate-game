// The screenshot scenes behind ?shot=title|sail|battle|over. Each one
// plays the real rules forward from a fresh world for a fixed number of
// steps, steered by a simple autopilot (turn toward the nearest enemy or
// chest, keep full sail, fire when the arc can reach), so the frame is
// what a short game really looks like and the same seed always gives the
// same frame.
import { STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 7;
const SAIL_SECONDS = 24;
const BATTLE_SECONDS = 55;
const OVER_LIMIT_SECONDS = 600;

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Steer the brig toward (x, y); return -1, 0 or 1 for the helm. */
function steerToward(state, x, y) {
  const want = Math.atan2(y - state.player.y, x - state.player.x);
  const off = angleDiff(want, state.player.heading);
  if (off > 0.12) return 1;
  if (off < -0.12) return -1;
  return 0;
}

/**
 * The autopilot's aim: the nearest live enemy, or the nearest chest when
 * the sea is clear. It also decides whether to fire: only when the enemy
 * is inside cannon range and roughly ahead of the bow.
 */
function autopilot(world, fire) {
  const s = world.state;
  const p = s.player;
  let target = null;
  let bestD = Infinity;
  for (const e of s.enemies) {
    if (!e.active || e.sinkT > 0) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bestD) { bestD = d; target = e; }
  }
  let chest = null;
  let chestD = Infinity;
  for (const pk of s.pickups) {
    if (!pk.active) continue;
    const d = Math.hypot(pk.x - p.x, pk.y - p.y);
    if (d < chestD) { chestD = d; chest = pk; }
  }
  const goal = target !== null ? target : chest;
  if (goal === null) {
    p.aimX = p.x + Math.cos(p.heading) * 300;
    p.aimY = p.y + Math.sin(p.heading) * 300;
    return { helm: 0, fire: false };
  }
  p.aimX = goal.x;
  p.aimY = goal.y;
  const helm = steerToward(s, goal.x, goal.y);
  const wantFire = fire && target !== null && bestD < 340 && p.reload <= 0;
  return { helm, fire: wantFire };
}

/**
 * The over scene's pilot: sails straight at the nearest foe and never
 * fires, so the broadside finds it quickly and the ledger closes.
 */
function doomedPilot(world) {
  const s = world.state;
  s.player.sail = 1;
  let foe = null;
  let bestD = Infinity;
  for (const e of s.enemies) {
    if (!e.active || e.sinkT > 0) continue;
    const d = Math.hypot(e.x - s.player.x, e.y - s.player.y);
    if (d < bestD) { bestD = d; foe = e; }
  }
  if (foe === null) {
    s.player.aimX = s.player.x + Math.cos(s.player.heading) * 300;
    s.player.aimY = s.player.y + Math.sin(s.player.heading) * 300;
    return { helm: 0, fire: false };
  }
  s.player.aimX = foe.x;
  s.player.aimY = foe.y;
  return { helm: steerToward(s, foe.x, foe.y), fire: false };
}

/**
 * Set `world` to the named scene (title, sail, battle or over; any other
 * name is title) and return the screen to draw over it and the best score
 * to show.
 */
export function stageShot(name, world) {
  world.reset();
  const s = world.state;
  if (name !== 'sail' && name !== 'battle' && name !== 'over') {
    // Title: the sea already alive — a wave inbound, an enemy on the
    // horizon, the cannon arc drawn toward it.
    world.startWave(1);
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
      const pilot = autopilot(world, false);
      world.step(STEP, pilot.helm, false, true, 0);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'over') {
    for (let i = 0; i < OVER_LIMIT_SECONDS / STEP; i += 1) {
      const pilot = doomedPilot(world);
      if (world.step(STEP, pilot.helm, pilot.fire, false, 0) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: s.score };
  }
  const limit = name === 'battle' ? BATTLE_SECONDS : SAIL_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    const pilot = autopilot(world, true);
    world.step(STEP, pilot.helm, pilot.fire, false, 0);
    if (s.ships <= 0) break;
  }
  return { screen: s.ships <= 0 ? SCREEN_OVER : SCREEN_PLAY, best: s.score };
}
