// Sığınak kadrosu: kim nerede durur, hangi işi kaçıncı kat sığınağında açar.
// Yeni bir iş eklemek için bir kişinin `services` listesine satır ekle.
// used: daha önce kullanılmış bir iş, kat şartı sağlanmasa da açık kalır.
const any = record => Object.values(record || {}).some(n => n > 0);

export const HUB_CAST = [
  { id: 'blacksmith', name: 'Demirci Borin', role: 'Silah & Zırh', x: 5.2, z: 8.2, facing: .6, scale: 1.08, stall: 'red',
    services: { blacksmith: { at: 5 } } },
  { id: 'alchemist', name: 'Simyacı Miriel', role: 'İksir', x: -5.2, z: 8.2, facing: 2.5, stall: 'blue',
    services: { alchemist: { at: 5 } } },
  { id: 'company', name: 'Ocak Bekçisi', role: 'Yoldaşlar', x: -8.8, z: -6, facing: 2.4, scale: 1.05, fire: true,
    quote: '«Kuleye tek başına çıkılmaz. Ateşin başında hep bir gönüllü bulunur.»',
    services: { party: { at: 5, used: s => s.recruits.length > 0 } } },
  { id: 'master', name: 'Usta Valen', role: 'Meslekler', x: 8.8, z: -6, facing: .5, scale: 1.05,
    services: { master: { at: 10, used: s => s.level >= 10 } } },
  { id: 'herald', name: 'Geçit Muhafızı', role: 'Kat Geçitleri', x: 17.7, z: 5.4, facing: 2.6, scale: 1.08,
    services: { herald: { at: 10 } } },
  { id: 'neris', name: 'Neris', role: 'Hafıza Ustası', x: 9.9, z: 6.4, facing: .4, scale: 1.05, stall: 'purple',
    quote: '«Kule unutmaz. Ben sadece hatırladıklarını işlerim.»',
    services: {
      forge: { at: 10, used: s => s.nerisGift || any(s.stones) || s.memories.some(m => m.attributes.length) },
      fusion: { at: 15 }, market: { at: 20 },
    } },
  { id: 'oru', name: 'Gezgin Oru', role: 'Ruhlar ve Tılsımlar', x: -5.2, z: -5.7, facing: 2.7, scale: 1.02, stall: 'green',
    quote: '«Her kafesin bir anahtarı, her anahtarın bir bedeli var.»',
    services: {
      spirits: { at: 20, used: s => any(s.spirits) }, boxes: { at: 25, used: s => any(s.boxPity) }, pact: { at: 30, used: s => !!s.pact },
    } },
];
export const SERVICE_IDS = HUB_CAST.flatMap(npc => Object.keys(npc.services));

/** Bu kişinin oyuncuya açık işleri. */
export const openServices = (npc, save) => Object.entries(npc.services)
  .filter(([, rule]) => save.lastHub >= rule.at || rule.used?.(save)).map(([id]) => id);
/** Bu kişinin bir sonraki açılacak işi: [kimlik, kat] ya da undefined. */
export const nextService = (npc, save) => {
  const open = openServices(npc, save), next = Object.entries(npc.services).find(([id]) => !open.includes(id));
  return next && [next[0], next[1].at];
};
export const hubCast = save => HUB_CAST.filter(npc => openServices(npc, save).length);
/** Oyuncunun henüz bakmadığı yeni işler. */
export const newServices = (npc, save) => openServices(npc, save).filter(id => !save.met.includes(id));
export function meet(npc, save) {
  const fresh = newServices(npc, save);
  save.met.push(...fresh);
  return fresh.length > 0;
}
