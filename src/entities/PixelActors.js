// Kasabalı tarzı karakterler: iri baş, kısa gövde, dört yön ve dört adımlık yürüyüş.
import { hex } from '../core/math.js';
import { Sprite, SpriteCache, ramp, mix, OUTLINE, scale2x } from '../art/pixel.js';

const sprites = new SpriteCache(700);
const tools = new SpriteCache(120);
const W = 26, H = 38, FOOT = 35;

// O kontur · H/h/L saç · S/s ten · E göz · C/c/T giysi · P/p pantolon · B ayakkabı
const HEAD = {
  down: [
    '....OOOOOOOO....', '...OHLLHHHHhO...', '..OHLHHHHHHHhO..', '..OHHHHHHHHHhO..', '..OHHhHHhHHhhO..', '..OHhSShSSShhO..',
    '..OhSSSSSSSShO..', '..OhSESSSSEShO..', '..OOSESSSSESOO..', '...OsSSSSSSsO...', '....OssSSssO....',
  ],
  up: [
    '....OOOOOOOO....', '...OHLLHHHHhO...', '..OHLHHHHHHHhO..', '..OHHHHHHHHHhO..', '..OHHHHHHHHHhO..', '..OHHHHHHHHHhO..',
    '..OHHHhHHhHHhO..', '..OhHHhHHhHhhO..', '..OOhhHhhHhhOO..', '...OhhhhhhhhO...', '....OssssssO....',
  ],
  side: [
    '....OOOOOOO.....', '...OHLLHHHHO....', '..OHLHHHHHHHO...', '..OHHHHHHHHHO...', '..OHHHHHHHhhO...', '..OHHHHhhSSSO...',
    '..OhHHhsSSSSO...', '..OhHHhsSSESSO..', '..OOhhSSSSESO...', '....OsSSSSSO....', '.....OssSSO.....',
  ],
};
const BODY = {
  down: ['....OCCTTCCO....', '...OCCTCCTCCO...', '..OCOCCCCCCOcO..', '..OCOCCCCCcOcO..', '..OSOCCCCCcOSO..', '...OOccccccOO...'],
  up: ['....OCCCCCCO....', '...OCCCCCCCcO...', '..OCOCCCCCcOcO..', '..OCOCCCCCcOcO..', '..OSOCCCCCcOSO..', '...OOccccccOO...'],
  side: ['.....OCCCCO.....', '.....OCCCCcO....', '.....OCCOCcO....', '.....OCCOCcO....', '.....OCCOScO....', '.....OccccO.....'],
};
const LEGS = {
  down: [
    ['....OPPPPPPO....', '....OPPOOPPO....', '....OPpOOPpO....', '....OBBOOBBO....', '.....OO..OO.....'],
    ['....OPPPPPPO....', '....OPPOOPPO....', '....OPpOOBBO....', '....OBBO.OO.....', '.....OO.........'],
    ['....OPPPPPPO....', '....OPPOOPPO....', '....OBBOOPpO....', '.....OO.OBBO....', '.........OO.....'],
  ],
  side: [
    ['.....OPPPPO.....', '.....OPPPPO.....', '.....OPPppO.....', '.....OBBBBO.....', '......OOOO......'],
    ['.....OPPPPO.....', '....OPPPPPPO....', '...OPPO.OPPO....', '...OBBO.OBBBO...', '....OO...OOO....'],
    ['.....OPPPPO.....', '.....OPPPPO.....', '.....OPpBBO.....', '.....OBBBO......', '......OOO.......'],
  ],
};
LEGS.up = LEGS.down;
const HAIR = [0x8a4a26, 0xd9a441, 0x3f2f3f, 0xb5502e, 0x6b4b8a, 0xc9c2c6, 0x2f6b6b];

