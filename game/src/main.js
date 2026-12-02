// SENJA SPRINT — main.js
// The race itself: game state, the loop, lap and position bookkeeping, the
// countdown, pause/restart, the staged screenshots and the self-test. The
// player drives with the keyboard; the rivals drive themselves.

import { PLAYER, RIVALS, TOTAL_LAPS, VIEW_H, VIEW_W } from './config.js';
import { buildTrack, advanceCheckpoints, allCheckpointsSeen, crossedFinish, progressOf } from './track.js';
import { makeCar, stepCar, bumpCars } from './car.js';
import { makeRivalBrain, driveAI } from './ai.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { makeRenderer } from './render.js';
import { applyShot } from './shots.js';

const track = buildTrack();
const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');
const input = makeInput();
input.attach(canvas);
const audio = makeAudio();
const renderer = makeRenderer(track);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const doSelftest = params.get('selftest') === '1';

const state = {
  phase: 'title', // title | countdown | racing | paused | over
  countdown: 3,
  raceMs: 0,
  position: 4,
  cars: [],
  player: null,
  startButton: null,
  againButton: null,
  selftestResults: null,
};

function gridSpot(i, total) {
  // Staggered grid just behind the finish line: two columns.
  const row = Math.floor(i / 2);
  const col = i % 2;
  const s = track.samples[(track.length - 14 - row * 7 + track.length) % track.length];
  return {
    x: s.x + -Math.sin(s.angle) * (col === 0 ? -24 : 24),
    y: s.y + Math.cos(s.angle) * (col === 0 ? -24 : 24),
    angle: s.angle,
  };
}

function resetRace() {
  const defs = [PLAYER, ...RIVALS];
  state.cars = defs.map((def, i) => {
    const spot = gridSpot(i, defs.length);
    const car = makeCar(def, spot.x, spot.y, spot.angle);
    // Rivals need their brains with every fresh set of cars, not just at boot.
    if (i > 0) car.brain = makeRivalBrain(100 + i * 37);
    return car;
  });
  state.player = state.cars[0];
  state.raceMs = 0;
  state.position = 4;
  state.countdown = 3;
  state.phase = 'countdown';
  state.cars.forEach((car) => {
    car.lap = 1;
    car.sampleIndex = (track.length - 14) % track.length;
    car.prevIndex = car.sampleIndex;
    car.checkpointsSeen = 0;
    car.progress = 0;
    car.lapStart = 0;
    car.lastLapMs = 0;
    car.bestLapMs = 0;
    car.totalMs = 0;
    car.finished = false;
    car.finishMs = 0;
    car.speed = 0;
  });
}

function startRace() {
  audio.unlock();
  resetRace();
}

function finishCar(car, nowMs) {
  car.finished = true;
  car.finishMs = nowMs;
  car.totalMs = nowMs;
}

function updatePositions() {
  const order = [...state.cars].sort((a, b) => b.progress - a.progress);
  state.position = order.indexOf(state.player) + 1;
}

