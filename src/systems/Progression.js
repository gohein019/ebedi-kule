// Seviye, deneyim ve stat hesapları.
import { BALANCE } from '../data/balance.js';
import { CLASSES } from '../data/classes.js';
import { equipped } from './Adventure.js';

export const MAX_LEVEL = 99;

export function xpToNext(level) {
  return Math.round(20 + 12 * Math.pow(level, 1.5));
}

/** Seviye + sınıf + ekipmandan nihai statlar. */
export function computeStats(save) {
  const L = save.level;
  const c = CLASSES[save.classId] || CLASSES.novice;
  const base = {
    hp: 100 + 18 * (L - 1),
    mp: 50 + 6 * (L - 1),
    atk: 10 + 2.2 * (L - 1),
    def: 2 + 0.8 * (L - 1),
    spd: 6,
  };
  const weaponMemory = equipped(save, 'weapon');
  const armorMemory = equipped(save, 'armor');
  const charm = equipped(save, 'charm');
  const fleet = [armorMemory, charm].some(item => item?.trait === 'fleet');
  const weapon = 1 + save.weaponLv * 0.08;
  const armor = 1 + save.armorLv * 0.08;
  return {
    maxHp: Math.round((base.hp + (armorMemory?.power || 0) * 2) * c.mult.hp * armor),
    maxMp: Math.round((base.mp + (charm?.power || 0)) * c.mult.mp),
    atk: Math.round((base.atk + (weaponMemory?.power || 0)) * c.mult.atk * weapon),
    def: Math.round((base.def + (armorMemory?.power || 0) / 4) * c.mult.def * armor),
    spd: base.spd * c.mult.spd * (fleet ? 1.08 : 1),
    hpRegen: 0.6 + L * 0.08,
    mpRegen: 1.2 + L * 0.1,
    crit: 0.08 + (c.id === 'assassin' ? 0.17 : c.id === 'archer' || c.id === 'ranger' ? 0.07 : 0),
  };
}

/** XP ekle; seviye atlanırsa atlanan seviye sayısını döndürür. */
export function addXp(save, amount) {
  let ups = 0;
  save.xp += amount;
  while (save.level < MAX_LEVEL && save.xp >= xpToNext(save.level)) {
    save.xp -= xpToNext(save.level);
    save.level++;
    ups++;
  }
  return ups;
}

/** Demirci yükseltme ücretleri. */
const forge = BALANCE.forge;
export const FORGE_CAP = forge.cap;
export function upgradeCost(level) {
  const step = Math.max(0, level - forge.advanced + 1);
  return step ? { gold: forge.advancedGold + forge.curve * step ** 2, essence: forge.essenceStep * step }
    : { gold: forge.baseGold + forge.goldStep * level, essence: 0 };
}
export function buyUpgrade(save, key) {
  if (!['weaponLv', 'armorLv'].includes(key) || save[key] >= FORGE_CAP) return false;
  const cost = upgradeCost(save[key]);
  if (save.gold < cost.gold || save.essence < cost.essence) return false;
  save.gold -= cost.gold;
  save.essence -= cost.essence;
  save[key]++;
  return true;
}
export const POTION_PRICES = { hp: 15, mp: 12 };
