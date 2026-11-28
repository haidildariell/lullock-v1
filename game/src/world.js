// Lullock — world.js
// One job: the state of the night and how it changes. It owns the seeded
// sky (stars, ambient motes), the ring's angle, which constellations have
// settled, the smooth dimming, and the breathing cue's slow clock.

import {
  AMBIENT_MOTE_COUNT,
  ALIGN_TOLERANCE,
  BREATH,
  CONSTELLATIONS,
  DIM_LEVELS,
  KEY_TURN_SPEED,
  MAX_TURN_SPEED,
  RING_EASE,
  SKY,
  STAR_COUNT,
} from './config.js';

// A tiny seeded generator so ?seed=1 always paints the same sky, which is
// what makes the screenshots reproducible.
export function mulberry32(seed) {
  let value = seed >>> 0;
  return function next() {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrapAngle(angle) {
  const twoPi = Math.PI * 2;
  return ((angle % twoPi) + twoPi) % twoPi;
}

function angleDistance(a, b) {
  const diff = Math.abs(wrapAngle(a) - wrapAngle(b));
  return Math.min(diff, Math.PI * 2 - diff);
}

export function createWorld(seed) {
  const random = mulberry32(seed);

  // Stars scattered over the whole canvas, each with its own slow twinkle.
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    stars.push({
      x: random() * SKY.width,
      y: random() * SKY.height * 0.85,
      radius: 0.6 + random() * 1.3,
      twinklePhase: random() * Math.PI * 2,
      twinkleSpeed: 0.25 + random() * 0.5,
    });
  }

  // Ambient motes: fireflies that drift near the ring and belong to no
  // puzzle, there only so the sky breathes.
  const ambientMotes = [];
  for (let i = 0; i < AMBIENT_MOTE_COUNT; i++) {
    ambientMotes.push({
      angle: random() * Math.PI * 2,
      radius: SKY.ringRadius + (random() - 0.5) * 70,
      driftPhase: random() * Math.PI * 2,
      driftSpeed: 0.1 + random() * 0.25,
    });
  }

  const state = {
    seed,
    stars,
    ambientMotes,
    ringAngle: 0,
    ringTarget: 0,
    ringVelocity: 0,
    // Per constellation: false until its motes sit on its ghost, then true
    // forever — there is no un-settling, no fail, only forward.
    settled: CONSTELLATIONS.map(() => false),
    dimLevel: 0,
    // The rendered dim glides toward the target instead of jumping there.
    dimShown: 0,
    phase: 'play', // 'play' | 'breath' | 'goodnight'
    breathElapsed: 0,
    time: 0,
  };

  function settledCount() {
    return state.settled.filter(Boolean).length;
  }

  // Where one constellation's motes currently sit in the sky: the ring's
  // angle plus each mote's own offset on the ring.
  function constellationAngles(index) {
    return CONSTELLATIONS[index].motes.map((offset) =>
      wrapAngle(state.ringAngle + offset),
    );
  }

  // A constellation settles when every one of its motes rests within
  // tolerance of its ghost dot at the same moment.
  function checkSettling(onSettle) {
    if (state.phase !== 'play') return;
    for (let i = 0; i < CONSTELLATIONS.length; i++) {
      if (state.settled[i]) continue;
      const angles = constellationAngles(i);
      const aligned = CONSTELLATIONS[i].ghost.every((ghostAngle, j) =>
        angleDistance(angles[j], ghostAngle) < ALIGN_TOLERANCE,
      );
      if (!aligned) continue;
      state.settled[i] = true;
      state.dimLevel = settledCount();
      if (onSettle) onSettle(i, settledCount());
      if (settledCount() === CONSTELLATIONS.length) {
        state.phase = 'breath';
        state.breathElapsed = 0;
      }
    }
  }

  // Dragging turns the ring toward where the hand points; the ring follows
  // softly and can never spin faster than the gentle ceiling.
  function turnToward(angle) {
    let delta = wrapAngle(angle - state.ringTarget);
    if (delta > Math.PI) delta -= Math.PI * 2;
    state.ringTarget = wrapAngle(state.ringTarget + delta);
  }

  function nudgeKeys(left, right, dt) {
    if (state.phase !== 'play') return;
    if (left) state.ringTarget = wrapAngle(state.ringTarget - KEY_TURN_SPEED * dt);
    if (right) state.ringTarget = wrapAngle(state.ringTarget + KEY_TURN_SPEED * dt);
  }

  function update(dt, onSettle) {
    state.time += dt;
    // Ease the ring toward its target, capped so it can only ever turn slowly.
    let delta = wrapAngle(state.ringTarget - state.ringAngle);
    if (delta > Math.PI) delta -= Math.PI * 2;
    // Ease toward the target first, then cap the speed: the ring follows
    // the hand promptly yet can only ever turn at the gentle ceiling.
    const eased = delta * Math.min(1, RING_EASE * dt);
    const capped = Math.max(-MAX_TURN_SPEED * dt, Math.min(MAX_TURN_SPEED * dt, eased));
    state.ringAngle = wrapAngle(state.ringAngle + capped);
    // The dim glides: about two seconds from one level to the next.
    const target = state.dimLevel;
    state.dimShown += (target - state.dimShown) * Math.min(1, dt * 0.5);
    if (state.phase === 'breath') {
      state.breathElapsed += dt;
      const total = BREATH.cycles * (BREATH.inhaleSeconds + BREATH.exhaleSeconds);
      if (state.breathElapsed >= total) {
        state.phase = 'goodnight';
      }
    }
    checkSettling(onSettle);
  }

  // 0..1 progress through the current breath: grows on the inhale, shrinks
  // on the exhale, so the circle swells and settles with the lungs.
  function breathProgress() {
    const cycle = BREATH.inhaleSeconds + BREATH.exhaleSeconds;
    const within = state.breathElapsed % cycle;
    if (within < BREATH.inhaleSeconds) {
      return { phase: 'in', amount: within / BREATH.inhaleSeconds };
    }
    return {
      phase: 'out',
      amount: 1 - (within - BREATH.inhaleSeconds) / BREATH.exhaleSeconds,
    };
  }

  function breathCycleNumber() {
    const cycle = BREATH.inhaleSeconds + BREATH.exhaleSeconds;
    return Math.min(BREATH.cycles, Math.floor(state.breathElapsed / cycle) + 1);
  }

  // Dim multipliers interpolated between levels, so the sky never steps.
  function dimFactors() {
    const level = Math.max(0, Math.min(state.dimShown, DIM_LEVELS.length - 1));
    const low = Math.floor(level);
    const high = Math.min(low + 1, DIM_LEVELS.length - 1);
    const mix = level - low;
    const blend = (key) =>
      DIM_LEVELS[low][key] + (DIM_LEVELS[high][key] - DIM_LEVELS[low][key]) * mix;
    return { sky: blend('sky'), stars: blend('stars'), moon: blend('moon') };
  }

  // Deterministic staging for screenshots: place the world exactly where a
  // shot needs it, with no animation in between.
  function stageShot(settled, ringAngle, phase) {
    state.settled = CONSTELLATIONS.map((_, i) => i < settled);
    state.dimLevel = settled;
    state.dimShown = settled;
    state.ringAngle = ringAngle;
    state.ringTarget = ringAngle;
    state.phase = phase;
    state.breathElapsed = phase === 'breath' ? BREATH.inhaleSeconds * 0.55 : 0;
    state.time = 0;
  }

  return {
    state,
    settledCount,
    constellationAngles,
    checkSettling,
    turnToward,
    nudgeKeys,
    update,
    breathProgress,
    breathCycleNumber,
    dimFactors,
    stageShot,
    wrapAngle,
  };
}
