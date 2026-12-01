// The rules and state, with no drawing and no browser in it: the player's
// brig, enemy sloops and brigs, cannonballs, pickups, islands, waves,
// crew stations, cargo weight and the score. step() advances one fixed
// step and returns what happened as bit flags, so the caller can react
// without the world knowing about screens or sound. Nothing here allocates
// after createWorld returns.
import { CANNON, CREW, ENEMY, FIELD, ISLANDS, PICKUP, ROCKS, SHIP, WAVE } from './config.js';
import { createWind, pointOfSail } from './wind.js';

export const KIND_CHEST = 0;
export const KIND_BARREL = 1;
export const KIND_CRATE = 2;

export const EVENT_HIT = 1; // the player's hull took a hit
export const EVENT_SINK = 2; // an enemy ship went down
export const EVENT_PICKUP = 4; // a pickup was collected
export const EVENT_WAVE_CLEAR = 8; // a wave was cleared
export const EVENT_SHIP_LOST = 16; // the player lost a ship (life)
export const EVENT_OVER = 32; // game over

const POOL_ENEMIES = 8;
const POOL_BALLS = 24;
const POOL_PICKUPS = 10;

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function createWorld(random) {
  const wind = createWind(random);
  const player = {
    x: FIELD.width / 2, y: FIELD.height - 120, heading: -Math.PI / 2, speed: 0,
    sail: 2, hull: SHIP.hull, invulnerable: 0, reload: 0, aimX: 0, aimY: 0,
    wake: 0, hitFlash: 0, sinceHit: 99,
  };
  const crew = { sails: 5, guns: 4, repair: 3 };
  const enemies = [];
  for (let i = 0; i < POOL_ENEMIES; i += 1) {
    enemies.push({ active: false, kind: 'sloop', x: 0, y: 0, heading: 0, speed: 0, hull: 0, maxHull: 0, reload: 0, hitFlash: 0, sinkT: 0 });
  }
  const balls = [];
  for (let i = 0; i < POOL_BALLS; i += 1) {
    balls.push({ active: false, friendly: true, x: 0, y: 0, vx: 0, vy: 0, life: 0, splashT: 0 });
  }
  const pickups = [];
  for (let i = 0; i < POOL_PICKUPS; i += 1) {
    pickups.push({ active: false, kind: KIND_CHEST, x: 0, y: 0, bob: 0 });
  }
  const state = {
    player, crew, enemies, balls, pickups, wind: wind.state,
    score: 0, gold: 0, cargo: 0, powderT: 0,
    ships: SHIP.ships, wave: 1, waveActive: false, spawnLeft: 0, spawnTimer: 0,
    calmTimer: 0, sunk: 0, elapsed: 0, banner: '', bannerT: 0, waveBonus: 0,
  };

  function reset() {
    player.x = FIELD.width / 2;
    player.y = FIELD.height - 120;
    player.heading = -Math.PI / 2;
    player.speed = 0;
    player.sail = 2;
    player.hull = SHIP.hull;
    player.invulnerable = 0;
    player.reload = 0;
    player.hitFlash = 0;
    player.sinceHit = 99;
    crew.sails = 5;
    crew.guns = 4;
    crew.repair = 3;
    for (const e of enemies) { e.active = false; e.sinkT = 0; }
    for (const b of balls) { b.active = false; b.splashT = 0; }
    for (const p of pickups) p.active = false;
    state.score = 0;
    state.gold = 0;
    state.cargo = 0;
    state.powderT = 0;
    state.ships = SHIP.ships;
    state.wave = 1;
    state.waveActive = false;
    state.spawnLeft = 0;
    state.spawnTimer = 0;
    state.calmTimer = 2;
    state.sunk = 0;
    state.elapsed = 0;
    state.banner = 'WAVE 1 — SAILS ON THE HORIZON';
    state.bannerT = 3;
    state.waveBonus = 0;
  }

  function freeEnemy() {
    for (const e of enemies) if (!e.active) return e;
    return null;
  }

  function freeBall() {
    for (const b of balls) if (!b.active) return b;
    return null;
  }

  function freePickup() {
    for (const p of pickups) if (!p.active) return p;
    return null;
  }

  function spawnPoint() {
    // Enemies arrive from a horizon edge, never on top of the player.
    const edge = Math.floor(random() * 4);
    let x = 0;
    let y = 0;
    if (edge === 0) { x = 40 + random() * (FIELD.width - 80); y = 40; } else if (edge === 1) { x = 40 + random() * (FIELD.width - 80); y = FIELD.height - 40; } else if (edge === 2) { x = 40; y = 40 + random() * (FIELD.height - 80); } else { x = FIELD.width - 40; y = 40 + random() * (FIELD.height - 80); }
    if (dist2(x, y, player.x, player.y) < 320 * 320) { x = FIELD.width - x; y = FIELD.height - y; }
    return { x, y };
  }

  function startWave(n) {
    state.wave = n;
    state.spawnLeft = n + 1 + (n % 3 === 0 ? 1 : 0);
    state.spawnTimer = 0.5;
    state.waveActive = true;
    state.banner = `WAVE ${n} — ${state.spawnLeft} SAIL${state.spawnLeft > 1 ? 'S' : ''} APPROACHING`;
    state.bannerT = 3;
  }

  function spawnEnemy() {
    const e = freeEnemy();
    if (e === null) return;
    const at = spawnPoint();
    const isBrig = state.wave % 3 === 0 && state.spawnLeft === 1;
    const spec = isBrig ? ENEMY.brig : ENEMY.sloop;
    e.active = true;
    e.kind = isBrig ? 'brig' : 'sloop';
    e.x = at.x;
    e.y = at.y;
    e.heading = Math.atan2(player.y - at.y, player.x - at.x);
    e.speed = 0;
    e.hull = spec.hull;
    e.maxHull = spec.hull;
    e.reload = 1 + random() * 1.5;
    e.hitFlash = 0;
    e.sinkT = 0;
    state.spawnLeft -= 1;
  }

  function spawnPickup(kind, x, y) {
    const p = freePickup();
    if (p === null) return;
    p.active = true;
    p.kind = kind;
    p.x = clamp(x, 30, FIELD.width - 30);
    p.y = clamp(y, 30, FIELD.height - 30);
    p.bob = random() * Math.PI * 2;
  }

  function scatterPickups(count) {
    for (let i = 0; i < count; i += 1) {
      const kind = random() < 0.45 ? KIND_CHEST : random() < 0.6 ? KIND_BARREL : KIND_CRATE;
      spawnPickup(kind, 120 + random() * (FIELD.width - 240), 120 + random() * (FIELD.height - 240));
    }
  }

  function fireBall(x, y, angle, speed, friendly) {
    const b = freeBall();
    if (b === null) return;
    b.active = true;
    b.friendly = friendly;
    b.x = x;
    b.y = y;
    b.vx = Math.cos(angle) * speed;
    b.vy = Math.sin(angle) * speed;
    b.life = CANNON.range / speed + 0.15;
    b.splashT = 0;
  }

  function playerReloadTime() {
    const t = CANNON.reloadBase - crew.guns * CANNON.reloadPerGunner;
    const base = Math.max(CANNON.reloadMin, t);
    return state.powderT > 0 ? base * PICKUP.powderReloadFactor : base;
  }

  function playerMaxSpeed() {
    const sailFactor = player.sail / SHIP.sailLevels;
    const windFactor = pointOfSail(player.heading, wind.state.dir) * wind.effectiveStrength();
    const crewFactor = 1 + Math.max(0, crew.sails - CREW.sailBaseHands) * CREW.sailBonusPerHand;
    const cargoFactor = 1 - state.cargo * PICKUP.cargoPerTon;
    return SHIP.maxSpeed * sailFactor * (0.25 + 0.75 * windFactor) * crewFactor * cargoFactor;
  }

  function shiftCrew(to) {
    const from = to === 'sails' ? (crew.guns >= crew.repair ? 'guns' : 'repair')
      : to === 'guns' ? (crew.sails >= crew.repair ? 'sails' : 'repair')
      : (crew.sails >= crew.guns ? 'sails' : 'guns');
    if (crew[from] <= CREW.minSails && from === 'sails') return;
    if (crew[from] <= 0) return;
    crew[from] -= 1;
    crew[to] += 1;
  }

  function hitIslands(x, y, radius) {
    for (const isle of ISLANDS) {
      if (dist2(x, y, isle.x, isle.y) < (isle.r + radius) * (isle.r + radius)) return isle;
    }
    for (const rock of ROCKS) {
      if (dist2(x, y, rock.x, rock.y) < (rock.r + radius) * (rock.r + radius)) return rock;
    }
    return null;
  }

  function moveShip(ship, length, dt) {
    const nx = ship.x + Math.cos(ship.heading) * ship.speed * dt;
    const ny = ship.y + Math.sin(ship.heading) * ship.speed * dt;
    const hit = hitIslands(nx, ny, length / 2);
    if (hit) {
      // Run aground: bounce off the charted land and lose way.
      ship.heading += Math.PI * 0.6;
      ship.speed *= 0.3;
      return hit;
    }
    ship.x = clamp(nx, 24, FIELD.width - 24);
    ship.y = clamp(ny, 24, FIELD.height - 24);
    return null;
  }

  /**
   * One fixed step. `helm` is -1, 0 or 1; `fire` asks for a cannon shot;
   * `harmless` (the title screen's backdrop) sails and fires nothing at the
   * player and nothing scores. Crew actions arrive as a bitmask of
   * ACTION_* flags from input.js.
   */
  function step(dt, helm, fire, harmless, actions) {
    let events = 0;
    state.elapsed += dt;
    wind.step(dt);
    if (state.bannerT > 0) state.bannerT -= dt;
    if (state.powderT > 0) state.powderT -= dt;
    if (player.reload > 0) player.reload -= dt;
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    if (player.hitFlash > 0) player.hitFlash -= dt;
    player.sinceHit += dt;

    if (actions) {
      if (actions & 8) player.sail = Math.min(SHIP.sailLevels, player.sail + 1);
      if (actions & 16) player.sail = Math.max(0, player.sail - 1);
      if (actions & 32) shiftCrew('sails');
      if (actions & 64) shiftCrew('guns');
      if (actions & 128) shiftCrew('repair');
    }

    // Helm: the ship answers at once, but only while she has way on.
    const way = clamp(player.speed / SHIP.maxSpeed, 0.15, 1);
    player.heading += helm * SHIP.turnRate * way * dt;
    const target = playerMaxSpeed();
    player.speed += clamp(target - player.speed, -SHIP.accel * dt, SHIP.accel * dt);
    const grounded = moveShip(player, SHIP.length, dt);
    if (grounded && !harmless && player.invulnerable <= 0) {
      player.hull -= SHIP.ramDamage;
      player.invulnerable = 1;
      player.hitFlash = 0.4;
      player.sinceHit = 0;
      events |= EVENT_HIT;
    }
    player.wake = Math.min(1, player.speed / 60);

    // Carpenters patch the hull once the guns have been quiet a while.
    if (!harmless && player.sinceHit > CREW.repairDelay && player.hull < SHIP.hull) {
      player.hull = Math.min(SHIP.hull, player.hull + crew.repair * CREW.repairPerHand * dt);
    }

    // The player's broadside: aim with the mouse, fire with click/Space.
    if (fire && player.reload <= 0 && !harmless) {
      const aim = Math.atan2(player.aimY - player.y, player.aimX - player.x);
      const err = (random() * 2 - 1) * CANNON.spread;
      const bx = player.x + Math.cos(aim) * (SHIP.length / 2);
      const by = player.y + Math.sin(aim) * (SHIP.length / 2);
      fireBall(bx, by, aim + err, CANNON.ballSpeed, true);
      player.reload = playerReloadTime();
    }

    // Waves: spawn, then a calm, then the next wave.
    if (!state.waveActive && !harmless) {
      state.calmTimer -= dt;
      if (state.calmTimer <= 0) startWave(state.wave);
    } else if (state.waveActive) {
      if (state.spawnLeft > 0) {
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          spawnEnemy();
          state.spawnTimer = ENEMY.spawnGap;
        }
      } else if (!enemies.some((e) => e.active)) {
        state.waveActive = false;
        const bonus = WAVE.clearBonus * state.wave;
        state.score += bonus;
        state.gold += bonus;
        state.waveBonus = bonus;
        state.banner = `WAVE ${state.wave} CLEARED — +${bonus} GOLD`;
        state.bannerT = 3;
        state.wave += 1;
        state.calmTimer = WAVE.calmSeconds;
        scatterPickups(3);
        events |= EVENT_WAVE_CLEAR;
      }
    }

    // Enemies: close to firing range, hold it, and shoot back.
    for (const e of enemies) {
      if (!e.active) continue;
      if (e.sinkT > 0) {
        e.sinkT -= dt;
        if (e.sinkT <= 0) e.active = false;
        continue;
      }
      if (e.hitFlash > 0) e.hitFlash -= dt;
      const spec = e.kind === 'brig' ? ENEMY.brig : ENEMY.sloop;
      const d = Math.hypot(player.x - e.x, player.y - e.y);
      const want = Math.atan2(player.y - e.y, player.x - e.x);
      const off = angleDiff(want, e.heading);
      const turn = clamp(off, -spec.turnRate * dt, spec.turnRate * dt);
      e.heading += turn;
      const closing = d > ENEMY.preferRange + 40 ? 1 : d < ENEMY.preferRange - 60 ? -0.4 : 0.25;
      const windFactor = pointOfSail(e.heading, wind.state.dir) * wind.effectiveStrength();
      const targetSpeed = spec.speed * closing * (0.4 + 0.6 * windFactor);
      e.speed += clamp(targetSpeed - e.speed, -60 * dt, 60 * dt);
      moveShip(e, spec.length, dt);
      e.reload -= dt;
      if (!harmless && e.reload <= 0 && d < spec.fireRange && Math.abs(off) < 0.5) {
        const err = (random() * 2 - 1) * spec.aimError;
        fireBall(e.x + Math.cos(e.heading) * (spec.length / 2), e.y + Math.sin(e.heading) * (spec.length / 2), want + err, ENEMY.ballSpeed, false);
        e.reload = spec.reload * (0.85 + random() * 0.3);
      }
    }

    // Cannonballs: fly, drift with the wind, splash or strike.
    for (const b of balls) {
      if (!b.active) continue;
      if (b.splashT > 0) {
        b.splashT -= dt;
        if (b.splashT <= 0) b.active = false;
        continue;
      }
      b.x += b.vx * dt + Math.cos(wind.state.dir) * CANNON.windDrift * wind.effectiveStrength() * dt * 0.2;
      b.y += b.vy * dt + Math.sin(wind.state.dir) * CANNON.windDrift * wind.effectiveStrength() * dt * 0.2;
      b.life -= dt;
      let spent = b.life <= 0 || b.x < 0 || b.x > FIELD.width || b.y < 0 || b.y > FIELD.height;
      if (!spent && b.friendly) {
        for (const e of enemies) {
          if (!e.active || e.sinkT > 0) continue;
          const spec = e.kind === 'brig' ? ENEMY.brig : ENEMY.sloop;
          if (dist2(b.x, b.y, e.x, e.y) < (spec.beam) * (spec.beam)) {
            e.hull -= CANNON.damage;
            e.hitFlash = 0.25;
            spent = true;
            if (e.hull <= 0) {
              e.sinkT = 1.2;
              state.sunk += 1;
              state.score += spec.score;
              state.gold += spec.score;
              events |= EVENT_SINK;
              if (random() < 0.6) spawnPickup(random() < 0.5 ? KIND_CHEST : KIND_BARREL, e.x, e.y);
            }
            break;
          }
        }
      } else if (!spent && !b.friendly && player.invulnerable <= 0) {
        if (dist2(b.x, b.y, player.x, player.y) < (SHIP.beam) * (SHIP.beam)) {
          player.hull -= ENEMY.ballDamage;
          player.hitFlash = 0.4;
          player.sinceHit = 0;
          spent = true;
          events |= EVENT_HIT;
        }
      }
      if (spent) {
        b.splashT = 0.5;
        b.vx = 0;
        b.vy = 0;
      }
    }

    // Pickups: sail over them to collect.
    for (const p of pickups) {
      if (!p.active) continue;
      p.bob += dt * 2;
      if (dist2(p.x, p.y, player.x, player.y) < 46 * 46) {
        p.active = false;
        events |= EVENT_PICKUP;
        if (p.kind === KIND_CHEST) {
          state.score += PICKUP.chestScore;
          state.gold += PICKUP.chestScore;
          if (state.cargo < PICKUP.maxCargo) state.cargo += 1;
        } else if (p.kind === KIND_CRATE) {
          state.score += PICKUP.crateScore;
          state.gold += PICKUP.crateScore;
          if (state.cargo < PICKUP.maxCargo) state.cargo += 1;
        } else {
          state.powderT = PICKUP.powderSeconds;
        }
      }
    }

    // Losing a ship: one hull gone, a fresh brig if any ships remain.
    if (!harmless && player.hull <= 0) {
      state.ships -= 1;
      events |= EVENT_SHIP_LOST;
      if (state.ships <= 0) {
        events |= EVENT_OVER;
      } else {
        player.hull = SHIP.hull;
        player.invulnerable = SHIP.invulnerable;
        player.x = FIELD.width / 2;
        player.y = FIELD.height - 120;
        player.heading = -Math.PI / 2;
        player.speed = 0;
        for (const b of balls) if (!b.friendly) b.active = false;
      }
    }

    return events;
  }

  // Where the cannon arc ends: the aim point, clamped to range, so the
  // renderer can draw the arc and the splash ring there.
  function arcEnd() {
    const dx = player.aimX - player.x;
    const dy = player.aimY - player.y;
    const d = Math.hypot(dx, dy);
    const k = d > CANNON.range ? CANNON.range / d : 1;
    return { x: player.x + dx * k, y: player.y + dy * k, dist: d * k };
  }

  reset();
  return { state, reset, step, arcEnd, playerReloadTime, playerMaxSpeed, startWave };
}
