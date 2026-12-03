import { PACTS, TITLES } from '../data/traditions.js';
import { SPIRITS } from '../data/economy.js';
import { BALANCE } from '../data/balance.js';
import { settleMastery, spendMastery } from './Mastery.js';
import { ATTRIBUTES, COMPANIONS, GLYPHS, MEMORIES, TIERS } from '../data/adventure.js';
import { classSkillOptions, CLASS_SKILL_SLOTS } from '../data/classes.js';
import { SKILLS } from '../data/skills.js';

export const GEAR_SLOTS = { weapon: 'Silah', armor: 'Zırh', charm: 'Tılsım' };

export function equipped(save, slot) {
  const item = save.memories?.find(entry => entry.id === save.gear?.[slot] && entry.owner === save.characterId);
  if (!item || MEMORIES[item.template].slot !== slot) return null;
  return { ...item, ...MEMORIES[item.template], power: Math.round(MEMORIES[item.template].stat * (1 + item.tier * 0.29)) };
}

export function addMemory(save, { template, tier, source }) {
  if (!MEMORIES[template] || !TIERS[tier]) return null;
  const item = {
    id: ++save.memorySerial, owner: save.characterId, template, tier, source,
    attributes: [], locked: false,
  };
  save.memories.push(item);
  return item;
}

export function equipMemory(save, id) {
  const item = save.memories.find(entry => entry.id === id && entry.owner === save.characterId);
  if (!item) return false;
  const slot = MEMORIES[item.template].slot;
  save.gear[slot] = save.gear[slot] === id ? null : id;
  return true;
}

export function salvageMemory(save, id) {
  const item = save.memories.find(entry => entry.id === id);
  if (!item || item.owner !== save.characterId || item.locked || Object.values(save.gear).includes(id)) return false;
  save.memories = save.memories.filter(entry => entry !== item);
  save.essence += 2 + item.tier * 2;
  return true;
}

export function canFuseMemory(save, item) {
  return item && item.owner === save.characterId && item.tier < TIERS.length - 1 &&
    !item.locked && !Object.values(save.gear).includes(item.id);
}

export function fuseMemories(save, ids, rng = Math.random) {
  if (!Array.isArray(ids) || ids.length !== 5 || new Set(ids).size !== 5) return null;
  const items = ids.map(id => save.memories.find(item => item.id === id));
  if (!items.every(item => canFuseMemory(save, item)) || items.some(item => item.tier !== items[0].tier)) return null;
  const templates = Object.keys(MEMORIES);
  const template = templates[Math.floor(rng() * templates.length)];
  const combined = addMemory(save, { template, tier: items[0].tier + 1, source: 'Hafıza Ocağı' });
  if (combined) save.memories = save.memories.filter(item => !items.includes(item));
  return combined;
}

export function attributeSlots(save, item) {
  if (item.tier === TIERS.length - 1 && save.level >= 40) return 3;
  return item.tier >= 3 || save.lastHub >= 10 ? 2 : 1;
}

export const attributeRank = (item, key) => item?.attributeRanks?.[key] || 1;
export const attributeMastery = (save, item) => item.tier >= 2 && save.lastHub >= 15 ? 3
  : item.tier >= 1 && save.lastHub >= 5 ? 2 : 1;

export function gearEffects(save) {
  const bonus = { hp: 0, mp: 0, atk: 0, def: 0, reflect: save.classId === 'bulwark' ? BALANCE.bulwarkReflect : 0, drop: 0, haste: 0 };
  const title = TITLES[save.title], pact = PACTS[save.pact];
  if (title && title.earned(save)) bonus[title.stat] += BALANCE.titleBonus;
  if (pact) { bonus[pact.stat] += BALANCE.pactGain; bonus.hp -= BALANCE.pactHealth; }
  const spirit = SPIRITS[save.activeSpirit];
  if (spirit) bonus[spirit.stat] += (save.spirits?.[save.activeSpirit] || 0) * BALANCE.spirits.step;
  const stats = { armor: { ember: 'reflect', frost: 'def', storm: 'def', leech: 'hp', fracture: 'reflect' },
    charm: { ember: 'drop', frost: 'mp', storm: 'mp', leech: 'mp', fracture: 'drop' } };
  for (const slot of Object.keys(GEAR_SLOTS)) {
    const item = equipped(save, slot);
    for (const key of item?.attributes || []) {
      const rank = attributeRank(item, key);
      if (key === 'haste') bonus.haste += BALANCE.haste[rank];
      else if (stats[slot]?.[key]) bonus[stats[slot][key]] += BALANCE.attributeStep * rank;
    }
  }
  return bonus;
}

