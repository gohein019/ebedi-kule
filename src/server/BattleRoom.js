import { awardRift, canFightInRift, enterRift } from '../world/Rift.js';
import { BALANCE } from '../data/balance.js';
import { chestSpot, deathBurst, openChest, scaleEnemy, visitChest } from '../world/FloorRules.js';
import { Game } from '../Game.js';
import { Level } from '../world/Level.js';
import { Player, SLOTS } from '../entities/Player.js';
import { updateLoadout } from '../systems/Adventure.js';
import { Effects } from '../systems/Effects.js';
import { activateEvent, collectLoot, Companion } from '../world/Expedition.js';
import { COMPANIONS } from '../data/adventure.js';
import { isBossFloor } from '../data/floors.js';
import { migrateSave, newSave } from '../core/Save.js';
import { dist } from '../core/math.js';

const noop = () => {};
const HANG_TIME = 65_000;
const PARTY_LIMIT = BALANCE.party.limit;
const cap = (value, max) => Math.max(1, Math.min(value, max));

const unitView = (u) => ({
  id: u.id, x: u.x, z: u.z, hp: u.hp, maxHp: u.maxHp, alive: u.alive,
  team: u.team, name: u.name, shape: u.shape, color: u.color, look: u.look,
  radius: u.radius, scale: u.scale, facing: u.facing, moving: u.moving, walkPhase: u.walkPhase,
  attackAnim: u.attackAnim, flash: u.flash, rank: u.rank, mark: u.mark, isBoss: u.isBoss, riftGuard: u.riftGuard, bossTier: u.bossTier,
  isCompanion: !!u.isCompanion, profile: u.isCompanion ? u.profile : undefined,
  owner: u.owner?.id, title: u.title, aggro: u.aggro, stunned: u.stunned(u._worldTime),
  buffs: u.buffs?.map(({ color }) => ({ color })),
});
const projectileView = p => ({
  id: p.id, vx: p.vx, vz: p.vz, x: p.x, z: p.z, y: p.y, color: p.color, size: p.size, trail: p.trail,
});
const actorView = (p) => ({
  ...unitView(p), ...(p.inRift && { inRift:true }), ...(p.combo && { comboStage: p.combo.stage+1, comboSlot:p.combo.slot }),
  titleId:p.save.title || undefined, spirit: p.save.activeSpirit || undefined, name: p.save.name, level: p.save.level, classId: p.save.classId,
  mp: p.mp, maxMp: p.maxMp, cds: p.cds, casting: p.casting,
  moveSpeed: p.speed(p._worldTime), attackReach: p.attackRange(), rooted: p.rooted(p._worldTime),
  dashActive: !!p.dash, shield: p.shield,
});

export class BattleRoom {
  constructor(room, floor) {
    this.room = room;
    this.floor = floor;
    this.players = new Map();
    this.expires = Date.now() + HANG_TIME;
    this.seq = 0;
    const game = Object.create(Game.prototype);
    const level = Level.forFloor(floor, { headless: true });
    level.update = noop;
    Object.assign(game, {
      floor, level, time: 0, units: [], projectiles: [], timers: [], loot: [],
      fx: new Effects(), mode: 'floor', save: newSave(''), player: null,
      hud: { banner: noop, flashSlot: noop, toast: noop }, renderer: { addShake: noop },
      anyModalOpen: () => false, persist: noop,
      onDeath: (victim, source) => this.onDeath(victim, source),
    });
    game.fx.burst = noop;
    game.fx.float = noop;
    game.floorGoal = 'clear';
    game.populateFloor();
    this.game = game;
    this.chestRoll = Math.random();
    this.chestPoint = chestSpot(level);
  }

  join(connectionId, key, raw, send) {
    const occupancy = [...this.players.values()].filter(r => r.send && r.key !== key && !r.transferring).length;
    if (occupancy >= PARTY_LIMIT) return false;
    let record = this.players.get(key);
    if (record?.send && (!record.transferring || record.id !== connectionId)) return false;
    if (record?.transferring) {
      if (record.send) this.leave(connectionId);
      this.players.delete(key);
      record = null;
    }
    if (!record) {
      const save = migrateSave(raw);
      save.level = cap(save.level, 99);
      save.weaponLv = Math.min(save.weaponLv, 30);
      save.armorLv = Math.min(save.armorLv, 30);
      save.floor = this.floor;
      save.maxFloor = Math.max(save.maxFloor, this.floor);
      const player = new Player(save);
      player.x = this.game.level.spawn.x + (this.players.size % 2 ? 1.45 : -1.15);
      player.z = this.game.level.spawn.z - Math.floor(this.players.size / 2) * 1.55;
      this.game.level.resolve(player);
      record = { player, loot: [], dirty: false, companions: new Map(), key };
      this.players.set(key, record);
      this.game.units.push(player);
      const found = visitChest(save, this.floor, this.chestRoll);
      if (found || this.hasChest) {
        this.hasChest = true;
        for (const r of this.players.values()) {
          r.player.save.chest.found = true;
          r.player.save.chest.misses = 0;
          r.dirty = true;
        }
      }
    } else {
      this.game.units.push(record.player);
    }
    record.id = connectionId;
    record.send = send;
    record.expires = 0;
    record.dirty = true;
    if (this.game.level.portal.active) this.unlock(record.player.save);
    this.refreshParty();
    this.snapshot(record, ++this.seq);
    return true;
  }

