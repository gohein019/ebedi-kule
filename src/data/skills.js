// ─────────────────────────────────────────────────────────────
//  YETENEKLER
//  Her yetenek veri odaklıdır. `type` alanı SkillSystem içindeki
//  bir yürütücüye eşlenir. Yeni tip eklemek için SkillSystem.js'e
//  bir handler eklemen yeterli.
//
//  Tipler: cone | projectile | circle | dash | blink | buff | summon
//  dmg  : saldırı gücü (ATK) çarpanı
//  effects: { slow:{pct,dur}, stun:sn, root:sn, dot:{dmg,dur} }
// ─────────────────────────────────────────────────────────────

export const SKILLS = {
  // ── Çırak ──
  power_strike: {
    name: 'Güçlü Vuruş', icon: '💥', cd: 4, mana: 8, type: 'cone',
    range: 3, angle: 100, dmg: 2.0, color: 0xffd28a,
    desc: 'Önündeki düşmanlara güçlü bir yay çizerek vurur.',
  },

  // ── Savaşçı ──
  cleave: {
    name: 'Yarma', icon: '⚔️', cd: 3.5, mana: 10, type: 'cone',
    range: 3.6, angle: 150, dmg: 2.2, color: 0xff7b5a,
    desc: 'Geniş bir yay içinde tüm düşmanları biçer.',
  },
  shield_stance: {
    name: 'Kalkan Duruşu', icon: '🛡️', cd: 12, mana: 15, type: 'buff',
    duration: 4, mods: { dmgReduce: 0.6 }, color: 0x9fc4ff,
    desc: '4 sn boyunca aldığın hasarı %60 azaltır.',
  },
  charge: {
    name: 'Hücum', icon: '🐂', cd: 8, mana: 15, type: 'dash',
    distance: 8, speed: 30, dmg: 1.5, radius: 1.6, dir: 'forward',
    effects: { stun: 1 }, color: 0xffb36b,
    desc: 'İleri atılır, yoldaki düşmanları sersemletir.',
  },
  war_cry: {
    name: 'Savaş Narası', icon: '📯', cd: 25, mana: 30, type: 'circle',
    at: 'self', radius: 6, dmg: 2.5, effects: { stun: 2 }, color: 0xff4a3a,
    selfBuff: { duration: 6, mods: { atkMult: 1.3 } },
    desc: 'Etrafındaki düşmanları sersemletir ve 6 sn ATK +%30.',
  },
  whirlwind: {
    name: 'Kasırga', icon: '🌪️', cd: 9, mana: 20, type: 'circle',
    at: 'self', follow: true, radius: 3.5, dmg: 0.8, duration: 3, tick: 0.3, color: 0xd35454,
    desc: '3 sn boyunca dönerek etrafına sürekli hasar verir.',
  },
  holy_hammer: {
    name: 'Kutsal Çekiç', icon: '🔨', cd: 22, mana: 35, type: 'circle',
    at: 'target', castRange: 10, radius: 4.5, delay: 0.6, dmg: 5, heal: 0.25,
    effects: { stun: 1.5 }, color: 0xfff1a8,
    desc: 'Göklerden dev bir çekiç indirir; vurduğunda canının %25\'ini yeniler.',
  },
  blood_rage: {
    name: 'Kan Öfkesi', icon: '🩸', cd: 30, mana: 20, type: 'buff',
    duration: 8, mods: { rateMult: 1.8, lifesteal: 0.25, atkMult: 1.3 }, color: 0xff2a2a,
    desc: '8 sn saldırı hızı +%80, ATK +%30, %25 can çalma.',
  },

  // ── Büyücü ──
  fireball: {
    name: 'Ateş Topu', icon: '🔥', cd: 2.5, mana: 12, type: 'projectile',
    speed: 18, range: 13, radius: 0.5, dmg: 2.4, aoe: 2.2, color: 0xff6a1a,
    desc: 'Çarptığında patlayan bir ateş topu fırlatır.',
  },
  frost_nova: {
    name: 'Buz Novası', icon: '❄️', cd: 10, mana: 20, type: 'circle',
    at: 'self', radius: 5, dmg: 1.4, effects: { slow: { pct: 0.6, dur: 3 } }, color: 0x9be7ff,
    desc: 'Etrafındaki düşmanları dondurarak %60 yavaşlatır.',
  },
  blink: {
    name: 'Işınlanma', icon: '🌀', cd: 9, mana: 15, type: 'blink',
    distance: 7, color: 0x9c88ff,
    desc: 'İmleç yönüne anında ışınlanır.',
  },
  meteor: {
    name: 'Meteor', icon: '☄️', cd: 20, mana: 40, type: 'circle',
    at: 'target', castRange: 12, radius: 4, delay: 1.2, dmg: 6, color: 0xff4400,
    effects: { dot: { dmg: 0.4, dur: 3 } },
    desc: 'Hedef bölgeye kısa gecikmeyle yıkıcı bir meteor düşürür.',
  },
  firestorm: {
    name: 'Ateş Fırtınası', icon: '🌋', cd: 26, mana: 60, type: 'circle',
    at: 'target', castRange: 12, radius: 2.8, delay: 0.7, dmg: 3.5, repeat: 7, interval: 0.25, scatter: 4,
    color: 0xff5500,
    desc: 'Bölgeye art arda 7 meteor yağdırır.',
  },
  bone_spear: {
    name: 'Kemik Mızrak', icon: '🦴', cd: 3, mana: 12, type: 'projectile',
    speed: 24, range: 14, radius: 0.5, dmg: 2.6, pierce: true, color: 0xe8e8d0,
    desc: 'Tüm düşmanları delip geçen bir kemik mızrak.',
  },
  skeleton_army: {
    name: 'İskelet Ordusu', icon: '☠️', cd: 30, mana: 50, type: 'summon',
    unit: 'skeleton', count: 4, duration: 20, color: 0xc8ffc8,
    desc: '20 sn boyunca senin için savaşan 4 iskelet diriltir.',
  },

  // ── Okçu ──
  piercing_arrow: {
    name: 'Delici Ok', icon: '➶', cd: 3, mana: 10, type: 'projectile',
    speed: 30, range: 15, radius: 0.45, dmg: 2.2, pierce: true, color: 0xf5e6b8,
    desc: 'Yolundaki tüm düşmanları delen güçlü bir ok.',
  },
  arrow_rain: {
    name: 'Ok Yağmuru', icon: '🌧️', cd: 11, mana: 25, type: 'circle',
    at: 'target', castRange: 12, radius: 3.5, dmg: 0.7, duration: 3, tick: 0.3, color: 0xe0d7a8,
    effects: { slow: { pct: 0.3, dur: 0.5 } },
    desc: 'Bölgeye 3 sn boyunca ok yağdırır.',
  },
  tumble: {
    name: 'Takla', icon: '🤸', cd: 6, mana: 8, type: 'dash',
    distance: 6, speed: 26, dmg: 0, dir: 'cursor', color: 0xa8ffcf,
    desc: 'Yürüdüğün yöne, dururken imlece doğru takla atar. Takla sırasında hasar almazsın.',
  },
  eagle_eye: {
    name: 'Kartal Gözü', icon: '🦅', cd: 22, mana: 25, type: 'buff',
    duration: 6, mods: { rateMult: 2.0, rangeAdd: 3 }, color: 0xfff08a,
    desc: '6 sn saldırı hızı iki katına çıkar, menzil artar.',
  },
  wolf_companion: {
    name: 'Kurt Yoldaş', icon: '🐺', cd: 35, mana: 40, type: 'summon',
    unit: 'wolf', count: 2, duration: 12, color: 0xb0b0b0,
    desc: '12 sn boyunca yakınında kalan 2 kurt çağırır. Bosslara hasarları sınırlıdır.',
  },
  poison_blade: {
    name: 'Zehirli Bıçak', icon: '🧪', cd: 3, mana: 10, type: 'projectile',
    speed: 26, range: 10, radius: 0.45, dmg: 1.6, color: 0x7dff4a,
    effects: { dot: { dmg: 0.6, dur: 4 } },
    desc: 'Hedefi 4 sn boyunca zehirleyen bir bıçak fırlatır.',
  },
  smoke_bomb: {
    name: 'Duman Bombası', icon: '💨', cd: 14, mana: 20, type: 'circle',
    at: 'self', radius: 4.5, dmg: 0.5, effects: { stun: 1.5 }, color: 0x7f8c8d,
    selfBuff: { duration: 3, mods: { dmgReduce: 0.9, spdMult: 1.4 } },
    desc: 'Duman bulutu düşmanları sersemletir; kısa süre neredeyse hasar almazsın.',
  },
  shadow_step: {
    name: 'Gölge Adımı', icon: '🌑', cd: 18, mana: 30, type: 'dash',
    distance: 10, speed: 45, dmg: 6, radius: 1.8, dir: 'cursor', color: 0x4b3c74,
    desc: 'Gölgelerin arasından geçer, yoldaki herkese ölümcül hasar verir.',
  },

  // ── Ruhban ──
  holy_bolt: {
    name: 'Kutsal Işık', icon: '🌟', cd: 2.5, mana: 10, type: 'projectile',
    speed: 20, range: 12, radius: 0.5, dmg: 2.2, color: 0xfff3a0,
    desc: 'Karanlık varlıklara karşı kutsal bir ışık topu.',
  },
  heal: {
    name: 'Şifa', icon: '💚', cd: 8, mana: 25, type: 'buff',
    duration: 0, heal: 0.35, color: 0x7dffa1,
    desc: 'Anında azami canının %35\'ini yeniler.',
  },
  sanctuary: {
    name: 'Kutsal Zemin', icon: '🔆', cd: 15, mana: 30, type: 'circle',
    at: 'self', radius: 4.5, dmg: 0.6, duration: 5, tick: 0.5, heal: 0.03, color: 0xfff7c2,
    desc: '5 sn boyunca düşmanları yakan, seni iyileştiren kutsal alan.',
  },
  divine_shield: {
    name: 'İlahi Kalkan', icon: '🔰', cd: 24, mana: 35, type: 'buff',
    duration: 6, mods: { shield: 0.4 }, color: 0xffe066,
    desc: 'Azami canının %40\'ı kadar hasarı emen bir kalkan.',
  },
  divine_intervention: {
    name: 'İlahi Müdahale', icon: '👼', cd: 45, mana: 60, type: 'buff',
    duration: 3, heal: 1.0, mods: { invuln: true }, color: 0xffffff,
    desc: 'Canını tamamen doldurur ve 3 sn ölümsüz olursun.',
  },
  thorn_bolt: {
    name: 'Diken Fırlatma', icon: '🌵', cd: 2.5, mana: 10, type: 'projectile',
    speed: 20, range: 12, radius: 0.5, dmg: 2.0, aoe: 1.6, color: 0x9be36a,
    effects: { slow: { pct: 0.3, dur: 1.5 } },
    desc: 'Yavaşlatan dikenli bir tohum fırlatır.',
  },
  entangle: {
    name: 'Sarmaşık', icon: '🌱', cd: 12, mana: 25, type: 'circle',
    at: 'target', castRange: 11, radius: 3.5, dmg: 1.2, effects: { root: 2.5 }, color: 0x4caf50,
    desc: 'Bölgedeki düşmanları köklerle yerinde tutar.',
  },
  natures_wrath: {
    name: 'Doğanın Gazabı', icon: '🌳', cd: 28, mana: 55, type: 'circle',
    at: 'target', castRange: 12, radius: 6, dmg: 1.0, duration: 6, tick: 0.5, heal: 0.02,
    effects: { slow: { pct: 0.5, dur: 0.6 } }, color: 0x2ecc71,
    desc: 'Geniş bir alanda 6 sn boyunca düşmanları ezer, seni iyileştirir.',
  },
  seam_cut: { name: 'Eşik Biçişi', combo: true, icon: '❖', cd: 5, mana: 18, type: 'cone', range: 4.5, angle: 105, dmg: 1.7, effects: { root: .6 }, color: 0x78dbb8, desc: 'Geniş yaydaki rakipleri keser ve ayaklarını kısa süre bağlar.' },
  dawn_route: { name: 'Şafak Yolu', icon: '☀', cd: 16, mana: 30, type: 'buff', duration: 4, heal: .17, allyHeal: .19, mods: { spdMult: 1.28 }, color: 0xf7bd7a, desc: 'Yakındaki ekibi iyileştirir ve dört saniye hız kazanırsın.' },
  gate_crush: { name: 'Kapı Tokmağı', icon: '⬟', cd: 7, mana: 20, type: 'cone', range: 3.4, angle: 95, dmg: 1.65, effects: { stun: .9 }, color: 0xf2bf76, desc: 'Kısa menzilde düşman hattını sersemletir.' },
  citadel_oath: { name: 'Burç Yemini', icon: '⬢', cd: 18, mana: 30, type: 'buff', duration: 4, mods: { shield: .22, dmgReduce: .15 }, color: 0xefc881, desc: 'Dört saniye boyunca kalkan ve hasar direnci kazanırsın.' },
  orbit_lance: { name: 'Kutup Mızrağı', icon: '✴', cd: 6, mana: 22, type: 'projectile', speed: 21, range: 14, radius: .45, dmg: 1.65, pierce: true, effects: { slow: { pct: .28, dur: 1.6 } }, color: 0xc1abff, desc: 'Aynı çizgideki düşmanları delip yavaşlatır.' },
  constellation: { name: 'Takımyıldız', icon: '✧', cd: 13, mana: 32, type: 'circle', at: 'target', castRange: 11, radius: 3, repeat: 3, interval: .55, delay: .45, dmg: .8, color: 0xb6caff, desc: 'Seçtiğin alan art arda üç yıldız darbesi alır.' },
  silver_cross: {
    name: 'Gümüş Kesik', combo: true, icon: '✦', cd: 4, mana: 9, type: 'cone',
    range: 3.2, angle: 85, dmg: 1.45, color: 0xc9e8db, effects: { slow: { pct: .24, dur: 1.6 } },
    desc: 'Geniş bir kesi ve kısa yavaşlatma. Birden çok hedefi tutar.',
  },
  barbed_arrow: {
    name: 'Çengelli Ok', icon: '➵', cd: 5, mana: 11, type: 'projectile',
    speed: 24, range: 13, radius: .48, dmg: 1.65, pierce: false, color: 0x9ee6b3, effects: { root: 1 },
    desc: 'İlk hedefi kısa süre sabitleyen tek bir ağır ok.',
  },
  twin_spark: {
    name: 'Kuzey Kıvılcımı', icon: '✷', cd: 6, mana: 14, type: 'projectile',
    speed: 19, range: 12, radius: .42, dmg: 1.48, aoe: 2.25, color: 0x96c3ff,
    desc: 'İsabet ettiği yerde patlayarak birbirine yakın hedeflere hasar verir.',
  },
  rally: {
    name: 'Yol Azmi', icon: '✚', cd: 12, mana: 18, type: 'buff',
    duration: 4, heal: .20, allyHeal: .13, color: 0x6ed2a2, mods: { spdMult: 1.18 },
    desc: 'Yakındaki oyuncuların canını yeniler ve kendi hareket hızını yükseltir.',
  },
  iron_circle: {
    name: 'Demir Çember', icon: '▣', cd: 13, mana: 17, type: 'buff',
    duration: 5, color: 0xd5b078, mods: { shield: .19, dmgReduce: .12 },
    desc: 'Kalkan oluşturur ve aldığı hasarı kısa süre azaltır.',
  },
  guard_step: {
    name: 'Siper Adımı', icon: '➜', cd: 9, mana: 13, type: 'dash',
    distance: 4.8, speed: 23, dmg: .82, radius: 1.25, dir: 'cursor', color: 0xcfdfed, effects: { stun: .55 },
    desc: 'Kısa bir hamleyle rakiplerin arasından geçer ve çarptıklarını sersemletir.',
  },
  snare_trap: {
    name: 'Tel Kapanı', icon: '◇', cd: 10, mana: 17, type: 'circle',
    at: 'target', castRange: 10, radius: 2.1, delay: .65, dmg: 1.25, color: 0xe9ba7d, effects: { root: 1.25 },
    desc: 'Nişan aldığın yerde gecikmeli kapan kurar. Etkilenen düşmanlar yerinde kalır.',
  },
  rift_field: {
    name: 'Yörünge Çatlağı', icon: '◈', cd: 11, mana: 20, type: 'circle',
    at: 'target', castRange: 10, radius: 2.95, delay: .4, duration: 3.5, tick: .7, dmg: .46, color: 0xbb97ef,
    effects: { slow: { pct: .34, dur: 1 } }, desc: 'Yarıktaki düşmanlar dalgalarla hasar alır ve yavaşlar.',
  },
  starfall: {
    name: 'Gök Yağmuru', icon: '✧', cd: 22, mana: 28, type: 'circle',
    at: 'target', castRange: 13, radius: 2.8, delay: .54, repeat: 3, interval: .46, scatter: 1.7, dmg: 1.18, color: 0xf2b9ff,
    desc: 'Nişan aldığın bölgeye arka arkaya üç yıldız düşürür.',
  },

};

/** Hub'da / tooltip'te kullanmak için okunabilir özet. */
export function skillSummary(id) {
  const s = SKILLS[id];
  if (!s) return '';
  return `${s.name} — ${s.desc} (Bekleme: ${s.cd}sn, Mana: ${s.mana})`;
}
