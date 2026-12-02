// SENJA SPRINT — car.js
// One car, player or rival: arcade physics on a flat plane. A car has a
// position, a heading and a forward speed. Steering only bites while the car
// is moving, and it bites less at a standstill and more mid-corner; going
// off the asphalt caps the speed hard and shakes the car.

import { TRACK_HALF_WIDTH } from './config.js';
import { lateralOffset } from './track.js';

export function makeCar(def, x, y, angle) {
  return {
    name: def.name,
    color: def.color,
    trim: def.trim,
    x, y,
    angle,
    speed: 0,
    topSpeed: def.topSpeed,
    accel: def.accel,
    corner: def.corner ?? 1,
    offTrack: false,
    boostTimer: 0,
    shake: 0,
    // Race bookkeeping, filled in by main.js.
    lap: 1,
    sampleIndex: 0,
    prevIndex: 0,
    checkpointsSeen: 0,
    progress: 0,
    lapStart: 0,
    lastLapMs: 0,
    bestLapMs: 0,
    totalMs: 0,
    finished: false,
    finishMs: 0,
  };
}

// steer: -1 (left) .. 1 (right). throttle: 0..1, brake: 0..1.
// dt in seconds. Returns nothing; mutates the car.
export function stepCar(car, track, steer, throttle, brake, dt, steerRate) {
  const near = lateralOffset(track, car.x, car.y);
  car.offTrack = near.dist > TRACK_HALF_WIDTH;
  car.sampleIndex = near.index;

  const speedAbs = Math.abs(car.speed);
  const speedFactor = Math.min(speedAbs / 220, 1);
  const direction = car.speed >= 0 ? 1 : -1;
  // Hard turns at speed bleed a little grip: a touch of drift.
  const drift = speedAbs > 380 ? 0.82 : 1;
  car.angle += steer * steerRate * car.corner * speedFactor * direction * drift * dt;

  const cap = car.boostTimer > 0
    ? 720
    : car.offTrack ? 165 : car.topSpeed;
  if (car.boostTimer > 0) car.boostTimer -= dt;

  if (throttle > 0) {
    const pull = car.accel * (car.offTrack ? 0.45 : 1) * throttle;
    car.speed += pull * dt;
  }
  if (brake > 0) {
    if (car.speed > 5) car.speed -= 700 * brake * dt;
    else car.speed -= 260 * brake * dt; // reverse
  }
  // Rolling drag, stronger off the asphalt.
  car.speed -= car.speed * (car.offTrack ? 0.9 : 0.22) * dt;
  if (car.speed > cap) car.speed = Math.max(cap, car.speed - 900 * dt);
  if (car.speed < -170) car.speed = -170;
  if (Math.abs(car.speed) < 4 && throttle === 0 && brake === 0) car.speed = 0;

  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;

  // Track-edge walls: bounce the car back in instead of letting it beach.
  if (car.offTrack && near.dist > TRACK_HALF_WIDTH + 46) {
    const s = track.samples[near.index];
    const nx = (s.x - car.x) / near.dist;
    const ny = (s.y - car.y) / near.dist;
    car.x = s.x + nx * (TRACK_HALF_WIDTH + 44);
    car.y = s.y + ny * (TRACK_HALF_WIDTH + 44);
    car.speed *= 0.55;
    car.shake = 0.35;
  }
  if (car.shake > 0) car.shake = Math.max(0, car.shake - dt);

  // Boost pads: a burst when the car rolls over one on the asphalt.
  if (!car.offTrack && car.boostTimer <= 0) {
    for (const b of track.boosts) {
      const dx = car.x - b.x;
      const dy = car.y - b.y;
      if (dx * dx + dy * dy < 42 * 42) {
        car.boostTimer = 0.9;
        car.speed = Math.min(car.speed + 240, 720);
        break;
      }
    }
  }
}

// Simple bumper-car contact: two cars that overlap slow each other and are
// pushed apart a little.
export function bumpCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d2 = dx * dx + dy * dy;
  const min = 36;
  if (d2 >= min * min || d2 === 0) return false;
  const d = Math.sqrt(d2);
  const push = (min - d) / 2;
  const nx = dx / d;
  const ny = dy / d;
  a.x -= nx * push; a.y -= ny * push;
  b.x += nx * push; b.y += ny * push;
  a.speed *= 0.78; b.speed *= 0.78;
  a.shake = Math.max(a.shake, 0.25);
  b.shake = Math.max(b.shake, 0.25);
  return true;
}