  refreshParty() {
    const g = this.game;
    const active = [...this.players.values()].filter(r => r.send && !r.transferring);
    g.units = g.units.filter(u => !u.isCompanion);
    let seats = PARTY_LIMIT - active.length;
    // Her oyuncunun ilk yoldaşı, ardından varsa ikinci tercihi.
    for (let slot = 0; slot < PARTY_LIMIT - 1; slot++) for (const record of active) {
      const p = record.player, id = p.save.companions[slot];
      if (!id || seats <= 0) continue;
      let ally = record.companions.get(id);
      if (!ally) {
        ally = new Companion(COMPANIONS[id], p, p.x + (slot ? -1.3 : 1.3), p.z + .8);
        record.companions.set(id, ally);
      }
      seats--;
      if (!ally.alive) continue;
      g.level.resolve(ally);
      g.units.push(ally);
    }
    const members = Math.max(1, PARTY_LIMIT - seats);
    if (g.partySize !== members) {
      g.partySize = members;
      for (const u of g.units) scaleEnemy(u, members);
    }
  }

  leave(id) {
    const record = [...this.players.values()].find(r => r.id === id && r.send);
    if (!record) return;
    record.send = null;
    record.expires = Date.now() + HANG_TIME;
    record.player.moveTarget = null;
    record.player.attackTarget = null;
    this.game.units = this.game.units.filter(u => u !== record.player && u.owner !== record.player);
    this.game.projectiles = this.game.projectiles.filter(p => p.src !== record.player && p.src?.owner !== record.player);
    if (record.transferring) this.players.delete(record.key);
    this.refreshParty();
    if (![...this.players.values()].some(r => r.send)) this.expires = record.expires;
  }

  playerGame(record) {
    const game = this.game;
    return {
      ...game, sharedRewards: true, floorChest: this.hasChest ? this.chestPoint : null, player: record.player, save: record.player.save, loot: record.loot, inCombat: game.inCombat,
      remainingEnemies: () => game.remainingEnemies(), onFloorCleared: noop,
      spawnUnit: (...args) => game.spawnUnit(...args), onDeath: game.onDeath,
      persist: () => { record.progress = true; },
      hud: {
        toast: text => record.send?.({ t: 'battleToast', room: this.room, text }),
        banner: noop, flashSlot: noop,
      },
      onLevelUp: () => record.player.refreshStats(true),
    };
  }

  unlock(save) {
    save.maxFloor = Math.max(save.maxFloor, this.floor + 1);
    if (isBossFloor(this.floor)) save.lastHub = Math.max(save.lastHub, this.floor);
    if (this.floor === 40 && save.level < 40) { save.level = 40; save.xp = 0; }
  }

  onDeath(victim, source) {
    const game = this.game;
    const record = [...this.players.values()].find(entry => entry.player === victim);
    if (record) {
      record.deadUntil = game.time + 2;
      return;
    }
    if (victim.riftGuard) {
      for (const r of this.players.values()) if (r.send && awardRift(this.playerGame(r))) r.dirty = true;
      return;
    }
    if (victim.team !== 'enemy') return;
    deathBurst(game, victim);
    if (victim.isBoss) for (const unit of game.units) if (unit.encounterAdd) unit.alive = false;
    if (victim.def_?.tactic === 'spore') victim.spore(game);
    const owner = source?.owner || source;
    for (const player of this.players.values()) {
      const p = player.player;
      if (!player.send || p !== owner && dist(p.x, p.z, victim.x, victim.z) > 29) continue;
      const view = this.playerGame(player);
      const save = p.save;
      const before = save.memorySerial;
      const reward = Object.create(victim);
      reward.def_ = {};
      Game.prototype.onDeath.call(view, reward);
      if (before !== save.memorySerial || victim.isBoss) player.dirty = true;
    }
    if (!game.remainingEnemies() && !game.level.portal.active) {
      game.level.portal.active = true;
      game.fx.ring(game.level.portal.x, game.level.portal.z, 4, 0x7be8ff, 0.9);
      for (const player of this.players.values()) {
        if (!player.send) continue;
        this.unlock(player.player.save);
        player.player.refreshStats();
        player.dirty = true;
      }
    }
  }

