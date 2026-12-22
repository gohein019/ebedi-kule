export const TIERS = ['Çırak', 'İşlenmiş', 'Yadigâr', 'Kadim', 'Efsanevi'];
export const TIER_COLORS = ['#d9dddf', '#84d6a5', '#7cbfff', '#c29bf4', '#ffc46b'];
export const RANKS = {
  normal: { name: 'Sıradan', hp: 1, atk: 1, reward: 1, loot: 0.055, color: 0xbac1ca },
  veteran: { name: 'Kıdemli', hp: 1.35, atk: 1.12, reward: 1.45, loot: 0.14, color: 0x74baff },
  elite: { name: 'Seçkin', hp: 1.75, atk: 1.25, reward: 1.9, loot: 0.31, color: 0xd79bff },
};

export const MEMORIES = {
  bent_blade: { name: 'Yemin Çeliği', slot: 'weapon', stat: 3, note: 'İlk nöbetini terk etmeyen bir çırağın bıçağı.' },
  flint_bow: { name: 'Son Tel', slot: 'weapon', style: 'bow', stat: 4, trait: 'pierce', note: 'Delici ok, yakındaki ikinci bir hedefe ek hasar verir.' },
  ember_sling: { name: 'Sönmeyen Köz', slot: 'weapon', style: 'staff', stat: 4, trait: 'pulse', note: 'Her üçüncü isabet yakındaki bir düşmana sıçrar.' },
  guard_coat: { name: 'Çentikli Nöbetçi Zırhı', slot: 'armor', stat: 8, trait: 'ward', color: 0x68594b, note: 'Ağır bir isabet sonrası kısa süreli kalkan açar.' },
  ash_cloak: { name: 'Kül Yürüyüşü', slot: 'armor', stat: 7, trait: 'fleet', color: 0x793438, note: 'Hareket hızını artırır.' },
  root_mail: { name: 'Kök Örgüsü', slot: 'armor', stat: 9, trait: 'ward', color: 0x4d7356, note: 'Ağır bir isabet sonrası kısa süreli kalkan açar.' },
  ice_coat: { name: 'Ayaz Dokuması', slot: 'armor', stat: 10, trait: 'fleet', color: 0x516888, note: 'Hareket hızını artırır.' },
  chain_mace: { name: 'Zincirkıran', slot: 'weapon', style: 'mace', stat: 5, trait: 'fracture', note: 'Üçüncü isabet hedefin savunmasını kısa süre azaltır.' },
  final_bell: { name: 'Son Çan', slot: 'charm', stat: 6, trait: 'pulse', note: 'Her üçüncü isabet yakındaki bir düşmana sıçrar.' },
  silk_pin: { name: 'Ağ Düğümü', slot: 'charm', stat: 5, trait: 'fleet', note: 'Hareket hızını artırır.' },
  garden_rod: { name: 'Bahçıvanın Asası', slot: 'weapon', style: 'staff', stat: 5, trait: 'pulse', note: 'Her üçüncü isabet yakındaki bir düşmana sıçrar.' },
  star_hook: { name: 'Göğü Tutan Kanca', slot: 'weapon', stat: 6, trait: 'fracture', note: 'Üçüncü isabet hedefin savunmasını kısa süre azaltır.' },
  star_mantle: { name: 'Düşen Gök', slot: 'armor', stat: 10, trait: 'ward', color: 0x66527c, note: 'Ağır bir isabet sonrası kısa süreli kalkan açar.' },
  telescope: { name: 'Kırık Mercek', slot: 'charm', stat: 8, trait: 'pulse', note: 'Her üçüncü isabet yakındaki bir düşmana sıçrar.' },
};

export const ATTRIBUTES = {
  ember: { name: 'Kor', color: 0xff8e49, note: 'Her üçüncü isabet iki saniyelik yanma uygular.' },
  frost: { name: 'Ayaz', color: 0x93dfff, note: 'Her üçüncü isabet hedefi yavaşlatır.' },
  storm: { name: 'Şimşek', color: 0xffdf78, note: 'Her üçüncü isabet yakındaki bir hedefe sıçrar.' },
  leech: { name: 'Kan Mührü', color: 0xf296a5, note: 'Her üçüncü isabet can yeniler.' },
  fracture: { name: 'Çatlak', color: 0xf9b7a0, note: 'Her üçüncü isabet kısa süre zırhı azaltır.' },
  haste: { name: 'İvme', color: 0x76e2c3, note: 'Her eşya beceri beklemesini I/II/III için %6/%9/%12 azaltır. Toplam sınır %40.' },
};