export function attributeCost(rank) { return { gold: rank * 20, essence: rank * 3 }; }

export function etchAttribute(save, id, attribute) {
  const item = save.memories.find(entry => entry.id === id && entry.owner === save.characterId);
  if (!item || !Object.hasOwn(ATTRIBUTES, attribute) || !save.stones[attribute]) return false;
  if (item.attributes.includes(attribute) || item.attributes.length >= attributeSlots(save, item)) return false;
  save.stones[attribute]--;
  item.attributes.push(attribute);
  return true;
}

export function refineAttribute(save, id, attribute) {
  const item = save.memories.find(entry => entry.id === id && entry.owner === save.characterId);
  if (!item?.attributes.includes(attribute) || !save.stones[attribute]) return false;
  const rank = attributeRank(item, attribute), cost = attributeCost(rank);
  if (rank >= attributeMastery(save, item) || save.gold < cost.gold || save.essence < cost.essence) return false;
  save.gold -= cost.gold;
  save.essence -= cost.essence;
  save.stones[attribute]--;
  item.attributeRanks ||= {};
  item.attributeRanks[attribute] = rank + 1;
  return true;
}

export function removeAttribute(save, id, attribute) {
  const item = save.memories.find(entry => entry.id === id && entry.owner === save.characterId);
  if (!item?.attributes.includes(attribute) || save.gold < 10) return false;
  save.gold -= 10;
  item.attributes = item.attributes.filter(key => key !== attribute);
  if (item.attributeRanks) delete item.attributeRanks[attribute];
  save.stones[attribute] = (save.stones[attribute] || 0) + 1;
  return true;
}

export function attributeSynergies(attributes) {
  return [
    attributes.includes('ember') && attributes.includes('frost') && 'Buhar · Yanma, yavaşlayan hedefte güçlenir.',
    attributes.includes('storm') && attributes.includes('fracture') && 'Fırtına Çatlağı · Şimşek daha uzağa sıçrar ve ek hasar verir.',
  ].filter(Boolean);
}

export function buyStone(save, attribute) {
  if (!Object.hasOwn(ATTRIBUTES, attribute) || save.essence < 3 || save.gold < 12) return false;
  save.essence -= 3;
  save.gold -= 12;
  save.stones[attribute] = (save.stones[attribute] || 0) + 1;
  return true;
}

export function recruit(save, id) {
  const companion = COMPANIONS[id];
  if (!companion || save.lastHub < companion.hub) return false;
  if (save.companions.includes(id)) {
    save.companions = save.companions.filter(member => member !== id);
    return true;
  }
  if (save.companions.length >= BALANCE.party.limit - 1) return false;
  if (!save.recruits.includes(id)) {
    if (save.gold < companion.cost) return false;
    save.gold -= companion.cost;
    save.recruits.push(id);
  }
  save.companions.push(id);
  return true;
}

export const MAX_SKILL_RANK = 10;
export const skillLevelRequired = (rank) => rank <= 2 ? 1 : 8 + (rank - 3) * 7;

export function skillCost(rank) {
  return 4 + (rank - 1) * 4 + Math.floor((rank - 1) ** 2 * 1.4);
}

function knownSkill(save, id) {
  return CLASS_SKILL_SLOTS.some(slot => classSkillOptions(save.classId, slot).includes(id));
}

export function selectSkill(save, slot, id) {
  const options = classSkillOptions(save.classId, slot);
  if (!options.length || id !== null && !options.includes(id)) return false;
  save.skillLoadouts ||= {};
  const current = save.skillLoadouts[save.classId] ||= {};
  if (current[slot] === id) return false;
  current[slot] = id;
  return true;
}

export function skillRank(save, id) {
  return save.skillRanks?.[id] || 1;
}

export function upgradeSkill(save, id) {
  if (typeof id !== 'string' || !knownSkill(save, id)) return false;
  const level = skillRank(save, id);
  const cost = skillCost(level);
  if (level >= MAX_SKILL_RANK || save.level < skillLevelRequired(level + 1) || save.essence < cost) return false;
  save.skillRanks[id] = level + 1;
  save.essence -= cost;
  return true;
}

export const glyphAvailable = (save, glyph) => !GLYPHS[glyph]?.floor || save.bossClaims.includes(GLYPHS[glyph].floor);

