import { hex, shade } from '../core/math.js';

const spriteCache = new Map();
const ink = '#201928';

const head = [
  '...OOOOOO....', '..OHHHHHHO...', '.OHHLLHHHHO..', '.OHHHHHHHHO..',
  '.OHHSSSSSHO..', '.OHSSESESHO..', '..OSSSSSSO...', '...OSSSSO....',
];
const coat = [
  '..OCCTCCO....', '.OCCTTTCCO...', 'OCCCTMTCCCO..', 'OCBCTTTBCOO..',
  '.OBCCBCCBO...', '..OCTCTCO....', '..OBBBBBBO...', '..OCBCCBCO...',
];

function makeSprite(look, facing, step, flash) {
  const c = document.createElement('canvas');
  c.width = 24; c.height = 27;
  const g = c.getContext('2d');
  const body = look.body ?? 0x64616d, hood = look.cape ?? body, skin = look.skin ?? 0xe6b794;
  const trim = look.trim ?? 0xc5a36a;
  const colors = {
    O: ink, H: shade(hood, -.22), L: shade(hood, .28), S: hex(skin),
    C: hex(body), T: shade(body, .26), B: shade(body, -.28),
    E: '#272038', M: hex(trim),
  };
  const px = (color, x, y, w = 1, h = 1) => {
    g.fillStyle = flash ? '#ffecdd' : color;
    g.fillRect(x, y, w, h);
  };
  const pattern = (grid, x, y, hue) => grid.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const char = row[i];
      if (char !== '.') px(hue?.[char] ?? colors[char], x + i, y + j);
    }
  });
  const dy = step ? 1 : 0;
  if (look.cape || look.robe) {
    px(ink, 5, 11 + dy, 12, look.robe ? 12 : 10);
    px(shade(hood, -.18), 6, 12 + dy, 10, look.robe ? 10 : 8);
    px(shade(hood, .16), facing === 'back' ? 10 : 6, 13 + dy, 2, 7);
  }
  px(ink, 7, 19 - step, 4, 6 + step);
  px(ink, 12, 19 + step, 4, 6 - step);
  px('#514353', 8, 20 - step, 2, 3);
  px('#514353', 13, 20 + step, 2, 3);
  px('#8a7062', 7, 23 - step, 3, 1);
  px('#8a7062', 12, 23 + step, 3, 1);

  pattern(coat, 6, 11 + dy, facing === 'back'
    ? { M: colors.H, T: colors.H, C: shade(hood, .05) }
    : look.plated || look.costume === 'plate' ? { T: '#a5b6c4', M: '#edd193' } : null);
  if (facing !== 'back') {
    px(hex(trim), 10, 17 + dy, 3, 1);
    px(shade(trim, -.35), 8, 15 + dy, 1, 2);
  }
  const metal = look.edge == null ? '#b6c3ce' : hex(look.edge);
  if (look.weapon === 'bow') {
    px(ink, 18, 10 + dy, 2, 12); px('#a67a55', 19, 11 + dy, 1, 10);
    px(metal, 17, 12 + dy, 1, 8); px('#e5ce9e', 16, 15 + dy, 6, 1); px(metal, 21, 14 + dy, 1, 3);
  } else if (look.weapon === 'staff' || look.weapon === 'scythe') {
    px(ink, 18, 8 + dy, 3, 15); px('#9d7251', 19, 9 + dy, 1, 13);
    px('#4c3559', 17, 6 + dy, 5, 5); px(hex(look.edge ?? look.orb ?? trim), 18, 7 + dy, 3, 3);
    px('#eadcde', 19, 7 + dy);
  } else if (look.weapon) {
    px(ink, 19, 8 + dy, 3, 11); px(metal, 20, 9 + dy, 1, 9);
    px(hex(trim), 18, 17 + dy, 5, 1); px('#896451', 20, 18 + dy, 1, 3);
  }
  if (look.shield != null && facing !== 'back') {
    px(ink, 3, 13 + dy, 5, 7); px(hex(look.shield), 4, 14 + dy, 3, 5); px(hex(trim), 5, 15 + dy, 1, 3);
  }

  pattern(head, 6, 3 + dy, facing === 'back'
    ? { S: colors.H, E: colors.H }
    : look.hat === 'helmet' || look.plated ? { H: '#5b6479', L: '#919eb1' } : null);
  if (facing !== 'back') {
    px(hex(trim), 8, 6 + dy, 8, 1);
    if (look.hat === 'wizard') { px(ink, 5, 5 + dy, 15, 2); px(colors.H, 9, 2 + dy, 6, 3); px(colors.L, 10, 1 + dy, 3, 2); }
    if (look.hat === 'crown') { px(hex(trim), 8, 4 + dy, 9, 2); px('#fff0a0', 12, 2 + dy, 1, 2); }
  }
  return c;
}

export function drawPixelActor(ctx, renderer, actor, time) {
  const look = actor.look || {};
  const angle = actor.facing || 0;
  const facing = Math.sin(angle) < -.65 ? 'back' : 'front';
  const walking = actor.moving && Math.floor((actor.walkPhase || time * 8) * 1.7) % 2 !== 0;
  const attacking = actor.attackAnim > .12 || actor.casting > .1;
  const flash = actor.flash > .075;
  const key = [look.body, look.cape, look.skin, look.trim, look.hat, look.weapon, look.shield, look.plated,
    look.costume, look.robe, look.edge, look.orb, facing, walking, flash].join('/');
  let sprite = spriteCache.get(key);
  if (!sprite) {
    if (spriteCache.size >= 300) spriteCache.delete(spriteCache.keys().next().value);
    spriteCache.set(key, sprite = makeSprite(look, facing, +walking, flash));
  }
  const p = renderer.toScreen(actor.x, actor.z, actor.lift || 0);
  const size = renderer.S * (actor.scale || 1);
  const pixel = Math.max(1.3, size / 16);
  renderer.groundCircle(actor.x, actor.z, .57 * (actor.scale || 1), '#20152877');
  ctx.save();
  ctx.translate(Math.round(p.x), Math.round(p.y));
  ctx.scale(Math.cos(angle) >= 0 ? 1 : -1, 1);
  ctx.rotate(attacking ? .12 : 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, -12 * pixel, -25 * pixel, sprite.width * pixel, sprite.height * pixel);
  ctx.restore();
}
