// Kat zemini ve duvarları: bütün durağan arka plan tek tuvale bir kez çizilir.
// Zemin piksel piksel seçilir; gürültü eşikleri çim, toprak ve taş yamalarını ayırır.
import { seeded } from '../core/math.js';
import { Sprite, noise2d, toRgb, mix } from './pixel.js';

const T = 16;
/** Oynanan alanın dışında çizilen duvar payı (kare). */
export const MARGIN = { top: 4, side: 2, bottom: 3 };
const WALL_H = 3;

const THEMES = {
  hub: {
    base: ['#3f8a3c', '#57a845', '#68bb4c', '#86cf5a'], path: ['#b07a45', '#c8935a', '#d9aa6c', '#e6bf83'],
    stone: ['#8c7f86', '#a89a98', '#bdb0a6', '#d2c7b5'], wall: ['#5e4a52', '#7d6765', '#9a8478', '#b9a48c'],
    cap: ['#2f6a35', '#418a3f', '#57a648'], void: '#1d2a2a', detail: 'garden', ivy: true, windows: true,
    dark: 0, shade: '#4a2a50',
  },
  crypt: {
    base: ['#7a4e30', '#8f5f3a', '#a06d43', '#b07c4e'], path: ['#a87848', '#bb8b57', '#ca9c66', '#d8ae78'],
    stone: ['#75665f', '#8f7e72', '#a39284', '#b8a897'], wall: ['#4a3330', '#6b4a3c', '#855f49', '#a27a5b'],
    cap: ['#3a2726', '#4a322d', '#583c33'], void: '#1c1218', detail: 'mine', beams: true,
    dark: .22, shade: '#2a1238',
  },
  grove: {
    base: ['#2f7d45', '#43994a', '#57ad4e', '#77c45c'], path: ['#8a6a3f', '#a07e4b', '#b2905a', '#c4a46c'],
    stone: ['#6d7f68', '#869a78', '#9caf88', '#b5c49b'], wall: ['#3a4a3c', '#4f6547', '#678055', '#839c66'],
    cap: ['#1f5236', '#2d6d3f', '#3f8848'], void: '#12241f', detail: 'garden', ivy: true,
    dark: .16, shade: '#1d2450',
  },
  forge: {
    base: ['#5a2f30', '#6d3a35', '#7e463b', '#935543'], path: ['#7d5146', '#925f50', '#a56f5a', '#b98268'],
    stone: ['#584850', '#6f5b60', '#857070', '#9c8781'], wall: ['#3b2029', '#562d30', '#713d38', '#8f5342'],
    cap: ['#2a1620', '#381d26', '#48262b'], void: '#170b12', detail: 'lava', beams: true,
    dark: .26, shade: '#2a0a2c',
  },
  frost: {
    base: ['#6a9cc4', '#82b4d6', '#9ac8e4', '#c0e2f2'], path: ['#b3d3e6', '#cbe3f0', '#dff0f7', '#f6fcff'],
    stone: ['#6b83a3', '#839cb8', '#9cb4ca', '#bacddc'], wall: ['#3b5078', '#506c96', '#6b8cb4', '#93b4d2'],
    cap: ['#c2dcea', '#d8ebf4', '#f0f9fd'], void: '#141d38', detail: 'ice',
    dark: .2, shade: '#141a50',
  },
  astral: {
    base: ['#3c2f6b', '#4b3c80', '#594a94', '#7160aa'], path: ['#6a5aa6', '#7d6cba', '#9180cb', '#aa9bdc'],
    stone: ['#5a5690', '#706ca6', '#8884ba', '#a5a2d0'], wall: ['#2b2152', '#3e3170', '#54448e', '#7061ac'],
    cap: ['#221a44', '#2e2458', '#3b306c'], void: '#0e0a22', detail: 'stars',
    dark: .26, shade: '#0c0830',
  },
};
const ASTRAL_SHIFT = { 51: 0x3f8fb0, 61: 0xb0506a };

export function themeFor(level) {
  const theme = THEMES[level.pal.id] || THEMES.crypt;
  const shift = level.pal.id === 'astral' && ASTRAL_SHIFT[level.pal.from];
  if (!shift) return theme;
  const tone = list => list.map(c => mix(c, shift, .32));
  return { ...theme, base: tone(theme.base), path: tone(theme.path), stone: tone(theme.stone), wall: tone(theme.wall), cap: tone(theme.cap) };
}

