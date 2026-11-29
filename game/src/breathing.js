// Lullock — the closing breathing cue. Once the last ring settles,
// the puzzle rests and a single circle breathes: it grows while the
// text says "Breathe in…", shrinks while it says "Breathe out…",
// four slow breaths in all, then the night says good night.

import {
  BREATH_COUNT,
  BREATH_IN_SECONDS,
  BREATH_OUT_SECONDS,
} from './config.js';

// A fresh breathing cue: not started, no breath counted yet.
export function createBreathing() {
  return {
    active: false,
    breath: 0,
    phase: 'in',
    phaseTime: 0,
    done: false,
  };
}

export function startBreathing(breathing) {
  breathing.active = true;
  breathing.breath = 1;
  breathing.phase = 'in';
  breathing.phaseTime = 0;
  breathing.done = false;
}

// Step the cue forward. Returns 'in', 'out' or 'done' for the renderer.
export function stepBreathing(breathing, dt) {
  if (!breathing.active || breathing.done) return 'done';
  breathing.phaseTime += dt;
  const phaseLength =
    breathing.phase === 'in' ? BREATH_IN_SECONDS : BREATH_OUT_SECONDS;
  if (breathing.phaseTime >= phaseLength) {
    breathing.phaseTime = 0;
    if (breathing.phase === 'in') {
      breathing.phase = 'out';
    } else if (breathing.breath >= BREATH_COUNT) {
      breathing.done = true;
      return 'done';
    } else {
      breathing.breath += 1;
      breathing.phase = 'in';
    }
  }
  return breathing.phase;
}

// 0 at the start of an inhale, 1 at its fullest; the reverse on exhale.
export function breathProgress(breathing) {
  const phaseLength =
    breathing.phase === 'in' ? BREATH_IN_SECONDS : BREATH_OUT_SECONDS;
  const p = Math.min(1, breathing.phaseTime / phaseLength);
  return breathing.phase === 'in' ? p : 1 - p;
}

// The words on screen, paced to the same slow breaths.
export function breathText(breathing) {
  if (breathing.done) return 'Good night.';
  if (!breathing.active) return '';
  return breathing.phase === 'in' ? 'Breathe in…' : 'Breathe out…';
}
