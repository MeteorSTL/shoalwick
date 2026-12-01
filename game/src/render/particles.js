// World-space particles, combat slash arcs, footprints, and crisp floating popups.

import { ITEMS } from '../config.js';
import { addCameraShake } from './camera.js';

const MAX_PARTICLES = 180;
const MAX_POPUPS = 16;
const GATHER_COLORS = {
  wood: '#B88D60', stone: '#8F9AA6', reed: '#A6B86C', berries: '#E84D4D',
  fish: '#98D4E0', mistglass: '#7EF2E6', egg: '#F5EFE0', meat: '#D96259',
};

export function createParticleSystem() {
  return { particles: [], popups: [], slashes: [], counter: 1 };
}

function rand(sys) {
  sys.counter = (sys.counter * 1664525 + 1013904223) >>> 0;
  return sys.counter / 0xffffffff;
}

function push(sys, p) {
  if (sys.particles.length >= MAX_PARTICLES) sys.particles.shift();
  sys.particles.push(p);
}

export function addFloatingText(sys, x, y, text, color = '#FFE5A0') {
  if (sys.popups.length >= MAX_POPUPS) sys.popups.shift();
  sys.popups.push({ x, y, text, color, age: 0, life: 1.05 });
}

export function addSlashArc(sys, x, y, angle, radius = 34, color = '#EEF7FA') {
  sys.slashes.push({ x, y, angle, radius, color, age: 0, life: 0.18 });
}

function burst(sys, x, y, n, color, v0, v1, s0, s1, l0, l1, grav = 0) {
  for (let i = 0; i < n; i += 1) {
    const a = rand(sys) * Math.PI * 2;
    const v = v0 + rand(sys) * (v1 - v0);
    push(sys, {
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - grav * 0.15, gravity: grav,
      size: s0 + rand(sys) * (s1 - s0), color, age: 0, life: l0 + rand(sys) * (l1 - l0), kind: 'dot',
    });
  }
}

