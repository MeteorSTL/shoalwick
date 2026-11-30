import { FOG, PHASES, STEP } from '../config.js';

const cycleSeconds = PHASES.reduce((total, phase) => total + phase.seconds, 0);
const cycleTicks = Math.round(cycleSeconds / STEP);

export function createTime() {
  return { tick: 0, elapsed: 0, day: 1, phase: 'day', phaseProgress: 0, cycleProgress: 0, fog: PHASES[0].startFog, nightsSurvived: 0, waveDay: 0 };
}

function fogRadius(strength) {
  return FOG.outerRadius - strength * (FOG.outerRadius - FOG.innerRadius);
}

export function createFog() {
  return { radius: fogRadius(PHASES[0].startFog), targetRadius: fogRadius(PHASES[0].endFog) };
}

export function advanceTime(state) {
  const { time, fog } = state;
  time.tick += 1;
  time.elapsed = time.tick * STEP;
  time.day = 1 + Math.floor(time.tick / cycleTicks);
  const cycleTick = time.tick % cycleTicks;
  time.cycleProgress = cycleTick / cycleTicks;

  let offset = cycleTick;
  for (const phase of PHASES) {
    const duration = Math.round(phase.seconds / STEP);
    if (offset >= duration) {
      offset -= duration;
      continue;
    }
    time.phaseProgress = offset / duration;
    time.fog = phase.startFog + (phase.endFog - phase.startFog) * time.phaseProgress;
    fog.radius = fogRadius(time.fog);
    fog.targetRadius = fogRadius(phase.endFog);
    if (time.phase === phase.kind) return false;
    time.phase = phase.kind;
    if (phase.kind === 'dawn') time.nightsSurvived += 1;
    state.events.push({ type: 'phase', phase: time.phase, day: time.day });
    return true;
  }
  return false;
}
