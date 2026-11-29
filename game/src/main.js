// Lullock — the session: one slow rotating puzzle that dims and
// quiets as its rings settle, then closes on a short breathing cue.
// Phases: puzzle → settled (a quiet beat) → breathing → done.
// Nothing here hurries: the rings turn slowly, the light and the sound
// ease down together, and there is no score, no timer, no fail state.

import { createAudio, playSettleChime, setAudioLevel, startHum } from './audio.js';
import { createBreathing, startBreathing, stepBreathing } from './breathing.js';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  MAX_DRAG_SPEED,
  SETTLED_PAUSE_SECONDS,
} from './config.js';
import { audioLevel, createDimming, stepDimming, updateDimmingTarget } from './dimming.js';
import { attachInput } from './input.js';
import {
  angleDifference,
  createPuzzle,
  nudgeRing,
  puzzleComplete,
  settledCount,
  turnRingToward,
} from './puzzle.js';
import { renderFrame } from './render.js';
import { applyShot, shotFromUrl } from './shots.js';

// One fresh session: loose rings, bright sky, hum waiting to start.
export function createSession() {
  return {
    puzzle: createPuzzle(),
    dimming: createDimming(),
    breathing: createBreathing(),
    audio: createAudio(),
    phase: 'puzzle',
    settledElapsed: 0,
    selectedRing: 0,
    heldKey: null,
    dragTarget: null,
    time: 0,
  };
}

// The one frame step: dim toward the settled rings, hold a quiet beat
// once the puzzle is complete, then breathe.
export function stepSession(state, dt) {
  state.time += dt;
  updateDimmingTarget(state.dimming, settledCount(state.puzzle), state.puzzle.rings.length);
  stepDimming(state.dimming, dt);
  setAudioLevel(state.audio, audioLevel(state.dimming));
  // A drag target glides its ring home at the session's slow speed,
  // even after the hand has let go.
  if (state.dragTarget && state.phase === 'puzzle') {
    const target = state.dragTarget;
    const settled = turnRingToward(
      state.puzzle,
      target.ring,
      target.targetAngle,
      dt,
      MAX_DRAG_SPEED,
    );
    if (settled) {
      playSettleChime(state.audio);
      state.dragTarget = null;
    } else if (
      !target.active &&
      Math.abs(angleDifference(state.puzzle.rings[target.ring].angle, target.targetAngle)) < 0.005
    ) {
      state.dragTarget = null;
    }
  }
  if (state.phase === 'puzzle' && puzzleComplete(state.puzzle)) {
    state.phase = 'settled';
    state.settledElapsed = 0;
  } else if (state.phase === 'settled') {
    state.settledElapsed += dt;
    if (state.settledElapsed >= SETTLED_PAUSE_SECONDS) {
      state.phase = 'breathing';
      startBreathing(state.breathing);
    }
  } else if (state.phase === 'breathing') {
    if (stepBreathing(state.breathing, dt) === 'done') {
      state.phase = 'done';
    }
  }
  if (state.heldKey && state.phase === 'puzzle') {
    const direction = state.heldKey === 'ArrowLeft' ? -1 : 1;
    if (nudgeRing(state.puzzle, state.selectedRing, direction, dt)) {
      playSettleChime(state.audio);
    }
  }
}

// Boot the app: canvas, input, the animation loop, and — only for the
// maker's screenshots — a deterministic ?shot= scene.
export function bootLullock() {
  const canvas = document.getElementById('lullock-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const state = createSession();
  attachInput(canvas, state, {
    onGesture: () => startHum(state.audio),
    onSettle: () => playSettleChime(state.audio),
  });
  const shot = shotFromUrl();
  if (shot > 0) applyShot(state, shot);
  // Exposed for the maker's own checks: the live session state.
  window.__lullock = state;
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    stepSession(state, dt);
    renderFrame(ctx, state, state.time);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return state;
}

bootLullock();