export function ingestEvents(sys, state, camera = null) {
  if (!state.events?.length) return;
  const p = state.player;
  for (const ev of state.events) {
    switch (ev.type) {
      case 'gather':
        burst(sys, ev.x, ev.y, 7, GATHER_COLORS[ev.item] || '#E8D5A7', 22, 68, 2, 4, 0.25, 0.5, 40);
        addFloatingText(sys, ev.x, ev.y - 12, `+${ev.count || 1} ${ITEMS[ev.item]?.label || ev.item}`, '#FFF2C2');
        break;
      case 'swing':
      case 'strike': {
        const a = Number.isFinite(ev.angle) ? ev.angle : Math.atan2(p.facingY || 0, p.facingX || 1);
        const r = Number.isFinite(ev.reach) ? Math.min(72, ev.reach * 0.56) : (ev.kind === 'spear' ? 58 : 32);
        addSlashArc(sys, p.x, p.y, a, r, '#EAF7FC');
        break;
      }
      case 'snared':
      case 'snare':
      case 'trap':
        burst(sys, ev.x, ev.y, 10, '#E5C67E', 24, 72, 2, 3.8, 0.25, 0.5);
        addFloatingText(sys, ev.x, ev.y - 16, 'SNARED!', '#FFE08A');
        break;
      case 'rearm':
        burst(sys, ev.x, ev.y, 6, '#D4B982', 14, 40, 1.8, 3, 0.2, 0.4);
        addFloatingText(sys, ev.x, ev.y - 14, 'REARMED', '#E8D5A7');
        break;
      case 'hit': {
        const big = ev.kind === 'lurker';
        burst(sys, ev.x, ev.y, 10, big ? '#FF6B93' : '#8CF5EA', 36, 98, 2, 4.2, 0.2, 0.45);
        addSlashArc(sys, p.x, p.y, Math.atan2(ev.y - p.y, ev.x - p.x), 48, '#F2FAFC');
        if (ev.damage) addFloatingText(sys, ev.x, ev.y - 16, `-${ev.damage}`, '#FFD580');
        if (camera) addCameraShake(camera, big ? 5 : 3);
        break;
      }
      case 'kill': {
        const boss = ev.kind === 'wickeater';
        const big = boss || ev.kind === 'lurker';
        burst(sys, ev.x, ev.y, boss ? 28 : big ? 18 : 14, boss ? '#FFB84D' : big ? '#FF5E88' : '#7EF2E6', 32, boss ? 145 : 115, 2.2, boss ? 6 : 5, 0.35, boss ? 0.95 : 0.72);
        burst(sys, ev.x, ev.y, boss ? 14 : 8, '#1B3A46', 18, 60, 4, 7, 0.45, 0.85, -18);
        addFloatingText(sys, ev.x, ev.y - 18, boss ? 'WICKEATER SLAIN!' : big ? 'LURKER SLAIN!' : 'SLAIN', boss ? '#FFE484' : '#A8FFF6');
        if (camera) addCameraShake(camera, boss ? 12 : big ? 8 : 5);
        break;
      }
      case 'boss':
      case 'bossSpawn':
        burst(sys, ev.x || p.x, ev.y || p.y, 16, '#FF4F7B', 30, 110, 2.5, 5.5, 0.4, 0.85);
        addFloatingText(sys, p.x, p.y - 26, 'THE WICKEATER RISES!', '#FF9EB5');
        if (camera) addCameraShake(camera, 9);
        break;
      case 'spike':
      case 'stake':
      case 'stakeHit':
        burst(sys, ev.x, ev.y, 8, '#D9BA84', 24, 76, 2, 3.8, 0.22, 0.45, 35);
        if (ev.damage || ev.amount) addFloatingText(sys, ev.x, ev.y - 14, `-${Math.round(ev.damage || ev.amount)}`, '#FFD074');
        break;
      case 'heal':
        burst(sys, p.x, p.y - 4, 9, '#8CF0A4', 14, 42, 2, 3.5, 0.35, 0.65, -35);
        addFloatingText(sys, p.x, p.y - 18, ev.amount ? `+${Math.round(ev.amount)} HP` : '+HEALTH', '#96F5AC');
        break;
      case 'bait':
        burst(sys, ev.x, ev.y, 6, '#96DAE6', 16, 48, 1.8, 3.2, 0.22, 0.42, 30);
        addFloatingText(sys, ev.x, ev.y - 12, 'BAIT TOSSED', '#AEEAF5');
        break;
      case 'baitFeed':
        burst(sys, ev.x, ev.y, 6, '#7EF2E6', 18, 52, 1.6, 3, 0.2, 0.4);
        break;
      case 'spoil':
        burst(sys, p.x, p.y - 6, 7, '#89B86A', 12, 36, 2.2, 4, 0.4, 0.7, -20);
        addFloatingText(sys, p.x, p.y - 20, 'FISH SPOILED', '#B5D98C');
        break;
      case 'boarCharge':
        burst(sys, ev.x, ev.y, 9, '#C9A87C', 28, 86, 2.2, 4.4, 0.25, 0.5, 25);
        burst(sys, ev.x, ev.y, 4, '#FFD25E', 18, 54, 1.8, 3.2, 0.2, 0.35);
        if (camera) addCameraShake(camera, 4);
        break;
      case 'slam':
        burst(sys, ev.x, ev.y, 11, ev.kind === 'palisade' || ev.kind === 'hut' ? '#C49462' : '#9AA6B2', 32, 98, 2.4, 4.8, 0.28, 0.56, 48);
        if (ev.amount) addFloatingText(sys, ev.x, ev.y - 16, `-${Math.round(ev.amount)}`, '#FF94A8');
        if (camera) addCameraShake(camera, 6.5);
        break;
      case 'hiss':
        burst(sys, ev.x, ev.y, 9, '#9CF7EE', 28, 80, 1.8, 3.4, 0.22, 0.42);
        break;
      case 'break':
        burst(sys, ev.x, ev.y, 14, '#B88958', 28, 92, 2.5, 5, 0.35, 0.65, 50);
        if (camera) addCameraShake(camera, 6);
        break;
      case 'damage':
        burst(sys, p.x, p.y, 8, '#E64B3C', 30, 82, 2, 4, 0.22, 0.42);
        addFloatingText(sys, p.x, p.y - 16, `-${Math.round(ev.amount || 10)}`, '#FF6B5E');
        if (camera) addCameraShake(camera, 7);
        break;
      case 'build':
        burst(sys, ev.x, ev.y, 10, '#D4B483', 18, 56, 2.2, 4.2, 0.25, 0.5);
        addFloatingText(sys, ev.x, ev.y - 14, 'BUILT', '#A8E6A3');
        break;
      case 'fuel':
        burst(sys, ev.x, ev.y - 4, 12, '#FFB84D', 16, 62, 2, 3.8, 0.35, 0.75, -55);
        addFloatingText(sys, ev.x, ev.y - 16, 'STOKED FIRE', '#FFD074');
        break;
      case 'cook':
        burst(sys, ev.x, ev.y - 6, 8, '#FFE5A0', 10, 36, 2, 3.5, 0.35, 0.7, -30);
        addFloatingText(sys, ev.x, ev.y - 16, ev.item === 'driedFish' ? 'DRIED FISH' : ev.item === 'cookedMeat' ? 'COOKED MEAT' : 'COOKED FISH', '#FFE08A');
        break;
      case 'eat':
        addFloatingText(sys, p.x, p.y - 16, '+HUNGER', '#A8E6A3');
        break;
      case 'torch':
        burst(sys, p.x, p.y - 4, 8, '#FFC857', 14, 48, 2, 3.5, 0.28, 0.55, -35);
        addFloatingText(sys, p.x, p.y - 18, 'TORCH LIT', '#FFD479');
        break;
      case 'craft':
        addFloatingText(sys, p.x, p.y - 18, `CRAFTED ${ITEMS[ev.item]?.label || ev.item}`, '#AEE8B5');
        break;
      case 'capture':
        burst(sys, ev.x, ev.y, 10, '#FFE4A0', 20, 62, 2, 3.6, 0.25, 0.5);
        addFloatingText(sys, ev.x, ev.y - 16, 'PENNED!', '#AEE8B5');
        break;
      case 'produce':
        addFloatingText(sys, ev.x, ev.y - 14, `+${ev.count || 1} ${ITEMS[ev.item]?.label || ev.item}`, '#FFF2C2');
        break;
      case 'actionFailed':
        if (ev.reason) addFloatingText(sys, p.x, p.y - 18, ev.reason, '#F09B8C');
        break;
      default:
        break;
    }
  }
}

