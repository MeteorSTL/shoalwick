// World-space particles, combat slash arcs, and crisp floating pickup/damage popups.

import { ITEMS } from '../config.js';
import { addCameraShake } from './camera.js';

const MAX_PARTICLES = 180;
const MAX_POPUPS = 16;

export function createParticleSystem() {
  return {
    particles: [],
    popups: [],
    slashes: [],
    counter: 1,
  };
}

function pseudoRand(sys) {
  sys.counter = (sys.counter * 1664525 + 1013904223) >>> 0;
  return sys.counter / 0xffffffff;
}

function pushParticle(sys, p) {
  if (sys.particles.length >= MAX_PARTICLES) {
    sys.particles.shift();
  }
  sys.particles.push(p);
}

export function addFloatingText(sys, x, y, text, color = '#FFE5A0') {
  if (sys.popups.length >= MAX_POPUPS) {
    sys.popups.shift();
  }
  sys.popups.push({
    x,
    y,
    text,
    color,
    age: 0,
    life: 1.05,
  });
}

function spawnBurst(sys, x, y, count, color, speedMin, speedMax, sizeMin, sizeMax, lifeMin, lifeMax, gravity = 0) {
  for (let i = 0; i < count; i += 1) {
    const angle = pseudoRand(sys) * Math.PI * 2;
    const speed = speedMin + pseudoRand(sys) * (speedMax - speedMin);
    pushParticle(sys, {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - gravity * 0.15,
      gravity,
      size: sizeMin + pseudoRand(sys) * (sizeMax - sizeMin),
      color,
      age: 0,
      life: lifeMin + pseudoRand(sys) * (lifeMax - lifeMin),
      kind: 'dot',
    });
  }
}

export function addSlashArc(sys, x, y, angle, radius = 34, color = '#EEF7FA') {
  sys.slashes.push({
    x,
    y,
    angle,
    radius,
    color,
    age: 0,
    life: 0.18,
  });
}

const GATHER_COLORS = {
  wood: '#B88D60',
  stone: '#8F9AA6',
  reed: '#A6B86C',
  berries: '#E84D4D',
  fish: '#98D4E0',
  mistglass: '#7EF2E6',
};

