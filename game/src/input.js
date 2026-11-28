// Keyboard and pointer input. Held arrow keys give a steering direction; one-shot
// presses (begin, rest, begin again) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice.
// Dragging around the dial turns it directly, at the pointer's own gentle pace.

import { FIELD } from './config.js';

export const ACTION_BEGIN = 1;
export const ACTION_SETTLE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const BEGIN = new Set(['Space', 'Enter']);
const SETTLE = new Set(['Enter']);

export function createInput(target, toField) {
  let left = false;
  let right = false;
  let actions = 0;
  /** Radians the pointer has turned the dial since the last take, or null. */
  let dragDelta = 0;
  let dragging = false;
  let lastPointerAngle = 0;

  function pointerAngle(event) {
    const point = toField(event.clientX, event.clientY);
    return Math.atan2(point.y - FIELD.centreY, point.x - FIELD.centreX);
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (SETTLE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SETTLE;
    } else if (BEGIN.has(event.code)) {
      if (!event.repeat) actions |= ACTION_BEGIN;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragging = false;
  });

  target.addEventListener('pointerdown', (event) => {
    const point = toField(event.clientX, event.clientY);
    const dx = point.x - FIELD.centreX;
    const dy = point.y - FIELD.centreY;
    const distance = Math.hypot(dx, dy);
    // A press near the dial starts a drag; a press anywhere else begins the night.
    if (distance < 300) {
      dragging = true;
      lastPointerAngle = pointerAngle(event);
    } else {
      actions |= ACTION_BEGIN;
    }
  });
  window.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const angle = pointerAngle(event);
    let delta = angle - lastPointerAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    dragDelta += delta;
    lastPointerAngle = angle;
  });
  window.addEventListener('pointerup', (event) => {
    if (!dragging) return;
    dragging = false;
    // A drag that barely moved was a tap on the dial: ask it to rest.
    if (Math.abs(dragDelta) < 0.02) actions |= ACTION_SETTLE;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** Radians the pointer turned the dial since the last call. */
    takeDrag() {
      const taken = dragDelta;
      dragDelta = 0;
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
