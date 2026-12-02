# SENJA SPRINT — Sunset Coast Grand Prix

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Wanxt27/best-racing-game-20261202-2000-entry/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Wanxt27/best-racing-game-20261202-2000-entry/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

A top-down 2D canvas racer on a closed sunset coast circuit: a long beach
straight, the "Tanjung" hairpin, S-curves through a palm grove, and a seaside
straight back to the checkered start/finish line.

**The race:** 3 laps against 3 AI rivals (4 cars total). Checkpoints around
the track must be passed in order — a lap only counts after crossing the
finish line having passed them all. Live position (1st–4th), race timer, best
lap, speed readout, minimap and a next-checkpoint arrow.

**Driving:** arcade physics — accelerate, brake/reverse, steering that scales
with speed, a touch of drift, sand that slows you hard, boost pads on the
main straight, and rival cars you can bump and overtake.

**Controls:** Arrow keys / WASD to drive, Space handbrake, P pause,
R restart after the finish, M mute. Mouse buttons work on the title and
results screens.

**Sound:** synthesized WebAudio only — engine hum that follows your speed,
boost whoosh, checkpoint chimes, lap fanfare, collision thuds, countdown
beeps. No audio files.

**Play it:** `node serve.ts`, then open http://localhost:8080 in desktop
Chrome. Staged screenshots: `?shot=title`, `?shot=play`, `?shot=finish`,
`?shot=over`. Internal checks: `?selftest=1`.

Built as an entry for the make.fun bounty
[best-racing-game-20261202-2000](https://make.fun/bounty/best-racing-game-20261202-2000)
— $100 pot, top 50 paid.
