// Tek oyunculu ve ortak savaş aynı denge değerlerini kullanır.
export const BALANCE = {
  party: { limit: 3, hp: .34, bossHp: .48, atk: .09 },
  chest: { chance: .25, pity: 6, repeat: .28, gold: 12, perFloor: 2, essence: 4, repeatEssence: 1 },
  floorBuffs: { starts: [6, 20, 40], speed: .16, armor: .24, regen: .004, rage: .22, lowHp: .33, radius: 2.1, delay: .85, burst: .8 },
  boss: { tierSpan: 10, maxTier: 5, tempo: .12, thirdHealth: .25, thirdTempo: 1.24, reward: .19, essence: 2 },
  masteryGrowth: 1.02, statStep: { hp: 18, mp: 6, atk: 2.2, def: .8 },
  haste: [0, .06, .09, .12], hasteCap: .40, attributeStep: .03,
  roleRegen: { trailwarden: .003, astralist: .014 }, bulwarkReflect: .07,
  forge: { cap: 30, advanced: 12, baseGold: 18, goldStep: 8, advancedGold: 110, curve: 5, essenceStep: 2 },
};
