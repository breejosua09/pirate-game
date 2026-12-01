// Blacktide Ledger — headless logic tests (plain Node, no browser).
// Run: node test-pirate.mjs
// Every test drives the real sim: seeded RNG, wind, the player's brig,
// enemy ships, cannonballs, pickups and waves.
import assert from 'node:assert/strict';
import { CANNON, FIELD, SHIP, STEP } from './game/src/config.js';
import { createRandom } from './game/src/random.js';
import { GameInput } from './game/src/input.js';
import { createWorld, EVENT_OVER, EVENT_SINK, EVENT_WAVE_CLEAR, KIND_CHEST } from './game/src/world.js';
import { createWind, pointOfSail } from './game/src/wind.js';

const results = [];
function check(name, fn) {
  try {
    fn();
    results.push(`PASS ${name}`);
  } catch (error) {
    results.push(`FAIL ${name}: ${error.message}`);
  }
}

function freshWorld(seed = 11) {
  const world = createWorld(createRandom(seed));
  return world;
}

function stepWorld(world, seconds, helm = 0, fire = false, actions = 0) {
  let events = 0;
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    events |= world.step(STEP, helm, fire, false, actions);
  }
  return events;
}

check('rng: same seed replays, other seed differs', () => {
  const a = createRandom(7);
  const b = createRandom(7);
  const c = createRandom(8);
  const seqA = [a(), a(), a()];
  const seqB = [b(), b(), b()];
  assert.deepEqual(seqA, seqB);
  assert.notEqual(seqA[0], c());
});

check('wind: running before it is fast, beating into it is slow', () => {
  const withWind = pointOfSail(0, 0);
  const intoWind = pointOfSail(Math.PI, 0);
  const beam = pointOfSail(Math.PI / 2, 0);
  assert.ok(withWind > beam, `running ${withWind} should beat beam ${beam}`);
  assert.ok(beam > intoWind, `beam ${beam} should beat into-wind ${intoWind}`);
  assert.ok(intoWind >= 0.1 && intoWind <= 0.2, `into-wind ${intoWind} near 0.15`);
});

check('wind: direction drifts over time but stays a direction', () => {
  const wind = createWind(createRandom(3));
  const d0 = wind.state.dir;
  for (let i = 0; i < 3600; i += 1) wind.step(STEP);
  assert.ok(Number.isFinite(wind.state.dir));
  assert.ok(Math.abs(wind.state.dir - d0) > 0.01, 'wind must have moved');
  assert.ok(wind.state.strength >= 0.4 && wind.state.strength <= 1.16);
});

check('sailing: full sail with the wind outruns furled sail', () => {
  const w1 = freshWorld(5);
  w1.state.player.heading = w1.state.wind.dir; // running before the wind
  w1.state.player.sail = 2;
  stepWorld(w1, 5);
  const fast = w1.state.player.speed;
  const w2 = freshWorld(5);
  w2.state.player.heading = w2.state.wind.dir;
  w2.state.player.sail = 0;
  stepWorld(w2, 5);
  assert.ok(fast > 60, `full sail speed ${fast}`);
  assert.ok(w2.state.player.speed < 5, `furled speed ${w2.state.player.speed}`);
});

check('helm: turning port and starboard changes heading both ways', () => {
  const w = freshWorld(6);
  w.state.player.sail = 2;
  stepWorld(w, 2);
  const h0 = w.state.player.heading;
  stepWorld(w, 1, 1);
  assert.ok(w.state.player.heading > h0, 'starboard must turn right');
  stepWorld(w, 2, -1);
  assert.ok(w.state.player.heading < h0, 'port must turn back left');
});

check('cannon: a ball fired at a still enemy hits and hurts it', () => {
  const w = freshWorld(9);
  w.startWave(1);
  stepWorld(w, 1); // let one enemy spawn
  const foe = w.state.enemies.find((e) => e.active);
  assert.ok(foe, 'an enemy must have spawned');
  foe.x = w.state.player.x + 200;
  foe.y = w.state.player.y;
  foe.speed = 0;
  foe.heading = 0;
  const hpBefore = foe.hull;
  w.state.player.aimX = foe.x;
  w.state.player.aimY = foe.y;
  stepWorld(w, 0.1, 0, true);
  stepWorld(w, 1.5);
  assert.ok(foe.hull < hpBefore, `enemy hull ${hpBefore} -> ${foe.hull}`);
});

check('cannon: reload blocks a second shot until ready', () => {
  const w = freshWorld(10);
  w.state.player.aimX = w.state.player.x + 300;
  w.state.player.aimY = w.state.player.y;
  stepWorld(w, 0.1, 0, true);
  const ballsAfterFirst = w.state.balls.filter((b) => b.active).length;
  assert.equal(ballsAfterFirst, 1, 'one ball after the first shot');
  stepWorld(w, 0.1, 0, true);
  const ballsAfterSecond = w.state.balls.filter((b) => b.active).length;
  assert.equal(ballsAfterSecond, 1, 'reload must block the second shot');
});

check('sinking: two hits sink a sloop and pay its score', () => {
  const w = freshWorld(12);
  w.startWave(1);
  stepWorld(w, 1);
  const foe = w.state.enemies.find((e) => e.active);
  assert.ok(foe, 'an enemy must have spawned');
  foe.x = w.state.player.x + 150;
  foe.y = w.state.player.y;
  foe.speed = 0;
  foe.hull = CANNON.damage; // one hit from sinking
  const scoreBefore = w.state.score;
  w.state.player.aimX = foe.x;
  w.state.player.aimY = foe.y;
  const events = stepWorld(w, 0.1, 0, true) | stepWorld(w, 2);
  assert.ok(events & EVENT_SINK, 'sinking must be reported');
  assert.ok(w.state.score > scoreBefore, `score ${scoreBefore} -> ${w.state.score}`);
});

