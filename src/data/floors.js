// ─────────────────────────────────────────────────────────────
//  KAT / BİYOM TANIMLARI
// ─────────────────────────────────────────────────────────────
import { bossFor } from './enemies.js';

export const SINGLEPLAYER_CAP = 40;   // bu kata kadar tek oyunculu
export const BOSS_EVERY = 5;          // her 5 katta bir boss + sığınak

export const BIOMES = [
  {
    id: 'crypt', name: 'Tozlu Mahzenler', from: 1, to: 10,
    floor: ['#3a3631', '#34302b'], wall: '#1f1c19', wallTop: '#4a443c', accent: '#ffb35c',
    deco: 'bones', fog: 'rgba(20,14,8,0.35)',
    enemies: ['slime', 'goblin', 'skel_archer', 'grave_guard'],
  },
  {
    id: 'grove', name: 'Zümrüt Seralar', from: 11, to: 20,
    floor: ['#2f3b29', '#2a3524'], wall: '#18200f', wallTop: '#3d5230', accent: '#9bff7a',
    deco: 'mushrooms', fog: 'rgba(8,20,10,0.35)',
    enemies: ['wolf', 'spider', 'root_caller', 'sporepod'],
  },
  {
    id: 'forge', name: 'Kor Dökümhanesi', from: 21, to: 30,
    floor: ['#3b2a24', '#35251f'], wall: '#1d1210', wallTop: '#5a3226', accent: '#ff6a1a',
    deco: 'embers', fog: 'rgba(30,8,0,0.35)',
    enemies: ['orc', 'imp', 'magma_golem'],
  },
  {
    id: 'frost', name: 'Buzul Gözlemevi', from: 31, to: 40,
    floor: ['#2f3a45', '#2a343e'], wall: '#141c24', wallTop: '#506475', accent: '#9be7ff',
    deco: 'crystals', fog: 'rgba(8,16,30,0.35)',
    enemies: ['wraith', 'dark_knight', 'yeti'],
  },
  {
    id: 'astral', name: 'Kırık Yıldız Geçidi', from: 41, to: 50,
    floor: ['#24203a', '#1f1b33'], wall: '#0c0a18', wallTop: '#3b3466', accent: '#c6b6ff',
    deco: 'stars', fog: 'rgba(10,6,30,0.35)',
    enemies: ['void_spawn', 'star_mage', 'dark_knight', 'astral_hound'],
  },
  {
    id: 'astral', name: 'Ay Aynaları', from: 51, to: 60,
    floor: ['#22334a', '#202936'], wall: '#111827', wallTop: '#40536a', accent: '#87dbe7',
    deco: 'crystals', fog: 'rgba(13,24,41,0.42)',
    enemies: ['mirror_wraith', 'moon_husk', 'astral_hound', 'star_mage'],
  },
  {
    id: 'astral', name: 'Sönük Yörünge', from: 61, to: 9999,
    floor: ['#3f2b37', '#36232e'], wall: '#20141e', wallTop: '#624359', accent: '#ff9fb3',
    deco: 'embers', fog: 'rgba(30,12,20,0.4)',
    enemies: ['moon_husk', 'void_spawn', 'mirror_wraith', 'dark_knight'],
  },
];

export function biomeFor(floor) {
  return BIOMES.find((b) => floor >= b.from && floor <= b.to) || BIOMES[BIOMES.length - 1];
}

export const isBossFloor = (f) => f % BOSS_EVERY === 0;
export const isMainBossFloor = (f) => f % 10 === 0;
export const isMultiplayerFloor = (f) => f > SINGLEPLAYER_CAP;
/** Boss'tan sonra açılan sığınak / lobi. 40 ve sonrası herkese açık lobi. */
export const hubIsPublic = (hubFloor) => hubFloor >= SINGLEPLAYER_CAP;

/** Düşman statlarının kata göre ölçeklenmesi. */
export function floorScale(floor) {
  return {
    hp: 1 + 0.16 * (floor - 1) + 0.0021 * (floor - 1) ** 2,
    atk: 1 + 0.095 * (floor - 1),
    xp: 6 + 2.5 * floor,
    gold: 2 + floor * 0.8,
  };
}

/** Bir katın üretim parametreleri. */
export function floorConfig(floor) {
  const biome = biomeFor(floor);
  const boss = isBossFloor(floor) ? bossFor(floor) : null;
  const size = boss ? 34 : Math.min(36 + floor * 0.6, 60);
  return {
    floor,
    biome,
    boss,
    width: size,
    height: boss ? 34 : size * 0.8,
    enemyCount: boss ? 0 : Math.min(24, Math.round(7 + floor * 0.34)),
    packs: boss ? 0 : Math.min(7, 3 + Math.floor(floor / 9)),
    obstacles: boss ? 6 : Math.min(24, 10 + Math.floor(floor / 4)),
    scale: floorScale(floor),
  };
}

export function floorTitle(floor) {
  const b = biomeFor(floor);
  return `${floor}. Kat — ${b.name}`;
}
