// Lullock — render.js
// One job: paint the night on the canvas. Every frame draws the sky, the
// stars, the moon, the ring with its motes and ghost patterns, the quiet
// words at the edges, and — at the end — the breathing circle. Nothing here
// changes state; it only shows what world.js already decided.

import { BREATH, CONSTELLATIONS, PALETTE, SKY } from './config.js';

function hexToRgb(hex) {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mixColor(hexA, hexB, amount) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const mixed = a.map((channel, i) => Math.round(channel + (b[i] - channel) * amount));
  return `rgb(${mixed[0]}, ${mixed[1]}, ${mixed[2]})`;
}

function shade(hex, factor) {
  const [r, g, b] = hexToRgb(hex);
  return `rgb(${Math.round(r * factor)}, ${Math.round(g * factor)}, ${Math.round(b * factor)})`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = SKY.width;
  canvas.height = SKY.height;

  function drawSky(dim) {
    // dim.sky is 1.0 at the bright opening and ~0.5 at the sleepy end, so the
    // palette index runs the other way: 0 is bright, 3 is darkest.
    const level = Math.max(0, Math.min(3, Math.round((1 - dim.sky) * 3)));
    const top = PALETTE.skyTop[Math.max(0, Math.min(3, level))];
    const bottom = PALETTE.skyBottom[Math.max(0, Math.min(3, level))];
    const gradient = ctx.createLinearGradient(0, 0, 0, SKY.height);
    gradient.addColorStop(0, shade(top, 0.55 + 0.45 * dim.sky));
    gradient.addColorStop(1, shade(bottom, 0.55 + 0.45 * dim.sky));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, SKY.width, SKY.height);
  }

  function drawStars(world, dim) {
    for (const star of world.state.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(world.state.time * star.twinkleSpeed + star.twinklePhase);
      ctx.globalAlpha = 0.25 + 0.55 * twinkle * dim.stars;
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMoon(dim) {
    const x = SKY.width - 150;
    const y = 78;
    ctx.globalAlpha = 0.9 * dim.moon;
    const glow = ctx.createRadialGradient(x, y, 8, x, y, 64);
    glow.addColorStop(0, 'rgba(242, 234, 216, 0.35)');
    glow.addColorStop(1, 'rgba(242, 234, 216, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawGhostPattern(world) {
    ctx.save();
    ctx.strokeStyle = PALETTE.ghost;
    ctx.fillStyle = PALETTE.ghost;
    for (let i = 0; i < CONSTELLATIONS.length; i++) {
      if (world.state.settled[i]) continue;
      const ghost = CONSTELLATIONS[i].ghost;
      ctx.globalAlpha = 0.5;
      ctx.setLineDash([3, 7]);
      ctx.beginPath();
      ghost.forEach((angle, j) => {
        const x = SKY.ringX + Math.cos(angle) * SKY.ringRadius;
        const y = SKY.ringY + Math.sin(angle) * SKY.ringRadius;
        if (j === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
      for (const angle of ghost) {
        const x = SKY.ringX + Math.cos(angle) * SKY.ringRadius;
        const y = SKY.ringY + Math.sin(angle) * SKY.ringRadius;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function glowDot(x, y, radius, color, alpha) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 3);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = Math.min(1, alpha + 0.25);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawMotes(world, dim) {
    // The ring itself: one thin, quiet circle.
    ctx.save();
    ctx.globalAlpha = 0.55 * dim.stars;
    ctx.strokeStyle = PALETTE.ring;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(SKY.ringX, SKY.ringY, SKY.ringRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Settled constellations: joined by a faint line, glowing where they rest.
    for (let i = 0; i < CONSTELLATIONS.length; i++) {
      if (!world.state.settled[i]) continue;
      const ghost = CONSTELLATIONS[i].ghost;
      ctx.save();
      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = PALETTE.settled;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ghost.forEach((angle, j) => {
        const x = SKY.ringX + Math.cos(angle) * SKY.ringRadius;
        const y = SKY.ringY + Math.sin(angle) * SKY.ringRadius;
        if (j === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
      for (const angle of ghost) {
        const x = SKY.ringX + Math.cos(angle) * SKY.ringRadius;
        const y = SKY.ringY + Math.sin(angle) * SKY.ringRadius;
        glowDot(x, y, 5, PALETTE.settled, 0.95);
      }
    }

    // Unsettled constellation motes ride the ring; ambient motes drift free.
    const time = world.state.time;
    for (let i = 0; i < CONSTELLATIONS.length; i++) {
      if (world.state.settled[i]) continue;
      for (const offset of CONSTELLATIONS[i].motes) {
        const angle = world.state.ringAngle + offset;
        const wobble = Math.sin(time * 0.8 + offset * 5) * 4;
        const x = SKY.ringX + Math.cos(angle) * (SKY.ringRadius + wobble);
        const y = SKY.ringY + Math.sin(angle) * (SKY.ringRadius + wobble);
        glowDot(x, y, 4.5, PALETTE.mote, 0.9);
      }
    }
    for (const mote of world.state.ambientMotes) {
      const angle = mote.angle + Math.sin(time * mote.driftSpeed + mote.driftPhase) * 0.12;
      const radius = mote.radius + Math.sin(time * 0.4 + mote.driftPhase) * 6;
      const x = SKY.ringX + Math.cos(angle) * radius;
      const y = SKY.ringY + Math.sin(angle) * radius;
      glowDot(x, y, 2.5, PALETTE.mote, 0.45 * dim.stars);
    }
  }

  function drawWords(world, dim) {
    ctx.save();
    ctx.fillStyle = PALETTE.text;
    ctx.globalAlpha = 0.92;
    ctx.font = '300 30px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'left';
    ctx.fillText('Lullock', 36, 52);
    ctx.globalAlpha = 0.75;
    ctx.font = 'italic 300 16px Georgia, "Times New Roman", serif';
    ctx.fillText('the bedtime puzzle that dims you to sleep', 36, 78);

    ctx.textAlign = 'center';
    ctx.globalAlpha = 0.8;
    ctx.font = '300 15px Georgia, "Times New Roman", serif';
    if (world.state.phase === 'play') {
      const remaining = CONSTELLATIONS.length - world.settledCount();
      ctx.fillText(
        remaining === 3
          ? 'drag the ring slowly — settle the three shapes into their faint outlines'
          : `${remaining} shape${remaining === 1 ? '' : 's'} still waiting in the dark`,
        SKY.width / 2,
        SKY.height - 24,
      );
    }
    // Three small dots track the constellations: hollow while waiting, full
    // and green-gold once settled. No numbers, no score — just quiet proof.
    // They stay off the breathing cue's caption, which sits on the same line.
    if (world.state.phase !== 'breath') {
      for (let i = 0; i < CONSTELLATIONS.length; i++) {
      const x = SKY.width / 2 - 24 + i * 24;
      const y = SKY.height - 52;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      if (world.state.settled[i]) {
        ctx.fillStyle = PALETTE.settled;
        ctx.fill();
      } else {
        ctx.strokeStyle = PALETTE.textDim;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      }
    }
    ctx.restore();
  }

  function drawBreath(world) {
    const progress = world.breathProgress();
    const cycle = world.breathCycleNumber();
    const radius = 46 + progress.amount * 62;
    const cx = SKY.width / 2;
    const cy = SKY.height / 2 - 8;
    ctx.save();
    // The dim sky stays behind the breath so the cue feels like night, too.
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = PALETTE.settled;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = PALETTE.settled;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.font = '300 26px Georgia, "Times New Roman", serif';
    ctx.fillText(progress.phase === 'in' ? 'breathe in…' : 'breathe out…', cx, cy + 8);
    ctx.globalAlpha = 0.75;
    ctx.font = 'italic 300 15px Georgia, "Times New Roman", serif';
    ctx.fillText(`slow breath ${cycle} of ${BREATH.cycles} — in for four, out for six`, cx, SKY.height - 52);
    ctx.restore();
  }

  // A soft vignette: the edges of the night fall away a little, so the eye
  // rests on the ring. It deepens with the dim, never in one jump.
  function drawVignette(dim) {
    const gradient = ctx.createRadialGradient(
      SKY.width / 2, SKY.height / 2, SKY.height * 0.35,
      SKY.width / 2, SKY.height / 2, SKY.width * 0.62,
    );
    gradient.addColorStop(0, 'rgba(8, 8, 20, 0)');
    gradient.addColorStop(1, `rgba(8, 8, 20, ${0.22 + (1 - dim.sky) * 0.25})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, SKY.width, SKY.height);
  }

  function drawGoodnight() {
    ctx.save();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.globalAlpha = 0.95;
    ctx.font = '300 44px Georgia, "Times New Roman", serif';
    ctx.fillText('goodnight', SKY.width / 2, SKY.height / 2 - 10);
    ctx.globalAlpha = 0.7;
    ctx.font = 'italic 300 17px Georgia, "Times New Roman", serif';
    ctx.fillText('the moths are asleep. so are you, almost.', SKY.width / 2, SKY.height / 2 + 26);
    ctx.globalAlpha = 0.6;
    ctx.font = '300 14px Georgia, "Times New Roman", serif';
    ctx.fillText('click or press Enter to drift again', SKY.width / 2, SKY.height - 52);
    ctx.restore();
  }

  function draw(world) {
    const dim = world.dimFactors();
    drawSky(dim);
    drawStars(world, dim);
    drawMoon(dim);
    if (world.state.phase === 'breath') {
      drawBreath(world);
      drawWords(world, dim);
      drawVignette(dim);
      return;
    }
    if (world.state.phase === 'goodnight') {
      drawGoodnight();
      return;
    }
    drawGhostPattern(world);
    drawMotes(world, dim);
    drawWords(world, dim);
    drawVignette(dim);
  }

  return { draw };
}