function paint(look, dir, step, flash) {
  const s = new Sprite(W, H), x = 5, bob = step ? 1 : 0;
  const body = look.body ?? 0x5b8fb9, trim = hex(look.trim ?? 0xf0d9a0);
  const hair = ramp(look.hair ?? (look.hat === 'hood' && look.cape != null ? look.cape : HAIR[(body >> 3) % HAIR.length]));
  const skin = look.skin ?? 0xf3c49b, cloth = ramp(look.plated ? mix(body, 0xa9b6c4, .45) : body), pants = ramp(look.pants ?? mix(body, 0x4a3f63, .72));
  const cape = look.cape != null ? ramp(look.cape) : null;
  const pal = { O: OUTLINE, H: hair[2], h: hair[1], L: hair[3], S: hex(skin), s: mix(skin, 0xa24b3c, .28), E: '#2d1b2e',
    C: cloth[2], c: cloth[1], T: trim, P: pants[2], p: pants[1], B: '#6d4028' };
  const legY = FOOT - 4, bodyY = legY - 6 + bob, headY = bodyY - 10;
  // Pelerin arkada kalır, sırttan bakınca öne geçer.
  const drawCape = () => {
    if (!cape) return;
    const cw = dir === 'side' ? 6 : 12, cx = dir === 'side' ? x + 2 : x + 2;
    s.px(OUTLINE, cx - 1, bodyY, cw + 2, 11 - bob); s.px(cape[2], cx, bodyY, cw, 10 - bob); s.px(cape[1], cx, bodyY + 8 - bob, cw, 2);
    s.px(cape[3], cx + 1, bodyY + 1, 1, 6); s.px(cape[1], cx + cw - 3, bodyY + 2, 1, 7);
  };
  if (dir !== 'up') drawCape();
  if (look.robe) {
    const wide = dir === 'side' ? 8 : 10, rx = x + 8 - wide / 2, sway = step === 1 ? 1 : 0;
    s.px(OUTLINE, rx - 1, legY - 1, wide + 2, 6); s.px(cloth[2], rx, legY - 1, wide, 5); s.px(cloth[1], rx + wide - 3, legY - 1, 3, 5);
    s.px(trim, rx, legY + 3, wide, 1); s.px(cloth[1], rx + 3 + sway, legY, 1, 3);
  } else s.map(LEGS[dir][step], x, legY, pal);
  s.map(BODY[dir], x, bodyY, pal);
  if (dir === 'down' && !look.robe) s.px(trim, x + 7, bodyY + 5, 2, 1);
  if (look.robe && dir !== 'up') s.px(trim, x + (dir === 'side' ? 9 : 7), bodyY + 2, 1, 4);
  if (look.plated && dir !== 'up') { s.px(cloth[3], x + 5, bodyY + 1, 2, 2); s.px(trim, x + 5, bodyY + 4, dir === 'side' ? 5 : 6, 1); }
  if (look.apron && dir !== 'up') { s.px('#e8d3ac', x + (dir === 'side' ? 7 : 5), bodyY + 2, dir === 'side' ? 3 : 6, 6); s.px('#c9ac7c', x + (dir === 'side' ? 7 : 5), bodyY + 7, dir === 'side' ? 3 : 6, 1); }
  if (dir === 'up') drawCape();
  if (look.shield != null) {
    const sx = dir === 'side' ? x + 9 : dir === 'up' ? x + 4 : x + 11, t = ramp(look.shield);
    s.px(OUTLINE, sx - 1, bodyY, 7, 9); s.px(t[2], sx, bodyY + 1, 5, 6); s.px(t[3], sx, bodyY + 1, 5, 1); s.px(t[1], sx + 1, bodyY + 7, 3, 1); s.px(trim, sx + 2, bodyY + 2, 1, 4);
  }
  s.map(HEAD[dir], x, headY, pal);
  if (look.ears) for (const side of dir === 'side' ? [-1] : [-1, 1]) {
    // Sivri kulak: dışa doğru incelir.
    const ex = side < 0 ? x + (dir === 'side' ? 3 : 2) : x + 13, tone = [hex(skin), mix(skin, 0xa24b3c, .28)];
    for (let i = 0; i < 5; i++) { const k = Math.max(1, 3 - (i >> 1)); if (i < 4) s.px(OUTLINE, ex + side * i, headY + 6 - (i >> 1) - 1, 1, k + 2); else s.px(OUTLINE, ex + side * i, headY + 4, 1, 1); s.px(tone[i < 2 ? 1 : 0], ex + side * i, headY + 6 - (i >> 1), 1, i === 4 ? 0 : k); }
  }
  if (look.beard && dir !== 'up') {
    const b = ramp(look.beard), bx = dir === 'side' ? x + 7 : x + 4, bw = dir === 'side' ? 5 : 8;
    s.px(b[2], bx, headY + 9, bw, 2); s.px(b[2], bx + 1, headY + 11, bw - 2, 2); s.px(b[1], bx + 1, headY + 12, bw - 2, 1); s.px(b[3], bx + 1, headY + 9, 2, 1);
  }
  if (look.tusks && dir !== 'up') { s.px('#fff1d2', x + (dir === 'side' ? 9 : 5), headY + 9, 1, 2); s.px('#fff1d2', x + (dir === 'side' ? 11 : 10), headY + 9, 1, 2); }
  if (look.mask && dir !== 'up') s.px(cloth[1], x + (dir === 'side' ? 7 : 4), headY + 9, dir === 'side' ? 5 : 8, 2);
  if (look.eyes && dir !== 'up') { s.px(hex(look.eyes), x + (dir === 'side' ? 10 : 5), headY + 7, 1, 2); if (dir !== 'side') s.px(hex(look.eyes), x + 10, headY + 7, 1, 2); }
  if (look.skull) skull(s, x, headY, dir, look);
  drawHat(s, look, dir, x, headY, { hair, cloth, trim, cape });
  if (flash) s.tint('#fff6df');
  return s.canvas;
}

