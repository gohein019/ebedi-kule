import { SPIRITS } from '../data/economy.js';
import { drawPixelActor } from './PixelActors.js';
// ─────────────────────────────────────────────────────────────
//  MODELLER — prosedürel vektör karakterler (asset gerektirmez)
//  Her şekil: draw(ctx, renderer, entity, time)
//  Görünüm verileri (renk, şapka, silah) aşağıdaki tablolarda.
//  Gerçek sprite/3D modele geçerken sadece bu dosya değişir.
// ─────────────────────────────────────────────────────────────
import { HEIGHT } from '../core/Renderer.js';
import { hex, shade, rgba } from '../core/math.js';

// Sınıf görünümleri
export const CLASS_LOOKS = {
  novice:       { body: 0x635040, hat: 'band', weapon: 'sword', cape: 0x464757, trim: 0xa68755, costume: 'leather' },
  warrior:      { body: 0xa93226, hat: 'helmet', weapon: 'sword', shield: 0x95a5a6, cape: 0x641e16, trim: 0xc29663, costume: 'plate' },
  mage:         { body: 0x2e5cb8, hat: 'wizard', weapon: 'staff', orb: 0x6ab8ff, robe: true, trim: 0x91aed8 },
  archer:       { body: 0x425d36, hat: 'hood', weapon: 'bow', cape: 0x3f5236, trim: 0xbaa47a, costume: 'ranger' },
  cleric:       { body: 0xf3eac2, hat: 'halo', weapon: 'mace', robe: true, trim: 0xd4ac0d },
  paladin:      { body: 0xdfe6ee, hat: 'helmet', weapon: 'greatsword', shield: 0xf4d03f, cape: 0x1f3a93, trim: 0xf4d03f },
  berserker:    { body: 0x7b241c, hat: 'horns', weapon: 'axe', cape: 0x3b2a20 },
  elementalist: { body: 0xb03a2e, hat: 'wizard', weapon: 'staff', orb: 0xff8c1a, robe: true, trim: 0xf5b041 },
  necromancer:  { body: 0x2b1a38, hat: 'hood', weapon: 'scythe', robe: true, eyes: 0x7dff7d },
  ranger:       { body: 0x365b48, hat: 'hood', weapon: 'bow', cape: 0x345d50, trim: 0xb89b65, costume: 'ranger' },
  assassin:     { body: 0x1c2833, hat: 'hood', weapon: 'dagger', mask: true, eyes: 0xff5555, cape: 0x111111 },
  high_priest:  { body: 0xfffbe8, hat: 'crown', halo: true, weapon: 'staff', orb: 0xfff3a0, robe: true, trim: 0xd4ac0d },
  druid:        { body: 0x5d7c2f, hat: 'antlers', weapon: 'staff', orb: 0x9be36a, robe: true },
  trailwarden: { body: 0x207f75, cape: 0xf6ba7b, hat: 'hood', weapon: 'bow', trim: 0xa6ffe1 },
  bulwark: { body: 0x87553a, cape: 0x32466a, plated: true, hat: 'helmet', weapon: 'mace', shield: 0xc99550, trim: 0xf8dc95 },
  astralist: { body: 0x524583, cape: 0x9e84b4, hat: 'wizard', robe: true, weapon: 'staff', orb: 0xb2ecff, trim: 0xcebbff },
  wayfarer:     { body: 0x397a73, cape: 0x77505d, hat: 'hood', weapon: 'sword', trim: 0xf1ba78 },
  bastion:      { body: 0x626d87, cape: 0x63604e, hat: 'helmet', weapon: 'mace', shield: 0xa48152, trim: 0xffd889, plated: true },
  starweaver:   { body: 0x6d5799, cape: 0x55476f, robe: true, hat: 'crown', weapon: 'staff', orb: 0xe5b5ff, trim: 0xdd9ccb },

};

// Düşman görünümleri (humanoid/skeleton olanlar için)
const ENEMY_LOOKS = {
  goblin:        { skin: 0x7da64a, body: 0x6e4b2a, hat: 'none', ears: true, weapon: 'club' },
  goblin_shaman: { skin: 0x3f8f6f, body: 0x4a3b2a, hat: 'hood', ears: true, weapon: 'staff', orb: 0x7dff6a },
  orc:           { skin: 0x4e7a2e, body: 0x5b3a1e, hat: 'band', tusks: true, weapon: 'axe' },
  dark_knight:   { skin: 0x222222, body: 0x2c2c3a, hat: 'helmet', weapon: 'greatsword', eyes: 0xff3030, cape: 0x4a0d0d },
  skel_archer:   { weapon: 'bow', cape: 0x564452 },
  grave_guard:   { weapon: 'sword', shield: 0x837c68, cape: 0x493b39, hat: 'helmet' },
  root_caller:   { body: 0x4a6841, hat: 'antlers', weapon: 'staff', orb: 0xb4d891, robe: true, trim: 0x8cbd72 },
  skeleton:      { weapon: 'sword', eyes: 0x7dff7d },
};

// Boss ek görünümleri
export const BOSS_LOOKS = {
  5:  { skin: 0x76854b, body: 0x6b453a, cape: 0x713231, hat: 'crown', ears: true, weapon: 'mace', trim: 0xcf9862, plated: true, costume: 'plate' },
  10: { weapon: 'scythe', crown: true, eyes: 0x66ccff },
  30: { skin: 0x6e2c00, body: 0x4a2a12, hat: 'horns', weapon: 'axe', tusks: true },
  35: { wings: true, horns: true },
  40: { wings: true, horns: true },
};

