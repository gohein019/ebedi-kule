// Piksel çizim yardımcıları. Her sprite 16 piksel = 1 dünya birimi ölçeğinde
// küçük bir tuvale bir kez çizilir, sonra hiç yumuşatılmadan kopyalanır.
import { seeded } from '../core/math.js';

export const OUTLINE = '#3a2018';

export function toRgb(c) {
  const n = typeof c === 'number' ? c : parseInt(c.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (r, g, b) => '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);

export function mix(a, b, t) {
  const x = toRgb(a), y = toRgb(b);
  return toHex(...x.map((v, i) => Math.round(v + (y[i] - v) * t)));
}

/** Tek renkten sıcak ışıklı, soğuk gölgeli dört ton: [koyu, orta, ana, açık]. */
export function ramp(color) {
  return [mix(color, 0x2b1838, .5), mix(color, 0x3a1f45, .24), mix(color, color, 0), mix(color, 0xfff0b8, .38)];
}

export class Sprite {
  constructor(w, h) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.w = Math.ceil(w);
    this.canvas.height = this.h = Math.ceil(h);
    this.c = this.canvas.getContext('2d', { willReadFrequently: true });
  }

  px(color, x, y, w = 1, h = 1) {
    this.c.fillStyle = color;
    this.c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    return this;
  }

  /** Harf haritası çizer; nokta ve boşluk saydamdır. */
  map(rows, x, y, palette, flip = false) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const color = palette[row[i]];
        if (color) this.px(color, x + (flip ? row.length - 1 - i : i), y + j);
      }
    });
    return this;
  }

  /** Sol üstten ışık alan, pürüzlü gölgeli elips. */
  blob(cx, cy, rx, ry, tones, { rough = .3, seed = 7, bias = 0 } = {}) {
    const rnd = seeded(seed * 97 + 13);
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry;
        const n = rnd() - .5;
        if (dx * dx + dy * dy > 1) continue;
        const light = .5 - dx * .28 - dy * .5 + n * rough + bias;
        this.px(tones[Math.max(0, Math.min(tones.length - 1, Math.floor(light * tones.length)))], x, y);
      }
    }
    return this;
  }

  /** Dolu piksellerin dışına bir piksellik kontur ekler. */
  outline(color = OUTLINE) {
    const { w, h } = this, data = this.c.getImageData(0, 0, w, h).data;
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 60;
    this.c.fillStyle = color;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) this.c.fillRect(x, y, 1, 1);
    }
    return this;
  }

  /** Bütün dolu pikselleri tek renge boyar (vuruş parlaması). */
  tint(color) {
    this.c.globalCompositeOperation = 'source-atop';
    this.px(color, 0, 0, this.w, this.h);
    this.c.globalCompositeOperation = 'source-over';
    return this;
  }
}

/** Köşeleri koruyarak iki kat büyütür (Scale2x); bosslar iri ama aynı piksel boyunda kalır. */
export function scale2x(src) {
  const w = src.width, h = src.height;
  const from = new Uint32Array(src.getContext('2d').getImageData(0, 0, w, h).data.buffer);
  const out = new Sprite(w * 2, h * 2), image = out.c.createImageData(w * 2, h * 2);
  const to = new Uint32Array(image.data.buffer);
  const at = (x, y) => from[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = at(x, y), a = at(x, y - 1), b = at(x + 1, y), c = at(x - 1, y), d = at(x, y + 1);
    const i = y * 2 * w * 2 + x * 2;
    to[i] = c === a && c !== d && a !== b ? a : p;
    to[i + 1] = a === b && a !== c && b !== d ? b : p;
    to[i + w * 2] = d === c && d !== b && c !== a ? c : p;
    to[i + w * 2 + 1] = b === d && b !== a && d !== c ? d : p;
  }
  out.c.putImageData(image, 0, 0);
  return out.canvas;
}

/** Sınırlı sprite önbelleği. */
export class SpriteCache {
  constructor(limit = 400) { this.limit = limit; this.map = new Map(); }
  get(key, make) {
    let value = this.map.get(key);
    if (value === undefined) {
      if (this.map.size >= this.limit) this.map.delete(this.map.keys().next().value);
      this.map.set(key, value = make());
    }
    return value;
  }
}

/** Yumuşak geçişli değer gürültüsü, 0..1. */
export function noise2d(seed) {
  const hash = (x, y) => {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1103515245);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  return (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
    return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
  };
}

const icons = new Map();
/** Emoji simgeyi küçük bir ızgaraya indirip piksel görsel adresi döndürür. */
export function pixelIcon(emoji, size = 18) {
  const key = emoji + size;
  if (icons.has(key)) return icons.get(key);
  const s = new Sprite(size, size);
  s.c.font = `${size - 3}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
  s.c.textAlign = 'center'; s.c.textBaseline = 'middle';
  s.c.fillStyle = '#6a3a1c';
  s.c.fillText(emoji, size / 2, size / 2 + 1);
  const image = s.c.getImageData(0, 0, size, size), d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i + 3] = d[i + 3] > 95 ? 255 : 0;
    for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, Math.round(d[i + k] / 28) * 28);
  }
  s.c.putImageData(image, 0, 0);
  const url = s.canvas.toDataURL();
  icons.set(key, url);
  return url;
}
export const iconHtml = (emoji, size) => `<img class="px-icon" alt="" src="${pixelIcon(emoji, size)}">`;
