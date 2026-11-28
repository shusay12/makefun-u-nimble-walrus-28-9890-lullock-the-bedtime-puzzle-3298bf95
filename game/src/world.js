// The night's rules and state, with no drawing and no browser in it: the dial's
// angle, the four constellation marks it must rest under, the dusk that deepens
// with each resting, and the breathing cue that closes the session. step()
// advances one fixed step and returns what happened as bit flags, so the caller
// can react (a chime, a sound change) without the world knowing about screens
// or sound. There is no score, no timer and no fail state anywhere in here:
// a wrong turn simply does not rest, and the player tries again as slowly
// as they like.

import { BREATH, DIAL, DUSK_EASE, HINT_SECONDS, RESTINGS } from './config.js';

export const PHASE_TITLE = 'title';
export const PHASE_TURNING = 'turning';
export const PHASE_BREATHING = 'breathing';
export const PHASE_GOODNIGHT = 'goodnight';

export const EVENT_SETTLE = 1;
export const EVENT_HINT = 2;
export const EVENT_BREATH = 4;
export const EVENT_NIGHT = 8;

/** Shortest signed distance between two angles, in radians. */
export function angleDifference(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function createWorld(random) {
  const state = {
    phase: PHASE_TITLE,
    /** The dial's rotation, in radians; petal `settled` is the awake one. */
    ringAngle: 0,
    /** One constellation mark per resting, in radians around the dial. */
    targets: [0, 0, 0, 0],
    /** How many restings have been settled this night. */
    settled: 0,
    /** The dusk, 0 to 1: it eases toward settled / RESTINGS, never jumps. */
    dusk: 0,
    /** Seconds since the current breath began (breathing phase only). */
    breathTime: 0,
    /** Which slow breath the player is on, 0-based. */
    breathIndex: 0,
    /** The hint line showing under the dial, or '' for none. */
    hint: '',
    /** Seconds the current hint has left before it fades. */
    hintLeft: 0,
    /** Seconds since the last resting glowed warm (drives its glow in the renderer). */
    settleGlow: 0,
  };

  function placeTargets() {
    // Four marks, roughly a quarter-turn apart, each nudged so no two nights
    // are quite the same; the first is never far from where the petal starts.
    const base = random() * Math.PI * 2;
    for (let index = 0; index < RESTINGS; index += 1) {
      const nudge = (random() - 0.5) * 0.5;
      state.targets[index] = base + index * (Math.PI / 2) + nudge;
    }
  }

  function reset() {
    state.phase = PHASE_TITLE;
    state.ringAngle = 0;
    state.settled = 0;
    state.dusk = 0;
    state.breathTime = 0;
    state.breathIndex = 0;
    state.hint = '';
    state.hintLeft = 0;
    state.settleGlow = 0;
    placeTargets();
  }

  /** The angle of the petal that is awake now: petal `settled` of the ring. */
  function activePetalAngle() {
    return state.ringAngle + state.settled * ((Math.PI * 2) / DIAL.petalCount);
  }

  /** Radians from the awake petal to the mark it is turning toward. */
  function angleToTarget() {
    if (state.settled >= RESTINGS) return 0;
    return angleDifference(activePetalAngle(), state.targets[state.settled]);
  }

  function aligned() {
    return state.settled < RESTINGS && Math.abs(angleToTarget()) <= DIAL.settleTolerance;
  }

  /** Try to let the petal rest under its mark. A rest deepens the night. */
  function settle() {
    if (state.phase !== PHASE_TURNING) return 0;
    if (!aligned()) {
      state.hint = 'a little further…';
      state.hintLeft = HINT_SECONDS;
      return EVENT_HINT;
    }
    state.settled += 1;
    state.settleGlow = 0;
    state.hint = '';
    state.hintLeft = 0;
    if (state.settled >= RESTINGS) {
      state.phase = PHASE_BREATHING;
      state.breathTime = 0;
      state.breathIndex = 0;
      return EVENT_SETTLE | EVENT_BREATH;
    }
    return EVENT_SETTLE;
  }

  function beginNight() {
    if (state.phase === PHASE_TITLE || state.phase === PHASE_GOODNIGHT) {
      if (state.phase === PHASE_GOODNIGHT) reset();
      state.phase = PHASE_TURNING;
      state.hint = 'turn the dial slowly, then let it rest';
      state.hintLeft = HINT_SECONDS * 2;
    }
  }

  /**
   * One fixed step. `direction` is -1, 0 or 1 (left, still, right); `settlePressed`
   * is true on the step the player asks the petal to rest. Returns EVENT_* flags.
   */
  function step(dt, direction, settlePressed) {
    let events = 0;
    if (state.settleGlow < DIAL.settleGlowSeconds) state.settleGlow += dt;
    if (state.hintLeft > 0) {
      state.hintLeft -= dt;
      if (state.hintLeft <= 0) state.hint = '';
    }
    if (state.phase === PHASE_TURNING) {
      state.ringAngle += direction * DIAL.turnSpeed * dt;
      if (settlePressed) events |= settle();
    }
    const duskTarget = state.settled / RESTINGS;
    if (state.dusk < duskTarget) {
      state.dusk = Math.min(duskTarget, state.dusk + DUSK_EASE * dt);
    }
    if (state.phase === PHASE_BREATHING) {
      state.breathTime += dt;
      const breathLength = BREATH.inSeconds + BREATH.outSeconds;
      if (state.breathTime >= breathLength) {
        state.breathTime -= breathLength;
        state.breathIndex += 1;
        if (state.breathIndex >= BREATH.count) {
          state.phase = PHASE_GOODNIGHT;
          state.breathTime = 0;
          state.breathIndex = BREATH.count;
          events |= EVENT_NIGHT;
        }
      }
    }
    return events;
  }

  /** 0 to 1 through the current breath: 0–0.5 breathing in, 0.5–1 breathing out. */
  function breathProgress() {
    if (state.phase !== PHASE_BREATHING) return 0;
    return state.breathTime / (BREATH.inSeconds + BREATH.outSeconds);
  }

  reset();
  return { state, reset, step, settle, beginNight, aligned, angleToTarget, activePetalAngle, breathProgress };
}
