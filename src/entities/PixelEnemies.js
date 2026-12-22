// Özgün piksel kalıpları. Harfler çizgi, gölge, gövde, ışık ve göz paletini seçer.
import { Sprite, SpriteCache, mix, ramp, scale2x } from '../art/pixel.js';
import { drawPixelActor } from './PixelActors.js';

const ART = {
  quad: [
    '   XX       XX  XX', '   XMX     XHLXXHX', '   XMMXXXXXMMMMMSX', '  XXSHHLMMMMMLMEMSX', ' XXSMMLMMMSSSMMMLLX',
    'XSSMMMSSMMMMMXXDDX', ' XXSSMMMMMSSSX XX', '   XXSSSSSSSX', '    XX XXX XX',
  ],
  spider: [
    '      XXXXXX', '    XXHLLLMSXX', '   XMLLLLMMMMSX', '  XMMMLMMMSSMSX', '  XMSMMMMMSSSSX',
    '   XMMMSXXSSSX', '    XXMSEEEMX', '      XEXXEX', '      XX  XX',
  ],
  imp: [
    ' XX   XX   XX   XX', ' XMX  XHXXXHX  XMX', ' XLMXXXLMMLXXXXMSX', ' XMMMSXMLEMLXSSMSX',
    '  XLMXXMMDMMXMSMX', '   XMX XSHSX XMX', '    X XMMLMSX X', '     XSMHHMSX', '     XXSMMSXX', '       XSSX',
  ],
  golem: [
    '      XXXXXXX', '    XXHHLLLSSX', '    XLMMMMSMSX', '    XSEXXEXMSX', '   XXMSDSSSXXX', ' XXXLLXXXXLHLLXX',
    'XHHLLMMSMLMMMLLSX', 'XLMMSXSMEEMMSSMSX', 'XMSSSXSMEDMMSMSMX', ' XSSXXMSDMSSXXSSX', 'XXXX XSSMMSSX XXX', '     XXSSSSXX',
  ],
  wraith: [
    '      XXXX', '    XXHLLSX', '   XHLLMMMSX', '  XLLMXXXXMSX', '  XLMXEXEXMSX', '   XMSXDXSXX',
    '   XMMXXXXMSX', '  XLLMSDHMSMSX', ' XLMXMSHDMSSMSX', ' XX XMSSDMX XX', '   XMSMSMSX', '  XMSX XSSMX', '  XX    XX X',
  ],
};
const frames = new SpriteCache(500);

function paint(shape, color, boss, pose, flash) {
  const s = new Sprite(34, 30), dark = mix(color, 0x1c0f24, .74), tones = ramp(color);
  const palette = { X: dark, S: tones[1], M: tones[2], L: tones[3], H: mix(color, 0xfffbe0, .7), E: boss ? '#ffd45a' : '#fff3d0', D: mix(color, 0x5a2a20, .55) };
  const px = (tone, x, y, w = 1, h = 1) => s.px(palette[tone] || tone, x, y, w, h);
  const art = ART[shape] || ART.golem;
  const width = Math.max(...art.map(line => line.length));
  const stride = pose === 'walk' ? 2 : 0, lunge = pose === 'attack' ? 2 : 0;
  const floating = shape === 'wraith' || shape === 'imp', foot = floating ? 23 : 22;
  const by = foot - art.length + (pose === 'idle2' ? 1 : 0) - (floating && stride ? 2 : 0), bx = Math.floor((34 - width) / 2) + lunge;
  if (shape === 'spider') {
    for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
      const x = 16 + side * (5 + i), y = by + 2 + i;
      px('X', x + (side < 0 ? -4 : 0), y, 5, 2); px('S', x + side * 4, y + 1, 2, 5); px('X', x + side * (5 + (i % 2 ? stride : 0)), y + 5, 2, 3);
    }
  } else if (!floating) {
    (shape === 'quad' ? [-6, -3, 3, 6] : [-4, 3]).forEach((x, i) => {
      const step = i % 2 ? stride : -stride;
      px('X', 15 + x, foot - 1, 4, 6 + step); px('M', 16 + x, foot - 1, 2, 4 + step); px('S', 17 + x, foot - 1, 1, 4 + step);
    });
  }
  art.forEach((line, y) => [...line].forEach((tone, x) => { if (tone !== ' ') px(tone, bx + x, by + y); }));
  if (boss && shape === 'quad') for (let i = 0; i < 4; i++) px('L', bx + 3 + i * 2, by + 2 - i, 3, 2 + i);
  if (boss) { px('X', 11 + lunge, by - 4, 12, 5); for (const x of [12, 16, 20]) px('#f7d154', x + lunge, by - 4, 2, 3); px('#f7d154', 12 + lunge, by - 2, 10, 2); }
  if (pose === 'attack') { px('H', bx + width - 1, by + art.length - 6, 4, 1); px('#ffffff', bx + width + 1, by + art.length - 5, 3, 1); }
  if (flash) s.tint('#fff6df');
  return s.canvas;
}

