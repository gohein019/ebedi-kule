import { SPIRITS } from '../data/economy.js';
import { drawPixelActor } from './PixelActors.js';
// ─────────────────────────────────────────────────────────────
//  MODELLER — prosedürel vektör karakterler (asset gerektirmez)
//  Her şekil: draw(ctx, renderer, entity, time)
//  Görünüm verileri (renk, şapka, silah) aşağıdaki tablolarda.
//  Gerçek sprite/3D modele geçerken sadece bu dosya değişir.
// ─────────────────────────────────────────────────────────────
import { HEIGHT } from '../core/Renderer.js';
import { drawPixelEnemy } from './PixelEnemies.js';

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
  drawPixelEnemy(ctx, R, e, t);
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

export function lookForEnemy(id) { return ENEMY_LOOKS[id] || {}; }

