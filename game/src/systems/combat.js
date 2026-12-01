import { COMBAT, VISUAL_TIMING, WILDLIFE } from '../config.js';
import { moveBody } from '../entities/player.js';
import { dropItem, dropMistglass } from '../world/resources.js';
import { selectedItem } from './inventory.js';

export function attackDirection(state, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 'invalidTarget';
  const { player, inventory } = state;
  if (player.attackCooldown > 0) return 'attackCooldown';

  const spear = selectedItem(inventory) === 'spear';
  const reach = spear ? COMBAT.spearReach : COMBAT.unarmedReach;
  const cosine = Math.cos(spear ? COMBAT.spearArc : COMBAT.unarmedArc);
  const dx = x - player.x;
  const dy = y - player.y;
  const angle = dx || dy ? Math.atan2(dy, dx) : Math.atan2(player.facingY, player.facingX);
  player.attackCooldown = COMBAT.cooldown;
  player.swingTimer = VISUAL_TIMING.swing;
  player.swingKind = spear ? 'spear' : 'unarmed';
  player.swingAngle = angle;
  player.facingX = Math.cos(angle);
  player.facingY = Math.sin(angle);
  state.events.push({ type: 'swing', x: player.x, y: player.y, angle, reach, kind: player.swingKind });

  let target = null;
  let nearest = Infinity;
  for (const creature of [...state.creatures, ...state.animals]) {
    const offsetX = creature.x - player.x;
    const offsetY = creature.y - player.y;
    const distance = Math.hypot(offsetX, offsetY);
    if (distance >= nearest || distance > reach + creature.radius) continue;
    if (offsetX * player.facingX + offsetY * player.facingY < distance * cosine) continue;
    target = creature;
    nearest = distance;
  }
  if (target) {
    damageCreature(state, target, spear ? COMBAT.spearDamage : COMBAT.unarmedDamage, 'strike');
    if (target.health > 0 && !(target.snaredFor > 0)) {
      moveBody(state, target, player.facingX * COMBAT.knockback, player.facingY * COMBAT.knockback);
    }
  }
  return null;
}

export function damageCreature(state, creature, damage, source) {
  damage = Math.min(creature.health, damage);
  creature.health -= damage;
  creature.hitTimer = VISUAL_TIMING.hit;
  if (source === 'strike') {
    state.events.push({ type: 'hit', id: creature.id, kind: creature.kind, x: creature.x, y: creature.y, damage });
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
