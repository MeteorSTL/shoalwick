// Full-screen cards drawn over the live island: the title, the pause card and the end-of-run tally.

import { drawBrassPanel } from '../render/hud.js';

const SERIF = 'Georgia, "Palatino Linotype", serif';
const SANS = '"Trebuchet MS", "Segoe UI", sans-serif';

const CONTROLS = [
  ['WASD', 'Move'],
  ['Left click', 'Gather · Strike · Place'],
  ['Right click', 'Throw spear · (hotbar) Drop'],
  ['Space', 'Dash (strike after it to pierce)'],
  ['C', 'Craft'],
  ['1 - 7 / Wheel', 'Choose item'],
  ['E · F · T', 'Eat · Stoke fire · Torch'],
  ['Q · X', 'Place lure · Drop stack'],
  ['Esc', 'Pause'],
];

function veil(ctx, view, color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, view.width, view.height);
}

function text(ctx, value, x, y, { size = 16, font = SANS, color = '#F3E6C4', align = 'center', weight = 'bold' } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, size / 7);
  ctx.strokeStyle = 'rgba(6, 12, 18, 0.85)';
  ctx.strokeText(value, x, y);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

/** A slow blink in 0.55..1 for "press to start" lines. */
function pulse(seconds) {
  return 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(seconds * 3.2));
}

export function drawTitleScreen(ctx, view, seconds, best) {
  const cx = view.width / 2;
  veil(ctx, view, 'rgba(8, 18, 26, 0.38)');
  ctx.save();
  drawBrassPanel(ctx, cx - 300, 92, 600, 176, 12);
  text(ctx, 'SHOALWICK', cx, 160, { size: 74, font: SERIF, color: '#FFD98A' });
  text(ctx, 'Keep the Wick Lit. Outlast the Fog.', cx, 222, { size: 22, font: SERIF, color: '#CFE6E4', weight: 'italic' });

  drawBrassPanel(ctx, cx - 250, 300, 500, 222, 10);
  CONTROLS.forEach(([key, action], index) => {
    const y = 324 + index * 21;
    text(ctx, key, cx - 30, y, { size: 16, color: '#FFD074', align: 'right' });
    text(ctx, action, cx - 10, y, { size: 16, color: '#E8EEE8', align: 'left', weight: 'normal' });
  });

  ctx.globalAlpha = pulse(seconds);
  text(ctx, 'Click or press Enter to keep the light', cx, 562, { size: 24, color: '#FFE5A0' });
  ctx.globalAlpha = 1;
  text(ctx, 'Gather by day. Build before dusk. The fog hunts what the light cannot reach.', cx, 604, { size: 16, color: '#B9D2D0', weight: 'normal' });
  if (best > 0) text(ctx, `Longest watch: ${best} ${best === 1 ? 'night' : 'nights'}`, cx, 634, { size: 15, color: '#E5B85B' });
  ctx.restore();
}

export function drawPauseScreen(ctx, view) {
  const cx = view.width / 2;
  veil(ctx, view, 'rgba(8, 18, 26, 0.55)');
  ctx.save();
  drawBrassPanel(ctx, cx - 180, view.height / 2 - 70, 360, 140, 10);
  text(ctx, 'PAUSED', cx, view.height / 2 - 22, { size: 40, font: SERIF, color: '#FFD98A' });
  text(ctx, 'Esc to return to the watch', cx, view.height / 2 + 30, { size: 17, color: '#D8E4E0', weight: 'normal' });
  ctx.restore();
}

const CAUSES = {
  starvation: 'Hunger hollowed you out.',
  cold: 'The sea air froze the warmth from you.',
  boar: 'A tusk boar caught you in its charge.',
  mistling: 'A mistling found the dark beside you.',
  lurker: 'A lurker broke through the night.',
  wickeater: 'The Wickeater ended your watch.',
};

/** `tally` = { day, nights, built, felled, gathered, cause, best }. */
export function drawGameOverScreen(ctx, view, seconds, tally) {
  const cx = view.width / 2;
  const top = view.height / 2 - 170;
  veil(ctx, view, 'rgba(10, 30, 40, 0.62)');
  ctx.save();
  drawBrassPanel(ctx, cx - 280, top, 560, 340, 12);
  text(ctx, 'THE FOG CLAIMED YOU', cx, top + 56, { size: 40, font: SERIF, color: '#FF9C7A' });
  text(ctx, CAUSES[tally.cause] ?? 'The wick went out.', cx, top + 100, { size: 18, font: SERIF, color: '#CFE6E4', weight: 'italic' });

  const rows = [
    ['Survived to', `DAY ${tally.day}`],
    ['Nights outlasted', String(tally.nights)],
    ['Things built', String(tally.built)],
    ['Creatures felled', String(tally.felled)],
    ['Resources gathered', String(tally.gathered)],
  ];
  rows.forEach(([label, value], index) => {
    const y = top + 146 + index * 28;
    text(ctx, label, cx - 12, y, { size: 18, color: '#D8E4E0', align: 'right', weight: 'normal' });
    text(ctx, value, cx + 12, y, { size: 20, color: '#FFD074', align: 'left' });
  });
  if (tally.best > 0) text(ctx, `Longest watch: ${tally.best} nights`, cx, top + 296, { size: 15, color: '#E5B85B' });

  ctx.globalAlpha = pulse(seconds);
  text(ctx, 'Click or press R to light a new wick', cx, top + 380, { size: 22, color: '#FFE5A0' });
  ctx.restore();
}
