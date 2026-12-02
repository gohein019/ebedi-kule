// ─────────────────────────────────────────────────────────────
//  2.5D MOBA RENDERER (bağımlılıksız Canvas 2D)
//  Dünya düzlemi (x, z), yükseklik y. Eğik ortografik izdüşüm:
//    ekranX = (x - camX) * S
//    ekranY = (z - camZ) * S * TILT - y * S * HEIGHT
//  İleride Three.js'e geçmek istenirse yalnızca bu katman ve
//  Models.js değiştirilir; oyun mantığı aynı kalır.
// ─────────────────────────────────────────────────────────────
import { clamp } from './math.js';

export const TILT = 0.62;    // zemin sıkıştırma (kamera açısı ~52°)
export const HEIGHT = 0.88;  // dikey yükseklik ölçeği

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.light = document.createElement('canvas');
    this.lctx = this.light.getContext('2d');
    this.camX = 0; this.camZ = 0; this.S = 30;
    this.lights = [];
    this.shake = 0;
    this.low = false;
    this.glows = new Map();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  setLow(enabled) {
    if (this.low === enabled) return;
    this.low = enabled;
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, this.low ? 1 : 1.5);
    this.dpr = dpr;
    this.W = window.innerWidth; this.H = window.innerHeight;
    this.canvas.width = this.W * dpr;
    this.canvas.height = this.H * dpr;
    this.lightScale = this.low ? 0.42 : 0.6;
    this.light.width = this.W * this.lightScale;
    this.light.height = this.H * this.lightScale;
    this.canvas.style.width = this.W + 'px';
    this.canvas.style.height = this.H + 'px';
  }

  begin(camera, dt) {
    this.camX = camera.x; this.camZ = camera.z; this.S = camera.zoom;
    this.shake = Math.max(0, this.shake - dt * 2.5);
    const sx = (Math.random() - 0.5) * this.shake * 14;
    const sy = (Math.random() - 0.5) * this.shake * 14;
    const c = this.ctx;
    c.setTransform(this.dpr, 0, 0, this.dpr, sx * this.dpr, sy * this.dpr);
    c.clearRect(-50, -50, this.W + 100, this.H + 100);
    this.lights.length = 0;
  }

  addShake(v) { this.shake = clamp(this.shake + v, 0, 1.2); }

  toScreen(x, z, y = 0) {
    return {
      x: (x - this.camX) * this.S + this.W / 2,
      y: (z - this.camZ) * this.S * TILT - y * this.S * HEIGHT + this.H / 2,
    };
  }

  toWorld(sx, sy) {
    return {
      x: (sx - this.W / 2) / this.S + this.camX,
      z: (sy - this.H / 2) / (this.S * TILT) + this.camZ,
    };
  }

  /** Ekran dışında mı (kaba culling). */
  offscreen(x, z, margin = 4) {
    const p = this.toScreen(x, z);
    const m = margin * this.S;
    return p.x < -m || p.x > this.W + m || p.y < -m * 1.5 || p.y > this.H + m;
  }

  /** Zemin üzerinde daire (ekranda elips). */
  groundCircle(x, z, r, fill, stroke, lw = 2, y = 0) {
    const c = this.ctx, p = this.toScreen(x, z, y);
    c.beginPath();
    c.ellipse(p.x, p.y, Math.max(0.1, r * this.S), Math.max(0.1, r * this.S * TILT), 0, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }

  /** Zemin üzerinde koni / yay. */
  groundCone(x, z, r, angle, spread, fill, stroke) {
    const c = this.ctx;
    c.beginPath();
    const o = this.toScreen(x, z);
    c.moveTo(o.x, o.y);
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const a = angle - spread / 2 + (spread * i) / steps;
      const p = this.toScreen(x + Math.cos(a) * r, z + Math.sin(a) * r);
      c.lineTo(p.x, p.y);
    }
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
  }

  /** Dünya koordinatında kutu (duvar, sandık). x,z sol-üst köşe. */
  box(x, z, w, d, h, top, front, side) {
    const c = this.ctx;
    const a = this.toScreen(x, z + d, 0), b = this.toScreen(x + w, z + d, 0);
    const at = this.toScreen(x, z + d, h), bt = this.toScreen(x + w, z + d, h);
    const ct = this.toScreen(x + w, z, h), dt = this.toScreen(x, z, h);
    // ön yüz
    c.fillStyle = front;
    c.fillRect(at.x, at.y, b.x - a.x, a.y - at.y);
    // üst yüz
    c.fillStyle = top;
    c.beginPath(); c.moveTo(dt.x, dt.y); c.lineTo(ct.x, ct.y); c.lineTo(bt.x, bt.y); c.lineTo(at.x, at.y); c.closePath(); c.fill();
    if (side) {
      c.strokeStyle = side; c.lineWidth = 1;
      c.strokeRect(at.x + 0.5, at.y + 0.5, b.x - a.x - 1, a.y - at.y - 1);
    }
  }

  /** Silindir (sütun, kaya). */
  cylinder(x, z, r, h, top, body, rim) {
    const c = this.ctx, S = this.S;
    const p0 = this.toScreen(x, z, 0), p1 = this.toScreen(x, z, h);
    const rx = r * S, ry = r * S * TILT;
    c.fillStyle = body;
    c.beginPath();
    c.ellipse(p0.x, p0.y, rx, ry, 0, 0, Math.PI);
    c.lineTo(p1.x - rx, p1.y);
    c.ellipse(p1.x, p1.y, rx, ry, 0, Math.PI, 0, true);
    c.closePath(); c.fill();
    // gölgelendirme şeridi
    const g = c.createLinearGradient(p0.x - rx, 0, p0.x + rx, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(0.45, 'rgba(255,255,255,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0.45)');
    c.fillStyle = g; c.fill();
    c.fillStyle = top;
    c.beginPath(); c.ellipse(p1.x, p1.y, rx, ry, 0, 0, Math.PI * 2); c.fill();
    if (rim) { c.strokeStyle = rim; c.lineWidth = 1.5; c.stroke(); }
  }

  /** Işık kaynağı ekle (frame başına). */
  addLight(x, z, radius, intensity = 1, color = null) {
    if (!this.offscreen(x, z, radius)) this.lights.push({ x, z, radius, intensity, color });
  }

  /** Karanlık katmanı + ışık delikleri + renkli parıltı. */
  drawLighting(darkness, tint) {
    if (darkness <= 0) return;
    const l = this.lctx, dpr = this.lightScale;
    l.setTransform(dpr, 0, 0, dpr, 0, 0);
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0, 0, this.W, this.H);
    l.fillStyle = tint || `rgba(5,4,10,${darkness})`;
    l.globalAlpha = tint ? darkness : 1;
    l.fillRect(0, 0, this.W, this.H);
    l.globalAlpha = 1;
    l.globalCompositeOperation = 'destination-out';
    for (const li of this.lights) {
      const p = this.toScreen(li.x, li.z, 0.5);
      const r = li.radius * this.S;
      const sprite = this.lightSprite(null);
      l.globalAlpha = li.intensity;
      l.drawImage(sprite, p.x - r, p.y - r * .8, r * 2, r * 1.6);
    }
    l.globalAlpha = 1;
    const c = this.ctx;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.light, 0, 0, this.canvas.width, this.canvas.height);
    c.restore();
    // renkli parıltılar
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const li of this.lights) {
      if (!li.color) continue;
      const p = this.toScreen(li.x, li.z, 0.5);
      const r = li.radius * this.S * 0.7;
      const sprite = this.lightSprite(li.color);
      c.drawImage(sprite, p.x - r, p.y - r * .75, r * 2, r * 1.5);
    }
    c.restore();
  }

  lightSprite(color) {
    const key = color || 'shadow';
    let sprite = this.glows.get(key);
    if (sprite) return sprite;
    sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const g = sprite.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, color || '#000');
    if (!color) grad.addColorStop(.55, '#0009');
    grad.addColorStop(1, '#0000');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    this.glows.set(key, sprite);
    return sprite;
  }

  /** Can barı (overhead). */
  bar(x, z, y, w, pct, color, back = 'rgba(0,0,0,0.65)', h = 5) {
    const c = this.ctx, p = this.toScreen(x, z, y);
    const px = Math.round(p.x - w / 2), py = Math.round(p.y);
    c.fillStyle = back; c.fillRect(px - 1, py - 1, w + 2, h + 2);
    c.fillStyle = color; c.fillRect(px, py, Math.max(0, w * pct), h);
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(px, py, Math.max(0, w * pct), Math.ceil(h / 2));
  }

  text(str, x, z, y, { size = 13, color = '#fff', weight = 600, outline = 'rgba(0,0,0,0.85)', font = 'Cinzel', alpha = 1 } = {}) {
    const c = this.ctx, p = this.toScreen(x, z, y);
    c.save();
    c.globalAlpha = alpha;
    c.font = `${weight} ${size}px ${font}, Georgia, serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 3.5; c.strokeStyle = outline; c.lineJoin = 'round';
    c.strokeText(str, p.x, p.y);
    c.fillStyle = color; c.fillText(str, p.x, p.y);
    c.restore();
  }
}
