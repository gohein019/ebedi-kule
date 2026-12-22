// Oyuncu karakteri: WASD yürüyüş, imlece doğru savuruş, dört yetenek yuvası.
// Yuvalar kayıtta Q/W/E/R adıyla durur, ekranda ve klavyede 1-4'tür.
import { canFightInRift } from '../world/Rift.js';
import { BALANCE } from '../data/balance.js';
import { Entity } from './Entity.js';
import { Projectile } from './Projectile.js';
import { activeClassSkill, CLASSES } from '../data/classes.js';
import { effectiveSkill, equipped, gearLook } from '../systems/Adventure.js';
import { ATTRIBUTES } from '../data/adventure.js';
import { CLASS_LOOKS } from './Models.js';
import { computeStats } from '../systems/Progression.js';
import { SkillSystem } from '../systems/SkillSystem.js';
import { Combat } from '../systems/Combat.js';
import { angleTo, dist } from '../core/math.js';

export const SLOTS = ['Q', 'W', 'E', 'R'];
const STILL = { x: 0, z: 0 };

export class Player extends Entity {
  constructor(save) {
    super({ team: 'player', radius: 0.45, shape: 'humanoid' });
    this.save = save;
    this.name = save.name;
    this.cds = { Q: 0, W: 0, E: 0, R: 0 };
    this.halt();
    this.attackTarget = null; // son vurulan düşman, yoldaşlar buna yönelir
    this.swingStage = 0; this.swingAt = -9; this.holdUntil = 0;
    this.hurtUntil = 0; this.hurtBy = 0;
    this.dash = null;
    this.casting = 0;
    this.mp = 0;
    this.refreshStats(true);
  }

  get cls() { return CLASSES[this.save.classId]; }

  refreshStats(full = false) {
    const s = computeStats(this.save);
    const hpPct = full ? 1 : this.hp / this.maxHp;
    const mpPct = full ? 1 : this.mp / this.maxMp;
    Object.assign(this, { maxHp: s.maxHp, maxMp: s.maxMp, atk: s.atk, def: s.def, spd: s.spd,
      hpRegen: s.hpRegen, mpRegen: s.mpRegen, crit: s.crit, reflect: s.reflect, dropBonus: s.dropBonus });
    this.hp = Math.max(1, Math.round(this.maxHp * hpPct));
    this.mp = this.maxMp * mpPct;
    this.color = this.cls.color;
    this.weaponMemory = equipped(this.save, 'weapon');
    this.armorMemory = equipped(this.save, 'armor');
    this.charmMemory = equipped(this.save, 'charm');
    this.look = gearLook(this.save, CLASS_LOOKS[this.cls.id] || CLASS_LOOKS.novice);
    this.basic = this.cls.basic;
  }

  skillIn(slot) { return activeClassSkill(this.save, slot); }

  attackRange() { return this.basic.range + this.mod('rangeAdd'); }

  /** Yürüme yönü (dx, dz) ve saldırı tuşu. aim yoksa bakılan yöne savurur. */
  control({ dx = 0, dz = 0, attack = false, aim = null }, now) {
    const len = Math.hypot(dx, dz);
    this.steer = len > .01 ? { x: dx / Math.max(1, len), z: dz / Math.max(1, len) } : STILL;
    if (attack) {
      this.aim = Number.isFinite(aim) ? aim : null;
      if (!this.attacking) this.swingUntil = now + .24; // erken basılan tık kaybolmaz
    }
    this.attacking = !!attack;
  }

  halt() { this.steer = STILL; this.attacking = false; this.swingUntil = 0; this.aim = null; }

  speed(now) { return super.speed(now) * (now < this.holdUntil ? BALANCE.swing.slow : 1); }

  tryCast(game, slot, wx, wz) {
    const id = this.skillIn(slot);
    if (!id || !this.alive) return;
    const s = effectiveSkill(this.save, id);
    const chain = this.combo;
    const next = s.combo && chain?.id === id && chain.slot === slot && game.time >= chain.from && game.time <= chain.until;
    if (next) { s.mana = Math.ceil(s.mana * BALANCE.combo.mana); s.dmg *= BALANCE.combo.damage[chain.stage-1]; }
    if (!next && this.cds[slot] > 0) { game.hud.toast('Yetenek hazır değil'); return; }
    if (this.mp < s.mana) { game.hud.toast('Yetersiz mana'); return; }
    if (this.stunned(game.time)) return;
    if (SkillSystem.cast(game, this, id, wx, wz, s)) {
      this.mp -= s.mana;
      if (!next) this.cds[slot] = s.cd;
      const stage = next ? chain.stage + 1 : 1;
      this.combo = s.combo && stage < 3 ? { id, slot, stage, from: game.time + BALANCE.combo.earliest, until: game.time + BALANCE.combo.latest } : null;
      game.hud.flashSlot(slot);
      return true;
    }
    return false;
  }

