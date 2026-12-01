// MOBA kamerası: oyuncuyu yumuşakça takip eder, tekerlek ile zoom,
// Y ile kilit aç/kapa, kilit açıkken ekran kenarıyla kaydırma.
import { clamp, lerp } from './math.js';

export class Camera {
  constructor() {
    this.x = 0; this.z = 0;
    this.zoom = 32; this.targetZoom = 32;
    this.locked = true;
  }
  update(dt, target, input, renderer) {
    if (this.locked && target) {
      const k = 1 - Math.pow(0.0005, dt);
      this.x = lerp(this.x, target.x, k);
      this.z = lerp(this.z, target.z - 0.6, k);
    } else if (input) {
      const edge = 18, sp = 22 * dt;
      if (input.mouse.sx < edge) this.x -= sp;
      if (input.mouse.sx > renderer.W - edge) this.x += sp;
      if (input.mouse.sy < edge) this.z -= sp;
      if (input.mouse.sy > renderer.H - edge) this.z += sp;
    }
    this.zoom = lerp(this.zoom, this.targetZoom, 1 - Math.pow(0.001, dt));
  }
  wheel(dy) { this.targetZoom = clamp(this.targetZoom - Math.sign(dy) * 3, 20, 48); }
  snap(target) { this.x = target.x; this.z = target.z - 0.6; }
}
