import { COMBAT, VISUAL_TIMING } from '../config.js';
import { moveBody } from '../entities/player.js';
import { dropMistglass } from '../world/resources.js';
import { selectedItem } from './inventory.js';

export function attackCreature(state, creature) {
  const { player, inventory } = state;
  const spear = selectedItem(inventory) === 'spear';
  const x = creature.x - player.x;
  const y = creature.y - player.y;
  const distance = Math.hypot(x, y);
  if (distance > (spear ? COMBAT.spearReach : COMBAT.unarmedReach) + creature.radius) return 'outOfReach';
  if (player.attackCooldown > 0) return 'attackCooldown';

  player.attackCooldown = COMBAT.cooldown;
  player.swingTimer = VISUAL_TIMING.swing;
  player.swingKind = spear ? 'spear' : 'unarmed';
  if (distance > 0) {
    player.facingX = x / distance;
    player.facingY = y / distance;
  }
  const damage = Math.min(creature.health, spear ? COMBAT.spearDamage : COMBAT.unarmedDamage);
  creature.health -= damage;
  creature.hitTimer = VISUAL_TIMING.hit;
  state.events.push({ type: 'hit', id: creature.id, kind: creature.kind, x: creature.x, y: creature.y, damage });
  if (creature.health === 0) {
    state.creatures.splice(state.creatures.indexOf(creature), 1);
    state.events.push({ type: 'kill', id: creature.id, kind: creature.kind, x: creature.x, y: creature.y });
    dropMistglass(state, creature.x, creature.y);
  } else {
    moveBody(state, creature, player.facingX * COMBAT.knockback, player.facingY * COMBAT.knockback);
  }
  return null;
}
