import assert from 'node:assert/strict';
import test from 'node:test';
import { newSave, migrateSave } from '../src/core/Save.js';
import { addMemory, attributeRank, effectiveSkill, equipped, equipMemory, etchAttribute, fuseMemories, recruit, refineAttribute, removeAttribute, salvageMemory, selectSkill, updateLoadout, upgradeSkill } from '../src/systems/Adventure.js';
import { computeStats, FORGE_CAP, upgradeCost } from '../src/systems/Progression.js';
import { biomeFor, isMainBossFloor } from '../src/data/floors.js';
import { BattleRoom } from '../src/server/BattleRoom.js';
import { Combat } from '../src/systems/Combat.js';
import { encounterPlan } from '../src/world/Expedition.js';
import { Level } from '../src/world/Level.js';

test('eski kayıt korunur ve yabancı Hafıza kuşanılmaz', () => {
  const normalized = migrateSave({ version: 1, name: 'Gezgin', classId: 'ranger', level: 28, weaponLv: 8, armorLv: 4, lastHub: 20 });
  assert.equal(normalized.weaponLv, 8);
  assert.equal(normalized.armorLv, 4);
  assert.equal(normalized.lastHub, 20);
  assert.deepEqual(migrateSave(normalized), normalized);
  const other = newSave('Öteki');
  const original = computeStats(normalized);
  const item = addMemory(normalized, { template: 'flint_bow', tier: 2, source: 'Okçu' });
  other.memories.push(item);
  assert.equal(equipMemory(other, item.id), false);
  assert.equal(equipMemory(normalized, item.id), true);
  assert.ok(computeStats(normalized).atk > original.atk);
  assert.equal(salvageMemory(normalized, item.id), false);
});

test('nitelik maliyeti bir kez alınır ve Ateşli Ok gerçek yanma tanımlar', () => {
  const save = { ...newSave('Korucu'), classId: 'ranger', level: 25 };
  save.essence = 9;
  save.stones.ember = 1;
  const item = addMemory(save, { template: 'flint_bow', tier: 1, source: 'Okçu' });
  assert.ok(etchAttribute(save, item.id, 'ember'));
  assert.ok(!etchAttribute(save, item.id, 'ember'));
  assert.equal(save.stones.ember, 0);
  equipMemory(save, item.id);
  assert.deepEqual(equipped(save, 'weapon').attributes, ['ember']);
  save.skillGlyphs.piercing_arrow = 'ember';
  assert.ok(upgradeSkill(save, 'piercing_arrow'));
  const skill = effectiveSkill(save, 'piercing_arrow');
  assert.equal(skill.name, 'Ateşli Ok');
  assert.equal(skill.rank, 2);
  assert.ok(skill.effects.dot.dur > 0);
  assert.ok(skill.pierce);
  assert.deepEqual(upgradeCost(11), { gold: 106, essence: 0 });
  assert.deepEqual(upgradeCost(FORGE_CAP - 1), { gold: 1730, essence: 36 });
  assert.equal(updateLoadout(save, 'glyph', 'piercing_arrow:echo'), false);
  save.bossClaims.push(10);
  assert.ok(updateLoadout(save, 'glyph', 'piercing_arrow:echo'));
  assert.ok(effectiveSkill(save, 'piercing_arrow').echo);
});

test('yoldaş kadrosuna tekrar alırken ikinci kez altın alınmaz', () => {
  const save = newSave('Öncü');
  save.lastHub = 5;
  save.gold = 100;
  assert.ok(recruit(save, 'teyra'));
  assert.deepEqual(save.companions, ['teyra']);
  assert.equal(save.gold, 65);
  assert.ok(recruit(save, 'teyra'));
  assert.deepEqual(save.companions, []);
  assert.ok(recruit(save, 'teyra'));
  assert.equal(save.gold, 65);
});

test('ilk iki biyom ayrı ve Yıldız Katları farklı rütbe ve amaç üretir', () => {
  assert.ok(biomeFor(1).enemies.every(id => !biomeFor(11).enemies.includes(id)));
  assert.notDeepEqual(biomeFor(41).enemies, biomeFor(51).enemies);
  const level = Level.forFloor(42, { headless: true });
  const plan = encounterPlan(level, 42, 442);
  assert.equal(plan.goal, 'bounty');
  assert.equal(plan.enemies.filter(u => u.mark).length, 2);
  assert.ok(plan.enemies.some(u => u.rank === 'elite'));
  assert.ok(plan.enemies.some(u => u.rank === 'normal'));
  assert.equal(isMainBossFloor(5), false);
  assert.equal(isMainBossFloor(10), true);
});

