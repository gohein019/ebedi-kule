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