function stepRace(dt) {
  const now = state.raceMs;
  const p = state.player;
  const keys = input.keys;

  // Player controls.
  const steer = (keys.has('left') ? -1 : 0) + (keys.has('right') ? 1 : 0);
  const throttle = keys.has('up') ? 1 : 0;
  const brake = (keys.has('down') ? 1 : 0) + (keys.has('brake') ? 1 : 0);
  const prevBoost = p.boostTimer;
  stepCar(p, track, steer, throttle, brake, dt, 2.7);
  if (prevBoost <= 0 && p.boostTimer > 0) audio.boost();

  // Rivals.
  for (let i = 1; i < state.cars.length; i++) {
    const car = state.cars[i];
    if (car.finished) continue;
    const cmd = driveAI(car.brain, car, track, dt);
    const pb = car.boostTimer;
    stepCar(car, track, cmd.steer, cmd.throttle, cmd.brake, dt, 2.7);
    if (pb <= 0 && car.boostTimer > 0) { /* rival boost, no sound */ }
  }

  // Bumps between every pair.
  for (let i = 0; i < state.cars.length; i++) {
    for (let j = i + 1; j < state.cars.length; j++) {
      if (bumpCars(state.cars[i], state.cars[j])) audio.thud();
    }
  }

  // Lap + checkpoint bookkeeping for every car still racing.
  for (const car of state.cars) {
    if (car.finished) continue;
    const before = car.checkpointsSeen;
    car.checkpointsSeen = advanceCheckpoints(track, car.checkpointsSeen, car.sampleIndex);
    if (car === p && car.checkpointsSeen > before) audio.checkpoint();
    if (crossedFinish(car.prevIndex, car.sampleIndex, track.length)) {
      if (allCheckpointsSeen(track, car.checkpointsSeen)) {
        const lapMs = now - car.lapStart;
        car.lastLapMs = lapMs;
        if (!car.bestLapMs || lapMs < car.bestLapMs) car.bestLapMs = lapMs;
        car.lap += 1;
        car.lapStart = now;
        car.checkpointsSeen = 0;
        if (car === p) audio.lap();
        if (car.lap > TOTAL_LAPS) finishCar(car, now);
      }
    }
    car.prevIndex = car.sampleIndex;
    car.progress = progressOf(Math.min(car.lap, TOTAL_LAPS + 1) - 1, car.sampleIndex, track.length);
    car.totalMs = now;
  }
  updatePositions();

  // Race ends when the player finishes; unfinished rivals get an estimated
  // finish from their remaining distance at their current pace.
  if (p.finished && state.phase === 'racing') {
    state.phase = 'over';
    audio.engineOff();
    state.cars.forEach((car) => {
      if (car.finished) return;
      const remaining = Math.max(0, TOTAL_LAPS * track.length - car.progress);
      const pace = Math.max(Math.abs(car.speed), 200);
      car.finishMs = now + (remaining / pace) * 1000;
      car.totalMs = car.finishMs;
      car.finished = true;
    });
  }
  audio.engine(p.speed, PLAYER.topSpeed);
}

