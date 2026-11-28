// Lullock — input.js
// One job: turn the player's hand into ring movement. Dragging the sky
// turns the ring toward the pointer; the arrow keys turn it a little at a
// time. Both are slow by construction — there is no fast input in this game.

import { SKY } from './config.js';

export function createInput(canvas, world, audio) {
  let dragging = false;
  let lastPointerAngle = 0;
  const keys = { left: false, right: false };

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * SKY.width;
    const y = ((event.clientY - rect.top) / rect.height) * SKY.height;
    return Math.atan2(y - SKY.ringY, x - SKY.ringX);
  }

  function wakeAudio() {
    audio.ensureStarted();
  }

  canvas.addEventListener('pointerdown', (event) => {
    wakeAudio();
    dragging = true;
    lastPointerAngle = pointerAngle(event);
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const angle = pointerAngle(event);
    // Turn the ring by the pointer's own sweep, so the sky follows the hand.
    let delta = angle - lastPointerAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    world.turnToward(world.state.ringTarget + delta);
    lastPointerAngle = angle;
  });

  function endDrag() {
    dragging = false;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    wakeAudio();
    if (event.key === 'ArrowLeft') {
      keys.left = true;
      event.preventDefault();
    }
    if (event.key === 'ArrowRight') {
      keys.right = true;
      event.preventDefault();
    }
    // A fresh session after goodnight: any key drifts the sky back open.
    if (event.key === 'Enter' && world.state.phase === 'goodnight') {
      world.state.settled = world.state.settled.map(() => false);
      world.state.dimLevel = 0;
      world.state.phase = 'play';
      world.state.breathElapsed = 0;
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowLeft') keys.left = false;
    if (event.key === 'ArrowRight') keys.right = false;
  });

  canvas.addEventListener('click', () => {
    if (world.state.phase === 'goodnight') {
      world.state.settled = world.state.settled.map(() => false);
      world.state.dimLevel = 0;
      world.state.phase = 'play';
      world.state.breathElapsed = 0;
    }
  });

  // Called every frame so held keys keep turning the ring gently.
  function update(dt) {
    world.nudgeKeys(keys.left, keys.right, dt);
  }

  return { update };
}
