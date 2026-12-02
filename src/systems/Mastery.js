import { BALANCE } from '../data/balance.js';

export const STAT_LABELS = { hp: 'Can', mp: 'Mana', atk: 'Saldırı', def: 'Savunma' };
export const xpToNext = level => Math.round(20 + 12 * level ** 1.5);
export function masteryThreshold(mastery) {
  const earned = Object.values(mastery.stats).reduce((n, p) => n + p, mastery.points);
  return Math.round(xpToNext(98) * BALANCE.masteryGrowth ** earned);
}

export function spendMastery(save, stat) {
  if (save.level !== 99 || !Object.hasOwn(STAT_LABELS, stat) || !save.mastery.points) return false;
  save.mastery.stats[stat]++;
  save.mastery.points--;
  return true;
}

export function settleMastery(save) {
  if (save.level !== 99) return;
  let threshold = masteryThreshold(save.mastery);
  while (save.xp >= threshold) {
    save.xp -= threshold;
    save.mastery.points++;
    threshold = masteryThreshold(save.mastery);
  }
  if (save.mastery.auto) {
    const stats = save.mastery.stats;
    while (save.mastery.points > 0) {
      const lowest = Object.keys(STAT_LABELS).reduce((a,b) => stats[a] <= stats[b] ? a : b);
      spendMastery(save, lowest);
    }
  }
}
