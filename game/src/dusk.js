// The dusk: one number, 0 (early evening) to 1 (deep night), that every colour in
// the scene is blended from. The world raises it a quarter at a time, one step per
// resting, and this module turns it into the colours the renderer paints.

import { DUSK } from './config.js';

function hexToRgb(hex) {
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
}

function blendChannel(a, b, t) {
  return Math.round(a + (b - a) * t);
}

export function blendColour(from, to, t) {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  return `rgb(${blendChannel(a[0], b[0], t)}, ${blendChannel(a[1], b[1], t)}, ${blendChannel(a[2], b[2], t)})`;
}

export function blendScalar(from, to, t) {
  return from + (to - from) * t;
}

/** The full palette for a dusk level: sky, stars, moon, dial, text. */
export function paletteAt(dusk) {
  const t = Math.max(0, Math.min(1, dusk));
  return {
    skyTop: blendColour(DUSK.skyTop[0], DUSK.skyTop[1], t),
    skyBottom: blendColour(DUSK.skyBottom[0], DUSK.skyBottom[1], t),
    starOpacity: blendScalar(DUSK.starOpacity[0], DUSK.starOpacity[1], t),
    moonGlow: blendScalar(DUSK.moonGlow[0], DUSK.moonGlow[1], t),
    dialGlow: blendScalar(DUSK.dialGlow[0], DUSK.dialGlow[1], t),
    text: blendColour(DUSK.text[0], DUSK.text[1], t),
    mutedText: blendColour(DUSK.mutedText[0], DUSK.mutedText[1], t),
    petal: blendColour(DUSK.petal[0], DUSK.petal[1], t),
    gold: DUSK.gold,
    petalResting: DUSK.petalResting,
  };
}
