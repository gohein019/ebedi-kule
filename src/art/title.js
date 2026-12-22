// Başlık ekranı: gündüz vakti çayırda yükselen kule, akan bulutlar ve salınan çiçekler.
import { Sprite, noise2d } from './pixel.js';
import { leafy } from './props.js';
import { drawPixelActor } from '../entities/PixelActors.js';
import { drawPixelEnemy } from '../entities/PixelEnemies.js';
import { CLASS_LOOKS } from '../entities/Models.js';
import { seeded } from '../core/math.js';

const SKY = ['#58a8e0', '#6fbbe8', '#8accee', '#aaddf0', '#cdeceb', '#f3f2d2', '#fbe3b4'];

export class TitleScene {
  constructor(canvas) { this.canvas = canvas; this.last = 0; }

  build(w, h) {
    this.w = w; this.h = h;
    this.canvas.width = w; this.canvas.height = h;
    this.c = this.canvas.getContext('2d');
    this.ground = Math.round(h * .76);
    this.towerX = Math.round(w * .72);
    this.back = this.paintBack(w, h).canvas;
    this.clouds = [26, 36, 30].map((k, i) => {
      const s = new Sprite(k * 3, k * 1.5), tones = ['#cfe6f2', '#e8f4f6', '#ffffff'];
      for (const [x, y, r] of [[.22, .74, .32], [.4, .56, .46], [.6, .5, .5], [.8, .74, .34], [.5, .76, .4]]) s.blob(s.w * x, s.h * y, k * r, k * r * .78, tones, { rough: .05, seed: i + 2 });
      s.c.clearRect(0, Math.round(s.h * .88), s.w, s.h);
      return { img: s.canvas, x: i * w * .37, y: 6 + i * h * .12, v: 2 + i * 1.3 };
    });
  }

  paintBack(w, h) {
    const s = new Sprite(w, h), n = noise2d(5), r = seeded(77), G = this.ground;
    SKY.forEach((color, i) => {
      const y = Math.round(i * G / SKY.length), next = Math.round((i + 1) * G / SKY.length);
      s.px(color, 0, y, w, next - y + 1);
      if (i) for (let x = 0; x < w; x += 2) { s.px(SKY[i - 1], x, y, 1, 1); if (x % 4 === 0) s.px(SKY[i - 1], x, y + 2, 1, 1); }
    });
    s.blob(w * .5, h * .2, 11, 11, ['#ffe9a0', '#fff3c4', '#fffbe2'], { rough: 0 });
    const hills = [[.6, 34, '#8fc0c8', '#a3d0d0'], [.68, 24, '#6fb08c', '#86c494'], [.74, 15, '#549a5c', '#6bb266']];
    hills.forEach(([base, amp, color, lit], i) => {
      for (let x = 0; x < w; x++) {
        const y = Math.round(h * base - n(x / (70 - i * 14) + i * 40, i * 9) * amp);
        s.px(color, x, y, 1, h - y); s.px(lit, x, y, 1, 2 + i);
      }
    });
    this.paintTower(s, this.towerX, G + 4);
    for (let y = G; y < h; y++) for (let x = 0; x < w; x++) {
      const v = n(x / 30, y / 12) * .7 + n(x / 6 + 50, y / 4) * .3, road = Math.abs(x - this.towerX - Math.sin((y - G) / 13) * 9) < 6 + (y - G) * .32 + (n(x / 5, y / 5) - .5) * 5;
      s.px(road ? (v > .55 ? '#e3bd80' : '#d2a467') : v < .38 ? '#4a9a43' : v > .66 ? '#83ca58' : '#64b54b', x, y);
    }
    for (let i = 0; i < w * .9; i++) {
      const x = Math.floor(r() * w), y = G + 3 + Math.floor(r() * (h - G - 5));
      if (Math.abs(x - this.towerX) < 14 + (y - G) * .4) continue;
      if (r() < .7) { s.px('#3d8a3c', x, y, 1, 3); s.px('#3d8a3c', x + 2, y + 1, 1, 2); s.px('#94d460', x + 1, y, 1, 2); }
      else { const p = ['#f7f0d8', '#f29bb6', '#f7d154', '#a99cf0'][Math.floor(r() * 4)]; s.px(p, x, y + 1, 3, 1); s.px(p, x + 1, y, 1, 3); s.px('#c97a2b', x + 1, y + 1); }
    }
    for (const [x, y] of [[.44, 2], [.55, 8], [.88, 4], [.97, 12]]) this.tree(s, Math.round(w * x), G + y);
    return s;
  }

  tree(s, x, y) {
    const leaf = ['#2a6a38', '#3f8f3f', '#5cb04a', '#94d460'];
    s.px('#3a2018', x - 3, y - 14, 7, 15); s.px('#8a5530', x - 2, y - 14, 5, 14); s.px('#b0713f', x - 2, y - 14, 2, 14);
    const crown = new Sprite(54, 54);
    leafy(crown, 27, 27, leaf, x % 7);
    s.c.drawImage(crown.outline('#1f3022').canvas, x - 27, y - 57);
  }