export function buildBackdrop(level) {
  const theme = themeFor(level);
  const w = level.W * T, h = level.H * T, ox = MARGIN.side * T, oy = MARGIN.top * T;
  const s = new Sprite(w + ox * 2, h + oy + MARGIN.bottom * T);
  s.px(theme.void, 0, 0, s.w, s.h);
  const material = layMaterials(level, w, h);
  paintGround(s, theme, material, w, h, ox, oy, level);
  scatter(s, theme, material, w, h, ox, oy, level);
  paintWalls(s, theme, w, h, ox, oy, level);
  return { canvas: s.canvas, ox, oy };
}

// ── Zemin malzemesi: 0 ana zemin, 1 patika, 2 döşeme taş ────
function layMaterials(level, w, h) {
  const m = new Uint8Array(w * h), n = noise2d(level.W * 31 + level.H);
  const cx = w / 2, cy = (level.type === 'hub' ? level.H / 2 + 1 : level.H / 2) * T;
  const boss = !!level.cfg?.boss, hub = level.type === 'hub';
  const spawnZ = level.spawn.z * T, portalZ = level.portal.z * T;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const jag = (n(x / 11, y / 11) - .5) * 14 + (n(x / 4 + 90, y / 4) - .5) * 5;
    const bend = hub || boss ? 0 : Math.sin(y / 70 + level.W) * 22 * Math.min(1, Math.min(Math.abs(y - portalZ), Math.abs(y - spawnZ)) / 60);
    let v = 0;
    const past = Math.max(0, y - spawnZ - 6);
    if (Math.hypot(x - cx - bend, past) + jag < (hub ? 22 : 17) && y > portalZ - 20) v = 1;
    if (hub) for (const [lane, reach] of [[cy, 100], [7.4 * T, 92], [h - 6 * T, 96]]) {
      const over = Math.max(0, Math.abs(x - cx) - (w / 2 - reach));
      if (Math.hypot(y - lane, over) + jag < 16) v = 1;
    }
    const d = Math.hypot(x - cx, y - cy);
    if (boss && d + jag * .3 < 9.6 * T || hub && d + jag * .25 < 5.4 * T) v = 2;
    if (!boss && Math.hypot(x - cx, (y - portalZ) * 1.3) + jag * .3 < 40) v = 2;
    m[y * w + x] = v;
  }
  return m;
}

function paintGround(s, theme, m, w, h, ox, oy, level) {
  const image = s.c.getImageData(ox, oy, w, h), d = image.data;
  const big = noise2d(level.W * 7 + 3), fine = noise2d(level.H * 13 + 5), rnd = seeded(level.W * 131 + level.H * 17);
  const tones = [theme.base, theme.path, theme.stone].map(list => list.map(toRgb));
  const at = (x, y) => m[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  const cx = w / 2, cy = h / 2, ring = level.cfg?.boss;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = m[y * w + x], grain = rnd();
    let tone;
    if (v === 2) tone = paver(x, y, fine);
    else {
      const patch = big(x / 46, y / 38) * .72 + fine(x / 9, y / 9) * .28;
      tone = patch < .36 ? 1 : patch > .68 ? 3 : 2;
      if (grain < .035) tone = Math.max(0, tone - 1);
      else if (grain > .975) tone = Math.min(3, tone + 1);
    }
    // Malzeme sınırı: patika ve taşın üst kenarı gölgeli, alt kenarı ışıklı.
    if (v && at(x, y - 1) !== v && at(x, y - 1) < v) tone = 0;
    else if (v && (at(x - 1, y) < v || at(x + 1, y) < v || at(x, y + 1) < v)) tone = v === 2 ? 0 : 1;
    let rgb = tones[v][tone];
    if (ring) {
      const r = Math.hypot(x + .5 - cx, y + .5 - cy) / T;
      if (r > 7.6 && r < 7.85 || r > 8.7 && r < 8.95) rgb = tones[2][0];
    }
    const i = (y * w + x) * 4;
    d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255;
  }
  s.c.putImageData(image, ox, oy);
}

/** Kaydırmalı, köşeleri kırık döşeme taşı; dönüş ton sırasıdır. */
function paver(x, y, fine) {
  const row = Math.floor(y / 12), shift = row % 2 * 9;
  const col = Math.floor((x + shift) / 18), lx = (x + shift) - col * 18, ly = y - row * 12;
  if (lx === 0 || ly === 0) return 0;
  if ((lx === 1 || lx === 17) && (ly === 1 || ly === 11)) return 0;
  const lift = fine(col * 5.3, row * 7.1);
  if (ly === 1 || lx === 1) return 3;
  if (ly === 11 || lx === 17) return 1;
  return lift > .7 ? 3 : lift < .3 ? 1 : 2;
}

