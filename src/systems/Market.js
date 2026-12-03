import { BALANCE } from '../data/balance.js';
import { SPIRITS } from '../data/economy.js';
import { MEMORIES } from '../data/adventure.js';
import { seeded } from '../core/math.js';
import { addMemory } from './Adventure.js';

export function marketFloor(s) { return Math.max(1,s.maxFloor); }
export function refreshMarket(s) {
  if (s.market.floor !== marketFloor(s)) s.market = { floor: marketFloor(s), revision: 0, sold: [] };
}
export function offers(s) {
  let seed = s.market.floor * 3109 + s.market.revision * 877;
  for (const c of s.characterId) seed = (Math.imul(seed,31) + c.charCodeAt(0)) >>> 0;
  const random = seeded(seed), templates = Object.keys(MEMORIES), cfg = BALANCE.market;
  return Array.from({ length: cfg.size }, (_,index) => {
    const roll = random(), ceiling = cfg.unlocks.filter(f => s.market.floor >= f).length - 1;
    const tier = Math.min(ceiling, cfg.cumulative.findIndex(limit => roll < limit));
    const template = templates.splice(Math.floor(random() * templates.length),1)[0];
    return { index, template, tier, gold: cfg.gold[tier], essence: cfg.essence[tier] };
  });
}
const canPay = (s,cost) => s.gold >= cost.gold && s.essence >= cost.essence;
function pay(s,cost) { s.gold -= cost.gold; s.essence -= cost.essence; }

export function buyOffer(s, index) {
  refreshMarket(s);
  const item = offers(s)[index];
  if (!item || s.market.sold.includes(index) || !canPay(s,item)) return false;
  pay(s,item); s.market.sold.push(index);
  return addMemory(s,{...item,source:'Hafıza Marketi'});
}
export function rerollMarket(s) {
  refreshMarket(s);
  if (s.gold < BALANCE.market.reroll) return false;
  s.gold -= BALANCE.market.reroll;
  s.market.revision++; s.market.sold=[];
  return true;
}

export function openBox(s, id, rng = Math.random) {
  if (!Object.hasOwn(BALANCE.boxes,id)) return null;
  const box=BALANCE.boxes[id];
  if (s.gold < box.cost) return null;
  const roll=rng(), misses=s.boxPity[id] || 0;
  const rank = misses >= BALANCE.boxPity - 1 || roll < box.top ? 2 : roll < box.top + box.mid ? 1 : 0;
  const [gold,essence] = box.prizes[rank];
  s.gold += gold - box.cost;
  s.essence += essence;
  s.boxPity[id] = rank === 2 ? 0 : misses+1;
  return { rank,gold,essence };
}

export function spiritPrice(level) {
  const cfg=BALANCE.spirits;
  return level ? {gold:cfg.feedGold*level,essence:cfg.feedEssence*level} : cfg.adopt;
}
export function feedSpirit(s,id) {
  if (!Object.hasOwn(SPIRITS,id)) return false;
  const level=s.spirits[id] || 0, cost=spiritPrice(level);
  if (level >= BALANCE.spirits.cap || !canPay(s,cost)) return false;
  pay(s,cost); s.spirits[id]=level+1;
  if (!s.activeSpirit) s.activeSpirit=id;
  return true;
}
export function selectSpirit(s,id) {
  if (!Object.hasOwn(SPIRITS,id) || !s.spirits[id]) return false;
  s.activeSpirit=s.activeSpirit === id ? null : id;
  return true;
}
