// ─────────────────────────────────────────────────────────────
//  ÇOK OYUNCULU İSTEMCİ (WebSocket) + LOBİ YOLDAŞLARI
//  40. kat sonrası (herkese açık lobi & 41+ katlar) bağlanır.
//  Aynı sunucudaki tüm sekmeler/oyuncular birbirini canlı görür,
//  sohbet eder ve 41+ katlarda birlikte savaşabilir.
//  Tek başına test ederken lobi boş kalmasın diye birkaç gezgin
//  NPC maceracı da dolaşır (gerçek oyuncular geldikçe kenara çekilir).
// ─────────────────────────────────────────────────────────────
import { CLASSES } from '../data/classes.js';
import { Projectile } from '../entities/Projectile.js';
import { CLASS_LOOKS } from '../entities/Models.js';
import { readBattleFrame } from './BattleWire.js';
import { lerp, rand, pick } from '../core/math.js';

const BOT_PROFILES = [
  { name: 'Alperen', classId: 'paladin', level: 44, lines: ['40. kattaki ejder az kalsın tek atıyordu!', '45. kat için tank lazım mı?', 'Işık sizinle olsun.'] },
  { name: 'Lyralei', classId: 'ranger', level: 42, lines: ['Oklarım hazır, kim tırmanıyor?', 'Demircide +6 yay bastım sonunda.', 'Kurtlarım acıktı.'] },
  { name: 'Mordecai', classId: 'necromancer', level: 47, lines: ['Yıldız katlarında büyü direnci şart.', 'İskeletlerim benden çok çalışıyor.', '50. katı gören var mı?'] },
  { name: 'Selene', classId: 'high_priest', level: 41, lines: ['Şifacı arayan gruba gelebilirim!', 'Sonunda açık lobiye çıktım!', 'İksirlerinizi unutmayın.'] },
  { name: 'Kael', classId: 'elementalist', level: 46, lines: ['Ateş fırtınası kalabalıkta harika.', 'Biraz soluklanıp 46\'ya geçeceğim.'] },
];