export const NPC_LOOKS = {
  market: { body: 0x765488, cape: 0x51466f, hat: 'band', trim: 0xf1bd71 },
  boxes: { body: 0xa76a42, cape: 0x4e505d, hat: 'hood', weapon: 'hammer', trim: 0xf3c66f },
  spirits: { body: 0x65856f, cape: 0x4d4863, hat: 'wizard', weapon: 'staff', orb: 0xa7e4d4 },
  blacksmith: { skin: 0xe0ac69, body: 0x5d4037, hat: 'band', weapon: 'hammer', beard: 0x3e2723, apron: true },
  alchemist:  { skin: 0xf1c27d, body: 0x1a5276, hat: 'wizard', weapon: 'staff', orb: 0x58d68d, robe: true },
  master:     { skin: 0xf1c27d, body: 0x7e5109, hat: 'none', weapon: 'staff', orb: 0xfff3a0, robe: true, beard: 0xecf0f1 },
  neris:      { skin: 0xbf8e78, body: 0x543454, cape: 0x56334f, hat: 'hood', weapon: 'staff', orb: 0xe6ba7d, robe: true, trim: 0xc6a060 },
  company:    { skin: 0xca9e83, body: 0x466052, cape: 0x324a4a, hat: 'hood', weapon: 'bow', trim: 0xbb9a6e, costume: 'ranger' },
  herald:     { skin: 0xe0ac69, body: 0x922b21, hat: 'helmet', weapon: 'spear', cape: 0x1f3a93 },
};

const SKIN = 0xf1c27d;

// ── ana dağıtıcı ────────────────────────────────────────────
export function drawEntity(ctx, R, e, t) {
  if (e.shape === 'humanoid' && e.team !== 'enemy' && !e.isBoss) {
    drawPixelActor(ctx, R, e, t);
    const id = e.save?.activeSpirit || e.spirit;
    if (SPIRITS[id]) {
      const sp = R.toScreen(e.x + .87, e.z + .05, 1.05 + .12*Math.sin(t*4));
      const k = Math.max(1,Math.round(R.S/18)), x=Math.round(sp.x), y=Math.round(sp.y);
      ctx.fillStyle = '#292134';
      ctx.fillRect(x-3*k,y-2*k,6*k,4*k);
      ctx.fillStyle = SPIRITS[id].color;
      ctx.fillRect(x-2*k,y-k,4*k,2*k);
      if (id === 'moth' || id === 'emberling') {
        const wing = Math.sin(t*9) > 0 ? -2 : 0;
        ctx.fillRect(x-5*k,y+wing*k,2*k,2*k);
        ctx.fillRect(x+3*k,y+wing*k,2*k,2*k);
      } else if (id === 'geode') ctx.fillRect(x-2*k,y-3*k,3*k,2*k);
      else ctx.fillRect(x-k,y-4*k,2*k,6*k);
      ctx.fillStyle = '#fff4cf'; ctx.fillRect(x+k,y-k,k,k);
    }
    return;
  }
  const fn = SHAPES[e.shape] || SHAPES.humanoid;
  const p = R.toScreen(e.x, e.z, e.lift || 0);
  const k = R.S * (e.scale || 1);
  // gölge
  R.groundCircle(e.x, e.z, (e.radius || 0.5) * 1.15, 'rgba(0,0,0,0.38)');
  ctx.save();
  ctx.translate(p.x, p.y);
  const dir = Math.cos(e.facing || 0) >= 0 ? 1 : -1;
  ctx.scale(dir, 1);
  if (e.alpha != null) ctx.globalAlpha = e.alpha;
  fn(ctx, k, e, t);
  // vuruş parlaması
  ctx.restore();
  if (e.flash > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(1, e.flash * 4) * 0.55;
    ctx.translate(p.x, p.y);
    ctx.scale(dir, 1);
    fn(ctx, k, { ...e, _flash: true }, t);
    ctx.restore();
  }
}

function fill(ctx, e, col) { ctx.fillStyle = e._flash ? '#ffffff' : col; }

