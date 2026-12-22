// Engel ve eşya sprite'ları. Hepsi alt-orta noktasından zemine oturur.
import { Sprite, SpriteCache, ramp, mix } from './pixel.js';
import { themeFor } from './tiles.js';
import { seeded } from '../core/math.js';

const cache = new SpriteCache(300);
const WOOD = ['#5a3220', '#7c4a2a', '#a06538', '#c48a50'];
const IRON = ['#33323f', '#4d4f60', '#6f7486', '#9aa2b0'];
const GRAY = ['#5c5266', '#7c7280', '#9c9296', '#c0b6ae'];

function flame(s, x, y, frame) {
  const h = [9, 11, 10, 8][frame], lean = [0, 1, 0, -1][frame];
  s.px('#e2562a', x - 3, y - 5, 7, 5); s.px('#e2562a', x - 2 + lean, y - h + 1, 4, h - 2);
  s.px('#f59331', x - 2, y - 5, 5, 4); s.px('#f59331', x - 1 + lean, y - h + 3, 3, h - 5);
  s.px('#ffd85c', x - 1, y - 4, 3, 4); s.px('#fff4b8', x, y - 3, 1, 3);
}

/** Yaprak kümelerinden taç: arkadan öne, koyudan açığa. */
export function leafy(s, cx, cy, tones, seed) {
  const r = seeded(seed * 37 + 11);
  for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; s.blob(cx + Math.cos(a) * 15, cy + Math.sin(a) * 14, 8, 7, [tones[0], tones[1]], { rough: .3, seed: i + 1 }); }
  s.blob(cx, cy, 17, 16, [tones[0], tones[1]], { rough: .3, seed: 3 });
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, k = Math.sqrt(r()) * 17, x = cx + Math.cos(a) * k, y = cy - 2 + Math.sin(a) * k * .95, high = y < cy - 3 && x < cx + 8;
    s.blob(x, y, 4.4, 3.4, high ? [tones[1], tones[2], tones[3]] : [tones[0], tones[1], tones[2]], { rough: .18, seed: i + 5, bias: high ? .06 : -.02 });
  }
}

