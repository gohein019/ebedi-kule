import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave } from '../src/core/Save.js';
import { BattleRoom } from '../src/server/BattleRoom.js';
import { Combat } from '../src/systems/Combat.js';

const RIGHT = 0, LEFT = Math.PI;
function arena(floor = 1) {
  const room = new BattleRoom(`party:KONTROL:floor:${floor}`, floor);
  room.join('a', 'kkkkkkkkkkkkkkkk', newSave('Ada'), () => {});
  const game = room.game, player = room.players.get('kkkkkkkkkkkkkkkk').player;
  game.units = [player]; game.level.obstacles = [];
  player.x = game.level.W / 2; player.z = game.level.H / 2; player.crit = 0;
  const enemy = (dx, dz = 0, options) => {
    const u = game.spawnUnit('goblin', player.x + dx, player.z + dz, options);
    u.maxHp = u.hp = 500; u.aggroRange = 0; u.wanderT = 99;
    return u;
  };
  const run = seconds => { for (let t = 0; t < seconds; t += .02) game.simulate(.02); };
  return { room, game, player, enemy, run };
}
const send = (room, data) => room.command('a', { action: 'control', dx: 0, dz: 0, attack: false, aim: null, serial: 1, ...data });

test('yürüme tuşu basılıyken ilerletir, bırakınca durdurur; çapraz yürüyüş daha hızlı değildir', () => {
  const { room, player, run } = arena(), speed = player.speed(0);
  const start = { x: player.x, z: player.z };
  send(room, { dx: 1, dz: 1 }); run(.5);
  const moved = Math.hypot(player.x - start.x, player.z - start.z);
  assert.ok(Math.abs(moved - speed * .5) < speed * .05, `${moved}`);
  send(room, { serial: 2 });
  const x = player.x; run(.3);
  assert.equal(player.x, x); assert.equal(player.moving, false);
  assert.equal(room.players.get('kkkkkkkkkkkkkkkk').ack, 2);
  send(room, { dx: 900, dz: 0 }); run(.5);
  assert.ok(player.x - x < speed * .55, 'uydurma hız sunucuda kabul edilmez');
  send(room, { dx: NaN, dz: 0 });
  assert.ok(Number.isFinite(player.steer.x));
});

test('savuruş yalnızca nişan alınan taraftaki düşmanları vurur ve iter', () => {
  const { room, player, enemy, run } = arena(), front = enemy(1.5), side = enemy(1.5, .7), back = enemy(-1.5);
  send(room, { attack: true, aim: RIGHT }); send(room, { aim: RIGHT }); run(.3);
  assert.ok(front.hp < 500 && side.hp < 500); assert.equal(back.hp, 500);
  assert.ok(front.x - player.x > 1.9, 'öndeki düşman geri savrulur');
  const hp = front.hp; run(1);
  assert.equal(front.hp, hp, 'tuş bırakılınca kendiliğinden saldırmaz');
  back.x = player.x - 1.5; back.z = player.z;
  send(room, { attack: true, aim: LEFT }); run(.1);
  assert.ok(back.hp < 500);
});

test('isabet sıradan düşmanın hazırlığını böler, seçkini bölmez, bossu itmez', () => {
  const { game, enemy } = arena(), plain = enemy(2), elite = enemy(3, 0, { rank: 'elite' }), boss = enemy(4);
  boss.isBoss = true;
  for (const u of [plain, elite, boss]) { u.windup = .3; Combat.push(game, u, RIGHT, 8); }
  assert.equal(plain.windup, 0); assert.equal(elite.windup, .3);
  assert.ok(elite.pushX < plain.pushX); assert.equal(boss.pushX, 0);
});

test('kısa dokunulmazlık küçük isabetleri yutar, ağır darbeyi ve takla sonrasını yutmaz', () => {
  const { game, player, enemy } = arena(), foe = enemy(1);
  player.maxHp = player.hp = 1000;
  assert.ok(Combat.damage(game, foe, player, 20)); assert.equal(Combat.damage(game, foe, player, 20), 0);
  assert.ok(Combat.damage(game, foe, player, 80));
  game.time += 1;
  player.dash = { dmg: 0 }; assert.equal(Combat.damage(game, foe, player, 80), 0);
  player.dash = null; assert.ok(Combat.damage(game, foe, player, 20));
});

test('ayrılan oyuncunun basılı tuşları temizlenir', () => {
  const { room, player } = arena();
  send(room, { dx: 1, attack: true, aim: RIGHT }); room.leave('a');
  assert.deepEqual(player.steer, { x: 0, z: 0 }); assert.equal(player.attacking, false);
});
