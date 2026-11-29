// Lullock — shared constants for the whole session.
// One slow rotating puzzle, three rings, a sky that dims and quiets
// as the rings settle, and a short breathing cue to close.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;
export const CENTER_X = CANVAS_WIDTH / 2;
export const CENTER_Y = 430;

// The three rings, innermost first. Each ring carries one pale arc;
// the player turns a ring until its arc rests on its home angle.
export const RING_RADII = [140, 200, 260];
export const RING_BAND = 44;
export const ARC_SPAN = 1.92; // radians, about 110 degrees

// Home angles (radians, 0 = east, measured clockwise on the canvas).
export const RING_HOME_ANGLES = [0.6, -0.9, 2.2];
// Where each ring starts, so every ring needs a slow turn to settle.
export const RING_START_OFFSETS = [1.9, -2.4, 1.2];

// How fast a ring is ever allowed to turn: the whole point is slow.
export const MAX_DRAG_SPEED = 1.0; // radians per second, pointer drag
export const MAX_KEY_SPEED = 0.5; // radians per second, arrow keys
export const SETTLE_TOLERANCE = 0.05; // radians from home to snap shut

// Dimming: full dim once every ring has settled. Light and sound both
// follow this one number, so neither ever jumps.
export const MAX_DIM = 0.65;
export const DIM_RATE = 0.25; // per second, eased toward its target
export const MIN_AUDIO_GAIN = 0.15;

// The closing breathing cue: four slow breaths, then good night.
export const BREATH_COUNT = 4;
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const SETTLED_PAUSE_SECONDS = 1.5; // quiet beat before breathing

// Palette: a low-contrast night sky that stays readable as it darkens.
export const PALETTE = {
  skyBright: '#1c2447',
  skyDark: '#0a0d20',
  star: '#dfe6ff',
  ringTrack: '#2c355e',
  arcUnsettled: '#9aa7d8',
  arcSettled: '#e8d9a8',
  arcGlow: '#f4e6b0',
  textSoft: '#c9d2f2',
  textDim: '#8b96c4',
  breathRing: '#e8d9a8',
};