// ── Küçük zemin süsleri ─────────────────────────────────────
function scatter(s, theme, m, w, h, ox, oy, level) {
  const r = seeded(level.W * 53 + level.H * 101 + (level.cfg?.floor || 1));
  const count = Math.round(level.W * level.H / 3.1);
  const [b0, b1, , b3] = theme.base;
  for (let i = 0; i < count; i++) {
    const x = Math.floor(6 + r() * (w - 14)), y = Math.floor(8 + r() * (h - 14)), v = m[y * w + x];
    const px = (c, dx, dy, a = 1, b = 1) => s.px(c, ox + x + dx, oy + y + dy, a, b), k = r();
    if (v === 2) { if (k < .12) { px(theme.stone[0], 0, 0, 3); px(theme.stone[0], 2, 1, 2); px(theme.stone[0], 3, 2); } continue; }
    if (v === 1) { if (k < .4) { px(theme.path[0], 0, 1, 3, 1); px(theme.path[3], 0, 0, 2, 1); } continue; }
    if (theme.detail === 'garden') {
      if (k < .62) { // çim tutamı
        px(b0, 0, 2, 5, 1); px(b0, 0, 0, 1, 2); px(b0, 2, -1, 1, 3); px(b0, 4, 0, 1, 2); px(b3, 1, 0, 1, 2); px(b3, 3, 0, 1, 2);
      } else if (k < .84) { // çiçek
        const petal = ['#f7f0d8', '#f29bb6', '#f7d154', '#a99cf0', '#ef6f5e'][Math.floor(r() * 5)];
        px(b0, 1, 3, 1, 2); px(b0, 2, 4); px(petal, 0, 1, 3, 1); px(petal, 1, 0, 1, 3); px(petal === '#f7d154' ? '#c97a2b' : '#f7d154', 1, 1);
      } else if (k < .92) { px('#6e6070', 0, 1, 4, 2); px('#a79aa0', 1, 0, 2, 1); px('#8b7d86', 0, 1, 3, 1); }
      else { px(b1, 0, 0, 6, 3); px(b0, 1, 3, 5, 1); }
    } else {
      if (k < .5) { px(b0, 0, 1, 4, 2); px(b3, 0, 0, 3, 1); px(theme.base[2], 0, 1, 3, 1); } // çakıl
      else if (k < .72) { px(b0, 0, 0, 3); px(b0, 3, 1, 2); px(b0, 5, 2); px(b0, 4, 3, 1, 2); } // çatlak
      else if (theme.detail === 'mine') {
        if (k < .8) { px('#e9dcc0', 0, 0, 5, 1); px('#e9dcc0', -1, -1, 1, 1); px('#e9dcc0', -1, 1, 1, 1); px('#bfa98d', 5, -1); px('#bfa98d', 5, 1); }
        else if (k < .86) { px('#6a9d4c', 0, 1, 4, 2); px('#92c25e', 1, 0, 2, 1); }
      } else if (theme.detail === 'lava') {
        px('#a8321f', -1, -1, 8, 4); px('#f0702a', 0, 0, 6, 2); px('#ffd05a', 1, 0, 3, 1);
      } else if (theme.detail === 'ice') {
        px('#e8f8ff', 0, 0, 5, 1); px('#e8f8ff', 2, 1, 5, 1); px('#5f8fbb', 1, 2, 5, 1);
      } else {
        const star = k < .86 ? '#f3e9ff' : '#ffd98a';
        px(star, 1, 0, 1, 3); px(star, 0, 1, 3, 1); px('#ffffff', 1, 1);
      }
    }
  }
}

