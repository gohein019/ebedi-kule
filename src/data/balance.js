// Tek oyunculu ve ortak savaş aynı denge değerlerini kullanır.
export const BALANCE = {
  titleBonus: .02, pactGain: .09, pactHealth: .12,
  combo: { earliest: .27, latest: .95, mana: .32, damage: [.34,.50] },
  rift: { start: 7, chance: .17, radius: 6, hp: 1.55, atk: 1.18, gold: 28, essence: 5 },
  market: { size: 4, reroll: 45, gold: [35,80,165,360,1050], essence: [2,5,10,22,65],
    unlocks: [1,5,10,20,40], cumulative: [.36,.69,.91,.98,1] },
  boxPity: 30, essenceValue: 4,
  boxes: {
    bronze: { name: 'Bakır Kutu', cost: 80, mid: .23, top: .03, prizes: [[8,0],[14,5],[95,6]] },
    silver: { name: 'Gümüş Kutu', cost: 240, mid: .26, top: .035, prizes: [[20,1],[38,14],[320,15]] },
    astral: { name: 'Yıldız Kutusu', cost: 720, mid: .28, top: .04, prizes: [[60,3],[100,35],[1000,35]] },
  },
  spirits: { cap: 10, step: .012, adopt: { gold: 60, essence: 5 }, feedGold: 14, feedEssence: 2 },
  // Savuruş: tempo temel saldırı hızını, damage tek vuruşu çarpar. Üçüncü vuruş ağırdır.
  swing: { tempo: 1.6, damage: .78, cleave: .6, arc: 2.1, heavy: 1.5, chain: .95, push: 8, heavyPush: 13, slow: .5, hold: .3 },
  shot: { tempo: 1.15, damage: 1, assist: .2, push: 4 },
  flinch: .17, mercy: .4,
  party: { limit: 3, hp: .34, bossHp: .48, atk: .09 },
  chest: { chance: .25, pity: 6, repeat: .28, gold: 12, perFloor: 2, essence: 4, repeatEssence: 1 },
  floorBuffs: { starts: [6, 20, 40], speed: .16, armor: .24, regen: .004, rage: .22, lowHp: .33, radius: 2.1, delay: .85, burst: .8 },
  boss: { tierSpan: 10, maxTier: 5, tempo: .12, thirdHealth: .25, thirdTempo: 1.24, reward: .19, essence: 2 },
  masteryGrowth: 1.02, statStep: { hp: 18, mp: 6, atk: 2.2, def: .8 },
  haste: [0, .06, .09, .12], hasteCap: .40, attributeStep: .03,
  roleRegen: { trailwarden: .003, astralist: .014 }, bulwarkReflect: .07,
  forge: { cap: 30, advanced: 12, baseGold: 18, goldStep: 8, advancedGold: 110, curve: 5, essenceStep: 2 },
};