export const SLOT_EFFECTS = {
  armor: { ember: 'Gelen hasarı yansıtır', frost: 'Savunmayı artırır', storm: 'Savunmayı artırır', leech: 'Azami canı artırır', fracture: 'Gelen hasarı yansıtır' },
  charm: { ember: 'Hafıza düşme olasılığını artırır', frost: 'Azami manayı artırır', storm: 'Azami manayı artırır', leech: 'Azami manayı artırır', fracture: 'Hafıza düşme olasılığını artırır' },
};
export const GLYPHS = {
  ember: { name: 'Kor İzi', color: 0xff8144, note: 'Hasarlı yeteneklere yanma ekler. Okçu ve Korucunun 1. yeteneği Ateşli Ok olur.' },
  frost: { name: 'Ayaz İzi', color: 0x88ddff, note: 'Hasarlı yetenek hedefi kısa süre yavaşlatır.' },
  surge: { name: 'Akış İzi', color: 0xaeecaa, note: 'Hasarsız yetenekler dahil bekleme süresini ve mana maliyetini düşürür.' },
  echo: { name: 'Çan Yankısı', floor: 10, color: 0xb5baff, note: 'İlk isabetin yerinde gecikmeli bir çan patlaması bırakır. 10. kat bossundan öğrenilir.' },
  spread: { name: 'Yayılım İzi', color: 0xdfb4ff, note: 'Alanı, merminin genişliğini veya mevcut etkinin süresini büyütür.' },
};

export const COMPANIONS = {
  teyra: { name: 'Teyra', role: 'Öncü', classId: 'warrior', enemy: 'goblin', cost: 35, hub: 5, note: 'Öne geçer ve yakınındaki küçük düşmanları üzerine çeker.' },
  silen: { name: 'Silen', role: 'Nişancı', classId: 'ranger', enemy: 'skel_archer', cost: 40, hub: 5, note: 'Arkadan ok atar, riskli bir hedefin peşine düşmez.' },
  vesna: { name: 'Vesna', role: 'Şifacı', classId: 'cleric', enemy: 'goblin_shaman', cost: 50, hub: 5, note: 'Canın azaldığında, yakınındaysa seni iyileştirir.' },
};

const POOLS = {
  crypt: ['bent_blade', 'flint_bow', 'guard_coat', 'final_bell'],
  grove: ['root_mail', 'flint_bow', 'silk_pin', 'garden_rod'],
  forge: ['ash_cloak', 'ember_sling', 'chain_mace', 'final_bell'],
  frost: ['ice_coat', 'telescope', 'flint_bow', 'guard_coat'],
  astral: ['star_hook', 'star_mantle', 'telescope', 'ember_sling'],
};
const SIGNATURES = {
  5: 'chain_mace', 10: 'final_bell', 15: 'silk_pin', 20: 'garden_rod',
  25: 'ember_sling', 30: 'ash_cloak', 35: 'ice_coat', 40: 'telescope',
};
const FAMILY_DROPS = {
  skel_archer: 'flint_bow', grave_guard: 'guard_coat', root_caller: 'root_mail',
  spider: 'silk_pin', imp: 'ember_sling', wraith: 'ice_coat', star_mage: 'telescope',
};

export function memoryReward({ floor, biome, rank, enemy, boss, first, starter, dropBonus = 0, rng = Math.random }) {
  if (starter) return { template: 'bent_blade', tier: 0 };
  if (boss && first) {
    return { template: SIGNATURES[floor] || (floor % 20 === 0 ? 'telescope' : 'star_hook'), tier: floor % 10 === 0 ? 3 : 2 };
  }
  if (rng() >= (boss ? 0.37 : RANKS[rank || 'normal'].loot) * (1 + dropBonus)) return null;
  const pool = POOLS[biome] || POOLS.astral;
  const familyDrop = FAMILY_DROPS[enemy];
  const template = familyDrop && rng() < 0.65 ? familyDrop : pool[Math.floor(rng() * pool.length)];
  const roll = rng();
  const tier = boss ? (roll < 0.14 ? 4 : roll < 0.50 ? 3 : 2)
    : rank === 'elite' ? (roll < 0.16 ? 3 : roll < 0.65 ? 2 : 1)
      : rank === 'veteran' ? (roll < 0.14 ? 2 : roll < 0.65 ? 1 : 0)
        : roll < 0.26 ? 1 : 0;
  return { template, tier };
}
