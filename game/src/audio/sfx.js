// Pure WebAudio procedural sound effects and coastal ambience (zero external audio files).

function makeNoise(ctx, sec = 2.2) {
  const len = Math.floor(ctx.sampleRate * sec);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i += 1) { const w = Math.random() * 2 - 1; last = (last + 0.06 * w) / 1.06; d[i] = w * 0.45 + last * 1.4; }
  return buf;
}

export function createAudio({ muted = false } = {}) {
  return { ctx: null, master: null, noise: null, rainGain: null, nightGain: null, muted, crackle: 0 };
}

export function setMuted(audio, muted) {
  audio.muted = Boolean(muted);
  if (audio.master && audio.ctx) audio.master.gain.setTargetAtTime(audio.muted ? 0 : 0.45, audio.ctx.currentTime, 0.04);
}

export function unlockAudio(audio) {
  if (audio.muted) return;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return;
  if (!audio.ctx) {
    const ctx = new AC();
    const master = ctx.createGain(); master.gain.value = 0.45; master.connect(ctx.destination);
    const noise = makeNoise(ctx);
    const loop = (type, freq, q, g0) => {
      const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain(); g.gain.value = g0;
      s.connect(f); f.connect(g); g.connect(master); s.start();
      return { f, g };
    };
    const surf = loop('lowpass', 340, 0.7, 0.06);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.14;
    const lg = ctx.createGain(); lg.gain.value = 110; lfo.connect(lg); lg.connect(surf.f.frequency); lfo.start();
    const rain = loop('bandpass', 2600, 0.7, 0);
    const nOsc = ctx.createOscillator(); nOsc.type = 'sine'; nOsc.frequency.value = 62;
    const nGain = ctx.createGain(); nGain.gain.value = 0; nOsc.connect(nGain); nGain.connect(master); nOsc.start();
    Object.assign(audio, { ctx, master, noise, rainGain: rain.g, nightGain: nGain });
  }
  if (audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
}

function tone(a, type, f0, f1, dur, gain, d = 0) {
  const ctx = a.ctx; if (!ctx || a.muted) return;
  const t = ctx.currentTime + d;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(a.master); o.start(t); o.stop(t + dur + 0.02);
}

function burst(a, ft, f0, f1, q, dur, gain, d = 0) {
  const ctx = a.ctx; if (!ctx || !a.noise || a.muted) return;
  const t = ctx.currentTime + d;
  const s = ctx.createBufferSource(); s.buffer = a.noise;
  const f = ctx.createBiquadFilter(); f.type = ft; f.frequency.setValueAtTime(f0, t); f.Q.value = q;
  if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(a.master); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
}

// Compact procedural sound recipes: ['t', type, f0, f1, dur, gain, delay] | ['n', filter, f0, f1, q, dur, gain, delay]
const SFX = {
  swing: [['n', 'bandpass', 1500, 420, 1.4, 0.1, 0.14]],
  dash: [['n', 'bandpass', 950, 2200, 1.2, 0.14, 0.18], ['t', 'sine', 240, 420, 0.1, 0.12]],
  throw: [['n', 'bandpass', 1900, 620, 1.8, 0.12, 0.18], ['t', 'triangle', 480, 260, 0.1, 0.12]],
  pierce: [['t', 'sawtooth', 260, 62, 0.18, 0.28], ['n', 'bandpass', 2400, 520, 1.3, 0.16, 0.24]],
  snared: [['t', 'triangle', 780, 240, 0.14, 0.22], ['n', 'bandpass', 1800, 600, 2.2, 0.1, 0.2]],
  rearm: [['t', 'triangle', 520, 740, 0.08, 0.15]],
  transfer: [['t', 'triangle', 520, 740, 0.08, 0.15]],
  capture: [['t', 'sine', 520, 780, 0.12, 0.16], ['t', 'sine', 780, 1040, 0.16, 0.14, 0.07]],
  hit: [['t', 'sine', 170, 52, 0.12, 0.28], ['n', 'bandpass', 1400, 420, 1.1, 0.1, 0.2]],
  bossSpawn: [['t', 'sawtooth', 92, 46, 0.72, 0.26], ['t', 'sine', 62, 34, 0.85, 0.28, 0.04]],
  stakeHit: [['t', 'triangle', 260, 95, 0.1, 0.2], ['n', 'bandpass', 1650, 520, 1.6, 0.09, 0.18]],
  heal: [['t', 'sine', 523, 659, 0.16, 0.15], ['t', 'sine', 659, 880, 0.22, 0.15, 0.08]],
  bait: [['n', 'bandpass', 1050, 460, 1.5, 0.1, 0.14], ['t', 'triangle', 460, 620, 0.08, 0.1]],
  drop: [['t', 'triangle', 220, 110, 0.07, 0.14]],
  spoil: [['t', 'sawtooth', 210, 115, 0.16, 0.1]],
  boarCharge: [['t', 'sawtooth', 145, 72, 0.18, 0.22], ['n', 'bandpass', 420, 220, 1.4, 0.16, 0.2]],
  slam: [['t', 'sine', 64, 26, 0.22, 0.32], ['n', 'bandpass', 540, 160, 1, 0.18, 0.28]],
  hiss: [['n', 'bandpass', 2600, 1850, 5.5, 0.18, 0.16]],
  break: [['t', 'sawtooth', 110, 38, 0.18, 0.22], ['n', 'bandpass', 620, 180, 0.9, 0.22, 0.26]],
  damage: [['t', 'sawtooth', 120, 46, 0.16, 0.24], ['n', 'lowpass', 520, 520, 1, 0.14, 0.22]],
  death: [['t', 'sawtooth', 180, 44, 0.55, 0.22], ['t', 'sine', 135, 38, 0.65, 0.2, 0.08]],
  build: [['t', 'triangle', 140, 78, 0.09, 0.24], ['t', 'triangle', 180, 96, 0.1, 0.2, 0.07]],
  craft: [['t', 'sine', 587, 587, 0.11, 0.15], ['t', 'sine', 740, 740, 0.12, 0.15, 0.06], ['t', 'sine', 880, 880, 0.2, 0.16, 0.12]],
  fuel: [['n', 'bandpass', 340, 1100, 1.3, 0.24, 0.22], ['t', 'triangle', 320, 520, 0.14, 0.12, 0.05]],
  repair: [['t', 'triangle', 392, 587, 0.14, 0.18], ['t', 'sine', 784, 988, 0.18, 0.14, 0.06]],
  lighthouseRepaired: [['t', 'sine', 392, 392, 0.3, 0.18], ['t', 'sine', 523, 523, 0.35, 0.18, 0.08], ['t', 'sine', 659, 784, 0.48, 0.2, 0.16]],
  cook: [['n', 'bandpass', 2100, 2100, 1.8, 0.18, 0.15], ['t', 'sine', 660, 880, 0.16, 0.14, 0.06]],
  eat: [['n', 'bandpass', 1500, 1500, 2, 0.05, 0.14], ['n', 'bandpass', 1300, 1300, 2, 0.05, 0.14, 0.08]],
  actionFailed: [['t', 'square', 190, 140, 0.09, 0.08]],
};
SFX.torch = SFX.fuel;
SFX.snare = SFX.snared;
SFX.strike = SFX.swing;

function playRecipe(audio, list) {
  for (const s of list) {
    if (s[0] === 't') tone(audio, s[1], s[2], s[3], s[4], s[5], s[6] || 0);
    else burst(audio, s[1], s[2], s[3], s[4], s[5], s[6], s[7] || 0);
  }
}

export function playGatherSound(audio, item) {
  if (item === 'stone') playRecipe(audio, [['t', 'triangle', 1180, 740, 0.08, 0.18], ['n', 'bandpass', 2400, 2400, 2.2, 0.07, 0.16]]);
  else if (item === 'fish') playRecipe(audio, [['n', 'bandpass', 1200, 520, 1.5, 0.14, 0.18], ['t', 'sine', 420, 680, 0.11, 0.14, 0.04]]);
  else if (item === 'mistglass') tone(audio, 'sine', 1046, 1568, 0.22, 0.16);
  else playRecipe(audio, [['n', 'bandpass', 480, 480, 1.4, 0.08, 0.2], ['t', 'triangle', 160, 82, 0.09, 0.22], ['t', 'triangle', 540, 760, 0.09, 0.12, 0.05]]);
}

export function playEventSounds(audio, state) {
  if (!audio.ctx || audio.muted || !state.events?.length) return;
  for (const ev of state.events) {
    if (ev.type === 'gather' || ev.type === 'produce') playGatherSound(audio, ev.item);
    else if (ev.type === 'kill') {
      playRecipe(audio, ev.kind === 'wickeater'
        ? [['t', 'sawtooth', 110, 32, 0.75, 0.3], ['t', 'sine', 523, 784, 0.45, 0.18, 0.12], ['t', 'sine', 784, 1046, 0.55, 0.16, 0.24], ['n', 'bandpass', 1200, 280, 1.2, 0.55, 0.24]]
        : [['t', 'triangle', 420, 180, 0.26, 0.22], ['t', 'sine', 780, 1046, 0.22, 0.14, 0.06], ['n', 'bandpass', 920, 320, 1.4, 0.24, 0.18]]);
    } else if (ev.type === 'phase') {
      if (ev.phase === 'dusk' || ev.phase === 'night') tone(audio, 'sine', 220, 164, 0.45, 0.14);
      else if (ev.phase === 'dawn') tone(audio, 'sine', 440, 587, 0.35, 0.14);
    } else if (ev.type === 'lighthouseRepair') {
      playRecipe(audio, ev.repaired ? SFX.lighthouseRepaired : SFX.repair);
    } else if (ev.type === 'hit' && (ev.pierce || ev.lunge || ev.dashStrike)) {
      playRecipe(audio, SFX.pierce);
    } else if (SFX[ev.type]) playRecipe(audio, SFX[ev.type]);
  }
}

export function updateAmbience(audio, state, dt = 1 / 60) {
  if (!audio.ctx || audio.muted) return;
  const now = audio.ctx.currentTime;
  const wi = Number.isFinite(state.weather?.intensity) ? state.weather.intensity : 0.75;
  const k = state.weather?.kind;
  audio.rainGain.gain.setTargetAtTime(k === 'rain' ? 0.16 * Math.max(0.25, wi) : k === 'snow' ? 0.08 * Math.max(0.25, wi) : 0, now, 0.35);
  const dark = state.time.phase === 'night' || state.time.phase === 'dusk';
  audio.nightGain.gain.setTargetAtTime(dark ? 0.055 * (state.time.fog || 0.5) : 0, now, 0.5);
  audio.crackle = Math.max(0, audio.crackle - dt);
  if (audio.crackle <= 0 && state.buildings.some((b) => b.kind === 'campfire' && b.fuel > 0 && Math.hypot(b.x - state.player.x, b.y - state.player.y) < 170) && Math.random() < 0.35) {
    burst(audio, 'highpass', 2400, 2400, 1, 0.025, 0.06);
    audio.crackle = 0.25 + Math.random() * 0.45;
  }
}