function skull(s, x, y, dir, look) {
  const bone = ['#a89a92', '#cbbfae', '#eee4cc', '#fffbe9'];
  const w = dir === 'side' ? 9 : 10;
  s.px(bone[2], x + 3, y + 2, w, 6); s.px(bone[2], x + 4, y + 1, w - 2, 9); s.px(bone[3], x + 4, y + 1, 5, 2); s.px(bone[3], x + 3, y + 3, 2, 3); s.px(bone[1], x + 2 + w, y + 3, 1, 5); s.px(bone[1], x + 4, y + 9, w - 2, 1);
  if (dir === 'up') return;
  const ex = dir === 'side' ? [x + 8] : [x + 4, x + 9];
  for (const e of ex) { s.px('#2d1b2e', e, y + 5, 3, 3); s.px(hex(look.eyes ?? 0xff9c54), e + 1, y + 6); }
  for (let i = 0; i < 3; i++) s.px('#2d1b2e', x + 5 + i * 2 + (dir === 'side' ? 1 : 0), y + 9);
}

function drawHat(s, look, dir, x, y, { hair, cloth, trim, cape }) {
  const box = (tones, bx, by, w, h) => { s.px(OUTLINE, bx - 1, by - 1, w + 2, h + 2); s.px(tones[2], bx, by, w, h); s.px(tones[3], bx, by, w, 1); s.px(tones[1], bx + w - 2, by, 2, h); };
  const right = dir === 'side' ? 12 : 13;
  switch (look.hat) {
    case 'band': s.px(trim, x + 3, y + 4, right - 3, 1); if (dir === 'up') s.px(trim, x + 7, y + 5, 2, 3); break;
    case 'hood': {
      const t = cape || cloth;
      s.map(['....OOOOOOOO....', '...OLLCCCCcO....', '..OLCCCCCCCcO...'], x, y - 1, { O: OUTLINE, L: t[3], C: t[2], c: t[1] });
      s.px(OUTLINE, x + 2, y + 2, 1, 7); s.px(t[2], x + 3, y + 1, right - 3, 4); s.px(t[1], x + 3, y + 4, right - 3, 1); s.px(t[2], x + 2, y + 4, 2, 6); s.px(t[3], x + 4, y + 1, 4, 1);
      if (dir === 'up') s.px(t[2], x + 3, y + 5, 10, 5); else if (dir === 'down') s.px(t[1], x + 12, y + 4, 2, 6);
      break;
    }
    case 'wizard': {
      const t = ramp(look.body);
      box(t, x + 0, y + 3, 16, 2); box(t, x + 3, y - 1, 10, 4); box(t, x + 5, y - 5, 6, 4); box(t, x + 8, y - 7, 4, 2);
      s.px(t[2], x + 4, y + 2, 8, 1); s.px(t[2], x + 6, y - 2, 4, 1); s.px(trim, x + 3, y + 2, 10, 1); break;
    }
    case 'helmet': {
      const t = ['#4d5263', '#747d90', '#a3adbb', '#dfe6ea'];
      box(t, x + 3, y, 10, 4); s.px(t[2], x + 2, y + 4, 2, 5); s.px(t[1], x + right - 1, y + 4, 2, 5); s.px(trim, x + 3, y + 4, 10, 1);
      if (dir === 'up') s.px(t[2], x + 3, y + 4, 10, 5); else s.px(t[1], x + (dir === 'side' ? 11 : 7), y + 4, 2, 3);
      s.px(hex(look.cape ?? 0xc0392b), x + 7, y - 3, 3, 3); break;
    }
    case 'crown': for (const a of [3, 7, 11]) { s.px(OUTLINE, x + a - 1, y - 4, 4, 4); s.px('#f7d154', x + a, y - 3, 2, 3); s.px('#fff0a0', x + a, y - 3); } s.px(OUTLINE, x + 2, y - 1, 12, 4); s.px('#f7d154', x + 3, y - 1, 10, 3); s.px('#fff0a0', x + 3, y - 1, 6, 1); s.px('#c98f33', x + 3, y + 1, 10, 1); for (const a of [4, 7, 11]) s.px(a === 7 ? '#e04c4c' : '#4f9fe0', x + a, y, a === 7 ? 2 : 1, 1); break;
    case 'halo': s.px('#f7d154', x + 4, y - 4, 8, 1); s.px('#fff2b0', x + 5, y - 4, 4, 1); s.px('#f7d154', x + 3, y - 3); s.px('#f7d154', x + 12, y - 3); s.px('#f7d154', x + 4, y - 2, 8, 1); break;
    case 'horns': for (const a of [-1, 1]) { const hx = x + (a < 0 ? 3 : 11); s.px(OUTLINE, hx - 1 + a, y - 1, 4, 4); s.px(OUTLINE, hx + a * 2, y - 4, 3, 5); s.px('#c9ac7c', hx + a, y, 2, 2); s.px('#f0e2c0', hx + a * 2 + (a > 0 ? 1 : 0), y - 3, 1, 3); } break;
    case 'antlers': for (const a of [3, 12]) { s.px('#d0a870', x + a, y - 5, 1, 6); s.px('#d0a870', x + a + (a < 8 ? -2 : 1), y - 4, 2, 1); s.px('#d0a870', x + a + (a < 8 ? 1 : -2), y - 2, 2, 1); } break;
  }
  if (look.crown && look.hat !== 'crown') drawHat(s, { hat: 'crown' }, dir, x, y, { hair, cloth, trim, cape });
}

