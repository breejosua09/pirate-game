// The wind: a direction (where it blows TOWARD) and a strength that drift
// toward new targets every few seconds, with gusts riding on top. Sailing
// is a point-of-sail calculation: running before the wind is fast, beating
// into it is a crawl, and the wind never quite leaves you becalmed.
import { WIND } from './config.js';

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** 0.15 dead into the wind, 1.0 running before it. */
export function pointOfSail(heading, windDir) {
  const a = angleDiff(heading, windDir);
  return WIND.intoWindFactor + (1 - WIND.intoWindFactor) * (0.5 + 0.5 * Math.cos(a));
}

export function createWind(random) {
  const state = {
    dir: WIND.startDir,
    strength: 0.7,
    targetDir: WIND.startDir,
    targetStrength: 0.7,
    shiftTimer: WIND.shiftEvery,
    gustTimer: WIND.gustEvery,
    gust: 0,
  };

  function step(dt) {
    state.shiftTimer -= dt;
    if (state.shiftTimer <= 0) {
      state.shiftTimer += WIND.shiftEvery;
      state.targetDir = state.dir + (random() * 2 - 1) * WIND.maxShift;
      state.targetStrength = WIND.minStrength + random() * (WIND.maxStrength - WIND.minStrength);
    }
    state.gustTimer -= dt;
    if (state.gustTimer <= 0) {
      state.gustTimer += WIND.gustEvery;
      state.gust = random() < 0.5 ? WIND.gustBoost : 0;
    }
    const k = Math.min(1, dt * 0.25);
    state.dir += angleDiff(state.targetDir, state.dir) * k;
    state.strength += (state.targetStrength - state.strength) * k;
  }

  function effectiveStrength() {
    return Math.min(1.15, state.strength + state.gust);
  }

  return { state, step, effectiveStrength };
}
