// ─────────────────────────────────────────────────────────────
//  ÇOK OYUNCULU İSTEMCİ (WebSocket) + LOBİ YOLDAŞLARI
//  40. kat sonrası (herkese açık lobi & 41+ katlar) bağlanır.
//  Aynı sunucudaki tüm sekmeler/oyuncular birbirini canlı görür,
//  sohbet eder ve 41+ katlarda birlikte savaşabilir.
//  Tek başına test ederken lobi boş kalmasın diye birkaç gezgin
//  NPC maceracı da dolaşır (gerçek oyuncular geldikçe kenara çekilir).
// ─────────────────────────────────────────────────────────────
import { CLASSES } from '../data/classes.js';
import { CLASS_LOOKS } from '../entities/Models.js';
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
  }

  join(room) {
    this.room = room;
    this.peers.clear();
    this.setupBots(room);
    if (!this.ws || this.ws.readyState > 1) this.connect();
    else if (this.connected) this.send({ t: 'join', room, state: this.snapshot() });
  }

  leave() {
    this.room = null;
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
        if (this.room) this.send({ t: 'join', room: this.room, state: this.snapshot() });
      };
      ws.onmessage = (ev) => {
        try { this.onMessage(JSON.parse(ev.data)); } catch { /* yok say */ }
      };
      ws.onclose = () => { this.connected = false; };
      ws.onerror = () => { this.connected = false; };
    } catch { this.connected = false; }
  }

  send(obj) {
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(obj));
  }

  snapshot() {
    const p = this.game.player;
    return {
      name: p.save.name, classId: p.save.classId, level: p.save.level,
      x: +p.x.toFixed(2), z: +p.z.toFixed(2), facing: +p.facing.toFixed(2),
      moving: p.moving, hp: Math.round(p.hp), maxHp: p.maxHp,
    };
  }

  onMessage(m) {
    switch (m.t) {
      case 'welcome': this.myId = m.id; break;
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
      this.game.hud.addChat('Sistem', `${s.name} lobiye katıldı.`, 'sys');
    }
    p.name = s.name; p.level = s.level; p.classId = s.classId;
    p.color = cls.color; p.look = CLASS_LOOKS[cls.id] || CLASS_LOOKS.novice;
    p.tx = s.x; p.tz = s.z; p.facing = s.facing; p.moving = s.moving;
    p.hp = s.hp; p.maxHp = s.maxHp;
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
    this.sendTimer -= dt;
    if (this.sendTimer <= 0 && this.connected) {
      this.sendTimer = 0.08;
      this.send({ t: 'state', state: this.snapshot() });
    }
    for (const p of this.peers.values()) {
      p.x = lerp(p.x, p.tx, Math.min(1, dt * 12));
      p.z = lerp(p.z, p.tz, Math.min(1, dt * 12));
      if (p.moving) p.walkPhase += dt * 12;
      p.attackAnim = Math.max(0, p.attackAnim - dt * 3);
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
    return 1 + this.peers.size + (this.room?.startsWith('hub:') ? this.visibleActors().filter((a) => a.isBot).length : 0);
  }
}
