// Lullock — main.js
// One job: start the night and keep it turning. It wires the world, the
// renderer, the input and the sound together, runs the frame loop, and
// stages a screenshot when the URL asks for one.

import { createNightAudio } from './audio.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { applyShotStage, readShotParams } from './shots.js';
import { createWorld } from './world.js';

const canvas = document.getElementById('sky');
const params = readShotParams();
const world = createWorld(params.seed);
const audio = createNightAudio();
const renderer = createRenderer(canvas);
const input = createInput(canvas, world, audio);

// A staged shot freezes the world where the screenshot needs it; a normal
// visit starts at the bright opening and waits for the player's hand.
const staged = applyShotStage(world, params.shot);
if (staged) {
  renderer.draw(world);
  window.__lullockReady = true;
} else {
  let lastTime = performance.now();
  let lastDimLevel = 0;

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    input.update(dt);
    world.update(dt, (settledIndex, settledCount) => {
      // Each settled constellation dims the sky and quiets the hum, and
      // rings one soft chime — the only sounds the night ever makes.
      audio.setDimLevel(settledCount);
      audio.chime();
    });
    if (world.state.dimLevel !== lastDimLevel) {
      audio.setDimLevel(world.state.dimLevel);
      lastDimLevel = world.state.dimLevel;
    }
    renderer.draw(world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