// ── İNSANSI ─────────────────────────────────────────────────
function humanoid(ctx, k, e, t) {
  const L = e.look || {};
  const hk = k * HEIGHT;
  const walk = e.moving ? Math.sin(e.walkPhase || 0) : 0;
  const bob = e.moving ? Math.abs(Math.cos(e.walkPhase || 0)) * 0.04 * hk : Math.sin(t * 2) * 0.012 * hk;
  const body = L.body ?? e.color ?? 0x888888;
  const skin = L.skin ?? SKIN;
  const skeleton = e.shape === 'skeleton';
  const bone = e.color ?? 0xe6e1cf;

  ctx.translate(0, -bob);
  const trim = L.trim ?? 0x897059;

  // pelerin (arkada)
  if (L.cape != null) {
    const wave = Math.sin(t * 4 + (e.walkPhase || 0)) * 0.05 * k;
    fill(ctx, e, shade(L.cape, -0.1));
    ctx.beginPath();
    ctx.moveTo(-0.2 * k, -1.25 * hk);
    ctx.lineTo(0.12 * k, -1.25 * hk);
    ctx.lineTo(-0.05 * k + wave, -0.3 * hk);
    ctx.lineTo(-0.42 * k + wave, -0.32 * hk);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = e._flash ? '#fff' : shade(L.cape, 0.28);
    ctx.lineWidth = k * 0.018;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-0.12 * k, -1.2 * hk);
    ctx.quadraticCurveTo(-0.24 * k, -0.85 * hk, (-0.25 + wave) * k, -0.32 * hk);
    ctx.stroke();
  }

  // bacaklar
  if (!L.robe) {
    const legCol = skeleton ? hex(bone) : shade(body, -0.45);
    for (const side of [-1, 1]) {
      const x = (side * 0.105 + walk * -side * 0.11) * k;
      fill(ctx, e, legCol);
      ctx.beginPath();
      ctx.ellipse(x, -0.42 * hk, 0.087 * k, 0.325 * hk, side * 0.04, 0, Math.PI * 2);
      ctx.fill();
      fill(ctx, e, shade(body, -0.5));
      ctx.beginPath();
      roundRectPath(ctx, x - .081 * k, -.3 * hk, .168 * k, .28 * hk, .045 * k);
      ctx.fill();
      fill(ctx, e, shade(trim, -0.32));
      ctx.fillRect(x - .069 * k, -.25 * hk, .135 * k, .023 * hk);
      fill(ctx, e, '#211b1b');
      ctx.beginPath();
      ctx.ellipse(x + .04 * k, -.032 * hk, .123 * k, .052 * hk, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // arka kol
  fill(ctx, e, skeleton ? hex(bone) : shade(body, -0.25));
  ctx.save();
  ctx.translate(-0.22 * k, -1.18 * hk);
  ctx.rotate(-walk * 0.4);
  ctx.fillRect(-0.06 * k, 0, 0.12 * k, 0.45 * hk);
  ctx.restore();

  // gövde
  if (skeleton) {
    fill(ctx, e, hex(bone));
    ctx.fillRect(-0.04 * k, -1.28 * hk, 0.08 * k, 0.62 * hk);
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(-0.2 * k, (-1.2 + i * 0.13) * hk, 0.4 * k, 0.05 * hk);
    }
    ctx.fillRect(-0.18 * k, -0.72 * hk, 0.36 * k, 0.08 * hk);
  } else {
    const g = ctx.createLinearGradient(-0.3 * k, 0, 0.3 * k, 0);
    g.addColorStop(0, shade(body, -0.25)); g.addColorStop(0.5, shade(body, 0.1)); g.addColorStop(1, shade(body, -0.35));
    ctx.fillStyle = e._flash ? '#fff' : g;
    ctx.beginPath();
    if (L.robe) {
      ctx.moveTo(-0.24 * k, -1.3 * hk);
      ctx.lineTo(0.24 * k, -1.3 * hk);
      ctx.lineTo(0.34 * k, 0);
      ctx.lineTo(-0.34 * k, 0);
    } else {
      roundRectPath(ctx, -0.26 * k, -1.32 * hk, 0.52 * k, 0.68 * hk, 0.1 * k);
    }
    ctx.closePath(); ctx.fill();
    if (L.trim != null) {
      fill(ctx, e, hex(L.trim));
      ctx.fillRect(-0.04 * k, -1.3 * hk, 0.08 * k, (L.robe ? 1.3 : 0.66) * hk);
    }
    drawCostume(ctx, k, hk, L, e, body, trim);
    if (L.apron) { fill(ctx, e, '#3e2723'); ctx.fillRect(-0.18 * k, -1.1 * hk, 0.36 * k, 0.6 * hk); }
    // kemer
    fill(ctx, e, shade(body, -0.55));
    ctx.fillRect(-0.27 * k, -0.78 * hk, 0.54 * k, 0.07 * hk);
    fill(ctx, e, shade(trim, 0.18));
    ctx.fillRect(0.03 * k, -0.785 * hk, 0.09 * k, 0.082 * hk);
    fill(ctx, e, shade(body, -0.65));
    ctx.fillRect(0.052 * k, -0.764 * hk, 0.045 * k, 0.034 * hk);
  }

  // kafa
  const hy = -1.52 * hk;
  const hr = 0.21 * k;
  if (skeleton) {
    fill(ctx, e, hex(bone));
    ctx.beginPath(); ctx.arc(0, hy, hr, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-0.1 * k, hy + 0.1 * k, 0.2 * k, 0.1 * k);
    ctx.fillStyle = L.eyes != null ? hex(L.eyes) : '#1a1a1a';
    ctx.fillRect(0.02 * k, hy - 0.05 * k, 0.07 * k, 0.07 * k);
    ctx.fillRect(0.12 * k, hy - 0.05 * k, 0.06 * k, 0.07 * k);
  } else {
    fill(ctx, e, hex(skin));
    ctx.beginPath(); ctx.arc(0, hy, hr, 0, Math.PI * 2); ctx.fill();
    if (L.ears) {
      ctx.beginPath(); ctx.moveTo(-0.15 * k, hy); ctx.lineTo(-0.38 * k, hy - 0.12 * k); ctx.lineTo(-0.12 * k, hy - 0.1 * k); ctx.fill();
    }
    // gözler
    ctx.fillStyle = shade(skin, -0.20);
    ctx.beginPath(); ctx.ellipse(0.08 * k, hy + 0.035 * k, 0.104 * k, 0.11 * k, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = L.eyes != null ? hex(L.eyes) : '#1b1b1b';
    ctx.fillRect(0.06 * k, hy - 0.04 * k, 0.05 * k, 0.06 * k);
    ctx.fillRect(0.14 * k, hy - 0.04 * k, 0.04 * k, 0.06 * k);
    if (L.tusks) { ctx.fillStyle = '#fffbe6'; ctx.fillRect(0.1 * k, hy + 0.08 * k, 0.03 * k, 0.07 * k); ctx.fillRect(0.16 * k, hy + 0.08 * k, 0.03 * k, 0.07 * k); }
    if (L.beard != null) {
      fill(ctx, e, hex(L.beard));
      ctx.beginPath(); ctx.moveTo(-0.05 * k, hy + 0.05 * k); ctx.lineTo(0.22 * k, hy + 0.05 * k); ctx.lineTo(0.08 * k, hy + 0.42 * k); ctx.closePath(); ctx.fill();
    }
    if (L.mask) { fill(ctx, e, '#111'); ctx.fillRect(0, hy + 0.02 * k, 0.22 * k, 0.12 * k); }
  }
  drawHat(ctx, k, hy, hr, L, e, t);

  // ön kol + silah
  const swing = e.attackAnim > 0 ? Math.sin((1 - e.attackAnim) * Math.PI) : 0;
  ctx.save();
  ctx.translate(0.2 * k, -1.18 * hk);
  ctx.rotate(-0.35 + walk * 0.35 - swing * 1.9 + (e.casting ? -1.2 : 0));
  fill(ctx, e, skeleton ? hex(bone) : shade(body, -0.1));
  ctx.beginPath();
  roundRectPath(ctx, -0.087 * k, -0.035 * hk, 0.17 * k, 0.43 * hk, 0.05 * k);
  ctx.fill();
  if (!skeleton) {
    fill(ctx, e, shade(trim, L.plated ? 0.12 : -0.29));
    ctx.beginPath();
    roundRectPath(ctx, -0.09 * k, 0.20 * hk, 0.18 * k, 0.16 * hk, 0.04 * k);
    ctx.fill();
    fill(ctx, e, shade(skin, -0.17));
    ctx.beginPath();
    ctx.ellipse(0.012 * k, 0.405 * hk, 0.066 * k, 0.066 * hk, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.translate(0, 0.45 * hk);
  drawWeapon(ctx, k, L.weapon, L, e);
  ctx.restore();

  // kalkan
  if (L.shield != null) {
    fill(ctx, e, hex(L.shield));
    ctx.beginPath();
    ctx.moveTo(0.18 * k, -1.2 * hk); ctx.lineTo(0.42 * k, -1.2 * hk);
    ctx.lineTo(0.42 * k, -0.85 * hk); ctx.lineTo(0.3 * k, -0.68 * hk); ctx.lineTo(0.18 * k, -0.85 * hk);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
    fill(ctx, e, shade(L.shield, -0.3)); ctx.fillRect(0.28 * k, -1.15 * hk, 0.04 * k, 0.4 * hk);
  }
}


function drawCostume(ctx, k, h, look, entity, body, trim) {
  const plate = look.plated || look.costume === 'plate';
  const outdoors = look.costume === 'ranger';
  if (look.robe) {
    ctx.strokeStyle = entity._flash ? '#fff' : shade(trim, -0.18);
    ctx.lineWidth = k * 0.018;
    ctx.beginPath();
    ctx.moveTo(-0.23 * k, -1.25 * h); ctx.lineTo(-0.28 * k, -0.2 * h);
    ctx.lineTo(0.27 * k, -0.2 * h); ctx.lineTo(0.22 * k, -1.26 * h);
    ctx.stroke();
  } else {
    for (const side of [-1, 1]) {
      const color = plate ? shade(trim, side > 0 ? 0.16 : -0.05) : shade(body, side > 0 ? 0.24 : 0.06);
      fill(ctx, entity, color);
      ctx.beginPath();
      ctx.moveTo(side * 0.10 * k, -1.31 * h);
      ctx.quadraticCurveTo(side * 0.34 * k, -1.42 * h, side * (plate ? 0.36 : 0.3) * k, -1.17 * h);
      ctx.lineTo(side * 0.16 * k, -1.12 * h);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = entity._flash ? '#fff' : shade(trim, -0.26); ctx.lineWidth = k * 0.018; ctx.stroke();
    }
  }
  ctx.strokeStyle = entity._flash ? '#fff' : shade(trim, -0.23);
  ctx.lineWidth = (outdoors ? 0.065 : 0.026) * k;
  ctx.beginPath(); ctx.moveTo(-0.19 * k, -1.25 * h);
  ctx.quadraticCurveTo(-0.07 * k, -1.10 * h, 0.18 * k, -0.8 * h); ctx.stroke();
  if (outdoors) {
    ctx.save();
    ctx.translate(-0.21 * k, -1.13 * h); ctx.rotate(-0.35);
    fill(ctx, entity, '#48402d');
    ctx.beginPath(); roundRectPath(ctx, -0.10 * k, -0.3 * h, 0.15 * k, 0.58 * h, 0.035 * k); ctx.fill();
    for (const dx of [-0.08, 0, 0.04]) {
      fill(ctx, entity, '#c1aa7c');
      ctx.fillRect(dx * k, -0.42 * h, 0.019 * k, 0.19 * h);
    }
    ctx.restore();
  }
}

function drawHat(ctx, k, hy, hr, L, e, t) {
  const hat = L.hat;
  if (!hat || hat === 'none') { if (L.crown) drawCrown(ctx, k, hy, hr, e); return; }
  const body = L.body ?? 0x888888;
  if (hat === 'band') {
    fill(ctx, e, '#8b1a1a'); ctx.fillRect(-hr, hy - 0.1 * k, hr * 2, 0.07 * k);
    fill(ctx, e, '#4a2f1a'); ctx.beginPath(); ctx.arc(0, hy - 0.05 * k, hr, Math.PI, 0); ctx.fill();
  } else if (hat === 'helmet' || hat === 'horns') {
    fill(ctx, e, '#8e9aa6');
    ctx.beginPath(); ctx.arc(0, hy, hr * 1.12, Math.PI * 1.05, Math.PI * 1.95 + 0.4); ctx.lineTo(-hr * 1.1, hy + 0.06 * k); ctx.fill();
    fill(ctx, e, '#5d6d7e'); ctx.fillRect(0.02 * k, hy - 0.03 * k, hr * 1.05, 0.04 * k);
    if (L.trim != null) { fill(ctx, e, hex(L.trim)); ctx.fillRect(-hr, hy - 0.12 * k, hr * 2.1, 0.035 * k); }
    if (hat === 'horns') {
      fill(ctx, e, '#efe6d0');
      ctx.beginPath(); ctx.moveTo(-0.12 * k, hy - 0.12 * k); ctx.quadraticCurveTo(-0.45 * k, hy - 0.2 * k, -0.35 * k, hy - 0.5 * k); ctx.lineTo(-0.05 * k, hy - 0.16 * k); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0.12 * k, hy - 0.12 * k); ctx.quadraticCurveTo(0.45 * k, hy - 0.2 * k, 0.35 * k, hy - 0.5 * k); ctx.lineTo(0.05 * k, hy - 0.16 * k); ctx.fill();
    }
  } else if (hat === 'wizard') {
    fill(ctx, e, shade(body, -0.15));
    ctx.beginPath(); ctx.ellipse(0, hy - 0.12 * k, hr * 1.7, hr * 0.38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-hr * 0.95, hy - 0.12 * k); ctx.lineTo(hr * 0.95, hy - 0.12 * k);
    ctx.quadraticCurveTo(0.05 * k, hy - 0.45 * k, -0.25 * k, hy - 0.75 * k + Math.sin(t * 2) * 0.03 * k); ctx.closePath(); ctx.fill();
    fill(ctx, e, '#f4d03f'); ctx.fillRect(-hr * 0.9, hy - 0.2 * k, hr * 1.8, 0.05 * k);
  } else if (hat === 'hood') {
    fill(ctx, e, shade(L.cape ?? body, -0.2));
    ctx.beginPath(); ctx.arc(-0.02 * k, hy - 0.01 * k, hr * 1.22, Math.PI * 0.55, Math.PI * 2.05); ctx.lineTo(0.16 * k, hy + 0.16 * k); ctx.closePath(); ctx.fill();
  } else if (hat === 'halo') {
    // halo aşağıda
  } else if (hat === 'crown') {
    drawCrown(ctx, k, hy, hr, e);
  } else if (hat === 'antlers') {
    ctx.strokeStyle = e._flash ? '#fff' : '#8d6e63'; ctx.lineWidth = 0.05 * k; ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 0.08 * k, hy - 0.16 * k); ctx.lineTo(s * 0.28 * k, hy - 0.5 * k);
      ctx.moveTo(s * 0.18 * k, hy - 0.32 * k); ctx.lineTo(s * 0.36 * k, hy - 0.34 * k);
      ctx.moveTo(s * 0.24 * k, hy - 0.42 * k); ctx.lineTo(s * 0.14 * k, hy - 0.56 * k); ctx.stroke();
    }
  }
  if (hat === 'halo' || L.halo) {
    ctx.strokeStyle = 'rgba(255,236,140,0.95)'; ctx.lineWidth = 0.045 * k;
    ctx.beginPath(); ctx.ellipse(0, hy - 0.34 * k + Math.sin(t * 3) * 0.02 * k, hr * 0.9, hr * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawCrown(ctx, k, hy, hr, e) {
  fill(ctx, e, '#f4d03f');
  ctx.beginPath();
  const y0 = hy - 0.12 * k;
  ctx.moveTo(-hr, y0); ctx.lineTo(-hr, y0 - 0.16 * k); ctx.lineTo(-hr * 0.5, y0 - 0.07 * k); ctx.lineTo(0, y0 - 0.2 * k);
  ctx.lineTo(hr * 0.5, y0 - 0.07 * k); ctx.lineTo(hr, y0 - 0.16 * k); ctx.lineTo(hr, y0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c0392b'; ctx.fillRect(-0.025 * k, y0 - 0.08 * k, 0.05 * k, 0.05 * k);
}

function drawWeapon(ctx, k, w, L, e) {
  const metal = e._flash ? '#fff' : L.edge != null ? hex(L.edge) : '#d5dbdb';
  const wood = e._flash ? '#fff' : '#6e4b2a';
  switch (w) {
    case 'sword':
      ctx.fillStyle = wood; ctx.fillRect(-0.03 * k, -0.04 * k, 0.06 * k, 0.12 * k);
      ctx.fillStyle = '#b7950b'; ctx.fillRect(-0.12 * k, 0.07 * k, 0.24 * k, 0.04 * k);
      ctx.fillStyle = metal; ctx.beginPath(); ctx.moveTo(-0.04 * k, 0.1 * k); ctx.lineTo(0.04 * k, 0.1 * k); ctx.lineTo(0, 0.75 * k); ctx.closePath(); ctx.fill();
      break;
    case 'greatsword':
      ctx.fillStyle = wood; ctx.fillRect(-0.035 * k, -0.08 * k, 0.07 * k, 0.18 * k);
      ctx.fillStyle = '#d4ac0d'; ctx.fillRect(-0.16 * k, 0.08 * k, 0.32 * k, 0.05 * k);
      ctx.fillStyle = metal; ctx.beginPath(); ctx.moveTo(-0.06 * k, 0.12 * k); ctx.lineTo(0.06 * k, 0.12 * k); ctx.lineTo(0.03 * k, 1.05 * k); ctx.lineTo(-0.03 * k, 1.05 * k); ctx.closePath(); ctx.fill();
      break;
    case 'axe':
      ctx.fillStyle = wood; ctx.fillRect(-0.03 * k, -0.05 * k, 0.06 * k, 0.85 * k);
      ctx.fillStyle = metal; ctx.beginPath(); ctx.moveTo(0.02 * k, 0.5 * k); ctx.quadraticCurveTo(0.4 * k, 0.55 * k, 0.32 * k, 0.88 * k); ctx.lineTo(0.02 * k, 0.75 * k); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-0.02 * k, 0.5 * k); ctx.quadraticCurveTo(-0.3 * k, 0.55 * k, -0.24 * k, 0.8 * k); ctx.lineTo(-0.02 * k, 0.72 * k); ctx.closePath(); ctx.fill();
      break;
    case 'club':
      ctx.fillStyle = wood; ctx.beginPath(); ctx.moveTo(-0.03 * k, 0); ctx.lineTo(0.03 * k, 0); ctx.lineTo(0.09 * k, 0.6 * k); ctx.lineTo(-0.09 * k, 0.6 * k); ctx.closePath(); ctx.fill();
      break;
    case 'hammer':
      ctx.fillStyle = wood; ctx.fillRect(-0.03 * k, -0.05 * k, 0.06 * k, 0.6 * k);
      ctx.fillStyle = '#7f8c8d'; ctx.fillRect(-0.14 * k, 0.45 * k, 0.28 * k, 0.16 * k);
      break;
    case 'mace':
      ctx.fillStyle = wood; ctx.fillRect(-0.03 * k, -0.05 * k, 0.06 * k, 0.5 * k);
      ctx.fillStyle = '#f4d03f'; ctx.beginPath(); ctx.arc(0, 0.55 * k, 0.11 * k, 0, Math.PI * 2); ctx.fill();
      break;
    case 'dagger':
      ctx.fillStyle = wood; ctx.fillRect(-0.025 * k, -0.02 * k, 0.05 * k, 0.1 * k);
      ctx.fillStyle = metal; ctx.beginPath(); ctx.moveTo(-0.035 * k, 0.08 * k); ctx.lineTo(0.035 * k, 0.08 * k); ctx.lineTo(0, 0.42 * k); ctx.closePath(); ctx.fill();
      break;
    case 'spear':
      ctx.fillStyle = wood; ctx.fillRect(-0.025 * k, -0.5 * k, 0.05 * k, 1.5 * k);
      ctx.fillStyle = metal; ctx.beginPath(); ctx.moveTo(-0.06 * k, 1.0 * k); ctx.lineTo(0.06 * k, 1.0 * k); ctx.lineTo(0, 1.25 * k); ctx.closePath(); ctx.fill();
      break;
    case 'scythe':
      ctx.fillStyle = e._flash ? '#fff' : '#3b2a20'; ctx.fillRect(-0.025 * k, -0.4 * k, 0.05 * k, 1.35 * k);
      ctx.fillStyle = metal; ctx.beginPath(); ctx.moveTo(0, 0.92 * k); ctx.quadraticCurveTo(0.55 * k, 0.85 * k, 0.6 * k, 0.55 * k); ctx.quadraticCurveTo(0.4 * k, 0.8 * k, 0, 0.82 * k); ctx.closePath(); ctx.fill();
      break;
    case 'staff': {
      ctx.fillStyle = wood; ctx.fillRect(-0.03 * k, -0.6 * k, 0.06 * k, 1.35 * k);
      const orb = L.orb ?? 0x6ab8ff;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, -0.68 * k, 0, 0, -0.68 * k, 0.3 * k);
      g.addColorStop(0, rgba(orb, 0.9)); g.addColorStop(1, rgba(orb, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -0.68 * k, 0.3 * k, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = e._flash ? '#fff' : hex(orb); ctx.beginPath(); ctx.arc(0, -0.68 * k, 0.1 * k, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'bow':
      ctx.strokeStyle = wood; ctx.lineWidth = 0.06 * k;
      ctx.beginPath(); ctx.arc(0.05 * k, 0.15 * k, 0.45 * k, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
      ctx.strokeStyle = 'rgba(240,240,220,0.8)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0.05 * k + Math.cos(-Math.PI * 0.45) * 0.45 * k, 0.15 * k + Math.sin(-Math.PI * 0.45) * 0.45 * k);
      ctx.lineTo(0.05 * k + Math.cos(Math.PI * 0.45) * 0.45 * k, 0.15 * k + Math.sin(Math.PI * 0.45) * 0.45 * k); ctx.stroke();
      break;
    default: break;
  }
}

// ── BALÇIK ──────────────────────────────────────────────────
function blob(ctx, k, e, t) {
  const hk = k * HEIGHT;
  const s = Math.sin(t * 6 + (e.id || 0));
  const w = 0.55 * k * (1 + 0.08 * s), h = 0.62 * hk * (1 - 0.08 * s);
  const col = e.color ?? 0x62d26f;
  const g = ctx.createRadialGradient(-0.15 * k, -h * 0.7, 0.05 * k, 0, -h * 0.4, w * 1.2);
  g.addColorStop(0, shade(col, 0.45)); g.addColorStop(0.6, hex(col)); g.addColorStop(1, shade(col, -0.45));
  ctx.fillStyle = e._flash ? '#fff' : g;
  ctx.globalAlpha *= 0.92;
  ctx.beginPath();
  ctx.moveTo(-w, 0);
  ctx.bezierCurveTo(-w, -h * 1.1, w, -h * 1.1, w, 0);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha /= 0.92;
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(-0.2 * k, -h * 0.7, 0.08 * k, 0.05 * k, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(0.12 * k, -h * 0.5, 0.06 * k, 0, Math.PI * 2); ctx.arc(0.3 * k, -h * 0.5, 0.05 * k, 0, Math.PI * 2); ctx.fill();
}

// ── DÖRT AYAKLI (kurt / ejder) ──────────────────────────────
function quad(ctx, k, e, t) {
  const hk = k * HEIGHT;
  const L = e.look || {};
  const col = e.color ?? 0x5d6d7e;
  const ph = e.walkPhase || 0;
  const mv = e.moving ? 1 : 0;
  // kanatlar (arkada)
  if (L.wings) {
    const flap = Math.sin(t * 5) * 0.25;
    fill(ctx, e, shade(col, -0.3));
    for (const s of [-0.2, 0.15]) {
      ctx.beginPath();
      ctx.moveTo(s * k, -0.75 * hk);
      ctx.lineTo((s - 0.6) * k, (-1.7 - flap) * hk);
      ctx.lineTo((s - 0.2) * k, (-1.5 - flap) * hk);
      ctx.lineTo((s + 0.2) * k, (-1.75 - flap) * hk);
      ctx.lineTo((s + 0.35) * k, -0.8 * hk);
      ctx.closePath(); ctx.fill();
    }
  }
  // kuyruk
  fill(ctx, e, shade(col, -0.2));
  ctx.beginPath(); ctx.moveTo(-0.45 * k, -0.6 * hk);
  ctx.quadraticCurveTo(-0.85 * k, (-0.7 + Math.sin(t * 5) * 0.12) * hk, -0.95 * k, -0.95 * hk);
  ctx.lineTo(-0.4 * k, -0.7 * hk); ctx.fill();
  // bacaklar
  fill(ctx, e, shade(col, -0.35));
  const legs = [[-0.32, 0], [-0.18, Math.PI], [0.22, Math.PI], [0.36, 0]];
  for (const [lx, o] of legs) {
    const sw = Math.sin(ph + o) * 0.1 * k * mv;
    ctx.fillRect(lx * k + sw, -0.5 * hk, 0.1 * k, 0.5 * hk);
  }
  // gövde
  const g = ctx.createLinearGradient(0, -0.95 * hk, 0, -0.35 * hk);
  g.addColorStop(0, shade(col, 0.15)); g.addColorStop(1, shade(col, -0.35));
  ctx.fillStyle = e._flash ? '#fff' : g;
  ctx.beginPath(); ctx.ellipse(0, -0.65 * hk, 0.55 * k, 0.27 * hk, 0, 0, Math.PI * 2); ctx.fill();
  // kafa
  fill(ctx, e, hex(col));
  ctx.beginPath(); ctx.ellipse(0.55 * k, -0.88 * hk, 0.2 * k, 0.17 * hk, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0.6 * k, -0.92 * hk); ctx.lineTo(0.92 * k, -0.82 * hk); ctx.lineTo(0.62 * k, -0.74 * hk); ctx.fill();
  // kulak / boynuz
  if (L.horns) {
    fill(ctx, e, '#efe6d0');
    ctx.beginPath(); ctx.moveTo(0.45 * k, -1.0 * hk); ctx.lineTo(0.25 * k, -1.3 * hk); ctx.lineTo(0.55 * k, -1.02 * hk); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(0.45 * k, -1.0 * hk); ctx.lineTo(0.48 * k, -1.18 * hk); ctx.lineTo(0.58 * k, -1.02 * hk); ctx.fill();
  }
  ctx.fillStyle = e.isBoss ? '#ffcc00' : '#ffeb3b';
  ctx.fillRect(0.6 * k, -0.94 * hk, 0.05 * k, 0.04 * hk);
}

// ── ÖRÜMCEK ─────────────────────────────────────────────────
function spider(ctx, k, e, t) {
  const hk = k * HEIGHT;
  const col = e.color ?? 0x4a235a;
  const ph = e.walkPhase || 0;
  ctx.strokeStyle = e._flash ? '#fff' : shade(col, -0.4);
  ctx.lineWidth = 0.06 * k; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    for (const s of [-1, 1]) {
      const bx = (i - 1.5) * 0.14 * k;
      const sw = Math.sin(ph + i + (s > 0 ? Math.PI : 0)) * 0.06 * k * (e.moving ? 1 : 0.2);
      ctx.beginPath();
      ctx.moveTo(bx, -0.4 * hk);
      ctx.lineTo(bx + s * 0.1 * k + sw, -0.75 * hk);
      ctx.lineTo(bx + s * 0.45 * k + sw, 0);
      ctx.stroke();
    }
  }
  fill(ctx, e, shade(col, -0.1));
  ctx.beginPath(); ctx.ellipse(-0.25 * k, -0.5 * hk, 0.38 * k, 0.3 * hk, 0, 0, Math.PI * 2); ctx.fill();
  fill(ctx, e, '#c0392b');
  ctx.beginPath(); ctx.moveTo(-0.3 * k, -0.68 * hk); ctx.lineTo(-0.2 * k, -0.5 * hk); ctx.lineTo(-0.3 * k, -0.35 * hk); ctx.lineTo(-0.4 * k, -0.5 * hk); ctx.fill();
  fill(ctx, e, hex(col));
  ctx.beginPath(); ctx.ellipse(0.2 * k, -0.45 * hk, 0.2 * k, 0.18 * hk, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff3b3b';
  for (const [x, y] of [[0.28, -0.5], [0.34, -0.47], [0.24, -0.45]]) { ctx.beginPath(); ctx.arc(x * k, y * hk, 0.03 * k, 0, Math.PI * 2); ctx.fill(); }
}

// ── İFRİT ───────────────────────────────────────────────────
function imp(ctx, k, e, t) {
  const hk = k * HEIGHT;
  const col = e.color ?? 0xe74c3c;
  const fly = (0.35 + Math.sin(t * 4 + (e.id || 0)) * 0.08) * hk;
  ctx.translate(0, -fly);
  // alev kuyruğu
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, -0.5 * hk, 0, 0, -0.5 * hk, 0.7 * k);
  g.addColorStop(0, 'rgba(255,170,40,0.55)'); g.addColorStop(1, 'rgba(255,60,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -0.5 * hk, 0.7 * k, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // kanatlar
  const flap = Math.sin(t * 12) * 0.2;
  fill(ctx, e, shade(col, -0.45));
  ctx.beginPath(); ctx.moveTo(-0.1 * k, -0.75 * hk); ctx.lineTo(-0.55 * k, (-1.15 - flap) * hk); ctx.lineTo(-0.4 * k, -0.7 * hk); ctx.lineTo(-0.2 * k, -0.6 * hk); ctx.fill();
  // gövde
  fill(ctx, e, hex(col));
  ctx.beginPath(); ctx.ellipse(0, -0.55 * hk, 0.22 * k, 0.3 * hk, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0.05 * k, -0.95 * hk, 0.18 * k, 0, Math.PI * 2); ctx.fill();
  fill(ctx, e, '#2c1a10');
  ctx.beginPath(); ctx.moveTo(-0.05 * k, -1.08 * hk); ctx.lineTo(-0.12 * k, -1.3 * hk); ctx.lineTo(0.02 * k, -1.1 * hk); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0.12 * k, -1.08 * hk); ctx.lineTo(0.2 * k, -1.3 * hk); ctx.lineTo(0.18 * k, -1.06 * hk); ctx.fill();
  ctx.fillStyle = '#ffeb3b'; ctx.fillRect(0.1 * k, -0.98 * hk, 0.05 * k, 0.04 * hk); ctx.fillRect(0.17 * k, -0.98 * hk, 0.04 * k, 0.04 * hk);
}

// ── GOLEM ───────────────────────────────────────────────────
function golem(ctx, k, e, t) {
  const hk = k * HEIGHT;
  const col = e.color ?? 0x7f8c8d;
  const walk = e.moving ? Math.sin(e.walkPhase || 0) : 0;
  const swing = e.attackAnim > 0 ? Math.sin((1 - e.attackAnim) * Math.PI) : 0;
  const glow = e.enemyId === 'magma_golem' || e.isBoss && col === 0x7f8c8d ? null : null;
  fill(ctx, e, shade(col, -0.35));
  ctx.fillRect(-0.32 * k + walk * 0.08 * k, -0.55 * hk, 0.24 * k, 0.55 * hk);
  ctx.fillRect(0.08 * k - walk * 0.08 * k, -0.55 * hk, 0.24 * k, 0.55 * hk);
  // gövde
  const g = ctx.createLinearGradient(-0.5 * k, 0, 0.5 * k, 0);
  g.addColorStop(0, shade(col, -0.3)); g.addColorStop(0.5, shade(col, 0.1)); g.addColorStop(1, shade(col, -0.4));
  ctx.fillStyle = e._flash ? '#fff' : g;
  ctx.beginPath(); roundRectPath(ctx, -0.48 * k, -1.45 * hk, 0.96 * k, 0.95 * hk, 0.18 * k); ctx.fill();
  // çatlaklar
  if (e.enemyId === 'magma_golem' || (e.isBoss && e.floor === 20)) {
    ctx.strokeStyle = e.enemyId === 'magma_golem' ? '#ff8c1a' : '#7fdbff'; ctx.lineWidth = 0.04 * k;
    ctx.beginPath(); ctx.moveTo(-0.2 * k, -1.3 * hk); ctx.lineTo(0, -1.0 * hk); ctx.lineTo(-0.1 * k, -0.7 * hk);
    ctx.moveTo(0.2 * k, -1.2 * hk); ctx.lineTo(0.1 * k, -0.9 * hk); ctx.stroke();
  }
  // kafa
  fill(ctx, e, shade(col, 0.05));
  ctx.beginPath(); roundRectPath(ctx, -0.16 * k, -1.75 * hk, 0.36 * k, 0.32 * hk, 0.08 * k); ctx.fill();
  ctx.fillStyle = e.enemyId === 'yeti' ? '#1a5276' : '#ffb347';
  ctx.fillRect(0.06 * k, -1.65 * hk, 0.06 * k, 0.05 * hk); ctx.fillRect(0.14 * k, -1.65 * hk, 0.05 * k, 0.05 * hk);
  // kollar
  fill(ctx, e, shade(col, -0.15));
  ctx.save(); ctx.translate(0.42 * k, -1.35 * hk); ctx.rotate(-0.2 - swing * 1.6 + walk * 0.2);
  ctx.beginPath(); roundRectPath(ctx, -0.12 * k, 0, 0.26 * k, 0.85 * hk, 0.1 * k); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.translate(-0.42 * k, -1.35 * hk); ctx.rotate(0.15 - walk * 0.2);
  ctx.beginPath(); roundRectPath(ctx, -0.14 * k, 0, 0.26 * k, 0.8 * hk, 0.1 * k); ctx.fill();
  ctx.restore();
}

// ── HAYALET ─────────────────────────────────────────────────
function wraith(ctx, k, e, t) {
  const hk = k * HEIGHT;
  const col = e.color ?? 0x9be7ff;
  const fly = (0.25 + Math.sin(t * 3 + (e.id || 0)) * 0.08) * hk;
  ctx.translate(0, -fly);
  const g = ctx.createLinearGradient(0, -1.6 * hk, 0, 0);
  g.addColorStop(0, shade(col, -0.1)); g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = e._flash ? '#fff' : g;
  ctx.beginPath();
  ctx.moveTo(-0.3 * k, -1.3 * hk);
  ctx.quadraticCurveTo(0, -1.85 * hk, 0.3 * k, -1.3 * hk);
  for (let i = 0; i <= 6; i++) {
    const x = 0.36 * k - (i / 6) * 0.72 * k;
    const y = (i % 2 ? -0.1 : 0.05) * hk + Math.sin(t * 6 + i) * 0.05 * hk;
    ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0b0f1a';
  ctx.beginPath(); ctx.ellipse(0.06 * k, -1.42 * hk, 0.16 * k, 0.15 * hk, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = hex(col);
  ctx.beginPath(); ctx.arc(0.05 * k, -1.44 * hk, 0.035 * k, 0, Math.PI * 2); ctx.arc(0.15 * k, -1.44 * hk, 0.03 * k, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // kollar
  fill(ctx, e, rgba(col, 0.7));
  ctx.beginPath(); ctx.moveTo(0.2 * k, -1.15 * hk); ctx.lineTo(0.55 * k, -0.9 * hk + Math.sin(t * 4) * 0.05 * hk); ctx.lineTo(0.2 * k, -0.95 * hk); ctx.fill();
}

// ── PORTAL ──────────────────────────────────────────────────
export function drawPortal(ctx, R, x, z, active, t, color = '#9be7ff') {
  const p = R.toScreen(x, z, 0);
  const k = R.S;
  ctx.save();
  // taban
  R.groundCircle(x, z, 1.7, 'rgba(20,20,30,0.7)', active ? color : 'rgba(120,120,140,0.5)', 3);
  // kemer
  ctx.translate(p.x, p.y);
  ctx.fillStyle = '#3a3a48';
  ctx.fillRect(-1.5 * k, -2.6 * k * HEIGHT, 0.35 * k, 2.6 * k * HEIGHT);
  ctx.fillRect(1.15 * k, -2.6 * k * HEIGHT, 0.35 * k, 2.6 * k * HEIGHT);
  ctx.beginPath(); ctx.arc(0, -2.6 * k * HEIGHT, 1.5 * k, Math.PI, 0); ctx.lineTo(1.15 * k, -2.6 * k * HEIGHT); ctx.arc(0, -2.6 * k * HEIGHT, 1.15 * k, 0, Math.PI, true); ctx.closePath(); ctx.fill();
  if (active) {
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, -1.8 * k * HEIGHT, 0.1 * k, 0, -1.8 * k * HEIGHT, 1.4 * k);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.35, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, -1.6 * k * HEIGHT, 1.12 * k, 1.6 * k * HEIGHT + Math.sin(t * 3) * 3, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 6; i++) {
      const a = t * 2 + i;
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(Math.cos(a) * 0.8 * k, -1.6 * k * HEIGHT + Math.sin(a * 1.3) * 1.2 * k * HEIGHT, 2, 2);
    }
  } else {
    ctx.fillStyle = 'rgba(10,10,16,0.85)';
    ctx.beginPath(); ctx.ellipse(0, -1.6 * k * HEIGHT, 1.1 * k, 1.55 * k * HEIGHT, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
}

export function lookForEnemy(id) { return ENEMY_LOOKS[id] || {}; }

const SHAPES = { humanoid, skeleton: humanoid, blob, quad, spider, imp, golem, wraith };
