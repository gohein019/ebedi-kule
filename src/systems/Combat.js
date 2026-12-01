// Hasar, iyileştirme ve durum efektleri — tek merkez.
import { hex } from '../core/math.js';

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
    if (tgt.invulnerable) return 0;
    const now = game.time;
    if (tgt.mod('invuln')) {
      game.fx.float(tgt.x, tgt.z, 'Bağışık', '#fff6b0', 13);
      return 0;
    }
    let amount = raw * (src ? src.mod('atkMult') : 1);
    let crit = false;
    if (src && src.crit && !opts.noCrit && Math.random() < src.crit) { amount *= 1.8; crit = true; }
    const red = tgt.def / (tgt.def + 60);
    amount *= (1 - red) * (1 - tgt.mod('dmgReduce'));
    amount = Math.max(1, amount * (0.92 + Math.random() * 0.16));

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
    if (tgt === game.player) game.renderer.addShake(Math.min(0.35, amount / tgt.maxHp * 2));

    if (tgt.hp <= 0) {
      tgt.hp = 0;
      tgt.alive = false;
      game.onDeath(tgt, src);
    }
    return amount;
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
    if (!effects || !tgt.alive) return;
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
      tgt.status.dots.push({ src, dps: src.atk * effects.dot.dmg, until: now + effects.dot.dur, next: now + 0.5 });
    }
  },

  /** Süreli hasarları işle (her birim için frame başına). */
  tickDots(game, e) {
    const now = game.time;
    if (!e.status.dots.length) return;
    for (const d of e.status.dots) {
      if (now >= d.next && now <= d.until) {
        d.next += 0.5;
        this.damage(game, d.src, e, d.dps * 0.5, { noCrit: true, color: '#b6ff6a' });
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
