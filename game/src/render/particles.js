// World-space particles, combat slash arcs, footprints, and crisp floating popups.

import { ITEMS } from '../config.js';
import { addCameraShake } from './camera.js';

const GATHER_COL = { wood: '#B88D60', stone: '#8F9AA6', reed: '#A6B86C', berries: '#E84D4D', fish: '#98D4E0', mistglass: '#7EF2E6', egg: '#F5EFE0', meat: '#D96259' };

export function createParticleSystem() { return { particles: [], popups: [], slashes: [], dissolves: [], counter: 1 }; }

function rand(sys) { sys.counter = (sys.counter * 1664525 + 1013904223) >>> 0; return sys.counter / 0xffffffff; }

function push(sys, p) { if (sys.particles.length >= 240) sys.particles.shift(); sys.particles.push(p); }

export function addFloatingText(sys, x, y, text, color = '#FFE5A0', life = 1.05, bornAt = null) {
  if (sys.popups.length >= 16) sys.popups.shift();
  for (const prev of sys.popups) {
    if (Math.abs(prev.x - x) < 36 && Math.abs(prev.y - y) < 14) prev.y -= 14;
  }
  sys.popups.push({ x, y, text, color, age: 0, life, bornAt });
}

export function addSlashArc(sys, x, y, angle, radius = 34, color = '#F5ECDC', style = 'arc', arc = 0.65) {
  const life = style === 'pierce' ? 0.44 : style === 'punch' ? 0.16 : 0.2;
  sys.slashes.push({ x, y, angle, radius, color, style, arc, age: 0, life });
}

function burst(sys, x, y, n, color, v0, v1, s0, s1, l0, l1, g = 0) {
  for (let i = 0; i < n; i += 1) {
    const a = rand(sys) * Math.PI * 2; const v = v0 + rand(sys) * (v1 - v0);
    push(sys, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - g * 0.15, g, size: s0 + rand(sys) * (s1 - s0), color, age: 0, life: l0 + rand(sys) * (l1 - l0), kind: 'dot' });
  }
}