const makers = {
  rock(o, theme, w) {
    const tones = theme.detail === 'garden' ? GRAY : ramp(mix(theme.wall[2], 0x9c9296, .45)), W = w + 6, H = Math.round(w * .86) + 5, s = new Sprite(W, H);
    s.blob(W / 2, H - 1 - w * .38, w / 2, w * .37, tones, { rough: .12, seed: w });
    s.blob(W / 2 - w * .1, H - 1 - w * .5, w * .33, w * .3, tones, { rough: .12, seed: w + 3, bias: .08 });
    s.px(tones[0], W / 2 + 1, H - 1 - w * .42, 1, 4); s.px(tones[0], W / 2 + 2, H + 2 - w * .42, 3, 1);
    if (theme.detail === 'garden') { s.px('#5ba046', W / 2 - w * .3, H - w * .78, w * .34, 2); s.px('#86cf5a', W / 2 - w * .26, H - w * .8, w * .2, 1); }
    if (theme.detail === 'mine' && w % 2) for (const [x, y] of [[-.18, .5], [.12, .34], [-.02, .24]]) { s.px('#e07b3a', W / 2 + x * w, H - y * w, 3, 2); s.px('#ffc070', W / 2 + x * w, H - y * w, 1, 1); }
    return s.outline();
  },
  pillar(o, theme, w, h) {
    const t = theme.stone, W = w + 8, H = h + 14, s = new Sprite(W, H), x = 5, cw = w - 2;
    const drum = (dx, y, dw, dh) => {
      s.px(t[2], x + dx, y, dw, dh); s.px(t[3], x + dx + 1, y, 3, dh); s.px(t[1], x + dx + dw - 6, y, 6, dh); s.px(t[0], x + dx + dw - 2, y, 2, dh);
    };
    drum(1, 8, cw - 2, h - 2);
    for (let y = 18; y < h; y += 12) { s.px(t[0], x + 1, y, cw - 2, 1); s.px(t[3], x + 2, y + 1, cw - 8, 1); }
    drum(-2, 3, cw + 4, 6); s.px(t[3], x - 1, 1, cw + 2, 3); s.px(t[2], x + 1, 2, cw - 2, 2); s.px(t[0], x - 2, 9, cw + 4, 1);
    drum(-2, H - 9, cw + 4, 8); s.px(t[3], x - 2, H - 9, cw + 2, 1);
    s.px(t[0], x + 6, 24, 1, 4); s.px(t[0], x + 7, 27, 3, 1);
    if (theme.ivy) for (let i = 0; i < 16; i++) { s.px(theme.cap[1 + i % 2], x + (i * 7) % (cw - 3), 6 + i * 2.2, 3, 2); }
    return s.outline();
  },
  tree(o, theme, w, h, v) {
    const s = new Sprite(54, 72), leaf = theme.detail === 'garden' && v === 2 ? ['#8f3f2d', '#c25a33', '#e0843f', '#f5b45a']
      : v === 1 ? ['#1f5a3c', '#2f7d45', '#4a9c4b', '#7cc05a'] : ['#2a6a38', '#3f8f3f', '#5cb04a', '#94d460'];
    s.px(WOOD[1], 22, 46, 10, 23); s.px(WOOD[2], 23, 46, 4, 23); s.px(WOOD[3], 24, 50, 1, 12); s.px(WOOD[0], 30, 46, 2, 23);
    s.px(WOOD[1], 19, 66, 16, 4); s.px(WOOD[2], 20, 66, 6, 2);
    s.px(WOOD[0], 26, 56, 2, 4);
    leafy(s, 27, 27, leaf, v);
    if (v === 0) for (const [x, y] of [[14, 34], [30, 42], [40, 30], [24, 24]]) { s.px('#c8322e', x, y, 3, 3); s.px('#ff8a70', x, y); }
    return s.outline('#1f3022');
  },
  mushroom(o) {
    const s = new Sprite(28, 28);
    s.px('#d9c3a0', 10, 14, 8, 12); s.px('#f6ead0', 11, 14, 4, 12); s.px('#b79a78', 16, 14, 2, 12);
    s.blob(14, 13, 12, 10, ['#8a2436', '#b8323c', '#d9493f', '#f0795a'], { rough: .12, seed: 4 });
    s.c.clearRect(0, 18, 10, 10); s.c.clearRect(18, 18, 10, 10); s.px('#e8cfa8', 6, 16, 16, 2);
    for (const [x, y, k] of [[7, 9, 3], [14, 5, 4], [19, 11, 3], [12, 12, 2]]) s.px('#fff3dc', x, y, k, k - 1);
    return s.outline();
  },
  crystal(o, theme) {
    const s = new Sprite(34, 46), t = theme.detail === 'stars' ? ['#5a3fa0', '#7f5fd0', '#ab8cf0', '#e4d4ff'] : ['#3f7fc0', '#5fb0e0', '#94dcf2', '#e6fbff'];
    const shard = (cx, w, top, base) => {
      for (let y = top; y < base; y++) {
        const k = Math.min(1, (y - top) / (w * .9)), half = Math.max(1, Math.round(w / 2 * k));
        s.px(t[2], cx - half, y, half, 1); s.px(t[1], cx, y, half, 1); s.px(t[3], cx - half, y, 1, 1); s.px(t[0], cx + half - 1, y, 1, 1);
      }
      s.px(t[3], cx - 2, top + w, 1, (base - top) * .35);
    };
    shard(17, 12, 4, 44); shard(8, 8, 20, 44); shard(26, 9, 15, 44); shard(20, 6, 30, 45);
    return s.outline('#26304f');
  },
  crate(o, theme, w) {
    const s = new Sprite(w + 4, 30), y = 3;
    s.px(WOOD[2], 2, y, w, 25); s.px(WOOD[3], 2, y, w, 8); s.px(WOOD[1], 2, y + 8, w, 1);
    for (let x = 6; x < w; x += 5) { s.px(WOOD[2], x, y, 1, 8); s.px(WOOD[1], x, y + 9, 1, 16); }
    s.px(WOOD[3], 2, y + 10, w, 2); s.px(WOOD[1], 2, y + 12, w, 1); s.px(WOOD[3], 2, y + 21, w, 2); s.px(WOOD[1], 2, y + 23, w, 1);
    s.px(WOOD[3], 2, y + 9, 2, 16); s.px(WOOD[0], w, y + 9, 2, 16);
    return s.outline();
  },
  // Lahitin çarpışma kutusu korunur, görünümü maden arabası olur.
  sarcophagus() {
    const s = new Sprite(42, 32);
    s.blob(13, 11, 9, 7, GRAY, { rough: .2, seed: 3 }); s.blob(27, 10, 10, 8, GRAY, { rough: .2, seed: 5 });
    for (const [x, y] of [[9, 8], [22, 6], [29, 9], [17, 10]]) { s.px('#e8a23c', x, y, 3, 2); s.px('#ffe08a', x, y); }
    s.px(IRON[1], 3, 13, 36, 12); s.px(IRON[2], 3, 13, 36, 3); s.px(IRON[3], 3, 13, 36, 1); s.px(IRON[0], 3, 23, 36, 2);
    s.px(WOOD[1], 5, 17, 32, 5); s.px(WOOD[2], 5, 17, 32, 2);
    for (const x of [8, 20, 32]) s.px(IRON[2], x, 16, 2, 8);
    for (const x of [10, 31]) { s.px(IRON[0], x - 4, 24, 8, 6); s.px(IRON[2], x - 2, 25, 4, 4); s.px(IRON[3], x - 1, 26, 1, 1); }
    return s.outline();
  },
  anvil() {
    const s = new Sprite(26, 26);
    s.px(WOOD[1], 6, 17, 14, 8); s.px(WOOD[2], 7, 17, 5, 8); s.px(WOOD[3], 6, 16, 14, 2);
    s.px(IRON[1], 9, 10, 8, 6); s.px(IRON[2], 3, 5, 20, 5); s.px(IRON[3], 3, 5, 20, 1); s.px(IRON[2], 1, 6, 3, 2); s.px(IRON[0], 7, 14, 12, 2);
    return s.outline();
  },
  brazier(o, theme, w, h, f) {
    const s = new Sprite(20, 36), t = theme.stone;
    s.px(t[2], 5, 22, 10, 12); s.px(t[3], 5, 22, 3, 12); s.px(t[0], 13, 22, 2, 12); s.px(t[2], 3, 31, 14, 4); s.px(t[3], 3, 31, 12, 1);
    s.px(IRON[1], 3, 17, 14, 5); s.px(IRON[2], 3, 17, 14, 1); s.px(IRON[0], 5, 21, 10, 1);
    s.outline(); flame(s, 9, 18, f); flame(s, 11, 16, (f + 2) % 4);
    return s;
  },
  fountain(o, theme, w, h, f) {
    const s = new Sprite(76, 78), t = ['#77707e', '#968e94', '#b3aaa6', '#d3cabb'];
    s.blob(38, 57, 34, 19, [t[1], t[1], t[2]], { rough: .05 }); s.px(t[1], 4, 46, 68, 9);
    s.blob(38, 46, 34, 17, [t[3]], {}); s.blob(38, 47, 30, 14, ['#2f7fb8', '#3f9acc', '#57b4dc'], { rough: .1, seed: 8 });
    for (let i = 0; i < 9; i++) { const a = i * .7 + f * .4, k = 14 + (i * 5 + f * 3) % 14; s.px('#b8ecf6', 38 + Math.cos(a) * k, 47 + Math.sin(a) * k * .45, 4, 1); }
    s.px(t[2], 34, 22, 8, 27); s.px(t[3], 35, 22, 2, 27); s.px(t[0], 40, 22, 2, 27);
    s.blob(38, 24, 14, 6, [t[1], t[2], t[3]], { rough: .05 }); s.blob(38, 22, 11, 3.5, ['#57b4dc', '#8fdcee'], {});
    s.px(t[2], 36, 11, 4, 11); s.px(t[3], 35, 9, 6, 3); s.outline();
    for (let i = 0; i < 6; i++) {
      const k = (i * 5 + f * 2) % 24, side = i % 2 ? 1 : -1;
      s.px('#c9f4fa', 38 + side * (12 + k * .15), 23 + k, 2, 3); s.px('#eefdff', 38 + side * (12 + k * .15), 23 + k, 1, 1);
    }
    s.px('#c9f4fa', 36, 5 + f % 2, 4, 4); s.px('#eefdff', 37, 4 + f % 2, 2, 2);
    return s;
  },
  lamp() {
    const s = new Sprite(18, 52);
    s.px(IRON[1], 8, 16, 3, 34); s.px(IRON[2], 8, 16, 1, 34); s.px(IRON[1], 5, 47, 9, 4); s.px(IRON[2], 5, 47, 7, 1);
    s.px(IRON[1], 4, 4, 11, 13); s.px('#ffc84e', 6, 7, 7, 8); s.px('#fff2b0', 7, 8, 3, 5); s.px(IRON[2], 3, 4, 13, 2); s.px(IRON[1], 7, 1, 5, 3);
    return s.outline();
  },
  stall(o, theme, w) {
    const s = new Sprite(w + 10, 58), W = w + 8, tone = ramp(o.color);
    s.px(WOOD[0], 4, 14, 3, 42); s.px(WOOD[0], w + 3, 14, 3, 42);
    s.px('#4a2a26', 7, 20, w - 4, 16);
    s.px(WOOD[2], 3, 36, w + 4, 20); s.px(WOOD[3], 2, 34, w + 6, 4); s.px(WOOD[1], 3, 38, w + 4, 1);
    for (let x = 9; x < w + 4; x += 7) s.px(WOOD[1], x, 39, 1, 17);
    const goods = ['#d8483c', '#f0b93e', '#7a5fc0', '#58b06a', '#e98a3a'];
    for (let x = 7, i = 0; x < w - 2; x += 8, i++) { s.px(goods[i % 5], x, 29, 5, 5); s.px(mix(goods[i % 5], 0xffffff, .5), x + 1, 30, 2, 1); s.px('#5a3220', x + 2, 28); }
    for (let x = 1, i = 0; x < W; x += 6, i++) {
      const a = i % 2 ? '#fff1d2' : tone[2], b = i % 2 ? '#dcc4a0' : tone[1], cw = Math.min(6, W - x + 1);
      s.px(a, x, 4, cw, 13); s.px(b, x, 13, cw, 4); s.px(a, x + 1, 17, cw - 2, 3); s.px(b, x + 1, 19, cw - 2, 1);
    }
    s.px('rgba(255,255,255,.35)', 1, 4, W, 2);
    return s.outline();
  },
  banner(o, theme, w, h, f) {
    const s = new Sprite(26, 56), t = ramp(o.color);
    s.px(WOOD[1], 4, 4, 3, 50); s.px(WOOD[3], 4, 4, 1, 50); s.px(WOOD[2], 3, 4, 20, 3); s.px('#f0c453', 4, 1, 3, 3);
    for (let x = 0; x < 14; x++) { const sag = Math.round(Math.sin(x / 3 + f * 1.57)); s.px(x > 10 ? t[1] : t[2], 8 + x, 7, 1, 26 + sag - Math.abs(x - 7) % 7 * -.7); s.px(t[1], 8 + x, 30 + sag, 1, 2); }
    s.px('#f7d154', 13, 13, 4, 8); s.px('#f7d154', 11, 15, 8, 4); s.px(t[2], 14, 16, 2, 2);
    return s.outline();
  },
  board(o, theme, w) {
    const s = new Sprite(w + 6, 42);
    s.px(WOOD[1], 6, 10, 3, 31); s.px(WOOD[1], w - 3, 10, 3, 31); s.px(WOOD[2], 2, 7, w + 2, 22); s.px(WOOD[3], 2, 7, w + 2, 2); s.px(WOOD[1], 4, 10, w - 2, 17);
    s.px(WOOD[0], 1, 4, w + 4, 4); s.px(WOOD[2], 1, 4, w + 4, 2);
    for (let i = 0; i < 3; i++) { s.px('#fff1d2', 6 + i * 11, 12 + i % 2 * 3, 8, 10); s.px('#b98f68', 7 + i * 11, 15 + i % 2 * 3, 6, 1); s.px('#b98f68', 7 + i * 11, 18 + i % 2 * 3, 4, 1); s.px('#d8483c', 9 + i * 11, 12 + i % 2 * 3, 2, 1); }
    return s.outline();
  },
};
const SWAY = { brazier: 7, fountain: 6, banner: 3 };
const LIGHTS = {
  brazier: [6.5, 1, 'rgba(255,150,60,.16)'], lamp: [5.5, .9, 'rgba(255,205,110,.14)'],
  crystal: [3, .5, 'rgba(120,190,255,.12)'], mushroom: [2, .3, null],
};

