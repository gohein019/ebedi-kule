// Yapay zekâ kontrollü birimler: düşmanlar, çağrılan müttefikler ve bosslar.
import { Entity } from './Entity.js';
import { Projectile } from './Projectile.js';
import { Combat } from '../systems/Combat.js';
import { ENEMIES } from '../data/enemies.js';
import { lookForEnemy, BOSS_LOOKS } from './Models.js';
import { rand, pick, angleTo, dist } from '../core/math.js';

export class Unit extends Entity {
  /**
   * @param {string} enemyId  ENEMIES anahtarı
   * @param {object} o        { x, z, team, scale (kat ölçeği), owner, ttl, packId }
   */
  constructor(enemyId, o) {
    const d = ENEMIES[enemyId];
    const sc = o.statScale || { hp: 1, atk: 1 };
    super({
      x: o.x, z: o.z, team: o.team || 'enemy', name: d.name,
      maxHp: Math.round(d.hp * sc.hp), atk: d.atk * sc.atk, def: d.def * (1 + (o.floor || 1) * 0.08),
      spd: d.spd, shape: d.shape, color: d.color, scale: d.scale,
      radius: 0.45 * d.scale + 0.05,
    });
    this.enemyId = enemyId; this.def_ = d;
    this.look = lookForEnemy(enemyId);
    this.range = d.range; this.rate = d.rate;
    this.projectile = !!d.projectile; this.projColor = d.projColor;
    this.aggro = false; this.aggroRange = 8.5;
    this.packId = o.packId ?? -1;
    this.home = { x: o.x, z: o.z };
    this.wanderT = rand(1, 3); this.wanderTarget = null;
    this.windup = 0; this.target = null;
    this.owner = o.owner || null; this.ttl = o.ttl || 0;
    this.xpValue = d.xp; this.goldValue = d.gold;
    this.floor = o.floor || 1;
  }

  findTarget(game) {
    let best = null, bd = Infinity;
    for (const u of game.units) {
      if (!u.alive || u.team === this.team || u.targetable === false) continue;
      const d = (u.x - this.x) ** 2 + (u.z - this.z) ** 2;
      if (d < bd) { bd = d; best = u; }
    }
    return { unit: best, d: Math.sqrt(bd) };
  }

  setAggro(game) {
    if (this.aggro) return;
    this.aggro = true;
    // sürü halinde saldırırlar
    if (this.packId >= 0) for (const u of game.units) if (u.packId === this.packId && u.team === this.team) u.aggro = true;
  }

  onDamaged(game) { if (this.team === 'enemy') this.setAggro(game); }

  update(dt, game) {
    const now = game.time;
    this.updateCommon(dt, now);
    Combat.tickDots(game, this);
    if (!this.alive) return;
    if (this.ttl) {
      this.ttl -= dt;
      if (this.ttl <= 0) { this.alive = false; game.fx.burst(this.x, this.z, this.color, 10); return; }
    }
    if (this.stunned(now)) { this.moving = false; this.windup = 0; return; }

    const { unit: tgt, d } = this.findTarget(game);
    this.target = tgt;
    const isAlly = this.team === 'player';
    if (!isAlly && tgt && d < this.aggroRange) this.setAggro(game);
    if (isAlly) this.aggro = !!tgt && d < 14;

    // saldırı hazırlığı (windup) — oyuncunun kaçabilmesi için
    if (this.windup > 0) {
      this.windup -= dt;
      if (tgt) this.face(tgt.x, tgt.z);
      if (this.windup <= 0 && tgt && tgt.alive) this.performAttack(game, tgt);
      return;
    }

    if (!this.aggro || !tgt) {
      if (isAlly && this.owner) {
        // sahibini takip et
        if (dist(this.x, this.z, this.owner.x, this.owner.z) > 3) this.moveToward(this.owner.x, this.owner.z, dt, now, 2.5);
        else this.moving = false;
        return;
      }
      this.wander(dt, game);
      return;
    }

    const reach = this.range + tgt.radius;
    if (d > reach) {
      this.moveToward(tgt.x, tgt.z, dt, now, reach * 0.9);
    } else {
      this.moving = false;
      this.face(tgt.x, tgt.z);
      if (this.attackCd <= 0) {
        this.windup = this.projectile ? 0.35 : 0.3;
        this.attackAnim = 1;
        this.attackCd = 1 / this.rate;
      }
    }
  }

