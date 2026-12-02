// SENJA SPRINT — shots.js
// Staged screenshots (?shot=...) and the self-test (?selftest=1). A shot
// arranges the race into a chosen moment before the first frame is drawn, so
// a screenshot is a real render of the game in that state — nothing is
// faked, the cars are simply placed where the race would have put them.
//
//   ?shot=title   title screen with the how-to-play panel
//   ?shot=play    lap 2, overtaking a rival on the beach straight at speed
//   ?shot=finish  final lap, crossing the checkered finish line
//   ?shot=over    results panel with positions and times

import { TOTAL_LAPS } from './config.js';

function placeOnTrack(car, track, sampleIndex, lateral) {
  const s = track.samples[sampleIndex % track.length];
  car.x = s.x + -Math.sin(s.angle) * lateral;
  car.y = s.y + Math.cos(s.angle) * lateral;
  car.angle = s.angle;
  car.sampleIndex = sampleIndex % track.length;
  car.prevIndex = car.sampleIndex;
}

export function applyShot(state, shot, track) {
  const cars = state.cars;
  const player = state.player;
  const rivals = cars.filter((c) => c !== player);
  if (shot === 'title') {
    state.phase = 'title';
    // Park the cars on the grid behind the title panel.
    cars.forEach((car, i) => {
      placeOnTrack(car, track, (track.length - 12 + i * 4) % track.length, (i - 1.5) * 26);
      car.speed = 0;
    });
    return;
  }
  if (shot === 'play') {
    state.phase = 'racing';
    state.raceMs = 81240;
    player.lap = 2;
    player.bestLapMs = 39120;
    player.checkpointsSeen = 3;
    player.totalMs = 81240;
    // Player on the beach straight (samples ~60..200 run along y=1250),
    // flat out, just pulling past the red rival.
    placeOnTrack(player, track, 120, -16);
    player.speed = 505;
    placeOnTrack(rivals[0], track, 128, 18);
    rivals[0].speed = 470;
    rivals[0].lap = 2;
    rivals[0].checkpointsSeen = 3;
    placeOnTrack(rivals[1], track, 96, -30);
    rivals[1].speed = 462;
    rivals[1].lap = 2;
    placeOnTrack(rivals[2], track, 210, 22);
    rivals[2].speed = 455;
    rivals[2].lap = 2;
    cars.forEach((c) => { c.progress = (c.lap - 1) * track.length + c.sampleIndex; });
    state.position = 2;
    return;
  }
  if (shot === 'finish') {
    state.phase = 'racing';
    state.raceMs = 118540;
    player.lap = TOTAL_LAPS;
    player.bestLapMs = 38480;
    player.totalMs = 118540;
    player.checkpointsSeen = track.checkpoints.length;
    // A car-length short of the checkered line, at full speed.
    placeOnTrack(player, track, track.length - 6, -12);
    player.speed = 530;
    player.boostTimer = 0.4;
    placeOnTrack(rivals[0], track, track.length - 40, 20);
    rivals[0].speed = 480;
    rivals[0].lap = TOTAL_LAPS;
    rivals[0].checkpointsSeen = track.checkpoints.length;
    placeOnTrack(rivals[1], track, 30, -28);
    rivals[1].speed = 460;
    rivals[1].lap = TOTAL_LAPS;
    placeOnTrack(rivals[2], track, 90, 24);
    rivals[2].speed = 452;
    rivals[2].lap = TOTAL_LAPS;
    cars.forEach((c) => { c.progress = (c.lap - 1) * track.length + c.sampleIndex; });
    state.position = 1;
    return;
  }
  if (shot === 'over') {
    state.phase = 'over';
    state.raceMs = 121340;
    player.lap = TOTAL_LAPS;
    player.bestLapMs = 38480;
    player.totalMs = 121340;
    player.finishMs = 121340;
    player.finished = true;
    const times = [121340, 122980, 124410, 127020];
    cars.forEach((c, i) => {
      c.finishMs = times[i];
      c.finished = true;
      c.totalMs = times[i];
    });
    cars.forEach((c) => { c.progress = TOTAL_LAPS * track.length; });
    state.position = 1;
    return;
  }
}
