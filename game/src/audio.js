// Lullock — audio.js
// One job: the night's sound. A soft two-tone hum made only from WebAudio
// oscillators — no audio files, no network — that grows quieter as the sky
// dims, plus one gentle chime each time a constellation settles.

import { DIM_LEVELS } from './config.js';

// The hum sits far below conversation level and fades, never cuts.
const HUM_BASE_GAIN = 0.045;
const CHIME_GAIN = 0.05;

export function createNightAudio() {
  let context = null;
  let humGain = null;
  let started = false;
  let targetGain = HUM_BASE_GAIN;

  // Browsers only let sound begin after a gesture, so the first pointer or
  // key press wakes the hum. Until then the game is silent, by design.
  function ensureStarted() {
    if (started) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      humGain = context.createGain();
      humGain.gain.value = 0;
      humGain.connect(context.destination);

      // Two low sines a fifth apart, one breathing slowly through an LFO,
      // so the hum feels like air rather than a held note.
      const droneA = context.createOscillator();
      droneA.type = 'sine';
      droneA.frequency.value = 110;
      const droneB = context.createOscillator();
      droneB.type = 'sine';
      droneB.frequency.value = 164.81;
      const lfo = context.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.07;
      const lfoGain = context.createGain();
      lfoGain.gain.value = 0.012;
      lfo.connect(lfoGain);
      lfoGain.connect(humGain.gain);
      droneA.connect(humGain);
      droneB.connect(humGain);
      droneA.start();
      droneB.start();
      lfo.start();
      started = true;
      // Fade in over four slow seconds: no sudden sound, ever.
      humGain.gain.linearRampToValueAtTime(targetGain, context.currentTime + 4);
    } catch {
      // No audio device, no problem: the game stays playable and silent.
      context = null;
    }
  }

  // Called whenever the dim level changes. The volume glides to its new
  // floor over three seconds, matching the sky's own slow dimming.
  function setDimLevel(level) {
    const clamped = Math.max(0, Math.min(level, DIM_LEVELS.length - 1));
    targetGain = HUM_BASE_GAIN * DIM_LEVELS[clamped].audio;
    if (context && humGain) {
      humGain.gain.linearRampToValueAtTime(targetGain, context.currentTime + 3);
    }
  }

  // One soft bell for a settled constellation: a high sine that blooms and
  // dies over three seconds, quiet enough to never startle.
  function chime() {
    if (!context) return;
    try {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 523.25;
      const gain = context.createGain();
      const now = context.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(CHIME_GAIN, now + 0.4);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3);
      osc.connect(gain);
      gain.connect(context.destination);
      osc.start(now);
      osc.stop(now + 3.2);
    } catch {
      // A missed chime is fine; the sky still settles.
    }
  }

  return { ensureStarted, setDimLevel, chime };
}
