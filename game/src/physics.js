// Cherry Blossom Tokyo Street GP — arcade driving physics.
// One file, one job: turn throttle/steer/brake/drift inputs into car motion.
// Wet asphalt: grip is high in a straight line but the rear steps out when
// you steer hard at speed, and the handbrake trades grip for rotation.
import { TRACK_HALF_WIDTH } from './config.js';
import { nearestOnTrack } from './track.js';

const MAX_REVERSE = 170;
const STEER_RATE = 2.9;
const OFF_TRACK_CAP = 250;
const WALL_PUSH = 26;

export function stepCar(car, input, dt, track, skidMarks) {
  const near = nearestOnTrack(track, car.x, car.y);
  car.s = near.s;
  car.offTrack = near.dist > TRACK_HALF_WIDTH;
  const surface = car.offTrack ? 0.45 : 1;
  const topSpeed = (car.offTrack ? Math.min(car.topSpeed, OFF_TRACK_CAP + 120) : car.topSpeed);

  // Throttle / brake / reverse.
  car.braking = false;
  if (input.up) {
    car.speed += car.accel * surface * dt;
  } else if (input.down) {
    if (car.speed > 30) {
      car.speed -= 950 * dt;
      car.braking = true;
    } else {
      car.speed -= 320 * dt;
    }
  } else {
    car.speed -= Math.sign(car.speed) * 130 * dt;
  }
  if (car.speed > topSpeed) car.speed = topSpeed;
  if (car.speed < -MAX_REVERSE) car.speed = -MAX_REVERSE;
  if (!input.up && !input.down && Math.abs(car.speed) < 12) car.speed = 0;

  // Steering: sharper at low speed, lazier at full speed; the handbrake
  // (or a hard flick at speed) breaks the rear loose into a drift.
  const speedRatio = Math.min(1, Math.abs(car.speed) / 320);
  const steerAuthority = 1.15 - speedRatio * 0.55;
  const wantDrift = input.drift && Math.abs(car.speed) > 180;
  car.drifting = wantDrift;
  const turnBoost = car.drifting ? 1.65 : 1;
  const dir = car.speed >= 0 ? 1 : -1;
  car.angle += input.steer * STEER_RATE * steerAuthority * turnBoost * dir * dt * (0.35 + 0.65 * speedRatio);
  if (car.drifting) car.speed -= car.speed * 0.25 * dt;

  // Integrate along the heading, with a sideways slide while drifting.
  const forwardX = Math.cos(car.angle);
  const forwardY = Math.sin(car.angle);
  let vx = forwardX * car.speed;
  let vy = forwardY * car.speed;
  if (car.drifting) {
    const slide = 0.20;
    const sideX = -forwardY;
    const sideY = forwardX;
    const slideDir = Math.sign(input.steer || 1);
    vx += sideX * slideDir * Math.abs(car.speed) * slide;
    vy += sideY * slideDir * Math.abs(car.speed) * slide;
  }
  car.x += vx * dt;
  car.y += vy * dt;

  // Soft walls: the street is walled by buildings, so a car that leaves the
  // asphalt gets pushed back instead of getting lost in the city.
  const after = nearestOnTrack(track, car.x, car.y);
  if (after.dist > TRACK_HALF_WIDTH + 70) {
    const p = track.points[after.index];
    const q = track.points[(after.index + 1) % track.points.length];
    const mx = (p[0] + q[0]) / 2;
    const my = (p[1] + q[1]) / 2;
    const dx = mx - car.x;
    const dy = my - car.y;
    const d = Math.hypot(dx, dy) || 1;
    car.x += (dx / d) * WALL_PUSH * dt * 8;
    car.y += (dy / d) * WALL_PUSH * dt * 8;
    car.speed *= 1 - 1.6 * dt;
  }
  // Off-track rumble: loose grip also scrubs speed on grass and sidewalks.
  if (car.offTrack) car.speed *= 1 - 0.35 * dt;

  // Skid marks from the rear wheels while drifting or braking hard.
  if ((car.drifting || car.braking) && Math.abs(car.speed) > 120) {
    car.skidTimer -= dt;
    if (car.skidTimer <= 0) {
      car.skidTimer = 0.03;
      const bx = car.x - Math.cos(car.angle) * (car.length / 2 - 4);
      const by = car.y - Math.sin(car.angle) * (car.length / 2 - 4);
      const sideX = Math.cos(car.angle + Math.PI / 2);
      const sideY = Math.sin(car.angle + Math.PI / 2);
      for (const s of [-1, 1]) {
        skidMarks.push({
          x: bx + sideX * s * (car.width / 2 - 3),
          y: by + sideY * s * (car.width / 2 - 3),
          angle: car.angle,
          life: 1,
        });
      }
      if (skidMarks.length > 700) skidMarks.splice(0, skidMarks.length - 700);
    }
  }
  for (let i = skidMarks.length - 1; i >= 0; i--) {
    skidMarks[i].life -= dt * 0.08;
    if (skidMarks[i].life <= 0) skidMarks.splice(i, 1);
  }
}
