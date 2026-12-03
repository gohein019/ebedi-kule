// Oyuncu karakteri: MOBA kontrolü (sağ tık yürü/saldır), QWER yetenekler.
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

export class Player extends Entity {
  constructor(save) {
    super({ team: 'player', radius: 0.45, shape: 'humanoid' });
    this.save = save;
    this.name = save.name;
    this.cds = { Q: 0, W: 0, E: 0, R: 0 };
    this.moveTarget = null;
    this.attackTarget = null;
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

  /** Sağ tık: zemin → yürü, düşman → saldır. */
  command(game, wx, wz) {
    const enemy = game.pickUnit(wx, wz, 'enemy');
    if (enemy) {
      this.attackTarget = enemy; this.moveTarget = null;
      game.fx.marker = { x: enemy.x, z: enemy.z, life: 0.5, color: 'rgba(255,80,80,0.9)' };
    } else {
      this.attackTarget = null;
      this.moveTarget = { x: wx, z: wz };
      game.fx.marker = { x: wx, z: wz, life: 0.5 };
    }
  }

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

    // hedef ölü ise bırak
    if (this.attackTarget && (!this.attackTarget.alive || !canFightInRift(this,this.attackTarget))) this.attackTarget = null;

    // boştayken menzildeki düşmanı otomatik hedefle (MOBA auto-acquire)
    if (!this.attackTarget && !this.moveTarget && game.mode === 'floor') {
      const near = game.nearestEnemy(this.x, this.z, this.attackRange() + 1.5, this);
      if (near) this.attackTarget = near;
    }

    if (this.attackTarget) {
      const t = this.attackTarget;
      const reach = this.attackRange() + t.radius;
      const d = dist(this.x, this.z, t.x, t.z);
      if (d > reach) {
        this.moveToward(t.x, t.z, dt, now, reach * 0.95);
      } else {
        this.moving = false;
        this.face(t.x, t.z);
        if (this.attackCd <= 0) this.basicAttack(game, t);
      }
    } else if (this.moveTarget) {
      if (this.moveToward(this.moveTarget.x, this.moveTarget.z, dt, now, 0.15)) this.moveTarget = null;
    } else {
      this.moving = false;
    }
  }

  basicAttack(game, t) {
    const rate = this.basic.rate * this.mod('rateMult');
    this.attackCd = 1 / rate;
    this.attackAnim = 1;
    if (this.basic.projectile) {
      game.projectiles.push(new Projectile({
        x: this.x, z: this.z, y: 1.1, angle: angleTo(this.x, this.z, t.x, t.z), speed: 22,
        range: this.attackRange() + 4, team: 'player', src: this, dmg: this.atk,
        color: ATTRIBUTES[this.weaponMemory?.attributes[0]]?.color || this.basic.projColor || 0xffffff, homing: t, radius: 0.3, size: 0.75,
      }));
    } else {
      Combat.damage(game, this, t, this.atk);
      game.fx.slash(this.x, this.z, this.facing, 1.4, this.basic.range + 0.4, 0xffffff, 0.15);
      game.fx.burst(t.x, t.z, 0xffe0b0, 5, { speed: 3, life: 0.25, size: 3 });
    }
  }
}
