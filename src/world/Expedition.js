import { BALANCE } from '../data/balance.js';
import { MEMORIES, RANKS, TIER_COLORS, memoryReward } from '../data/adventure.js';
import { angleTo, dist, seeded } from '../core/math.js';
import { Combat } from '../systems/Combat.js';
import { addMemory } from '../systems/Adventure.js';
import { Unit } from '../entities/Unit.js';
import { CLASS_LOOKS } from '../entities/Models.js';

const EVENTS = {
  shrine: { name: 'Çatlak Sunak', note: 'İncele · 3 öz al, bir Seçkin muhafız uyanır.', color: 0xdba3ff },
  cache: { name: 'Mühürlü Sandık', note: 'Aç · 2 öz ve rastgele bir nitelik taşı.', color: 0xffc47b },
  oath: { name: 'Kırık Yemin', note: 'Dinle · Önceki tırmanıştan bir iz, 3 öz ve şifa.', color: 0x92dfb4 },
};

export function encounterPlan(level, floor, seed = Math.floor(Math.random() * 2 ** 31)) {
  const rng = seeded(seed);
  const { cfg, packs } = level;
  if (cfg.boss) return { enemies: [], event: null, goal: 'clear' };
  const event = floor === 2 ? 'cache'
    : floor === 7 ? 'oath'
      : floor >= 3 && rng() < (floor >= 41 ? 0.65 : 0.32) ? ['shrine', 'cache', 'oath'][Math.floor(rng() * 3)] : null;
  const goal = floor >= 41 && floor % 4 === 2 ? 'bounty'
    : floor >= 41 && floor % 4 === 3 ? 'escort' : 'clear';
  const enemies = [];
  const count = goal === 'escort' ? Math.max(10, cfg.enemyCount - 6) : cfg.enemyCount;
  for (let i = 0; i < count; i++) {
    const packId = packs.length ? i % packs.length : -1;
    const center = packs[packId] || { x: level.W / 2, z: level.H * 0.4 };
    const angle = rng() * Math.PI * 2;
    const radius = 0.4 + rng() * 2;
    const enemy = cfg.biome.enemies[Math.floor(rng() * cfg.biome.enemies.length)];
    const rankRoll = rng();
    const mark = goal === 'bounty' && i < 2 || goal === 'escort' && i === 0;
    const rank = mark ? 'elite' : floor >= 4 && (i === 0 && floor % 3 === 0 || rankRoll < (floor >= 41 ? 0.15 : 0.07)) ? 'elite'
      : floor >= 2 && (i === 1 || rankRoll < 0.30) ? 'veteran' : 'normal';
    enemies.push({ id: enemy, rank, mark, packId, x: center.x + Math.cos(angle) * radius, z: center.z + Math.sin(angle) * radius });
  }
  return { enemies, event, goal };
}

export function goalRemaining(game) {
  if (game.floorGoal === 'bounty') return game.units.filter(u => u.alive && u.mark).length;
  if (game.floorGoal === 'escort') return game.units.filter(u => u.alive && !u.riftGuard && (u.mark || u.team === 'enemy' && u.aggro)).length;
  return game.units.filter(u => u.alive && !u.riftGuard && u.team === 'enemy').length;
}

export function makeEvent(level, type) {
  if (!type) return null;
  const candidates = [level.W / 2 + 4, level.W / 2 - 4, level.W / 2];
  const z = level.H - 6;
  const x = candidates.find(px => !level.blocked(px, z, 1.2)) ?? level.spawn.x;
  return { ...EVENTS[type], type, x, z, used: false };
}

export function activateEvent(game) {
  const e = game.floorEvent;
  if (!e || e.used || game.level.portal.active || game.save.eventClaims.includes(game.floor)) return false;
  if (!game.player.alive || dist(game.player.x, game.player.z, e.x, e.z) >= 3) return false;
  e.used = true;
  game.save.eventClaims.push(game.floor);
  game.save.essence += e.type === 'cache' ? 2 : 3;
  if (e.type === 'shrine') {
    const id = game.level.cfg.biome.enemies[0];
    const u = game.spawnUnit(id, e.x, e.z - 3, { rank: 'elite' });
    u.setAggro(game);
  } else if (e.type === 'cache') {
    const stones = Object.keys(game.save.stones);
    const stone = game.floor === 2 ? 'ember' : stones[Math.floor(Math.random() * stones.length)];
    game.save.stones[stone]++;
  } else {
    Combat.heal(game, game.player, game.player.maxHp * 0.35);
  }
  game.fx.ring(e.x, e.z, 3.2, e.color, 0.7);
  game.hud.toast(e.type === 'shrine' ? '+3 öz · Seçkin muhafız uyandı' : e.type === 'cache' ? '+2 öz · Nitelik taşı' : '+3 öz · Yankı canını yeniledi');
  game.persist();
  return true;
}

