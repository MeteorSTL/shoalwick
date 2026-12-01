// Compact Canvas 2D drawing primitives shared across terrain, props, keeper, and HUD renderers.

export function circ(ctx, x, y, r, fill, stroke, lw = 1.4) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

export function ell(ctx, x, y, rx, ry, rot, fill, stroke, lw = 1.4) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

export function rrect(ctx, x, y, w, h, rad, fill, stroke, lw = 1.4) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, rad);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

export function poly(ctx, pts, fill, stroke, lw = 1.4) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

export function line(ctx, x1, y1, x2, y2, stroke, lw = 1.6) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function glow(ctx, x, y, r, c0, c1, c2) {
  const g = ctx.createRadialGradient(x, y, Math.max(1, r * 0.08), x, y, r);
  g.addColorStop(0, c0);
  if (c2) { g.addColorStop(0.55, c1); g.addColorStop(1, c2); }
  else g.addColorStop(1, c1);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function miniBar(ctx, x, y, w, ratio, fill) {
  const c = Math.max(0, Math.min(1, ratio));
  ctx.fillStyle = 'rgba(10, 16, 22, 0.85)';
  ctx.fillRect(x - w * 0.5 - 1, y - 1, w + 2, 6);
  ctx.fillStyle = fill;
  ctx.fillRect(x - w * 0.5, y, w * c, 4);
}
