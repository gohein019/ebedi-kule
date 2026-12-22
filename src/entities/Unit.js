// Yapay zekâ kontrollü birimler: düşmanlar, çağrılan müttefikler ve bosslar.
import { canFightInRift } from '../world/Rift.js';
import { Entity } from './Entity.js';
import { Projectile } from './Projectile.js';
import { Combat } from '../systems/Combat.js';
import { RANKS } from '../data/adventure.js';
import { BALANCE } from '../data/balance.js';
import { bossTier, TIER_PATTERNS, ENEMIES } from '../data/enemies.js';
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
    const rank = RANKS[o.rank] || RANKS.normal;
    super({
      x: o.x, z: o.z, team: o.team || 'enemy', name: d.name,
      maxHp: Math.round(d.hp * sc.hp * rank.hp), atk: d.atk * sc.atk * rank.atk, def: d.def * (1 + (o.floor || 1) * 0.08),
      spd: d.spd, shape: d.shape, color: d.color, scale: d.scale,
      radius: 0.45 * d.scale + 0.05,
    });
    this.enemyId = enemyId; this.def_ = d;
    this.rank = o.rank || 'normal';
    this.mark = !!o.mark;
    this.encounterAdd = !!o.encounterAdd;
    this.tacticUntil = 0;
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
    if (this.taunt?.until > game.time && this.taunt.unit.alive) {
      const u = this.taunt.unit;
      return { unit: u, d: dist(this.x, this.z, u.x, u.z) };
    }
    let best = null, bd = Infinity;
    for (const u of game.units) {
      if (!u.alive || u.team === this.team || u.targetable === false) continue;
      if (!canFightInRift(this,u)) continue;
      if (this.isBoss && !u.save) continue;
      if (this.owner && dist(this.owner.x, this.owner.z, u.x, u.z) > 13) continue;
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
    if (this.aggro && this.floorBuffs?.includes('regen')) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * BALANCE.floorBuffs.regen * dt);
    if (this.ttl) {
      this.ttl -= dt;
      if (this.ttl <= 0) { this.alive = false; game.fx.burst(this.x, this.z, this.color, 10); return; }
    }
    if (this.stunned(now)) { this.moving = false; this.windup = 0; return; }
    if (now < this.flinchUntil) { this.moving = false; return; }
    if (this.team === 'enemy' && this.aggro && !this.isBoss && this.tacticUntil <= now) {
      if (this.def_.tactic === 'heal') this.healNearby(game);
      else if (this.rank === 'elite') this.eliteAttack(game);
    }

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
        this.windup = this.projectile ? 0.4 : 0.38;
        this.attackAnim = 1;
        if (this.isBoss) game.fx.line(this.x, this.z, this.facing, this.range + .6, 1.4, this.windup);
        this.attackCd = 1 / this.rate;
      }
    }
  }

  healNearby(game) {
    const other = game.units.find(u => u !== this && !u.isBoss && u.alive && u.team === this.team &&
      u.hp < u.maxHp * 0.7 && dist(this.x, this.z, u.x, u.z) < 7);
    if (!other) return;
    this.tacticUntil = game.time + 7;
    Combat.heal(game, other, other.maxHp * 0.18);
    game.fx.ring(other.x, other.z, 1.7, 0x9bdc78, 0.5);
  }

  eliteAttack(game) {
    const target = this.target;
    if (!target?.alive || dist(target.x, target.z, this.x, this.z) > 8) return;
    this.tacticUntil = game.time + 8;
    const { x, z } = target;
    game.fx.zone({ x, z, r: 1.8, delay: 0.85, color: 0xda83f8, team: this.team, onTick: () => {
      if (!this.alive) return;
      for (const u of Combat.unitsInRadius(game, x, z, 1.8, this.team)) Combat.damage(game, this, u, this.atk * 1.4);
      game.fx.ring(x, z, 1.8, 0xda83f8, 0.32);
    } });
  }

  spore(game) {
    const { x, z } = this;
    game.fx.zone({ x, z, r: 2.15, delay: 0.7, duration: 2.5, tick: 0.7, color: 0xb2d46b, team: this.team,
      onTick: () => {
        for (const u of Combat.unitsInRadius(game, x, z, 2.15, this.team)) {
          Combat.damage(game, this, u, this.atk * 0.55, { noCrit: true });
          Combat.applyEffects(game, this, u, { slow: { pct: 0.2, dur: 1 } });
        }
      },
    });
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
        if (Combat.damage(game, this, tgt, this.atk) && tgt.save) Combat.push(game, tgt, this.facing, this.isBoss ? 9 : 4);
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
    this.bossTier = bossTier(o.floor);
    this.bossDef = def;
    this.patterns = [...def.patterns, ...TIER_PATTERNS.slice(0, this.bossTier - 1)];
    this.name = def.name; this.title = def.title;
    this.shape = def.shape; this.color = def.color; this.scale = def.scale;
    this.look = { ...(BOSS_LOOKS[o.floor] || {}) };
    if (def.shape === 'skeleton') this.look.weapon = this.look.weapon || 'scythe';
    this.radius = 0.45 * def.scale;
    this.maxHp = this.hp = Math.round((o.floor % 10 === 0 ? 40 : 30) * def.hp * sc.hp);
    this.atk = 8 * def.atk * sc.atk;
    this.def = 3 + o.floor * 0.6;
    this.spd = 3.4;
    this.range = 2.2 + def.scale * 0.5; this.rate = 0.7;
    this.projectile = false;
    this.aggroRange = 14;
    this.patternCd = 2.2;
    this.allyDamage = 0;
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
    if (!this.thirdPhase && this.bossTier >= 3 && this.hp <= this.maxHp * BALANCE.boss.thirdHealth) {
      this.thirdPhase = true;
      this.runPattern('crownbreak', game);
      game.hud.banner(`${this.name} · Üçüncü faz`, 'boss');
    }
    if (this.charging) return this.updateCharge(dt, game);
    super.update(dt, game);
    if (!this.aggro || this.stunned(now)) return;
    this.patternCd -= dt * (this.enraged ? 1.5 : 1) * (1 + (this.bossTier - 1) * BALANCE.boss.tempo) * (this.thirdPhase ? BALANCE.boss.thirdTempo : 1);
    if (this.patternCd <= 0 && this.windup <= 0) {
      const pats = this.patterns;
      const p = pats[this.patternIdx++ % pats.length];
      this.runPattern(p, game);
      this.patternCd = rand(3.2, 4.5);
    }
  }

  runPattern(p, game) {
    const tgt = this.target?.alive ? this.target : this.findTarget(game).unit;
    if (!tgt) return;
    const atk = this.atk;
    const team = this.team;
    const fx = game.fx;
    switch (p) {
      case 'relay': case 'crownbreak': case 'spiral': case 'horizon': {
        const base = angleTo(this.x, this.z, tgt.x, tgt.z);
        const count = p === 'crownbreak' ? 5 : p === 'relay' ? 3 : 4;
        for (let i = 0; i < count; i++) {
          const angle = base + i * (p === 'relay' ? .32 : 2 * Math.PI / count);
          const reach = p === 'horizon' ? 5 : p === 'spiral' ? i + 1 : 2.5;
          this.markedZone(game, tgt.x + Math.cos(angle)*reach, tgt.z + Math.sin(angle)*reach,
            p === 'crownbreak' ? 1.7 : 1.4, .9 + i * .21, 0xf3aa8b, 1.5);
        }
        break;
      }
      case 'chain': this.chainStrike(game, tgt); break;
      case 'bells': this.bellStrike(game, tgt); break;
      case 'web': this.webStrike(game, tgt); break;
      case 'fault': this.faultStrike(game, tgt); break;
      case 'ice': this.iceStrike(game, tgt); break;
      case 'embers': this.emberStrike(game, tgt); break;
      case 'wings': this.wingStrike(game, tgt); break;
      case 'eclipse': this.eclipseStrike(game, tgt); break;
      case 'slam': {
        const n = this.enraged ? 3 : 1;
        for (let i = 0; i < n; i++) {
          const x = tgt.x + (i ? rand(-3, 3) : 0), z = tgt.z + (i ? rand(-3, 3) : 0);
          fx.zone({ x, z, r: 3, delay: 1.1 + i * 0.25, color: 0xff3a2a, team,
            onTick: (zn) => {
              if (!this.alive) return;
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
            if (!this.alive) return;
            for (const u of Combat.unitsInRadius(game, zn.x, zn.z, zn.r, team)) Combat.damage(game, this, u, atk * 2.0);
            fx.ring(zn.x, zn.z, zn.r, 0xff3a8a, 0.6); game.renderer.addShake(0.4);
          } });
        game.fx.float(this.x, this.z, 'Uzaklaş!', '#ff9a9a', 15, this.scale * 2.4);
        break;
      }
      case 'barrage': {
        fx.ring(this.x, this.z, 3.2, this.bossDef.color, .8);
        const waves = this.enraged ? 3 : 2;
        for (let w = 0; w < waves; w++) {
          setTimeoutGame(game, .8 + w * 0.5, () => {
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
        const active = game.units.filter(u => u.alive && u.encounterAdd && u.team === this.team).length;
        const n = Math.min(this.enraged ? 3 : 2, 4 - active);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const u = game.spawnUnit(id, this.x + Math.cos(a) * 3, this.z + Math.sin(a) * 3, { packId: 999, encounterAdd: true });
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


  markedZone(game, x, z, r, delay, color, multiplier, effects) {
    game.fx.zone({ x, z, r, delay, color, team: this.team, onTick: () => {
      if (!this.alive) return;
      for (const u of Combat.unitsInRadius(game, x, z, r, this.team)) {
        Combat.damage(game, this, u, this.atk * multiplier);
        Combat.applyEffects(game, this, u, effects);
      }
      game.fx.ring(x, z, r, color, 0.35);
    } });
  }

  markedLine(game, x, z, angle, length, width, delay, color, hit, after) {
    game.fx.line(x, z, angle, length, width, delay, `#${color.toString(16).padStart(6, '0')}73`);
    setTimeoutGame(game, delay, () => {
      if (!this.alive) return;
      const c = Math.cos(angle), s = Math.sin(angle);
      const within = (a, b, radius = 0) => {
        const dx = a - x, dz = b - z, along = dx * c + dz * s;
        return along >= -radius && along <= length + radius && Math.abs(dz * c - dx * s) <= width / 2 + radius;
      };
      if (after?.(within)) return;
      for (const u of game.units) {
        if (u.alive && u.team !== this.team && within(u.x, u.z, u.radius * 0.45)) hit(u);
      }
    });
  }

  chainStrike(game, target) {
    const angle = angleTo(this.x, this.z, target.x, target.z);
    this.attackAnim = 1;
    this.facing = angle;
    this.markedLine(game, this.x, this.z, angle, 14, 2.55, 1.05, 0xf4a35b, u => {
      Combat.damage(game, this, u, this.atk * 2.3);
      Combat.applyEffects(game, this, u, { root: 0.72 });
    }, within => {
      const pillar = game.level.obstacles.find(o => o.kind === 'pillar' && within(o.x, o.z, o.r));
      if (!pillar) return false;
      this.exposedUntil = game.time + 3;
      this.invulnerableUntil = 0;
      game.fx.ring(pillar.x, pillar.z, 2.3, 0xf4a35b, 0.65);
      game.fx.float(this.x, this.z, 'Zincir takıldı!', '#ffc784', 17, this.scale * 2.2);
      return true;
    });
  }

  bellStrike(game, target) {
    this.invulnerableUntil = game.time + 2.6;
    const { x, z } = target;
    for (const [i, off] of [-3.3, 0, 3.3].entries()) {
      this.markedZone(game, x + off, z + (i % 2 === 0 ? 1.6 : -0.5), 1.55, 0.8 + i * 0.38, 0x8dc6fa, 1.65);
    }
    game.fx.float(this.x, this.z, 'Çan Kalkanı', '#a8d4ff', 16, this.scale * 2.2);
  }

  webStrike(game, target) {
    const { x, z } = target;
    this.markedZone(game, x, z, 2.15, 0.95, 0xcc8bd3, 1.25, { root: 1.4 });
    this.markedZone(game, x - 3.5, z + 1.9, 1.5, 1.4, 0xcc8bd3, 1.1, { slow: { pct: 0.42, dur: 3 } });
    if (this.enraged) this.markedZone(game, x + 3.5, z - 1.9, 1.5, 1.4, 0xcc8bd3, 1.1, { root: 1 });
  }

  faultStrike(game, target) {
    const angle = angleTo(this.x, this.z, target.x, target.z);
    for (const i of [0, -1, 1]) {
      this.markedLine(game, this.x, this.z, angle + i * 0.52, 17, 1.8, i === 0 ? 0.8 : 1.35, 0xf6c77a,
        u => Combat.damage(game, this, u, this.atk * (i === 0 ? 1.9 : 1.5)));
    }
  }

  iceStrike(game, target) {
    const angle = angleTo(this.x, this.z, target.x, target.z);
    for (let i = 0; i < 5; i++) {
      const r = 2.3 + i * 2.8;
      this.markedZone(game, this.x + Math.cos(angle) * r, this.z + Math.sin(angle) * r,
        1.65, 0.55 + i * 0.19, 0x8de3fa, 1.45, { slow: { pct: 0.35, dur: 2.1 } });
    }
  }

  emberStrike(game, target) {
    const { x, z } = target;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      this.markedZone(game, x + Math.cos(a) * 2.3, z + Math.sin(a) * 2.3, 1.45, 0.75 + i * 0.24,
        0xff7445, 1.35, { dot: { dmg: 0.08, dur: 2 } });
    }
  }

  wingStrike(game, target) {
    const angle = angleTo(this.x, this.z, target.x, target.z);
    for (const i of [-1.0, -0.58, 0.58, 1.0]) {
      this.markedLine(game, this.x, this.z, angle + i, 16, 2, 1.18, 0xf482a7,
        u => Combat.damage(game, this, u, this.atk * 1.85));
    }
  }

  eclipseStrike(game, target) {
    const a = angleTo(this.x, this.z, target.x, target.z);
    for (let i = 0; i < 7; i++) {
      const angle = a + (i + 1) * Math.PI / 4;
      this.markedZone(game, this.x + Math.cos(angle) * 7, this.z + Math.sin(angle) * 7,
        2.65, 1.1, 0xc6a7fc, 1.75);
    }
    this.markedZone(game, this.x, this.z, 2.4, 1.1, 0xc6a7fc, 1.35);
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
