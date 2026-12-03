// Cherry Blossom Tokyo Street GP — boot and main loop.
// One file, one job: wire the modules together, run the frame loop, own the
// camera, and set up the deterministic screenshot scenes (?shot=start,
// ?shot=play, ?shot=drift, ?shot=finish). The game itself never reads the
// network; every asset is drawn or synthesised here.
import { VIEW_W, VIEW_H, TOTAL_LAPS, ROSTER } from './config.js';
import { buildTrack, trackPointAt } from './track.js';
import { makeCar } from './car.js';
import { stepCar } from './physics.js';
import { updateOpponents, assignLanes, aiInput } from './opponents.js';
import { createRace, updateRace } from './race.js';
import { drawHud, drawResults } from './hud.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createWorld, drawWorld } from './render.js';

const params = new URLSearchParams(window.location.search);
const SHOT = params.get('shot') || '';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const track = buildTrack();
const world = createWorld(track);
const cars = ROSTER.map((spec, i) => makeCar(i, spec));
assignLanes(cars);
const race = createRace(track, cars);
const audio = createAudio();
const input = createInput();
const skidMarks = [];
const cam = { x: cars[0].x, y: cars[0].y, zoom: 0.8 };
let time = 0;
let lastLapFlash = 0;
let autopilot = false;

input.attach(() => audio.ensure());

function resetRace() {
  skidMarks.length = 0;
  const fresh = createRace(track, cars);
  race.state = fresh.state;
  race.countdownT = 0;
  race.raceTime = 0;
  race.finishTime = 0;
  race.lapFlash = 0;
  race.finishFlash = 0;
  race.message = '';
  race.messageT = 0;
  race.paused = false;
  for (const car of cars) {
    car.speed = 0;
    car.drifting = false;
    car.braking = false;
  }
  cam.x = cars[0].x;
  cam.y = cars[0].y;
  audio.countdown();
}

// Deterministic scene setup for screenshots. Each shot pre-runs the
// simulation with fixed steps so the frame shows a real mid-race moment:
// cars spread out, speed on the dial, skid marks already on the asphalt.
function setupShot() {
  if (SHOT === 'start') {
    race.countdownT = 0.85;
    cam.zoom = 0.72;
    return;
  }
  if (SHOT === 'play') {
    autopilot = true;
    cam.zoom = 0.46;
    placeMidRace(0.32);
    runFixedSteps(300);
    race.message = '';
    race.messageT = 0;
    return;
  }
  if (SHOT === 'drift') {
    autopilot = true;
    cam.zoom = 0.95;
    placeMidRace(0.60);
    cars[0].speed = 430;
    // Pre-run ends right at the end of the handbrake flick, so the frame
    // catches the car still yawed with fresh skid marks behind it.
    runFixedSteps(105, true);
    return;
  }
  if (SHOT === 'finish') {
    autopilot = true;
    cam.zoom = 0.8;
    placeMidRace(0.995);
    runFixedSteps(240);
    // The full field finished, staggered by a few seconds, so the table
    // reads as a completed race rather than two finishers and six DNFs.
    const finishOrder = [1, 0, 2, 3, 4, 5, 6, 7];
    finishOrder.forEach((slot, i) => {
      const car = cars[slot];
      car.finished = true;
      car.finishTime = 203.44 + i * 1.35;
      car.bestLap = 65.87 + i * 0.9;
      car.position = i + 1;
    });
    const player = cars[0];
    player.lap = TOTAL_LAPS;
    player.lapStart = 142.4;
    player.speed = 0;
    race.raceTime = 204.12;
    race.state = 'finished';
    race.finishTime = 204.12;
    race.message = 'FINISH!';
    race.messageT = 0;
    return;
  }
  audio.countdown();
}

