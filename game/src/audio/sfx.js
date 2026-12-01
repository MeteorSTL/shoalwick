// Pure WebAudio procedural sound effects and coastal ambience (zero external audio files).

function createNoiseBuffer(ctx, seconds = 2) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    // Soft pink-tinted noise for organic coastal/wood/rain timbre
    last = (last + 0.06 * white) / 1.06;
    data[i] = white * 0.45 + last * 1.4;
  }
  return buffer;
}

export function createAudio({ muted = false } = {}) {
  return {
    ctx: null,
    master: null,
    noiseBuffer: null,
    surfGain: null,
    rainGain: null,
    nightGain: null,
    muted,
    crackleCooldown: 0,
  };
}

export function setMuted(audio, muted) {
  audio.muted = Boolean(muted);
  if (audio.master && audio.ctx) {
    audio.master.gain.setTargetAtTime(audio.muted ? 0 : 0.45, audio.ctx.currentTime, 0.04);
  }
}

export function unlockAudio(audio) {
  if (audio.muted) return;
  const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AudioCtx) return;

  if (!audio.ctx) {
    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = audio.muted ? 0 : 0.45;
    master.connect(ctx.destination);

    const noiseBuffer = createNoiseBuffer(ctx, 2.5);

    // Continuous coastal surf bed (lowpass noise with slow tidal LFO)
    const surfSrc = ctx.createBufferSource();
    surfSrc.buffer = noiseBuffer;
    surfSrc.loop = true;
    const surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 340;
    const surfGain = ctx.createGain();
    surfGain.gain.value = 0.06;
    const surfLfo = ctx.createOscillator();
    surfLfo.frequency.value = 0.14;
    const surfLfoGain = ctx.createGain();
    surfLfoGain.gain.value = 110;
    surfLfo.connect(surfLfoGain);
    surfLfoGain.connect(surfFilter.frequency);
    surfSrc.connect(surfFilter);
    surfFilter.connect(surfGain);
    surfGain.connect(master);
    surfSrc.start();
    surfLfo.start();

    // Rain hiss bed (bandpass noise, faded in during rain)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuffer;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 2600;
    rainFilter.Q.value = 0.7;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(master);
    rainSrc.start();

    // Subtle deep night fog drone (62Hz sine)
    const nightOsc = ctx.createOscillator();
    nightOsc.type = 'sine';
    nightOsc.frequency.value = 62;
    const nightGain = ctx.createGain();
    nightGain.gain.value = 0;
    nightOsc.connect(nightGain);
    nightGain.connect(master);
    nightOsc.start();

    audio.ctx = ctx;
    audio.master = master;
    audio.noiseBuffer = noiseBuffer;
    audio.surfGain = surfGain;
    audio.rainGain = rainGain;
    audio.nightGain = nightGain;
  }

  if (audio.ctx.state === 'suspended') {
    audio.ctx.resume().catch(() => {});
  }
}

function playTone(audio, { type = 'sine', freqStart, freqEnd = freqStart, duration = 0.12, gain = 0.2, delay = 0 }) {
  const ctx = audio.ctx;
  if (!ctx || audio.muted) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
  }
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(gain, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(g);
  g.connect(audio.master);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playNoiseBurst(audio, { filterType = 'bandpass', freq = 900, freqEnd = freq, q = 1.2, duration = 0.12, gain = 0.22, delay = 0 }) {
  const ctx = audio.ctx;
  if (!ctx || !audio.noiseBuffer || audio.muted) return;
  const now = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = audio.noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(freq, now);
  if (freqEnd !== freq) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, freqEnd), now + duration);
  }
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(gain, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  src.connect(filter);
  filter.connect(g);
  g.connect(audio.master);
  src.start(now, Math.random() * 0.8);
  src.stop(now + duration + 0.02);
}

