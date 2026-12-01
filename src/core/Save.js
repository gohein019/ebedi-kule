// localStorage tabanlı kayıt sistemi. Sunucu tarafı kayda geçmek için
// yalnızca load/save fonksiyonlarını değiştirmek yeterli.
const KEY = 'kule_save_v1';

export function newSave(name) {
  return {
    version: 1,
    name: name || 'Maceracı',
    level: 1,
    xp: 0,
    classId: 'novice',
    floor: 1,          // girilecek kat
    maxFloor: 1,       // ulaşılan en yüksek kat
    lastHub: 0,        // en son ulaşılan sığınak (0 = yok)
    gold: 0,
    weaponLv: 0,
    armorLv: 0,
    potions: { hp: 3, mp: 2 },
    killed: 0,
    createdAt: Date.now(),
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function writeSave(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* yok say */ }
}

export function clearSave() { localStorage.removeItem(KEY); }
