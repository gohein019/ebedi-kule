// Hasar, iyileştirme ve durum efektleri — tek merkez.
import { canFightInRift } from '../world/Rift.js';
import { BALANCE } from '../data/balance.js';
import { attributeRank } from './Adventure.js';
import { angleTo, dist, hex } from '../core/math.js';

export const Combat = {
  /**
   * @param game  Game
   * @param src   saldıran (null olabilir)
   * @param tgt   hedef
   * @param raw   ham hasar
   * @param opts  { color, noCrit, silent }
   */
  damage(game, src, tgt, raw, opts = {}) {
    if (!tgt || !tgt.alive) return 0;
    if (!canFightInRift(src, tgt)) return 0;
    if (tgt.invulnerable) return 0;
    if (tgt.save && tgt.dash && !tgt.dash.dmg) return 0; // takla sırasında vurulmaz
    const now = game.time;
    if (tgt.mod('invuln')) {
      game.fx.float(tgt.x, tgt.z, 'Bağışık', '#fff6b0', 13);
      return 0;
    }
    let amount = raw * (src ? src.mod('atkMult') : 1);
    if (src?.floorBuffs?.includes('rage') && src.hp < src.maxHp * BALANCE.floorBuffs.lowHp) amount *= 1 + BALANCE.floorBuffs.rage;
    let crit = false;
    if (src && src.crit && !opts.noCrit && Math.random() < src.crit) { amount *= 1.8; crit = true; }
    const defense = tgt.def * (tgt.exposedUntil > now ? tgt.exposedFactor ?? 0.74 : 1);
    const red = defense / (defense + 60);
    amount *= (1 - red) * (1 - tgt.mod('dmgReduce'));
    amount = Math.max(1, amount * (0.92 + Math.random() * 0.16));
    if (tgt.invulnerableUntil > now) amount *= 0.25;
    if (tgt.def_?.tactic === 'guard' && src && !opts.secondary && !(tgt.exposedUntil > now)) {
      const a = angleTo(tgt.x, tgt.z, src.x, src.z) - tgt.facing;
      if (Math.cos(a) > 0.45 && tgt.windup <= 0) amount *= 0.58;
    }
    if (tgt.isBoss && src?.owner) {
      const left = tgt.maxHp * 0.35 - (tgt.allyDamage || 0);
      amount = Math.min(amount * 0.45, left, Math.max(0, tgt.hp - 1));
      if (amount <= 0) return 0;
      tgt.allyDamage = (tgt.allyDamage || 0) + amount;
    }

    // Art arda gelen küçük isabetler oyuncuyu eritmesin; daha ağır bir darbe yine işler.
    if (tgt.save && src && src.team !== tgt.team && !opts.secondary) {
      if (now < tgt.hurtUntil && amount <= tgt.hurtBy * 1.4) return 0;
      tgt.hurtUntil = now + BALANCE.mercy; tgt.hurtBy = amount;
    }

    if (tgt.shield > 0) {
      const absorbed = Math.min(tgt.shield, amount);
      tgt.shield -= absorbed; amount -= absorbed;
      if (absorbed > 0 && amount <= 0) { game.fx.float(tgt.x, tgt.z, `(${Math.round(absorbed)})`, '#ffe066', 12); return 0; }
    }

    tgt.hp -= amount;
    tgt.flash = 0.15;
    const isPlayerSide = tgt.team === 'player';
    if (!opts.silent) {
      const color = isPlayerSide ? '#ff5e5e' : crit ? '#ffd23f' : opts.color || '#ffffff';
      game.fx.float(tgt.x, tgt.z, (crit ? '✦' : '') + Math.round(amount), color, crit ? 20 : isPlayerSide ? 15 : 16, (tgt.scale || 1) * 2);
    }
    if (src) {
      const ls = src.mod('lifesteal');
      if (ls > 0) this.heal(game, src, amount * ls, true);
    }
    tgt.onDamaged?.(game, src, amount);
    if (tgt.armorMemory?.trait === 'ward' && amount > tgt.maxHp * 0.10 && !(tgt.wardUntil > now) && tgt.hp > 0) {
      tgt.wardUntil = now + 15;
      tgt.addBuff('memoryWard', 4, { shield: 0.095 }, now, 0xd7b79d);
      game.fx.ring(tgt.x, tgt.z, 1.5, 0xd7b79d, 0.4);
    }
    if (tgt === game.player) game.renderer.addShake(Math.min(0.35, amount / tgt.maxHp * 2));

    if (tgt.hp <= 0) {
      tgt.hp = 0;
      tgt.alive = false;
      game.onDeath(tgt, src);
    }
    if (tgt.reflect && src?.alive && src.team !== tgt.team && !opts.secondary) {
      this.damage(game, tgt, src, amount * tgt.reflect, { secondary: true, noCrit: true, color: '#e1baa1' });
    }
    if (opts.echo && src?.save && !(src.echoUntil > now)) {
      src.echoUntil = now + 7;
      const { x, z } = tgt;
      const radius = 2.35, color = 0xb5baff;
      game.fx.zone({ x, z, r: radius, delay: 0.65, color, team: src.team, onTick: () => {
        if (!src.alive) return;
        for (const u of this.unitsInRadius(game, x, z, radius, src.team)) {
          this.damage(game, src, u, src.atk * 0.42, { secondary: true, noCrit: true });
        }
        game.fx.ring(x, z, radius, color, 0.38);
      } });
    }
    if (src?.save && tgt.team === 'enemy' && !opts.secondary) this.memoryHit(game, src, tgt);
    return amount;
  },

  /** Hedefi verilen yöne iter ve kısa süre sendeletir. Bosslar yerinden oynamaz. */
  push(game, tgt, angle, force) {
    if (!tgt?.alive || tgt.isBoss) return;
    const weight = (tgt.rank === 'elite' ? .4 : tgt.rank === 'veteran' ? .7 : 1) * (tgt.def_?.tactic === 'guard' ? .55 : 1) / Math.max(1, tgt.scale || 1);
    tgt.pushX = Math.cos(angle) * force * weight; tgt.pushZ = Math.sin(angle) * force * weight;
    if (tgt.save) return;
    tgt.flinchUntil = game.time + BALANCE.flinch;
    if (tgt.rank !== 'elite') tgt.windup = 0;
  },

  memoryHit(game, source, target) {
    const weapon = source.weaponMemory;
    const rank = key => attributeRank(weapon, key);
    const effects = new Set(weapon?.attributes || []);
    if (weapon?.trait) effects.add(weapon.trait);
    if (source.charmMemory?.trait === 'pulse') effects.add('pulse');
    if (effects.size === 0) return;
    if (effects.has('pierce') && !(source.pierceUntil > game.time)) {
      source.pierceUntil = game.time + 3;
      this.memoryArc(game, source, target, 0.29, 0xd0e9d1);
    }
    source.memoryHits = ((source.memoryHits || 0) + 1) % 3;
    if (source.memoryHits !== 0) return;
    if (effects.has('ember') && target.alive) {
      this.applyEffects(game, source, target, { dot: { dmg: 0.095 + (rank('ember') - 1) * .026 + (effects.has('frost') ? .045 : 0), dur: 2 + (rank('ember') - 1) * .25 } });
      game.fx.burst(target.x, target.z, 0xff8e49, 10, { life: 0.42, speed: 2 });
    }
    if (effects.has('frost') && target.alive) this.applyEffects(game, source, target, { slow: { pct: .25 + (rank('frost') - 1) * .06, dur: 2 + (rank('frost') - 1) * .3 } });
    if (effects.has('fracture') && target.alive) {
      target.exposedUntil = game.time + 3 + (rank('fracture') - 1) * .45;
      target.exposedFactor = .74 - (rank('fracture') - 1) * .065;
      game.fx.float(target.x, target.z, 'Zırh çatladı', '#f9b7a0', 12);
    }
    if (effects.has('leech')) this.heal(game, source, source.atk * (.21 + (rank('leech') - 1) * .11));
    if (effects.has('storm') || effects.has('pulse')) {
      const synergy = effects.has('storm') && effects.has('fracture');
      this.memoryArc(game, source, target, .38 + (rank('storm') - 1) * .1 + (synergy ? .14 : 0), 0xffdf78, synergy ? 5.8 : 4);
    }
  },

  memoryArc(game, source, target, ratio, color, range = 4) {
    const next = game.units.find(u => u.alive && u.team !== source.team && u !== target &&
      u.targetable !== false && dist(u.x, u.z, target.x, target.z) <= range);
    if (!next) return;
    this.damage(game, source, next, source.atk * ratio, { secondary: true, noCrit: true });
    game.fx.ring(next.x, next.z, 1.1, color, 0.28);
  },

  heal(game, tgt, amount, quiet = false) {
    if (!tgt.alive) return;
    const before = tgt.hp;
    tgt.hp = Math.min(tgt.maxHp, tgt.hp + amount);
    const gained = tgt.hp - before;
    if (!quiet && gained >= 1) game.fx.float(tgt.x, tgt.z, '+' + Math.round(gained), '#7dffa1', 15);
  },

  /** Durum efektleri uygula. */
  applyEffects(game, src, tgt, effects) {
    if (!effects || !tgt.alive || !canFightInRift(src,tgt)) return;
    const now = game.time;
    const resist = tgt.isBoss ? 0.3 : 1;
    if (effects.stun) {
      tgt.status.stunUntil = Math.max(tgt.status.stunUntil, now + effects.stun * resist);
      game.fx.float(tgt.x, tgt.z, 'Sersem!', '#ffd28a', 12, 2.6);
    }
    if (effects.root) tgt.status.rootUntil = Math.max(tgt.status.rootUntil, now + effects.root * resist);
    if (effects.slow) {
      tgt.status.slowPct = Math.max(now < tgt.status.slowUntil ? tgt.status.slowPct : 0, effects.slow.pct);
      tgt.status.slowUntil = Math.max(tgt.status.slowUntil, now + effects.slow.dur);
    }
    if (effects.dot && src) {
      const existing = tgt.status.dots.find(dot => dot.src === src && dot.dps === src.atk * effects.dot.dmg);
      if (existing) existing.until = now + effects.dot.dur;
      else tgt.status.dots.push({ src, dps: src.atk * effects.dot.dmg, until: now + effects.dot.dur, next: now + 0.5 });
    }
  },

  /** Süreli hasarları işle (her birim için frame başına). */
  tickDots(game, e) {
    const now = game.time;
    if (!e.status.dots.length) return;
    for (const d of e.status.dots) {
      if (now >= d.next && now <= d.until) {
        d.next += 0.5;
        this.damage(game, d.src, e, d.dps * 0.5, { noCrit: true, secondary: true, color: '#ffc888' });
      }
    }
    e.status.dots = e.status.dots.filter((d) => d.until > now);
  },

  /** Bir noktanın etrafındaki düşman takım birimleri. */
  unitsInRadius(game, x, z, r, team) {
    return game.units.filter((u) => u.alive && u.team !== team && u.targetable !== false &&
      (u.x - x) ** 2 + (u.z - z) ** 2 <= (r + u.radius) ** 2);
  },

  unitsInCone(game, x, z, r, angle, spread, team) {
    return game.units.filter((u) => {
      if (!u.alive || u.team === team || u.targetable === false) return false;
      const dx = u.x - x, dz = u.z - z;
      const d = Math.hypot(dx, dz);
      if (d > r + u.radius) return false;
      if (d < u.radius + 0.3) return true;
      let a = Math.atan2(dz, dx) - angle;
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      return Math.abs(a) <= spread / 2 + Math.atan2(u.radius, d);
    });
  },
};

export { hex };
