import { BALANCE } from '../data/balance.js';
import { dist } from '../core/math.js';

export function canFightInRift(source, target) {
  const attacker = source?.owner || source;
  const defender = target?.owner || target;
  if (target?.riftGuard) return !!attacker?.inRift;
  if (source?.riftGuard) return !!defender?.inRift;
  return true;
}

export function rollRift(level, floor, rng=Math.random) {
  const cfg=BALANCE.rift;
  if (level.cfg.boss || floor<cfg.start || rng()>=cfg.chance) return null;
  const z=level.H*.55;
  const x=[level.W*.23,level.W*.76,level.W*.5].find(x=>!level.blocked(x,z,1.5));
  return x==null ? null : {x,z};
}

export function enterRift(world, player) {
  const r=world.rift, cfg=BALANCE.rift;
  if (!r || !player.alive || dist(r.x,r.z,player.x,player.z)>cfg.radius || player.save.riftClaims.includes(world.floor)) return false;
  if (player.inRift) { player.inRift = false; return true; }
  if (dist(r.x,r.z,player.x,player.z)>=3) return false;
  player.inRift=true;
  if (!world.units.some(u=>u.alive && u.riftGuard)) {
    const u=world.spawnUnit(world.level.cfg.biome.enemies[0],r.x+2,r.z,{rank:'elite'});
    u.riftGuard = true; u.name = 'Yarık Nöbetçisi';u.basePartyHp*=cfg.hp;u.maxHp*=cfg.hp;u.hp=u.maxHp;
    u.basePartyAtk*=cfg.atk;u.atk*=cfg.atk;u.aggro=true;
  }
  return true;
}
export function leaveRiftArea(world) {
  if (!world.rift) return;
  for (const p of world.units) {
    if (p.save && p.inRift && (!p.alive || dist(p.x,p.z,world.rift.x,world.rift.z)>BALANCE.rift.radius)) p.inRift=false;
  }
  if (!world.units.some(p=>p.save && p.alive && p.inRift)) {
    for (const u of world.units) if (u.riftGuard) u.alive=false;
  }
}
export function awardRift(view) {
  const p=view.player, s=p.save;
  if (!p.inRift || !p.alive || s.riftClaims.includes(view.floor)) return false;
  p.inRift=false;s.riftClaims.push(view.floor);
  s.gold+=BALANCE.rift.gold;s.essence+=BALANCE.rift.essence;
  view.hud.toast(`Yarık kapandı · +${BALANCE.rift.gold} altın · +${BALANCE.rift.essence} öz`);
  view.persist();return true;
}
