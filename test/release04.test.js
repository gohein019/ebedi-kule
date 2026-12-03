import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, migrateSave } from '../src/core/Save.js';
import { Player } from '../src/entities/Player.js';
import { NetClient } from '../src/net/NetClient.js';
import { buyUpgrade } from '../src/systems/Progression.js';
import { BattleRoom } from '../src/server/BattleRoom.js';

test('ağ karesi oyuncunun hareket metodunu, kimliğini ve yerel buff verisini korur', () => {
  const save = newSave('Ada'), player = new Player(save), originalId = player.id;
  const net = Object.create(NetClient.prototype);
  Object.assign(net, { game: { save, player, level: {portal:{}}, projectiles: [], fx: {}, hud: {}, adventureModal: {} },
    units: new Map(), peers: new Map(), serverSeq: -1 });
  const room = new BattleRoom('party:TEST:floor:45', 45);
  room.join('a', 'aaaaaaaaaaaaaaaa', save, message => {
    const { save: ignored, ...frame } = message;
    net.applyBattleState(frame);
  });
  assert.equal(player.id, originalId);
  assert.equal(typeof player.rooted, 'function');
  assert.ok(Array.isArray(player.buffs));
  const x = player.x;
  player.moveToward(x + 2, player.z, .1, 1);
  assert.ok(player.x > x);
});
test('demirci iki kaynağı birlikte alır ve +30 sınırını korur', () => {
  const s = Object.assign(newSave('Ada'), { weaponLv: 29, gold: 2000, essence: 35 });
  assert.equal(buyUpgrade(s,'weaponLv'),false);
  s.essence++;
  assert.ok(buyUpgrade(s,'weaponLv'));
  assert.deepEqual([s.weaponLv,s.gold,s.essence], [30,270,0]);
  assert.equal(buyUpgrade(s,'weaponLv'),false);
  assert.equal(migrateSave({...s,version:3}).version,4);
});

import { exportSave, parseBackup, restoreBackup } from '../src/core/Save.js';
test('kayıt aktarımı karakteri korur, yabancı dosyayı reddeder ve önceki kaydı yedekler', () => {
  const s = newSave('Aktarım');
  assert.deepEqual(parseBackup(exportSave(s)),s);
  assert.throws(() => parseBackup('{}'));
  const db = new Map([['kule_save_v1', 'önceki']]);
  restoreBackup(s, { getItem:k=>db.get(k), setItem:(k,v)=>db.set(k,v) });
  assert.equal(db.get('kule_save_v1_onceki'),'önceki');
  assert.equal(JSON.parse(db.get('kule_save_v1')).characterId,s.characterId);
});

import { xpToNext, masteryThreshold, spendMastery, settleMastery } from '../src/systems/Mastery.js';
import { addMemory, effectiveSkill, equipMemory, etchAttribute, gearEffects } from '../src/systems/Adventure.js';
import { computeStats } from '../src/systems/Progression.js';
import { canChangeClass, classSkillOptions } from '../src/data/classes.js';
test('99 eski deneyimi puana çevirir, elle veya dengeli otomatik dağıtır', () => {
  const s = migrateSave({ ...newSave('Usta'), version:3, level:99, xp:xpToNext(98)*4 });
  assert.equal(s.mastery.points,3);
  const cost=masteryThreshold(s.mastery), start=computeStats(s).maxHp;
  assert.ok(spendMastery(s,'hp')); assert.equal(computeStats(s).maxHp-start,18);
  assert.equal(masteryThreshold(s.mastery),cost);
  s.mastery.auto=true; settleMastery(s); assert.equal(s.mastery.points,0);
  assert.equal(s.mastery.stats.mp,1); assert.deepEqual(migrateSave(s),s);
  for (const role of ['trailwarden','bulwark','astralist']) {
    assert.ok(canChangeClass(s,role,true));
    assert.equal(canChangeClass(s,role,false), false);
    assert.equal(classSkillOptions(role,'Q').length,2);
  }
});
test('üç ekipman yuvasında İvme çalışır ve toplam bekleme indirimi %40 ile sınırlıdır', () => {
  const s = newSave('Saatçi'); s.level=99; s.lastHub=20;
  const original=effectiveSkill(s,'silver_cross').cd;
  for(const template of ['bent_blade','guard_coat','silk_pin']){
    const item=addMemory(s,{template,tier:4,source:'Test'});
    s.stones.haste++; assert.ok(etchAttribute(s,item.id,'haste')); item.attributeRanks={haste:3};
    assert.ok(equipMemory(s,item.id));
  }
  assert.ok(Math.abs(gearEffects(s).haste-.36)<.00001);
  assert.ok(Math.abs(effectiveSkill(s,'silver_cross').cd-original*.64)<.00001);
  s.skillGlyphs.silver_cross='surge';
  assert.equal(effectiveSkill(s,'silver_cross').cd,original*.6);
});

