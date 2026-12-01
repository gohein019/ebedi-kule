// Görsel efektler + zemin bölgeleri (gecikmeli/süreli alan hasarı).
import { rand, rgba, hex } from '../core/math.js';
import { TILT } from '../core/Renderer.js';

export class Effects {
  constructor() {
    this.particles = [];
    this.texts = [];
    this.rings = [];
    this.slashes = [];
    this.zones = [];
    this.lines = [];
    this.marker = null;
  }

  clear() {
    this.particles.length = 0; this.texts.length = 0; this.rings.length = 0;
    this.slashes.length = 0; this.zones.length = 0; this.lines.length = 0;
  }

  burst(x, z, color, n = 12, { y = 0.8, speed = 4, life = 0.6, size = 3, grav = -6, up = 3 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = rand(0.3, 1) * speed;
      this.particles.push({ x, z, y, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: rand(0.5, 1) * up,
        life, max: life, color, size: rand(0.6, 1.2) * size, grav });
    }
  }

  float(x, z, text, color = '#fff', size = 16, y = 2.2) {
    this.texts.push({ x: x + rand(-0.3, 0.3), z, y, text, color, life: 1, max: 1, size });
  }

  ring(x, z, r1, color, life = 0.45, r0 = 0.2) { this.rings.push({ x, z, r0, r1, color, life, max: life }); }

  slash(x, z, angle, spread, r, color, life = 0.25) { this.slashes.push({ x, z, angle, spread, r, color, life, max: life }); }

  /** Kırmızı uyarı çizgisi (boss hücumu vb.) */
  line(x, z, angle, len, width, life, color = 'rgba(255,60,40,0.35)') {
    this.lines.push({ x, z, angle, len, width, life, max: life, color });
  }

  /**
   * Zemin bölgesi.
   * opts: { x,z,r, team, delay, duration, tick, color, follow, onHit(target), onTick(), onStart(), telegraph }
   */
  zone(opts) {
    this.zones.push({ age: 0, ticked: 0, started: false, done: false, nextTick: 0, ...opts });
  }

  update(dt, game) {
    for (const p of this.particles) {
      p.life -= dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
      if (p.y < 0) { p.y = 0; p.vy *= -0.3; p.vx *= 0.7; p.vz *= 0.7; }
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const t of this.texts) { t.life -= dt; t.y += dt * 1.4; }
    this.texts = this.texts.filter((t) => t.life > 0);
    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const s of this.slashes) s.life -= dt;
    this.slashes = this.slashes.filter((s) => s.life > 0);
    for (const l of this.lines) l.life -= dt;
    this.lines = this.lines.filter((l) => l.life > 0);
    if (this.marker) { this.marker.life -= dt; if (this.marker.life <= 0) this.marker = null; }

    for (const z of this.zones) {
      z.age += dt;
      if (z.follow) { z.x = z.follow.x; z.z = z.follow.z; }
      const delay = z.delay || 0;
      if (z.age < delay) continue;
      if (!z.started) {
        z.started = true;
        z.onStart?.(z);
        if (!z.duration) { z.onTick?.(z); z.done = true; continue; }
      }
      if (z.duration) {
        z.nextTick -= dt;
        if (z.nextTick <= 0) { z.nextTick = z.tick || 0.5; z.onTick?.(z); }
        if (z.age >= delay + z.duration) z.done = true;
      }
    }
    this.zones = this.zones.filter((z) => !z.done);
  }

  /** Zemin seviyesi çizimler (varlıkların altında). */
  drawGround(R, t) {
    const c = R.ctx;
    for (const z of this.zones) {
      const delay = z.delay || 0;
      const col = z.color ?? 0xff4444;
      if (z.age < delay) {
        // telegraf: dolan daire
        const k = z.age / delay;
        R.groundCircle(z.x, z.z, z.r, rgba(col, 0.12), rgba(col, 0.8), 2);
        R.groundCircle(z.x, z.z, z.r * k, rgba(col, 0.28));
      } else if (z.duration) {
        const pulse = 0.18 + Math.sin(t * 8) * 0.05;
        R.groundCircle(z.x, z.z, z.r, rgba(col, pulse), rgba(col, 0.6), 1.5);
      }
    }
    for (const l of this.lines) {
      const k = 1 - l.life / l.max;
      const ca = Math.cos(l.angle), sa = Math.sin(l.angle);
      const px = -sa * l.width / 2, pz = ca * l.width / 2;
      const pts = [
        [l.x + px, l.z + pz], [l.x + ca * l.len + px, l.z + sa * l.len + pz],
        [l.x + ca * l.len - px, l.z + sa * l.len - pz], [l.x - px, l.z - pz],
      ].map(([x, z]) => R.toScreen(x, z));
      c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath();
      c.fillStyle = l.color; c.globalAlpha = 0.5 + k * 0.5; c.fill(); c.globalAlpha = 1;
    }
    if (this.marker) {
      const m = this.marker, k = m.life / 0.5;
      R.groundCircle(m.x, m.z, 0.25 + (1 - k) * 0.5, null, m.color || `rgba(120,255,140,${k})`, 2);
    }
  }

  /** Havadaki efektler (varlıkların üstünde, eklemeli). */
  drawAir(R) {
    const c = R.ctx;
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const r of this.rings) {
      const k = 1 - r.life / r.max;
      const rad = r.r0 + (r.r1 - r.r0) * k;
      R.groundCircle(r.x, r.z, rad, null, rgba(r.color, 1 - k), 4 * (1 - k) + 1);
    }
    for (const s of this.slashes) {
      const k = s.life / s.max;
      R.groundCone(s.x, s.z, s.r, s.angle, s.spread, rgba(s.color, 0.35 * k), rgba(s.color, 0.8 * k));
    }
    for (const p of this.particles) {
      const sp = R.toScreen(p.x, p.z, p.y);
      const a = Math.min(1, p.life / p.max * 1.5);
      c.fillStyle = typeof p.color === 'number' ? rgba(p.color, a) : p.color;
      const s = p.size;
      c.fillRect(sp.x - s / 2, sp.y - s / 2, s, s);
    }
    c.restore();
  }

  drawTexts(R) {
    for (const t of this.texts) {
      const a = Math.min(1, t.life * 2);
      const pop = t.life > 0.85 ? 1 + (t.life - 0.85) * 3 : 1;
      R.text(t.text, t.x, t.z, t.y, { size: t.size * pop, color: t.color, alpha: a, weight: 700 });
    }
  }
}

export { hex, TILT };
