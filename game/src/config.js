// Lullock — config.js
// One job: every tunable number of the night sky lives here, so the rest of
// the game reads intent instead of magic numbers.

export const SKY = {
  width: 1280,
  height: 480,
  // Centre and radius of the slow ring the player turns.
  ringX: 640,
  ringY: 245,
  ringRadius: 150,
  // Motes drift a little off the ring so the sky feels alive, never mechanical.
  moteWander: 14,
};

// Soft, low-contrast night palette. Text stays readable even at the dimmest
// level because the dim never drops below the floor in DIM_LEVELS.
export const PALETTE = {
  skyTop: ['#2c355e', '#232c52', '#1a2142', '#12172f'],
  skyBottom: ['#4a4468', '#3c3858', '#2c2947', '#1d1a33'],
  star: '#d9d4ee',
  moon: '#f2ead8',
  ring: '#8f88b8',
  ghost: '#6f6a94',
  mote: '#ffe9a8',
  settled: '#cfe8c9',
  text: '#e6e1f2',
  textDim: '#b9b3d4',
};

// How dark and how quiet the night gets after each settled constellation.
// Level 0 is the bright opening, level 3 the almost-asleep end. The steps
// are small on purpose: nothing ever jumps.
export const DIM_LEVELS = [
  { sky: 1.0, stars: 1.0, moon: 1.0, audio: 1.0 },
  { sky: 0.82, stars: 0.9, moon: 0.88, audio: 0.7 },
  { sky: 0.64, stars: 0.78, moon: 0.72, audio: 0.45 },
  { sky: 0.48, stars: 0.62, moon: 0.55, audio: 0.22 },
];

// Each constellation is three motes that belong together. `motes` are the
// angles of those motes on the ring (radians, measured from the ring's own
// zero); `ghost` is where the faint pattern waits in the sky, as absolute
// angles around the ring centre. Turning the ring until a constellation's
// motes sit on its ghost settles it — the motes then stay put and glow.
export const CONSTELLATIONS = [
  {
    name: 'Moth',
    motes: [0.35, 0.95, 1.55],
    ghost: [2.45, 3.05, 3.65],
    hint: 'a small moth, wings half open',
  },
  {
    name: 'Lantern',
    motes: [2.1, 2.7, 3.3],
    ghost: [4.5, 5.1, 5.7],
    hint: 'a paper lantern, lit from inside',
  },
  {
    name: 'Cradle',
    motes: [3.9, 4.5, 5.1],
    ghost: [0.55, 1.15, 1.75],
    hint: 'a cradle rocking, slow and low',
  },
];

// How close a mote must sit to its ghost dot (radians) to count as aligned.
export const ALIGN_TOLERANCE = 0.16;

// The ring never spins fast: drags and keys are both clamped to this gentle
// ceiling, so the puzzle can only ever be turned slowly.
export const MAX_TURN_SPEED = 0.55; // radians per second
export const KEY_TURN_SPEED = 0.32; // radians per second while a key is held
export const RING_EASE = 4.5; // how softly the ring follows the player's hand

// The closing breathing cue: inhale 4 s, exhale 6 s, three slow cycles.
export const BREATH = {
  inhaleSeconds: 4,
  exhaleSeconds: 6,
  cycles: 3,
};

// Ambient motes that belong to no constellation: pure sky life.
export const AMBIENT_MOTE_COUNT = 15;
export const STAR_COUNT = 90;

// Deterministic staging for screenshots: ?shot=start|play|end&seed=1
export const SHOT_STAGES = {
  start: { settled: 0, ringAngle: 0.0, phase: 'play' },
  play: { settled: 1, ringAngle: 2.1, phase: 'play' },
  end: { settled: 3, ringAngle: 0.0, phase: 'breath' },
};
