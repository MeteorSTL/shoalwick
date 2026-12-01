import { COMBAT, VISUAL_TIMING, WILDLIFE } from '../config.js';
import { moveBody } from '../entities/player.js';
import { dropItem, dropMistglass } from '../world/resources.js';
import { selectedItem } from './inventory.js';

export function attackDirection(state, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 'invalidTarget';
  const { player, inventory } = state;
  if (player.attackCooldown > 0) return 'attackCooldown';

  const item = selectedItem(inventory);
  const kind = Object.hasOwn(COMBAT.strikes, item) ? item : 'unarmed';
  const { reach, arc, damage } = COMBAT.strikes[kind];
  const piercing = kind !== 'unarmed' && player.pierceWindow > 0;
  if (piercing) player.pierceWindow = 0;
  const cosine = Math.cos(arc);
  const dx = x - player.x;
  const dy = y - player.y;
  const angle = dx || dy ? Math.atan2(dy, dx) : Math.atan2(player.facingY, player.facingX);
  player.attackCooldown = COMBAT.cooldown;
  player.swingTimer = VISUAL_TIMING.swing;
  player.swingKind = kind;
  player.swingAngle = angle;
  player.facingX = Math.cos(angle);
  player.facingY = Math.sin(angle);
  state.events.push({ type: 'swing', x: player.x, y: player.y, angle, reach, kind, pierce: piercing });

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
    const { id, kind: targetKind, x, y } = target;
    const dealt = damageCreature(state, target, piercing ? Math.round(damage * COMBAT.pierce.damageScale) : damage, 'strike', piercing);
    if (piercing) state.events.push({ type: 'pierce', id, kind: targetKind, item, x, y, angle, damage: dealt });
    if (target.health > 0 && !(target.snaredFor > 0)) {
      const distance = piercing ? COMBAT.pierce.knockback : COMBAT.knockback;
      moveBody(state, target, player.facingX * distance, player.facingY * distance);
    }
  }
  return null;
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
