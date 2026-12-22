// Tepeden kamera: oyuncuyu yumuşakça takip eder ve katın dışına taşmaz.
// Tekerlek tam kat yakınlaştırır, Y kilidi açar, kilitsizken ekran kenarı kaydırır.
import { clamp, lerp } from './math.js';
import { TILE } from './Renderer.js';
import { MARGIN } from '../art/tiles.js';

export class Camera {
  constructor(renderer) {
    this.renderer = renderer;
    this.x = 0; this.z = 0;
    this.auto = true;
    this.zoom = renderer.defaultZoom();
    this.locked = true;
    window.addEventListener('resize', () => { if (this.auto) this.zoom = renderer.defaultZoom(); });
  }

  update(dt, target, input, renderer, level) {
    if (this.locked && target) {
      const k = 1 - Math.pow(0.0005, dt);
      this.x = lerp(this.x, target.x, k);
      this.z = lerp(this.z, target.z - 0.6, k);
    } else if (input) {
      const edge = 18, sp = 22 * dt;
      if (input.mouse.sx < edge) this.x -= sp;
      if (input.mouse.sx > renderer.viewW - edge) this.x += sp;
      if (input.mouse.sy < edge) this.z -= sp;
      if (input.mouse.sy > renderer.viewH - edge) this.z += sp;
    }
    this.clampTo(level);
  }

  /** Görüş alanını duvarlarla sınırlar; kat ekrandan küçükse ortalar. */
  clampTo(level) {
    if (!level) return;
    const hw = this.renderer.viewW / this.zoom / TILE / 2, hh = this.renderer.viewH / this.zoom / TILE / 2;
    const fit = (v, lo, hi) => lo > hi ? (lo + hi) / 2 : clamp(v, lo, hi);
    this.x = fit(this.x, hw - MARGIN.side, level.W + MARGIN.side - hw);
    this.z = fit(this.z, hh - MARGIN.top, level.H + MARGIN.bottom - hh);
  }

  wheel(dy) { this.auto = false; this.zoom = clamp(this.zoom - Math.sign(dy), 2, 6); }
  snap(target, level) { this.x = target.x; this.z = target.z - 0.6; this.clampTo(level); }
}
