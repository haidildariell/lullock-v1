// Lullock — shots.js
// One job: deterministic staging for screenshots. A URL like
// ?shot=start&seed=1 places the world exactly where the shot needs it —
// bright opening, one constellation settled and dimmer, or the breathing
// cue — so every screenshot is a real render of the same code, staged.

import { SHOT_STAGES } from './config.js';

export function readShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number.parseInt(params.get('seed') || '1', 10);
  return {
    shot: shot && SHOT_STAGES[shot] ? shot : null,
    seed: Number.isFinite(seed) ? seed : 1,
  };
}

export function applyShotStage(world, shot) {
  if (!shot) return false;
  const stage = SHOT_STAGES[shot];
  world.stageShot(stage.settled, stage.ringAngle, stage.phase);
  return true;
}
