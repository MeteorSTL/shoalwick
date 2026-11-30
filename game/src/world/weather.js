import { WEATHER } from '../config.js';
import { createRng } from '../rng.js';

export function createWeather() {
  return { kind: 'clear', intensity: WEATHER.intensity.clear };
}

export function updateWeather(state) {
  const sample = createRng(state.seed, `weather:${state.time.day}`)();
  let kind = 'clear';
  if (sample < WEATHER.rainChance) kind = 'rain';
  else if (sample < WEATHER.rainChance + WEATHER.fogChance) kind = 'fog';
  const intensity = WEATHER.intensity[kind];
  state.weather.intensity = intensity;
  if (state.weather.kind === kind) return;
  state.weather.kind = kind;
  state.events.push({ type: 'weather', kind, intensity });
}
