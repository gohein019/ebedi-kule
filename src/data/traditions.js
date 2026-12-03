export const TITLES = {
  pilgrim: { name:'Geçit Yolgöstereni', note:'5. kat bossunu yen', stat:'hp', earned:s=>s.bossClaims.includes(5) },
  lantern: { name:'Yankı Avcısı', note:'100 düşman yen', stat:'atk', earned:s=>s.killed>=100 },
  keeper: { name:'Anahtar Muhafızı', note:'Üç farklı kat sandığı aç', stat:'def', earned:s=>s.chest.claims.length>=3 },
};
export const PACTS = {
  thorn: { name:'Diken Kalbi', benefit:'saldırı', stat:'atk' },
  glass: { name:'Cam Kehanet', benefit:'Hafıza düşme olasılığı', stat:'drop' },
};
