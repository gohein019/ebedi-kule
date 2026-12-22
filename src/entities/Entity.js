// Tüm savaşan birimlerin (oyuncu, düşman, çağrılan) ortak tabanı.
let NEXT_ID = 1;

export class Entity {
  constructor(o = {}) {
    this.id = NEXT_ID++;
    this.x = o.x ?? 0; this.z = o.z ?? 0;
    this.radius = o.radius ?? 0.5;
    this.team = o.team ?? 'enemy';
    this.name = o.name ?? '';
    this.maxHp = o.maxHp ?? 100; this.hp = this.maxHp;
    this.atk = o.atk ?? 10; this.def = o.def ?? 0; this.spd = o.spd ?? 4;
    this.shape = o.shape ?? 'humanoid';
    this.color = o.color; this.scale = o.scale ?? 1; this.look = o.look;
    this.alive = true;
    this.facing = 0; this.moving = false; this.walkPhase = 0;
    this.attackAnim = 0; this.flash = 0; this.attackCd = 0;
    this.status = { stunUntil: 0, rootUntil: 0, slowPct: 0, slowUntil: 0, dots: [] };
    this.buffs = [];   // { id, until, mods, color }
    this.shield = 0;
    this.pushX = 0; this.pushZ = 0; // itilme hızı
    this.flinchUntil = 0;
    this.isBoss = false;
  }

  /** Buff'lardan bir değiştiriciyi birleştir. */
  mod(key) {
    switch (key) {
      case 'dmgReduce': return this.buffs.reduce((m, b) => Math.max(m, b.mods[key] || 0), 0);
      case 'atkMult': case 'rateMult': case 'spdMult':
        return this.buffs.reduce((m, b) => m * (b.mods[key] || 1), 1);
      case 'lifesteal': case 'rangeAdd':
        return this.buffs.reduce((m, b) => m + (b.mods[key] || 0), 0);
      case 'invuln': return this.buffs.some((b) => b.mods.invuln);
      default: return 0;
    }
  }

  addBuff(id, duration, mods, now, color) {
    this.buffs = this.buffs.filter((b) => b.id !== id);
    this.buffs.push({ id, until: now + duration, mods: mods || {}, color });
    if (mods?.shield) this.shield = this.maxHp * mods.shield;
  }

  stunned(now) { return now < this.status.stunUntil; }
  rooted(now) { return now < this.status.rootUntil || this.stunned(now); }

  speed(now) {
    const slow = now < this.status.slowUntil ? 1 - this.status.slowPct : 1;
    return this.spd * slow * this.mod('spdMult');
  }

  /** Hedefe doğru yürü. Vardıysa true. */
  moveToward(tx, tz, dt, now, stopDist = 0.1) {
    const dx = tx - this.x, dz = tz - this.z;
    const d = Math.hypot(dx, dz);
    if (d <= stopDist) { this.moving = false; return true; }
    this.facing = Math.atan2(dz, dx);
    if (this.rooted(now)) { this.moving = false; return false; }
    const step = Math.min(d - stopDist * 0.5, this.speed(now) * dt);
    this.x += (dx / d) * step; this.z += (dz / d) * step;
    this.moving = true;
    this.walkPhase += dt * this.speed(now) * 2.2;
    return false;
  }

  face(tx, tz) { this.facing = Math.atan2(tz - this.z, tx - this.x); }

  updateCommon(dt, now) {
    this.flash = Math.max(0, this.flash - dt);
    this.attackAnim = Math.max(0, this.attackAnim - dt * 3);
    this.attackCd = Math.max(0, this.attackCd - dt);
    if (this.pushX || this.pushZ) {
      this.x += this.pushX * dt; this.z += this.pushZ * dt;
      const k = Math.exp(-10 * dt);
      this.pushX *= k; this.pushZ *= k;
      if (Math.hypot(this.pushX, this.pushZ) < .3) this.pushX = this.pushZ = 0;
    }
    if (this.buffs.length) {
      const before = this.buffs.length;
      this.buffs = this.buffs.filter((b) => b.until > now);
      if (before !== this.buffs.length && !this.buffs.some((b) => b.mods.shield)) this.shield = 0;
    }
  }
}
