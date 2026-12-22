import { SPIRITS } from '../data/economy.js';
import { drawPixelActor } from './PixelActors.js';
// ─────────────────────────────────────────────────────────────
//  MODELLER — karakter ve yaratık görünümleri (asset gerektirmez)
//  Her şekil: draw(ctx, renderer, entity, time)
//  Görünüm verileri (renk, şapka, silah) aşağıdaki tablolarda.
//  Pikseller PixelActors.js ve PixelEnemies.js içinde çizilir.
// ─────────────────────────────────────────────────────────────
import { drawPixelEnemy } from './PixelEnemies.js';

// Sınıf görünümleri
export const CLASS_LOOKS = {
  novice:       { body: 0x3f86b8, hair: 0x9a5228, pants: 0x5b4a6e, weapon: 'sword', trim: 0xf2dfae },
  warrior:      { body: 0xa93226, hat: 'helmet', weapon: 'sword', shield: 0x95a5a6, cape: 0x641e16, trim: 0xc29663, costume: 'plate' },
  mage:         { body: 0x2e5cb8, hat: 'wizard', weapon: 'staff', orb: 0x6ab8ff, robe: true, trim: 0x91aed8 },
  archer:       { body: 0x5a8a3c, hat: 'hood', weapon: 'bow', cape: 0x3f5236, trim: 0xbaa47a, costume: 'ranger' },
  cleric:       { body: 0xf3eac2, hat: 'halo', weapon: 'mace', robe: true, trim: 0xd4ac0d },
  paladin:      { body: 0xdfe6ee, hat: 'helmet', weapon: 'greatsword', shield: 0xf4d03f, cape: 0x1f3a93, trim: 0xf4d03f },
  berserker:    { body: 0x7b241c, hat: 'horns', weapon: 'axe', cape: 0x3b2a20 },
  elementalist: { body: 0xb03a2e, hat: 'wizard', weapon: 'staff', orb: 0xff8c1a, robe: true, trim: 0xf5b041 },
  necromancer:  { body: 0x5b3a80, hat: 'hood', weapon: 'scythe', robe: true, eyes: 0x7dff7d },
  ranger:       { body: 0x3f8a68, hat: 'hood', weapon: 'bow', cape: 0x2f7a6a, trim: 0xb89b65, costume: 'ranger' },
  assassin:     { body: 0x3d4a66, hat: 'hood', weapon: 'dagger', mask: true, eyes: 0xff5555, cape: 0x3a3352 },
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
  goblin:        { skin: 0x8fc24c, body: 0xb8703a, pants: 0x6f5a8a, hat: 'none', ears: true, weapon: 'club' },
  goblin_shaman: { skin: 0x54b58c, body: 0x8a5fa8, cape: 0x7a4a94, hat: 'hood', ears: true, weapon: 'staff', orb: 0x7dff6a },
  orc:           { skin: 0x6fa83e, body: 0xa8503a, pants: 0x6b4a3a, hat: 'band', tusks: true, weapon: 'axe' },
  dark_knight:   { skin: 0x4a4256, body: 0x4a4a68, hat: 'helmet', weapon: 'greatsword', eyes: 0xff3030, cape: 0x4a0d0d },
  skel_archer:   { weapon: 'bow', cape: 0x8a5a7a },
  grave_guard:   { weapon: 'sword', shield: 0x837c68, cape: 0x7a4a4a, hat: 'helmet' },
  root_caller:   { body: 0x4a6841, hat: 'antlers', weapon: 'staff', orb: 0xb4d891, robe: true, trim: 0x8cbd72 },
  skeleton:      { weapon: 'sword', eyes: 0x7dff7d },
};

// Boss ek görünümleri
export const BOSS_LOOKS = {
  5:  { skin: 0x86b84a, body: 0x9a5a3c, cape: 0xb03a3a, hat: 'crown', ears: true, weapon: 'mace', trim: 0xcf9862, plated: true, costume: 'plate' },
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
      const k = 1, x=Math.round(sp.x), y=Math.round(sp.y);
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

export function lookForEnemy(id) { return ENEMY_LOOKS[id] || {}; }

