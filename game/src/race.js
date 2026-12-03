// Cherry Blossom Tokyo Street GP — race state, laps, timing, positions.
// One file, one job: the countdown, the lap counter, the clock, live
// positions and the finish table. Nothing here draws or moves a car.
import { COUNTDOWN_SECONDS, TOTAL_LAPS } from './config.js';
import { startPose } from './track.js';

export function createRace(track, cars) {
  const race = {
    state: 'countdown', // countdown | racing | finished
    countdownT: 0,
    raceTime: 0,
    finishTime: 0,
    cars,
    track,
    lapFlash: 0,
    finishFlash: 0,
    message: '',
    messageT: 0,
  };
  cars.forEach((car, i) => {
    const pose = startPose(track, i);
    car.x = pose.x;
    car.y = pose.y;
    car.angle = pose.angle;
    car.speed = 0;
    car.s = 0;
    car.prevS = track.total - 60 - i * 4;
    car.lap = 1;
    car.progress = -60 - i * 4;
    car.lapStart = 0;
    car.bestLap = 0;
    car.finished = false;
    car.finishTime = 0;
    car.halfPassed = false;
    car.seenStart = false;
  });
  return race;
}

export function startRace(race) {
  race.state = 'racing';
  race.raceTime = 0;
  for (const car of race.cars) {
    car.lapStart = 0;
    car.lap = 1;
    car.bestLap = 0;
    car.finished = false;
    car.finishTime = 0;
    car.halfPassed = false;
    car.seenStart = false;
  }
}

// Advance lap bookkeeping for one car after physics moved it.
export function updateCarLap(race, car) {
  const total = race.track.total;
  if (car.finished) return;
  // seenStart arms the lap logic only once the car has actually rolled over
  // the start line going forward — the grid sits just behind it, where the
  // raw distance-along-track reads near the end of the lap.
  if (car.s < total * 0.25) car.seenStart = true;
  if (car.seenStart && car.s > total * 0.5) car.halfPassed = true;
  // Crossed the line: was near the end of the lap, now near the start.
  if (car.prevS > total * 0.9 && car.s < total * 0.1 && car.halfPassed) {
    const lapTime = race.raceTime - car.lapStart;
    if (lapTime > 5) {
      if (car.bestLap === 0 || lapTime < car.bestLap) car.bestLap = lapTime;
      car.lapStart = race.raceTime;
      car.halfPassed = false;
      car.seenStart = false;
      car.lap += 1;
      if (car.slot === 0) {
        race.lapFlash = 1.2;
        race.message = car.lap > TOTAL_LAPS ? 'FINISH!' : 'LAP ' + car.lap + ' / ' + TOTAL_LAPS;
        race.messageT = 1.6;
      }
      if (car.lap > TOTAL_LAPS) {
        car.finished = true;
        car.finishTime = race.raceTime;
        if (car.slot === 0) {
          race.state = 'finished';
          race.finishTime = race.raceTime;
          race.finishFlash = 2;
        }
      }
    }
  }
  car.prevS = car.s;
  // Behind the line on lap 1 the distance reads near the lap's end; count it
  // as negative so the grid does not look like a finished lap.
  const effS = car.lap === 1 && !car.seenStart && car.s > total * 0.5 ? car.s - total : car.s;
  car.progress = (car.lap - 1) * total + effS;
}

export function updatePositions(race) {
  const order = [...race.cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  order.forEach((car, i) => { car.position = i + 1; });
  return order;
}

export function updateRace(race, dt) {
  if (race.state === 'countdown') {
    race.countdownT += dt;
    if (race.countdownT >= COUNTDOWN_SECONDS) startRace(race);
  } else if (race.state === 'racing') {
    race.raceTime += dt;
    for (const car of race.cars) updateCarLap(race, car);
    updatePositions(race);
  }
  if (race.lapFlash > 0) race.lapFlash -= dt;
  if (race.finishFlash > 0) race.finishFlash -= dt;
  if (race.messageT > 0) race.messageT -= dt;
}

// Countdown display: 3, 2, 1, then GO! for a beat.
export function countdownLabel(race) {
  const t = race.countdownT;
  if (race.state !== 'countdown') return race.state === 'racing' && race.raceTime < 0.9 ? 'GO!' : '';
  const step = COUNTDOWN_SECONDS / 3;
  if (t < step) return '3';
  if (t < step * 2) return '2';
  return '1';
}