  paintTower(s, x, base) {
    const r = seeded(31), t = ['#8a6f78', '#a98d86', '#c7ab96', '#e2cbab'], floors = 6, step = Math.floor((base - 48) / floors);
    for (let f = 0; f < floors; f++) {
      const w = 62 - f * 7, y = base - (f + 1) * step, x0 = x - (w >> 1);
      s.px('#3a2018', x0 - 1, y, w + 2, step + 1); s.px(t[2], x0, y, w, step);
      s.px(t[3], x0, y, 7, step); s.px(t[1], x0 + w - 12, y, 12, step); s.px(t[0], x0 + w - 5, y, 5, step);
      for (let i = 0; i < w * step / 38; i++) { const bx = x0 + 2 + Math.floor(r() * (w - 9)), by = y + 5 + Math.floor(r() * (step - 7)); s.px(t[1], bx, by + 2, 5, 1); s.px(t[3], bx, by, 4, 1); }
      for (const dx of f > 3 ? [0] : [-1, 1]) {
        const wx = x + dx * Math.round(w * .2) - 3, wy = y + Math.round(step * .34);
        s.px('#3a2018', wx - 1, wy - 1, 8, 11); s.px('#ffcf5e', wx, wy, 6, 9); s.px('#fff1b0', wx, wy, 3, 4); s.px('#7c4a2a', wx + 3, wy, 1, 9); s.px('#7c4a2a', wx, wy + 4, 6, 1);
      }
      // Her katı ayıran kiremit saçak
      s.px('#3a2018', x0 - 5, y - 1, w + 10, 6); s.px('#c25a3a', x0 - 4, y, w + 8, 4); s.px('#e58252', x0 - 4, y, w + 8, 1); s.px('#93402f', x0 - 4, y + 3, w + 8, 1);
      for (let k = x0 - 2; k < x0 + w + 3; k += 4) s.px('#93402f', k, y + 1, 1, 3);
      if (f < 2) for (let k = 0; k < 16; k++) { const v = Math.floor(r() * 14); s.px(k % 2 ? '#418a3f' : '#68bb4c', x0 + v, y + step - 3 - Math.floor(r() * r() * (step - 8)), 3, 2); }
    }
    const top = base - floors * step;
    for (let i = 0; i < 26; i++) { const half = Math.round(16 - i * .6); s.px('#3a2018', x - half - 1, top - i, half * 2 + 2, 1); s.px('#c25a3a', x - half, top - i, half * 2, 1); s.px('#e58252', x - half, top - i, Math.max(1, half >> 1), 1); s.px('#93402f', x + Math.round(half * .5), top - i, Math.round(half * .5), 1); }
    s.px('#3a2018', x, top - 40, 1, 16); this.flag = { x: x + 1, y: top - 39 };
    s.px('#3a2018', x - 9, base - 20, 18, 20); s.px('#7c4a2a', x - 8, base - 19, 16, 19); s.px('#a06538', x - 8, base - 19, 7, 19); s.px('#3a2018', x - 1, base - 19, 1, 19); s.px('#f0c453', x + 2, base - 10, 2, 2);
  }

  draw(t) {
    const w = Math.ceil(window.innerWidth / 4), h = Math.ceil(window.innerHeight / 4);
    if (w !== this.w || h !== this.h) this.build(w, h);
    if (t - this.last < 1 / 24) return;
    this.last = t;
    const c = this.c;
    c.imageSmoothingEnabled = false;
    c.drawImage(this.back, 0, 0);
    for (const cloud of this.clouds) c.drawImage(cloud.img, Math.round((cloud.x + t * cloud.v) % (w + 110) - 110), Math.round(cloud.y));
    for (let i = 0; i < 12; i++) c.fillStyle = i < 6 ? '#e04c4c' : '#ffdf7a', c.fillRect(this.flag.x + i, this.flag.y + Math.round(Math.sin(t * 5 - i * .6) * (i / 7)), 1, 7);
    // Oyunun kendi karakterleri kulenin önünde bekler.
    const R = { ctx: c, S: 16, toScreen: (x, z, y = 0) => ({ x: Math.round(x), y: Math.round(z - y * 16) }),
      shadow: (x, z, r) => { c.fillStyle = 'rgba(40,30,30,.28)'; c.fillRect(Math.round(x - r * 16), Math.round(z) - 1, Math.round(r * 32), 3); } };
    const y = this.ground + (h - this.ground) * .5, x = this.towerX;
    drawPixelActor(c, R, { x: x - 6, z: y, facing: Math.PI / 2, look: CLASS_LOOKS.novice, id: 1 }, t);
    drawPixelActor(c, R, { x: x + 26, z: y - 5, facing: Math.PI, look: CLASS_LOOKS.mage, id: 3 }, t);
    drawPixelEnemy(c, R, { x: x - 42 + Math.sin(t * .5) * 14, z: y + 5, facing: Math.cos(t * .5) > 0 ? 0 : Math.PI, shape: 'blob', color: 0x62d26f, id: 2, moving: true, radius: .4 }, t);
  }
}

export function potionIcon(color) {
  const s = new Sprite(18, 18);
  s.px('#b0713f', 7, 1, 4, 3); s.px('#dff3f2', 7, 4, 4, 3); s.blob(9, 11, 6, 5.5, ['#9fc4cc', '#c9e6e8', '#e8fafa'], { rough: 0 });
  s.px(color, 4, 11, 10, 4); s.px(color, 5, 9, 8, 7); s.px('#ffffff', 5, 9, 2, 3);
  return `<img class="px-icon" alt="" src="${s.outline().canvas.toDataURL()}">`;
}
