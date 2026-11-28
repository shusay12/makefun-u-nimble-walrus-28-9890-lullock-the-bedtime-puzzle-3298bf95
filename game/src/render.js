// Drawing only: the night's state in, pixels out. The 1280x720 playfield is
// scaled to fit the window and centred, the margin filled with the sky's deep
// colour. Everything is drawn from shapes and canvas text: a gradient sky, a
// twinkling starfield, a soft moon, the petal dial with its constellation
// marks, and the breathing circle that closes the night. Nothing flashes,
// nothing rushes; the picture only ever gets darker and quieter.

import { BREATH, DIAL, FIELD, FONT, RESTINGS } from './config.js';
import { paletteAt } from './dusk.js';
import { PHASE_BREATHING, PHASE_GOODNIGHT, PHASE_TITLE, PHASE_TURNING } from './world.js';

/** Angle 0 in the world's radians points right; on screen, up is -PI/2. */
const UP = -Math.PI / 2;
const PETAL_STEP = (Math.PI * 2) / DIAL.petalCount;

export function createRenderer(canvas, random) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  // The starfield: fixed positions from the seeded random, so the same seed
  // paints the same sky in every screenshot.
  const stars = [];
  for (let index = 0; index < 150; index += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height * 0.82,
      size: 0.6 + random() * 1.7,
      twinkle: random() * Math.PI * 2,
      speed: 0.15 + random() * 0.35,
    });
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${weight ?? 400}-${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ?? 400} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawSky(palette, time) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, palette.skyTop);
    gradient.addColorStop(1, palette.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    for (const star of stars) {
      const shimmer = 0.7 + 0.3 * Math.sin(time * star.speed + star.twinkle);
      context.globalAlpha = palette.starOpacity * shimmer;
      context.fillStyle = '#e8e4ff';
      context.beginPath();
      context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMoon(palette) {
    // A soft disc in the upper corner that brightens as the night deepens,
    // with a small dark bite taken out of it: a crescent, growing fuller.
    const x = 108;
    const y = 92;
    const glow = context.createRadialGradient(x, y, 4, x, y, 74);
    glow.addColorStop(0, `rgba(232, 220, 170, ${0.5 * palette.moonGlow})`);
    glow.addColorStop(1, 'rgba(232, 220, 170, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(x, y, 74, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e8dcab';
    context.globalAlpha = 0.35 + 0.55 * palette.moonGlow;
    context.beginPath();
    context.arc(x, y, 34, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    context.fillStyle = palette.skyTop;
    context.globalAlpha = 0.85;
    context.beginPath();
    context.arc(x + 14, y - 8, 30, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
  }

  function drawPetal(x, y, angle, length, width, colour, glow) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    if (glow > 0) {
      context.shadowColor = colour;
      context.shadowBlur = 26 * glow;
    }
    context.fillStyle = colour;
    context.beginPath();
    context.ellipse(length / 2, 0, length / 2, width / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawConstellation(x, y, colour, halo, ring) {
    // A small cluster of four stars, the shape a tired eye can find in the dark.
    const offsets = [[0, -14], [-11, 4], [10, 6], [2, 16]];
    if (halo > 0) {
      context.strokeStyle = colour;
      context.globalAlpha = 0.35 * halo;
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(x, y, 30, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
    }
    if (ring) {
      context.strokeStyle = colour;
      context.globalAlpha = 0.8;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(x, y, 24, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
    }
    context.fillStyle = colour;
    for (const [dx, dy] of offsets) {
      context.beginPath();
      context.arc(x + dx, y + dy, 3.2, 0, Math.PI * 2);
      context.fill();
    }
  }

  function dialPoint(angle, radius) {
    return {
      x: FIELD.centreX + Math.cos(angle + UP) * radius,
      y: FIELD.centreY + Math.sin(angle + UP) * radius,
    };
  }

  function drawDial(state, palette, time) {
    const cx = FIELD.centreX;
    const cy = FIELD.centreY;

    // The faint track the petals turn on.
    context.strokeStyle = palette.mutedText;
    context.globalAlpha = 0.35;
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(cx, cy, DIAL.radius, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 1;

    // Petals that have rested leave a small golden light where they settled,
    // under their mark — a light, not another petal, so it never collides
    // with the petals still turning past it.
    for (let index = 0; index < state.settled; index += 1) {
      const point = dialPoint(state.targets[index], DIAL.radius);
      const halo = context.createRadialGradient(point.x, point.y, 2, point.x, point.y, 30);
      halo.addColorStop(0, 'rgba(232, 200, 122, 0.55)');
      halo.addColorStop(1, 'rgba(232, 200, 122, 0)');
      context.fillStyle = halo;
      context.beginPath();
      context.arc(point.x, point.y, 30, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = palette.petalResting;
      context.beginPath();
      context.arc(point.x, point.y, 12, 0, Math.PI * 2);
      context.fill();
    }

    // The petals still turning: dim lavender, except the awake one, which glows.
    for (let index = state.settled; index < DIAL.petalCount; index += 1) {
      const angle = state.ringAngle + index * PETAL_STEP;
      const point = dialPoint(angle, DIAL.radius);
      const awake = index === state.settled;
      const breathe = awake ? 0.75 + 0.25 * Math.sin(time * 0.8) : 0;
      drawPetal(
        point.x,
        point.y,
        angle + UP + Math.PI / 2,
        awake ? 98 : 88,
        awake ? 50 : 44,
        awake ? palette.gold : palette.petal,
        awake ? palette.dialGlow + breathe * 0.4 : 0,
      );
    }

    // The constellation marks outside the ring: settled ones dim gold, the
    // one being turned toward bright with a halo, the rest faint.
    for (let index = 0; index < RESTINGS; index += 1) {
      const point = dialPoint(state.targets[index], DIAL.radius + 48);
      if (index < state.settled) {
        drawConstellation(point.x, point.y, palette.petalResting, 0, false);
      } else if (index === state.settled && state.phase === PHASE_TURNING) {
        drawConstellation(point.x, point.y, '#f2e7c0', 0.8 + 0.2 * Math.sin(time * 0.8), false);
      } else {
        context.globalAlpha = 0.45;
        drawConstellation(point.x, point.y, palette.mutedText, 0, false);
        context.globalAlpha = 1;
      }
    }

    // The centre: a small sleeping moon — a soft disc with a closed eye —
    // the thing the whole dial is turning around.
    const centreGlow = context.createRadialGradient(cx, cy, 4, cx, cy, 64);
    centreGlow.addColorStop(0, `rgba(232, 200, 122, ${0.28 * palette.dialGlow + 0.12})`);
    centreGlow.addColorStop(1, 'rgba(232, 200, 122, 0)');
    context.fillStyle = centreGlow;
    context.beginPath();
    context.arc(cx, cy, 64, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#efe6c8';
    context.globalAlpha = 0.9;
    context.beginPath();
    context.arc(cx, cy, 30, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    // A closed eye: one quiet curve.
    context.strokeStyle = '#4a4468';
    context.lineWidth = 3;
    context.lineCap = 'round';
    context.beginPath();
    context.arc(cx, cy + 2, 12, Math.PI * 0.15, Math.PI * 0.85);
    context.stroke();
  }

  function drawProgress(state, palette) {
    // Four small crescents along the bottom: the night deepening, not a score.
    const y = FIELD.height - 34;
    for (let index = 0; index < RESTINGS; index += 1) {
      const x = 44 + index * 34;
      context.fillStyle = index < state.settled ? palette.gold : palette.mutedText;
      context.globalAlpha = index < state.settled ? 0.95 : 0.4;
      context.beginPath();
      context.arc(x, y, 9, 0, Math.PI * 2);
      context.fill();
      if (index >= state.settled) {
        context.fillStyle = palette.skyBottom;
        context.beginPath();
        context.arc(x + 4, y - 2, 8, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.globalAlpha = 1;
    text('the night deepens', 44 + RESTINGS * 34 + 16, y + 5, 18, palette.mutedText, 'left');
  }

  function drawBreathing(state, palette) {
    const cx = FIELD.centreX;
    const cy = FIELD.centreY;
    text('Lullock', FIELD.width - 40, 48, 20, palette.mutedText, 'right');
    const progress = state.phase === PHASE_BREATHING
      ? state.breathTime / (BREATH.inSeconds + BREATH.outSeconds)
      : 0;
    const inShare = BREATH.inSeconds / (BREATH.inSeconds + BREATH.outSeconds);
    const breathingIn = progress < inShare;
    const through = breathingIn ? progress / inShare : 1 - (progress - inShare) / (1 - inShare);
    // Ease the circle's swell so it never snaps: a slow sine through the breath.
    const swell = 0.5 - 0.5 * Math.cos(through * Math.PI);
    const radius = 46 + swell * 118;

    context.strokeStyle = palette.gold;
    context.globalAlpha = 0.25;
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(cx, cy, 172, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 1;
    const glow = context.createRadialGradient(cx, cy, radius * 0.4, cx, cy, radius);
    glow.addColorStop(0, 'rgba(232, 200, 122, 0.30)');
    glow.addColorStop(1, 'rgba(232, 200, 122, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = palette.gold;
    context.globalAlpha = 0.9;
    context.lineWidth = 2.5;
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 1;

    // The cue's words sit outside the outer ring, at fixed places, so the
    // swelling circle never crosses them.
    text(breathingIn ? 'breathe in…' : 'breathe out…', cx, cy - 172 - 30, 30, palette.text, 'center');
    text('slowly, all the way', cx, cy + 172 + 44, 20, palette.mutedText, 'center');
    // Four small dots, one per breath: the cue's own quiet progress.
    for (let index = 0; index < BREATH.count; index += 1) {
      const x = cx + (index - (BREATH.count - 1) / 2) * 30;
      const y = cy + 172 + 78;
      context.fillStyle = index < state.breathIndex || (index === state.breathIndex && !breathingIn) ? palette.gold : palette.mutedText;
      context.globalAlpha = index < state.breathIndex || (index === state.breathIndex && !breathingIn) ? 0.95 : 0.4;
      context.beginPath();
      context.arc(x, y, 6, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawPanel(state, palette, screen, aligned) {
    if (screen === PHASE_TITLE) {
      text('Lullock', FIELD.centreX, 150, 66, palette.text, 'center', 300);
      text('a slow puzzle for switching off', FIELD.centreX, 192, 24, palette.mutedText, 'center');
      text('press any key or click to begin the night', FIELD.centreX, FIELD.height - 108, 22, palette.text, 'center');
    } else if (screen === PHASE_TURNING) {
      // A small wordmark in the free top-right corner, so the night's name is
      // on every screen, not only the title.
      text('Lullock', FIELD.width - 40, 48, 20, palette.mutedText, 'right');
      const hint = state.hint;
      if (hint) {
        context.globalAlpha = Math.max(0, Math.min(1, state.hintLeft));
        text(hint, FIELD.centreX, FIELD.height - 108, 22, palette.text, 'center');
        context.globalAlpha = 1;
      }
      if (state.settled < RESTINGS) {
        if (aligned) text('aligned — press Enter, or tap the dial, to let it rest', FIELD.centreX, FIELD.height - 76, 20, palette.gold, 'center');
        else text('← → turn the dial slowly · Enter to let it rest', FIELD.centreX, FIELD.height - 76, 19, palette.mutedText, 'center');
      }
    } else if (screen === PHASE_GOODNIGHT) {
      text('good night.', FIELD.centreX, FIELD.centreY - 8, 54, palette.text, 'center', 300);
      text('the dial has gone quiet — press any key to begin again', FIELD.centreX, FIELD.centreY + 40, 21, palette.mutedText, 'center');
    }
  }

  /** Paint one frame: the sky, the moon, the dial or the breathing cue, and the words. */
  function draw(state, screen, time, aligned) {
    const palette = paletteAt(state.dusk);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = palette.skyBottom;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(palette, time);
    drawMoon(palette);
    if (screen === PHASE_BREATHING) {
      drawBreathing(state, palette);
    } else if (screen !== PHASE_GOODNIGHT) {
      drawDial(state, palette, time);
    }
    if (screen === PHASE_TURNING || screen === PHASE_TITLE) drawProgress(state, palette);
    drawPanel(state, palette, screen, aligned);
  }

  /** Map a pointer's client coordinates into the 1280x720 playfield. */
  function toField(clientX, clientY) {
    const ratio = window.devicePixelRatio || 1;
    return {
      x: (clientX * ratio - view.x) / view.scale,
      y: (clientY * ratio - view.y) / view.scale,
    };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
