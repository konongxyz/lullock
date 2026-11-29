// Lullock — the rotating puzzle itself: three rings, one arc each.
// A ring turns only as fast as the player turns it, never faster than
// MAX_DRAG_SPEED, and settles with a soft snap when its arc reaches home.
// There is no score, no timer and no fail state: a ring either rests
// on its home angle or it waits, patiently, to be turned again.

import {
  ARC_SPAN,
  MAX_DRAG_SPEED,
  MAX_KEY_SPEED,
  RING_HOME_ANGLES,
  RING_RADII,
  RING_START_OFFSETS,
  SETTLE_TOLERANCE,
} from './config.js';

// Wrap an angle into (-PI, PI] so a turn never jumps across the seam.
export function wrapAngle(angle) {
  const twoPi = Math.PI * 2;
  let a = angle % twoPi;
  if (a <= -Math.PI) a += twoPi;
  if (a > Math.PI) a -= twoPi;
  return a;
}

// Shortest signed step from one angle to another, in (-PI, PI].
export function angleDifference(from, to) {
  return wrapAngle(to - from);
}

// A fresh puzzle: each ring starts away from home, none settled.
export function createPuzzle() {
  return {
    rings: RING_RADII.map((radius, i) => ({
      radius,
      homeAngle: RING_HOME_ANGLES[i],
      angle: wrapAngle(RING_HOME_ANGLES[i] + RING_START_OFFSETS[i]),
      settled: false,
    })),
  };
}

export function settledCount(puzzle) {
  let n = 0;
  for (const ring of puzzle.rings) if (ring.settled) n++;
  return n;
}

export function puzzleComplete(puzzle) {
  return settledCount(puzzle) === puzzle.rings.length;
}

// Turn one ring toward a target angle, capped at the session's slow
// speed. Returns true when the ring snaps onto its home angle.
export function turnRingToward(puzzle, ringIndex, targetAngle, dt, maxSpeed) {
  const ring = puzzle.rings[ringIndex];
  if (!ring || ring.settled) return false;
  const step = angleDifference(ring.angle, targetAngle);
  const allowed = maxSpeed * dt;
  const move = Math.max(-allowed, Math.min(allowed, step));
  ring.angle = wrapAngle(ring.angle + move);
  return maybeSettleRing(puzzle, ringIndex);
}

// Nudge a ring by a small signed amount (arrow keys), same slow cap.
export function nudgeRing(puzzle, ringIndex, direction, dt) {
  const ring = puzzle.rings[ringIndex];
  if (!ring || ring.settled) return false;
  ring.angle = wrapAngle(ring.angle + direction * MAX_KEY_SPEED * dt);
  return maybeSettleRing(puzzle, ringIndex);
}

// Snap a ring home when it rests within tolerance of its home angle.
export function maybeSettleRing(puzzle, ringIndex) {
  const ring = puzzle.rings[ringIndex];
  if (!ring || ring.settled) return false;
  if (Math.abs(angleDifference(ring.angle, ring.homeAngle)) <= SETTLE_TOLERANCE) {
    ring.angle = ring.homeAngle;
    ring.settled = true;
    return true;
  }
  return false;
}

// The arc's span on the canvas, so the renderer draws what the
// puzzle state says and nothing else.
export function arcSpan() {
  return ARC_SPAN;
}
