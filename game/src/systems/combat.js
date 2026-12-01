import { COMBAT, STEP, VISUAL_TIMING, WILDLIFE } from '../config.js';
import { moveBody } from '../entities/player.js';
import { dropItem, dropMistglass } from '../world/resources.js';
import { selectedItem } from './inventory.js';

export function attackDirection(state, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 'invalidTarget';
  const { player, inventory } = state;
  if (player.attackCooldown > 0) return 'attackCooldown';

  const item = selectedItem(inventory);
  const kind = Object.hasOwn(COMBAT.strikes, item) ? item : 'unarmed';
  const spec = COMBAT.strikes[kind];
  const dx = x - player.x;
  const dy = y - player.y;
  const angle = dx || dy ? Math.atan2(dy, dx) : Math.atan2(player.facingY, player.facingX);
  const aimX = Math.cos(angle);
  const aimY = Math.sin(angle);
  const thrust = kind !== 'unarmed' && aimX * player.facingX + aimY * player.facingY >= COMBAT.thrustFacing;
  const style = thrust ? 'thrust' : kind === 'unarmed' ? 'punch' : 'slash';
  const piercing = thrust && player.pierceWindow > 0;
  const baseReach = thrust ? spec.reach : spec.slashReach ?? spec.reach;
  const reach = piercing ? spec.pierceReach : baseReach;
  const width = thrust ? spec.width + (piercing ? COMBAT.pierce.widthBonus : 0) : undefined;
  const arc = thrust ? undefined : spec.arc;
  const cosine = Math.cos(spec.arc);
  if (piercing) player.pierceWindow = 0;
  player.attackCooldown = COMBAT.cooldown;
  player.swingTimer = VISUAL_TIMING.swing;
  player.swingKind = kind;
  player.swingStyle = style;
  player.swingAngle = angle;
  player.facingX = aimX;
  player.facingY = aimY;
  state.events.push({ type: 'swing', x: player.x, y: player.y, angle, reach, kind, style, width, arc, pierce: piercing });

  let target = null;
  let nearest = Infinity;
  for (const creature of [...state.creatures, ...state.animals]) {
    const offsetX = creature.x - player.x;
    const offsetY = creature.y - player.y;
    const distance = Math.hypot(offsetX, offsetY);
    if (distance >= nearest || distance > reach + creature.radius) continue;
    const forward = offsetX * aimX + offsetY * aimY;
    const lateral = Math.abs(offsetY * aimX - offsetX * aimY);
    if (thrust ? !triangleHits(forward, lateral, reach, width, creature.radius) : forward < distance * cosine) continue;
    target = creature;
    nearest = distance;
  }
  if (target) {
    const { id, kind: targetKind, x, y } = target;
    const damage = piercing ? Math.round(spec.damage * COMBAT.pierce.damageScale) : spec.damage;
    const dealt = damageCreature(state, target, damage, 'strike', piercing);
    if (piercing) state.events.push({ type: 'pierce', id, kind: targetKind, item, x, y, angle, damage: dealt });
    if (target.health > 0 && !(target.snaredFor > 0)) {
      const distance = piercing ? COMBAT.pierce.knockback : COMBAT.knockback;
      target.knockbackX = aimX * distance;
      target.knockbackY = aimY * distance;
      target.knockbackTimer = COMBAT.knockbackTime;
      target.knockbackStart = state.time.tick + 1;
    }
  }
  return null;
}

function triangleHits(forward, lateral, reach, width, radius) {
  if (forward < 0) return false;
  if (forward <= reach && lateral <= width * (1 - forward / reach)) return true;
  // Project to the nearest point of the tapered edge, including the tip.
  const along = (forward * reach + (width - lateral) * width) / (reach ** 2 + width ** 2);
  const t = Math.max(0, Math.min(1, along));
  return Math.hypot(forward - reach * t, lateral - width * (1 - t)) <= radius;
}

export function updateKnockback(state, target) {
  const remaining = target.knockbackTimer ?? 0;
  if (remaining <= 0) return false;
  if (state.time.tick <= target.knockbackStart) return true;
  const after = remaining <= STEP + 1e-9 ? 0 : remaining - STEP;
  const delta = (remaining ** 2 - after ** 2) / COMBAT.knockbackTime ** 2;
  moveBody(state, target, target.knockbackX * delta, target.knockbackY * delta);
  target.knockbackTimer = after;
  return true;
}

export function damageCreature(state, creature, damage, source, pierce = false) {
  damage = Math.min(creature.health, damage);
  creature.health -= damage;
  creature.hitTimer = VISUAL_TIMING.hit;
  if (source === 'strike' || source === 'throw') {
    state.events.push({ type: 'hit', id: creature.id, kind: creature.kind, x: creature.x, y: creature.y, damage, source, pierce });
  }
  if (creature.health === 0) {
    const { id, kind, x, y } = creature;
    const wildlife = WILDLIFE[kind];
    const roster = wildlife ? state.animals : state.creatures;
    roster.splice(roster.indexOf(creature), 1);
    state.events.push({ type: 'kill', id, kind, x, y, source });
    if (wildlife) {
      let offset = -10;
      for (const [item, count] of Object.entries(wildlife.drop)) {
        dropItem(state, item, count, x + offset, y);
        offset += 20;
      }
    } else {
      dropMistglass(state, x, y);
    }
  }
  return damage;
}
