// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the wind and the waves. ?shot=title|sail|battle|over (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__pirateShot for a screenshot.
import { BEST_KEY, SHIP, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HIT, EVENT_OVER, EVENT_PICKUP, EVENT_SINK, EVENT_WAVE_CLEAR } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, GameInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__pirateShot = { ready: true, scene: name, score: world.state.score };
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = new GameInput();
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce(`Playing. ${SHIP.ships} ships. Sail with the wind and sink every foe.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    audio.gameOver();
    announce(`Game over. Final score ${world.state.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    const wantFire = input.mousePressed || input.held.has('Space');
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused. Becalmed.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    return { actions, wantFire };
  }

  function step(dt, helm, fire, actions) {
    if (screen === SCREEN_TITLE) {
      world.step(dt, 0, false, true, 0);
      return 0;
    }
    const events = world.step(dt, helm, fire, false, actions);
    if (events & EVENT_HIT) {
      audio.hit();
      announce(world.state.ships === 1 ? 'Hit. Last ship!' : `Hit. ${world.state.ships} ships left.`);
    }
    if (events & EVENT_SINK) audio.sink();
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_WAVE_CLEAR) {
      audio.waveClear();
      announce(`Wave cleared. Bonus ${world.state.waveBonus} gold.`);
    }
    return events;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const { actions, wantFire } = handleActions();
    // The mouse aims the cannons wherever the pointer sits on the chart.
    const aim = renderer.toField(input.mouseX, input.mouseY);
    world.state.player.aimX = aim.x;
    world.state.player.aimY = aim.y;
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      let guard = 0;
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY) && guard < 20) {
        const events = step(STEP, input.helm(), wantFire && screen === SCREEN_PLAY, actions);
        accumulator -= STEP;
        guard += 1;
        if (events & EVENT_OVER) {
          endGame();
          break;
        }
      }
      if (guard >= 20) accumulator = 0;
    } else {
      accumulator = 0;
    }
    input.endTick();
    renderer.draw(world, screen, best);
  }

  // Wiring: keyboard, mouse aim and click, and resize.
  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    input.press(event.code);
  });
  window.addEventListener('keyup', (event) => input.release(event.code));
  canvas.addEventListener('mousemove', (event) => input.setMouse(event.clientX, event.clientY));
  canvas.addEventListener('mousedown', (event) => {
    audio.unlock();
    input.pressMouse(event.clientX, event.clientY);
  });
  window.addEventListener('mouseup', () => input.releaseMouse());
  window.addEventListener('resize', () => renderer.resize());

  // Leaving the tab pauses a running game rather than letting sloops close in unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Blacktide Ledger. Press Enter or click to set sail.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
