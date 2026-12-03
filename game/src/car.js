// Cherry Blossom Tokyo Street GP — the car entity and its top-down drawing.
// One file, one job: what a car is, and how it looks from above. Silhouettes
// differ per roster entry (length, width, wing, stripe) so the field reads
// apart even when the screenshot is shrunk.
import { ROSTER } from './config.js';

export function makeCar(slot, spec) {
  const roster = spec || ROSTER[slot];
  return {
    slot,
    name: roster.name,
    color: roster.color,
    accent: roster.accent,
    length: roster.length,
    width: roster.width,
    spoiler: roster.spoiler,
    stripe: roster.stripe,
    topSpeed: roster.topSpeed,
    accel: roster.accel,
    x: 0, y: 0, angle: 0,
    speed: 0,
    s: 0,
    lap: 1,
    progress: 0,
    position: slot + 1,
    lateral: 0,
    drifting: false,
    offTrack: false,
    finished: false,
    finishTime: 0,
    bestLap: 0,
    lapStart: 0,
    halfPassed: false,
    prevS: 0,
    ai: slot !== 0,
    targetSpeed: 0,
    skidTimer: 0,
  };
}

// Draw one car, nose pointing along +x before rotation. Headlights glow at
// night; the player also gets a white outline ring so the eye finds them.
export function drawCar(ctx, car, isPlayer, time) {
  const L = car.length;
  const W = car.width;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  // Body.
  ctx.fillStyle = car.color;
  roundRect(ctx, -L / 2, -W / 2, L, W, 7);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  // Nose shading + stripe.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, L / 2 - 10, -W / 2 + 2, 8, W - 4, 4);
  ctx.fill();
  if (car.stripe) {
    ctx.fillStyle = car.accent;
    ctx.fillRect(-L / 2 + 4, -2.5, L - 8, 5);
  }
  // Windshield and roof.
  ctx.fillStyle = 'rgba(10, 16, 30, 0.88)';
  roundRect(ctx, L * 0.08, -W / 2 + 3, L * 0.22, W - 6, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  roundRect(ctx, -L * 0.28, -W / 2 + 4, L * 0.26, W - 8, 4);
  ctx.fill();
  // Rear wing.
  if (car.spoiler) {
    ctx.fillStyle = '#14181f';
    ctx.fillRect(-L / 2 - 5, -W / 2 - 2, 6, W + 4);
    ctx.fillStyle = car.accent;
    ctx.fillRect(-L / 2 - 5, -W / 2 - 2, 2, W + 4);
  }
  // Headlight beams (two warm dots + a soft cone ahead).
  const beam = ctx.createRadialGradient(L / 2, 0, 2, L / 2, 0, 90);
  beam.addColorStop(0, 'rgba(255, 240, 180, 0.28)');
  beam.addColorStop(1, 'rgba(255, 240, 180, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(L / 2, -W / 2 + 3);
  ctx.lineTo(L / 2 + 90, -26);
  ctx.lineTo(L / 2 + 90, 26);
  ctx.lineTo(L / 2, W / 2 - 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff6c8';
  ctx.beginPath();
  ctx.arc(L / 2 - 1, -W / 2 + 4, 2.6, 0, Math.PI * 2);
  ctx.arc(L / 2 - 1, W / 2 - 4, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Brake lights flare while the car slows hard.
  if (car.braking) {
    ctx.fillStyle = 'rgba(255, 40, 50, 0.9)';
    ctx.fillRect(-L / 2 - 1, -W / 2 + 3, 3, 5);
    ctx.fillRect(-L / 2 - 1, W / 2 - 8, 3, 5);
  }
  // Drift smoke puffs trail from the rear wheels while sliding.
  if (car.drifting) {
    ctx.fillStyle = 'rgba(220, 225, 235, 0.35)';
    ctx.beginPath();
    ctx.arc(-L / 2 + 2, -W / 2 - 2, 5, 0, Math.PI * 2);
    ctx.arc(-L / 2 + 2, W / 2 + 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (isPlayer) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(car.x, car.y, Math.max(L, W) * 0.72 + 4 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
