import { ATTRIBUTES, COMPANIONS, GLYPHS, MEMORIES, TIERS } from '../data/adventure.js';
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

export function attributeSlots(save, item) {
  return item.tier >= 3 || save.lastHub >= 10 ? 2 : 1;
}

export function etchAttribute(save, id, attribute) {
  const item = save.memories.find(entry => entry.id === id && entry.owner === save.characterId);
  if (!item || MEMORIES[item.template].slot !== 'weapon' || !ATTRIBUTES[attribute] || !save.stones[attribute]) return false;
  if (item.attributes.includes(attribute) || item.attributes.length >= attributeSlots(save, item)) return false;
  save.stones[attribute]--;
  item.attributes.push(attribute);
  return true;
}

export function buyStone(save, attribute) {
  if (!ATTRIBUTES[attribute] || save.essence < 3 || save.gold < 12) return false;
  save.essence -= 3;
  save.gold -= 12;
  save.stones[attribute] = (save.stones[attribute] || 0) + 1;
  return true;
}

export function recruit(save, id) {
  const companion = COMPANIONS[id];
  if (!companion || save.lastHub < companion.hub) return false;
  if (!save.recruits.includes(id)) {
    if (save.gold < companion.cost) return false;
    save.gold -= companion.cost;
    save.recruits.push(id);
  }
  save.companion = save.companion === id ? null : id;
  return true;
}

export function skillCost(level) {
  return 2 + level * 2;
}

export function skillRank(save, id) {
  return save.skillRanks?.[id] || 1;
}

export function upgradeSkill(save, id) {
  if (typeof id !== 'string' || !Object.hasOwn(SKILLS, id)) return false;
  const level = skillRank(save, id);
  const cost = skillCost(level);
  if (level >= 3 || save.essence < cost) return false;
  save.skillRanks[id] = level + 1;
  save.essence -= cost;
  return true;
}

export const glyphAvailable = (save, glyph) => !GLYPHS[glyph]?.floor || save.bossClaims.includes(GLYPHS[glyph].floor);

export function updateLoadout(save, command, value) {
  if (command === 'equip') return equipMemory(save, Number(value));
  if (command === 'salvage') return salvageMemory(save, Number(value));
  if (command === 'lock') {
    const item = save.memories.find(entry => entry.id === Number(value) && entry.owner === save.characterId);
    if (!item) return false;
    item.locked = !item.locked;
    return true;
  }
  if (command === 'upgrade') return upgradeSkill(save, value);
  if (command !== 'glyph' || typeof value !== 'string') return false;
  const [id, glyph] = value.split(':');
  const previous = save.skillGlyphs[id];
  const cost = previous ? 3 : 2;
  const skill = effectiveSkill(save, id);
  if (!skill || !Object.hasOwn(GLYPHS, glyph) || !glyphAvailable(save, glyph) || !skill.dmg && ['ember', 'frost', 'echo'].includes(glyph) ||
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
  if (s.dmg) s.dmg *= 1 + (rank - 1) * 0.11;
  if (s.heal) s.heal = Math.min(1, s.heal * (1 + (rank - 1) * 0.1));
  s.cd *= 1 - (rank - 1) * 0.065;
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