  usePotion(game, kind) {
    if (game.net?.battle) return game.net.command('potion', { kind });
    if (!this.alive || !['hp', 'mp'].includes(kind)) return;
    const p = this.save.potions;
    if (!p[kind]) { game.hud.toast(kind === 'hp' ? 'Can iksirin kalmadı' : 'Mana iksirin kalmadı'); return; }
    p[kind]--;
    if (kind === 'hp') Combat.heal(game, this, this.maxHp * 0.45);
    else { this.mp = Math.min(this.maxMp, this.mp + this.maxMp * 0.5); game.fx.float(this.x, this.z, '+Mana', '#6ab8ff', 14); }
    game.persist();
    game.fx.burst(this.x, this.z, kind === 'hp' ? 0xff6a6a : 0x6ab8ff, 12, { up: 4, grav: 0, speed: 1.5 });
  }

  update(dt, game) {
    const now = game.time;
    this.updateCommon(dt, now);
    Combat.tickDots(game, this);
    if (!this.alive) return;
    if (this.combo && (now > this.combo.until || this.skillIn(this.combo.slot) !== this.combo.id)) this.combo = null;
    this.casting = Math.max(0, this.casting - dt);
    for (const k of SLOTS) this.cds[k] = Math.max(0, this.cds[k] - dt);
    this.hp = Math.min(this.maxHp, this.hp + this.hpRegen * dt * (game.inCombat ? 1 : 4));
    this.mp = Math.min(this.maxMp, this.mp + this.mpRegen * dt * (game.inCombat ? 1 : 3));
    if (game.anyModalOpen()) { this.moving = false; return; }

    if (this.dash) { SkillSystem.updateDash(game, this, dt); return; }
    if (this.stunned(now)) { this.moving = false; return; }

    if (this.attackTarget && (!this.attackTarget.alive || !canFightInRift(this, this.attackTarget))) this.attackTarget = null;
    if ((this.attacking || now < this.swingUntil) && this.attackCd <= 0 && game.mode === 'floor') this.basicAttack(game);

    const { x, z } = this.steer;
    this.moving = !!(x || z) && !this.rooted(now);
    if (!this.moving) return;
    const speed = this.speed(now);
    this.x += x * speed * dt; this.z += z * speed * dt;
    this.walkPhase += dt * speed * 2.2;
    if (now >= this.holdUntil) this.facing = Math.atan2(z, x);
  }

  basicAttack(game) {
    const now = game.time, melee = !this.basic.projectile, rules = melee ? BALANCE.swing : BALANCE.shot;
    this.swingUntil = 0;
    this.attackCd = 1 / (this.basic.rate * rules.tempo * this.mod('rateMult'));
    this.attackAnim = 1;
    this.holdUntil = now + Math.min(BALANCE.swing.hold, this.attackCd);
    const angle = this.aimAngle(game, melee);
    this.facing = angle;
    if (!melee) {
      game.projectiles.push(new Projectile({
        x: this.x, z: this.z, y: 1.1, angle, speed: 22, range: this.attackRange() + 2, team: 'player', src: this,
        dmg: this.atk * rules.damage, radius: 0.35, size: 0.75,
        color: ATTRIBUTES[this.weaponMemory?.attributes[0]]?.color || this.basic.projColor || 0xffffff,
      }));
      return;
    }
    // Üç vuruşluk ritim: ara vermeden süren üçüncü savuruş geniş, ağır ve itici.
    this.swingStage = now - this.swingAt < rules.chain ? (this.swingStage + 1) % 3 : 0;
    this.swingAt = now;
    const heavy = this.swingStage === 2, range = this.attackRange() + (heavy ? .7 : .35), arc = rules.arc + (heavy ? .5 : 0);
    const hits = Combat.unitsInCone(game, this.x, this.z, range, angle, arc, this.team)
      .filter(u => canFightInRift(this, u)).sort((a, b) => dist(this.x, this.z, a.x, a.z) - dist(this.x, this.z, b.x, b.z));
    hits.forEach((u, i) => {
      Combat.damage(game, this, u, this.atk * rules.damage * (heavy ? rules.heavy : 1) * (i ? rules.cleave : 1), { secondary: i > 0 });
      Combat.push(game, u, angleTo(this.x, this.z, u.x, u.z), heavy ? rules.heavyPush : rules.push);
      game.fx.burst(u.x, u.z, heavy ? 0xffd45a : 0xfff0c8, heavy ? 9 : 5, { speed: 4, life: 0.25, size: 3 });
    });
    if (hits.length) {
      this.attackTarget = hits[0].alive ? hits[0] : null;
      game.hitStop = heavy ? .075 : .04;
      if (heavy) game.renderer.addShake(.12);
    }
    game.fx.slash(this.x, this.z, angle, arc, range, heavy ? 0xffe08a : 0xffffff, heavy ? .24 : .17);
  }

  /** İmleç yönü. Klavyeyle saldırırken bakılan taraftaki en yakın düşmana döner. */
  aimAngle(game, melee) {
    const base = this.aim ?? this.facing, limit = this.aim !== null ? (melee ? 0 : BALANCE.shot.assist) : 1.1;
    let best = base, near = this.attackRange() + 1.5;
    if (limit) for (const u of game.units) {
      if (!u.alive || u.team === this.team || u.targetable === false || !canFightInRift(this, u)) continue;
      const d = dist(this.x, this.z, u.x, u.z), a = angleTo(this.x, this.z, u.x, u.z);
      if (d < near && Math.cos(a - base) >= Math.cos(limit)) { near = d; best = a; }
    }
    return best;
  }
}
