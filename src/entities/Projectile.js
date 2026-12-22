// Mermiler: temel saldırılar, yetenekler, boss yaylımları.
import { canFightInRift } from '../world/Rift.js';
import { BALANCE } from '../data/balance.js';
import { Combat } from '../systems/Combat.js';
import { rgba } from '../core/math.js';

let nextProjectileId = 0;

export class Projectile {
  constructor(o) {
    this.id = ++nextProjectileId;
    this.x = o.x; this.z = o.z; this.y = o.y ?? 1.0;
    const a = o.angle;
    this.angle = a;
    this.speed = o.speed ?? 16;
    this.vx = Math.cos(a) * this.speed; this.vz = Math.sin(a) * this.speed;
    this.range = o.range ?? 10; this.traveled = 0;
    this.radius = o.radius ?? 0.35;
    this.team = o.team; this.src = o.src;
    this.dmg = o.dmg ?? 10;
    this.pierce = !!o.pierce; this.aoe = o.aoe || 0;
    this.echo = o.echo;
    this.effects = o.effects; this.color = o.color ?? 0xffffff;
    this.homing = o.homing || null;    // hedef birim (temel saldırı)
    this.hit = new Set();
    this.dead = false;
    this.size = o.size ?? 1;
    this.trail = [];
  }

  update(dt, game) {
    if (this.homing && this.homing.alive) {
      const a = Math.atan2(this.homing.z - this.z, this.homing.x - this.x);
      this.angle = a;
      this.vx = Math.cos(a) * this.speed; this.vz = Math.sin(a) * this.speed;
    }
    this.trail.push({ x: this.x, z: this.z });
    if (this.trail.length > 6) this.trail.shift();
    const step = this.speed * dt;
    this.x += this.vx * dt; this.z += this.vz * dt;
    this.traveled += step;
    if (this.traveled >= this.range) return this.explode(game);
    if (game.level.blocked(this.x, this.z, 0.1)) return this.explode(game);

    for (const u of game.units) {
      if (!u.alive || u.team === this.team || u.targetable === false || this.hit.has(u) || !canFightInRift(this.src,u)) continue;
      if (this.homing && this.homing !== u && this.homing.alive) continue;
      const rr = this.radius + u.radius;
      if ((u.x - this.x) ** 2 + (u.z - this.z) ** 2 <= rr * rr) {
        this.hit.add(u);
        if (this.aoe) return this.explode(game);
        Combat.damage(game, this.src, u, this.dmg, { color: '#ffe9b8', echo: this.echo });
        Combat.applyEffects(game, this.src, u, this.effects);
        if (this.src?.save) Combat.push(game, u, this.angle, BALANCE.shot.push);
        game.fx.burst(this.x, this.z, this.color, 6, { speed: 3, life: 0.3, size: 3 });
        if (!this.pierce) { this.dead = true; return; }
      }
    }
  }

  explode(game) {
    if (this.dead) return;
    this.dead = true;
    if (this.aoe) {
      for (const u of Combat.unitsInRadius(game, this.x, this.z, this.aoe, this.team)) {
        Combat.damage(game, this.src, u, this.dmg, { echo: this.echo });
        Combat.applyEffects(game, this.src, u, this.effects);
      }
      game.fx.ring(this.x, this.z, this.aoe, this.color, 0.35);
      game.fx.burst(this.x, this.z, this.color, 18, { speed: 6, life: 0.5, size: 4 });
      game.renderer.addShake(0.06);
    }
  }

  draw(R) {
    const c = R.ctx, k = Math.max(1, Math.round(this.size * 1.6));
    this.trail.forEach((q, i) => {
      const s = R.toScreen(q.x, q.z, this.y * .6), w = Math.max(1, Math.round(k * i / this.trail.length));
      c.fillStyle = rgba(this.color, .15 + i / this.trail.length * .5);
      c.fillRect(s.x - w, s.y - w, w * 2, w * 2);
    });
    const p = R.toScreen(this.x, this.z, this.y * .6), disc = (r, color) => {
      c.fillStyle = color;
      c.fillRect(p.x - r, p.y - r + 1, r * 2, r * 2 - 2); c.fillRect(p.x - r + 1, p.y - r, r * 2 - 2, r * 2);
    };
    R.shadow(this.x, this.z, .22 * this.size);
    disc(k + 3, '#3a2018'); disc(k + 2, rgba(this.color, 1)); disc(k, '#fff8dc');
    R.addLight(this.x, this.z, 2.2 * this.size, 0.5);
  }
}