export function updateLoadout(save, command, value) {
  if (command === 'title' && Object.hasOwn(TITLES,value) && TITLES[value].earned(save)) {
    save.title = save.title === value ? null : value;
    return true;
  }
  if (command === 'mastery') return spendMastery(save, value);
  if (command === 'masteryAuto' && save.level === 99) {
    save.mastery.auto = !save.mastery.auto;
    settleMastery(save);
    return true;
  }
  if (command === 'equip') return equipMemory(save, Number(value));
  if (command === 'salvage') return salvageMemory(save, Number(value));
  if (command === 'lock') {
    const item = save.memories.find(entry => entry.id === Number(value) && entry.owner === save.characterId);
    if (!item) return false;
    item.locked = !item.locked;
    return true;
  }
  if (command === 'upgrade') return upgradeSkill(save, value);
  if (command === 'selectSkill' && typeof value === 'string') {
    const [slot, id] = value.split(':');
    return selectSkill(save, slot, id === 'none' ? null : id);
  }
  if (command !== 'glyph' || typeof value !== 'string') return false;
  const [id, glyph] = value.split(':');
  const previous = save.skillGlyphs[id];
  const cost = previous ? 3 : 2;
  const skill = effectiveSkill(save, id);
  if (!skill || !knownSkill(save, id) || !Object.hasOwn(GLYPHS, glyph) || !glyphAvailable(save, glyph) || !skill.dmg && ['ember', 'frost', 'echo'].includes(glyph) ||
    previous === glyph || save.essence < cost) return false;
  save.essence -= cost;
  save.skillGlyphs[id] = glyph;
  return true;
}

export function effectiveSkill(save, id) {
  if (typeof id !== 'string' || !Object.hasOwn(SKILLS, id)) return null;
  const base = SKILLS[id];
  const rank = skillRank(save, id);
  const glyph = save.skillGlyphs?.[id];
  const s = { ...base, rank, glyph, effects: { ...base.effects } };
  if (s.combo) s.desc += ' İlk vuruştan sonra tuşa 0,27–0,95 sn içinde yeniden basarak ikinci ve üçüncü kesiği yap.';
  if (s.dmg) s.dmg *= 1 + Math.min(2, rank - 1) * .10 + Math.max(0, rank - 3) * .045;
  if (s.heal) s.heal = Math.min(1, s.heal * (1 + (rank - 1) * .045));
  s.cd *= 1 - (rank - 1) * .026;
  if (glyph === 'surge') { s.cd *= 0.83; s.mana = Math.ceil(s.mana * 0.8); }
  if (glyph === 'spread') {
    if (s.radius) s.radius *= 1.26;
    if (s.angle) s.angle = Math.min(170, s.angle * 1.22);
    if (s.duration) s.duration *= 1.14;
    if (s.distance) s.distance *= 1.16;
  }
  if (glyph === 'ember' && s.dmg) {
    s.effects.dot = { dmg: 0.09, dur: 2.4 };
    s.color = GLYPHS.ember.color;
    if (id === 'piercing_arrow') {
      s.name = 'Ateşli Ok';
      s.desc = 'Düşmanları delip geçen, isabet ettiği hedefleri yakan ok.';
      s.pierce = true;
    }
  }
  if (glyph === 'echo' && s.dmg && glyphAvailable(save, glyph)) { s.echo = true; s.color = GLYPHS.echo.color; }
  if (glyph === 'frost' && s.dmg) {
    s.effects.slow = { pct: 0.27, dur: 2.0 };
    s.color = GLYPHS.frost.color;
  }
  s.cd = Math.max(base.cd * (1 - BALANCE.hasteCap), s.cd * (1 - Math.min(BALANCE.hasteCap, gearEffects(save).haste)));
  return s;
}

export function gearLook(save, baseLook) {
  const weapon = equipped(save, 'weapon');
  const armor = equipped(save, 'armor');
  const element = ATTRIBUTES[weapon?.attributes[0]];
  const originalWeapon = baseLook.weapon;
  const styleGroup = (name) => name === 'bow' ? 'bow' : name === 'staff' || name === 'scythe' ? 'focus' : 'melee';
  const style = weapon?.style && styleGroup(weapon.style) === styleGroup(originalWeapon) ? weapon.style : originalWeapon;
  return { ...baseLook, ...(armor && { body: armor.color || 0x68594b, plated: true }),
    ...(weapon && { weapon: style }), ...(element && { edge: element.color }) };
}