/** Engeli çizer. Oyuncu uzun bir şeyin arkasındaysa o şey yarı saydamlaşır. */
export function drawProp(R, o, t, level, player) {
  const make = makers[o.kind];
  if (!make || R.offscreen(o.x, o.z, 5)) return;
  const wide = o.w ? Math.round(o.w * 16) : Math.round(o.r * 32), tall = Math.round(Math.min(o.h || 1, 2.5) * 16);
  const speed = SWAY[o.kind], frame = speed ? Math.floor(t * speed + o.x) % 4
    : o.kind === 'tree' ? Math.floor(Math.abs(o.x * 7 + o.z * 3)) % 3 : 0;
  const key = [o.kind, wide, tall, frame, o.color || '', level.pal.id, level.pal.from || 0].join('/');
  const s = cache.get(key, () => make(o, themeFor(level), wide, tall, frame));
  const cx = o.x + (o.w || 0) / 2, base = o.w ? o.z + o.d : o.z + (o.kind === 'fountain' ? 1.95 : Math.min(.35, o.r * .5));
  R.shadow(cx, base - .12, o.w ? o.w * .56 : o.kind === 'tree' ? .95 : o.kind === 'lamp' ? .3 : o.r * 1.12);
  const p = R.toScreen(cx, base), x = p.x - (s.w >> 1), y = p.y - s.h + 1;
  const hides = player && s.h > 34 && o.kind !== 'fountain' && player.z < base && player.z > base - s.h / 16 && Math.abs(player.x - cx) < s.w / 32 + .2;
  o.fade = (o.fade ?? 1) + ((hides ? .45 : 1) - (o.fade ?? 1)) * .15;
  R.ctx.globalAlpha = o.fade;
  R.ctx.drawImage(s.canvas, x, y);
  R.ctx.globalAlpha = 1;
  const light = LIGHTS[o.kind];
  if (light && level.darkness) R.addLight(o.x, o.z - (o.kind === 'lamp' ? 1.2 : 0), light[0], light[1], light[2]);
}

