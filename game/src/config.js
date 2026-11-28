// Lullock — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. Nothing here is a score,
// a timer or a speed: the whole session is one slow turn toward sleep.

export const FIELD = { width: 1280, height: 720, centreX: 640, centreY: 330 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many restings make one night: four quiet alignments, then the breathing cue. */
export const RESTINGS = 4;

/** The dial: a ring of soft petals the player turns, one glowing petal at a time. */
export const DIAL = {
  radius: 200,
  petalCount: 8,
  /** Radians per second while an arrow key is held: slow on purpose. */
  turnSpeed: 0.24,
  /** How close the glowing petal must be to its constellation mark to rest, in radians. */
  settleTolerance: 0.19,
  /** Seconds a settled petal takes to glow fully warm. */
  settleGlowSeconds: 1.6,
};

/** The closing breathing cue: four slow breaths, five seconds in, five out. */
export const BREATH = {
  count: 4,
  inSeconds: 5,
  outSeconds: 5,
};

/** How fast the dusk catches up to the night's depth, per second: a slow fade, never a jump. */
export const DUSK_EASE = 0.22;

/** Seconds a hint ("a little further…") stays on screen before it fades. */
export const HINT_SECONDS = 2.4;

/** The sky, the stars and the text at each depth of night. `dusk` runs 0 (early evening)
 *  to 1 (deep night); the renderer blends between the two stops. */
export const DUSK = {
  skyTop: ['#4a4f7d', '#0a0d1f'],
  skyBottom: ['#2c2f55', '#070912'],
  starOpacity: [0.18, 0.95],
  moonGlow: [0.25, 0.85],
  dialGlow: [0.55, 0.3],
  text: ['#d8d4ea', '#b9b4d4'],
  mutedText: ['#9d97bd', '#7e789e'],
  gold: '#e8c87a',
  petal: ['#8f86c2', '#5d568f'],
  petalResting: '#e8c87a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Sound: a low hum that starts gentle and quiets as the night deepens. */
export const SOUND = {
  humBaseHz: 98,
  humFifthHz: 147,
  humStartGain: 0.045,
  humEndGain: 0.012,
  chimeHz: [523.25, 783.99],
  chimeGain: 0.05,
  breathHz: 196,
  breathGain: 0.008,
};