export function playGatherSound(audio, item) {
  if (item === 'stone') {
    playTone(audio, { type: 'triangle', freqStart: 1180, freqEnd: 740, duration: 0.08, gain: 0.18 });
    playNoiseBurst(audio, { freq: 2400, q: 2.2, duration: 0.07, gain: 0.16 });
  } else if (item === 'fish') {
    playNoiseBurst(audio, { freq: 1200, freqEnd: 520, q: 1.5, duration: 0.14, gain: 0.18 });
    playTone(audio, { type: 'sine', freqStart: 420, freqEnd: 680, duration: 0.11, gain: 0.14, delay: 0.04 });
  } else if (item === 'mistglass') {
    playTone(audio, { type: 'sine', freqStart: 1046, freqEnd: 1568, duration: 0.22, gain: 0.16 });
  } else {
    // Wood / reed / berries warm woody chop + rising pickup pluck
    playNoiseBurst(audio, { freq: 480, q: 1.4, duration: 0.08, gain: 0.2 });
    playTone(audio, { type: 'triangle', freqStart: 160, freqEnd: 82, duration: 0.09, gain: 0.22 });
    playTone(audio, { type: 'triangle', freqStart: 540, freqEnd: 760, duration: 0.09, gain: 0.12, delay: 0.05 });
  }
}

export function playEventSounds(audio, state) {
  if (!audio.ctx || audio.muted || !state.events || state.events.length === 0) return;

  for (const ev of state.events) {
    switch (ev.type) {
      case 'gather':
        playGatherSound(audio, ev.item);
        break;
      case 'swing':
      case 'strike':
        playNoiseBurst(audio, { freq: 1500, freqEnd: 420, q: 1.4, duration: 0.1, gain: 0.14 });
        break;
      case 'snared':
      case 'snare':
      case 'trap':
        playTone(audio, { type: 'triangle', freqStart: 780, freqEnd: 240, duration: 0.14, gain: 0.22 });
        playNoiseBurst(audio, { freq: 1800, freqEnd: 600, q: 2.2, duration: 0.1, gain: 0.2 });
        break;
      case 'rearm':
        playTone(audio, { type: 'triangle', freqStart: 520, freqEnd: 740, duration: 0.08, gain: 0.16 });
        break;
      case 'hit':
        playTone(audio, { type: 'sine', freqStart: 170, freqEnd: 52, duration: 0.12, gain: 0.28 });
        playNoiseBurst(audio, { freq: 1400, freqEnd: 420, q: 1.1, duration: 0.1, gain: 0.2 });
        break;
      case 'kill':
        playTone(audio, { type: 'triangle', freqStart: 340, freqEnd: 135, duration: 0.24, gain: 0.14 });
        break;
      case 'kill':
        playTone(audio, { type: 'triangle', freqStart: 420, freqEnd: 180, duration: 0.26, gain: 0.22 });
        playTone(audio, { type: 'sine', freqStart: 780, freqEnd: 1046, duration: 0.22, gain: 0.14, delay: 0.06 });
        playNoiseBurst(audio, { freq: 920, freqEnd: 320, q: 1.4, duration: 0.24, gain: 0.18 });
        break;
      case 'bait':
        playNoiseBurst(audio, { freq: 1050, freqEnd: 460, q: 1.5, duration: 0.1, gain: 0.14 });
        break;
      case 'spoil':
        playTone(audio, { type: 'sawtooth', freqStart: 210, freqEnd: 115, duration: 0.16, gain: 0.1 });
        break;
      case 'slam':
        playTone(audio, { type: 'sine', freqStart: 64, freqEnd: 26, duration: 0.22, gain: 0.32 });
        playNoiseBurst(audio, { freq: 540, freqEnd: 160, q: 1.0, duration: 0.18, gain: 0.28 });
        break;
      case 'hiss':
        playNoiseBurst(audio, { freq: 2600, freqEnd: 1850, q: 5.5, duration: 0.18, gain: 0.16 });
        break;
      case 'break':
        playTone(audio, { type: 'sawtooth', freqStart: 110, freqEnd: 38, duration: 0.18, gain: 0.22 });
        playNoiseBurst(audio, { freq: 620, freqEnd: 180, q: 0.9, duration: 0.22, gain: 0.26 });
        break;
      case 'damage':
        playTone(audio, { type: 'sawtooth', freqStart: 120, freqEnd: 46, duration: 0.16, gain: 0.24 });
        playNoiseBurst(audio, { filterType: 'lowpass', freq: 520, duration: 0.14, gain: 0.22 });
        break;
      case 'death':
        playTone(audio, { type: 'sawtooth', freqStart: 180, freqEnd: 44, duration: 0.55, gain: 0.22 });
        playTone(audio, { type: 'sine', freqStart: 135, freqEnd: 38, duration: 0.65, gain: 0.2, delay: 0.08 });
        break;
      case 'build':
        playTone(audio, { type: 'triangle', freqStart: 140, freqEnd: 78, duration: 0.09, gain: 0.24 });
        playTone(audio, { type: 'triangle', freqStart: 180, freqEnd: 96, duration: 0.1, gain: 0.2, delay: 0.07 });
        break;
      case 'craft':
        playTone(audio, { type: 'sine', freqStart: 587, duration: 0.11, gain: 0.15, delay: 0 });
        playTone(audio, { type: 'sine', freqStart: 740, duration: 0.12, gain: 0.15, delay: 0.06 });
        playTone(audio, { type: 'sine', freqStart: 880, duration: 0.2, gain: 0.16, delay: 0.12 });
        break;
      case 'fuel':
      case 'torch':
        playNoiseBurst(audio, { freq: 340, freqEnd: 1100, q: 1.3, duration: 0.24, gain: 0.22 });
        playTone(audio, { type: 'triangle', freqStart: 320, freqEnd: 520, duration: 0.14, gain: 0.12, delay: 0.05 });
        break;
      case 'cook':
        playNoiseBurst(audio, { freq: 2100, q: 1.8, duration: 0.18, gain: 0.15 });
        playTone(audio, { type: 'sine', freqStart: 660, freqEnd: 880, duration: 0.16, gain: 0.14, delay: 0.06 });
        break;
      case 'eat':
        playNoiseBurst(audio, { freq: 1500, q: 2.0, duration: 0.05, gain: 0.14, delay: 0 });
        playNoiseBurst(audio, { freq: 1300, q: 2.0, duration: 0.05, gain: 0.14, delay: 0.08 });
        break;
      case 'phase':
        if (ev.phase === 'dusk' || ev.phase === 'night') {
          playTone(audio, { type: 'sine', freqStart: 220, freqEnd: 164, duration: 0.45, gain: 0.14 });
        } else if (ev.phase === 'dawn') {
          playTone(audio, { type: 'sine', freqStart: 440, freqEnd: 587, duration: 0.35, gain: 0.14 });
        }
        break;
      case 'actionFailed':
        playTone(audio, { type: 'square', freqStart: 190, freqEnd: 140, duration: 0.09, gain: 0.08 });
        break;
      default:
        break;
    }
  }
}