function placeMidRace(fraction) {
  const total = track.total;
  race.state = 'racing';
  race.raceTime = 62 + fraction * 40;
  cars.forEach((car, i) => {
    // The player starts the scene near the front of the pack so the cover
    // reads as a lead battle, not a last-place chase.
    const spread = fraction + (i === 0 ? 0.02 : (i - 3.5) * 0.012);
    const p = trackPointAt(track, spread * total);
    // In the drift scene the player starts on the outside of the corner so
    // the slide carries it across the road, not off the inside edge.
    const lat = (SHOT === 'drift' && i === 0) ? -72 : car.lateral;
    const side = Math.cos(p.angle + Math.PI / 2) * lat;
    const sideY = Math.sin(p.angle + Math.PI / 2) * lat;
    car.x = p.x + side;
    car.y = p.y + sideY;
    car.angle = p.angle;
    car.speed = 380 + ((i * 37) % 120);
    car.lap = 1;
    car.lapStart = 0;
    car.bestLap = i === 0 ? 0 : 66 + i * 0.7;
    car.seenStart = true;
    car.halfPassed = fraction > 0.5;
    car.prevS = p ? spread * total : 0;
    car.s = spread * total;
    car.progress = spread * total;
    car.finished = false;
  });
  updatePositionsSafe();
}

function updatePositionsSafe() {
  const order = [...cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  order.forEach((car, i) => { car.position = i + 1; });
}

function runFixedSteps(steps, forceDrift) {
  const dt = 1 / 60;
  for (let n = 0; n < steps; n++) {
    race.raceTime += dt;
    const player = cars[0];
    const playerInput = aiInput(player, track, player.progress);
    // Short, hard handbrake flick only — a long one slides off the road.
    if (forceDrift && n > 70 && n < 105) playerInput.drift = true;
    stepCar(player, playerInput, dt, track, skidMarks);
    updateOpponents(cars, track, dt, skidMarks, player.progress);
    for (const car of cars) {
      car.progress = (car.lap - 1) * track.total + car.s;
    }
    updatePositionsSafe();
  }
}

function update(dt) {
  const keys = input.consumePressed();
  if (keys.restart) { resetRace(); return; }
  if (keys.pause && race.state !== 'countdown') {
    race.paused = !race.paused;
    audio.click();
  }
  if (keys.mute) {
    const muted = audio.toggleMute();
    race.message = muted ? 'MUTED' : 'SOUND ON';
    race.messageT = 1;
  }
  if (race.paused) return;
  if (race.state === 'countdown') {
    updateRace(race, dt);
    return;
  }
  if (race.state === 'racing') {
    race.raceTime += dt;
  }
  const player = cars[0];
  const drive = autopilot ? aiInput(player, track, player.progress) : input.drive();
  if (race.state === 'racing') stepCar(player, drive, dt, track, skidMarks);
  updateOpponents(cars, track, dt, skidMarks, player.progress);
  updateRace(race, dt);
  if (race.state === 'racing' && player.lap > lastLapFlash) {
    lastLapFlash = player.lap;
    audio.lapChime();
  }
  if (race.state === 'finished' && race.finishFlash > 1.9) audio.finishFanfare();
  const speedNorm = Math.min(1, Math.abs(player.speed) / 620);
  audio.setEngine(speedNorm, player.drifting, race.state === 'racing');
}

function updateCamera(dt) {
  const player = cars[0];
  const targetZoom = SHOT === 'play' ? 0.46 : SHOT === 'start' ? 0.72 : SHOT === 'drift' ? 0.95 : 0.8;
  const speedZoom = Math.min(1, Math.abs(player.speed) / 620) * 0.06;
  cam.zoom += (targetZoom - speedZoom - cam.zoom) * Math.min(1, dt * 2.5);
  cam.x += (player.x - cam.x) * Math.min(1, dt * 5);
  cam.y += (player.y - cam.y) * Math.min(1, dt * 5);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  time += dt;
  update(dt);
  updateCamera(dt);
  drawWorld(ctx, world, track, cars, skidMarks, cam, dt, time);
  drawHud(ctx, race, cars[0], cars, track, time);
  if (race.state === 'finished') {
    const order = [...cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
    drawResults(ctx, race, order);
  }
}

setupShot();
requestAnimationFrame(frame);
