// Lullock — deterministic screenshot scenes. The screenshots the
// maker hands in are real renders of the app, taken in a browser with
// ?shot=1..4: each one parks the session at one moment of the night
// so the contact sheet shows the whole wind-down at a glance.
// A player never sees this: without the parameter the session starts
// fresh at shot 0, rings loose and sky bright.

import { BREATH_IN_SECONDS } from './config.js';
import { createBreathing, startBreathing } from './breathing.js';
import { puzzleComplete } from './puzzle.js';

// Read the shot number from the page URL: 0 means "play normally".
export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = Number(params.get('shot'));
  return Number.isInteger(shot) && shot >= 1 && shot <= 4 ? shot : 0;
}

// Park the session at one moment: 1 = the bright start, 2 = one ring
// settled and the sky dimming, 3 = every ring home in the dark,
// 4 = the breathing cue, mid-breath.
export function applyShot(state, shot) {
  if (shot === 1) return;
  if (shot === 2) {
    settleRingForShot(state, 0);
    state.dimming.dim = 0.22;
    state.dimming.targetDim = 0.22;
    return;
  }
  if (shot === 3) {
    for (let i = 0; i < state.puzzle.rings.length; i++) settleRingForShot(state, i);
    state.dimming.dim = 0.65;
    state.dimming.targetDim = 0.65;
    state.phase = 'settled';
    state.settledElapsed = 0.2; // early in the quiet beat, breathing not yet begun
    return;
  }
  if (shot === 4) {
    for (let i = 0; i < state.puzzle.rings.length; i++) settleRingForShot(state, i);
    state.dimming.dim = 0.65;
    state.dimming.targetDim = 0.65;
    state.phase = 'breathing';
    state.breathing = createBreathing();
    startBreathing(state.breathing);
    state.breathing.phase = 'in';
    state.breathing.phaseTime = BREATH_IN_SECONDS * 0.55; // mid-inhale
  }
}

function settleRingForShot(state, ringIndex) {
  const ring = state.puzzle.rings[ringIndex];
  ring.angle = ring.homeAngle;
  ring.settled = true;
}

export function isShotComplete(state) {
  return puzzleComplete(state.puzzle);
}