// ── Elde tutulan aletler, uç yukarı çizilir ─────────────────
function tool(kind, look) {
  const edge = ramp(look.edge ?? 0xc3cdd8), orb = ramp(look.edge ?? look.orb ?? 0x6ab8ff), wood = ['#5a3220', '#8a5530', '#b0713f'];
  const s = new Sprite(18, 30), stick = (y, h) => { s.px(wood[1], 8, y, 2, h); s.px(wood[2], 8, y, 1, h); };
  switch (kind) {
    case 'bow':
      for (let y = 0; y < 18; y++) { const b = Math.round(Math.sin(y / 17 * Math.PI) * 5); s.px(wood[2], 7 - b, 6 + y, 2, 1); }
      s.outline(); s.px('#fff1d2', 8, 7, 1, 16); return s.canvas;
    case 'staff': stick(8, 20); s.px(wood[0], 6, 7, 6, 2); s.blob(9, 5, 3.4, 3.4, orb, { rough: .1 }); break;
    case 'scythe': stick(4, 24); for (let i = 0; i < 9; i++) s.px(edge[i < 6 ? 2 : 3], 9 - i, 3 + Math.round(i * i / 14), 2, 3); break;
    case 'axe': stick(6, 21); s.px(edge[2], 3, 5, 12, 6); s.px(edge[3], 2, 6, 2, 5); s.px(edge[1], 13, 6, 2, 5); break;
    case 'mace': case 'club': case 'hammer': stick(9, 18); if (kind === 'club') { s.px(wood[1], 6, 4, 6, 12); s.px(wood[2], 6, 4, 2, 12); } else { s.px(edge[2], 4, 4, 10, 7); s.px(edge[3], 4, 4, 10, 2); s.px(edge[1], 12, 5, 2, 6); } break;
    case 'spear': stick(7, 21); s.px(edge[2], 7, 2, 4, 6); s.px(edge[3], 8, 0, 2, 7); break;
    case 'dagger': s.px(edge[2], 7, 12, 3, 8); s.px(edge[3], 7, 11, 1, 9); s.px('#f0c453', 5, 20, 7, 2); stick(22, 4); break;
    default: {
      const big = kind === 'greatsword', top = big ? 1 : 6, w = big ? 5 : 3;
      s.px(edge[2], 8 - (w >> 1), top + 1, w, 20 - top); s.px(edge[3], 8 - (w >> 1), top + 1, 1, 20 - top); s.px(edge[1], 7 + (w >> 1) + 1, top + 2, 1, 19 - top); s.px(edge[3], 8, top, 1, 1);
      s.px('#f0c453', 5, 21, 8, 2); s.px('#c98f33', 5, 22, 8, 1); stick(23, 4);
    }
  }
  return s.outline().canvas;
}