export function ingestEvents(sys, state, cam = null) {
  if (!state.events?.length) return;
  const p = state.player;
  for (const ev of state.events) {
    switch (ev.type) {
      case 'gather': case 'produce':
        burst(sys, ev.x, ev.y, 7, GATHER_COL[ev.item] || '#E8D5A7', 22, 68, 2, 4, 0.25, 0.5, 40);
        addFloatingText(sys, ev.x, ev.y - 12, `+${ev.count || 1} ${ITEMS[ev.item]?.label || ev.item}`, '#FFF2C2');
        break;
      case 'swing': case 'strike': {
        const a = Number.isFinite(ev.angle) ? ev.angle : Math.atan2(p.facingY || 0, p.facingX || 1);
        const pierce = Boolean(ev.pierce);
        if (ev.kind === 'unarmed' && !pierce) {
          // Unarmed: short curved arc slash matching unarmed reach
          const r = Number.isFinite(ev.reach) ? Math.max(20, ev.reach * 0.62) : 24;
          addSlashArc(sys, p.x, p.y, a, r, '#F5ECDC', 'punch', ev.arc || 0.62);
          burst(sys, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 4, '#F5ECDC', 18, 46, 1.5, 2.8, 0.12, 0.22);
        } else if (ev.style === 'slash') {
          const color = ev.kind === 'glassSpear' ? '#B8F5EE' : '#F5ECDC';
          const r = Number.isFinite(ev.reach) ? ev.reach : (ev.kind === 'glassSpear' ? 65 : 55);
          addSlashArc(sys, ev.x ?? p.x, ev.y ?? p.y, a, r, color, 'arc', ev.arc || 0.65);
        } else {
          // Spear / Glass Spear: directional triangular thrust matching exact swing.reach
          const glass = ev.kind === 'glassSpear';
          const reach = Number.isFinite(ev.reach) ? ev.reach : (pierce ? (glass ? 153 : 128) : (glass ? 76 : 64));
          const col = pierce ? (glass ? '#A8FFF6' : '#FFE47A') : (glass ? '#B8F5EE' : '#F5ECDC');
          addSlashArc(sys, ev.x ?? p.x, ev.y ?? p.y, a, reach, col, pierce ? 'pierce' : 'thrust');
          if (pierce) {
            for (let i = 0; i < 12; i += 1) {
              const sp = 75 + rand(sys) * 125;
              const spread = (rand(sys) - 0.5) * 0.42;
              push(sys, {
                x: p.x + Math.cos(a) * 24, y: p.y + Math.sin(a) * 24,
                vx: Math.cos(a + spread) * sp, vy: Math.sin(a + spread) * sp,
                g: 0, size: 2 + rand(sys) * 2.6, color: i % 2 ? col : '#FFF8D6', age: 0, life: 0.34 + rand(sys) * 0.22, kind: 'ember',
              });
            }
            if (cam) addCameraShake(cam, 7.5);
          }
        }
        break;
      }
      case 'dash':
        burst(sys, p.x, p.y + 8, 9, '#C9DCE6', 24, 72, 2, 4.2, 0.2, 0.42);
        break;
      case 'throw': {
        const a = Number.isFinite(ev.angle) ? ev.angle : Math.atan2(p.facingY || 0, p.facingX || 1);
        burst(sys, p.x + Math.cos(a) * 14, p.y + Math.sin(a) * 14, 6, ev.item === 'glassSpear' ? '#9CF7EE' : '#E8F4FA', 22, 64, 1.6, 3.2, 0.16, 0.3);
        break;
      }
      case 'snared': case 'snare':
        burst(sys, ev.x, ev.y, 10, '#E5C67E', 24, 72, 2, 3.8, 0.25, 0.5);
        addFloatingText(sys, ev.x, ev.y - 16, 'SNARED!', '#FFE08A');
        break;
      case 'rearm':
        burst(sys, ev.x, ev.y, 6, '#D4B982', 14, 40, 1.8, 3, 0.2, 0.4);
        addFloatingText(sys, ev.x, ev.y - 14, 'REARMED', '#E8D5A7');
        break;
      case 'hit': {
        const big = ev.kind === 'lurker' || ev.kind === 'wickeater';
        const pierce = ev.pierce;
        burst(sys, ev.x, ev.y, pierce ? 16 : 9, pierce ? '#FFE484' : ev.kind === 'wickeater' ? '#FFC84D' : big ? '#FF6B93' : '#8CF5EA', 36, pierce ? 128 : 96, 2, pierce ? 5 : 4.2, 0.2, pierce ? 0.52 : 0.42);
        if (ev.damage) addFloatingText(sys, ev.x, ev.y - 16, pierce ? `PIERCE -${ev.damage}!` : `-${ev.damage}`, pierce ? '#FFE878' : '#FFD580');
        if (cam) addCameraShake(cam, pierce ? 8 : big ? 5 : 3);
        break;
      }
      case 'kill': {
        const boss = ev.kind === 'wickeater'; const big = boss || ev.kind === 'lurker';
        if (boss) {
          // Keep Wickeater's fracturing body & golden supernova centered at boss position for 1.8s
          const ang = Math.atan2(p.y - ev.y, p.x - ev.x);
          sys.dissolves.push({ x: ev.x, y: ev.y, angle: ang, age: 0, life: 1.8 });
          burst(sys, ev.x, ev.y, 34, '#FFE47A', 55, 220, 2.6, 6.2, 0.8, 1.6, -24);
          burst(sys, ev.x, ev.y, 28, '#FF8C24', 40, 185, 2.4, 5.6, 0.75, 1.5, -34);
          burst(sys, ev.x, ev.y, 20, '#2B2118', 25, 120, 3.8, 7.2, 0.8, 1.45, -22);
          addFloatingText(sys, ev.x, ev.y - 52, 'THE WICKEATER DISSOLVES!', '#FFE884');
          if (cam) addCameraShake(cam, 14);
        } else {
          burst(sys, ev.x, ev.y, big ? 18 : 14, big ? '#FF5E88' : '#7EF2E6', 32, 115, 2.2, 5, 0.35, 0.72);
          burst(sys, ev.x, ev.y, 8, '#1B3A46', 18, 60, 4, 7, 0.45, 0.85, -18);
          addFloatingText(sys, ev.x, ev.y - 18, big ? 'LURKER SLAIN!' : 'SLAIN', '#A8FFF6');
          if (cam) addCameraShake(cam, big ? 8 : 5);
        }
        break;
      }
      case 'bossSpawn':
        burst(sys, ev.x || p.x, ev.y || p.y, 16, '#FFB84D', 30, 110, 2.5, 5.5, 0.4, 0.85);
        addFloatingText(sys, p.x, p.y - 26, 'THE WICKEATER RISES!', '#FFE084');
        if (cam) addCameraShake(cam, 9);
        break;
      case 'stakeHit':
        burst(sys, ev.x, ev.y, 8, '#D9BA84', 24, 76, 2, 3.8, 0.22, 0.45, 35);
        if (ev.damage) addFloatingText(sys, ev.x, ev.y - 14, `-${Math.round(ev.damage)}`, '#FFD074');
        break;
      case 'heal':
        burst(sys, p.x, p.y - 4, 9, '#8CF0A4', 14, 42, 2, 3.5, 0.35, 0.65, -35);
        addFloatingText(sys, p.x, p.y - 18, ev.amount ? `+${Math.round(ev.amount)} HP` : '+HEALTH', '#96F5AC');
        break;
      case 'bait': burst(sys, ev.x, ev.y, 7, '#F2CE74', 16, 50, 1.8, 3.2, 0.22, 0.44, 25); addFloatingText(sys, ev.x, ev.y - 12, 'LURE PLACED', '#FFE499'); break;
      case 'drop': burst(sys, ev.x ?? p.x, ev.y ?? p.y, 5, '#C8B89A', 12, 36, 1.6, 2.8, 0.2, 0.38, 35); addFloatingText(sys, ev.x ?? p.x, (ev.y ?? p.y) - 12, 'DROPPED', '#E0D2B4'); break;
      case 'baitFeed': burst(sys, ev.x, ev.y, 6, '#7EF2E6', 18, 52, 1.6, 3, 0.2, 0.4); break;
      case 'spoil': burst(sys, p.x, p.y - 6, 7, '#89B86A', 12, 36, 2.2, 4, 0.4, 0.7, -20); addFloatingText(sys, p.x, p.y - 20, 'FISH SPOILED', '#B5D98C'); break;
      case 'boarCharge': burst(sys, ev.x, ev.y, 9, '#C9A87C', 28, 86, 2.2, 4.4, 0.25, 0.5, 25); if (cam) addCameraShake(cam, 4); break;
      case 'slam': burst(sys, ev.x, ev.y, 11, '#C49462', 32, 98, 2.4, 4.8, 0.28, 0.56, 48); if (ev.amount) addFloatingText(sys, ev.x, ev.y - 16, `-${Math.round(ev.amount)}`, '#FF94A8'); if (cam) addCameraShake(cam, 6); break;
      case 'hiss': burst(sys, ev.x, ev.y, 9, '#9CF7EE', 28, 80, 1.8, 3.4, 0.22, 0.42); break;
      case 'break': burst(sys, ev.x, ev.y, 14, '#B88958', 28, 92, 2.5, 5, 0.35, 0.65, 50); if (cam) addCameraShake(cam, 6); break;
      case 'damage': burst(sys, p.x, p.y, 8, '#E64B3C', 30, 82, 2, 4, 0.22, 0.42); addFloatingText(sys, p.x, p.y - 16, `-${Math.round(ev.amount || 10)}`, '#FF6B5E'); if (cam) addCameraShake(cam, 7); break;
      case 'build': burst(sys, ev.x, ev.y, 10, '#D4B483', 18, 56, 2.2, 4.2, 0.25, 0.5); addFloatingText(sys, ev.x, ev.y - 14, 'BUILT', '#A8E6A3'); break;
      case 'fuel': burst(sys, ev.x, ev.y - 4, 12, '#FFB84D', 16, 62, 2, 3.8, 0.35, 0.75, -55); addFloatingText(sys, ev.x, ev.y - 16, 'STOKED FIRE', '#FFD074'); break;
      case 'cook': burst(sys, ev.x, ev.y - 6, 8, '#FFE5A0', 10, 36, 2, 3.5, 0.35, 0.7, -30); addFloatingText(sys, ev.x, ev.y - 16, ev.item === 'driedFish' ? 'DRIED FISH' : ev.item === 'cookedMeat' ? 'COOKED MEAT' : 'COOKED FISH', '#FFE08A'); break;
      case 'eat': addFloatingText(sys, p.x, p.y - 16, '+HUNGER', '#A8E6A3'); break;
      case 'torch': burst(sys, p.x, p.y - 4, 8, '#FFC857', 14, 48, 2, 3.5, 0.28, 0.55, -35); addFloatingText(sys, p.x, p.y - 18, 'TORCH LIT', '#FFD479'); break;
      case 'craft': addFloatingText(sys, p.x, p.y - 18, `CRAFTED ${ITEMS[ev.item]?.label || ev.item}`, '#AEE8B5'); break;
      case 'capture': burst(sys, ev.x, ev.y, 10, '#FFE4A0', 20, 62, 2, 3.6, 0.25, 0.5); addFloatingText(sys, ev.x, ev.y - 16, 'PENNED!', '#AEE8B5', 0.72, state.time?.elapsed); break;
      case 'repair': case 'lighthouseRepair':
        burst(sys, ev.x ?? p.x, (ev.y ?? p.y) - 10, ev.repaired ? 24 : 10, ev.repaired ? '#FFE884' : '#8CF5EA', 24, ev.repaired ? 120 : 68, 2, 4.4, 0.35, ev.repaired ? 0.9 : 0.55, -18);
        addFloatingText(sys, ev.x ?? p.x, (ev.y ?? p.y) - 24, ev.repaired ? 'LIGHTHOUSE RESTORED!' : `REPAIR +${ev.count || 1} ${ITEMS[ev.item]?.label || ''}`.trim(), ev.repaired ? '#FFE884' : '#9EF7EE');
        if (ev.repaired && cam) addCameraShake(cam, 7);
        break;
      case 'lighthouseRepaired':
        burst(sys, ev.x ?? p.x, (ev.y ?? p.y) - 14, 24, '#FFE884', 28, 128, 2.2, 4.8, 0.45, 0.95, -20);
        addFloatingText(sys, ev.x ?? p.x, (ev.y ?? p.y) - 32, 'LIGHTHOUSE RESTORED!', '#FFE884');
        if (cam) addCameraShake(cam, 7);
        break;
      case 'actionFailed': if (ev.reason) addFloatingText(sys, p.x, p.y - 18, ev.reason, '#F09B8C'); break;
      default: break;
    }
  }
}