export function awardKill(game, victim) {
  if (victim.encounterAdd || victim.rewarded) return;
  victim.rewarded = true;
  const s = game.save;
  const first = victim.isBoss && !s.bossClaims.includes(game.floor);
  if (first) {
    s.bossClaims.push(game.floor);
    s.essence += (game.floor % 10 === 0 ? 9 : 6) + ((victim.bossTier || 1) - 1) * BALANCE.boss.essence;
  } else if (victim.rank === 'elite') {
    s.essence += 2;
  }
  const starter = game.floor === 1 && !s.starterClaimed && !game.loot.some(drop => drop.starter);
  const drop = memoryReward({ floor: game.floor, biome: game.level.cfg.biome.id,
    rank: victim.rank, enemy: victim.enemyId, boss: victim.isBoss, first, starter, dropBonus: game.player.dropBonus });
  if (!drop) return;
  const source = starter ? 'İlk kat' : victim.name;
  if (victim.isBoss) {
    addMemory(s, { ...drop, source });
    game.hud.toast(`Hafıza kazanıldı · ${MEMORIES[drop.template].name} [I]`);
  } else {
    game.loot.push({ ...drop, x: victim.x, z: victim.z, source, starter });
    game.fx.float(victim.x, victim.z, MEMORIES[drop.template].name, TIER_COLORS[drop.tier], 13, 1.3);
  }
}

export function collectLoot(game, radius = 1.75) {
  if (!game.player.alive) return;
  const s = game.save;
  for (const drop of game.loot) {
    if (drop.taken || dist(game.player.x, game.player.z, drop.x, drop.z) > radius) continue;
    drop.taken = true;
    if (drop.starter && s.starterClaimed) continue;
    if (drop.starter) {
      s.starterClaimed = true;
      s.essence += 4;
    }
    addMemory(s, drop);
    game.hud.toast(`Hafıza alındı · ${MEMORIES[drop.template].name} [I]`);
    game.persist();
  }
  game.loot = game.loot.filter(drop => !drop.taken);
}

export function drawExpedition(game, renderer) {
  const { loot, floorEvent: e, time } = game;
  for (const drop of loot) {
    if (renderer.offscreen(drop.x, drop.z)) continue;
    const color = TIER_COLORS[drop.tier];
    const p = renderer.toScreen(drop.x, drop.z, 0.55 + Math.sin(time * 4) * 0.12);
    renderer.groundCircle(drop.x, drop.z, 0.75, null, color, 1.3);
    const ctx = renderer.ctx;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 9;
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 7); ctx.lineTo(p.x + 5, p.y);
    ctx.lineTo(p.x, p.y + 7); ctx.lineTo(p.x - 5, p.y); ctx.closePath(); ctx.fill();
    ctx.restore();
    if (dist(game.player.x, game.player.z, drop.x, drop.z) < 8) {
      renderer.text(MEMORIES[drop.template].name, drop.x, drop.z, 1.48, { size: 11, color });
    }
  }
  if (e && !e.used && !game.save.eventClaims.includes(game.floor) && !game.level.portal.active) {
    const color = '#' + e.color.toString(16).padStart(6, '0');
    renderer.groundCircle(e.x, e.z, 1.1, '#201a2c80', color, 2);
    renderer.groundCircle(e.x, e.z, 0.55 + Math.sin(time * 2) * 0.13, null, color, 1);
    renderer.addLight(e.x, e.z, 3, 0.65, color + '16');
    renderer.text(e.name, e.x, e.z, 1.35, { color, size: 12 });
  }
}

export class Companion extends Unit {
  constructor(profile, owner, x, z) {
    super(profile.enemy, { team: 'player', owner, x, z });
    this.profile = profile;
    this.isCompanion = true;
    this.shape = 'humanoid';
    this.name = profile.name;
    this.look = CLASS_LOOKS[profile.classId];
    this.scale = 0.95;
    this.hp = this.maxHp = Math.round(owner.maxHp * (profile.classId === 'warrior' ? 0.7 : 0.48));
    this.atk = owner.atk * (profile.classId === 'ranger' ? 0.27 : 0.19);
    this.spd = owner.spd * 1.05;
    this.projectile = profile.classId !== 'warrior';
    this.projColor = profile.classId === 'ranger' ? 0xaadb9a : 0xffedad;
    this.range = this.projectile ? 8 : 2.0;
    this.cooldown = 0;
  }

  findTarget(game) {
    const enemy = this.owner.attackTarget;
    if (enemy?.alive && dist(this.owner.x, this.owner.z, enemy.x, enemy.z) <= 12) {
      return { unit: enemy, d: dist(this.x, this.z, enemy.x, enemy.z) };
    }
    if (!game.inCombat) return { unit: null, d: Infinity };
    const nearest = super.findTarget(game);
    return nearest.unit && dist(this.owner.x, this.owner.z, nearest.unit.x, nearest.unit.z) <= 11
      ? nearest : { unit: null, d: Infinity };
  }

  update(dt, game) {
    if (!this.alive || !this.owner.alive) return;
    if (dist(this.x, this.z, this.owner.x, this.owner.z) > 13) {
      this.x = this.owner.x - 1.5;
      this.z = this.owner.z + 1.5;
      game.level.resolve(this);
    }
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.cooldown === 0 && this.profile.classId === 'cleric' && this.owner.hp < this.owner.maxHp * 0.62 &&
      dist(this.x, this.z, this.owner.x, this.owner.z) < 7) {
      this.cooldown = 13;
      Combat.heal(game, this.owner, this.owner.maxHp * 0.15);
      game.fx.ring(this.owner.x, this.owner.z, 2.1, 0x8ce8bd, 0.6);
    }
    if (this.cooldown === 0 && this.profile.classId === 'warrior' && this.findTarget(game).unit) {
      this.cooldown = 14;
      for (const u of Combat.unitsInRadius(game, this.x, this.z, 4, this.team)) {
        if (!u.isBoss) { u.taunt = { unit: this, until: game.time + 2.4 }; u.setAggro(game); }
      }
      game.fx.ring(this.x, this.z, 4, 0xdfba86, 0.5);
    }
    super.update(dt, game);
  }
}