check('cargo: a chest adds cargo and slows the ship', () => {
  const w = freshWorld(14);
  w.state.player.heading = w.state.wind.dir;
  w.state.player.sail = 2;
  stepWorld(w, 5);
  const unladen = w.state.player.speed;
  const w2 = freshWorld(14);
  w2.state.cargo = 6;
  w2.state.player.heading = w2.state.wind.dir;
  w2.state.player.sail = 2;
  stepWorld(w2, 5);
  assert.ok(w2.state.player.speed < unladen * 0.8, `laden ${w2.state.player.speed} vs unladen ${unladen}`);
});

check('crew: shifting hands to the guns shortens the reload', () => {
  const w = freshWorld(15);
  const slow = w.playerReloadTime();
  w.state.crew.sails = 1;
  w.state.crew.guns = 10;
  w.state.crew.repair = 1;
  const fast = w.playerReloadTime();
  assert.ok(fast < slow, `reload ${slow} -> ${fast}`);
  assert.ok(fast >= 0.5, 'reload never below the floor');
});

check('wave: clearing a wave pays the bonus and starts the next', () => {
  const w = freshWorld(17);
  w.startWave(1);
  // Sink every enemy the moment it spawns: aim at the live foe each step.
  let events = 0;
  for (let i = 0; i < 1800; i += 1) {
    for (const e of w.state.enemies) if (e.active && e.sinkT <= 0) e.hull = 0.01;
    const foe = w.state.enemies.find((e) => e.active && e.sinkT <= 0);
    if (foe) {
      w.state.player.aimX = foe.x;
      w.state.player.aimY = foe.y;
    } else {
      w.state.player.aimX = w.state.player.x + 200;
      w.state.player.aimY = w.state.player.y;
    }
    events |= w.step(STEP, 0, true, false, 0);
    if (events & EVENT_WAVE_CLEAR) break;
  }
  assert.ok(events & EVENT_WAVE_CLEAR, 'wave 1 must clear');
  assert.equal(w.state.wave, 2, 'wave must advance to 2');
  assert.ok(w.state.score >= 100, `clear bonus in score ${w.state.score}`);
});

check('game over: three lost ships end the game', () => {
  const w = freshWorld(19);
  w.state.ships = 1;
  w.state.player.hull = 1;
  w.state.player.invulnerable = 0;
  // An enemy ball point blank.
  const b = w.state.balls.find((x) => !x.active);
  b.active = true;
  b.friendly = false;
  b.x = w.state.player.x;
  b.y = w.state.player.y;
  b.vx = 0;
  b.vy = 0;
  b.life = 1;
  const events = stepWorld(w, 0.2);
  assert.ok(events & EVENT_OVER, 'last ship lost must end the game');
});

check('pickup: sailing over a chest collects gold and cargo', () => {
  const w = freshWorld(21);
  const p = w.state.pickups.find((x) => !x.active);
  p.active = true;
  p.kind = KIND_CHEST;
  p.x = w.state.player.x + 10;
  p.y = w.state.player.y;
  const goldBefore = w.state.gold;
  stepWorld(w, 0.5);
  assert.ok(w.state.gold > goldBefore, `gold ${goldBefore} -> ${w.state.gold}`);
  assert.equal(w.state.cargo, 1, 'chest must add a ton of cargo');
});

check('world: a full playthrough from one seed replays exactly', () => {
  const run = (seed) => {
    const w = createWorld(createRandom(seed));
    const input = new GameInput();
    let score = 0;
    for (let i = 0; i < 3600; i += 1) {
      // A fixed scripted helm: chase the nearest foe, fire when ready.
      const s = w.state;
      let helm = 0;
      let fire = false;
      const foe = s.enemies.find((e) => e.active && e.sinkT <= 0);
      if (foe) {
        const want = Math.atan2(foe.y - s.player.y, foe.x - s.player.x);
        let off = want - s.player.heading;
        while (off > Math.PI) off -= Math.PI * 2;
        while (off < -Math.PI) off += Math.PI * 2;
        helm = off > 0.1 ? 1 : off < -0.1 ? -1 : 0;
        s.player.aimX = foe.x;
        s.player.aimY = foe.y;
        fire = true;
      }
      w.step(STEP, helm, fire, false, 0);
      score = s.score;
      if (s.ships <= 0) break;
    }
    return `${score}|${w.state.ships}|${w.state.wave}|${w.state.sunk}`;
  };
  assert.equal(run(42), run(42), 'same seed must replay');
  assert.notEqual(run(42), run(43), 'other seed must differ');
});

check('field: the player never leaves the chart', () => {
  const w = freshWorld(25);
  w.state.player.sail = 2;
  for (let i = 0; i < 7200; i += 1) {
    w.step(STEP, i % 120 < 60 ? 1 : -1, false, false, 0);
    assert.ok(w.state.player.x >= 0 && w.state.player.x <= FIELD.width);
    assert.ok(w.state.player.y >= 0 && w.state.player.y <= FIELD.height);
  }
});

const failed = results.filter((r) => r.startsWith('FAIL'));
for (const line of results) console.log(line);
console.log(`${results.length - failed.length}/${results.length} tests passed`);
if (failed.length > 0) process.exit(1);
