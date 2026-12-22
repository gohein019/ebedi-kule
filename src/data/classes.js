// ─────────────────────────────────────────────────────────────
//  MESLEK (ROL) AĞACI
//  Yeni sınıf eklemek için: bu dosyaya bir giriş ekle,
//  `parent` ile bağla, `skills` içinde skills.js'ten id ver.
// ─────────────────────────────────────────────────────────────

/**
 * @typedef {Object} ClassDef
 * @property {string} id
 * @property {string} name
 * @property {number} tier          0 = başlangıç, 1 = temel, 2 = ileri
 * @property {string|null} parent
 * @property {number} reqLevel      seçilebilmesi için gereken karakter seviyesi
 * @property {string} role          Tank / Hasar / Destek ...
 * @property {string} icon
 * @property {number} color         karakter rengi (hex)
 * @property {string} desc
 * @property {{hp:number, mp:number, atk:number, def:number, spd:number}} mult  temel statlara çarpan
 * @property {{range:number, rate:number, projectile?:boolean, projColor?:number}} basic  temel saldırı
 * @property {{Q?:string,W?:string,E?:string,R?:string}} skills
 */

/** @type {Record<string, ClassDef>} */
export const CLASSES = {
  novice: {
    id: 'novice', name: 'Çırak', tier: 0, parent: null, reqLevel: 1,
    role: 'Başlangıç', icon: '🗡️', color: 0xb8a58a,
    desc: 'Kuleye adım atan her maceracının ilk hali. Yeteneklerini keşfetmek için 10. seviyeye ulaş.',
    mult: { hp: 1, mp: 1, atk: 1, def: 1, spd: 1 },
    basic: { range: 2.2, rate: 1.0 },
    skills: { Q: 'power_strike', W: 'iron_circle', E: 'tumble', R: 'war_cry' },
  },

  // ── TIER 1 (Lv 10) ─────────────────────────────────────────
  warrior: {
    id: 'warrior', name: 'Savaşçı', tier: 1, parent: 'novice', reqLevel: 10,
    role: 'Tank / Yakın Dövüş', icon: '🛡️', color: 0xc0392b,
    desc: 'Kalkanı ve kılıcıyla ön safta duran yiğit. Yüksek can ve savunma.',
    mult: { hp: 1.5, mp: 0.7, atk: 1.1, def: 1.5, spd: 1 },
    basic: { range: 2.4, rate: 1.1 },
    skills: { Q: 'cleave', W: 'shield_stance', E: 'charge', R: 'war_cry' },
  },
  mage: {
    id: 'mage', name: 'Büyücü', tier: 1, parent: 'novice', reqLevel: 10,
    role: 'Büyü Hasarı / Uzak', icon: '🔮', color: 0x2e86de,
    desc: 'Kadim kitapların bekçisi. Elementleri bükerek düşmanları kül eder.',
    mult: { hp: 0.8, mp: 1.6, atk: 1.35, def: 0.7, spd: 1 },
    basic: { range: 9, rate: 0.9, projectile: true, projColor: 0x6ab8ff },
    skills: { Q: 'fireball', W: 'frost_nova', E: 'blink', R: 'meteor' },
  },
  archer: {
    id: 'archer', name: 'Okçu', tier: 1, parent: 'novice', reqLevel: 10,
    role: 'Fiziksel Hasar / Uzak', icon: '🏹', color: 0x27ae60,
    desc: 'Elf ormanlarında yetişmiş keskin göz. Hızlı ve isabetli.',
    mult: { hp: 0.95, mp: 1, atk: 1.2, def: 0.85, spd: 1.12 },
    basic: { range: 10, rate: 1.4, projectile: true, projColor: 0xe8d9a8 },
    skills: { Q: 'piercing_arrow', W: 'arrow_rain', E: 'tumble', R: 'eagle_eye' },
  },
  cleric: {
    id: 'cleric', name: 'Ruhban', tier: 1, parent: 'novice', reqLevel: 10,
    role: 'Destek / Şifa', icon: '✨', color: 0xf1c40f,
    desc: 'Işığın hizmetkârı. Yaraları sarar, karanlığı kutsal ateşle yakar.',
    mult: { hp: 1.1, mp: 1.4, atk: 1.0, def: 1.1, spd: 1 },
    basic: { range: 8, rate: 1.0, projectile: true, projColor: 0xfff3a0 },
    skills: { Q: 'holy_bolt', W: 'heal', E: 'sanctuary', R: 'divine_shield' },
  },

  // ── TIER 2 (Lv 25) ─────────────────────────────────────────
  paladin: {
    id: 'paladin', name: 'Paladin', tier: 2, parent: 'warrior', reqLevel: 25,
    role: 'Kutsal Tank', icon: '⚜️', color: 0xecf0f1,
    desc: 'Yemin etmiş kutsal şövalye. Kılıcı ışıkla parlar, müttefiklerini korur.',
    mult: { hp: 1.8, mp: 1.0, atk: 1.2, def: 1.8, spd: 1 },
    basic: { range: 2.5, rate: 1.1 },
    skills: { Q: 'cleave', W: 'shield_stance', E: 'charge', R: 'holy_hammer' },
  },
  berserker: {
    id: 'berserker', name: 'Berserker', tier: 2, parent: 'warrior', reqLevel: 25,
    role: 'Yakın Hasar', icon: '🪓', color: 0x8e1b1b,
    desc: 'Kuzeyin öfkeli savaşçısı. Kan aktıkça daha da güçlenir.',
    mult: { hp: 1.5, mp: 0.6, atk: 1.6, def: 1.1, spd: 1.08 },
    basic: { range: 2.5, rate: 1.4 },
    skills: { Q: 'cleave', W: 'whirlwind', E: 'charge', R: 'blood_rage' },
  },
  elementalist: {
    id: 'elementalist', name: 'Elementalist', tier: 2, parent: 'mage', reqLevel: 25,
    role: 'Alan Hasarı', icon: '🔥', color: 0xe67e22,
    desc: 'Ateş, buz ve fırtınanın efendisi. Gökyüzünü düşmanlarının üstüne indirir.',
    mult: { hp: 0.9, mp: 1.9, atk: 1.7, def: 0.75, spd: 1 },
    basic: { range: 9.5, rate: 1.0, projectile: true, projColor: 0xff9a3c },
    skills: { Q: 'fireball', W: 'frost_nova', E: 'blink', R: 'firestorm' },
  },
  necromancer: {
    id: 'necromancer', name: 'Nekromant', tier: 2, parent: 'mage', reqLevel: 25,
    role: 'Çağırıcı', icon: '💀', color: 0x5b2c6f,
    desc: 'Ölümün sırlarını çözen yasak büyücü. İskelet ordusu emrindedir.',
    mult: { hp: 1.0, mp: 1.8, atk: 1.4, def: 0.9, spd: 1 },
    basic: { range: 9, rate: 1.0, projectile: true, projColor: 0x9bff9b },
    skills: { Q: 'bone_spear', W: 'frost_nova', E: 'blink', R: 'skeleton_army' },
  },
  ranger: {
    id: 'ranger', name: 'Korucu', tier: 2, parent: 'archer', reqLevel: 25,
    role: 'Uzak Hasar / Yoldaş', icon: '🐺', color: 0x1e8449,
    desc: 'Vahşi doğanın koruyucusu. Sadık kurdu her zaman yanındadır.',
    mult: { hp: 1.1, mp: 1.1, atk: 1.5, def: 1.0, spd: 1.15 },
    basic: { range: 11, rate: 1.5, projectile: true, projColor: 0xe8d9a8 },
    skills: { Q: 'piercing_arrow', W: 'arrow_rain', E: 'tumble', R: 'wolf_companion' },
  },
  assassin: {
    id: 'assassin', name: 'Suikastçı', tier: 2, parent: 'archer', reqLevel: 25,
    role: 'Patlayıcı Hasar', icon: '🗡️', color: 0x2c3e50,
    desc: 'Gölgelerde yürüyen sessiz ölüm. Tek vuruşta işi bitirir.',
    mult: { hp: 1.0, mp: 1.0, atk: 1.9, def: 0.9, spd: 1.2 },
    basic: { range: 2.4, rate: 1.7 },
    skills: { Q: 'poison_blade', W: 'smoke_bomb', E: 'tumble', R: 'shadow_step' },
  },
  high_priest: {
    id: 'high_priest', name: 'Başrahip', tier: 2, parent: 'cleric', reqLevel: 25,
    role: 'Ana Şifacı', icon: '☀️', color: 0xfff6d5,
    desc: 'Tanrıların sesi. Ölümü bile geri çevirebilir.',
    mult: { hp: 1.3, mp: 2.0, atk: 1.15, def: 1.3, spd: 1 },
    basic: { range: 8.5, rate: 1.0, projectile: true, projColor: 0xffffff },
    skills: { Q: 'holy_bolt', W: 'heal', E: 'sanctuary', R: 'divine_intervention' },
  },
  druid: {
    id: 'druid', name: 'Druid', tier: 2, parent: 'cleric', reqLevel: 25,
    role: 'Doğa / Kontrol', icon: '🌿', color: 0x6c9a3b,
    desc: 'Kadim ağaçların dilini bilen bilge. Kökler ve sarmaşıklar onun silahıdır.',
    mult: { hp: 1.3, mp: 1.6, atk: 1.35, def: 1.2, spd: 1.05 },
    basic: { range: 8.5, rate: 1.1, projectile: true, projColor: 0x9be36a },
    skills: { Q: 'thorn_bolt', W: 'heal', E: 'entangle', R: 'natures_wrath' },
  },
  wayfarer: {
    id: 'wayfarer', name: 'Yol Ustası', tier: 3, parent: null, reqLevel: 40,
    role: 'Çok Yönlü · Hasar / Destek / Hareket', icon: '✦', color: 0x64c5af,
    desc: 'Silah, büyü ve şifayı birleştirir. Takımın ihtiyacına göre yeteneklerini düzenler.',
    mult: { hp: 1.26, mp: 1.3, atk: 1.3, def: 1.2, spd: 1.08 },
    basic: { range: 3.4, rate: 1.2 },
    skills: { Q: 'silver_cross', W: 'rally', E: 'tumble', R: 'twin_spark' },
  },
  bastion: {
    id: 'bastion', name: 'Siper Muhafızı', tier: 3, parent: null, reqLevel: 40,
    role: 'Tank · Alan Savunması', icon: '▣', color: 0xd6ac68,
    desc: 'Yakınındaki rakipleri tutar, uzun savaşlarda takımı ayakta tutar.',
    mult: { hp: 1.75, mp: 0.94, atk: 1.10, def: 1.7, spd: 1.02 },
    basic: { range: 2.7, rate: 1.1 },
    skills: { Q: 'cleave', W: 'iron_circle', E: 'charge', R: 'rally' },
  },
  starweaver: {
    id: 'starweaver', name: 'Yıldız Dokuyucu', tier: 3, parent: null, reqLevel: 40,
    role: 'Menzilli · Kontrol / Alan Hasarı', icon: '✷', color: 0xbb98ee,
    desc: 'Yıldız izlerini alan büyülerine ve ardışık atışlara dönüştürür.',
    mult: { hp: 0.90, mp: 1.65, atk: 1.53, def: 0.89, spd: 1.07 },
    basic: { range: 8.6, rate: 1.14, projectile: true, projColor: 0xd1a1ff },
    skills: { Q: 'twin_spark', W: 'frost_nova', E: 'blink', R: 'starfall' },
  },

  trailwarden: {
    id: 'trailwarden', name: 'Eşik Gezgini', tier: 4, parent: 'wayfarer', reqLevel: 99,
    role: 'Çok Yönlü · Sefer Şifası', icon: '❖', color: 0x70dbc3,
    desc: 'Geçitler arasında şifa taşır. Pasif olarak her saniye temel canının %0,3’ünü yeniler.',
    mult: { hp: 1.37, mp: 1.4, atk: 1.34, def: 1.25, spd: 1.1 }, basic: { range: 3.5, rate: 1.2 },
    skills: { Q: 'seam_cut', W: 'dawn_route', E: 'tumble', R: 'holy_hammer' },
  },
  bulwark: {
    id: 'bulwark', name: 'Son Burç', tier: 4, parent: 'bastion', reqLevel: 99,
    role: 'Tank · Misilleme', icon: '⬟', color: 0xe5ad69,
    desc: 'Ağır zırhına gelen doğrudan hasarın %7’sini düşmana geri yollar.',
    mult: { hp: 1.82, mp: 1, atk: 1.13, def: 1.77, spd: 1.02 }, basic: { range: 2.9, rate: 1.1 },
    skills: { Q: 'gate_crush', W: 'citadel_oath', E: 'charge', R: 'rally' },
  },
  astralist: {
    id: 'astralist', name: 'Gök Atlasçısı', tier: 4, parent: 'starweaver', reqLevel: 99,
    role: 'Menzilli · Yörünge Kontrolü', icon: '☄', color: 0xc6a1ff,
    desc: 'Yıldız haritası her saniye temel manasının %1,4’ünü geri kazandırır.',
    mult: { hp: .96, mp: 1.75, atk: 1.57, def: .94, spd: 1.08 }, basic: { range: 8.8, rate: 1.14, projectile: true, projColor: 0xcab5ff },
    skills: { Q: 'orbit_lance', W: 'constellation', E: 'blink', R: 'starfall' },
  },
};