  command(id, message) {
    const record = [...this.players.values()].find(r => r.id === id && r.send);
    const p = record?.player;
    if (!p?.alive || record.transferring) return;
    const game = this.game;
    if (message.action === 'loadout') {
      if (updateLoadout(p.save, message.operation, message.value)) { p.refreshStats(); record.dirty = true; }
      return;
    }
    if (message.action === 'stop') { record.ack = message.serial; p.moveTarget = null; p.attackTarget = null; return; }
    if (message.action === 'potion') { p.usePotion(this.playerGame(record), message.kind); return; }
    if (message.action === 'portal') {
      const portal = game.level.portal;
      if (portal.active && dist(p.x, p.z, portal.x, portal.z) < 3.0) this.transfer(record, false);
      return;
    }
    if (message.action === 'rift') { enterRift(game,p); return; }
    if (message.action === 'chest') {
      if (openChest(this.playerGame(record))) record.dirty = true;
      return;
    }
    if (message.action === 'interact') {
      if (activateEvent(this.playerGame(record))) record.dirty = true;
      return;
    }
    if (!Number.isFinite(message.x) || !Number.isFinite(message.z)) return;
    const x = Math.min(game.level.W - .5, Math.max(.5, message.x));
    const z = Math.min(game.level.H - .5, Math.max(.5, message.z));
    if (message.action === 'move') {
      record.ack = message.serial;
      const target = game.units.find(u => u.id === message.target && u.alive && u.team === 'enemy' && canFightInRift(p,u));
      if (target) { p.attackTarget = target; p.moveTarget = null; }
      else { p.moveTarget = { x, z }; p.attackTarget = null; }
    }
    if (message.action === 'cast' && SLOTS.includes(message.slot)) {
      if (p.tryCast(this.playerGame(record), message.slot, x, z)) {
        record.send({ t: 'castAccepted', room: this.room, slot: message.slot });
      }
    }
  }

  transfer(record, failed) {
    if (record.transferring) return;
    record.transferring = true;
    const save = record.player.save;
    const hub = failed ? save.lastHub : isBossFloor(this.floor) ? this.floor : 0;
    const floor = failed ? this.floor : this.floor + 1;
    record.send({ t: 'battleTransfer', room: this.room, hub, floor, save });
  }

  tick(dt, publish) {
    const now = Date.now();
    for (const [key, record] of this.players) {
      if (!record.send && record.expires <= now) this.players.delete(key);
    }
    if (!this.players.size) return now < this.expires;
    if (![...this.players.values()].some(record => record.send)) return true;
    const g = this.game;
    g.simulate(dt);
    if (publish) this.seq++;
    const shared = publish ? this.worldView() : null;
    for (const record of this.players.values()) {
      if (!record.send || record.transferring) continue;
      const view = this.playerGame(record);
      const before = record.player.save.memorySerial;
      collectLoot(view);
      if (before !== record.player.save.memorySerial) record.dirty = true;
      record.loot = view.loot;
      if (record.deadUntil && g.time >= record.deadUntil) this.transfer(record, true);
      else if (publish) this.snapshot(record, this.seq, shared);
    }
    return true;
  }

  worldView() {
    const g = this.game;
    for (const u of g.units) u._worldTime = g.time;
    return {
      units: g.units.filter(u => !u.save).map(unitView),
      projectiles: g.projectiles.slice(0, 80).map(projectileView),
      zones: g.fx.zones.slice(0, 42).map(({ x, z, r, color, age, delay, duration }) => ({ x, z, r, color, age, delay, duration })),
      lines: g.fx.lines.slice(0, 24), rings: g.fx.rings.slice(0, 40), slashes: g.fx.slashes.slice(0, 30),
      rift: g.rift || undefined, portal: g.level.portal.active, goal: g.floorGoal, event: g.floorEvent,
    };
  }

  snapshot(record, seq, shared = this.worldView()) {
    const p = record.player;
    const actors = [...this.players.values()].filter(other => other !== record && other.send)
      .map(other => ({ id: other.id, state: actorView(other.player) }));
    const fields = ['gold', 'level', 'xp', 'killed', 'essence', 'potions', 'mastery'];
    const progress = record.progress && Object.fromEntries(fields.map(k => [k, p.save[k]]));
    const sent = record.send({
      t: 'battleState', room: this.room, seq, player: { ...actorView(p), ack: record.ack }, actors,
      ...shared, chest: this.hasChest && !p.save.chest.opened ? this.chestPoint : null, drops: record.loot,
      ...(record.dirty ? { save: p.save } : progress ? { progress } : {}),
    }, p.save);
    if (sent !== false) record.dirty = record.progress = false;
  }
}