/** Saldırı sırasında aleti çizer; yakın silahlar yay çizerek savrulur. */
export function drawTool(R, actor, up) {
  const swing = actor.attackAnim || 0, cast = actor.casting || 0, look = actor.look || {};
  if (!look.weapon || swing <= .12 && cast <= .05) return;
  const aim = ['bow', 'staff', 'scythe', 'spear'].includes(look.weapon) && look.weapon !== 'scythe';
  const img = tools.get([look.weapon, look.edge, look.orb].join('/'), () => tool(look.weapon, look));
  const k = Math.min(1, (1 - swing) * 1.9), side = Math.cos(actor.facing) >= 0 ? 1 : -1;
  const angle = actor.facing + (aim ? 0 : side * (-1.5 + 2.7 * (1 - (1 - k) ** 3)));
  const p = R.toScreen(actor.x, actor.z, .55 * up), c = R.ctx, reach = 6 * up;
  c.save();
  c.translate(Math.round(p.x + Math.cos(angle) * reach), Math.round(p.y + Math.sin(angle) * reach));
  c.rotate(look.weapon === 'bow' ? angle + Math.PI : angle + Math.PI / 2);
  if (up > 1.4) c.scale(2, 2);
  c.drawImage(img, -9, look.weapon === 'bow' ? -15 : aim ? -16 : -24);
  c.restore();
}

export function direction(angle = 0) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return Math.abs(c) > Math.abs(s) * .9 ? { dir: 'side', flip: c < 0 } : { dir: s < 0 ? 'up' : 'down', flip: false };
}

export function drawPixelActor(ctx, R, actor, time) {
  const look = actor.look || {}, { dir, flip } = direction(actor.facing ?? Math.PI / 2);
  const step = actor.moving ? [1, 0, 2, 0][Math.floor((actor.walkPhase || time * 9) * .62) % 4] : 0;
  const flash = actor.flash > .075, big = (actor.scale || 1) > 1.4;
  const key = [look.body, look.cape, look.skin, look.trim, look.hat, look.shield, look.plated, look.robe, look.hair, look.beard, look.apron,
    look.ears, look.tusks, look.mask, look.eyes, look.skull, look.crown, look.pants, dir, step, flash, big].join('/');
  const sprite = sprites.get(key, () => { const img = paint(look, dir, step, flash); return big ? scale2x(img) : img; });
  const up = big ? 2 : 1, p = R.toScreen(actor.x, actor.z, actor.lift || 0);
  R.shadow(actor.x, actor.z, .42 * up);
  const behind = Math.sin(actor.facing || 0) < -.3;
  if (behind) drawTool(R, actor, up);
  // Nefes: dururken ara sıra bir piksel alçalır.
  const breath = !actor.moving && Math.sin(time * 2.6 + (actor.id || actor.x || 0)) > .55 ? 1 : 0;
  const w = W * up, h = H * up, y = p.y - FOOT * up - 1;
  ctx.save();
  ctx.translate(p.x, 0);
  if (flip) ctx.scale(-1, 1);
  const cut = 27 * up;
  ctx.drawImage(sprite, 0, cut, w, h - cut, -w / 2, y + cut, w, h - cut);
  ctx.drawImage(sprite, 0, 0, w, cut, -w / 2, y + breath * up, w, cut);
  ctx.restore();
  if (!behind) drawTool(R, actor, up);
}