export class NetClient {
  constructor(game) {
    this.game = game;
    this.ws = null;
    this.connected = false;
    this.myId = null;
    this.room = null;
    this.peers = new Map(); // id -> remote entity
    this.bots = [];
    this.sendTimer = 0;
    this.battle = false;
    this.battleReady = false;
    this.party = '';
    this.serverSeq = -1;
    this.reconnect = 0;
    this.definitions = new Map();
    this.units = new Map();
    this.ping = null;
    this.pingIn = 0;
    this.moveSerial = 0;
    this.prediction = null;
    this.authority = null;
    window.addEventListener('pagehide', () => this.flushSave());
    try { this.resumeKey = sessionStorage.getItem('kule_room_session'); } catch { /* oturum depolaması yok */ }
    if (!this.resumeKey) {
      this.resumeKey = globalThis.crypto?.randomUUID?.() || `session-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      try { sessionStorage.setItem('kule_room_session', this.resumeKey); } catch { /* oturum depolaması yok */ }
    }
  }

  join(room, battle = false) {
    this.room = room;
    this.battle = battle;
    this.battleReady = false;
    this.serverSeq = -1;
    this.definitions.clear();
    this.units.clear();
    this.prediction = this.authority = null;
    this.peers.clear();
    this.setupBots(room);
    if (!this.ws || this.ws.readyState > 1) this.connect();
    else if (this.connected) this.sendJoin();
  }

  leave() {
    this.room = null;
    this.battle = false;
    this.battleReady = false;
    this.peers.clear();
    this.bots.length = 0;
    if (this.connected) this.send({ t: 'leave' });
  }

  connect() {
    try {
      const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${location.host}/ws`);
      this.ws = ws;
      ws.onopen = () => {
        this.connected = true;
        this.serverSeq = -1;
        this.definitions.clear();
        this.pingIn = 0;
        if (this.room) this.sendJoin();
      };
      ws.onmessage = (ev) => {
        try { this.onMessage(JSON.parse(ev.data)); } catch { /* yok say */ }
      };
      ws.onclose = () => { this.connected = false; this.battleReady = false; this.reconnect = 1.2; this.ping = null; this.prediction = this.authority = null; };
      ws.onerror = () => { this.connected = false; };
    } catch { this.connected = false; }
  }

  sendJoin() {
    this.send({ t: 'join', room: this.room,
      ...(this.battle ? { resumeKey: this.resumeKey, save: this.game.save, wire: 1 } : { state: this.snapshot() }),
    });
  }

  command(action, data = {}) {
    if (!this.battleReady) return;
    if (action === 'move' || action === 'stop') {
      data.serial = ++this.moveSerial;
      this.prediction = action === 'move' ? data : null;
    }
    this.send({ t: 'battleCommand', room: this.room, action, ...data });
  }

  applyBattleState(message) {
    if (message.seq <= this.serverSeq) return;
    this.serverSeq = message.seq;
    const g = this.game, p = g.player;
    this.battleReady = true;
    if (message.save || message.progress) {
      const previous = g.save;
      if (message.save) g.save = p.save = message.save;
      else Object.assign(g.save, message.progress);
      if (message.save || previous !== p.save || g.save.level !== this.savedLevel) {
        p.refreshStats();
        this.savedLevel = g.save.level;
      }
      const skillBar = JSON.stringify([g.save.classId, g.save.skillRanks, g.save.skillGlyphs, g.save.skillLoadouts, g.save.gear, p.save.memories?.filter(m => Object.values(g.save.gear).includes(m.id)).map(m => m.attributeRanks), g.save.activeSpirit]);
      if (this.skillBar !== skillBar) {
        this.skillBar = skillBar;
        g.hud.rebuildSkillBar();
      }
      if (!this.saveTimer) this.saveTimer = setTimeout(() => this.flushSave(), 500);
      if (g.adventureModal.isOpen && message.save) g.adventureModal.render();
    }
    const actor = message.player;
    const { x, z, stunned } = actor;
    for (const key of ['hp', 'maxHp', 'mp', 'maxMp', 'alive', 'facing', 'moving', 'walkPhase',
      'attackAnim', 'flash', 'casting', 'shield', 'cds']) p[key] = actor[key];
    // Ağ kimliği ve görsel durum yerel Entity metotlarından ayrı kalır.
    this.actorId = actor.id;
    p.netBuffs = actor.buffs || [];
    p.inRift = !!actor.inRift;
    p.netCombo = actor.comboSlot ? { slot:actor.comboSlot, stage:actor.comboStage } : null;
    g.rift = message.rift || null;
    const error = Math.hypot(x - p.x, z - p.z);
    if (!this.authority || error > 2.25 || actor.dashActive) { p.x = x; p.z = z; }
    this.authority = { x, z, stunned: stunned || actor.rooted, dash: actor.dashActive, speed: actor.moveSpeed ?? p.spd, reach: actor.attackReach ?? p.basic.range, ack: actor.ack };
    const next = new Map();
    for (const state of message.units) {
      const previous = this.units.get(state.id);
      const u = previous || { stunned() { return this.stunFlag; } };
      const { stunned: stunFlag, ...data } = state;
      const oldX = u.x, oldZ = u.z;
      Object.assign(u, data, { tx: state.x, tz: state.z, stunFlag });
      if (previous) { u.x = oldX; u.z = oldZ; }
      next.set(state.id, u);
    }
    this.units = next;
    g.units = [p, ...next.values()];
    g.boss = g.units.find(u => u.isBoss) || null;
    g.companions = g.units.filter(u => u.isCompanion && u.owner === this.actorId);
    g.floorChest = message.chest || null;
    const actorIds = new Set(message.actors.map(actor => actor.id));
    for (const id of this.peers.keys()) if (!actorIds.has(id)) this.peers.delete(id);
    for (const peer of message.actors) this.upsertPeer(peer.id, peer.state);
    const oldProjectiles = new Map(g.projectiles.map(pr => [pr.id, pr]));
    g.projectiles = message.projectiles.map(state => {
      const pr = oldProjectiles.get(state.id) || Object.create(Projectile.prototype);
      return Object.assign(pr, state);
    });
    Object.assign(g.fx, { zones: message.zones, lines: message.lines, rings: message.rings, slashes: message.slashes });
    g.level.portal.active = message.portal;
    g.floorEvent = message.event;
    g.floorGoal = message.goal;
    g.loot = message.drops;
  }

  flushSave() {
    if (!this.saveTimer) return;
    clearTimeout(this.saveTimer);
    this.saveTimer = null;
    this.game.persist();
  }

  predictMove(dt) {
    const a = this.authority, p = this.game.player;
    if (!a || !p.alive || !this.battleReady) return;
    const input = this.prediction;
    let x = a.x, z = a.z;
    if (input && !a.stunned && !a.dash && !this.game.anyModalOpen()) {
      const target = this.units.get(input.target);
      if (!input.target || target?.alive) {
        const goal = target || input;
        const dx = goal.x - p.x, dz = goal.z - p.z, d = Math.hypot(dx, dz);
        const stop = target ? a.reach + target.radius : 0.15;
        if (d > stop && Math.hypot(p.x - a.x, p.z - a.z) < 1.25) {
          const step = Math.min(d - stop, a.speed * dt);
          x = p.x + dx / d * step;
          z = p.z + dz / d * step;
          p.facing = Math.atan2(dz, dx);
          p.moving = true;
          p.walkPhase += dt * a.speed * 2;
        }
      }
    }
    if (x !== a.x || z !== a.z) {
      p.x = x; p.z = z;
      this.game.level.resolve(p);
    } else {
      const factor = Math.min(1, dt * (input && a.ack !== input.serial ? 4 : 20));
      p.x = lerp(p.x, a.x, factor);
      p.z = lerp(p.z, a.z, factor);
    }
  }

  send(obj) {
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(obj));
  }

  snapshot() {
    const p = this.game.player;
    return {
      titleId:p.save.title || undefined, spirit: p.save.activeSpirit || undefined, name: p.save.name, classId: p.save.classId, level: p.save.level,
      x: +p.x.toFixed(2), z: +p.z.toFixed(2), facing: +p.facing.toFixed(2),
      moving: p.moving, hp: Math.round(p.hp), maxHp: p.maxHp,
    };
  }

  onMessage(m) {
    if (m.room && m.room !== this.room) return;
    switch (m.t) {
      case 'welcome': this.myId = m.id; break;
      case 'pong': {
        if (m.at !== this.pingAt) break;
        const elapsed = performance.now() - m.at;
        this.ping = this.ping == null ? elapsed : this.ping * .7 + elapsed * .3;
        break;
      }
      case 'battleFrame': if (this.battle && m.seq > this.serverSeq) this.applyBattleState(readBattleFrame(m, this.definitions)); break;
      case 'battleState': if (this.battle) this.applyBattleState(m); break;
      case 'joinRejected':
        this.leave();
        this.game.mode = 'title';
        this.game.hud.show(false);
        this.game.setupTitleScreen();
        document.getElementById('title-screen').classList.remove('hidden');
        document.getElementById('save-status').textContent = m.text;
        break;
      case 'battleToast': this.game.hud.toast(m.text); break;
      case 'castAccepted': this.game.hud.flashSlot(m.slot); break;
      case 'battleTransfer': {
        this.flushSave();
        this.game.save = this.game.player.save = m.save;
        if (m.hub) this.game.enterHub(m.hub);
        else this.game.enterFloor(m.floor);
        break;
      }
      case 'peers':
        this.peers.clear();
        for (const p of m.list) if (p.id !== this.myId) this.upsertPeer(p.id, p.state);
        break;
      case 'state':
        if (m.id !== this.myId) this.upsertPeer(m.id, m.state);
        break;
      case 'left':
        this.peers.delete(m.id);
        break;
      case 'fx':
        if (m.id !== this.myId) {
          const peer = this.peers.get(m.id);
          if (peer) peer.attackAnim = 1;
          this.game.fx.ring(m.x, m.z, m.r || 2, m.color || 0xffffff, 0.35);
        }
        break;
      case 'chat':
        this.game.hud.addChat(m.name, m.text, m.cls);
        for (const p of this.peers.values()) if (p.name === m.name) p.bubble = { text: m.text, until: this.game.time + 5 };
        if (m.id === this.myId) this.game.player.bubble = { text: m.text, until: this.game.time + 5 };
        break;
    }
  }

  upsertPeer(id, s) {
    if (!s) return;
    let p = this.peers.get(id);
    const cls = CLASSES[s.classId] || CLASSES.novice;
    if (!p) {
      p = { id, x: s.x, z: s.z, tx: s.x, tz: s.z, facing: s.facing || 0, walkPhase: 0, attackAnim: 0, shape: 'humanoid', scale: 1 };
      this.peers.set(id, p);
      this.game.hud.addChat('Sistem', `${s.name} katıldı.`, 'sys');
    }
    p.titleId = s.titleId;
    p.spirit = s.spirit;
    p.name = s.name; p.level = s.level; p.classId = s.classId;
    p.color = cls.color; p.look = s.look || CLASS_LOOKS[cls.id] || CLASS_LOOKS.novice;
    p.tx = s.x; p.tz = s.z; p.facing = s.facing; p.moving = s.moving;
    p.hp = s.hp; p.maxHp = s.maxHp;
    if (this.battle) { p.attackAnim = s.attackAnim; p.casting = s.casting; p.flash = s.flash; }
  }

  chat(text) {
    const clean = text.trim().slice(0, 140);
    if (!clean) return;
    const p = this.game.player;
    if (this.connected && this.room) {
      this.send({ t: 'chat', name: p.save.name, cls: p.save.classId, text: clean });
    } else {
      this.game.hud.addChat(p.save.name, clean, p.save.classId);
      p.bubble = { text: clean, until: this.game.time + 5 };
    }
  }

  broadcastFx(x, z, r, color) {
    if (this.connected && this.room) this.send({ t: 'fx', x, z, r, color });
  }

  setupBots(room) {
    this.bots.length = 0;
    if (!room || !room.startsWith('hub:') || room === 'hub:0') return;
    const hubNum = parseInt(room.split(':')[1], 10);
    if (hubNum < 40) return;
    const L = this.game.level;
    for (const bp of BOT_PROFILES) {
      const cls = CLASSES[bp.classId];
      const x = L.W / 2 + rand(-7, 7), z = L.H / 2 + rand(-5, 6);
      this.bots.push({
        isBot: true, name: bp.name, level: bp.level, classId: bp.classId, lines: bp.lines,
        x, z, tx: x, tz: z, facing: rand(-3, 3), moving: false, walkPhase: rand(0, 6), attackAnim: 0,
        shape: 'humanoid', scale: 1, color: cls.color, look: CLASS_LOOKS[bp.classId],
        hp: 100, maxHp: 100, wait: rand(1, 5), chatWait: rand(6, 18),
      });
    }
  }

  update(dt) {
    if (!this.room) return;
    if (!this.connected && (!this.ws || this.ws.readyState > 1)) {
      this.reconnect -= dt;
      if (this.reconnect <= 0) { this.reconnect = 1.5; this.connect(); }
    }
    this.pingIn -= dt;
    if (this.pingIn <= 0 && this.connected) {
      this.pingIn = 2;
      this.pingAt = performance.now();
      this.send({ t: 'ping', at: this.pingAt });
    }
    this.sendTimer -= dt;
    if (this.sendTimer <= 0 && this.connected && !this.battle) {
      this.sendTimer = 0.08;
      this.send({ t: 'state', state: this.snapshot() });
    }
    for (const p of this.peers.values()) {
      p.x = lerp(p.x, p.tx, Math.min(1, dt * 12));
      p.z = lerp(p.z, p.tz, Math.min(1, dt * 12));
      if (p.moving) p.walkPhase += dt * 12;
      p.attackAnim = Math.max(0, p.attackAnim - dt * 3);
    }
    if (this.battle) {
      this.predictMove(dt);
      for (const pr of this.game.projectiles) {
        if (!pr.id) continue;
        pr.x += pr.vx * dt; pr.z += pr.vz * dt;
      }
      for (const u of this.game.units) {
        if (u.tx === undefined) continue;
        u.x = lerp(u.x, u.tx, Math.min(1, dt * 20));
        u.z = lerp(u.z, u.tz, Math.min(1, dt * 20));
      }
    }
    const L = this.game.level;
    for (const b of this.bots) {
      b.wait -= dt;
      if (b.wait <= 0) {
        b.wait = rand(3, 8);
        b.tx = L.W / 2 + rand(-9, 9); b.tz = L.H / 2 + rand(-5, 7);
      }
      const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz);
      if (d > 0.25 && !L.blocked(b.x + (dx / d) * 0.6, b.z + (dz / d) * 0.6, 0.5)) {
        b.facing = Math.atan2(dz, dx);
        b.x += (dx / d) * 3.4 * dt; b.z += (dz / d) * 3.4 * dt;
        b.moving = true; b.walkPhase += dt * 9;
      } else b.moving = false;
      b.chatWait -= dt;
      if (b.chatWait <= 0) {
        b.chatWait = rand(14, 30);
        const line = pick(b.lines);
        b.bubble = { text: line, until: this.game.time + 5 };
        this.game.hud.addChat(b.name, line, b.classId);
      }
    }
  }

  visibleActors() {
    // Gerçek oyuncular varsa botları azalt
    const real = [...this.peers.values()];
    const bots = real.length >= 3 ? [] : this.bots.slice(0, Math.max(1, 5 - real.length));
    return [...real, ...bots];
  }

  onlineCount() {
    return 1 + this.peers.size;
  }
}