export function drawTorch(R, x, z, t, lit) {
  const s = cache.get(`torch/${Math.floor(t * 7 + x) % 4}`, () => {
    const q = new Sprite(14, 24);
    q.px(WOOD[1], 6, 11, 3, 10); q.px(WOOD[3], 6, 11, 1, 10); q.px(IRON[1], 4, 14, 7, 2); q.px(IRON[2], 5, 9, 5, 3);
    q.outline(); flame(q, 7, 11, Math.floor(t * 7 + x) % 4);
    return q;
  });
  const p = R.toScreen(x, z, 1.1);
  R.ctx.drawImage(s.canvas, p.x - 7, p.y - 12);
  if (lit) R.addLight(x, z + .6, 5.5, .9, 'rgba(255,150,60,.15)');
}

/** Kat geçidi: kapalıyken zincirli ahşap kapı, açıkken ışıklı merdiven. */
export function drawGate(R, x, z, active, t, level) {
  const frame = active ? Math.floor(t * 5) % 4 : 0;
  const s = cache.get(['gate', active, frame, level.pal.id, level.pal.from || 0].join('/'), () => {
    const q = new Sprite(58, 62), tone = themeFor(level).stone, r = seeded(9);
    for (let y = 8; y < 58; y += 8) for (const side of [5, 42]) {
      const w = 11; q.px(tone[2], side, y, w, 8); q.px(tone[3], side, y, w, 1); q.px(tone[0], side, y + 7, w, 1); q.px(tone[1], side + w - 2, y, 2, 8);
      if (r() < .4) q.px(tone[1], side + 3, y + 3, 3, 2);
    }
    for (let i = 0; i <= 16; i++) { const a = Math.PI + i / 16 * Math.PI; q.px(i % 3 ? tone[2] : tone[1], 29 + Math.cos(a) * 19 - 4, 22 + Math.sin(a) * 17 - 3, 9, 8); }
    for (let i = 0; i <= 12; i++) { const a = Math.PI + i / 12 * Math.PI; q.px(tone[3], 29 + Math.cos(a) * 20 - 2, 21 + Math.sin(a) * 18 - 3, 4, 1); }
    q.px(tone[3], 26, 1, 7, 8); q.px('#f0c453', 28, 3, 3, 4);
    const hole = (color, inset) => { for (let y = 10 + inset; y < 58; y++) { const k = y < 24 ? Math.sqrt(Math.max(0, 1 - ((24 - y) / 14) ** 2)) : 1, half = Math.round((13 - inset) * k); if (half > 0) q.px(color, 29 - half, y, half * 2, 1); } };
    if (active) {
      hole('#2f5f9a', 0); hole('#4fa8d8', 2); hole('#8fe0ee', 5); hole('#dcfbf6', 9);
      for (let i = 0; i < 5; i++) q.px('#ffffff', 19 + (i * 13 + 3) % 20, 52 - (i * 11 + frame * 4) % 34, 2, 2);
      for (let i = 0; i < 3; i++) { q.px(tone[3], 18 - i * 3, 50 + i * 4, 22 + i * 6, 2); q.px(tone[1], 18 - i * 3, 52 + i * 4, 22 + i * 6, 2); }
    } else {
      hole('#3a2018', 0); hole(WOOD[1], 1);
      for (let px = 18; px < 41; px += 5) q.px(WOOD[0], px, 13, 1, 45);
      q.px(IRON[1], 17, 26, 24, 3); q.px(IRON[2], 17, 26, 24, 1); q.px(IRON[1], 17, 44, 24, 3); q.px(IRON[2], 17, 44, 24, 1);
      q.px('#c98f33', 26, 33, 7, 7); q.px('#f0c453', 27, 33, 4, 2); q.px('#3a2018', 29, 36, 1, 2);
    }
    return q.outline();
  });
  R.shadow(x, z + .25, 1.7);
  const p = R.toScreen(x, z + .4);
  R.ctx.drawImage(s.canvas, p.x - 29, p.y - 61);
}

