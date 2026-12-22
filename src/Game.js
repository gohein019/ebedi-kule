// ─────────────────────────────────────────────────────────────
//  ANA OYUN DÖNGÜSÜ & DURUM YÖNETİCİSİ
//  Akış:
//    • Kat 1..40 : Tek oyunculu tırmanış
//    • Her 5. kat: Kat Bossu → kesilince Sığınak (Hub) geçidi açılır
//    • Sv.10 / Sv.25: Meslek Ağacı terfileri
//    • 40. Kat Bossu sonrası: Herkese Açık Gök Meydanı Lobisi + 41+ Çok Oyunculu
// ─────────────────────────────────────────────────────────────
import { TITLES } from './data/traditions.js';
import { awardRift, canFightInRift, enterRift, leaveRiftArea, rollRift } from './world/Rift.js';
import { refreshMarket } from './systems/Market.js';
import { chestSpot, deathBurst, floorBuffs, openChest, prepareEnemy, visitChest } from './world/FloorRules.js';
import { BALANCE } from './data/balance.js';
import { Renderer } from './core/Renderer.js';
import { Camera } from './core/Camera.js';
import { Input } from './core/Input.js';
import { loadSave, newSave, writeSave, clearSave, exportSave, parseBackup, restoreBackup } from './core/Save.js';
import { dist, rand, hex } from './core/math.js';
import { CLASSES, availableAdvancements, canChangeClass } from './data/classes.js';
import { isBossFloor, isMainBossFloor, isMultiplayerFloor, hubIsPublic, SINGLEPLAYER_CAP, floorTitle } from './data/floors.js';
import { addXp } from './systems/Progression.js';
import { Feedback } from './systems/Feedback.js';
import { Sound } from './core/Sound.js';
import { Effects } from './systems/Effects.js';
import { Player, SLOTS } from './entities/Player.js';
import { Unit, Boss } from './entities/Unit.js';
import { drawEntity, NPC_LOOKS } from './entities/Models.js';
import { drawChest, drawEvent, drawGate } from './art/props.js';
import { TitleScene } from './art/title.js';
import { Level } from './world/Level.js';
import { NetClient } from './net/NetClient.js';
import { HUD } from './ui/HUD.js';
import { ClassTreeModal } from './ui/ClassTreeModal.js';
import { ShopModal } from './ui/ShopModal.js';
import { AdventureModal } from './ui/AdventureModal.js';
import { COMPANIONS, RANKS } from './data/adventure.js';
import { activateEvent, awardKill, collectLoot, Companion, drawExpedition, encounterPlan, goalRemaining, makeEvent } from './world/Expedition.js';

export class Game {
  constructor(canvas) {
    this.devMode = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
    this.renderer = new Renderer(canvas);
    this.camera = new Camera(this.renderer);
    this.titleScene = new TitleScene(document.getElementById('title-canvas'));
    this.input = new Input(canvas);
    this.fx = new Effects();
    this.sound = new Sound();
    this.feedback = new Feedback(this.sound);
    this.net = new NetClient(this);
    this.mode = 'title';
    this.time = 0;
    this.timers = [];
    this.units = [];
    this.projectiles = [];
    this.npcs = [];
    this.boss = null;
    this.floor = 1;
    this.hubFloor = 0;
    this.portalCooldown = 0;
    this.hoveredUnit = null;

    this.treeModal = new ClassTreeModal(this);
    this.shopModal = new ShopModal(this);
    this.adventureModal = new AdventureModal(this);
    this.hud = new HUD(this);

    this.bindInputs();
    this.setupTitleScreen();
    this.lastTs = performance.now();
    this.nextHudAt = 0;
    requestAnimationFrame((ts) => this.loop(ts));
  }

  get inCombat() {
    return this.mode === 'floor' && this.units.some((u) => u.alive && u.team === 'enemy' && u.aggro);
  }

  // ── BAŞLIK EKRANI & KAYIT ─────────────────────────────────
  setupTitleScreen() {
    const titleEl = document.getElementById('title-screen');
    const nameInput = document.getElementById('hero-name-input');
    const contBtn = document.getElementById('btn-continue');
    const newBtn = document.getElementById('btn-new-game');
    const resetBtn = document.getElementById('btn-reset-save');
    const existing = loadSave();
    const party = document.getElementById('party-code');
    const selectParty = () => { this.net.party = party.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); };

