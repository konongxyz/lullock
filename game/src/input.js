// Lullock — input: drag a ring with the pointer, or pick a ring with
// keys 1-3 and turn it with the arrow keys. A drag sets a target angle
// and the ring glides toward it at the session's slow speed, frame by
// frame — so a fast flick still turns the ring gently, and a ring the
// hand leaves just short of home keeps gliding there on its own.

import { CENTER_X, CENTER_Y, RING_BAND, RING_RADII } from './config.js';
import { angleDifference } from './puzzle.js';

// Which ring, if any, a point on the canvas belongs to: the nearest
// ring band within a generous grab distance.
export function pickRing(x, y, centerX, centerY) {
  const dx = x - centerX;
  const dy = y - centerY;
  const distance = Math.hypot(dx, dy);
  let best = -1;
  let bestGap = Infinity;
  for (let i = 0; i < RING_RADII.length; i++) {
    const gap = Math.abs(distance - RING_RADII[i]);
    if (gap < bestGap) {
      bestGap = gap;
      best = i;
    }
  }
  return bestGap <= RING_BAND + 26 ? best : -1;
}

// The pointer's angle around the puzzle centre, for drag rotation.
export function pointerAngle(x, y, centerX, centerY) {
  return Math.atan2(y - centerY, x - centerX);
}

// Wire the canvas and the keyboard to the session. A drag writes
// state.dragTarget = { ring, angle }; the session's frame step turns
// that ring toward the angle. onSettle fires with the ring index
// whenever a ring snaps home, so the session can chime.
export function attachInput(canvas, state, callbacks) {
  const rectOf = () => canvas.getBoundingClientRect();
  const toCanvas = (clientX, clientY) => {
    const rect = rectOf();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  let drag = null;

  canvas.addEventListener('pointerdown', (event) => {
    if (state.phase !== 'puzzle') return;
    const point = toCanvas(event.clientX, event.clientY);
    const ring = pickRing(point.x, point.y, CENTER_X, CENTER_Y);
    if (ring < 0) return;
    state.selectedRing = ring;
    drag = {
      ring,
      targetAngle: state.puzzle.rings[ring].angle,
      lastAngle: pointerAngle(point.x, point.y, CENTER_X, CENTER_Y),
      active: true,
    };
    state.dragTarget = drag;
    canvas.setPointerCapture(event.pointerId);
    callbacks.onGesture();
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!drag || state.phase !== 'puzzle') return;
    const point = toCanvas(event.clientX, event.clientY);
    const now = pointerAngle(point.x, point.y, CENTER_X, CENTER_Y);
    // Accumulate the pointer's turn step by step, so crossing the
    // -PI/PI seam never throws the target across the circle.
    drag.targetAngle += angleDifference(drag.lastAngle, now);
    drag.lastAngle = now;
  });

  const endDrag = () => {
    // The hand lets go; the ring keeps gliding to where it was led.
    if (drag) drag.active = false;
    drag = null;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (state.phase !== 'puzzle') return;
    if (event.key >= '1' && event.key <= '3') {
      state.selectedRing = Number(event.key) - 1;
      state.dragTarget = null;
      callbacks.onGesture();
      return;
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    callbacks.onGesture();
    state.heldKey = event.key;
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === state.heldKey) state.heldKey = null;
  });
}
