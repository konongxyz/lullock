// Lullock — the slow dimming. One number, dim, runs the whole wind
// down: the sky darkens, the stars fade, the hum quiets. It moves
// toward its target at DIM_RATE, so the light and the sound never jump,
// however fast the player settles the rings.

import { DIM_RATE, MAX_DIM, MIN_AUDIO_GAIN } from './config.js';

// A fresh dimming state: full light, full quiet hum.
export function createDimming() {
  return { dim: 0, targetDim: 0 };
}

// The target follows how many rings have settled: each settled ring
// takes the night one step darker.
export function updateDimmingTarget(dimming, settledRings, totalRings) {
  dimming.targetDim = (settledRings / totalRings) * MAX_DIM;
}

// Ease the current dim toward its target, frame by frame.
export function stepDimming(dimming, dt) {
  const gap = dimming.targetDim - dimming.dim;
  const step = DIM_RATE * dt;
  if (Math.abs(gap) <= step) {
    dimming.dim = dimming.targetDim;
  } else {
    dimming.dim += Math.sign(gap) * step;
  }
  return dimming.dim;
}

// 1 at full light, 1 - MAX_DIM at the darkest the session gets.
export function lightLevel(dimming) {
  return 1 - dimming.dim;
}

// 1 at full volume, MIN_AUDIO_GAIN at the darkest the session gets.
export function audioLevel(dimming) {
  return 1 - dimming.dim * (1 - MIN_AUDIO_GAIN);
}