export function updateParticles(sys, state, dt) {
  const snowFoot = (state.weather?.snowCover || 0) > 0.15 || state.weather?.kind === 'snow';
  if (snowFoot && state.player.moving && rand(sys) < dt * 8) {
    push(sys, { x: state.player.x + (rand(sys) - 0.5) * 6, y: state.player.y + 10, vx: 0, vy: 0, gravity: 0, size: 2.8, color: 'rgba(130,162,186,0.45)', age: 0, life: 1.8, kind: 'dot' });
  }

  for (const b of state.buildings) {
    if (b.kind === 'campfire' && b.fuel > 0) {
      if (rand(sys) < dt * 7) {
        push(sys, {
          x: b.x + (rand(sys) - 0.5) * 10, y: b.y - 4, vx: (rand(sys) - 0.5) * 12, vy: -18 - rand(sys) * 24,
          gravity: -6, size: 1.5 + rand(sys) * 1.8, color: rand(sys) > 0.35 ? '#FFB347' : '#FFE082', age: 0, life: 0.65 + rand(sys) * 0.55, kind: 'ember',
        });
      }
      if ((state.weather.kind === 'rain' || state.weather.kind === 'snow') && rand(sys) < dt * 4) {
        push(sys, {
          x: b.x + (rand(sys) - 0.5) * 12, y: b.y - 6, vx: (rand(sys) - 0.5) * 10, vy: -22 - rand(sys) * 14,
          gravity: 0, size: 3.5 + rand(sys) * 2.5, color: 'rgba(216,232,238,0.42)', age: 0, life: 0.7 + rand(sys) * 0.4, kind: 'smoke',
        });
      }
    }
  }

  for (const c of state.creatures) {
    if (c.kind === 'mistling' && c.fleeing && rand(sys) < dt * 8) {
      push(sys, { x: c.x + (rand(sys) - 0.5) * 8, y: c.y + (rand(sys) - 0.5) * 8, vx: (rand(sys) - 0.5) * 32, vy: (rand(sys) - 0.5) * 32, gravity: 0, size: 1.6 + rand(sys) * 1.4, color: '#9EF7EE', age: 0, life: 0.32, kind: 'ember' });
    }
  }

  for (let i = sys.particles.length - 1; i >= 0; i -= 1) {
    const p = sys.particles[i];
    p.age += dt;
    if (p.age >= p.life) { sys.particles.splice(i, 1); continue; }
    p.vy += p.gravity * dt; p.x += p.vx * dt; p.y += p.vy * dt;
  }
  for (let i = sys.popups.length - 1; i >= 0; i -= 1) {
    const pop = sys.popups[i];
    pop.age += dt;
    if (pop.age >= pop.life) { sys.popups.splice(i, 1); continue; }
    pop.y -= 18 * dt;
  }
  for (let i = sys.slashes.length - 1; i >= 0; i -= 1) {
    sys.slashes[i].age += dt;
    if (sys.slashes[i].age >= sys.slashes[i].life) sys.slashes.splice(i, 1);
  }
}

export function drawParticles(ctx, sys) {
  for (const p of sys.particles) {
    const t = p.age / p.life;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(0.6, p.kind === 'smoke' ? p.size * (1 + t * 0.9) : p.size * (1 - t * 0.4)), 0, Math.PI * 2);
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
  if (!sys.popups.length) return;
  ctx.save();
  ctx.font = 'bold 11px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const pop of sys.popups) {
    const t = pop.age / pop.life;
    ctx.globalAlpha = t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,14,20,0.92)';
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.restore();
}
