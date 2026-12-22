// ─────────────────────────────────────────────────────────────
//  HUD: alt yetenek barı (1-4 + iksirler + can/mana/XP),
//  üst kat ve mod göstergesi, boss barı, mini harita, sohbet,
//  meslek terfi uyarısı ve prototip test konsolu.
// ─────────────────────────────────────────────────────────────
import { BUFF_NAMES } from '../world/FloorRules.js';
import { COMPANIONS } from '../data/adventure.js';
import { HudLayout } from './HudLayout.js';
import { masteryThreshold } from '../systems/Mastery.js';
import { effectiveSkill } from '../systems/Adventure.js';
import { availableAdvancements, SLOT_KEYS } from '../data/classes.js';
import { xpToNext } from '../systems/Progression.js';
import { floorTitle, isMainBossFloor, hubIsPublic, SINGLEPLAYER_CAP } from '../data/floors.js';
import { hex } from '../core/math.js';
import { iconHtml } from '../art/pixel.js';
import { potionIcon } from '../art/title.js';

export class HUD {
  constructor(game) {
    this.game = game;
    this.root = document.getElementById('hud');
    this.mm = document.getElementById('minimap');
    this.mctx = this.mm.getContext('2d');
    this.toastEl = document.getElementById('toast');
    this.bannerEl = document.getElementById('banner');
    this.promptEl = document.getElementById('interact-prompt');
    this.chatBox = document.getElementById('chat-box');
    this.chatLog = document.getElementById('chat-log');
    this.chatInput = document.getElementById('chat-input');
    this.devPanel = document.getElementById('dev-panel');
    this.slotEls = {};
    this.toastTimer = null;
    this.bannerTimer = null;

    this.layout = new HudLayout(this.root);
    this.bindStatic();
  }

  show(v) { this.root.classList.toggle('hidden', !v); }

