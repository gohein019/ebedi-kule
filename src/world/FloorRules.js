import { BALANCE } from '../data/balance.js';
import { dist, seeded } from '../core/math.js';
import { Combat } from '../systems/Combat.js';

export const BUFF_NAMES = { haste: 'Çevik', armor: 'Taş Deri', regen: 'Yenilenme', burst: 'Kor Patlaması', rage: 'Son Öfke' };
export function floorBuffs(floor) {
  const count = BALANCE.floorBuffs.starts.filter(n => floor >= n).length;
  const pool = Object.keys(BUFF_NAMES), rng = seeded(floor * 2797);
  return Array.from({ length: count }, () => pool.splice(Math.floor(rng() * pool.length), 1)[0]);
}

export function prepareEnemy(unit, buffs, members) {
  if (unit.team !== 'enemy') return;
  const cfg = BALANCE.floorBuffs;
  unit.floorBuffs = buffs;
  if (buffs.includes('haste')) unit.spd *= 1 + cfg.speed;
  if (buffs.includes('armor')) unit.def *= 1 + cfg.armor;
  unit.basePartyHp = unit.maxHp;
  unit.basePartyAtk = unit.atk;
  scaleEnemy(unit, members);
}
export function scaleEnemy(unit, members) {
  if (unit.team !== 'enemy' || !unit.basePartyHp) return;
  const previous = unit.maxHp, ratio = unit.hp / previous;
  const config = BALANCE.party, extra = Math.max(0, members - 1);
  unit.maxHp = Math.round(unit.basePartyHp * (1 + extra * (unit.isBoss ? config.bossHp : config.hp)));
  unit.hp = unit.maxHp * ratio;
  if (unit.isBoss) unit.allyDamage *= unit.maxHp / previous;
  unit.atk = unit.basePartyAtk * (1 + extra * config.atk);
}
export function deathBurst(game, victim) {
  if (!victim.floorBuffs?.includes('burst')) return;
  const { x, z } = victim, cfg = BALANCE.floorBuffs;
  game.fx.zone({ x, z, r: cfg.radius, delay: cfg.delay, color: 0xf69350, team: victim.team,
    onTick: () => { for (const target of Combat.unitsInRadius(game, x, z, cfg.radius, victim.team))
      Combat.damage(game, victim, target, victim.atk * cfg.burst, { secondary: true }); } });
}

export function chestSpot(level) {
  const { x, z } = level.spawn;
  for (const dx of [-4, 4, -2, 2, 0]) if (!level.blocked(x + dx, z - 1, .8)) return { x: x + dx, z: z - 1 };
  return { x, z };
}
export function visitChest(save, floor, roll = Math.random()) {
  const c = save.chest, rules = BALANCE.chest;
  if (c.floor !== floor) {
    c.floor = floor; c.opened = false;
    c.found = c.misses >= rules.pity - 1 || roll < rules.chance;
    c.misses = c.found ? 0 : c.misses + 1;
  }
  return c.found;
}
export function openChest(game) {
  const s = game.save, c = s.chest, spot = game.floorChest;
  if (!game.player.alive || !spot || c.floor !== game.floor || c.opened || !c.found ||
      dist(game.player.x, game.player.z, spot.x, spot.z) >= 3) return false;
  const rules = BALANCE.chest, repeat = c.claims.includes(game.floor);
  const gold = Math.max(1, Math.floor((rules.gold + rules.perFloor * game.floor) * (repeat ? rules.repeat : 1)));
  const essence = repeat ? rules.repeatEssence : rules.essence;
  c.opened = true;
  if (!repeat) c.claims.push(game.floor);
  s.gold += gold; s.essence += essence;
  game.hud.toast(`Kat sandığı · +${gold} altın · +${essence} öz${repeat ? ' · tekrar' : ''}`);
  game.persist();
  return true;
}
