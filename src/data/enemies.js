// ─────────────────────────────────────────────────────────────
//  DÜŞMANLAR & BOSSLAR
//  shape: mesh fabrikasında (world/Models.js) karşılığı olan şekil
// ─────────────────────────────────────────────────────────────

import { BALANCE } from './balance.js';
export const ENEMIES = {
  // Tozlu Mahzenler
  slime:        { name: 'Balçık',         shape: 'blob',     color: 0x62d26f, scale: 0.8, hp: 32, atk: 5,  def: 0, spd: 3.2, range: 1.6, rate: 1.0, xp: 1.0, gold: 1 },
  goblin:       { name: 'Goblin',         shape: 'humanoid', color: 0x7da64a, scale: 0.75, hp: 40, atk: 7, def: 1, spd: 4.4, range: 1.8, rate: 1.2, xp: 1.2, gold: 2 },
  skel_archer:  { name: 'İskelet Okçu',   shape: 'skeleton', color: 0xe6e1cf, scale: 0.9, hp: 30, atk: 6,  def: 1, spd: 3.6, range: 9,   rate: 0.8, xp: 1.3, gold: 2, projectile: true, projColor: 0xdcd3b0 },
  // Zümrüt Seralar
  wolf:         { name: 'Gölge Kurdu',    shape: 'quad',     color: 0x5d6d7e, scale: 0.9, hp: 45, atk: 8,  def: 1, spd: 5.6, range: 1.8, rate: 1.3, xp: 1.3, gold: 2 },
  spider:       { name: 'Dev Örümcek',    shape: 'spider',   color: 0x4a235a, scale: 0.9, hp: 50, atk: 7,  def: 2, spd: 4.6, range: 1.8, rate: 1.1, xp: 1.4, gold: 2 },
  goblin_shaman:{ name: 'Goblin Şaman',   shape: 'humanoid', color: 0x3f8f6f, scale: 0.8, hp: 35, atk: 8,  def: 1, spd: 3.6, range: 9,   rate: 0.7, xp: 1.5, gold: 3, projectile: true, projColor: 0x7dff6a },
  grave_guard:  { name: 'Mezar Nöbetçisi', shape: 'skeleton', color: 0xb5a590, scale: 1.06, hp: 54, atk: 6, def: 7, spd: 2.6, range: 2.1, rate: .62, xp: 1.4, gold: 2, tactic: 'guard' },
  root_caller:  { name: 'Kök Dokuyucu', shape: 'humanoid', color: 0x769469, scale: .94, hp: 39, atk: 7, def: 2, spd: 3, range: 7.5, rate: .7, xp: 1.5, gold: 3, tactic: 'heal', projectile: true, projColor: 0x9bdd74 },
  sporepod:     { name: 'Spor Kesesi', shape: 'blob', color: 0x93aa55, scale: .96, hp: 44, atk: 6, def: 1, spd: 3.1, range: 2, rate: .78, xp: 1.2, gold: 2, tactic: 'spore' },
  // Kor Dökümhanesi
  orc:          { name: 'Ork Yağmacı',    shape: 'humanoid', color: 0x4e7a2e, scale: 1.1, hp: 80, atk: 11, def: 3, spd: 4.0, range: 2.2, rate: 0.9, xp: 1.7, gold: 3 },
  imp:          { name: 'Ateş İfriti',    shape: 'imp',      color: 0xe74c3c, scale: 0.7, hp: 38, atk: 9,  def: 1, spd: 5.0, range: 8.5, rate: 0.9, xp: 1.5, gold: 3, projectile: true, projColor: 0xff7a1a },
  magma_golem:  { name: 'Magma Golemi',   shape: 'golem',    color: 0x7b2d12, scale: 1.1, hp: 120,atk: 13, def: 5, spd: 2.8, range: 2.4, rate: 0.7, xp: 2.0, gold: 4 },
  // Buzul Gözlemevi
  wraith:       { name: 'Buz Hayaleti',   shape: 'wraith',   color: 0x9be7ff, scale: 1.0, hp: 60, atk: 11, def: 2, spd: 4.8, range: 9,   rate: 0.8, xp: 1.8, gold: 3, projectile: true, projColor: 0xbff4ff },
  dark_knight:  { name: 'Kara Şövalye',   shape: 'humanoid', color: 0x2c2c3a, scale: 1.15,hp: 110,atk: 14, def: 6, spd: 4.0, range: 2.4, rate: 0.9, xp: 2.1, gold: 4 },
  yeti:         { name: 'Yeti',           shape: 'golem',    color: 0xdfe9f0, scale: 1.2, hp: 130,atk: 15, def: 4, spd: 3.6, range: 2.4, rate: 0.8, xp: 2.2, gold: 4 },
  // Yıldız Katları (41+)
  void_spawn:   { name: 'Boşluk Yavrusu', shape: 'blob',     color: 0x3d1d6b, scale: 1.0, hp: 90, atk: 14, def: 4, spd: 4.6, range: 1.8, rate: 1.2, xp: 2.0, gold: 4 },
  star_mage:    { name: 'Yıldız Kâhini',  shape: 'wraith',   color: 0x5dade2, scale: 1.0, hp: 70, atk: 15, def: 3, spd: 4.0, range: 10,  rate: 0.8, xp: 2.1, gold: 5, projectile: true, projColor: 0x9ad0ff },

  astral_hound: { name: 'Yıldız Tazısı', shape: 'quad', color: 0x7e79b5, scale: 1.25, hp: 72, atk: 13, def: 4, spd: 6.25, range: 1.9, rate: 1, xp: 1.7, gold: 4 },
  moon_husk:    { name: 'Ay Kabuklusu', shape: 'golem', color: 0x8f9db3, scale: 1.05, hp: 105, atk: 14, def: 8, spd: 3.1, range: 2.1, rate: .67, xp: 1.8, gold: 5, tactic: 'guard' },
  mirror_wraith:{ name: 'Ayna Hortlağı', shape: 'wraith', color: 0x76a6b9, scale: .86, hp: 61, atk: 11, def: 3, spd: 5, range: 8, rate: .75, xp: 1.6, gold: 4, projectile: true, projColor: 0x78e1e7 },
  // Çağrılan müttefikler (oyuncu tarafı)
  skeleton:     { name: 'İskelet Asker',  shape: 'skeleton', color: 0xc8ffc8, scale: 0.85, hp: 1, atk: 0.6, def: 0, spd: 5.0, range: 2.0, rate: 1.1, xp: 0, gold: 0 },
  ally_wolf:    { name: 'Kurt Yoldaş',    shape: 'quad',     color: 0xb0b0b0, scale: 1.2, hp: 1, atk: 0.9, def: 0, spd: 6.5, range: 2.0, rate: 1.4, xp: 0, gold: 0 },
};