function runSelftest() {
  const results = [];
  const check = (name, ok, detail) => results.push({ name, ok, detail });

  // 1. The waypoint loop closes: first and last samples meet.
  const first = track.samples[0];
  const last = track.samples[track.length - 1];
  const gap = Math.hypot(first.x - last.x, first.y - last.y);
  check('track loop closes', gap < 60, `end-to-start gap ${gap.toFixed(1)}px`);

  // 2. Checkpoint order is enforced: skipping ahead does not count.
  let seen = 0;
  seen = advanceCheckpoints(track, seen, track.checkpoints[3]);
  check('checkpoint order enforced', seen === 0, `jumped to cp4, seen=${seen}`);
  seen = advanceCheckpoints(track, seen, track.checkpoints[0]);
  check('first checkpoint counts', seen === 1, `seen=${seen}`);

  // 3. Lap counting: a full loop with all checkpoints counts exactly one lap.
  const ghost = makeCar(PLAYER, first.x, first.y, first.angle);
  ghost.lap = 1; ghost.lapStart = 0; ghost.checkpointsSeen = 0;
  ghost.prevIndex = track.length - 10;
  let laps = 0;
  for (let i = 0; i <= track.length; i += 4) {
    ghost.sampleIndex = i % track.length;
    ghost.checkpointsSeen = advanceCheckpoints(track, ghost.checkpointsSeen, ghost.sampleIndex);
    if (crossedFinish(ghost.prevIndex, ghost.sampleIndex, track.length)
      && allCheckpointsSeen(track, ghost.checkpointsSeen)) laps += 1;
    ghost.prevIndex = ghost.sampleIndex;
  }
  check('lap counts after full loop', laps === 1, `laps=${laps}`);

  // 4. Off-track slowdown: flat-out on the beach straight (samples ~100 run
  // east along y=1250) vs the same run 200px south, on the sand.
  const straight = track.samples[40];
  const onTrack = makeCar(PLAYER, straight.x, straight.y, straight.angle);
  const offTrack = makeCar(PLAYER, straight.x, straight.y + 200, straight.angle);
  for (let i = 0; i < 120; i++) {
    stepCar(onTrack, track, 0, 1, 0, 1 / 60, 2.7);
    stepCar(offTrack, track, 0, 1, 0, 1 / 60, 2.7);
  }
  check('off-track slows the car', offTrack.speed < onTrack.speed * 0.6,
    `sand ${offTrack.speed.toFixed(0)} vs asphalt ${onTrack.speed.toFixed(0)} px/s`);

  // 5. AI follows the racing line: it makes real progress around the loop.
  const ai = makeCar(RIVALS[0], first.x, first.y, first.angle);
  ai.sampleIndex = 0;
  const brain = makeRivalBrain(7);
  for (let i = 0; i < 60 * 20; i++) {
    const cmd = driveAI(brain, ai, track, 1 / 60);
    stepCar(ai, track, cmd.steer, cmd.throttle, cmd.brake, 1 / 60, 2.7);
    if (i % 10 === 0) ai.prevIndex = ai.sampleIndex;
  }
  check('AI follows the racing line', ai.sampleIndex > 100, `20s progress: sample ${ai.sampleIndex}`);

  // 6. Speed cap: flat-out on the straight never exceeds the top speed.
  const cap = makeCar(PLAYER, first.x, first.y, first.angle);
  let maxSpeed = 0;
  for (let i = 0; i < 60 * 12; i++) {
    stepCar(cap, track, 0, 1, 0, 1 / 60, 2.7);
    maxSpeed = Math.max(maxSpeed, cap.speed);
  }
  check('speed cap holds', maxSpeed <= PLAYER.topSpeed + 1,
    `max ${maxSpeed.toFixed(0)} vs cap ${PLAYER.topSpeed} px/s`);

  const passed = results.filter((r) => r.ok).length;
  console.log(`SELFTEST ${passed}/${results.length} passed`);
  results.forEach((r) => console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.name} — ${r.detail}`));
  document.title = `SELFTEST ${passed}/${results.length}`;
  return results;
}

function frame(now) {
  // Schedule the next frame first: one bad update must never freeze the game.
  if (!shot) requestAnimationFrame(frame);
  const t = now / 1000;
  const dt = Math.min(1 / 30, (now - (frame.last ?? now)) / 1000 || 1 / 60);
  frame.last = now;

  // One-shot keys.
  if (input.takePressed('mute')) audio.setMuted(!audio.isMuted());
  if (state.phase === 'title' && (input.takePressed('confirm') || input.takePressed('restart'))) {
    startRace();
  }
  if (state.phase === 'racing' && input.takePressed('pause')) state.phase = 'paused';
  else if (state.phase === 'paused' && input.takePressed('pause')) state.phase = 'racing';
  if (state.phase === 'over' && input.takePressed('restart')) startRace();

  // Mouse buttons.
  let click = input.consumeClick();
  while (click) {
    audio.unlock();
    if (state.phase === 'title' && state.startButton
      && click.x >= state.startButton.x && click.x <= state.startButton.x + state.startButton.w
      && click.y >= state.startButton.y && click.y <= state.startButton.y + state.startButton.h) {
      startRace();
    } else if (state.phase === 'over' && state.againButton
      && click.x >= state.againButton.x && click.x <= state.againButton.x + state.againButton.w
      && click.y >= state.againButton.y && click.y <= state.againButton.y + state.againButton.h) {
      startRace();
    }
    click = input.consumeClick();
  }

  if (state.phase === 'countdown') {
    const prev = Math.ceil(state.countdown);
    state.countdown -= dt;
    const cur = Math.ceil(state.countdown);
    if (cur !== prev && cur > 0) audio.countBeep(false);
    if (state.countdown <= 0) {
      state.phase = 'racing';
      state.raceMs = 0;
      state.cars.forEach((car) => { car.lapStart = 0; });
      audio.countBeep(true);
    }
  } else if (state.phase === 'racing') {
    state.raceMs += dt * 1000;
    stepRace(dt);
  }

  renderer.render(ctx, state, t);
  input.endFrame();
}

// Boot.
resetRace();
state.cars.forEach((car, i) => { if (i > 0) car.brain = makeRivalBrain(100 + i * 37); });
state.phase = 'title';
// Debug handle for local play-testing (read-only inspection from the console).
window.__senja = { state, track };
if (shot) {
  applyShot(state, shot, track);
  renderer.render(ctx, state, 0.5);
} else if (doSelftest) {
  state.selftestResults = runSelftest();
  renderer.render(ctx, state, 0);
} else {
  requestAnimationFrame(frame);
}
