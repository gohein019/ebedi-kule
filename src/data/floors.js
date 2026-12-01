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
    enemies: ['slime', 'goblin', 'skel_archer'],
  },
  {
    id: 'grove', name: 'Zümrüt Seralar', from: 11, to: 20,
    floor: ['#2f3b29', '#2a3524'], wall: '#18200f', wallTop: '#3d5230', accent: '#9bff7a',
    deco: 'mushrooms', fog: 'rgba(8,20,10,0.35)',
    enemies: ['wolf', 'spider', 'goblin_shaman', 'goblin'],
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
    id: 'astral', name: 'Yıldız Katları', from: 41, to: 9999,
    floor: ['#24203a', '#1f1b33'], wall: '#0c0a18', wallTop: '#3b3466', accent: '#c6b6ff',
    deco: 'stars', fog: 'rgba(10,6,30,0.35)',
    enemies: ['void_spawn', 'star_mage', 'dark_knight', 'wraith'],
  },
];

export function biomeFor(floor) {
  return BIOMES.find((b) => floor >= b.from && floor <= b.to) || BIOMES[BIOMES.length - 1];
}

export const isBossFloor = (f) => f % BOSS_EVERY === 0;
export const isMultiplayerFloor = (f) => f > SINGLEPLAYER_CAP;
/** Boss'tan sonra açılan sığınak / lobi. 40 ve sonrası herkese açık lobi. */
export const hubIsPublic = (hubFloor) => hubFloor >= SINGLEPLAYER_CAP;

/** Düşman statlarının kata göre ölçeklenmesi. */
export function floorScale(floor) {
  return {
    hp: 1 + 0.24 * (floor - 1) + 0.004 * (floor - 1) ** 2,
    atk: 1 + 0.14 * (floor - 1),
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
    enemyCount: boss ? 0 : Math.round(8 + floor / 2),
    packs: boss ? 0 : 3 + Math.floor(floor / 8),
    obstacles: boss ? 6 : 10 + Math.floor(floor / 4),
    scale: floorScale(floor),
  };
}

export function floorTitle(floor) {
  const b = biomeFor(floor);
  return `${floor}. Kat — ${b.name}`;
}