/**
 * Boss saldırı kalıpları (BossAI.js içinde yürütülür):
 *  slam    : oyuncunun bulunduğu yere işaretli dairesel darbe
 *  nova    : boss etrafında genişleyen halka
 *  barrage : her yöne mermi yağmuru
 *  summon  : yardımcı çağırma
 *  charge  : oyuncuya doğru hücum
 */
export const bossTier = floor => Math.min(BALANCE.boss.maxTier, Math.max(1, Math.ceil(floor / BALANCE.boss.tierSpan)));
export const TIER_PATTERNS = ['relay', 'crownbreak', 'spiral', 'horizon'];
export const BOSSES = {
  5:  { name: 'Grimgor', title: 'Goblin Kral',          shape: 'humanoid', color: 0x6b8e23, scale: 2.0, hp: 18, atk: 1.5, patterns: ['chain', 'summon', 'chain'], summon: 'goblin' },
  10: { name: 'Mort\'Vael', title: 'Kemik Lordu',       shape: 'skeleton', color: 0xd9d4c0, scale: 2.2, hp: 20, atk: 1.6, patterns: ['bells', 'barrage', 'summon', 'chain'], summon: 'skel_archer' },
  15: { name: 'Arachna', title: 'Örümcek Kraliçe',      shape: 'spider',   color: 0x5b2c6f, scale: 2.4, hp: 22, atk: 1.6, patterns: ['web', 'summon', 'web', 'charge'], summon: 'spider' },
  20: { name: 'Gorath', title: 'Kadim Taş Golem',       shape: 'golem',    color: 0x7f8c8d, scale: 2.4, hp: 26, atk: 1.8, patterns: ['fault', 'nova', 'fault'] },
  25: { name: 'Ignaroth', title: 'Ateş Elementali',     shape: 'imp',      color: 0xff5500, scale: 2.4, hp: 26, atk: 1.8, patterns: ['embers', 'summon', 'barrage'], summon: 'imp' },
  30: { name: 'Asterion', title: 'Labirentin Minotoru', shape: 'humanoid', color: 0x6e2c00, scale: 2.6, hp: 30, atk: 2.0, patterns: ['charge', 'fault', 'charge'] },
  35: { name: 'Frostfang', title: 'Buz Ejderi Yavrusu', shape: 'quad',     color: 0x85c1e9, scale: 2.8, hp: 32, atk: 2.0, patterns: ['ice', 'charge', 'ice'] },
  40: { name: 'Valdrak', title: 'Kule Bekçisi Kadim Ejder', shape: 'quad', color: 0x922b21, scale: 3.4, hp: 40, atk: 2.2, patterns: ['wings', 'embers', 'barrage', 'wings', 'summon'], summon: 'dark_knight' },
};

/** 40'tan sonrası için prosedürel boss üretir (geliştirmeye açık). */
const ASTRAL_BOSSES = [
  { name: 'Arven', title: 'Geçidin Terazisi', shape: 'golem', color: 0x9b87ed, scale: 2.4, hp: 28, atk: 1.9, patterns: ['fault', 'bells', 'charge'] },
  { name: 'Veyr', title: 'Sönmüş Yıldızın Çobanı', shape: 'wraith', color: 0xe2a5ff, scale: 2.7, hp: 34, atk: 2, patterns: ['bells', 'eclipse', 'summon', 'barrage'], summon: 'astral_hound' },
  { name: 'Merel', title: 'Ayna Nöbetçisi', shape: 'skeleton', color: 0x9de2e5, scale: 2.4, hp: 29, atk: 1.95, patterns: ['ice', 'chain', 'web'] },
  { name: 'Osera', title: 'Ayın Kırık Yüzü', shape: 'quad', color: 0xa0b6f1, scale: 3, hp: 37, atk: 2.1, patterns: ['eclipse', 'wings', 'ice', 'fault'] },
];
export function bossFor(floor) {
  if (BOSSES[floor]) return BOSSES[floor];
  const cycle = Math.max(0, Math.floor((floor - 41) / 10));
  const base = ASTRAL_BOSSES[(cycle % 2) * 2 + (floor % 10 === 0 ? 1 : 0)];
  return cycle < 2 ? base : { ...base, title: `${base.title} · ${floor}. Kat` };
}
