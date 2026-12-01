// Pure WebAudio procedural sound effects and coastal ambience (zero external audio files).

function makeNoise(ctx, sec = 2.2) {
  const len = Math.floor(ctx.sampleRate * sec);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i += 1) {
    const w = Math.random() * 2 - 1;
    last = (last + 0.06 * w) / 1.06;
    d[i] = w * 0.45 + last * 1.4;
  }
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
    const master = ctx.createGain();
    master.gain.value = 0.45;
    master.connect(ctx.destination);
    const noise = makeNoise(ctx);

    const loopNoise = (type, freq, q, gainVal) => {
      const src = ctx.createBufferSource();
      src.buffer = noise; src.loop = true;
      const flt = ctx.createBiquadFilter();
      flt.type = type; flt.frequency.value = freq; flt.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = gainVal;
      src.connect(flt); flt.connect(g); g.connect(master);
      src.start();
      return { flt, g };
    };

    const surf = loopNoise('lowpass', 340, 0.7, 0.06);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lg = ctx.createGain(); lg.gain.value = 110;
    lfo.connect(lg); lg.connect(surf.flt.frequency); lfo.start();

    const rain = loopNoise('bandpass', 2600, 0.7, 0);

    const nOsc = ctx.createOscillator();
    nOsc.type = 'sine'; nOsc.frequency.value = 62;
    const nGain = ctx.createGain(); nGain.gain.value = 0;
    nOsc.connect(nGain); nGain.connect(master); nOsc.start();

    Object.assign(audio, { ctx, master, noise, rainGain: rain.g, nightGain: nGain });
  }
  if (audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
}