import { floorBuffs, visitChest } from '../src/world/FloorRules.js';
import { bossTier } from '../src/data/enemies.js';
test('sandık altıncı katta garanti, iki kişiye ayrı ve tekrarda azalan ödül verir', () => {
  const a=newSave('A'), b=newSave('B');
  for(let i=1;i<=5;i++) assert.equal(visitChest(a,i,.99),false);
  const room=new BattleRoom('party:SANDIK:floor:6',6); room.chestRoll=.99;
  room.join('a','aaaaaaaaaaaaaaaa',a,()=>{});room.join('b','bbbbbbbbbbbbbbbb',b,()=>{});
  for(const [key,r] of room.players){
    Object.assign(r.player,room.chestPoint);
    room.command(r.id,{action:'chest'});room.command(r.id,{action:'chest'});
    assert.deepEqual(r.player.save.chest.claims,[6]);assert.equal(r.player.save.gold,24);
    assert.equal(r.player.save.essence,4);
  }
  const repeat=room.players.get('aaaaaaaaaaaaaaaa').player.save;
  visitChest(repeat,7,.95);visitChest(repeat,6,0);room.command('a',{action:'chest'});
  assert.equal(repeat.gold,30);assert.equal(repeat.essence,5);
});
test('gerçek oyuncular üç koltukta önce gelir, ayrıldığında yoldaşlar döner ve düşman can oranı korunur', () => {
  const a=migrateSave({ ...newSave('A'),companions:undefined,companion:'teyra',recruits:['teyra','silen'] });
  assert.deepEqual(a.companions,['teyra']); a.companions.push('silen');
  const r=new BattleRoom('party:UC:floor:25',25), g=r.game;
  g.boss.hp*=.4; const base=g.boss.maxHp;
  for(let i=0;i<3;i++){
    assert.ok(r.join(String(i),'key'+i,i ? newSave('B') : a,()=>{}));
    assert.equal(g.units.filter(u=>u.isCompanion).length,2-i);
    assert.equal(g.partySize,3); assert.ok(Math.abs(g.boss.hp/g.boss.maxHp-.4)<.000001);
  }
  assert.ok(g.boss.maxHp>base);assert.equal(r.join('3','key3',newSave('D'),()=>{}),false);
  r.leave('1'); assert.equal(g.units.filter(u=>u.isCompanion).length,1);
  g.boss.hp=g.boss.maxHp*.24;g.boss.update(.02,g);assert.ok(g.boss.thirdPhase);assert.ok(g.fx.zones.length);
  assert.deepEqual([5,15,25,35,45].map(bossTier),[1,2,3,4,5]);
  assert.deepEqual([5,6,20,40].map(f=>floorBuffs(f).length),[0,1,2,3]);
});

import { BALANCE } from '../src/data/balance.js';
import { buyOffer, feedSpirit, offers, openBox, refreshMarket, rerollMarket, selectSpirit } from '../src/systems/Market.js';
test('vitrin kayıtta sabit, satın alınan eşya tekil ve yeni katta stok yenilenir', () => {
  const s=Object.assign(newSave('Pazar'),{gold:10000,essence:1000,maxFloor:41});
  refreshMarket(s); const stock=offers(s);
  assert.deepEqual(offers(migrateSave(s)),stock);
  assert.ok(buyOffer(s,0));assert.equal(buyOffer(s,0),false);
  assert.ok(rerollMarket(s));assert.deepEqual(s.market.sold,[]);
  s.maxFloor++;refreshMarket(s);assert.equal(s.market.revision,0);
});
test('üç kutunun garantisi ve altın eşdeğeri beklenen değeri doğrulanır', () => {
  const s=Object.assign(newSave('Kutu'),{gold:100000});
  for(const [id,b] of Object.entries(BALANCE.boxes)){
    for(let i=0;i<29;i++)assert.equal(openBox(s,id,()=>.99).rank,0);
    assert.equal(openBox(s,id,()=>.99).rank,2);assert.equal(s.boxPity[id],0);
    const top=b.top/(1-(1-b.top)**BALANCE.boxPity),mid=(1-top)*b.mid/(1-b.top);
    const value=b.prizes.reduce((sum,[g,e],i)=>sum+[1-top-mid,mid,top][i]*(g+e*BALANCE.essenceValue),0);
    assert.ok(value/b.cost<=.6);
  }
});
test('spirit on seviye, tek aktif bonus ve birleşik bekleme sınırı kullanır', () => {
  const s=Object.assign(newSave('İzi'),{gold:10000,essence:1000});
  for(let i=0;i<10;i++)assert.ok(feedSpirit(s,'moth'));
  assert.equal(feedSpirit(s,'moth'),false);assert.equal(gearEffects(s).haste,.12);
  assert.ok(feedSpirit(s,'wisp'));assert.ok(selectSpirit(s,'wisp'));
  assert.equal(gearEffects(s).haste,0);assert.ok(gearEffects(s).drop>0);
  assert.deepEqual(migrateSave(s),s);
});

