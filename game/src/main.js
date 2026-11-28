// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), the sound follows
// the night, and the renderer paints what is there. The night moves between
// four screens: title, turning, breathing and good night.
//
// ?seed=N fixes the night's constellation marks. ?shot=start|dusk|breath (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BREATH, EVENT_NIGHT, EVENT_SETTLE, PHASE_BREATHING, PHASE_GOODNIGHT, PHASE_TITLE, PHASE_TURNING } from './world.js';
import { ACTION_BEGIN, ACTION_SETTLE, createInput } from './input.js';
import { createSound } from './audio.js';
import { createRenderer } from './render.js';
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
const renderer = createRenderer(canvas, createRandom(seed ^ 0x9e3779b9));
const sound = createSound();

// A read-only window into the night for automated checks (the test harness
// reads the angle, the dusk and the phase; it changes nothing).
window.__lullock = { world, state: world.state };

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, 1.2, world.aligned());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toField);
  let screen = PHASE_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_BEGIN) {
      sound.ensure();
      if (screen === PHASE_TITLE || screen === PHASE_GOODNIGHT) {
        world.beginNight();
        screen = PHASE_TURNING;
        sound.setSettled(0);
        announce('The night begins. Turn the dial slowly, then let it rest.');
      }
    }
    if (actions & ACTION_SETTLE) {
      sound.ensure();
      if (screen === PHASE_TITLE || screen === PHASE_GOODNIGHT) {
        world.beginNight();
        screen = PHASE_TURNING;
        sound.setSettled(0);
        announce('The night begins. Turn the dial slowly, then let it rest.');
      }
    }
    return actions;
  }

  function step(dt, settlePressed) {
    const events = world.step(dt, input.direction(), settlePressed);
    if (events & EVENT_SETTLE) {
      sound.chime();
      sound.setSettled(world.state.settled);
      announce(world.state.settled >= 4 ? 'The last petal rests. Breathe now.' : 'A petal rests. The night deepens.');
    }
    if (events & EVENT_BREATH) {
      screen = PHASE_BREATHING;
      announce('Breathe in… breathe out…');
    }
    if (events & EVENT_NIGHT) {
      screen = PHASE_GOODNIGHT;
      sound.setBreath(0, false);
      announce('Good night.');
    }
    if (world.state.phase === PHASE_BREATHING) {
      sound.setBreath(world.breathProgress(), true);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // A press that began the night must not also rest a petal on the same frame.
    const wasTurning = screen === PHASE_TURNING;
    const actions = handleActions();
    // A drag turns the dial directly, at the pointer's own gentle pace.
    if (screen === PHASE_TURNING) world.state.ringAngle += input.takeDrag();
    else input.takeDrag();
    let settlePressed = wasTurning && (actions & ACTION_SETTLE) !== 0;
    while (accumulator >= STEP) {
      step(STEP, settlePressed);
      settlePressed = false;
      accumulator -= STEP;
    }
    renderer.draw(world.state, screen, now / 1000, world.aligned());
  }

  announce('Lullock. Press any key or click to begin the night.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
