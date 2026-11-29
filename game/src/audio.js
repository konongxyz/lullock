// Lullock — the sound: a soft two-note hum and a quiet settle chime,
// made with the Web Audio API only. No audio files, no network.
// The hum starts on the player's first gesture (browsers ask for one)
// and its volume follows the dimming, so the session grows quieter
// exactly as it grows darker.

import { MIN_AUDIO_GAIN } from './config.js';

// A fresh audio state: no context yet, hum waiting for a gesture.
export function createAudio() {
  return {
    context: null,
    masterGain: null,
    humGain: null,
    started: false,
    level: 1,
  };
}

// Build the hum: two detuned sine tones through a low-pass filter,
// breathing almost imperceptibly on a slow oscillator.
export function startHum(audio) {
  if (audio.started) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const hum = ctx.createGain();
  hum.gain.value = 0.05;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  hum.connect(filter);
  filter.connect(master);
  for (const frequency of [98, 147]) {
    const tone = ctx.createOscillator();
    tone.type = 'sine';
    tone.frequency.value = frequency;
    tone.connect(hum);
    tone.start();
  }
  const sway = ctx.createOscillator();
  sway.type = 'sine';
  sway.frequency.value = 0.08;
  const swayGain = ctx.createGain();
  swayGain.gain.value = 0.015;
  sway.connect(swayGain);
  swayGain.connect(hum.gain);
  sway.start();
  audio.context = ctx;
  audio.masterGain = master;
  audio.humGain = hum;
  audio.started = true;
  master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 2);
}

// Follow the dimming: the master gain tracks the audio level, eased
// over two seconds so the volume never steps.
export function setAudioLevel(audio, level) {
  audio.level = level;
  if (!audio.started || !audio.masterGain) return;
  const target = 0.5 * Math.max(MIN_AUDIO_GAIN, level);
  audio.masterGain.gain.linearRampToValueAtTime(
    target,
    audio.context.currentTime + 2,
  );
}

// One soft chime when a ring settles: a high sine that fades away.
export function playSettleChime(audio) {
  if (!audio.started) return;
  const ctx = audio.context;
  const chime = ctx.createOscillator();
  chime.type = 'sine';
  chime.frequency.value = 660;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.12, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.8);
  chime.connect(gain);
  gain.connect(audio.masterGain);
  chime.start();
  chime.stop(ctx.currentTime + 2);
}
