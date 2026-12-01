// 3/4 top-down Wick-Keeper character renderer: sou'wester hat, coat, lantern, and harpoon spear.

import { VISUAL_TIMING } from '../config.js';
import { circ, ell, glow, line, poly, rrect } from './shapes.js';

function drawSpear(ctx, flip, angle, thrust, glass) {
  ctx.save(); ctx.translate(flip * 4, 1); ctx.rotate(angle); ctx.translate(thrust, 0); ctx.lineCap = 'round';
  line(ctx, -16, 0, 24, 0, glass ? '#4B606E' : '#754F2C', 3.2);
  line(ctx, 18, -1.2, 21, 1.2, glass ? '#9CF7EE' : '#D4B888', 2.4);
  if (glass) glow(ctx, 27, 0, 11, 'rgba(126,242,230,0.65)', 'rgba(126,242,230,0)');
  poly(ctx, [[glass ? 36 : 33, 0], [22, -5], [24.5, 0], [22, 5]], glass ? '#6AE6DA' : '#E8F4FA', glass ? '#144B52' : '#243542', 1.2);
  if (glass) poly(ctx, [[34, 0], [25, -2.2], [26.5, 0], [25, 2.2]], '#DCFFFC');
  ctx.restore();
}

export function drawPlayer(ctx, state) {
  const p = state.player; const t = state.time.elapsed;
  const { facingX: fx, facingY: fy } = p;
  const aim = (p.swingTimer || 0) > 0 && Number.isFinite(p.swingAngle) ? p.swingAngle : Math.atan2(fy, fx);
  const flip = Math.cos(aim) < -0.15 ? -1 : 1;
  const stride = p.moving ? Math.sin(Number.isFinite(p.walkPhase) ? p.walkPhase * Math.PI * 2 : t * 14) : 0;
  const bob = p.moving ? Math.abs(stride) * -2.6 : Math.sin(t * 2.5) * 0.6;
  const sp = (p.swingTimer || 0) > 0 ? p.swingTimer / (VISUAL_TIMING.swing || 0.22) : 0;
  const thrust = sp > 0 ? Math.sin(sp * Math.PI) * (p.swingKind === 'glassSpear' ? 16 : p.swingKind === 'spear' ? 13 : 7) : 0;
  const hurt = p.hurtFor > 0.55;
  const dashing = p.dashTimer > 0;
  const dashBoost = p.pierceWindow > 0;
  const selItem = state.inventory.slots[state.inventory.selected]?.item;
  const hasGlass = selItem === 'glassSpear' || state.inventory.slots.some((s) => s?.item === 'glassSpear' && s.count > 0);
  const spear = hasGlass || state.inventory.slots.some((s) => s?.item === 'spear' && s.count > 0);
  const glass = selItem === 'glassSpear' || (hasGlass && selItem !== 'spear');
  const lit = p.torchFuel > 0 || selItem === 'torch';

  // Translucent dash afterimages trailing behind the keeper during a dash
  if (dashing) {
    const dirA = Math.atan2(p.dashY, p.dashX);
    ctx.save();
    for (const [dist, alpha] of [[12, 0.36], [24, 0.18]]) {
      const ax = p.x - Math.cos(dirA) * dist;
      const ay = p.y - Math.sin(dirA) * dist;
      ctx.globalAlpha = alpha;
      ell(ctx, ax, ay + 2, 11, 11, 0, '#3C5F78');
      ell(ctx, ax, ay - 13, 11, 6, 0, '#F0B848');
    }
    ctx.restore();
  }

  ctx.save(); ctx.translate(p.x, p.y);
  if (dashBoost && spear) glow(ctx, 0, -2, 22, 'rgba(255,224,128,0.28)', 'rgba(255,224,128,0)');
  ell(ctx, 0, 12, 15, 7, 0, 'rgba(7,13,18,0.48)');
  ell(ctx, -4.5, 10 + stride * 2.4, 4.2, 3, 0, '#182028', '#0A0F14', 1.2);
  ell(ctx, 4.5, 10 - stride * 2.4, 4.2, 3, 0, '#182028', '#0A0F14', 1.2);

  ctx.translate(0, bob);
  if (spear && Math.sin(aim) < -0.25) drawSpear(ctx, flip, aim, thrust, glass);

  ctx.fillStyle = hurt ? '#F5BCB2' : '#25394A'; ctx.strokeStyle = '#0E171F'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-9, -4); ctx.quadraticCurveTo(-13, 4, -12, 10); ctx.quadraticCurveTo(0, 13, 12, 10); ctx.quadraticCurveTo(13, 4, 9, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
  poly(ctx, [[-5, -3], [-6, 10], [6, 10], [5, -3]], hurt ? '#FFE5E0' : '#355066');
  ctx.fillStyle = '#4A311A'; ctx.fillRect(-10.5, 3.5, 21, 3);
  ctx.fillStyle = '#EBC263'; ctx.fillRect(-2.5, 3, 5, 4);

  ell(ctx, 0, -4.5, 8.5, 3.6, 0, '#B54238', '#471713', 1.2);
  poly(ctx, [[-flip * 4, -3], [-flip * 10, 2], [-flip * 6.5, 4], [-flip * 2, -2]], '#9E362D');
  circ(ctx, 0, -9, 6.8, hurt ? '#FFFFFF' : '#EBC7A4', '#4A311E', 1.4);
  if (fy > -0.65) {
    const lx = fx * 2.2; const ly = Math.max(-1, fy * 1.4);
    circ(ctx, -2.3 + lx, -8.5 + ly, 1.3, '#182129'); circ(ctx, 2.3 + lx, -8.5 + ly, 1.3, '#182129');
  }

  ell(ctx, -flip * 1.2, -13.5, 12.2, 6.5, -flip * 0.12, hurt ? '#FFFFFF' : '#C98E2B', '#4F320D', 1.8);
  ctx.fillStyle = hurt ? '#FFF2EB' : '#E5AA3C'; ctx.strokeStyle = '#4F320D'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(0, -15, 7.6, Math.PI, 0); ctx.quadraticCurveTo(8, -11.5, 0, -11.5); ctx.quadraticCurveTo(-8, -11.5, -7.6, -15); ctx.closePath(); ctx.fill(); ctx.stroke();
  ell(ctx, -1.5, -17.2, 4.2, 2.2, -0.25, '#FAD06E');

  const lx = -flip * 12; const ly = 2 + Math.sin(t * 4) * 0.8;
  ctx.lineCap = 'round'; line(ctx, -flip * 8, -1, lx, ly - 2, '#25394A', 4.2);
  if (lit) glow(ctx, lx, ly + 2, p.torchFuel > 0 ? 18 : 11, 'rgba(255,236,152,0.95)', 'rgba(255,152,42,0.5)', 'rgba(255,152,42,0)');
  rrect(ctx, lx - 3.6, ly - 2.5, 7.2, 8.5, 1.8, lit ? '#FFE88A' : '#8C7A56', '#B88B4A', 1.6);
  poly(ctx, [[lx - 5, ly - 2.5], [lx, ly - 6], [lx + 5, ly - 2.5]], '#B88B4A');
  if (spear && Math.sin(aim) >= -0.25) drawSpear(ctx, flip, aim, thrust, glass);
  ctx.restore();
}
