import { hubCast, openServices, SERVICE_IDS } from '../data/hub.js';
import { PACTS, TITLES } from '../data/traditions.js';
import { SPIRITS } from '../data/economy.js';
import { BALANCE } from '../data/balance.js';
import { settleMastery, STAT_LABELS } from '../systems/Mastery.js';
import { ATTRIBUTES, COMPANIONS, GLYPHS, MEMORIES, TIERS } from '../data/adventure.js';
import { SKILLS } from '../data/skills.js';
import { classSkillOptions, CLASS_SKILL_SLOTS, CLASSES } from '../data/classes.js';

const KEY = 'kule_save_v1';
const integer = (value, fallback = 0) => Number.isSafeInteger(value) && value >= 0 ? value : fallback;
const records = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const makeId = () => globalThis.crypto?.randomUUID?.() || `kule-${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function newSave(name) {
  return migrateSave({
    version: 4, name, level: 1, classId: 'novice', floor: 1, maxFloor: 1,
    potions: { hp: 3, mp: 2 }, createdAt: Date.now(),
  });
}

export function migrateSave(raw) {
  const s = records(raw);
  const lastHub = integer(s.lastHub);
  const characterId = typeof s.characterId === 'string' && s.characterId ? s.characterId : makeId();
  const memories = [];
  const ids = new Set();
  for (const item of Array.isArray(s.memories) ? s.memories : []) {
    if (!item || item.owner !== characterId || !Object.hasOwn(MEMORIES, item.template) || !TIERS[item.tier] ||
      !Number.isSafeInteger(item.id) || item.id < 1 || ids.has(item.id)) continue;
    ids.add(item.id);
    const attributes = [...new Set(Array.isArray(item.attributes) ? item.attributes.filter(a => Object.hasOwn(ATTRIBUTES, a)) : [])].slice(0, 3);
    const attributeRanks = Object.fromEntries(attributes.map(key => [key, Math.max(1, Math.min(3, integer(item.attributeRanks?.[key], 1)))]));
    memories.push({ ...item, attributes, ...(attributes.length && { attributeRanks }) });
  }
  const serial = memories.reduce((n, item) => Math.max(n, item.id), integer(s.memorySerial));
  const legacy = s.version === 1 && lastHub >= 5 && memories.length === 0;
  if (legacy) {
    const classId = CLASSES[s.classId]?.id;
    const template = ['archer', 'ranger', 'assassin'].includes(classId) ? 'flint_bow'
      : ['cleric', 'druid', 'elementalist', 'mage', 'necromancer', 'high_priest'].includes(classId) ? 'ember_sling' : 'bent_blade';
    memories.push({ id: serial + 1, owner: characterId, template, tier: 1, source: 'Sığınak arşivi', attributes: [], locked: false });
  }
  const gear = Object.fromEntries(['weapon', 'armor', 'charm'].map(slot => [
    slot, memories.find(item => item.id === s.gear?.[slot] && MEMORIES[item.template].slot === slot)?.id ?? null,
  ]));
  const floor = Math.max(1, integer(s.floor, 1));
  const starterClaimed = legacy || !!s.starterClaimed || memories.some(item => item.source === 'İlk kat');
  const recruits = Array.isArray(s.recruits) ? [...new Set(s.recruits.filter(id => Object.hasOwn(COMPANIONS, id)))] : [];
  const save = {
    title: Object.hasOwn(TITLES,s.title) ? s.title : null, pact: Object.hasOwn(PACTS,s.pact) ? s.pact : null,
    riftClaims: [...new Set((Array.isArray(s.riftClaims) ? s.riftClaims : []).filter(n => Number.isSafeInteger(n) && n > 0))],
    market: { floor: integer(s.market?.floor), revision: integer(s.market?.revision),
      sold: [...new Set((Array.isArray(s.market?.sold) ? s.market.sold : []).filter(n => Number.isInteger(n) && n >= 0 && n < BALANCE.market.size))] },
    boxPity: Object.fromEntries(Object.keys(BALANCE.boxes).map(id => [id,Math.min(BALANCE.boxPity-1, integer(s.boxPity?.[id]))])),
    spirits: Object.fromEntries(Object.keys(SPIRITS).filter(id => integer(s.spirits?.[id]) > 0).map(id => [id, Math.min(BALANCE.spirits.cap, s.spirits[id])])),
    activeSpirit: Object.hasOwn(SPIRITS, s.activeSpirit) && integer(s.spirits?.[s.activeSpirit]) ? s.activeSpirit : null,
    chest: { floor: integer(s.chest?.floor), misses: Math.min(5, integer(s.chest?.misses)), opened: !!s.chest?.opened,
      found: !!s.chest?.found, claims: [...new Set((Array.isArray(s.chest?.claims) ? s.chest.claims : []).filter(n => Number.isSafeInteger(n) && n > 0))] },
    mastery: { stats: Object.fromEntries(Object.keys(STAT_LABELS).map(k => [k, integer(s.mastery?.stats?.[k])])),
      points: Math.min(4096, integer(s.mastery?.points)), auto: s.mastery?.auto === true },
    version: 4, characterId, name: typeof s.name === 'string' ? s.name.slice(0, 18) || 'Maceracı' : 'Maceracı',
    level: Math.min(99, Math.max(1, integer(s.level, 1))), xp: integer(s.xp),
    classId: CLASSES[s.classId]?.id || 'novice', floor, maxFloor: Math.max(floor, integer(s.maxFloor, 1)), lastHub,
    gold: integer(s.gold), weaponLv: integer(s.weaponLv), armorLv: integer(s.armorLv),
    potions: { hp: integer(s.potions?.hp, 3), mp: integer(s.potions?.mp, 2) }, killed: integer(s.killed),
    createdAt: integer(s.createdAt, Date.now()), essence: integer(s.essence, s.version === 1 && lastHub >= 5 ? 8 : 0),
    memories, memorySerial: memories.reduce((n, item) => Math.max(n, item.id), integer(s.memorySerial)),
    gear, stones: Object.fromEntries(Object.keys(ATTRIBUTES).map(key => [key, integer(s.stones?.[key])])),
    skillRanks: Object.fromEntries(Object.entries(records(s.skillRanks)).filter(([id, n]) => Object.hasOwn(SKILLS, id) && Number.isInteger(n) && n >= 1 && n <= 10)),
    skillGlyphs: Object.fromEntries(Object.entries(records(s.skillGlyphs)).filter(([id, glyph]) => Object.hasOwn(SKILLS, id) && Object.hasOwn(GLYPHS, glyph))),
    skillLoadouts: Object.fromEntries(Object.entries(records(s.skillLoadouts))
      .filter(([id]) => Object.hasOwn(CLASSES, id))
      .map(([id, slots]) => [id, Object.fromEntries(CLASS_SKILL_SLOTS
        .filter(slot => slots?.[slot] === null || classSkillOptions(id, slot).includes(slots?.[slot]))
        .map(slot => [slot, slots[slot]]))])),
    bossClaims: Array.isArray(s.bossClaims) ? [...new Set(s.bossClaims.filter(f => Number.isInteger(f) && f > 0))] : [],
    eventClaims: Array.isArray(s.eventClaims) ? [...new Set(s.eventClaims.filter(f => Number.isInteger(f) && f > 0))] : [],
    starterClaimed, nerisGift: !!s.nerisGift,
    recruits, companions: [...new Set((Array.isArray(s.companions) ? s.companions : [s.companion]).filter(id => recruits.includes(id)))].slice(0, 2),
  };
  if (save.title && !TITLES[save.title].earned(save)) save.title = null;
  // Eski kayıtlar açık olan işleri zaten tanır, hepsinde yenilik işareti çıkmasın.
  save.met = Array.isArray(s.met) ? [...new Set(s.met.filter(id => SERVICE_IDS.includes(id)))]
    : lastHub ? hubCast(save).flatMap(npc => openServices(npc, save)) : [];
  settleMastery(save);
  return save;
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? migrateSave(JSON.parse(raw)) : null;
  } catch { return null; }
}

export function writeSave(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* depolama kapalı */ }
}

export function clearSave() { localStorage.removeItem(KEY); }

export function exportSave(save) {
  return JSON.stringify({ game: 'ebedi-kule', format: 1, save: migrateSave(save) }, null, 2);
}

export function parseBackup(text) {
  const file = JSON.parse(text);
  const s = file?.game === 'ebedi-kule' && file.format === 1 ? file.save : null;
  if (!s || !Number.isInteger(s.version) || s.version < 1 || s.version > 4 ||
      typeof s.name !== 'string' || !Number.isSafeInteger(s.level) || s.level < 1 ||
      !Number.isSafeInteger(s.floor) || s.floor < 1) throw Error('Geçerli bir Ebedi Kule kaydı seç.');
  return migrateSave(s);
}

export function restoreBackup(save, storage = localStorage) {
  const previous = storage.getItem(KEY);
  if (previous) storage.setItem(KEY + '_onceki', previous);
  storage.setItem(KEY, JSON.stringify(save));
}