export function ingestEvents(sys, state, camera = null) {
  if (!state.events || state.events.length === 0) return;

  for (const ev of state.events) {
    switch (ev.type) {
      case 'gather': {
        const color = GATHER_COLORS[ev.item] || '#E8D5A7';
        spawnBurst(sys, ev.x, ev.y, 7, color, 22, 68, 2, 4, 0.25, 0.5, 40);
        const label = ITEMS[ev.item]?.label || ev.item;
        const count = ev.count || 1;
        addFloatingText(sys, ev.x, ev.y - 12, `+${count} ${label}`, '#FFF2C2');
        break;
      }
      case 'swing':
      case 'strike': {
        const angle = Number.isFinite(ev.angle) ? ev.angle : Math.atan2(state.player.facingY || 0, state.player.facingX || 1);
        const rad = Number.isFinite(ev.reach) ? Math.min(72, ev.reach * 0.56) : (ev.kind === 'spear' ? 58 : 32);
        addSlashArc(sys, state.player.x, state.player.y, angle, rad, '#EAF7FC');
        break;
      }
      case 'snared':
      case 'snare':
      case 'trap': {
        spawnBurst(sys, ev.x, ev.y, 10, '#E5C67E', 24, 72, 2, 3.8, 0.25, 0.5, 0);
        addFloatingText(sys, ev.x, ev.y - 16, 'SNARED!', '#FFE08A');
        break;
      }
      case 'rearm': {
        spawnBurst(sys, ev.x, ev.y, 6, '#D4B982', 14, 40, 1.8, 3, 0.2, 0.4, 0);
        addFloatingText(sys, ev.x, ev.y - 14, 'REARMED', '#E8D5A7');
        break;
      }
      case 'hit': {
        const isLurker = ev.kind === 'lurker';
        const sparkColor = isLurker ? '#FF6B93' : '#8CF5EA';
        spawnBurst(sys, ev.x, ev.y, 10, sparkColor, 36, 98, 2, 4.2, 0.2, 0.45, 0);
        const angle = Math.atan2(ev.y - state.player.y, ev.x - state.player.x);
        addSlashArc(sys, state.player.x, state.player.y, angle, 48, '#F2FAFC');
        if (ev.damage) {
          addFloatingText(sys, ev.x, ev.y - 16, `-${ev.damage}`, '#FFD580');
        }
        if (camera) addCameraShake(camera, isLurker ? 5 : 3);
        break;
      }
      case 'kill': {
        const isLurker = ev.kind === 'lurker';
        spawnBurst(sys, ev.x, ev.y, isLurker ? 18 : 14, isLurker ? '#FF5E88' : '#7EF2E6', 32, 115, 2.2, 5, 0.35, 0.72, 0);
        spawnBurst(sys, ev.x, ev.y, 8, '#1B3A46', 18, 60, 4, 7, 0.45, 0.85, -18);
        addFloatingText(sys, ev.x, ev.y - 18, isLurker ? 'LURKER SLAIN!' : 'MISTLING SLAIN', '#A8FFF6');
        if (camera) addCameraShake(camera, isLurker ? 8 : 5);
        break;
      }
      case 'bait': {
        spawnBurst(sys, ev.x, ev.y, 6, '#96DAE6', 16, 48, 1.8, 3.2, 0.22, 0.42, 30);
        addFloatingText(sys, ev.x, ev.y - 12, 'BAIT TOSSED', '#AEEAF5');
        break;
      }
      case 'baitFeed': {
        spawnBurst(sys, ev.x, ev.y, 6, '#7EF2E6', 18, 52, 1.6, 3.0, 0.2, 0.4, 0);
        break;
      }
      case 'spoil': {
        spawnBurst(sys, state.player.x, state.player.y - 6, 7, '#89B86A', 12, 36, 2.2, 4, 0.4, 0.7, -20);
        addFloatingText(sys, state.player.x, state.player.y - 20, 'FISH SPOILED', '#B5D98C');
        break;
      }
      case 'slam': {
        const chipColor = ev.kind === 'palisade' || ev.kind === 'dryingRack' ? '#C49462' : '#9AA6B2';
        spawnBurst(sys, ev.x, ev.y, 11, chipColor, 32, 98, 2.4, 4.8, 0.28, 0.56, 48);
        spawnBurst(sys, ev.x, ev.y, 5, '#FF6B93', 20, 62, 2, 3.6, 0.2, 0.4, 0);
        if (ev.amount) {
          addFloatingText(sys, ev.x, ev.y - 16, `-${Math.round(ev.amount)}`, '#FF94A8');
        }
        if (camera) addCameraShake(camera, 6.5);
        break;
      }
      case 'hiss': {
        spawnBurst(sys, ev.x, ev.y, 9, '#9CF7EE', 28, 80, 1.8, 3.4, 0.22, 0.42, 0);
        break;
      }
      case 'kill':
        spawnBurst(sys, ev.x, ev.y, 15, '#8DE8DF', 28, 86, 2, 4, 0.38, 0.66, 5);
        break;
      case 'bait':
        addFloatingText(sys, ev.x, ev.y - 10, 'BAIT', '#F1CE8A');
        break;
      case 'baitFeed':
        spawnBurst(sys, ev.x, ev.y, 6, '#F1CE8A', 18, 42, 1, 3, 0.2, 0.4, 30);
        break;
      case 'spoil':
        addFloatingText(sys, state.player.x, state.player.y - 18, `${ev.count} FISH SPOILED`, '#F09B8C');
        break;
      case 'break': {
        const color = ev.kind === 'palisade' || ev.kind === 'dryingRack' ? '#B88958' : '#8E99A6';
        spawnBurst(sys, ev.x, ev.y, 14, color, 28, 92, 2.5, 5, 0.35, 0.65, 50);
        if (camera) addCameraShake(camera, 6);
        break;
      }
      case 'damage': {
        spawnBurst(sys, state.player.x, state.player.y, 8, '#E64B3C', 30, 82, 2, 4, 0.22, 0.42, 0);
        addFloatingText(sys, state.player.x, state.player.y - 16, `-${Math.round(ev.amount || 10)}`, '#FF6B5E');
        if (camera) addCameraShake(camera, 7);
        break;
      }
      case 'build': {
        spawnBurst(sys, ev.x, ev.y, 10, '#D4B483', 18, 56, 2.2, 4.2, 0.25, 0.5, 0);
        addFloatingText(sys, ev.x, ev.y - 14, 'BUILT', '#A8E6A3');
        break;
      }
      case 'fuel': {
        spawnBurst(sys, ev.x, ev.y - 4, 12, '#FFB84D', 16, 62, 2, 3.8, 0.35, 0.75, -55);
        addFloatingText(sys, ev.x, ev.y - 16, 'STOKED FIRE', '#FFD074');
        break;
      }
      case 'cook': {
        const cookedLabel = ev.item === 'driedFish' ? 'DRIED FISH' : 'COOKED FISH';
        spawnBurst(sys, ev.x, ev.y - 6, 8, '#FFE5A0', 10, 36, 2, 3.5, 0.35, 0.7, -30);
        addFloatingText(sys, ev.x, ev.y - 16, cookedLabel, '#FFE08A');
        break;
      }
      case 'eat': {
        addFloatingText(sys, state.player.x, state.player.y - 16, '+HUNGER', '#A8E6A3');
        break;
      }
      case 'torch': {
        spawnBurst(sys, state.player.x, state.player.y - 4, 8, '#FFC857', 14, 48, 2, 3.5, 0.28, 0.55, -35);
        addFloatingText(sys, state.player.x, state.player.y - 18, 'TORCH LIT', '#FFD479');
        break;
      }
      case 'craft': {
        const label = ITEMS[ev.item]?.label || ev.item;
        addFloatingText(sys, state.player.x, state.player.y - 18, `CRAFTED ${label}`, '#AEE8B5');
        break;
      }
      case 'actionFailed': {
        if (ev.reason) {
          addFloatingText(sys, state.player.x, state.player.y - 18, ev.reason, '#F09B8C');
        }
        break;
      }
      default:
        break;
    }
  }
}

