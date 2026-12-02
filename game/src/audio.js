// SENJA SPRINT — audio.js
// All sound is synthesized with WebAudio: no audio files, no network. An
// engine hum whose pitch follows the player's speed, plus short blips for
// the countdown, checkpoints, laps, boosts and bumps. Everything is guarded
// so a browser without audio (or a headless screenshot run) simply stays
// silent instead of throwing.

export function makeAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;
  let started = false;

  function ensure() {
    if (started) return ctx !== null;
    started = true;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 60;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  function blip(freq, dur, type, vol, when = 0) {
    if (!ensure() || muted || !ctx) return;
    try {
      const t = ctx.currentTime + when;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch { /* silent */ }
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    setMuted(m) { muted = m; if (engineGain && ctx) engineGain.gain.value = 0; },
    isMuted() { return muted; },
    engine(speed, topSpeed) {
      if (!ensure() || muted || !ctx || !engineOsc || !engineGain) return;
      try {
        const f = speed / Math.max(topSpeed, 1);
        engineOsc.frequency.value = 55 + f * 165;
        engineGain.gain.value = 0.045 + f * 0.05;
      } catch { /* silent */ }
    },
    engineOff() { if (engineGain && ctx) engineGain.gain.value = 0; },
    countBeep(final) {
      blip(final ? 880 : 440, final ? 0.45 : 0.18, 'square', 0.12);
    },
    checkpoint() { blip(660, 0.12, 'sine', 0.14); blip(990, 0.16, 'sine', 0.12, 0.08); },
    lap() {
      blip(523, 0.14, 'triangle', 0.16);
      blip(659, 0.14, 'triangle', 0.16, 0.12);
      blip(784, 0.3, 'triangle', 0.16, 0.24);
    },
    boost() {
      if (!ensure() || muted || !ctx) return;
      try {
        const t = ctx.currentTime;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(220, t);
        o.frequency.exponentialRampToValueAtTime(880, t + 0.35);
        g.gain.setValueAtTime(0.14, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.42);
      } catch { /* silent */ }
    },
    thud() { blip(90, 0.18, 'sine', 0.2); },
  };
}
