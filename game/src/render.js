// SENJA SPRINT — render.js
// Everything the eye sees. The world is drawn in world coordinates under a
// camera that follows the player; the HUD is drawn in screen coordinates on
// top. Decorations (palms, umbrellas) come from a seeded generator so every
// run of the game draws the same coast.

import { COLORS, TRACK_HALF_WIDTH, VIEW_H, VIEW_W, WORLD_H, WORLD_W } from './config.js';

function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fmtTime(ms) {
  if (ms == null || !isFinite(ms)) return '--:--.--';
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  const c = Math.floor((ms % 1000) / 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(c).padStart(2, '0')}`;
}

function ordinal(n) {
  return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`;
}

export function makeRenderer(track) {
  // Decorations are placed once, off the asphalt, and kept for the session.
  const rnd = mulberry32(20261202);
  const palms = [];
  const umbrellas = [];
  const tufts = [];
  const samples = track.samples;
  const nearTrack = (x, y, pad) => {
    for (let i = 0; i < samples.length; i += 4) {
      const dx = samples[i].x - x;
      const dy = samples[i].y - y;
      if (dx * dx + dy * dy < pad * pad) return true;
    }
    return false;
  };
  for (let i = 0; i < 90; i++) {
    const x = 60 + rnd() * (WORLD_W - 120);
    const y = 60 + rnd() * (WORLD_H - 120);
    if (nearTrack(x, y, TRACK_HALF_WIDTH + 55)) continue;
    if (x < 170) continue; // keep the sea clear
    palms.push({ x, y, s: 0.8 + rnd() * 0.7, lean: (rnd() - 0.5) * 0.5 });
  }
  for (let i = 0; i < 14; i++) {
    const x = 260 + rnd() * 1700;
    const y = 1330 + rnd() * 110; // beach strip below the main straight
    if (nearTrack(x, y, TRACK_HALF_WIDTH + 30)) continue;
    umbrellas.push({ x, y, c: rnd() > 0.5 ? COLORS.umbrellaA : COLORS.umbrellaB });
  }
  for (let i = 0; i < 160; i++) {
    const x = 60 + rnd() * (WORLD_W - 120);
    const y = 60 + rnd() * (WORLD_H - 120);
    if (nearTrack(x, y, TRACK_HALF_WIDTH + 18)) continue;
    tufts.push({ x, y });
  }

  function drawPalm(ctx, p, t) {
    const sway = Math.sin(t * 0.9 + p.x * 0.01) * 0.08;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.lean + sway);
    ctx.scale(p.s, p.s);
    ctx.strokeStyle = COLORS.palmTrunk;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -18, 8, -34);
    ctx.stroke();
    ctx.fillStyle = COLORS.palmLeaf;
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 + (k - 2.5) * 0.55;
      ctx.beginPath();
      ctx.moveTo(8, -34);
      ctx.quadraticCurveTo(8 + Math.cos(a) * 22, -34 + Math.sin(a) * 22 - 6, 8 + Math.cos(a) * 34, -34 + Math.sin(a) * 34 + 10);
      ctx.quadraticCurveTo(8 + Math.cos(a) * 20, -34 + Math.sin(a) * 20 + 2, 8, -34);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4a1f';
    ctx.beginPath(); ctx.arc(4, -30, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -28, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawCar(ctx, car) {
    ctx.save();
    ctx.translate(car.x, car.y);
    if (car.shake > 0) {
      ctx.translate((Math.random() - 0.5) * car.shake * 14, (Math.random() - 0.5) * car.shake * 14);
    }
    ctx.rotate(car.angle);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.roundRect(-19, -11, 40, 24, 7); ctx.fill();
    // Body.
    ctx.fillStyle = car.color;
    ctx.beginPath(); ctx.roundRect(-20, -12, 40, 24, 7); ctx.fill();
    ctx.fillStyle = car.trim;
    ctx.beginPath(); ctx.roundRect(-8, -11, 18, 22, 5); ctx.fill();
    // Cockpit + nose stripe.
    ctx.fillStyle = '#1b2a3a';
    ctx.beginPath(); ctx.roundRect(-4, -7, 10, 14, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(14, -2, 5, 4);
    // Wheels.
    ctx.fillStyle = '#14161a';
    for (const [wx, wy] of [[-13, -13], [-13, 11], [11, -13], [11, 11]]) {
      ctx.fillRect(wx, wy, 9, 5);
    }
    // Boost flame.
    if (car.boostTimer > 0) {
      ctx.fillStyle = '#ff9d00';
      ctx.beginPath();
      ctx.moveTo(-20, -6); ctx.lineTo(-32 - Math.random() * 10, 0); ctx.lineTo(-20, 6);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // Name tag above rivals.
    if (car.name !== 'YOU') {
      ctx.save();
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(12,16,28,0.75)';
      const w = ctx.measureText(car.name).width + 10;
      ctx.beginPath(); ctx.roundRect(car.x - w / 2, car.y - 34, w, 15, 7); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(car.name, car.x, car.y - 23);
      ctx.restore();
    }
  }

  function drawWorld(ctx, state, t) {
    // Sand base.
    ctx.fillStyle = COLORS.sand;
    ctx.fillRect(-400, -400, WORLD_W + 800, WORLD_H + 800);
    // Sea on the west side, with animated waves lapping the shore.
    const seaGrad = ctx.createLinearGradient(0, 0, 220, 0);
    seaGrad.addColorStop(0, COLORS.seaDeep);
    seaGrad.addColorStop(1, COLORS.sea);
    ctx.fillStyle = seaGrad;
    ctx.fillRect(-400, -400, 560, WORLD_H + 800);
    ctx.strokeStyle = COLORS.seaFoam;
    ctx.lineWidth = 3;
    for (let w = 0; w < 5; w++) {
      ctx.beginPath();
      for (let y = -50; y <= WORLD_H + 50; y += 40) {
        const x = 150 + w * 26 + Math.sin(y * 0.02 + t * 1.4 + w) * 12;
        if (y === -50) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.globalAlpha = 0.5 - w * 0.08;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Wet sand band along the shore.
    ctx.fillStyle = 'rgba(214, 164, 92, 0.55)';
    ctx.fillRect(150, -400, 60, WORLD_H + 800);

    // Grass tufts and palms.
    ctx.fillStyle = COLORS.grass;
    for (const g of tufts) {
      ctx.fillRect(g.x, g.y, 3, 7);
      ctx.fillRect(g.x + 4, g.y - 2, 3, 7);
    }
    for (const p of palms) drawPalm(ctx, p, t);
    // Beach umbrellas.
    for (const u of umbrellas) {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(u.x - 1, u.y, 2, 16);
      ctx.fillStyle = u.c;
      ctx.beginPath();
      ctx.moveTo(u.x - 16, u.y);
      ctx.quadraticCurveTo(u.x, u.y - 18, u.x + 16, u.y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.moveTo(u.x - 16, u.y);
      ctx.quadraticCurveTo(u.x, u.y - 18, u.x, u.y);
      ctx.closePath(); ctx.fill();
    }

    // Asphalt ribbon.
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    samples.forEach((s, i) => { if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y); });
    ctx.closePath();
    ctx.strokeStyle = COLORS.asphalt;
    ctx.lineWidth = TRACK_HALF_WIDTH * 2;
    ctx.stroke();
    // Edge lines.
    ctx.strokeStyle = COLORS.asphaltEdge;
    ctx.lineWidth = 4;
    ctx.beginPath();
    samples.forEach((s, i) => {
      const nx = -Math.sin(s.angle); const ny = Math.cos(s.angle);
      const x = s.x + nx * (TRACK_HALF_WIDTH - 5); const y = s.y + ny * (TRACK_HALF_WIDTH - 5);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath(); ctx.stroke();
    ctx.beginPath();
    samples.forEach((s, i) => {
      const nx = -Math.sin(s.angle); const ny = Math.cos(s.angle);
      const x = s.x - nx * (TRACK_HALF_WIDTH - 5); const y = s.y - ny * (TRACK_HALF_WIDTH - 5);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath(); ctx.stroke();
    // Dashed centre line.
    ctx.strokeStyle = 'rgba(245,242,232,0.75)';
    ctx.lineWidth = 3;
    ctx.setLineDash([26, 30]);
    ctx.beginPath();
    samples.forEach((s, i) => { if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y); });
    ctx.closePath(); ctx.stroke();
    ctx.setLineDash([]);

    // Boost pads: orange chevrons across the track.
    for (const b of track.boosts) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);
      ctx.fillStyle = '#ff9d00';
      for (const off of [-24, 0, 24]) {
        ctx.beginPath();
        ctx.moveTo(off - 10, -TRACK_HALF_WIDTH + 14);
        ctx.lineTo(off + 10, -TRACK_HALF_WIDTH + 14);
        ctx.lineTo(off + 22, 0);
        ctx.lineTo(off + 10, TRACK_HALF_WIDTH - 14);
        ctx.lineTo(off - 10, TRACK_HALF_WIDTH - 14);
        ctx.lineTo(off + 2, 0);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    // Checkered start/finish line across the track at sample 0.
    const s0 = samples[0];
    ctx.save();
    ctx.translate(s0.x, s0.y);
    ctx.rotate(s0.angle + Math.PI / 2);
    const cell = 11;
    for (let r = -3; r < 3; r++) {
      for (let c = 0; c < Math.floor((TRACK_HALF_WIDTH * 2) / cell); c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#ffffff';
        ctx.fillRect(r * cell, -TRACK_HALF_WIDTH + c * cell, cell, cell);
      }
    }
    ctx.restore();

    // Next-checkpoint marker: a floating ring on the track ahead.
    if (state.phase === 'racing' && state.player.checkpointsSeen < track.checkpoints.length) {
      const cp = track.samples[track.checkpoints[state.player.checkpointsSeen]];
      ctx.save();
      ctx.globalAlpha = 0.75 + Math.sin(t * 4) * 0.2;
      ctx.strokeStyle = '#ffd23d';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cp.x, cp.y, 26, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffd23d';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('◆', cp.x, cp.y + 7);
      ctx.restore();
    }

    for (const car of state.cars) drawCar(ctx, car);
  }

  function panel(ctx, x, y, w, h) {
    ctx.fillStyle = COLORS.hudPanel;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  }

  function drawMinimap(ctx, state) {
    const w = 190; const h = 128;
    const x = 16; const y = VIEW_H - h - 16;
    panel(ctx, x, y, w, h);
    const scale = Math.min((w - 24) / WORLD_W, (h - 24) / WORLD_H);
    const ox = x + 12; const oy = y + 12;
    ctx.strokeStyle = '#f5f2e8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    samples.forEach((s, i) => {
      const px = ox + s.x * scale; const py = oy + s.y * scale;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath(); ctx.stroke();
    for (const car of state.cars) {
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.arc(ox + car.x * scale, oy + car.y * scale, car === state.player ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('TRACK MAP', x + 10, y + h - 8);
  }

  function drawHUD(ctx, state) {
    const p = state.player;
    // Lap, top centre.
    panel(ctx, VIEW_W / 2 - 130, 12, 260, 56);
    ctx.fillStyle = COLORS.hudText;
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('LAP', VIEW_W / 2, 32);
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudAccent;
    ctx.fillText(`${Math.min(p.lap, 3)} / 3`, VIEW_W / 2, 60);

    // Position badge, top right.
    panel(ctx, VIEW_W - 176, 12, 160, 56);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('POSITION', VIEW_W - 96, 32);
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = '#7be36b';
    ctx.fillText(`${ordinal(state.position)} / 4`, VIEW_W - 96, 60);

    // Race time + best lap, top left.
    panel(ctx, 16, 12, 200, 56);
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`TIME  ${fmtTime(state.raceMs)}`, 30, 32);
    ctx.fillText(`BEST  ${fmtTime(p.bestLapMs)}`, 30, 54);

    // Speed, bottom right.
    const kmh = Math.round(Math.abs(p.speed) * 0.55);
    panel(ctx, VIEW_W - 196, VIEW_H - 104, 180, 88);
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.hudAccent;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText(`${kmh}`, VIEW_W - 66, VIEW_H - 34);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('km/h', VIEW_W - 28, VIEW_H - 36);
    if (p.offTrack) {
      ctx.fillStyle = '#ff5d73';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText('OFF TRACK!', VIEW_W - 28, VIEW_H - 88);
    }
    if (p.boostTimer > 0) {
      ctx.fillStyle = '#ff9d00';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText('BOOST!', VIEW_W - 28, VIEW_H - 88);
    }

    // Checkpoint progress, bottom centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 14px system-ui, sans-serif';
    const seen = p.checkpointsSeen;
    ctx.fillText(`CHECKPOINTS  ${seen} / ${track.checkpoints.length}`, VIEW_W / 2, VIEW_H - 24);

    drawMinimap(ctx, state);

    // Next-checkpoint arrow at the screen edge, pointing toward it.
    if (state.phase === 'racing' && seen < track.checkpoints.length) {
      const cp = track.samples[track.checkpoints[seen]];
      const dx = cp.x - p.x; const dy = cp.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 320) {
        const a = Math.atan2(dy, dx);
        const ax = VIEW_W / 2 + Math.cos(a) * 150;
        const ay = VIEW_H / 2 + Math.sin(a) * 150;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(a);
        ctx.fillStyle = '#ffd23d';
        ctx.beginPath();
        ctx.moveTo(16, 0); ctx.lineTo(-10, -11); ctx.lineTo(-4, 0); ctx.lineTo(-10, 11);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawTitle(ctx, state) {
    ctx.fillStyle = 'rgba(20, 10, 30, 0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff7e6';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('SENJA SPRINT', VIEW_W / 2, 150);
    ctx.fillStyle = COLORS.hudAccent;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('— Sunset Coast Grand Prix —', VIEW_W / 2, 192);
    ctx.fillStyle = '#fff7e6';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('3 laps · 4 cars · checkpoints in order · boost pads on the beach straight', VIEW_W / 2, 232);

    panel(ctx, VIEW_W / 2 - 330, 268, 660, 250);
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('HOW TO PLAY', VIEW_W / 2 - 300, 302);
    ctx.font = '17px system-ui, sans-serif';
    const lines = [
      '↑ / W — accelerate      ↓ / S — brake & reverse',
      '← → / A D — steer      SPACE — handbrake',
      'Pass every ◆ checkpoint in order, then cross the',
      'checkered line to count a lap. 3 laps win the race.',
      'Orange chevrons are BOOST pads. Sand slows you down.',
      'P — pause      R — restart      M — mute',
    ];
    lines.forEach((ln, i) => ctx.fillText(ln, VIEW_W / 2 - 300, 334 + i * 28));

    // Start button.
    ctx.fillStyle = '#ff9d00';
    ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 130, 548, 260, 60, 14); ctx.fill();
    ctx.fillStyle = '#1b1206';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▶  START RACE', VIEW_W / 2, 587);
    state.startButton = { x: VIEW_W / 2 - 130, y: 548, w: 260, h: 60 };
    ctx.fillStyle = 'rgba(255,247,230,0.85)';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('or press ENTER', VIEW_W / 2, 640);
  }

  function drawCountdown(ctx, state) {
    const label = state.countdown > 2.4 ? '3' : state.countdown > 1.4 ? '2' : state.countdown > 0.4 ? '1' : 'GO!';
    ctx.textAlign = 'center';
    ctx.fillStyle = label === 'GO!' ? '#7be36b' : '#fff7e6';
    ctx.font = 'bold 110px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 18;
    ctx.fillText(label, VIEW_W / 2, VIEW_H / 2);
    ctx.shadowBlur = 0;
  }

  function drawPaused(ctx) {
    ctx.fillStyle = 'rgba(12,16,28,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff7e6';
    ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Press P to resume', VIEW_W / 2, VIEW_H / 2 + 34);
  }

  function drawResults(ctx, state) {
    ctx.fillStyle = 'rgba(12,16,28,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    panel(ctx, VIEW_W / 2 - 340, 110, 680, 480);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudAccent;
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText('RACE OVER', VIEW_W / 2, 168);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`You finished ${ordinal(state.position)} of 4`, VIEW_W / 2, 206);
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(`Total time  ${fmtTime(state.player.totalMs)}      Best lap  ${fmtTime(state.player.bestLapMs)}`, VIEW_W / 2, 240);
    ctx.textAlign = 'left';
    ctx.font = 'bold 19px system-ui, sans-serif';
    const rows = [...state.cars].sort((a, b) => (a.finishMs || Infinity) - (b.finishMs || Infinity));
    rows.forEach((car, i) => {
      const y = 288 + i * 44;
      ctx.fillStyle = car.color;
      ctx.beginPath(); ctx.arc(VIEW_W / 2 - 280, y - 6, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.hudText;
      ctx.fillText(`${ordinal(i + 1)}   ${car.name}`, VIEW_W / 2 - 258, y);
      ctx.textAlign = 'right';
      ctx.fillText(fmtTime(car.finishMs || car.totalMs), VIEW_W / 2 + 300, y);
      ctx.textAlign = 'left';
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff9d00';
    ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 150, 480, 300, 56, 14); ctx.fill();
    ctx.fillStyle = '#1b1206';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('↻  RACE AGAIN (R)', VIEW_W / 2, 517);
    state.againButton = { x: VIEW_W / 2 - 150, y: 480, w: 300, h: 56 };
  }

  function drawSelftest(ctx, results) {
    ctx.fillStyle = '#101623';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff7e6';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('SENJA SPRINT — SELFTEST', 40, 70);
    const passed = results.filter((r) => r.ok).length;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = passed === results.length ? '#7be36b' : '#ff5d73';
    ctx.fillText(`${passed} / ${results.length} checks passed`, 40, 110);
    ctx.font = '19px system-ui, sans-serif';
    results.forEach((r, i) => {
      ctx.fillStyle = r.ok ? '#7be36b' : '#ff5d73';
      ctx.fillText(r.ok ? 'PASS' : 'FAIL', 40, 160 + i * 36);
      ctx.fillStyle = '#fff7e6';
      ctx.fillText(`${r.name} — ${r.detail}`, 120, 160 + i * 36);
    });
  }

  return {
    render(ctx, state, t) {
      // Camera follows the player, clamped to the world.
      const p = state.player;
      const camX = Math.max(0, Math.min(WORLD_W - VIEW_W, p.x - VIEW_W / 2 + Math.cos(p.angle) * 60));
      const camY = Math.max(0, Math.min(WORLD_H - VIEW_H, p.y - VIEW_H / 2 + Math.sin(p.angle) * 60));
      // Sunset sky wash at the screen edges, drawn in screen space first.
      const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      sky.addColorStop(0, '#ff9d5c');
      sky.addColorStop(0.5, '#ff7e6b');
      sky.addColorStop(1, '#b34a7d');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.save();
      ctx.translate(-camX, -camY);
      drawWorld(ctx, state, t);
      ctx.restore();
      // A soft vignette of the sunset over the edges.
      const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85);
      vig.addColorStop(0, 'rgba(255,120,80,0)');
      vig.addColorStop(1, 'rgba(255,110,70,0.20)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      if (state.phase === 'title') drawTitle(ctx, state);
      else if (state.phase === 'countdown') { drawHUD(ctx, state); drawCountdown(ctx, state); }
      else if (state.phase === 'racing') drawHUD(ctx, state);
      else if (state.phase === 'paused') { drawHUD(ctx, state); drawPaused(ctx); }
      else if (state.phase === 'over') drawResults(ctx, state);
      if (state.selftestResults) drawSelftest(ctx, state.selftestResults);
    },
  };
}

export { fmtTime, ordinal };
