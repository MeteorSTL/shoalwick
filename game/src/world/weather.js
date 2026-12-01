import { STEP, WEATHER } from '../config.js';
import { createRng } from '../rng.js';

export function createWeather() {
  return { kind: 'clear', intensity: WEATHER.intensity.clear, snowCover: 0 };
}

export function weatherKindForDay(seed, day) {
  if (day <= 1) return 'clear';
  const sample = createRng(seed, `weather:${day}`)();
  const fogCutoff = WEATHER.rainChance + WEATHER.fogChance;
  if (sample < WEATHER.rainChance) return 'rain';
  if (sample < fogCutoff) return 'fog';
  if (sample < fogCutoff + WEATHER.snowChance) return 'snow';
  return 'clear';
}

export function updateWeather(state) {
  const kind = weatherKindForDay(state.seed, state.time.day);
  const intensity = WEATHER.intensity[kind];
  state.weather.intensity = intensity;
  if (state.weather.kind === kind) return;
  state.weather.kind = kind;
  state.events.push({ type: 'weather', kind, intensity });
}

export function updateSnowCover(weather) {
  if (weather.kind === 'snow') weather.snowCover = Math.min(1, weather.snowCover + STEP / WEATHER.snowBuildSeconds);
  else if (weather.snowCover > 0) weather.snowCover = Math.max(0, weather.snowCover - STEP / WEATHER.snowMeltSeconds);
}