  wander(dt, game) {
    this.wanderT -= dt;
    if (this.wanderT <= 0) {
      this.wanderT = rand(2, 4);
      this.wanderTarget = { x: this.home.x + rand(-2.5, 2.5), z: this.home.z + rand(-2.5, 2.5) };
    }
    if (this.wanderTarget) {
      const old = this.spd; this.spd *= 0.35;
      if (this.moveToward(this.wanderTarget.x, this.wanderTarget.z, dt, game.time, 0.2)) this.wanderTarget = null;
      this.spd = old;
    } else this.moving = false;
  }

  performAttack(game, tgt) {
    if (this.projectile) {
      game.projectiles.push(new Projectile({
        x: this.x, z: this.z, y: 1.0 * this.scale, angle: angleTo(this.x, this.z, tgt.x, tgt.z),
        speed: 13, range: this.range + 3, team: this.team, src: this, dmg: this.atk, color: this.projColor,
        radius: 0.35, size: 0.8,
      }));
    } else {
      if (dist(this.x, this.z, tgt.x, tgt.z) <= this.range + tgt.radius + 0.6) {
        Combat.damage(game, this, tgt, this.atk);
        game.fx.burst(tgt.x, tgt.z, 0xff5050, 5, { speed: 2.5, life: 0.35, size: 3 });
      }
    }
  }
}

// ── BOSS ────────────────────────────────────────────────────
export class Boss extends Unit {
  constructor(def, o) {
    super(def.shape === 'skeleton' ? 'skel_archer' : 'goblin', o);
    const sc = o.statScale;
    this.isBoss = true;
    this.bossDef = def;
    this.name = def.name; this.title = def.title;
    this.shape = def.shape; this.color = def.color; this.scale = def.scale;
    this.look = { ...(BOSS_LOOKS[o.floor] || {}) };
    if (def.shape === 'skeleton') this.look.weapon = this.look.weapon || 'scythe';
    this.radius = 0.45 * def.scale;
    this.maxHp = this.hp = Math.round(60 * def.hp * sc.hp);
    this.atk = 8 * def.atk * sc.atk;
    this.def = 3 + o.floor * 0.6;
    this.spd = 3.4;
    this.range = 2.2 + def.scale * 0.5; this.rate = 0.7;
    this.projectile = false;
    this.aggroRange = 14;
    this.patternCd = 3;
    this.patternIdx = 0;
    this.enraged = false;
    this.charging = null;
    this.xpValue = 25; this.goldValue = 40;
  }

  update(dt, game) {
    if (!this.alive) return;
    const now = game.time;
    if (!this.enraged && this.hp < this.maxHp * 0.5) {
      this.enraged = true;
      this.spd *= 1.25;
      game.fx.float(this.x, this.z, 'ÖFKELENDİ!', '#ff4040', 26, this.scale * 2.4);
      game.fx.ring(this.x, this.z, 8, 0xff3030, 0.8);
      game.renderer.addShake(0.5);
      game.hud.banner(`${this.name} öfkelendi!`, 'boss');
    }
    if (this.charging) return this.updateCharge(dt, game);
    super.update(dt, game);
    if (!this.aggro || this.stunned(now)) return;
    this.patternCd -= dt * (this.enraged ? 1.5 : 1);
    if (this.patternCd <= 0 && this.windup <= 0) {
      const pats = this.bossDef.patterns;
      const p = pats[this.patternIdx++ % pats.length];
      this.runPattern(p, game);
      this.patternCd = rand(3.2, 4.5);
    }
  }

