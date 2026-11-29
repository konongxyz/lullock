// Lullock — the renderer: everything the player sees, drawn on one
// canvas from the session state. A deep indigo sky, faint stars, three
// pale rings, and — once the puzzle rests — one breathing circle.
// The picture is a pure function of state and time: the same state
// always draws the same night.

import {
  ARC_SPAN,
  BREATH_COUNT,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CENTER_X,
  CENTER_Y,
  PALETTE,
  RING_BAND,
} from './config.js';
import { breathProgress, breathText } from './breathing.js';
import { lightLevel } from './dimming.js';

// A tiny seeded random, so the stars sit in the same sky every run.
function mulberry32(seed) {
  let a = seed;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STARS = (() => {
  const random = mulberry32(20261129);
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({
      x: random() * CANVAS_WIDTH,
      y: random() * (CANVAS_HEIGHT - 140),
      radius: 0.6 + random() * 1.4,
      phase: random() * Math.PI * 2,
    });
  }
  return stars;
})();

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const mixed = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${mixed[0]}, ${mixed[1]}, ${mixed[2]})`;
}

function drawSky(ctx, dimming, time) {
  const light = lightLevel(dimming);
  const sky = lerpColor(PALETTE.skyBright, PALETTE.skyDark, dimming.dim);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Stars fade with the light and twinkle, slowly.
  ctx.fillStyle = PALETTE.star;
  for (const star of STARS) {
    const twinkle = 0.55 + 0.45 * Math.sin(time * 0.4 + star.phase);
    ctx.globalAlpha = light * twinkle * 0.8;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRings(ctx, puzzle, selectedRing, time) {
  for (let i = 0; i < puzzle.rings.length; i++) {
    const ring = puzzle.rings[i];
    // The track the arc travels on.
    ctx.strokeStyle = PALETTE.ringTrack;
    ctx.lineWidth = RING_BAND;
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    // The arc itself: muted lavender while loose, warm gold once settled.
    const start = ring.angle - ARC_SPAN / 2;
    const end = ring.angle + ARC_SPAN / 2;
    ctx.strokeStyle = ring.settled ? PALETTE.arcSettled : PALETTE.arcUnsettled;
    ctx.lineWidth = RING_BAND - 14;
    ctx.lineCap = 'round';
    if (ring.settled) {
      ctx.shadowColor = PALETTE.arcGlow;
      ctx.shadowBlur = 26;
    }
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, ring.radius, start, end);
    ctx.stroke();
    ctx.shadowBlur = 0;
    // A small home marker: the arc's resting place, faint until found.
    ctx.globalAlpha = ring.settled ? 0.9 : 0.35;
    ctx.fillStyle = PALETTE.arcSettled;
    const hx = CENTER_X + Math.cos(ring.homeAngle) * ring.radius;
    const hy = CENTER_Y + Math.sin(ring.homeAngle) * ring.radius;
    ctx.beginPath();
    ctx.arc(hx, hy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // The ring the keyboard is holding, outlined softly.
    if (selectedRing === i && !ring.settled) {
      ctx.strokeStyle = PALETTE.textSoft;
      ctx.globalAlpha = 0.45 + 0.15 * Math.sin(time * 2);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(CENTER_X, CENTER_Y, ring.radius + RING_BAND / 2 + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  // A quiet moon at the centre, watching the rings come home.
  ctx.fillStyle = PALETTE.arcSettled;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.skyDark;
  ctx.beginPath();
  ctx.arc(CENTER_X + 18, CENTER_Y - 10, 46, 0, Math.PI * 2);
  ctx.fill();
}

function drawWords(ctx, puzzle, dimming, phase, breathing) {
  const light = lightLevel(dimming);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textSoft;
  ctx.globalAlpha = 0.6 + 0.4 * light;
  ctx.font = '44px Georgia, "Times New Roman", serif';
  ctx.fillText('Lullock', CENTER_X, 80);
  ctx.font = '19px Georgia, "Times New Roman", serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('turn the rings, slowly — the night dims as they settle', CENTER_X, 112);
  const settled = puzzle.rings.filter((r) => r.settled).length;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textSoft;
  let status = '';
  if (phase === 'puzzle' || phase === 'settled') {
    status =
      settled === 0
        ? 'drag a ring, or press 1 · 2 · 3 and use the arrow keys'
        : settled < 3
          ? `${settled} ring${settled === 1 ? '' : 's'} settled — the night grows quieter`
          : 'all three rings home — the night is at its darkest';
  }
  if (status) ctx.fillText(status, CENTER_X, CANVAS_HEIGHT - 42);
  ctx.globalAlpha = 1;
}

function drawBreathing(ctx, breathing, time) {
  const progress = breathProgress(breathing);
  const radius = 110 + progress * 70;
  const pulse = 1 + 0.02 * Math.sin(time * 0.8);
  ctx.strokeStyle = PALETTE.breathRing;
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, radius * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.breathRing;
  ctx.globalAlpha = 0.25 + 0.35 * progress;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = '34px Georgia, "Times New Roman", serif';
  const text = breathText(breathing);
  ctx.fillText(text, CENTER_X, CENTER_Y + 12);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(
    `breath ${breathing.breath} of ${BREATH_COUNT} — slow, in through the nose`,
    CENTER_X,
    CENTER_Y + radius + 44,
  );
}

// One frame: sky, rings, words — and the breathing circle once the
// puzzle has rested.
export function renderFrame(ctx, state, time) {
  const { puzzle, dimming, phase, breathing, selectedRing } = state;
  drawSky(ctx, dimming, time);
  if (phase === 'breathing' || phase === 'done') {
    drawBreathing(ctx, breathing, time);
  } else {
    drawRings(ctx, puzzle, selectedRing, time);
  }
  drawWords(ctx, puzzle, dimming, phase, breathing);
}
