import test from 'node:test';
import assert from 'node:assert/strict';
import { migrateSave, newSave } from '../src/core/Save.js';
import { hubCast, HUB_CAST, meet, newServices, openServices, SERVICE_IDS } from '../src/data/hub.js';

const at = (lastHub, extra = {}) => migrateSave({ ...newSave('Ada'), lastHub, met: [], ...extra });
const names = save => hubCast(save).map(npc => npc.id);
const services = save => hubCast(save).flatMap(npc => openServices(npc, save));

test('ilk sığınakta üç kişi bulunur, her yeni sığınak en fazla üç iş ekler, 30. katta hepsi açıktır', () => {
  assert.deepEqual(names(at(5)), ['blacksmith', 'alchemist', 'company']);
  let before = services(at(5));
  for (const hub of [10, 15, 20, 25, 30]) {
    const now = services(at(hub));
    assert.ok(before.every(id => now.includes(id)));
    assert.ok(now.length > before.length && now.length - before.length <= 3, `${hub}`);
    before = now;
  }
  assert.deepEqual([...before].sort(), [...SERVICE_IDS].sort());
  assert.equal(HUB_CAST.length, 7);
});
test('kullanılmış bir iş kat şartı sağlanmasa da kapanmaz', () => {
  assert.ok(services(at(5, { pact: 'thorn' })).includes('pact'));
  assert.ok(services(at(5, { spirits: { moth: 2 } })).includes('spirits'));
  assert.ok(services(at(5, { nerisGift: true })).includes('forge'));
  assert.ok(names(at(5, { level: 10 })).includes('master'));
});
test('yenilik işareti konuşunca kalkar, kayıtta kalır ve eski kayıtlarda hiç çıkmaz', () => {
  const save = at(15), neris = HUB_CAST.find(npc => npc.id === 'neris');
  assert.deepEqual(newServices(neris, save), ['forge', 'fusion']);
  assert.ok(meet(neris, save)); assert.equal(meet(neris, save), false);
  const later = migrateSave({ ...save, lastHub: 20 });
  assert.deepEqual(newServices(neris, later), ['market']);
  assert.deepEqual(migrateSave(later), later);
  const old = { ...newSave('Eski'), lastHub: 20 }; delete old.met;
  const migrated = migrateSave(old);
  assert.equal(hubCast(migrated).flatMap(npc => newServices(npc, migrated)).length, 0);
});
