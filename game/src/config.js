// SENJA SPRINT — config.js
// Every number that tunes the race lives here: the circuit, the cars, the
// physics and the presentation. Nothing here knows about the canvas or the
// keyboard; the other modules read these values and do the work.

export const GAME_NAME = 'SENJA SPRINT';
export const GAME_SUBTITLE = 'Sunset Coast Grand Prix';
export const TOTAL_LAPS = 3;
export const RIVAL_COUNT = 3;

// The circuit is one closed loop, driven clockwise. The control points are
// the spine of the track: a long beach straight along the bottom, the
// "Tanjung" hairpin at the east end, S-curves through the palm grove across
// the top, and the seaside straight back down the west side.
export const TRACK_POINTS = [
  [400, 1250], [1100, 1250], [1800, 1250], // beach straight
  [2050, 1150], [2080, 900], [1950, 700], // Tanjung hairpin
  [1700, 550], [1400, 420], [1100, 480], // S-curves, palm grove
  [800, 350], [500, 400], [280, 600], // top of the loop
  [180, 900], [220, 1150], // seaside straight
];

export const TRACK_HALF_WIDTH = 62;
export const TRACK_SAMPLES = 720;
export const CHECKPOINT_COUNT = 8;

// Boost pads sit on the main beach straight, where a burst matters most.
// Each pad is {s} — a distance along the sampled centreline (sample index).
export const BOOST_SAMPLES = [150, 320];

// World size, in the same units as the track points.
export const WORLD_W = 2260;
export const WORLD_H = 1500;

// Player car tuning (speeds in px/s; the HUD shows km/h = speed * 0.55).
export const PLAYER = {
  accel: 420,
  brake: 700,
  reverseMax: 170,
  topSpeed: 540,
  boostTopSpeed: 720,
  steerRate: 2.7,
  grip: 8.5,
  offTrackTopSpeed: 165,
  color: '#ffcf3d',
  trim: '#e2483d',
  name: 'YOU',
};

// The three rivals, each a little different so the pack spreads out.
export const RIVALS = [
  { color: '#e2483d', trim: '#ffffff', name: 'RATU', topSpeed: 512, corner: 0.94, accel: 405 },
  { color: '#3da5ff', trim: '#ffffff', name: 'OMB AK', topSpeed: 498, corner: 0.99, accel: 415 },
  { color: '#7be36b', trim: '#222222', name: 'KELAPA', topSpeed: 484, corner: 1.04, accel: 425 },
];

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Sunset coast palette.
export const COLORS = {
  sand: '#e8c27a',
  sandDark: '#d9ae62',
  sea: '#1d6fb8',
  seaDeep: '#155a96',
  seaFoam: '#bfe6f2',
  asphalt: '#33363e',
  asphaltEdge: '#f5f2e8',
  grass: '#4d9b4d',
  palmTrunk: '#7a5230',
  palmLeaf: '#2f8f4e',
  umbrellaA: '#ff5d73',
  umbrellaB: '#ffd23d',
  hudPanel: 'rgba(12, 16, 28, 0.72)',
  hudText: '#fff7e6',
  hudAccent: '#ffb347',
};
