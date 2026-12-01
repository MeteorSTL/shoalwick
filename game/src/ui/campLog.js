// The Watch Log: the last three things that mattered, bottom-left. It turns simulation events into
// short lines that name what was spent, what threatens and what was won, so the choices the island
// forces (burn the wood or build with it, hunt or pen) read at a glance. Play and screenshots share it.

import { ITEMS, RECIPES } from '../config.js';

const LINES = 3;
const NAMES = { mistling: 'A mistling', lurker: 'A lurker', wickeater: 'The Wickeater', boar: 'A tusk boar', shorefowl: 'A shorefowl' };
const COLOR = { spend: '#E5B85B', danger: '#FF6B8E', gain: '#7ED987', calm: '#9FD3E0' };

const label = (item) => ITEMS[item]?.label ?? item;
const who = (kind) => NAMES[kind] ?? 'Something';
const recipeFor = (item) => Object.values(RECIPES).find((recipe) => recipe.item === item);

export function createCampLog() {
  return { lines: [] };
}

/** The log line for one event, or null when the event is not worth a line. */
function lineFor(event, state) {
  switch (event.type) {
    case 'fuel': return { kind: 'spend', text: event.automatic ? 'Hut store fed 1 Driftwood to the fire' : 'Spent 1 Driftwood — the fire burns on' };
    case 'craft': {
      const cost = recipeFor(event.item)?.cost ?? {};
      const spent = Object.entries(cost).map(([item, count]) => `${count} ${label(item)}`).join(', ');
      return { kind: 'spend', text: `Crafted ${label(event.item)}${spent ? ` (spent ${spent})` : ''}` };
    }
    case 'build': return { kind: 'spend', text: `Raised a ${label(`${event.kind}Kit`).replace(' Kit', '')}` };
    case 'phase':
      if (event.phase === 'dusk') return { kind: 'danger', text: `Dusk ${event.day} — the fog wall rolls in` };
      if (event.phase === 'dawn') return { kind: 'calm', text: `Dawn ${event.day} — the light held` };
      return null;
    case 'bossSpawn': return { kind: 'danger', text: 'THE WICKEATER climbs out of the fog' };
    case 'slam': return { kind: 'danger', text: `${who(event.sourceKind)} batters the ${label(`${event.kind}Kit`).replace(' Kit', '').toLowerCase()}` };
    case 'damage': return { kind: 'danger', text: `${who(event.cause)} wounds you (−${Math.round(event.amount)} HP)` };
    case 'snared': return { kind: 'gain', text: `${who(event.kind)} caught in a snare` };
    case 'stakeHit': return { kind: 'gain', text: `Stake bed gores ${who(event.kind).toLowerCase()}` };
    case 'kill': return { kind: 'gain', text: `${who(event.kind)} falls${event.kind === 'wickeater' ? ' — the wick is safe' : ''}` };
    case 'capture': return { kind: 'gain', text: `${who(event.kind)} penned` };
    case 'produce': return { kind: 'gain', text: `The pen yields 1 ${label(event.item)}` };
    case 'heal': return { kind: 'gain', text: `${label(event.item)} restores ${Math.round(event.amount)} HP` };
    case 'weather': return { kind: 'calm', text: `The weather turns to ${event.kind}` };
    default: return null;
  }
}

/** Folds one step's events into the log; a repeat of the newest line counts up instead (×2, ×3…). */
export function noteCampEvents(log, events, state) {
  for (const event of events) {
    const line = lineFor(event, state);
    if (!line) continue;
    const newest = log.lines.at(-1);
    if (newest && newest.text === line.text) newest.count += 1;
    else log.lines.push({ ...line, count: 1 });
  }
  // Night begins with the wave already out: count what circles the light.
  for (const event of events) {
    if (event.type === 'phase' && event.phase === 'night') {
      log.lines.push({ kind: 'danger', count: 1, text: `Night ${event.day}: ${state.creatures.length} fog creatures circle the light` });
    }
  }
  if (log.lines.length > LINES) log.lines.splice(0, log.lines.length - LINES);
}

/** Draws the log in the bottom-left corner, left of the hotbar. */
export function drawCampLog(ctx, view, log) {
  if (log.lines.length === 0) return;
  const x = 16;
  const h = log.lines.length * 21 + 12;
  const y = view.height - 14 - h;
  const w = 392;
  ctx.save();
  const shade = ctx.createLinearGradient(x, 0, x + w, 0);
  shade.addColorStop(0, 'rgba(12, 22, 30, 0.82)');
  shade.addColorStop(1, 'rgba(12, 22, 30, 0)');
  ctx.fillStyle = shade;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#B88B4A';
  ctx.fillRect(x, y, 2, h);
  ctx.font = 'bold 13px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textBaseline = 'middle';
  log.lines.forEach((line, index) => {
    const ly = y + 6 + index * 21 + 10;
    const fade = 0.55 + 0.45 * ((index + 1) / log.lines.length);
    ctx.globalAlpha = fade;
    ctx.fillStyle = COLOR[line.kind] ?? COLOR.calm;
    ctx.beginPath();
    ctx.arc(x + 12, ly, 3.5, 0, Math.PI * 2);
    ctx.fill();
    const text = line.count > 1 ? `${line.text} ×${line.count}` : line.text;
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(6, 12, 18, 0.9)';
    ctx.strokeText(text, x + 22, ly);
    ctx.fillStyle = '#F1E8D2';
    ctx.fillText(text, x + 22, ly);
  });
  ctx.restore();
}