export function updateAmbience(audio, state, dt = 1 / 60) {
  if (!audio.ctx || audio.muted) return;
  const now = audio.ctx.currentTime;

  const weatherIntensity = Number.isFinite(state.weather?.intensity) ? state.weather.intensity : 0.75;
  const targetRain = state.weather?.kind === 'rain'
    ? 0.16 * Math.max(0.25, weatherIntensity)
    : state.weather?.kind === 'snow'
      ? 0.08 * Math.max(0.25, weatherIntensity)
      : 0;
  audio.rainGain.gain.setTargetAtTime(targetRain, now, 0.35);

  const isDark = state.time.phase === 'night' || state.time.phase === 'dusk';
  const targetNight = isDark ? 0.055 * (state.time.fog || 0.5) : 0;
  audio.nightGain.gain.setTargetAtTime(targetNight, now, 0.5);

  // Subtle campfire crackle when player stands near a lit fire
  audio.crackleCooldown = Math.max(0, audio.crackleCooldown - dt);
  if (audio.crackleCooldown <= 0) {
    let nearLitFire = false;
    for (const b of state.buildings) {
      if (b.kind === 'campfire' && b.fuel > 0) {
        if (Math.hypot(b.x - state.player.x, b.y - state.player.y) < 170) {
          nearLitFire = true;
          break;
        }
      }
    }
    if (nearLitFire && Math.random() < 0.35) {
      playNoiseBurst(audio, { filterType: 'highpass', freq: 2400, duration: 0.025, gain: 0.06 });
      audio.crackleCooldown = 0.25 + Math.random() * 0.45;
    }
  }
}
