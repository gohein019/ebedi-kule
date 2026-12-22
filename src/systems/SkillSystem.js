// ─────────────────────────────────────────────────────────────
//  YETENEK SİSTEMİ — veri odaklı yürütücüler
//  Yeni tip: HANDLERS'a `tip: (game, caster, skill, tx, tz) => bool` ekle.
// ─────────────────────────────────────────────────────────────
import { effectiveSkill } from './Adventure.js';
import { Combat } from './Combat.js';
import { Projectile } from '../entities/Projectile.js';
import { angleTo, dist, rand } from '../core/math.js';

const HANDLERS = {
  cone(game, c, s, tx, tz) {
    const ang = angleTo(c.x, c.z, tx, tz);
    c.facing = ang; c.attackAnim = 1;
    const spread = (s.angle * Math.PI) / 180;
    for (const u of Combat.unitsInCone(game, c.x, c.z, s.range, ang, spread, c.team)) {
      Combat.damage(game, c, u, c.atk * s.dmg, { echo: s.echo });
      Combat.applyEffects(game, c, u, s.effects);
      Combat.push(game, u, ang, 10);
    }
    game.fx.slash(c.x, c.z, ang, spread, s.range, s.color, 0.3);
    return true;
  },

  projectile(game, c, s, tx, tz) {
    const ang = angleTo(c.x, c.z, tx, tz);
    c.facing = ang; c.casting = 0.25;
    game.projectiles.push(new Projectile({
      x: c.x + Math.cos(ang) * 0.5, z: c.z + Math.sin(ang) * 0.5, y: 1.1, angle: ang,
      speed: s.speed, range: s.range, radius: s.radius, team: c.team, src: c,
      dmg: c.atk * s.dmg, pierce: s.pierce, aoe: s.aoe, effects: s.effects, echo: s.echo, color: s.color, size: 1.3,
    }));
    return true;
  },

  circle(game, c, s, tx, tz) {
    let x = c.x, z = c.z;
    if (s.at === 'target') {
      const d = dist(c.x, c.z, tx, tz);
      const k = d > s.castRange ? s.castRange / d : 1;
      x = c.x + (tx - c.x) * k; z = c.z + (tz - c.z) * k;
      c.face(tx, tz);
    }
    c.casting = 0.3;
    const repeat = s.repeat || 1;
    for (let i = 0; i < repeat; i++) {
      const ox = i && s.scatter ? rand(-s.scatter, s.scatter) : 0;
      const oz = i && s.scatter ? rand(-s.scatter, s.scatter) : 0;
      game.fx.zone({
        x: x + ox, z: z + oz, r: s.radius, team: c.team, color: s.color,
        delay: (s.delay || 0) + i * (s.interval || 0),
        duration: s.duration || 0, tick: s.tick,
        follow: s.follow ? c : null,
        onTick: (zn) => {
          const hits = Combat.unitsInRadius(game, zn.x, zn.z, zn.r, c.team);
          for (const u of hits) {
            Combat.damage(game, c, u, c.atk * s.dmg, { silent: s.duration && s.dmg < 1 && hits.length > 3, echo: s.echo });
            Combat.applyEffects(game, c, u, s.effects);
            if (!s.duration && s.dmg) Combat.push(game, u, angleTo(zn.x, zn.z, u.x, u.z), 8);
          }
          if (s.heal) Combat.heal(game, c, c.maxHp * s.heal, !!s.duration);
          if (!s.duration || s.follow) game.fx.ring(zn.x, zn.z, zn.r, s.color, s.duration ? 0.25 : 0.45);
          game.fx.burst(zn.x, zn.z, s.color, s.duration ? 4 : 18, { speed: s.duration ? 2 : 6, life: 0.5 });
          if (!s.duration && s.dmg >= 3) game.renderer.addShake(0.25);
        },
      });
    }
    if (s.selfBuff) c.addBuff(s.name, s.selfBuff.duration, s.selfBuff.mods, game.time, s.color);
    return true;
  },

  dash(game, c, s, tx, tz) {
    let ang = angleTo(c.x, c.z, tx, tz);
    if (s.dir === 'backward') ang += Math.PI;
    else if (!s.dmg && c.steer && (c.steer.x || c.steer.z)) ang = Math.atan2(c.steer.z, c.steer.x); // kaçış, yürünen yöne
    c.facing = ang;
    c.dash = { ang, remaining: s.distance, speed: s.speed, dmg: s.dmg ? c.atk * s.dmg : 0, radius: s.radius || 1, effects: s.effects, echo: s.echo, color: s.color, hit: new Set() };
    game.fx.burst(c.x, c.z, s.color, 10, { speed: 3, life: 0.4 });
    return true;
  },

  blink(game, c, s, tx, tz) {
    const d = dist(c.x, c.z, tx, tz);
    const k = d > s.distance ? s.distance / d : 1;
    game.fx.burst(c.x, c.z, s.color, 16, { speed: 4, life: 0.5 });
    game.fx.ring(c.x, c.z, 1.5, s.color, 0.3);
    c.x += (tx - c.x) * k; c.z += (tz - c.z) * k;
    game.level.resolve(c);
    game.fx.burst(c.x, c.z, s.color, 16, { speed: 4, life: 0.5 });
    game.fx.ring(c.x, c.z, 1.5, s.color, 0.3);
    return true;
  },

  buff(game, c, s) {
    if (s.duration) c.addBuff(s.name, s.duration, s.mods, game.time, s.color);
    if (s.heal) Combat.heal(game, c, c.maxHp * s.heal);
    if (s.allyHeal) {
      for (const ally of game.units) {
        if (ally !== c && ally.alive && ally.save && ally.team === c.team && dist(ally.x, ally.z, c.x, c.z) <= 6) {
          Combat.heal(game, ally, ally.maxHp * s.allyHeal);
        }
      }
    }
    game.fx.ring(c.x, c.z, 2, s.color, 0.5);
    game.fx.burst(c.x, c.z, s.color, 14, { speed: 2, up: 5, grav: 0, life: 0.8 });
    return true;
  },

  summon(game, c, s) {
    const unit = s.unit === 'wolf' ? 'ally_wolf' : 'skeleton';
    for (const old of game.units) if (old.owner === c && old.isSummon) old.alive = false;
    const count = unit === 'ally_wolf' ? Math.min(2, s.count) : s.count;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const u = game.spawnUnit(unit, c.x + Math.cos(a) * 1.8, c.z + Math.sin(a) * 1.8, {
        team: 'player', owner: c, ttl: unit === 'ally_wolf' ? Math.min(12, s.duration) : s.duration,
      });
      u.isSummon = true;
      u.maxHp = u.hp = Math.round(c.maxHp * (unit === 'ally_wolf' ? 0.24 : 0.23));
      u.atk = c.atk * (unit === 'ally_wolf' ? 0.24 : 0.28);
      u.def = c.def * 0.4;
      game.fx.burst(u.x, u.z, s.color, 14, { speed: 3, up: 4 });
    }
    return true;
  },
};