test('iki oyuncu ortak hasarı görür, sığınak ve kişisel boss ödülü bir kez açılır', () => {
  const room = new BattleRoom('party:TEST:floor:5', 5);
  let first, second;
  const a = newSave('A'), b = newSave('B');
  assert.ok(room.join('a', 'aaaaaaaaaaaaaaaa', a, m => { if (m.t === 'battleState') first = m; }));
  assert.ok(room.join('b', 'bbbbbbbbbbbbbbbb', b, m => { if (m.t === 'battleState') second = m; }));
  const game = room.game;
  const boss = game.boss;
  const player = room.players.get('aaaaaaaaaaaaaaaa').player;
  const companion = game.spawnUnit('ally_wolf', boss.x, boss.z, { team: 'player', owner: player });
  Combat.damage(game, companion, boss, boss.maxHp * 20, { noCrit: true });
  assert.ok(boss.hp >= boss.maxHp * .65 - 1);
  const hp = boss.hp;
  Combat.damage(game, player, boss, 10, { noCrit: true });
  room.tick(1 / 30, true);
  assert.ok(first.units.find(u => u.id === boss.id).hp < hp);
  assert.equal(first.units.find(u => u.id === boss.id).hp, second.units.find(u => u.id === boss.id).hp);
  boss.runPattern('summon', game);
  const adds = game.units.filter(u => u.encounterAdd);
  Combat.damage(game, player, boss, boss.maxHp * 20, { noCrit: true });
  assert.ok(adds.length && adds.every(add => !add.alive));
  assert.equal(game.level.portal.active, true);
  room.tick(1 / 30, true);
  assert.equal(first.save.lastHub, 5);
  assert.equal(second.save.lastHub, 5);
  assert.equal(first.save.memories.length, 1);
  assert.equal(second.save.memories.length, 1);
  assert.notEqual(first.save.memories[0].owner, second.save.memories[0].owner);
  room.leave('b');
  assert.ok(room.join('b2', 'bbbbbbbbbbbbbbbb', b, m => { if (m.t === 'battleState') second = m; }));
  assert.equal(second.save.memories.length, 1);
  assert.ok(second.portal);
});


test('Hafıza Ocağı yalnızca beş aynı kademeyi alır ve bir üst kademe üretir', () => {
  const s = newSave('Birleştirici');
  const items = Array.from({ length: 6 }, () => addMemory(s, { template: 'bent_blade', tier: 1, source: 'Deneme' }));
  const batch = items.slice(0, 5).map(item => item.id);
  items[1].locked = true;
  assert.equal(fuseMemories(s, batch), null);
  items[1].locked = false;
  equipMemory(s, items[2].id);
  assert.equal(fuseMemories(s, batch), null);
  equipMemory(s, items[2].id);
  assert.equal(fuseMemories(s, [...batch.slice(1), batch[1]]), null);
  items[2].tier = 2;
  assert.equal(fuseMemories(s, batch), null);
  items[2].tier = 1;
  const result = fuseMemories(s, batch, () => .6);
  assert.equal(result.tier, 2);
  assert.equal(result.owner, s.characterId);
  assert.equal(s.memories.length, 2);
  assert.equal(fuseMemories(s, batch), null);
});

test('nitelik ustalığı kayda geçer, söküm taşı iade eder', () => {
  const s = { ...newSave('Neris'), lastHub: 15, gold: 100, essence: 25 };
  const item = addMemory(s, { template: 'flint_bow', tier: 2 });
  s.stones.ember = 3;
  assert.ok(etchAttribute(s, item.id, 'ember'));
  assert.ok(refineAttribute(s, item.id, 'ember'));
  assert.ok(refineAttribute(s, item.id, 'ember'));
  assert.equal(attributeRank(migrateSave(s).memories[0], 'ember'), 3);
  assert.equal(refineAttribute(s, item.id, 'ember'), false);
  assert.ok(removeAttribute(s, item.id, 'ember'));
  assert.equal(s.stones.ember, 1);
  assert.deepEqual(item.attributes, []);
});

test('sekiz seçenek dört yuvada seçilir, ustalık kat yerine karakter seviyesine bağlıdır', async () => {
  const { CLASS_LIST, CLASS_SKILL_SLOTS, classSkillOptions, activeClassSkill, canChangeClass } = await import('../src/data/classes.js');
  const s = { ...newSave('Yol Ustası'), level: 39, essence: 200 };
  for (const cls of CLASS_LIST) {
    for (const slot of CLASS_SKILL_SLOTS) assert.equal(classSkillOptions(cls.id, slot).filter(id => effectiveSkill(s, id)).length, 2);
  }
  assert.equal(canChangeClass(s, 'wayfarer', true), false);
  s.level = 40;
  assert.ok(canChangeClass(s, 'wayfarer', true));
  assert.equal(canChangeClass(s, 'wayfarer', false), false);
  s.classId = 'wayfarer';
  assert.ok(selectSkill(s, 'Q', 'barbed_arrow'));
  assert.ok(selectSkill(s, 'R', null));
  assert.equal(selectSkill(s, 'W', 'barbed_arrow'), false);
  assert.equal(activeClassSkill(migrateSave(s), 'Q'), 'barbed_arrow');
  assert.equal(activeClassSkill(migrateSave(s), 'R'), null);
  s.skillRanks.barbed_arrow = 7;
  assert.equal(upgradeSkill(s, 'barbed_arrow'), false);
  s.level = 43;
  assert.ok(upgradeSkill(s, 'barbed_arrow'));
});

test('kompakt ağ kareleri yeni düşmanın kimliğini ve ortak sağlığını korur', async () => {
  const { readBattleFrame, writeBattleFrame } = await import('../src/net/BattleWire.js');
  const room = new BattleRoom('party:AKIS:floor:41', 41);
  let snapshot;
  assert.ok(room.join('a', 'aaaaaaaaaaaaaaaa', newSave('A'), m => { if (m.t === 'battleState') snapshot = m; }));
  const first = writeBattleFrame(snapshot, new Map());
  const known = new Map();
  const decoded = readBattleFrame(first.frame, known);
  assert.deepEqual(decoded.units.map(u => u.name), snapshot.units.map(u => u.name));
  room.tick(1 / 30, true);
  const next = writeBattleFrame(snapshot, first.catalog);
  assert.equal(next.frame.defs, undefined);
  assert.ok(JSON.stringify(next.frame).length < JSON.stringify(snapshot).length * .4);
  assert.deepEqual(readBattleFrame(next.frame, known).units.map(u => u.hp), snapshot.units.map(u => Math.round(u.hp * 100) / 100));
});
