// The screenshot scenes behind ?shot=start|dusk|breath. Each one sets the real
// world to a moment a short session genuinely reaches — the puzzle near its
// start, bright; mid-session, two restings in and the night half deepened;
// the closing breathing cue — then paints it twice and sets
// window.__shotReady, so a screenshot is a real render of the game's own code.

import { BREATH, DIAL } from './config.js';
import { PHASE_BREATHING, PHASE_TURNING } from './world.js';

const PETAL_STEP = (Math.PI * 2) / DIAL.petalCount;

/** Put `world` at the named scene and return the screen to draw over it. */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name === 'dusk') {
    // Two restings settled, the night half deepened, the dial turning toward
    // its third mark.
    state.phase = PHASE_TURNING;
    state.settled = 2;
    state.dusk = 0.5;
    state.ringAngle = state.targets[2] - 2 * PETAL_STEP - 0.55;
    state.hint = 'turn the dial slowly, then let it rest';
    state.hintLeft = 99;
    return { screen: PHASE_TURNING };
  }
  if (name === 'breath') {
    // All four restings settled, deep night, the first breath half breathed in.
    state.phase = PHASE_BREATHING;
    state.settled = 4;
    state.dusk = 1;
    state.breathTime = BREATH.inSeconds / 2;
    state.breathIndex = 0;
    return { screen: PHASE_BREATHING };
  }
  // start: the night just begun, bright, the dial turning toward its first mark.
  state.phase = PHASE_TURNING;
  state.settled = 0;
  state.dusk = 0;
  state.ringAngle = state.targets[0] - 0.7;
  state.hint = 'turn the dial slowly, then let it rest';
  state.hintLeft = 99;
  return { screen: PHASE_TURNING };
}