export function updateParticles(sys, state, dt) {
  // Subtle snow footprints behind the walking keeper during snow cover
  const snowFoot = (state.weather?.snowCover || 0) > 0.15 || state.weather?.kind === 'snow';
  if (snowFoot && state.player.moving && pseudoRand(sys) < dt * 8) {
    pushParticle(sys, {
      x: state.player.x + (pseudoRand(sys) - 0.5) * 6,
      y: state.player.y + 10,
      vx: 0,
      vy: 0,
      gravity: 0,
      size: 2.8,
      color: 'rgba(130, 162, 186, 0.45)',
      age: 0,
      life: 1.8,
      kind: 'dot',
    });
  }

  // Ambient campfire embers & rain steam puffs
  for (const b of state.buildings) {
    if (b.kind === 'campfire' && b.fuel > 0) {
      if (pseudoRand(sys) < dt * 7) {
        pushParticle(sys, {
          x: b.x + (pseudoRand(sys) - 0.5) * 10,
          y: b.y - 4,
          vx: (pseudoRand(sys) - 0.5) * 12,
          vy: -18 - pseudoRand(sys) * 24,
          gravity: -6,
          size: 1.5 + pseudoRand(sys) * 1.8,
          color: pseudoRand(sys) > 0.35 ? '#FFB347' : '#FFE082',
          age: 0,
          life: 0.65 + pseudoRand(sys) * 0.55,
          kind: 'ember',
        });
      }
      if (state.weather.kind === 'rain' && pseudoRand(sys) < dt * 4) {
        pushParticle(sys, {
          x: b.x + (pseudoRand(sys) - 0.5) * 12,
          y: b.y - 6,
          vx: (pseudoRand(sys) - 0.5) * 10,
          vy: -22 - pseudoRand(sys) * 14,
          gravity: 0,
          size: 3.5 + pseudoRand(sys) * 2.5,
          color: 'rgba(216, 232, 238, 0.42)',
          age: 0,
          life: 0.7 + pseudoRand(sys) * 0.4,
          kind: 'smoke',
        });
      }
    }
  }

  // Mistling recoil sparks when fleeing light
  for (const c of state.creatures) {
    if (c.kind === 'mistling' && c.fleeing && pseudoRand(sys) < dt * 8) {
      pushParticle(sys, {
        x: c.x + (pseudoRand(sys) - 0.5) * 8,
        y: c.y + (pseudoRand(sys) - 0.5) * 8,
        vx: (pseudoRand(sys) - 0.5) * 32,
        vy: (pseudoRand(sys) - 0.5) * 32,
        gravity: 0,
        size: 1.6 + pseudoRand(sys) * 1.4,
        color: '#9EF7EE',
        age: 0,
        life: 0.32,
        kind: 'ember',
      });
    }
  }

  for (let i = sys.particles.length - 1; i >= 0; i -= 1) {
    const p = sys.particles[i];
    p.age += dt;
    if (p.age >= p.life) {
      sys.particles.splice(i, 1);
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  for (let i = sys.popups.length - 1; i >= 0; i -= 1) {
    const pop = sys.popups[i];
    pop.age += dt;
    if (pop.age >= pop.life) {
      sys.popups.splice(i, 1);
      continue;
    }
    pop.y -= 18 * dt;
  }

  for (let i = sys.slashes.length - 1; i >= 0; i -= 1) {
    const s = sys.slashes[i];
    s.age += dt;
    if (s.age >= s.life) {
      sys.slashes.splice(i, 1);
    }
  }
}

export function drawParticles(ctx, sys) {
  for (const p of sys.particles) {
    const t = p.age / p.life;
    const alpha = Math.max(0, 1 - t);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    const r = p.kind === 'smoke' ? p.size * (1 + t * 0.9) : p.size * (1 - t * 0.4);
    ctx.arc(p.x, p.y, Math.max(0.6, r), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const s of sys.slashes) {
    const t = s.age / s.life;
    ctx.save();
    ctx.globalAlpha = Math.max(0, (1 - t) * 0.9);
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 4 * (1 - t * 0.5);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, s.angle - 0.72, s.angle + 0.72);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawFloatingTexts(ctx, sys) {
  if (sys.popups.length === 0) return;
  ctx.save();
  ctx.font = 'bold 11px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const pop of sys.popups) {
    const t = pop.age / pop.life;
    const alpha = t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3);
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(8, 14, 20, 0.92)';
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.restore();
}