/** Balçık: zıplarken uzar, konunca yayılır. */
function paintSlime(color, squash, flash, blink) {
  const s = new Sprite(26, 24), t = ramp(color), w = [18, 20, 17][squash], h = [14, 11, 15][squash], y = 22 - h;
  for (let row = 0; row < h; row++) { // kubbe: üstte yuvarlak, altta düz
    const k = (row + .5) / h, half = Math.round(w / 2 * Math.min(1, Math.sqrt(1 - (1 - k) ** 2.1) * 1.02)) - (row === h - 1 ? 1 : 0);
    s.px(t[k > .78 ? 1 : 2], 13 - half, y + row, half * 2, 1); s.px(t[1], 13 + half - 3, y + row, 3, 1);
    if (k < .7) s.px(t[3], 13 - half + 1, y + row, Math.max(2, half * .7), 1);
  }
  s.px(mix(color, 0xffffff, .75), 13 - w * .28, y + 3, 4, 2); 
  const eye = y + Math.round(h * .5);
  if (blink) { s.px('#2d1b2e', 9, eye + 1, 3, 1); s.px('#2d1b2e', 15, eye + 1, 3, 1); }
  else for (const x of [9, 15]) { s.px('#2d1b2e', x, eye, 3, 3); s.px('#ffffff', x, eye); }
  s.px(t[0], 12, eye + 4, 3, 1);
  s.outline(mix(color, 0x1c0f24, .74));
  if (flash) s.tint('#fff6df');
  return s.canvas;
}

export function drawPixelEnemy(ctx, r, e, time) {
  // İnsansılar ve iskeletler oyuncuyla aynı çizim dilini kullanır.
  if (e.shape === 'humanoid' || e.shape === 'skeleton') {
    e.look = folkLook(e);
    return drawPixelActor(ctx, r, e, time);
  }
  const color = e.color ?? 0x807796, flash = e.flash > .05, big = e.isBoss || (e.scale || 1) > 1.4, up = big ? 2 : 1;
  const phase = time * (e.moving ? 9 : 2.6) + (e.id || 0) * 1.7;
  let sprite, lift = e.lift || 0;
  if (e.shape === 'blob') {
    const squash = e.attackAnim > .3 ? 2 : e.moving ? (Math.sin(phase) > .2 ? 2 : Math.sin(phase) < -.5 ? 1 : 0) : Math.sin(phase) > .3 ? 1 : 0;
    if (e.moving) lift += Math.max(0, Math.sin(phase)) * .3;
    const blink = Math.floor(time * 4 + (e.id || 0) * 3) % 17 === 0;
    sprite = frames.get(['slime', color, squash, flash, blink, big].join('/'), () => { const img = paintSlime(color, squash, flash, blink); return big ? scale2x(img) : img; });
  } else {
    const pose = e.attackAnim > .15 || e.casting > .12 ? 'attack' : e.moving ? (Math.sin(e.walkPhase || 0) > 0 ? 'walk' : 'idle')
      : Math.floor(time * 2 + (e.id || 0)) % 2 ? 'idle2' : 'idle';
    if (e.shape === 'wraith' || e.shape === 'imp') lift += .25 + Math.sin(time * 3 + (e.id || 0)) * .08;
    sprite = frames.get([e.shape, color, big, pose, flash].join('/'), () => { const img = paint(e.shape, color, e.isBoss, pose, flash); return big ? scale2x(img) : img; });
  }
  const p = r.toScreen(e.x, e.z, lift);
  r.shadow(e.x, e.z, Math.min(.62, e.radius || .5) * up * 1.05);
  ctx.save();
  ctx.translate(p.x, p.y);
  if (Math.cos(e.facing || 0) < 0) ctx.scale(-1, 1);
  ctx.drawImage(sprite, -sprite.width / 2, -sprite.height + 2 * up);
  ctx.restore();
}

function folkLook(e) {
  const look = e.look || {};
  if (look.folk) return look;
  const bone = e.shape === 'skeleton';
  return { hair: bone ? 0xe8dcc2 : e.color, ...look, folk: true,
    ...(bone && { skull: true, skin: 0xe8dcc2, body: look.cape ?? 0x7a6474, pants: 0xcabca4 }) };
}