export const SkillSystem = {
  cast(game, caster, skillId, tx, tz, s = effectiveSkill(caster.save, skillId)) {
    if (!s) return false;
    const h = HANDLERS[s.type];
    if (!h) { console.warn('Bilinmeyen yetenek tipi', s.type); return false; }
    return h(game, caster, s, tx, tz);
  },

  /** Dash hareketi (oyuncu update'inde çağrılır). */
  updateDash(game, c, dt) {
    const d = c.dash;
    const step = Math.min(d.remaining, d.speed * dt);
    c.x += Math.cos(d.ang) * step; c.z += Math.sin(d.ang) * step;
    d.remaining -= step;
    c.moving = true; c.walkPhase += dt * 25;
    game.level.resolve(c);
    if (d.dmg) {
      for (const u of Combat.unitsInRadius(game, c.x, c.z, d.radius, c.team)) {
        if (d.hit.has(u)) continue;
        d.hit.add(u);
        Combat.damage(game, c, u, d.dmg, { echo: d.echo });
        Combat.applyEffects(game, c, u, d.effects);
        Combat.push(game, u, d.ang, 9);
      }
    }
    game.fx.particles.push({ x: c.x, z: c.z, y: 0.8, vx: 0, vz: 0, vy: 0.5, life: 0.35, max: 0.35, color: d.color, size: 6, grav: 0 });
    if (d.remaining <= 0.01) c.dash = null;
  },
};