export const CLASS_LIST = Object.values(CLASSES);

/** Bir sınıfın çocuklarını döndür (ağaç gezintisi için). */
export function childrenOf(classId) {
  return CLASS_LIST.filter((c) => c.parent === classId);
}

/** Bu sınıftan sonra seçilebilecek sınıflar (seviye uygunsa). */
export function availableAdvancements(classId, level) {
  return childrenOf(classId).filter((c) => level >= c.reqLevel);
}

/** Kök'ten bu sınıfa kadar olan yol. */
export function lineage(classId) {
  const path = [];
  let c = CLASSES[classId];
  while (c) { path.unshift(c); c = c.parent ? CLASSES[c.parent] : null; }
  return path;
}

const variants = {
  trailwarden: { Q:'barbed_arrow', W:'iron_circle', E:'blink', R:'twin_spark' },
  bulwark: { Q:'silver_cross', W:'shield_stance', E:'guard_step', R:'holy_hammer' },
  astralist: { Q:'fireball', W:'rift_field', E:'tumble', R:'firestorm' },
  novice: { Q: 'silver_cross', W: 'rally', E: 'guard_step', R: 'twin_spark' },
  warrior: { Q:'silver_cross', W:'iron_circle', E:'guard_step', R:'rally' },
  paladin: { Q:'holy_bolt', W:'iron_circle', E:'guard_step', R:'rally' },
  berserker: { Q:'silver_cross', W:'iron_circle', E:'guard_step', R:'whirlwind' },
  mage: { Q:'twin_spark', W:'rift_field', E:'guard_step', R:'starfall' },
  elementalist: { Q:'twin_spark', W:'rift_field', E:'guard_step', R:'starfall' },
  necromancer: { Q:'twin_spark', W:'rift_field', E:'guard_step', R:'starfall' },
  archer: { Q:'barbed_arrow', W:'snare_trap', E:'guard_step', R:'starfall' },
  ranger: { Q:'barbed_arrow', W:'snare_trap', E:'guard_step', R:'eagle_eye' },
  assassin: { Q:'silver_cross', W:'snare_trap', E:'guard_step', R:'blood_rage' },
  cleric: { Q:'silver_cross', W:'rally', E:'guard_step', R:'holy_hammer' },
  high_priest: { Q:'silver_cross', W:'rally', E:'guard_step', R:'holy_hammer' },
  druid: { Q:'holy_bolt', W:'rally', E:'guard_step', R:'starfall' },
  wayfarer: { Q:'barbed_arrow', W:'iron_circle', E:'blink', R:'holy_hammer' },
  bastion: { Q:'silver_cross', W:'shield_stance', E:'guard_step', R:'holy_hammer' },
  starweaver: { Q:'fireball', W:'rift_field', E:'tumble', R:'firestorm' },
};
export const CLASS_SKILL_SLOTS = ['Q','W','E','R'];
/** Yuvaların klavyedeki tuşları. */
export const SLOT_KEYS = { Q: '1', W: '2', E: '3', R: '4' };

export function classSkillOptions(classId, slot) {
  const standard = CLASSES[classId]?.skills?.[slot];
  const alternate = variants[classId]?.[slot];
  return [...new Set([standard, alternate].filter(Boolean))];
}

export function activeClassSkill(save, slot) {
  const options = classSkillOptions(save.classId, slot);
  const selected = save.skillLoadouts?.[save.classId]?.[slot];
  return selected === null || options.includes(selected) ? selected : options[0] || null;
}

export function canChangeClass(save, classId, atHub = false) {
  const cls = CLASSES[classId];
  if (!cls || save.level < cls.reqLevel || save.classId === classId) return false;
  if (cls.tier === 4) return atHub;
  return cls.parent === save.classId || atHub && save.level >= 40 && cls.tier > 0;
}