export function drawChest(R, x, z, t) {
  const s = cache.get('chest', () => {
    const q = new Sprite(22, 20);
    q.px(WOOD[2], 2, 9, 18, 9); q.px(WOOD[1], 2, 15, 18, 3); q.px(WOOD[3], 2, 3, 18, 6); q.px('#e0a866', 3, 3, 16, 2); q.px(WOOD[0], 2, 9, 18, 1);
    for (const x0 of [4, 16]) { q.px('#c98f33', x0, 3, 2, 15); q.px('#f7d154', x0, 3, 2, 4); }
    q.px('#f7d154', 9, 7, 4, 5); q.px('#3a2018', 10, 9, 2, 2);
    return q.outline();
  });
  R.shadow(x, z, .7);
  const p = R.toScreen(x, z + .1);
  R.ctx.drawImage(s.canvas, p.x - 11, p.y - 19 - (Math.sin(t * 5) > .92 ? 1 : 0));
}

/** Etkinlik noktası: mühürlü sandık ya da rengi parlayan eski taş. */
export function drawEvent(R, e, t, color) {
  if (e.type === 'cache') return drawChest(R, e.x, e.z, t);
  const lit = Math.sin(t * 3) > 0, s = cache.get(['event', color, lit].join('/'), () => {
    const q = new Sprite(26, 36), n = ramp(color);
    q.px(GRAY[1], 3, 28, 20, 6); q.px(GRAY[2], 3, 28, 17, 2); q.px(GRAY[2], 6, 6, 14, 22); q.px(GRAY[2], 8, 3, 10, 4); q.px(GRAY[3], 7, 6, 3, 21); q.px(GRAY[3], 9, 3, 6, 1); q.px(GRAY[1], 16, 6, 4, 22);
    q.px('#5ba046', 5, 25, 6, 3); q.px('#86cf5a', 5, 25, 4, 1);
    const glow = lit ? n[3] : n[2]; for (let i = 0; i < 9; i++) { const k = 4 - Math.abs(i - 4); q.px(glow, 13 - k, 9 + i); q.px(glow, 12 + k, 9 + i); } q.px(glow, 12, 12, 2, 3); q.px(glow, 10, 21, 6, 1);
    return q.outline();
  });
  R.shadow(e.x, e.z, .8);
  const p = R.toScreen(e.x, e.z + .2);
  R.ctx.drawImage(s.canvas, p.x - 13, p.y - 35);
}

/** Yerden toplanan Hafıza: süzülen kitap. */
export function drawDrop(R, x, z, t, color) {
  const s = cache.get('drop/' + color, () => {
    const q = new Sprite(16, 16), n = ramp(color);
    q.px(n[2], 2, 3, 11, 10); q.px(n[3], 2, 3, 11, 2); q.px(n[1], 2, 3, 2, 10); q.px('#fff1d2', 4, 12, 9, 2); q.px('#fff6d8', 7, 6, 3, 3); q.px('#fff6d8', 8, 5, 1, 5);
    return q.outline();
  });
  R.shadow(x, z, .45);
  const p = R.toScreen(x, z, .35 + Math.round(Math.sin(t * 4) * 2) / 16);
  R.ctx.drawImage(s.canvas, p.x - 8, p.y - 13);
}
