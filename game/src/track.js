// SENJA SPRINT — track.js
// The circuit: a closed Catmull-Rom spline through the control points, sampled
// into a dense centreline. Everything about "where am I on the track" is
// answered here — nearest sample, off-track test, checkpoints, boost pads.

import {
  BOOST_SAMPLES,
  CHECKPOINT_COUNT,
  TRACK_HALF_WIDTH,
  TRACK_POINTS,
  TRACK_SAMPLES,
} from './config.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Sample the closed loop into TRACK_SAMPLES evenly spaced points. Each
// sample also carries the tangent angle, so cars and the renderer know which
// way the track runs at that point.
export function buildTrack() {
  const n = TRACK_POINTS.length;
  const per = TRACK_SAMPLES / n;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const p0 = TRACK_POINTS[(i - 1 + n) % n];
    const p1 = TRACK_POINTS[i];
    const p2 = TRACK_POINTS[(i + 1) % n];
    const p3 = TRACK_POINTS[(i + 2) % n];
    const steps = Math.round(per);
    for (let k = 0; k < steps; k++) {
      pts.push(catmullRom(p0, p1, p2, p3, k / steps));
    }
  }
  // Trim or pad to exactly TRACK_SAMPLES (rounding can leave us a few off).
  while (pts.length > TRACK_SAMPLES) pts.pop();
  while (pts.length < TRACK_SAMPLES) pts.push(pts[pts.length - 1].slice());
  const samples = pts.map((p, i) => {
    const next = pts[(i + 1) % pts.length];
    const prev = pts[(i - 1 + pts.length) % pts.length];
    return { x: p[0], y: p[1], angle: Math.atan2(next[1] - prev[1], next[0] - prev[0]) };
  });
  const checkpoints = [];
  for (let c = 0; c < CHECKPOINT_COUNT; c++) {
    checkpoints.push(Math.floor(((c + 1) * TRACK_SAMPLES) / (CHECKPOINT_COUNT + 1)));
  }
  const boosts = BOOST_SAMPLES.map((s) => ({ s: s % TRACK_SAMPLES, x: samples[s % TRACK_SAMPLES].x, y: samples[s % TRACK_SAMPLES].y, angle: samples[s % TRACK_SAMPLES].angle }));
  return { samples, checkpoints, boosts, length: samples.length };
}

export function nearestSample(track, x, y) {
  let best = 0;
  let bestD = Infinity;
  const s = track.samples;
  for (let i = 0; i < s.length; i++) {
    const dx = s[i].x - x;
    const dy = s[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

export function isOffTrack(track, x, y) {
  return nearestSample(track, x, y).dist > TRACK_HALF_WIDTH;
}

// Signed distance from the centreline: positive = left of travel direction.
export function lateralOffset(track, x, y) {
  const near = nearestSample(track, x, y);
  const s = track.samples[near.index];
  const dx = x - s.x;
  const dy = y - s.y;
  const nx = -Math.sin(s.angle);
  const ny = Math.cos(s.angle);
  return { index: near.index, dist: near.dist, lateral: dx * nx + dy * ny };
}

// How far along the loop a sample index sits, unwrapped across laps: the
// total progress of a car is lap * length + index.
export function progressOf(lap, index, length) {
  return lap * length + index;
}

// Did the car cross the start/finish line this step? The line sits at sample
// 0, so a crossing is a wrap from the last few samples to the first few.
export function crossedFinish(prevIndex, nextIndex, length) {
  return prevIndex > length - 25 && nextIndex < 25;
}

// Checkpoint bookkeeping: checkpoints must be passed in order. `seen` is a
// count of how many have been passed so far this lap; passing the next one in
// order advances it, anything else is ignored.
export function advanceCheckpoints(track, seen, index) {
  const next = track.checkpoints[seen];
  if (next === undefined) return seen;
  // A checkpoint counts when the car comes within a few samples of it
  // (in either direction, to tolerate frame steps).
  const diff = Math.abs(index - next);
  const wrapped = Math.min(diff, track.length - diff);
  if (wrapped <= 6) return seen + 1;
  return seen;
}

export function allCheckpointsSeen(track, seen) {
  return seen >= track.checkpoints.length;
}