import { hudPreferences } from '../src/ui/HudLayout.js';
test('HUD kişi tercihlerini doğrular, yüzde 75 ile başlar ve panelleri ayrı saklar', () => {
  assert.equal(hudPreferences().scale,75);
  const p=hudPreferences({scale:200,panels:{map:'closed',bar:'small',chat:'other'},hidden:true});
  assert.equal(p.scale,110); assert.equal(p.panels.map,'closed'); assert.equal(p.panels.bar,'small');
  assert.equal(p.panels.chat,'open');assert.ok(p.hidden);
});

import { Combat } from '../src/systems/Combat.js';
import { rollRift } from '../src/world/Rift.js';
import { Level } from '../src/world/Level.js';
import { updateLoadout } from '../src/systems/Adventure.js';
test('unvanlar başarıya bağlıdır, parazit güç karşılığında can alır', () => {
  const s = newSave('Gezgin');
  assert.equal(updateLoadout(s,'title','pilgrim'),false);
  s.bossClaims.push(5);
  assert.ok(updateLoadout(s,'title','pilgrim'));
  assert.equal(gearEffects(s).hp,.02);
  s.pact='thorn';
  assert.equal(gearEffects(s).atk,.09);
  assert.ok(gearEffects(s).hp<0);
  assert.deepEqual(migrateSave(s),s);
});
test('üçlü kombo açılış penceresini, mana maliyetini ve beklemeyi korur', () => {
  const r=new BattleRoom('party:KOMBO:floor:5',5),s=newSave('Kombo');
  s.skillLoadouts.novice={ Q:'silver_cross' };
  r.join('a','x',s,()=>{});
  const g=r.game,p=r.players.get('x').player;
  assert.ok(p.tryCast(g,'Q',p.x,p.z-2));
  const cooldown=p.cds.Q;
  assert.equal(p.tryCast(g,'Q',p.x,p.z-2),undefined);
  g.time=.35;assert.ok(p.tryCast(g,'Q',p.x,p.z-2));
  assert.equal(p.combo.stage,2);
  g.time=.75;assert.ok(p.tryCast(g,'Q',p.x,p.z-2));
  assert.equal(p.cds.Q,cooldown);
  assert.equal(p.combo,null);
  assert.equal(p.mp,35);
});
test('yarık yalnız katılanları etkiler ve ana kat hedefine dahil olmaz', () => {
  const r=new BattleRoom('party:YARIK:floor:8',8),g=r.game;
  g.rift=rollRift(Level.forFloor(8,{headless:true}),8,()=>0);
  assert.ok(g.rift);
  r.join('a','x',newSave('A'),()=>{});r.join('b','y',newSave('B'),()=>{});
  const a=r.players.get('x').player,b=r.players.get('y').player;
  Object.assign(a,g.rift);
  const count=g.remainingEnemies();
  r.command('a',{action:'rift'});
  const guard=g.units.find(u=>u.riftGuard);
  assert.equal(count,g.remainingEnemies());
  assert.equal(Combat.damage(g,b,guard,guard.maxHp*20),0);
  assert.equal(Combat.damage(g,guard,b,20),0);
  Combat.damage(g,a,guard,guard.maxHp*20);
  assert.deepEqual(a.save.riftClaims,[8]);assert.deepEqual(b.save.riftClaims,[]);
  assert.equal(a.save.gold,BALANCE.rift.gold);
});
