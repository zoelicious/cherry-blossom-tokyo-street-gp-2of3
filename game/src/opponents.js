// Cherry Blossom Tokyo Street GP — rival AI drivers.
// One file, one job: turn each AI car into throttle/steer inputs. A rival
// chases a point ahead on the racing line with its own lateral offset, and
// brakes early when the road ahead bends — the corners reward the same
// early braking the player needs, so the field stays close for whole laps.
import { curvatureAhead, trackPointAt } from './track.js';
import { stepCar } from './physics.js';

function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// One AI decision: where to aim, how fast to go there.
export function aiInput(car, track, playerProgress) {
  const lookAhead = 150 + Math.abs(car.speed) * 0.42;
  const ahead = trackPointAt(track, car.s + lookAhead);
  const sideX = Math.cos(ahead.angle + Math.PI / 2);
  const sideY = Math.sin(ahead.angle + Math.PI / 2);
  const tx = ahead.x + sideX * car.lateral;
  const ty = ahead.y + sideY * car.lateral;
  const wantAngle = Math.atan2(ty - car.y, tx - car.x);
  const diff = angleDiff(car.angle, wantAngle);
  const steer = Math.max(-1, Math.min(1, diff * 2.4));

  // Corner speed: read the bend ahead and slow down before it, not in it.
  const bend = curvatureAhead(track, car.s, lookAhead);
  let cornerSpeed = car.topSpeed;
  if (bend > 0.55) cornerSpeed = 265;
  else if (bend > 0.35) cornerSpeed = 360;
  else if (bend > 0.18) cornerSpeed = 460;
  // Gentle rubber-banding keeps the pack together without teleporting.
  const gap = playerProgress - car.progress;
  if (gap > 900) cornerSpeed *= 1.06;
  else if (gap < -900) cornerSpeed *= 0.94;
  // A rival that has spun wide off the asphalt crawls back to the line.
  if (car.offTrack) cornerSpeed = Math.min(cornerSpeed, 300);
  car.targetSpeed = cornerSpeed;

  const up = car.speed < cornerSpeed;
  const down = car.speed > cornerSpeed + 40;
  // A rival only slides when it is properly sideways into a fast corner
  // and still on the asphalt — never while recovering off the road.
  const drift = Math.abs(diff) > 0.7 && Math.abs(car.speed) > 420 && !car.offTrack;
  return { up, down, steer, drift };
}

export function updateOpponents(cars, track, dt, skidMarks, playerProgress) {
  for (const car of cars) {
    if (!car.ai || car.finished) continue;
    const input = aiInput(car, track, playerProgress);
    stepCar(car, input, dt, track, skidMarks);
  }
}

// Give each rival its own racing line so they do not stack on one another.
export function assignLanes(cars) {
  const lanes = [-58, -30, 0, 28, 56, -44, 14, 44];
  cars.forEach((car, i) => {
    car.lateral = lanes[i % lanes.length];
  });
}