  runPattern(p, game) {
    const tgt = this.target || game.player;
    const atk = this.atk;
    const team = this.team;
    const fx = game.fx;
    switch (p) {
      case 'slam': {
        const n = this.enraged ? 3 : 1;
        for (let i = 0; i < n; i++) {
          const x = tgt.x + (i ? rand(-3, 3) : 0), z = tgt.z + (i ? rand(-3, 3) : 0);
          fx.zone({ x, z, r: 3, delay: 1.1 + i * 0.25, color: 0xff3a2a, team,
            onTick: (zn) => {
              for (const u of Combat.unitsInRadius(game, zn.x, zn.z, zn.r, team)) Combat.damage(game, this, u, atk * 2.2);
              fx.ring(zn.x, zn.z, zn.r, 0xff6a3a, 0.4); fx.burst(zn.x, zn.z, 0xbb8866, 20, { speed: 5 });
              game.renderer.addShake(0.3);
            } });
        }
        this.attackAnim = 1;
        break;
      }
      case 'nova': {
        fx.zone({ x: this.x, z: this.z, r: 6.5, delay: 1.5, color: 0xff2a6a, team, follow: this,
          onTick: (zn) => {
            for (const u of Combat.unitsInRadius(game, zn.x, zn.z, zn.r, team)) Combat.damage(game, this, u, atk * 2.0);
            fx.ring(zn.x, zn.z, zn.r, 0xff3a8a, 0.6); game.renderer.addShake(0.4);
          } });
        game.fx.float(this.x, this.z, 'Uzaklaş!', '#ff9a9a', 15, this.scale * 2.4);
        break;
      }
      case 'barrage': {
        const waves = this.enraged ? 3 : 2;
        for (let w = 0; w < waves; w++) {
          setTimeoutGame(game, w * 0.5, () => {
            if (!this.alive) return;
            const n = 14, off = w * 0.22;
            for (let i = 0; i < n; i++) {
              game.projectiles.push(new Projectile({
                x: this.x, z: this.z, y: 1.2, angle: off + (i / n) * Math.PI * 2, speed: 9, range: 18,
                team, src: this, dmg: atk * 0.9, color: this.bossDef.color, radius: 0.4, size: 1.1,
              }));
            }
          });
        }
        break;
      }
      case 'summon': {
        const id = this.bossDef.summon || 'goblin';
        const n = this.enraged ? 4 : 3;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const u = game.spawnUnit(id, this.x + Math.cos(a) * 3, this.z + Math.sin(a) * 3, { packId: 999 });
          u.aggro = true; u.xpValue *= 0.3; u.goldValue = 0;
          fx.burst(u.x, u.z, 0x9b59b6, 14, { speed: 4 });
        }
        break;
      }
      case 'charge': {
        const ang = angleTo(this.x, this.z, tgt.x, tgt.z);
        const len = Math.min(16, dist(this.x, this.z, tgt.x, tgt.z) + 4);
        fx.line(this.x, this.z, ang, len, this.radius * 2.2, 0.9);
        this.charging = { t: 0.9, ang, len, moved: 0, hit: new Set() };
        this.facing = ang;
        break;
      }
    }
  }

  updateCharge(dt, game) {
    const c = this.charging;
    this.updateCommon(dt, game.time);
    if (c.t > 0) { c.t -= dt; this.moving = false; return; }
    const sp = 26 * dt;
    this.x += Math.cos(c.ang) * sp; this.z += Math.sin(c.ang) * sp;
    c.moved += sp; this.moving = true; this.walkPhase += dt * 20;
    game.level.resolve(this);
    for (const u of Combat.unitsInRadius(game, this.x, this.z, this.radius + 0.5, this.team)) {
      if (c.hit.has(u)) continue;
      c.hit.add(u);
      Combat.damage(game, this, u, this.atk * 2.4);
      Combat.applyEffects(game, this, u, { stun: 0.6 });
    }
    if (game.time % 0.05 < dt) game.fx.burst(this.x, this.z, 0x9a8a7a, 3, { speed: 2, life: 0.4, up: 1 });
    if (c.moved >= c.len) { this.charging = null; game.renderer.addShake(0.25); }
  }
}

/** Oyun zamanına bağlı gecikmeli çağrı (duraklatmaya saygılı). */
export function setTimeoutGame(game, delay, fn) {
  game.timers.push({ at: game.time + delay, fn });
}

export { pick };