// ── Duvarlar ────────────────────────────────────────────────
function paintWalls(s, theme, w, h, ox, oy, level) {
  const r = seeded(level.W * 17 + 91), [w0, w1, w2, w3] = theme.wall, face = WALL_H * T, top = oy - face;
  const cap = (x0, y0, cw, ch) => {
    for (let y = y0; y < y0 + ch; y++) for (let x = x0; x < x0 + cw; x++) {
      const v = r();
      s.px(theme.cap[v < .12 ? 0 : v > .86 ? 2 : 1], x, y);
    }
  };
  // Düzensiz taş sıraları
  s.px(w0, ox - T, top, w + T * 2, face);
  for (let y = top, row = 0; y < oy; y += 8, row++) {
    for (let x = ox - T - Math.floor(r() * 9); x < ox + w + T;) {
      const bw = 11 + Math.floor(r() * 9), tone = r() < .22 ? w1 : w2;
      s.px(tone, x + 1, y + 1, bw - 2, 6); s.px(tone, x, y + 2, bw, 4);
      s.px(w3, x + 2, y + 1, bw - 5, 1); s.px(w1, x + 1, y + 6, bw - 2, 1);
      if (r() < .15) s.px(w1, x + 4, y + 3, 3, 1);
      x += bw + 1;
    }
  }
  s.px('rgba(30,10,30,.28)', ox - T, oy - 7, w + T * 2, 7);
  s.px('rgba(30,10,30,.14)', ox - T, top, w + T * 2, 9);
  if (theme.windows) for (let x = ox + 7 * T - 9; x < ox + w - 30; x += 6 * T) if (Math.abs(x + 9 - ox - w / 2) > 60) windowAt(s, x, top + 12);
  if (theme.beams) for (let x = ox + 26; x < ox + w - 10; x += 112) if (Math.abs(x - ox - w / 2) > 40) beam(s, x, top, face);
  if (theme.ivy) for (let x = ox; x < ox + w; x += 3 + Math.floor(r() * 9)) {
    const len = 4 + Math.floor(r() * r() * 34);
    for (let y = 0; y < len; y += 2) {
      const dx = Math.round(Math.sin(y / 3 + x) * 1.4);
      s.px(theme.cap[(y >> 1) % 3], x + dx, top + y, 3, 2); s.px(theme.cap[2], x + dx, top + y, 1, 1);
    }
  }
  // Duvar üstleri: üst, yanlar ve alt. Yana taşan taşlar önce silinir.
  s.px(theme.void, 0, 0, ox - T, s.h); s.px(theme.void, ox + w + T, 0, s.w, s.h);
  cap(ox - T, top - T, w + T * 2, T);
  cap(ox - T, top, T, h + face + T); cap(ox + w, top, T, h + face + T);
  cap(ox - T, oy + h, w + T * 2, T);
  const edge = mix(theme.cap[0], 0x1a0c18, .55);
  s.px(theme.cap[2], ox - 1, top - 2, w + 2, 1); s.px(edge, ox - 1, top - 1, w + 2, 1);
  s.px(edge, ox - 1, top, 1, h + face); s.px(edge, ox + w, top, 1, h + face);
  s.px(theme.cap[2], ox - 1, oy + h, w + 2, 1); s.px(edge, ox - T, oy + h + T - 1, w + T * 2, 1);
  // Duvarın yere düşen gölgesi
  s.px('rgba(40,14,40,.34)', ox, oy, w, 4); s.px('rgba(40,14,40,.18)', ox, oy + 4, w, 4);
  s.px('rgba(40,14,40,.2)', ox, oy, 4, h); s.px('rgba(40,14,40,.12)', ox + w - 2, oy, 2, h);
}

function beam(s, x, y, h) {
  s.px('#3a2018', x - 1, y, 10, h + 1); s.px('#8a5530', x, y, 8, h); s.px('#a96c3d', x, y, 3, h); s.px('#6c3f25', x + 6, y, 2, h);
  s.px('#3a2018', x - 5, y + 6, 18, 8); s.px('#a96c3d', x - 4, y + 7, 16, 6); s.px('#c78a50', x - 4, y + 7, 16, 2); s.px('#3a2018', x - 2, y + 10, 1, 1); s.px('#3a2018', x + 9, y + 10, 1, 1);
}

function windowAt(s, x, y) {
  s.px('#4a2f38', x - 1, y + 3, 20, 25); s.px('#4a2f38', x + 2, y, 14, 4);
  s.px('#8a5530', x, y + 4, 18, 23); s.px('#8a5530', x + 3, y + 1, 12, 4);
  s.px('#8fd6ee', x + 2, y + 5, 14, 20); s.px('#8fd6ee', x + 4, y + 3, 10, 3);
  s.px('#d8f5f7', x + 3, y + 7, 4, 3); s.px('#d8f5f7', x + 11, y + 15, 4, 3); s.px('#fff', x + 4, y + 6, 2, 1);
  s.px('#8a5530', x + 8, y + 3, 2, 22); s.px('#8a5530', x + 2, y + 13, 14, 2);
  s.px('#c78a50', x - 2, y + 27, 22, 2); s.px('#6c3f25', x - 2, y + 29, 22, 1);
}