function tone(audio, type, f0, f1, dur, gain, delay = 0) {
  const ctx = audio.ctx;
  if (!ctx || audio.muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(audio.master);
  o.start(t); o.stop(t + dur + 0.02);
}

function burst(audio, ftype, f0, f1, q, dur, gain, delay = 0) {
  const ctx = audio.ctx;
  if (!ctx || !audio.noise || audio.muted) return;
  const t = ctx.currentTime + delay;
  const s = ctx.createBufferSource();
  s.buffer = audio.noise;
  const f = ctx.createBiquadFilter();
  f.type = ftype; f.frequency.setValueAtTime(f0, t); f.Q.value = q;
  if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(audio.master);
  s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
}

export function playGatherSound(audio, item) {
  if (item === 'stone') {
    tone(audio, 'triangle', 1180, 740, 0.08, 0.18);
    burst(audio, 'bandpass', 2400, 2400, 2.2, 0.07, 0.16);
  } else if (item === 'fish') {
    burst(audio, 'bandpass', 1200, 520, 1.5, 0.14, 0.18);
    tone(audio, 'sine', 420, 680, 0.11, 0.14, 0.04);
  } else if (item === 'mistglass') {
    tone(audio, 'sine', 1046, 1568, 0.22, 0.16);
  } else {
    burst(audio, 'bandpass', 480, 480, 1.4, 0.08, 0.2);
    tone(audio, 'triangle', 160, 82, 0.09, 0.22);
    tone(audio, 'triangle', 540, 760, 0.09, 0.12, 0.05);
  }
}

export function playEventSounds(audio, state) {
  if (!audio.ctx || audio.muted || !state.events?.length) return;
  for (const ev of state.events) {
    switch (ev.type) {
      case 'gather': case 'produce': playGatherSound(audio, ev.item); break;
      case 'swing': case 'strike': burst(audio, 'bandpass', 1500, 420, 1.4, 0.1, 0.14); break;
      case 'snared': case 'snare': case 'trap':
        tone(audio, 'triangle', 780, 240, 0.14, 0.22);
        burst(audio, 'bandpass', 1800, 600, 2.2, 0.1, 0.2);
        break;
      case 'rearm': case 'transfer': tone(audio, 'triangle', 520, 740, 0.08, 0.15); break;
      case 'capture':
        tone(audio, 'sine', 520, 780, 0.12, 0.16);
        tone(audio, 'sine', 780, 1040, 0.16, 0.14, 0.07);
        break;
      case 'hit':
        tone(audio, 'sine', 170, 52, 0.12, 0.28);
        burst(audio, 'bandpass', 1400, 420, 1.1, 0.1, 0.2);
        break;
      case 'kill':
        if (ev.kind === 'wickeater') {
          tone(audio, 'sawtooth', 120, 34, 0.55, 0.28);
          tone(audio, 'sine', 523, 784, 0.35, 0.18, 0.1);
        } else {
          tone(audio, 'triangle', 420, 180, 0.26, 0.22);
          tone(audio, 'sine', 780, 1046, 0.22, 0.14, 0.06);
        }
        burst(audio, 'bandpass', 920, 320, 1.4, 0.24, 0.18);
        break;
      case 'boss': case 'bossSpawn':
        tone(audio, 'sawtooth', 92, 46, 0.72, 0.26);
        tone(audio, 'sine', 62, 34, 0.85, 0.28, 0.04);
        break;
      case 'spike': case 'stake': case 'stakeHit':
        tone(audio, 'triangle', 260, 95, 0.1, 0.2);
        burst(audio, 'bandpass', 1650, 520, 1.6, 0.09, 0.18);
        break;
      case 'heal':
        tone(audio, 'sine', 523, 659, 0.16, 0.15);
        tone(audio, 'sine', 659, 880, 0.22, 0.15, 0.08);
        break;
      case 'bait': burst(audio, 'bandpass', 1050, 460, 1.5, 0.1, 0.14); break;
      case 'spoil': tone(audio, 'sawtooth', 210, 115, 0.16, 0.1); break;
      case 'boarCharge':
        tone(audio, 'sawtooth', 145, 72, 0.18, 0.22);
        burst(audio, 'bandpass', 420, 220, 1.4, 0.16, 0.2);
        break;
      case 'slam':
        tone(audio, 'sine', 64, 26, 0.22, 0.32);
        burst(audio, 'bandpass', 540, 160, 1, 0.18, 0.28);
        break;
      case 'hiss': burst(audio, 'bandpass', 2600, 1850, 5.5, 0.18, 0.16); break;
      case 'break':
        tone(audio, 'sawtooth', 110, 38, 0.18, 0.22);
        burst(audio, 'bandpass', 620, 180, 0.9, 0.22, 0.26);
        break;
      case 'damage':
        tone(audio, 'sawtooth', 120, 46, 0.16, 0.24);
        burst(audio, 'lowpass', 520, 520, 1, 0.14, 0.22);
        break;
      case 'death':
        tone(audio, 'sawtooth', 180, 44, 0.55, 0.22);
        tone(audio, 'sine', 135, 38, 0.65, 0.2, 0.08);
        break;
      case 'build':
        tone(audio, 'triangle', 140, 78, 0.09, 0.24);
        tone(audio, 'triangle', 180, 96, 0.1, 0.2, 0.07);
        break;
      case 'craft':
        tone(audio, 'sine', 587, 587, 0.11, 0.15);
        tone(audio, 'sine', 740, 740, 0.12, 0.15, 0.06);
        tone(audio, 'sine', 880, 880, 0.2, 0.16, 0.12);
        break;
      case 'fuel': case 'torch':
        burst(audio, 'bandpass', 340, 1100, 1.3, 0.24, 0.22);
        tone(audio, 'triangle', 320, 520, 0.14, 0.12, 0.05);
        break;
      case 'cook':
        burst(audio, 'bandpass', 2100, 2100, 1.8, 0.18, 0.15);
        tone(audio, 'sine', 660, 880, 0.16, 0.14, 0.06);
        break;
      case 'eat':
        burst(audio, 'bandpass', 1500, 1500, 2, 0.05, 0.14);
        burst(audio, 'bandpass', 1300, 1300, 2, 0.05, 0.14, 0.08);
        break;
      case 'phase':
        if (ev.phase === 'dusk' || ev.phase === 'night') tone(audio, 'sine', 220, 164, 0.45, 0.14);
        else if (ev.phase === 'dawn') tone(audio, 'sine', 440, 587, 0.35, 0.14);
        break;
      case 'actionFailed': tone(audio, 'square', 190, 140, 0.09, 0.08); break;
      default: break;
    }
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
  if (audio.crackle <= 0) {
    const near = state.buildings.some((b) => b.kind === 'campfire' && b.fuel > 0 && Math.hypot(b.x - state.player.x, b.y - state.player.y) < 170);
    if (near && Math.random() < 0.35) {
      burst(audio, 'highpass', 2400, 2400, 1, 0.025, 0.06);
      audio.crackle = 0.25 + Math.random() * 0.45;
    }
  }
}