    const exportButton = document.getElementById('export-save');
    exportButton.disabled = !existing;
    exportButton.onclick = () => {
      const url = URL.createObjectURL(new Blob([exportSave(existing)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'ebedi-kule-kayit.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    const fileInput = document.getElementById('save-file');
    document.getElementById('import-save').onclick = () => fileInput.click();
    fileInput.onchange = async () => {
      const file = fileInput.files[0];
      if (!file) return;
      try {
        const incoming = parseBackup(await file.text());
        if (existing && !confirm(`${incoming.name} (Sv.${incoming.level}) yüklensin mi? Mevcut kaydının bir kopyası bu tarayıcıda saklanacak.`)) return;
        restoreBackup(incoming);
        this.setupTitleScreen();
        document.getElementById('save-status').textContent = 'Kayıt yüklendi. Devam Et ile kuleye gir.';
      } catch {
        document.getElementById('save-status').textContent = 'Kayıt yüklenemedi. Dosyayı ve tarayıcı depolama alanını kontrol et.';
      } finally { fileInput.value = ''; }
    };

    if (existing) {
      const cls = CLASSES[existing.classId] || CLASSES.novice;
      contBtn.classList.remove('hidden');
      contBtn.innerHTML = `${cls.icon} Devam Et — <b>${existing.name.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))}</b> <small>(Sv.${existing.level} ${cls.name} · ${existing.floor}. Kat)</small>`;
      nameInput.value = existing.name;
      resetBtn.classList.remove('hidden');
    } else {
      contBtn.classList.add('hidden');
      resetBtn.classList.add('hidden');
    }

    contBtn.onclick = () => {
      selectParty();
      this.save = existing;
      titleEl.classList.add('hidden');
      this.bootWorld();
    };
    newBtn.onclick = () => {
      selectParty();
      const nm = nameInput.value.trim().slice(0, 18) || 'Maceracı';
      this.save = newSave(nm);
      writeSave(this.save);
      titleEl.classList.add('hidden');
      this.bootWorld();
    };
    resetBtn.onclick = () => {
      clearSave();
      location.reload();
    };
  }

  bootWorld() {
    this.player = new Player(this.save);
    this.hud.show(true);
    this.persist();
    this.hud.rebuildSkillBar();
    if (this.save.lastHub > 0 && this.save.floor > this.save.lastHub) {
      this.enterHub(this.save.lastHub);
    } else {
      this.enterFloor(this.save.floor || 1);
    }
  }

  persist() { writeSave(this.save); }

  // ── GİRİŞ BAĞLANTILARI ────────────────────────────────────
  bindInputs() {
    this.input.on('rightclick', () => { if (!this.talkAtCursor()) this.tryInteract(); });
    this.input.on('leftclick', () => { if (!this.talkAtCursor()) this.swingPressed = true; });
    // Düğmeler odağı tutarsa Boşluk saldırmak yerine onlara basar.
    document.addEventListener('click', (e) => {
      const button = e.target.closest?.('button');
      if (!button) return;
      this.sound.play('click');
      if (button.closest('#hud')) button.blur();
    });

    this.input.on('wheel', (e) => this.camera.wheel(e.deltaY));

    this.input.on('keydown', ({ key }) => {
      if (this.mode === 'title') return;
      if (!this.anyModalOpen() && this.hud.layout.shortcut(key)) return;
      if (key === 'i') {
        if (this.adventureModal.isOpen) this.adventureModal.close();
        else this.adventureModal.open();
        return;
      }
      if (key === 'Escape') {
        this.treeModal.close(); this.shopModal.close(); this.adventureModal.close();
        return;
      }
      if (key === 'Enter') {
        this.hud.focusChat();
        return;
      }
      if (key === 'c' && !this.adventureModal.isOpen) { this.treeModal.toggle(); return; }
      if (this.devMode && (key === '`' || key === 'Dead' || key === '"')) {
        document.getElementById('dev-panel').classList.toggle('hidden');
        return;
      }
      if (this.anyModalOpen()) return;

      const w = this.renderer.toWorld(this.input.mouse.sx, this.input.mouse.sy);
      const slot = SLOTS['1234'.indexOf(key)];
      if (slot) this.castSkill(slot, w.x, w.z);
      else if (key === 'q') this.player.usePotion(this, 'hp');
      else if (key === 'e') this.player.usePotion(this, 'mp');
      else if (key === ' ') this.swingPressed = true;
      else if (key === 'y') {
        this.camera.locked = !this.camera.locked;
        this.hud.toast(this.camera.locked ? 'Kamera kilitlendi' : 'Serbest kamera');
      } else if (key === 'f') this.tryInteract();
    });
  }

  /** İmleç sığınakta bir NPC'nin üstündeyse onunla konuşur. */
  talkAtCursor() {
    if (this.mode === 'title' || this.anyModalOpen()) return true;
    if (this.mode !== 'hub') return false;
    const w = this.renderer.toWorld(this.input.mouse.sx, this.input.mouse.sy), npc = this.pickNpc(w.x, w.z);
    if (!npc) return false;
    if (dist(this.player.x, this.player.z, npc.x, npc.z) < 3.6) this.interactNpc(npc);
    else this.hud.toast(`${npc.name} ile konuşmak için yaklaş`);
    return true;
  }

  /** Tuşları ve imleci oyuncunun yürüyüşüne ve savuruşuna çevirir. */
  readControls() {
    const p = this.player, { mouse, keys } = this.input, pressed = this.swingPressed;
    this.swingPressed = false;
    let state = { dx: 0, dz: 0, attack: false, aim: null };
    if (p.alive && !this.anyModalOpen()) {
      const w = this.renderer.toWorld(mouse.sx, mouse.sy), keyboard = keys.has(' ');
      state = {
        ...this.input.direction(),
        attack: this.mode === 'floor' && (mouse.left || keyboard || !!pressed),
        aim: keyboard ? null : Math.atan2(w.z - (p.z - .5), w.x - p.x),
      };
    }
    if (this.net.battle) this.net.control(state);
    else p.control(state, this.time);
  }

  castSkill(slot, x, z) {
    this.readControls(); // aynı anda basılan yön, taklanın yönünü belirler
    if (this.net.battle) return this.net.command('cast', { slot, x, z });
    if (this.player.tryCast(this, slot, x, z)) this.net.broadcastFx(this.player.x, this.player.z, 2.2, this.player.color);
  }

  anyModalOpen() { return this.treeModal.isOpen || this.shopModal.isOpen || this.adventureModal.isOpen; }

  // ── KAT & SIĞINAK GEÇİŞLERİ ───────────────────────────────
  clearWorld() {
    this.units.length = 0;
    this.projectiles.length = 0;
    this.npcs.length = 0;
    this.timers.length = 0;
    this.fx.clear();
    this.boss = null;
    this.hitStop = 0;
    this.swingPressed = false;
    if (this.player) this.player.netBuffs = null;
    this.loot = [];
    this.companions = [];
    this.floorChest = null;
    this.rift = null;
    if (this.player) { this.player.inRift = false; this.player.combo = null; this.player.netCombo = null; }
    this.floorBuffs = [];
    this.partySize = 1;
    this.floorEvent = null;
    this.floorGoal = 'clear';
    this.portalCooldown = 1.2;
  }

  enterFloor(floor) {
    this.clearWorld();
    this.mode = 'floor';
    this.renderer.setLow(!!(this.net.party || isMultiplayerFloor(floor)));
    this.floor = floor;
    this.floorBuffs = floorBuffs(floor);
    this.save.floor = floor;
    this.save.maxFloor = Math.max(this.save.maxFloor, floor);
    this.persist();

    this.level = Level.forFloor(floor);
    const p = this.player;
    p.x = this.level.spawn.x; p.z = this.level.spawn.z;
    p.halt(); p.attackTarget = null; p.dash = null;
    p.alive = true;
    p.hp = Math.max(p.hp, Math.round(p.maxHp * 0.6));
    this.units.push(p);
    this.camera.snap(p, this.level);

    if (this.net.party || isMultiplayerFloor(floor)) {
      this.net.join(`${this.net.party ? `party:${this.net.party}:` : ''}floor:${floor}`, true);
      this.hud.banner(floorTitle(floor), 'mp', 'Ortak karşılaşmaya bağlanılıyor…');
      return;
    }
    this.populateFloor();
    this.net.leave();
  }

  populateFloor() {
    const floor = this.floor, p = this.player;
    const cfg = this.level.cfg;
    this.floorBuffs = floorBuffs(floor);
    this.rift = rollRift(this.level,floor);
    this.partySize = 1 + (p ? this.save.companions.length : 0);
    if (p && visitChest(this.save, floor)) this.floorChest = chestSpot(this.level);
    if (p) this.persist();
    if (cfg.boss) {
      this.boss = new Boss(cfg.boss, { ...this.level.bossSpawn, statScale: cfg.scale, floor });
      prepareEnemy(this.boss, this.floorBuffs, this.partySize);
      this.units.push(this.boss);
      const category = isMainBossFloor(floor) ? 'ANA BOSS' : 'MİNİBOSS';
      const hint = floor === 5 ? 'Zinciri bir sütuna yönelt.'
        : floor === 10 ? 'Çan kalkanını bekle veya zinciri sütuna tak.'
          : floor === 20 ? 'Titreşen çatlakların arasındaki açıklığı kullan.' : this.boss.title;
      this.hud.banner(`${floor}. KAT · ${category} · ${this.boss.name}`, 'boss', hint);
    } else {
      const plan = encounterPlan(this.level, floor);
      this.floorGoal = plan.goal;
      for (const u of plan.enemies) this.spawnUnit(u.id, u.x, u.z, u);
      this.floorEvent = makeEvent(this.level, plan.event);
      this.hud.banner(floorTitle(floor), isMultiplayerFloor(floor) ? 'mp' : 'normal',
        floor === 1 ? 'İlk Hafızan bir düşmandan düşecek. Işığın üzerinden geç ve I ile kuşan.' : cfg.biome.name);
    }
    if (p) {
      this.companions = this.save.companions.map((id,i) => new Companion(COMPANIONS[id], p, p.x + (i ? 1.4 : -1.4), p.z - .6));
      this.units.push(...this.companions);
    }

  }

  enterHub(hubFloor) {
    this.clearWorld();
    this.mode = 'hub';
    this.renderer.setLow(!!(this.net.party || hubIsPublic(hubFloor)));
    this.hubFloor = hubFloor;
    this.save.chest.floor = 0;
    refreshMarket(this.save);
    this.save.lastHub = Math.max(this.save.lastHub, hubFloor);
    this.save.floor = hubFloor + 1;
    this.persist();

    const pub = hubIsPublic(hubFloor);
    this.level = Level.forHub(hubFloor, pub);
    const p = this.player;
    p.x = this.level.spawn.x; p.z = this.level.spawn.z;
    p.halt(); p.attackTarget = null; p.dash = null;
    p.alive = true;
    p.hp = p.maxHp; p.mp = p.maxMp;
    this.units.push(p);
    this.camera.snap(p, this.level);

    // Sığınak NPC'leri
    const W = this.level.W, H = this.level.H;
    this.npcs = [
      { id: 'blacksmith', name: 'Demirci Borin', role: 'Silah & Zırh', x: 5.2, z: 8.2, facing: 0.6, shape: 'humanoid', scale: 1.08, look: NPC_LOOKS.blacksmith },
      { id: 'alchemist', name: 'Simyacı Miriel', role: 'İksir & Şifa', x: W - 5.2, z: 8.2, facing: 2.5, shape: 'humanoid', scale: 1.0, look: NPC_LOOKS.alchemist },
      { id: 'master', name: 'Usta Valen', role: 'Meslek Ağacı [C]', x: W / 2 - 5.2, z: H - 6.5, facing: 0.2, shape: 'humanoid', scale: 1.05, look: NPC_LOOKS.master },
      { id: 'neris', name: 'Neris', role: 'Hafıza Simsarı', x: W / 2 - 4.1, z: 6.4, facing: 0.4, shape: 'humanoid', scale: 1.05, look: NPC_LOOKS.neris },
      { id: 'company', name: 'Yolcuların Ocağı', role: 'Yoldaş Kadrosu', x: W / 2 + 4.1, z: 6.4, facing: 2.7, shape: 'humanoid', scale: 1.05, look: NPC_LOOKS.company },
      { id: 'fusion', name: 'Hafıza Ocağı', role: '5 Hafızayı Birleştir', x: 5.5, z: H - 7.3, facing: .6, shape: 'humanoid', scale: 1.02, look: NPC_LOOKS.neris },
      { id: 'pact', name: 'Nakışçı Vey', role: 'Parazit Sözleşmeleri', x: W/2, z: H-5.8, facing: 1.4, shape: 'humanoid', scale: 1.05, look: { ...NPC_LOOKS.market, body: 0x66404f, trim: 0xe87f91 } },
      { id: 'market', name: 'Arşivci Lâl', role: 'Hafıza Marketi', x: 5.2, z: 13.3, facing: .4, shape: 'humanoid', scale: 1.05, look: NPC_LOOKS.market },
      { id: 'boxes', name: 'Anahtarcı Oru', role: 'Mühürlü Kutular', x: W-5.2, z: 13.1, facing: 2.7, shape: 'humanoid', scale: 1.02, look: NPC_LOOKS.boxes },
      { id: 'spirits', name: 'İzi', role: 'Spirit Bahçesi', x: W-5.2, z: H-5.7, facing: 2.8, shape: 'humanoid', scale: .95, look: NPC_LOOKS.spirits },
      { id: 'herald', name: 'Geçit Muhafızı', role: 'Kat Geçitleri', x: W / 2 + 5.2, z: H - 6.5, facing: 2.9, shape: 'humanoid', scale: 1.08, look: NPC_LOOKS.herald },
    ];

    if (this.net.party) {
      this.net.join(`party:${this.net.party}:hub:${hubFloor}`);
      this.hud.banner(`${hubFloor}. Kat Sığınağı`, 'mp', 'Özel parti sığınağı');
    } else if (pub) {
      this.net.join(`hub:${hubFloor}`);
      this.hud.banner(`GÖK MEYDANI — HERKESE AÇIK LOBİ`, 'mp',
        `${hubFloor}. Kat Mührü kırıldı! Diğer maceracılarla buluş ve Yıldız Katlarına çık.`);
      this.hud.addChat('Sistem', `Gök Meydanı açık lobisine hoş geldin! Aynı sunucudaki diğer oyuncular burada görünür.`, 'sys');
    } else {
      this.net.leave();
      this.hud.banner(`${hubFloor}. Kat Sığınağı`, 'hub', 'Nefeslen, ekipmanını güçlendir ve bir sonraki beşliğe hazırlan.');
    }
  }

  spawnUnit(enemyId, x, z, opts = {}) {
    const scale = this.level?.cfg?.scale || { hp: 1, atk: 1 };
    const u = new Unit(enemyId, { x, z, statScale: scale, floor: this.floor, ...opts });
    prepareEnemy(u, this.floorBuffs || [], this.partySize || 1);
    this.level.resolve(u);
    this.units.push(u);
    return u;
  }

  remainingEnemies() { return goalRemaining(this); }

  // ── ÖLÜM, GANİMET, MESLEK DEĞİŞİMİ ───────────────────────
  onDeath(victim) {
    if (victim === this.player) {
      this.fx.burst(victim.x, victim.z, 0xff4444, 28, { speed: 5, life: 0.9 });
      this.hud.banner('DÜŞTÜN!', 'dead', 'Son sığınakta gözlerini yeniden açıyorsun...');
      setTimeout(() => {
        if (this.save.lastHub > 0) this.enterHub(this.save.lastHub);
        else this.enterFloor(Math.max(1, this.floor));
      }, 2000);
      return;
    }

    if (victim.riftGuard) { awardRift(this); return; }
    if (victim.team === 'enemy') {
      if (!this.sharedRewards) deathBurst(this, victim);
      if (victim.isBoss) for (const unit of this.units) if (unit.encounterAdd) unit.alive = false;
      this.fx.burst(victim.x, victim.z, victim.color || 0xffffff, victim.isBoss ? 45 : 16, { speed: victim.isBoss ? 8 : 4, life: 0.7 });
      const sc = this.level.cfg?.scale || { xp: 8, gold: 3 };
      const reward = victim.encounterAdd ? 0 : victim.isBoss ? 1 + ((victim.bossTier || 1) - 1) * BALANCE.boss.reward : RANKS[victim.rank]?.reward || 1;
      const xpGain = Math.round(sc.xp * (victim.xpValue ?? 1) * reward);
      const goldGain = Math.round(sc.gold * (victim.goldValue ?? 1) * reward * rand(0.85, 1.15));
      this.save.gold += goldGain;
      if (reward) this.save.killed++;
      if (goldGain) this.fx.float(victim.x, victim.z - 0.3, `+${goldGain} 🪙`, '#ffd56b', 14, 1.6);
      if (victim.def_?.tactic === 'spore') victim.spore(this);
      awardKill(this, victim);
      const autoMastery = this.save.level === 99 && this.save.mastery.auto;
      const beforeThreshold = this.save.xp + xpGain;
      const ups = addXp(this.save, xpGain);
      if (ups > 0) this.onLevelUp(ups);
      else if (autoMastery && this.save.xp < beforeThreshold) this.player.refreshStats();

      if (this.remainingEnemies() === 0) {
        this.onFloorCleared(isBossFloor(this.floor));
      }
      this.persist();
    }
  }

  onLevelUp() {
    const p = this.player;
    p.refreshStats(true);
    this.fx.ring(p.x, p.z, 3.5, 0xffe066, 0.7);
    this.fx.burst(p.x, p.z, 0xffe066, 26, { speed: 4, up: 6, life: 0.9 });
    this.fx.float(p.x, p.z, `SEVİYE ${this.save.level}!`, '#ffe066', 22, 2.8);

    const adv = availableAdvancements(this.save.classId, this.save.level);
    if (adv.length > 0) {
      this.hud.banner(`SEVİYE ${this.save.level} — YENİ MESLEK AÇILDI!`, 'gold', '[C] tuşuyla Meslek Ağacından sınıfını seç!');
    } else if (this.save.level === SINGLEPLAYER_CAP) {
      this.hud.banner('SEVİYE 40!', 'mp', '40. Kat Gardiyanı\'nı yendiğinde Herkese Açık Lobi açılacak!');
    }
  }

  onFloorCleared(wasBoss) {
    if (this.level.portal.active) return;
    this.level.portal.active = true;
    this.fx.ring(this.level.portal.x, this.level.portal.z, 4, 0x7be8ff, 0.9);
    if (wasBoss) {
      this.save.lastHub = Math.max(this.save.lastHub, this.floor);
      this.save.maxFloor = Math.max(this.save.maxFloor, this.floor + 1);
      if (this.floor === SINGLEPLAYER_CAP) {
        this.ensureLevel(SINGLEPLAYER_CAP);
        this.hud.banner('40. KAT MÜHRÜ KIRILDI!', 'mp', 'Kuzeydeki geçitten Herkese Açık Gök Meydanı Lobisine geç!');
      } else {
        this.hud.banner('KAT GARDİYANI YIKILDI!', 'gold', `${this.floor}. Kat Sığınağı açıldı — Kuzey geçidine ilerle!`);
      }
    } else {
      this.save.maxFloor = Math.max(this.save.maxFloor, this.floor + 1);
      this.hud.toast('Kat temizlendi! Kuzeydeki geçit açıldı.');
    }
  }

  changeClass(classId) {
    if (this.net.battle) { this.hud.toast('Ortak katta mesleğini sığınakta değiştir.'); return false; }
    const cls = CLASSES[classId];
    if (!canChangeClass(this.save, classId, this.mode === 'hub')) return false;
    this.save.classId = classId;
    this.player.cds = { Q: 0, W: 0, E: 0, R: 0 };
    this.player.refreshStats(true);
    this.hud.rebuildSkillBar();
    this.persist();
    this.fx.ring(this.player.x, this.player.z, 4, cls.color, 0.8);
    this.fx.burst(this.player.x, this.player.z, cls.color, 30, { speed: 5, up: 6, life: 1 });
    this.hud.banner(`${cls.icon} ${cls.name.toUpperCase()} OLDUN!`, 'gold', cls.desc);
    return true;
  }

  ensureLevel(targetLv) {
    if (this.save.level < targetLv) {
      this.save.level = targetLv;
      this.save.xp = 0;
      this.player.refreshStats(true);
      this.persist();
    }
  }

  cheatGainLevels(n) {
    this.save.level = Math.min(99, this.save.level + n);
    this.onLevelUp();
    this.persist();
  }

  // ── ETKİLEŞİM & HEDEF SEÇİMİ ──────────────────────────────
  pickUnit(wx, wz, team) {
    let best = null, bd = 1.5;
    for (const u of this.units) {
      if (!u.alive || (team && u.team !== team) || !canFightInRift(this.player,u)) continue;
      const d = dist(wx, wz, u.x, u.z) - u.radius;
      if (d < bd) { bd = d; best = u; }
    }
    return best;
  }

  nearestEnemy(x, z, maxDist, source = this.player) {
    let best = null, bd = maxDist;
    for (const u of this.units) {
      if (!u.alive || u.team !== 'enemy' || !canFightInRift(source,u)) continue;
      const d = dist(x, z, u.x, u.z);
      if (d < bd) { bd = d; best = u; }
    }
    return best;
  }

  pickNpc(wx, wz) {
    return this.npcs.filter(n => Math.abs(wx - n.x) <= .9 * n.scale &&
      wz >= n.z - 2.5 * n.scale && wz <= n.z + .55 * n.scale).sort((a, b) => b.z - a.z)[0] || null;
  }

  nearestNpc(maxDist = 3.2) {
    let best = null, bd = maxDist;
    for (const n of this.npcs) {
      const d = dist(this.player.x, this.player.z, n.x, n.z);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  interactNpc(npc) {
    if (npc.id === 'master') this.treeModal.open();
    else if (npc.id === 'neris') this.adventureModal.open('forge');
    else if (npc.id === 'fusion') this.adventureModal.open('fusion');
    else if (['market','boxes','spirits','pact'].includes(npc.id)) this.adventureModal.open(npc.id);
    else if (npc.id === 'company') this.adventureModal.open('party');
    else this.shopModal.open(npc.id);
  }

  tryInteract() {
    if (this.floorChest && !this.save.chest.opened && dist(this.player.x, this.player.z, this.floorChest.x, this.floorChest.z) < 3) {
      return this.net.battle ? this.net.command('chest') : openChest(this);
    }
    if (this.rift && !this.save.riftClaims.includes(this.floor) && dist(this.player.x,this.player.z,this.rift.x,this.rift.z)<3)
      return this.net.battle ? this.net.command('rift') : enterRift(this,this.player);
    if (this.net.battle && this.floorEvent && dist(this.player.x, this.player.z, this.floorEvent.x, this.floorEvent.z) < 3) return this.net.command('interact');
    if (activateEvent(this)) return;
    if (this.mode === 'hub') {
      const npc = this.nearestNpc(3.5);
      if (npc) { this.interactNpc(npc); return; }
    }
    if (this.level?.portal.active && dist(this.player.x, this.player.z, this.level.portal.x, this.level.portal.z) < 3) {
      this.usePortal();
    }
  }

  usePortal() {
    if (!this.player.alive || this.anyModalOpen()) return;
    if (this.net.battle) return this.net.command('portal');
    collectLoot(this, 5);
    if (this.mode === 'hub') {
      this.enterFloor(this.hubFloor + 1);
    } else if (isBossFloor(this.floor)) {
      this.enterHub(this.floor);
    } else {
      this.enterFloor(this.floor + 1);
    }
  }

  // ── GÜNCELLEME & ÇİZİM DÖNGÜSÜ ────────────────────────────
  loop(ts) {
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    try {
      if (this.mode === 'title') { this.titleScene.draw(ts / 1000); return; }
      this.update(dt);
      this.render(dt);
      if (ts >= this.nextHudAt) { this.hud.update(); this.nextHudAt = ts + 75; }
    } catch (error) {
      if (!this.lastFrameError || ts - this.lastFrameError > 2000) {
        console.error('Oyun karesi', error);
        this.lastFrameError = ts;
      }
    } finally {
      requestAnimationFrame((t) => this.loop(t));
    }
  }

  simulate(dt) {
    this.time += dt;
    // Zamanlayıcılar
    for (const tm of this.timers) if (this.time >= tm.at) { tm.done = true; tm.fn(); }
    this.timers = this.timers.filter((t) => !t.done);

    leaveRiftArea(this);
    this.level.update(dt, this);

    for (const u of this.units) u.update(dt, this);
    // Çarpışma & yumuşak birim ayrıştırma
    const alive = this.units.filter((u) => u.alive);
    for (let i = 0; i < alive.length; i++) {
      for (let j = i + 1; j < alive.length; j++) {
        const a = alive[i], b = alive[j];
        const allies = a.team === 'player' && b.team === 'player';
        if (allies && a.save && b.save) continue; // oyuncular birbirinin yolunu kesmez
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = (a.radius + b.radius) * 0.85;
        if (d > 0 && d < m) {
          const push = (m - d) * 0.35;
          const wa = a.isBoss ? 0.1 : allies && a.save ? 0 : 0.5, wb = b.isBoss ? 0.1 : allies && b.save ? 0 : 0.5;
          a.x -= (dx / d) * push * wa; a.z -= (dz / d) * push * wa;
          b.x += (dx / d) * push * wb; b.z += (dz / d) * push * wb;
        }
      }
      this.level.resolve(alive[i]);
    }
    this.units = this.units.filter(u => u.alive || u.save);

    for (const pr of this.projectiles) pr.update(dt, this);
    this.projectiles = this.projectiles.filter((p) => !p.dead);

    this.fx.update(dt, this);
  }

  update(dt) {
    this.portalCooldown = Math.max(0, this.portalCooldown - dt);
    this.readControls();
    this.net.update(dt);
    if (this.net.battle) {
      this.time += dt;
      this.fx.updateLocal(dt);
    } else if (this.hitStop > 0) this.hitStop -= dt; // isabet anında kısa duraklama
    else {
      this.simulate(dt);
      collectLoot(this);
    }
    this.feedback.update(this);
    this.camera.update(dt, this.player, this.input, this.renderer, this.level);

    // Portal kontrolü
    const pt = this.level.portal;
    const nearPortal = pt.active && dist(this.player.x, this.player.z, pt.x, pt.z) < 1.7;
    if (nearPortal && this.portalCooldown <= 0 && this.player.alive && !this.anyModalOpen()) {
      this.portalCooldown = 0.4;
      this.usePortal();
    }

    // Etkileşim ipucu
    const nearNpc = this.mode === 'hub' ? this.nearestNpc(3.2) : null;
    if (nearNpc) this.hud.setPrompt(`[F] veya sağ tık — ${nearNpc.name} (${nearNpc.role})`);
    else if (this.rift && !this.save.riftClaims.includes(this.floor) && dist(this.player.x,this.player.z,this.rift.x,this.rift.z)<3) this.hud.setPrompt('[F] Yarığa meydan oku');
    else if (this.floorChest && !this.save.chest.opened && dist(this.player.x, this.player.z, this.floorChest.x, this.floorChest.z) < 3) this.hud.setPrompt('[F] Kat sandığını aç');
    else if (this.floorEvent && !this.floorEvent.used && !this.save.eventClaims.includes(this.floor) && !pt.active && dist(this.player.x, this.player.z, this.floorEvent.x, this.floorEvent.z) < 3) this.hud.setPrompt(`[F] · ${this.floorEvent.name} · ${this.floorEvent.note}`);
    else if (pt.active && dist(this.player.x, this.player.z, pt.x, pt.z) < 3.4) this.hud.setPrompt(`Geçide yürü — ${pt.label}`);
    else this.hud.setPrompt('');

    // İmleç altındaki düşman
    const w = this.renderer.toWorld(this.input.mouse.sx, this.input.mouse.sy);
    this.hoveredUnit = this.pickUnit(w.x, w.z, 'enemy');
    this.renderer.canvas.style.cursor = this.mode === 'floor' ? 'crosshair' : (this.mode === 'hub' && this.pickNpc(w.x, w.z) ? 'pointer' : 'default');
  }

  render(dt) {
    const R = this.renderer, L = this.level, p = this.player;
    R.begin(this.camera, dt);
    const c = R.ctx;

    c.fillStyle = '#120c12';
    c.fillRect(0, 0, R.W, R.H);

    L.drawFloor(R);
    L.drawBackWalls(R, this.time);

    if (this.hoveredUnit && this.hoveredUnit.alive) {
      R.groundCircle(this.hoveredUnit.x, this.hoveredUnit.z, this.hoveredUnit.radius * 1.35, 'rgba(255,90,60,0.22)', '#ff6a4a', 2);
    }
    for (const u of this.units) if (u.alive && u.mark) R.groundCircle(u.x, u.z, u.radius * 1.6, null, '#ffd45a', 2);
    if (this.rift && !this.save.riftClaims.includes(this.floor)) {
      R.groundCircle(this.rift.x, this.rift.z, BALANCE.rift.radius, 'rgba(150,90,210,.12)', '#b07fe0', 2);
      R.groundCircle(this.rift.x, this.rift.z, 1.1 + Math.sin(this.time * 3) * .08, 'rgba(80,40,120,.7)', '#e6b8ff', 2);
    }
    this.fx.drawGround(R, this.time);

    // Derinlik sıralı çizim (z küçükten büyüğe)
    const list = L.drawables(R, this.time, p);
    const gate = L.portal;
    list.push({ z: gate.z + .3, draw: () => drawGate(R, gate.x, gate.z, gate.active, this.time, L) });
    if (gate.active) {
      if (L.darkness) R.addLight(gate.x, gate.z, 5, 0.9, 'rgba(110,220,255,0.12)');
      R.text(gate.label, gate.x, gate.z, 4, { size: 12, color: '#fff3cf' });
    }
    const event = this.floorEvent;
    if (event && !event.used && !this.save.eventClaims.includes(this.floor) && !gate.active) {
      list.push({ z: event.z, draw: () => drawEvent(R, event, this.time, event.color) });
    }
    const box = this.floorChest;
    if (box && !this.save.chest.opened) {
      list.push({ z: box.z, draw: () => drawChest(R, box.x, box.z, this.time) });
      R.text('Kat sandığı · F', box.x, box.z, 1.5, { color: '#ffe6a8', size: 11 });
    }

    for (const u of this.units) {
      if ((!u.alive && u !== p) || R.offscreen(u.x, u.z, (u.scale || 1) * 3)) continue;
      list.push({
        z: u.z,
        draw: () => {
          for (const b of (u.netBuffs || u.buffs)) {
            if (b.color) R.groundCircle(u.x, u.z, u.radius * 1.5, null, hex(b.color), 1);
          }
          drawEntity(c, R, u, this.time);
        },
      });
    }
    for (const n of this.npcs) {
      if (R.offscreen(n.x, n.z, 4)) continue;
      list.push({
        z: n.z,
        draw: () => {
          drawEntity(c, R, n, this.time);
        },
      });
    }
    for (const a of this.net.visibleActors()) {
      if (R.offscreen(a.x, a.z, 4)) continue;
      list.push({
        z: a.z,
        draw: () => {
          R.groundCircle(a.x, a.z, 0.6, null, 'rgba(110,198,255,0.7)', 1);
          drawEntity(c, R, a, this.time);
        },
      });
    }

    list.sort((a, b) => a.z - b.z);
    for (const it of list) it.draw();

    for (const pr of this.projectiles) if (!R.offscreen(pr.x, pr.z, 4)) pr.draw(R);

    // Oyuncu ışığı + aydınlatma katmanı
    R.addLight(p.x, p.z, 8.5, .8);
    R.drawLighting(L.darkness, L.shade);

    drawExpedition(this, R);
    if (this.rift && !this.save.riftClaims.includes(this.floor)) {
      R.text(p.inRift ? 'Yarık · Halkadan çıkarak çekil' : 'Yarık · [F] Meydan oku', this.rift.x, this.rift.z, 1.3, { color: '#f0d4ff', size: 12 });
    }
    this.fx.drawAir(R);
    this.drawNameplates(R);
    this.fx.drawTexts(R);
    R.present();
  }

  drawNameplates(R) {
    const p = this.player;
    // Oyuncu: barlar yalnızca katlarda, isim yalnızca sığınakta görünür.
    if (this.mode === 'floor') {
      R.bar(p.x, p.z, 2.05, 48, p.hp / p.maxHp, '#6bd05a');
      R.bar(p.x, p.z, 1.88, 48, p.mp / p.maxMp, '#5ab0f0', undefined, 3);
    } else {
      R.text(`${TITLES[this.save.title]?.name ? TITLES[this.save.title].name + ' · ' : ''}${p.name}`, p.x, p.z, 2.1, { size: 11, color: '#f4ffe6' });
    }
    if (p.bubble && p.bubble.until > this.time) R.text(`«${p.bubble.text}»`, p.x, p.z, 2.6, { size: 12, color: '#fff6cc' });

    // Düşmanlar & çağrılanlar: sakin ve sağlam olanların barı gizli kalır.
    for (const u of this.units) {
      if (!u.alive || u === p || R.offscreen(u.x, u.z, 3)) continue;
      const top = u.isBoss ? 4.2 : u.shape === 'blob' ? 1.5 : 2;
      const col = u.team === 'player' ? '#7ddf7a' : u.isBoss ? '#ef4a3c' : u.rank === 'elite' ? '#cf86ff' : u.rank === 'veteran' ? '#64aef5' : '#ef5a48';
      if (!u.isBoss && (u.hp < u.maxHp || u.rank === 'elite' || u === this.hoveredUnit)) R.bar(u.x, u.z, top, 38, u.hp / u.maxHp, col);
      if (u.rank === 'elite' || u === this.hoveredUnit) {
        R.text(u.rank && u.rank !== 'normal' && !u.isBoss ? `${RANKS[u.rank].name} · ${u.name}` : u.name, u.x, u.z, top + 0.4, { size: 11, color: u.isBoss ? '#ffd56b' : '#ffe3d2' });
      }
      if (u.stunned(this.time)) R.text('★', u.x, u.z, top + 0.35, { size: 13, color: '#ffe066' });
    }

    // NPC adı yalnızca yaklaşınca ya da imleç üstündeyken belirir.
    const w = R.toWorld(this.input.mouse.sx, this.input.mouse.sy), hovered = this.pickNpc(w.x, w.z), near = this.nearestNpc(3.2);
    for (const n of this.npcs) {
      if (n !== hovered && n !== near) continue;
      R.text(n.name, n.x, n.z, 2.55, { size: 13, color: '#ffe08a' });
      R.text(n.role, n.x, n.z, 2.12, { size: 10, color: '#fff3dc' });
    }

    // Diğer oyuncular / lobi yoldaşları
    for (const a of this.net.visibleActors()) {
      if (R.offscreen(a.x, a.z, 4)) continue;
      const cls = CLASSES[a.classId] || CLASSES.novice;
      R.bar(a.x, a.z, 2.2, 46, (a.hp ?? 100) / (a.maxHp || 100), '#6ec6ff');
      R.text(`${cls.icon} ${TITLES[a.titleId] ? TITLES[a.titleId].name + " · " : ""}Sv.${a.level} ${a.name}`, a.x, a.z, 2.48, { size: 11, color: '#cfeaff' });
      if (a.bubble && a.bubble.until > this.time) {
        R.text(`«${a.bubble.text}»`, a.x, a.z, 2.9, { size: 12, color: '#fff6cc' });
      }
    }
  }
}