  bindStatic() {
    const volume = document.getElementById('sound-volume'), sound = this.game.sound;
    const showVolume = () => { document.getElementById('sound-value').textContent = sound.volume ? `%${Math.round(sound.volume * 100)}` : 'Kapalı'; };
    volume.value = Math.round(sound.volume * 100);
    volume.oninput = () => { sound.setVolume(volume.value / 100); showVolume(); };
    volume.onchange = () => sound.play('coin');
    showVolume();
    document.getElementById('btn-adventure').onclick = () => this.game.adventureModal.open();
    document.getElementById('btn-open-tree').onclick = () => this.game.treeModal.toggle();
    document.getElementById('btn-cam-lock').onclick = () => {
      this.game.camera.locked = !this.game.camera.locked;
      this.toast(this.game.camera.locked ? 'Kamera kilitlendi [Y]' : 'Serbest kamera [Y]');
    };
    document.getElementById('btn-dev-toggle').classList.toggle('hidden', !this.game.devMode);
    document.getElementById('btn-dev-toggle').onclick = () => this.devPanel.classList.toggle('hidden');
    document.getElementById('pot-hp-ico').innerHTML = potionIcon('#d8483c');
    document.getElementById('pot-mp-ico').innerHTML = potionIcon('#3f8fd8');
    document.getElementById('pot-hp').onclick = () => this.game.player.usePotion(this.game, 'hp');
    document.getElementById('pot-mp').onclick = () => this.game.player.usePotion(this.game, 'mp');

    this.chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.game.net.chat(this.chatInput.value);
        this.chatInput.value = '';
        this.chatInput.blur();
      } else if (e.key === 'Escape') {
        this.chatInput.blur();
      }
    });

    // Prototip hızlı test butonları
    if (!this.game.devMode) return;
    const dev = (id, fn) => { const b = document.getElementById(id); if (b) b.onclick = fn; };
    dev('dev-lv5', () => this.game.cheatGainLevels(5));
    dev('dev-gold', () => { this.game.save.gold += 500; this.game.persist(); this.toast('+500 Altın'); });
    dev('dev-heal', () => { this.game.player.hp = this.game.player.maxHp; this.game.player.mp = this.game.player.maxMp; });
    dev('dev-f5', () => this.game.enterFloor(5));
    dev('dev-f10', () => { this.game.ensureLevel(10); this.game.enterFloor(10); });
    dev('dev-f25', () => { this.game.ensureLevel(25); this.game.enterFloor(25); });
    dev('dev-f40', () => { this.game.ensureLevel(40); this.game.enterFloor(40); });
    dev('dev-hub40', () => {
      this.game.ensureLevel(40);
      this.game.save.maxFloor = Math.max(this.game.save.maxFloor, 41);
      this.game.save.lastHub = Math.max(this.game.save.lastHub, 40);
      this.game.enterHub(40);
    });
  }

  focusChat() {
    if (this.chatBox.classList.contains('hidden')) return false;
    this.layout.reveal('chat');
    this.chatInput.focus();
    return true;
  }

  rebuildSkillBar() {
    const p = this.game.player;
    const wrap = document.getElementById('skill-slots');
    wrap.innerHTML = '';
    this.slotEls = {};
    for (const slot of ['Q', 'W', 'E', 'R']) {
      const id = p.skillIn(slot);
      const sk = effectiveSkill(p.save, id);
      const btn = document.createElement('button');
      btn.className = 'skill-slot' + (sk ? '' : ' locked');
      btn.innerHTML = sk
        ? `<span class="s-ico">${iconHtml(sk.icon)}</span>
           <span class="s-key">${SLOT_KEYS[slot]}</span>
           <span class="s-mana">${sk.mana}</span>
           <span class="s-cd"></span>
           <div class="s-tip"><b>${sk.name}</b><small>${Number(sk.cd.toFixed(1))} sn · ${sk.mana} Mana</small><p>${sk.desc}</p></div>`
        : `<span class="s-ico">${iconHtml('🔒')}</span><span class="s-key">${SLOT_KEYS[slot]}</span>
           <div class="s-tip"><b>Boş Yuva</b><p>I → Yetenekler bölümünden bir yetenek tak.</p></div>`;
      if (sk) {
        btn.onclick = () => {
          const w = this.game.renderer.toWorld(this.game.input.mouse.sx, this.game.input.mouse.sy);
          this.game.castSkill(slot, w.x, w.z);
        };
      }
      wrap.appendChild(btn);
      this.slotEls[slot] = { btn, cd: btn.querySelector('.s-cd'), sk };
    }
    const cls = p.cls;
    document.getElementById('portrait-ico').innerHTML = iconHtml(cls.icon);
    document.getElementById('portrait-ico').style.borderColor = hex(cls.color);
    document.getElementById('hero-class').textContent = cls.name;
  }

  flashSlot(slot) {
    this.game.sound.play('cast');
    const el = this.slotEls[slot]?.btn;
    if (!el) return;
    el.classList.remove('cast');
    void el.offsetWidth;
    el.classList.add('cast');
  }

  toast(msg) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastEl.classList.remove('show'), 2000);
  }

  banner(title, kind = 'normal', sub = '') {
    this.bannerEl.className = `banner show ${kind}`;
    this.bannerEl.innerHTML = `<div class="bn-title">${title}</div>${sub ? `<div class="bn-sub">${sub}</div>` : ''}`;
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => this.bannerEl.classList.remove('show'), 3600);
  }

  setPrompt(text) {
    if (text) { this.promptEl.textContent = text; this.promptEl.classList.remove('hidden'); }
    else this.promptEl.classList.add('hidden');
  }

  addChat(name, text, cls = '') {
    if (cls !== 'sys') this.layout.message();
    const row = document.createElement('div');
    row.className = 'chat-row ' + cls;
    row.innerHTML = cls === 'sys'
      ? `<em>✦ ${escapeHtml(text)}</em>`
      : `<b>${escapeHtml(name)}:</b> <span>${escapeHtml(text)}</span>`;
    this.chatLog.appendChild(row);
    while (this.chatLog.children.length > 40) this.chatLog.firstChild.remove();
    this.chatLog.scrollTop = this.chatLog.scrollHeight;
  }

  update() {
    const g = this.game, p = g.player, s = g.save;
    if (!p) return;

    // Üst bilgi
    const locEl = document.getElementById('hud-location');
    const modeEl = document.getElementById('hud-mode');
    const objEl = document.getElementById('hud-objective');
    if (g.mode === 'hub') {
      const pub = hubIsPublic(g.hubFloor) || !!g.net.party;
      locEl.textContent = g.net.party ? `${g.hubFloor}. Kat · Özel Parti` : pub ? `Gök Meydanı (${g.hubFloor}. Kat Lobisi)` : `${g.hubFloor}. Kat Sığınağı`;
      modeEl.textContent = pub ? `AÇIK LOBİ · ${g.net.onlineCount()} Oyuncu` : 'GÜVENLİ SIĞINAK';
      modeEl.className = 'mode-pill ' + (pub ? 'mp' : 'hub');
      objEl.textContent = `Sonraki Kat: ${g.hubFloor + 1}. Kat — Geçide yürü veya [F] ile tüccarlarla konuş`;
      this.chatBox.classList.toggle('hidden', !pub);
    } else {
      const mp = !!g.net.battle;
      locEl.textContent = floorTitle(g.floor);
      modeEl.textContent = mp
        ? `ÇOK OYUNCULU · ${g.net.onlineCount()} Oyuncu`
        : `TEK OYUNCULU · ${g.floor}/${SINGLEPLAYER_CAP}`;
      modeEl.className = 'mode-pill ' + (mp ? 'mp' : 'sp');
      const left = g.level.portal.active ? 0 : g.remainingEnemies();
      objEl.textContent = mp && !g.net.battleReady ? 'Sunucuya bağlanılıyor · Sunucu uyanıyorsa yaklaşık bir dakika sürebilir…' : left > 0
        ? (g.boss && g.boss.alive ? `${isMainBossFloor(g.floor) ? 'Ana Boss' : 'Miniboss'} · ${g.boss.name}${g.boss.hp < g.boss.maxHp * 0.5 ? ' · İkinci faz' : ''}` : g.floorGoal === 'bounty' ? `Av · İşaretli Seçkinler: ${left}`
          : g.floorGoal === 'escort' ? `Geçit Baskını · Muhafız ve peşindeki düşmanlar: ${left}` : `Kalan Düşman: ${left}`)
        : `✓ Kat temizlendi! Kuzeydeki geçide ilerle`;
      this.chatBox.classList.toggle('hidden', !mp);
    }

    if (g.mode === 'hub' && g.net.room && !g.net.connected) modeEl.textContent = 'Sunucuya bağlanılıyor · Sunucu uyanıyor olabilir…';
    if (g.net.room && g.net.ping != null) modeEl.textContent += ` · ${Math.round(g.net.ping)} ms`;
    const event = document.getElementById('adventure-event');
    const activeEvent = g.floorEvent && !g.floorEvent.used && !s.eventClaims.includes(g.floor) && !g.level.portal.active;
    event.classList.toggle('hidden', !activeEvent);
    if (activeEvent) event.textContent = g.floorEvent.name + ' · yakında [F]';
    const party = document.getElementById('party-status');
    const allies = (g.companions || []);
    const members = [s.name, ...[...g.net.peers.values()].map(p => p.name)];
    for (const id of s.companions) {
      const profile = COMPANIONS[id], unit = allies.find(u => u.name === profile.name);
      const state = unit?.alive ? `${Math.ceil(unit.hp)}/${unit.maxHp} Can` : g.mode === 'hub' ? 'hazır' : 'yedek / dinleniyor';
      members.push(`${profile.name} · ${state}`);
    }
    party.classList.toggle('hidden', members.length < 2);
    party.textContent = members.join('  ·  ');
    if (g.mode === 'floor' && g.floorBuffs?.length) objEl.textContent += ' · ' + g.floorBuffs.map(id => BUFF_NAMES[id]).join(' / ');
    if (g.floorChest && !s.chest.opened) objEl.textContent += ' · Kat sandığı [F]';

    // Boss barı
    const bossWrap = document.getElementById('boss-bar');
    if (g.boss && g.boss.alive && g.mode === 'floor') {
      bossWrap.classList.remove('hidden');
      document.getElementById('boss-name').textContent = `T${g.boss.bossTier} · ${g.boss.name} — ${g.boss.title}${g.boss.bossTier >= 3 && g.boss.hp <= g.boss.maxHp * .25 ? " · Üçüncü faz" : ""}`;
      document.getElementById('boss-fill').style.width = `${(g.boss.hp / g.boss.maxHp) * 100}%`;
    } else bossWrap.classList.add('hidden');

    // Alt bar: can / mana / xp / altın
    document.getElementById('hero-lv').textContent = s.level;
    document.getElementById('hp-fill').style.width = `${(p.hp / p.maxHp) * 100}%`;
    document.getElementById('hp-text').textContent = `${Math.round(p.hp)} / ${p.maxHp}` + (p.shield > 0 ? ` (+${Math.round(p.shield)})` : '');
    document.getElementById('mp-fill').style.width = `${(p.mp / p.maxMp) * 100}%`;
    document.getElementById('mp-text').textContent = `${Math.round(p.mp)} / ${p.maxMp}`;
    const need = s.level === 99 ? masteryThreshold(s.mastery) : xpToNext(s.level);
    document.getElementById('xp-fill').style.width = `${Math.min(100, (s.xp / need) * 100)}%`;
    document.getElementById('xp-text').textContent = `DP ${Math.round(s.xp)} / ${need}`;
    document.getElementById('gold-val').textContent = s.gold;
    document.getElementById('stat-atk').textContent = p.atk;
    document.getElementById('stat-def').textContent = p.def;
    document.getElementById('pot-hp-cnt').textContent = s.potions.hp;
    document.getElementById('pot-mp-cnt').textContent = s.potions.mp;

    // Bekleme süreleri
    for (const slot of ['Q', 'W', 'E', 'R']) {
      const o = this.slotEls[slot];
      if (!o || !o.sk) continue;
      const cd = p.cds[slot];
      o.btn.classList.toggle('oom', p.mp < o.sk.mana);
      if (cd > 0.05) {
        o.cd.style.display = 'flex';
        o.cd.textContent = cd >= 1 ? Math.ceil(cd) : cd.toFixed(1);
        const stage = g.net.battle ? (p.netCombo?.slot === slot && p.netCombo.stage)
          : (p.combo?.slot === slot && g.time >= p.combo.from && g.time <= p.combo.until && p.combo.stage+1);
        if (stage) o.cd.textContent = stage === 2 ? 'II' : 'III';
      } else o.cd.style.display = 'none';
    }

    // Meslek terfi bildirimi
    const adv = availableAdvancements(s.classId, s.level);
    const treeBtn = document.getElementById('btn-open-tree');
    treeBtn.classList.toggle('pulse', adv.length > 0);
    document.getElementById('adv-badge').classList.toggle('hidden', adv.length === 0);

    if (this.layout.visible('map')) this.drawMinimap();
  }

  drawMinimap() {
    const g = this.game, L = g.level;
    if (!L) return;
    const c = this.mctx, W = this.mm.width, H = this.mm.height;
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#e8c48a';
    c.fillRect(0, 0, W, H);
    const sx = (W - 12) / L.W, sz = (H - 12) / L.H;
    const ox = 6, oz = 6;
    c.strokeStyle = '#8a5530';
    c.strokeRect(ox, oz, L.W * sx, L.H * sz);

    // engeller
    c.fillStyle = '#b98a58';
    for (const o of L.obstacles) {
      if (o.w) c.fillRect(ox + o.x * sx, oz + o.z * sz, Math.max(2, o.w * sx), Math.max(2, o.d * sz));
      else c.fillRect(ox + o.x * sx - 1.5, oz + o.z * sz - 1.5, 3, 3);
    }
    // portal
    c.fillStyle = L.portal.active ? '#3f9acc' : '#8c7a70';
    c.beginPath(); c.arc(ox + L.portal.x * sx, oz + L.portal.z * sz, 4, 0, Math.PI * 2); c.fill();

    // NPC'ler
    for (const n of g.npcs) {
      c.fillStyle = '#7a4fb0';
      c.fillRect(ox + n.x * sx - 2, oz + n.z * sz - 2, 4, 4);
    }
    // Düşmanlar / müttefikler
    for (const u of g.units) {
      if (!u.alive || u === g.player) continue;
      c.fillStyle = u.team === 'player' ? '#3f9a4a' : u.isBoss ? '#ff3b3b' : '#c93a2e';
      const r = u.isBoss ? 4.5 : 2.3;
      c.beginPath(); c.arc(ox + u.x * sx, oz + u.z * sz, r, 0, Math.PI * 2); c.fill();
    }
    // Uzak oyuncular
    for (const a of g.net.visibleActors()) {
      c.fillStyle = '#2f7fb8';
      c.beginPath(); c.arc(ox + a.x * sx, oz + a.z * sz, 2.8, 0, Math.PI * 2); c.fill();
    }
    // Oyuncu
    c.fillStyle = '#3a2018';
    c.beginPath(); c.arc(ox + g.player.x * sx, oz + g.player.z * sz, 3.4, 0, Math.PI * 2); c.fill();
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