export function updateParticles(sys, state, dt) {
  if (((state.weather?.snowCover || 0) > 0.15 || state.weather?.kind === 'snow') && state.player.moving && rand(sys) < dt * 8) {
    push(sys, { x: state.player.x + (rand(sys) - 0.5) * 6, y: state.player.y + 10, vx: 0, vy: 0, g: 0, size: 2.8, color: 'rgba(130,162,186,0.45)', age: 0, life: 1.8, kind: 'dot' });
  }
  for (const b of state.buildings) {
    if (b.kind !== 'campfire' || b.fuel <= 0) continue;
    if (rand(sys) < dt * 7) push(sys, { x: b.x + (rand(sys) - 0.5) * 10, y: b.y - 4, vx: (rand(sys) - 0.5) * 12, vy: -18 - rand(sys) * 24, g: -6, size: 1.5 + rand(sys) * 1.8, color: rand(sys) > 0.35 ? '#FFB347' : '#FFE082', age: 0, life: 0.65 + rand(sys) * 0.55, kind: 'ember' });
    if ((state.weather.kind === 'rain' || state.weather.kind === 'snow') && rand(sys) < dt * 4) push(sys, { x: b.x + (rand(sys) - 0.5) * 12, y: b.y - 6, vx: (rand(sys) - 0.5) * 10, vy: -22 - rand(sys) * 14, g: 0, size: 3.5 + rand(sys) * 2.5, color: 'rgba(216,232,238,0.42)', age: 0, life: 0.7 + rand(sys) * 0.4, kind: 'smoke' });
  }
  for (const c of state.creatures) {
    if (c.kind === 'mistling' && c.fleeing && rand(sys) < dt * 8) push(sys, { x: c.x + (rand(sys) - 0.5) * 8, y: c.y + (rand(sys) - 0.5) * 8, vx: (rand(sys) - 0.5) * 32, vy: (rand(sys) - 0.5) * 32, g: 0, size: 1.6 + rand(sys) * 1.4, color: '#9EF7EE', age: 0, life: 0.32, kind: 'ember' });
  }
  for (let i = sys.particles.length - 1; i >= 0; i -= 1) {
    const p = sys.particles[i]; p.age += dt;
    if (p.age >= p.life) { sys.particles.splice(i, 1); continue; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
  }
  const now = state.time?.elapsed;
  for (let i = sys.popups.length - 1; i >= 0; i -= 1) {
    const pop = sys.popups[i]; pop.age += dt;
    if (pop.age >= pop.life || (pop.bornAt != null && Number.isFinite(now) && now - pop.bornAt > pop.life)) {
      sys.popups.splice(i, 1); continue;
    }
    pop.y -= 18 * dt;
  }
  for (let i = sys.slashes.length - 1; i >= 0; i -= 1) {
    sys.slashes[i].age += dt;
    if (sys.slashes[i].age >= sys.slashes[i].life) sys.slashes.splice(i, 1);
  }
  for (let i = sys.dissolves.length - 1; i >= 0; i -= 1) {
    const d = sys.dissolves[i]; d.age += dt;
    if (d.age >= d.life) { sys.dissolves.splice(i, 1); continue; }
    // Continuous rising golden-ash stream while Wickeater dissolves
    if (d.age < d.life * 0.75 && rand(sys) < dt * 28) {
      const a = rand(sys) * Math.PI * 2; const r = rand(sys) * 32 * (1 + d.age);
      push(sys, {
        x: d.x + Math.cos(a) * r, y: d.y + Math.sin(a) * r * 0.7,
        vx: (rand(sys) - 0.5) * 24, vy: -28 - rand(sys) * 42, g: -12,
        size: 1.8 + rand(sys) * 3, color: rand(sys) > 0.35 ? '#FFE47A' : '#FF9A36', age: 0, life: 0.7 + rand(sys) * 0.5, kind: 'ember',
      });
    }
  }
}

function drawStrikeShape(ctx, s) {
  const t = s.age / s.life;
  ctx.save(); ctx.globalAlpha = Math.max(0, (1 - t) * 0.94); ctx.strokeStyle = s.color; ctx.lineCap = 'round';
  if (s.style === 'pierce') {
    // Bold glowing forward triangular piercing lance + twin shockwave arcs
    ctx.translate(s.x, s.y); ctx.rotate(s.angle);
    const w = 16 * (1 - t * 0.45);
    const len = s.radius * (0.85 + t * 0.18);
    ctx.fillStyle = s.color;
    ctx.globalAlpha = Math.max(0, (1 - t) * 0.42);
    ctx.beginPath(); ctx.moveTo(10, -w * 1.45); ctx.lineTo(len, 0); ctx.lineTo(10, w * 1.45); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = Math.max(0, (1 - t) * 0.95);
    ctx.fillStyle = '#FFFDF0';
    ctx.beginPath(); ctx.moveTo(12, -w * 0.42); ctx.lineTo(len * 0.96, 0); ctx.lineTo(12, w * 0.42); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 2.6 * (1 - t * 0.35);
    ctx.beginPath(); ctx.moveTo(10, -w); ctx.lineTo(len, 0); ctx.lineTo(10, w); ctx.stroke();
    ctx.beginPath(); ctx.arc(len * 0.55, 0, 12 + t * 26, -0.88, 0.88); ctx.stroke();
    ctx.beginPath(); ctx.arc(len * 0.82, 0, 8 + t * 22, -0.72, 0.72); ctx.stroke();
  } else if (s.style === 'thrust') {
    // Soft glowing directional triangular spear thrust (legible at night, subtler than dash-pierce)
    ctx.translate(s.x, s.y); ctx.rotate(s.angle);
    const w = 7.5 * (1 - t * 0.35);
    ctx.shadowColor = s.color; ctx.shadowBlur = 7;
    ctx.fillStyle = s.color; ctx.globalAlpha = Math.max(0, (1 - t) * 0.28);
    ctx.beginPath(); ctx.moveTo(12, -w); ctx.lineTo(s.radius, 0); ctx.lineTo(12, w); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = Math.max(0, (1 - t) * 0.72);
    ctx.lineWidth = 2.1 * (1 - t * 0.35);
    ctx.beginPath(); ctx.moveTo(14, -w * 0.72); ctx.lineTo(s.radius, 0); ctx.lineTo(14, w * 0.72); ctx.stroke();
    ctx.strokeStyle = '#FFFDF5'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(s.radius * 0.96, 0); ctx.stroke();
  } else if (s.style === 'punch') {
    // Compact unarmed curved arc slash (soft glow at night)
    ctx.shadowColor = s.color; ctx.shadowBlur = 6;
    ctx.globalAlpha = Math.max(0, (1 - t) * 0.7);
    ctx.lineWidth = 2.8 * (1 - t * 0.45);
    ctx.beginPath(); ctx.arc(s.x, s.y, s.radius + t * 3, s.angle - s.arc, s.angle + s.arc); ctx.stroke();
  } else {
    // Diagonal spear arc slash (soft warm-white glow at night, exact swing.reach radius)
    ctx.shadowColor = s.color; ctx.shadowBlur = 7;
    ctx.globalAlpha = Math.max(0, (1 - t) * 0.68);
    ctx.lineWidth = 3.2 * (1 - t * 0.45);
    ctx.beginPath(); ctx.arc(s.x, s.y, s.radius, s.angle - s.arc, s.angle + s.arc); ctx.stroke();
  }
  ctx.restore();
}

export function drawParticles(ctx, sys) {
  for (const p of sys.particles) {
    const t = p.age / p.life;
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - t); ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.6, p.kind === 'smoke' ? p.size * (1 + t * 0.9) : p.size * (1 - t * 0.4)), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// Fracturing Wickeater body drawn BEFORE drawPlayer so the keeper is never hidden behind it!
export function drawBossRemains(ctx, sys) {
  if (!sys.dissolves?.length) return;
  for (const d of sys.dissolves) {
    const t = d.age / d.life;
    const fade = Math.max(0, 1 - t);
    const split = t * 24;
    ctx.save(); ctx.translate(d.x, d.y);
    ctx.rotate(d.angle || 0);
    ctx.scale(1.42, 1.42);
    ctx.globalAlpha = Math.max(0, 1 - t * 1.15);

    const trace = (pts) => {
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
    };

    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(-split * 0.18, s * split * 0.55);
      ctx.rotate(s * t * 0.28);
      trace([[12, s * 13], [28, s * 19], [40, s * 10], [22, s * 5]]);
      ctx.fillStyle = '#2B2118'; ctx.fill(); ctx.strokeStyle = '#E2B14D'; ctx.lineWidth = 1.6; ctx.stroke();

      trace([[25, s * 1], [16, s * 22], [-5, s * 25], [-23, s * 17], [-26, s * 1]]);
      ctx.fillStyle = '#16120F'; ctx.fill(); ctx.strokeStyle = '#FFE47A'; ctx.lineWidth = 1.8; ctx.stroke();

      trace([[13, s * 2], [5, s * 16], [-13, s * 16], [-19, s * 2]]);
      ctx.fillStyle = '#3B2D1E'; ctx.fill(); ctx.strokeStyle = '#FFB84D'; ctx.lineWidth = 1.3; ctx.stroke();

      ctx.strokeStyle = '#FFF6B8'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, s * 2); ctx.lineTo(8, s * 12); ctx.lineTo(15, s * 17);
      ctx.moveTo(-4, s * 3); ctx.lineTo(-12, s * 14);
      ctx.stroke();
      ctx.restore();
    }

    const coreR = 24 + t * 24;
    const cg = ctx.createRadialGradient(0, 0, 2, 0, 0, coreR);
    cg.addColorStop(0, `rgba(255,254,230,${fade})`);
    cg.addColorStop(0.5, `rgba(255,188,68,${fade * 0.82})`);
    cg.addColorStop(1, 'rgba(255,112,24,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, coreR, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#FFF7B2';
    for (const [ex, ey, er] of [[18, -5 - split * 0.4, 2.6], [21 + split * 0.25, 0, 3.6], [18, 5 + split * 0.4, 2.6]]) {
      ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

function drawBossHalo(ctx, d) {
  const t = d.age / d.life;
  const fade = Math.max(0, 1 - t);
  ctx.save(); ctx.translate(d.x, d.y);
  // Outer golden shockwave rings & sunburst rays above night darkness (hollow center keeps keeper crisp!)
  ctx.strokeStyle = '#FFE884'; ctx.lineWidth = 5 * (1 - t * 0.65); ctx.globalAlpha = fade * 0.92;
  ctx.beginPath(); ctx.arc(0, 0, 48 + t * 185, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#FF942E'; ctx.lineWidth = 3 * (1 - t * 0.65); ctx.globalAlpha = fade * 0.8;
  ctx.beginPath(); ctx.arc(0, 0, 32 + t * 130, 0, Math.PI * 2); ctx.stroke();

  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 + t * 0.25;
    const r0 = 38 + t * 32; const r1 = 88 + t * 140;
    ctx.strokeStyle = i % 2 ? '#FFF6B8' : '#FFB84D';
    ctx.lineWidth = (i % 2 ? 3.2 : 2.2) * fade;
    ctx.globalAlpha = fade * 0.82;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
  }
  ctx.restore();
}

export function drawFloatingTexts(ctx, sys) {
  // Draw outer golden boss halos & ALL strike effects ABOVE night darkness so attacks stay legible at night!
  for (const d of sys.dissolves) drawBossHalo(ctx, d);
  for (const s of sys.slashes) drawStrikeShape(ctx, s);
  if (!sys.popups.length) return;
  ctx.save(); ctx.font = 'bold 11px "Trebuchet MS", "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const pop of sys.popups) {
    const t = pop.age / pop.life;
    ctx.globalAlpha = t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,14,20,0.92)';
    ctx.strokeText(pop.text, pop.x, pop.y); ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.restore();
}
