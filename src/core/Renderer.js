// ─────────────────────────────────────────────────────────────
//  PİKSEL RENDERER (bağımlılıksız Canvas 2D)
//  Dünya önce küçük bir tuvale çizilir (16 piksel = 1 birim), sonra tam
//  kat büyütülerek ekrana basılır. Böylece her şey aynı piksel boyundadır.
//  Kamera tepeden bakar: ekranX = x, ekranY = z - yükseklik.
//  Yazılar okunaklı kalsın diye büyütmeden sonra ekran çözünürlüğünde çizilir.
// ─────────────────────────────────────────────────────────────
import { clamp } from './math.js';

export const TILE = 16;
export const TILT = 1;
export const HEIGHT = 1;

// Işık kenarı düzenli noktalarla erir; keskin halka görünmez.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const LIGHT_STEPS = 7;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.screen = canvas.getContext('2d');
    this.world = document.createElement('canvas');
    this.wctx = this.world.getContext('2d');
    this.light = document.createElement('canvas');
    this.lctx = this.light.getContext('2d');
    this.ctx = this.screen;
    this.left = 0; this.top = 0;      // görünümün sol üstü, dünya pikseli
    this.zoom = 3;                     // bir dünya pikselinin CSS boyu
    this.lights = [];
    this.labels = [];
    this.shake = 0;
    this.low = false;
    this.glows = new Map();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  setLow(enabled) { this.low = enabled; }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = window.innerWidth; this.viewH = window.innerHeight;
    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
    this.canvas.style.width = this.viewW + 'px';
    this.canvas.style.height = this.viewH + 'px';
    this.W = this.viewW; this.H = this.viewH;
    this.S = TILE * this.zoom;
  }

  /** Ekrana yaklaşık 17 kare yükseklik sığdıran tam kat büyütme. */
  defaultZoom() { return clamp(Math.round(Math.min(this.viewW / 440, this.viewH / 262)), 2, 6); }

  begin(camera, dt) {
    const device = Math.max(1, Math.round(camera.zoom * this.dpr));
    this.device = device;
    this.zoom = device / this.dpr;
    const w = Math.ceil(this.canvas.width / device) + 2, h = Math.ceil(this.canvas.height / device) + 2;
    if (this.world.width !== w || this.world.height !== h) {
      this.world.width = this.light.width = w;
      this.world.height = this.light.height = h;
    }
    this.shake = Math.max(0, this.shake - dt * 2.5);
    const jolt = () => Math.round((Math.random() - .5) * this.shake * 9);
    this.left = camera.x * TILE - this.viewW / this.zoom / 2 + jolt();
    this.top = camera.z * TILE - this.viewH / this.zoom / 2 + jolt();
    this.originX = Math.floor(this.left); this.originY = Math.floor(this.top);
    this.ctx = this.wctx;
    this.S = TILE; this.W = w; this.H = h;
    this.wctx.setTransform(1, 0, 0, 1, 0, 0);
    this.wctx.imageSmoothingEnabled = false;
    this.wctx.globalAlpha = 1;
    this.lights.length = 0;
    this.labels.length = 0;
  }

  /** Dünyayı ekrana büyütür ve bekleyen yazıları çizer. */
  present() {
    const c = this.screen, k = this.device;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    c.drawImage(this.world, Math.round((this.originX - this.left) * k), Math.round((this.originY - this.top) * k),
      this.world.width * k, this.world.height * k);
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx = c;
    this.S = TILE * this.zoom; this.W = this.viewW; this.H = this.viewH;
    for (const l of this.labels) this.drawLabel(l);
  }

  addShake(v) { this.shake = clamp(this.shake + v, 0, 1.2); }

  toScreen(x, z, y = 0) {
    if (this.ctx === this.wctx) return { x: Math.round(x * TILE) - this.originX, y: Math.round((z - y) * TILE) - this.originY };
    return { x: (x * TILE - this.left) * this.zoom, y: ((z - y) * TILE - this.top) * this.zoom };
  }

  toWorld(sx, sy) {
    return { x: (sx / this.zoom + this.left) / TILE, z: (sy / this.zoom + this.top) / TILE };
  }

  /** Ekran dışında mı (kaba culling). */
  offscreen(x, z, margin = 4) {
    const p = this.toScreen(x, z);
    const m = margin * this.S;
    return p.x < -m || p.x > this.W + m || p.y < -m || p.y > this.H + m * 1.5;
  }

  /** Zemin üzerinde pikselleri net daire. */
  groundCircle(x, z, r, fill, stroke, lw = 1, y = 0) {
    const c = this.ctx, p = this.toScreen(x, z, y), R = Math.max(1, Math.round(r * this.S));
    const t = Math.max(1, Math.min(3, Math.round(lw / 2))), inner = R - t;
    for (let dy = -R; dy < R; dy++) {
      const py = p.y + dy;
      if (py < 0 || py >= this.H) continue;
      const half = Math.round(Math.sqrt(R * R - (dy + .5) ** 2));
      const hole = Math.abs(dy + .5) < inner ? Math.round(Math.sqrt(inner * inner - (dy + .5) ** 2)) : 0;
      if (fill) { c.fillStyle = fill; c.fillRect(p.x - half, py, half * 2, 1); }
      if (stroke) {
        c.fillStyle = stroke;
        if (!hole) c.fillRect(p.x - half, py, half * 2, 1);
        else { c.fillRect(p.x - half, py, half - hole, 1); c.fillRect(p.x + hole, py, half - hole, 1); }
      }
    }
  }

  /** Karakter gölgesi: basık, tek ton elips. */
  shadow(x, z, r) {
    const c = this.ctx, p = this.toScreen(x, z), rx = Math.round(r * TILE), ry = Math.max(2, Math.round(rx * .42));
    c.fillStyle = 'rgba(40,18,30,.3)';
    for (let dy = -ry; dy < ry; dy++) {
      const half = Math.round(rx * Math.sqrt(1 - ((dy + .5) / ry) ** 2));
      c.fillRect(p.x - half, p.y + dy, half * 2, 1);
    }
  }

  /** Koni ya da hilal; from iç yarıçap oranıdır. */
  groundCone(x, z, r, angle, spread, fill, stroke, from = 0) {
    const c = this.ctx, o = this.toScreen(x, z), R = Math.round(r * this.S), low = R * from;
    for (let dy = -R; dy <= R; dy++) {
      let start = null, paint = null;
      const flush = (end) => { if (paint) { c.fillStyle = paint; c.fillRect(o.x + start, o.y + dy, end - start, 1); } };
      for (let dx = -R; dx <= R + 1; dx++) {
        const d = Math.hypot(dx, dy);
        let a = Math.atan2(dy, dx) - angle;
        a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / (spread / 2);
        // Hilalin uçları incelir.
        const inside = d <= R && a <= 1 && d >= low + (R - low) * (from ? a * a : 0);
        const next = !inside ? null : stroke && (d > R - 1.6 || (!from && a > .96)) ? stroke : fill;
        if (next !== paint) { flush(dx); start = dx; paint = next; }
      }
    }
  }

  /** Işık kaynağı ekle (frame başına). */
  addLight(x, z, radius, intensity = 1, color = null) {
    if (!this.offscreen(x, z, radius)) this.lights.push({ x, z, radius, intensity, color });
  }

  /** Gölge katmanı ve basamaklı ışık halkaları. */
  drawLighting(darkness, tint = '#1a1030') {
    if (darkness <= 0) return;
    const l = this.lctx, c = this.ctx;
    l.globalCompositeOperation = 'source-over';
    l.globalAlpha = 1;
    l.clearRect(0, 0, this.W, this.H);
    l.globalAlpha = darkness;
    l.fillStyle = tint;
    l.fillRect(0, 0, this.W, this.H);
    l.globalCompositeOperation = 'destination-out';
    const each = (ctx, color) => {
      for (const li of this.lights) {
        if (color && !li.color) continue;
        const p = this.toScreen(li.x, li.z, .5), r = Math.max(4, Math.round(li.radius * TILE * (color ? .7 : 1) / 4) * 4);
        ctx.globalAlpha = color ? 1 : Math.min(1, li.intensity);
        ctx.drawImage(this.lightSprite(color ? li.color : null, r), p.x - r, p.y - r);
      }
      ctx.globalAlpha = 1;
    };
    each(l, false);
    c.drawImage(this.light, 0, 0);
    c.globalCompositeOperation = 'lighter';
    each(c, true);
    c.globalCompositeOperation = 'source-over';
  }

  lightSprite(color, r = 32) {
    const key = `${color}/${r}`;
    let sprite = this.glows.get(key);
    if (sprite) return sprite;
    if (this.glows.size > 200) this.glows.delete(this.glows.keys().next().value);
    sprite = document.createElement('canvas');
    sprite.width = sprite.height = r * 2;
    const g = sprite.getContext('2d');
    g.fillStyle = color || '#000';
    for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) {
      const d = Math.hypot(x + .5 - r, y + .5 - r) / r;
      if (d >= 1) continue;
      const k = Math.min(1, (1 - d) * 1.5), smooth = k * k * (3 - 2 * k);
      const level = Math.floor(smooth * LIGHT_STEPS + BAYER[(y & 3) * 4 + (x & 3)] / 16) / LIGHT_STEPS;
      if (level > 0) { g.globalAlpha = Math.min(1, level); g.fillRect(x, y, 1, 1); }
    }
    this.glows.set(key, sprite);
    return sprite;
  }

  /** Piksel can barı; w eski ölçekte CSS genişliğidir. */
  bar(x, z, y, w, pct, color, back = '#3a2018', h = 5) {
    const c = this.ctx, p = this.toScreen(x, z, y), W = Math.round(w / 2.4), H = h > 4 ? 2 : 1;
    const px = p.x - (W >> 1);
    c.fillStyle = back; c.fillRect(px - 1, p.y - 1, W + 2, H + 2);
    c.fillStyle = '#7d5a48'; c.fillRect(px, p.y, W, H);
    c.fillStyle = color; c.fillRect(px, p.y, Math.ceil(W * clamp(pct, 0, 1)), H);
  }

  /** Yazılar kuyruğa girer, dünya büyütüldükten sonra keskin basılır. */
  text(str, x, z, y, opts = {}) { this.labels.push({ str, x, z, y, ...opts }); }

  drawLabel({ str, x, z, y, size = 13, color = '#fff', outline = '#3a2018', alpha = 1 }) {
    const c = this.screen, p = this.toScreen(x, z, y);
    c.globalAlpha = alpha;
    c.font = `${Math.round(size * 1.6)}px "Jersey 15", monospace`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 4; c.strokeStyle = outline; c.lineJoin = 'miter'; c.miterLimit = 2;
    c.strokeText(str, Math.round(p.x), Math.round(p.y));
    c.fillStyle = color; c.fillText(str, Math.round(p.x), Math.round(p.y));
    c.globalAlpha = 1;
  }
}
