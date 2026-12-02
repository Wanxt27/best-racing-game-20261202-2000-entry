// SENJA SPRINT — ai.js
// The rivals drive the racing line: each one aims at a centreline sample a
// little ahead of its own position, with a look-ahead that grows with speed.
// They lift off before sharp corners, use the boost pads, and each has its
// own top speed and cornering skill so the pack spreads out and can be
// overtaken. A tiny seeded wobble keeps them from driving in lockstep.

export function makeRivalBrain(seed) {
  let s = seed >>> 0;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  return {
    wobble: rnd() * Math.PI * 2,
    wobbleSpeed: 0.4 + rnd() * 0.5,
    lane: (rnd() - 0.5) * 44, // preferred offset from the centreline
    time: rnd() * 10,
  };
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Returns { steer, throttle, brake } for this rival for one step.
export function driveAI(brain, car, track, dt) {
  brain.time += dt;
  const n = track.length;
  const lookAhead = Math.floor(10 + Math.abs(car.speed) / 26);
  const targetIndex = (car.sampleIndex + lookAhead) % n;
  const target = track.samples[targetIndex];

  // Aim slightly off the centreline, on the rival's preferred lane, with a
  // slow sinusoidal wobble so no two rivals trace the same line.
  const wob = Math.sin(brain.time * brain.wobbleSpeed + brain.wobble) * 10;
  const side = brain.lane + wob;
  const tx = target.x + -Math.sin(target.angle) * side;
  const ty = target.y + Math.cos(target.angle) * side;
  const want = Math.atan2(ty - car.y, tx - car.x);
  const diff = angleDiff(want, car.angle);
  const steer = Math.max(-1, Math.min(1, diff * 2.2));

  // Look further ahead: if the track bends hard soon, lift off.
  const far = track.samples[(car.sampleIndex + 42) % n];
  const bend = Math.abs(angleDiff(far.angle, track.samples[car.sampleIndex].angle));
  const wantSpeed = car.offTrack ? 150 : Math.min(car.topSpeed, bend > 0.55 ? 250 : car.topSpeed);

  let throttle = 0;
  let brake = 0;
  if (car.speed < wantSpeed) throttle = 1;
  else if (car.speed > wantSpeed + 40) brake = 0.7;
  if (Math.abs(diff) > 1.1 && car.speed > 200) brake = 0.8;
  return { steer, throttle, brake };
}
