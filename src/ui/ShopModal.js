// ─────────────────────────────────────────────────────────────
//  SIĞINAK (HUB) DİYALOGLARI: Demirci, Simyacı, Geçit Muhafızı
// ─────────────────────────────────────────────────────────────
import { buyUpgrade, upgradeCost, POTION_PRICES, FORGE_CAP } from '../systems/Progression.js';
import { BOSS_EVERY, SINGLEPLAYER_CAP } from '../data/floors.js';

export class ShopModal {
  constructor(game) {
    this.game = game;
    this.kind = null;
    this.el = document.getElementById('modal-shop');
    this.el.addEventListener('click', (e) => { if (e.target === this.el) this.close(); });
  }

  get isOpen() { return !this.el.classList.contains('hidden'); }
  close() { this.el.classList.add('hidden'); this.kind = null; }

  open(kind) {
    this.kind = kind;
    this.el.classList.remove('hidden');
    this.render();
  }

  render() {
    const s = this.game.save;
    let title = '', sub = '', body = '';

    if (this.kind === 'blacksmith') {
      title = 'Demirci Borin';
      sub = '«Örsüm kuledeki en sert çeliği döver, evlat.»';
      const wc = upgradeCost(s.weaponLv), ac = upgradeCost(s.armorLv);
      const disabled = (lv, cost) => lv >= FORGE_CAP || s.gold < cost.gold || s.essence < cost.essence;
      const label = (lv, cost) => lv >= FORGE_CAP ? 'AZAMİ' : `🪙 ${cost.gold}${cost.essence ? ' · ' + cost.essence + ' öz' : ''}`;
      body = `
        <div class="shop-gold">Kesendeki Altın: <b>🪙 ${s.gold} · ${s.essence} öz</b></div>
        <div class="shop-item">
          <div>
            <b>⚔️ Silah Bileme (+${s.weaponLv} → ${s.weaponLv >= FORGE_CAP ? "Azami" : "+" + (s.weaponLv + 1)})</b>
            <p>Saldırı gücünü kalıcı olarak +%8 artırır.</p>
          </div>
          <button class="btn-gold" id="buy-wpn" ${disabled(s.weaponLv, wc) ? 'disabled' : ''}>${label(s.weaponLv, wc)}</button>
        </div>
        <div class="shop-item">
          <div>
            <b>🛡️ Zırh Perçinleme (+${s.armorLv} → ${s.armorLv >= FORGE_CAP ? "Azami" : "+" + (s.armorLv + 1)})</b>
            <p>Azami can ve savunmayı kalıcı olarak +%8 artırır.</p>
          </div>
          <button class="btn-gold" id="buy-arm" ${disabled(s.armorLv, ac) ? 'disabled' : ''}>${label(s.armorLv, ac)}</button>
        </div>
        <div class="shop-item"><div><b>Silaha nitelik işle</b><p>Neris’ten aldığın taşı bir silah Hafızasına bağla.</p></div><button class="btn-gold" id="open-etch">Nitelikler</button></div>`;
    } else if (this.kind === 'alchemist') {
      title = 'Simyacı Miriel';
      sub = '«Kaynamış ejder kökü mü, yoksa mavi yıldız özü mü?»';
      body = `
        <div class="shop-gold">Kesendeki Altın: <b>🪙 ${s.gold}</b></div>
        <div class="shop-item">
          <div>
            <b>🧪 Kızıl Can İksiri (Çantada: ${s.potions.hp})</b>
            <p>[1] tuşuyla anında canının %45'ini doldurur.</p>
          </div>
          <button class="btn-gold" id="buy-hp" ${s.gold < POTION_PRICES.hp ? 'disabled' : ''}>🪙 ${POTION_PRICES.hp}</button>
        </div>
        <div class="shop-item">
          <div>
            <b>💧 Gök Mana İksiri (Çantada: ${s.potions.mp})</b>
            <p>[2] tuşuyla anında mananın %50'sini doldurur.</p>
          </div>
          <button class="btn-gold" id="buy-mp" ${s.gold < POTION_PRICES.mp ? 'disabled' : ''}>🪙 ${POTION_PRICES.mp}</button>
        </div>
        <div class="shop-item">
          <div>
            <b>✨ Çeşme Kutsaması</b>
            <p>Sığınakta dinlenerek can ve mananı tamamen yenile.</p>
          </div>
          <button class="btn-gold" id="buy-rest">Ücretsiz</button>
        </div>`;
    } else if (this.kind === 'herald') {
      title = 'Geçit Muhafızı';
      const pub = s.maxFloor > SINGLEPLAYER_CAP || this.game.hubFloor >= SINGLEPLAYER_CAP;
      sub = pub
        ? '«40. katın mührünü kırdın! Gök Meydanı ve Yıldız Katları artık tüm maceracılara açık.»'
        : '«Her 5 katta bir Kat Gardiyanı\'nı devirdiğinde bu sığınak mühürlerini açarsın. 40. katta tüm maceracıların buluştuğu Gök Meydanı seni bekler.»';
      const hubs = [];
      for (let f = BOSS_EVERY; f <= Math.max(s.lastHub, BOSS_EVERY); f += BOSS_EVERY) {
        if (f <= s.lastHub) hubs.push(f);
      }
      const warpBtns = [1, ...hubs.map((h) => h + 1)].filter((f) => f <= s.maxFloor);
      body = `
        <div class="warp-section">
          <div class="eyebrow">AÇILAN KAT GEÇİTLERİ</div>
          <div class="warp-grid">
            ${warpBtns.map((f) => `<button class="warp-btn" data-floor="${f}">
              <span>${f}. Kat</span>
              <small>${f > SINGLEPLAYER_CAP ? '🌐 Çok Oyunculu' : '🗡️ Tek Oyunculu'}</small>
            </button>`).join('')}
          </div>
        </div>
        ${s.lastHub >= BOSS_EVERY ? `<div class="warp-section">
          <div class="eyebrow">SIĞINAKLAR</div>
          <div class="warp-grid">
            ${hubs.map((h) => `<button class="warp-btn hub" data-hub="${h}">
              <span>${h}. Kat Sığınağı</span>
              <small>${h >= SINGLEPLAYER_CAP ? '🌐 Açık Lobi' : '🔥 Dinlenme'}</small>
            </button>`).join('')}
          </div>
        </div>` : ''}`;
    }

    this.el.innerHTML = `
      <div class="modal-card shop-card">
        <div class="modal-head">
          <div>
            <div class="eyebrow">KULE SIĞINAĞI</div>
            <h2>${title}</h2>
            <p class="npc-quote">${sub}</p>
          </div>
          <button class="btn-close" id="shop-close">✕</button>
        </div>
        <div class="shop-body">${body}</div>
      </div>`;

    this.el.querySelector('#shop-close').onclick = () => this.close();
    const bind = (id, fn) => { const b = this.el.querySelector(id); if (b) b.onclick = fn; };
    bind('#open-etch', () => this.game.adventureModal.open('forge'));
    for (const [id, key] of [['#buy-wpn', 'weaponLv'], ['#buy-arm', 'armorLv']]) {
      bind(id, () => {
        if (!buyUpgrade(s, key)) return;
        this.game.player.refreshStats();
        this.game.persist();
        this.render();
      });
    }
    bind('#buy-hp', () => {
      if (s.gold >= POTION_PRICES.hp) { s.gold -= POTION_PRICES.hp; s.potions.hp++; this.game.persist(); this.render(); }
    });
    bind('#buy-mp', () => {
      if (s.gold >= POTION_PRICES.mp) { s.gold -= POTION_PRICES.mp; s.potions.mp++; this.game.persist(); this.render(); }
    });
    bind('#buy-rest', () => {
      this.game.player.hp = this.game.player.maxHp;
      this.game.player.mp = this.game.player.maxMp;
      this.game.hud.toast('Can ve manan tamamen yenilendi!');
      this.close();
    });
    this.el.querySelectorAll('[data-floor]').forEach((b) => {
      b.onclick = () => { this.close(); this.game.enterFloor(parseInt(b.dataset.floor, 10)); };
    });
    this.el.querySelectorAll('[data-hub]').forEach((b) => {
      b.onclick = () => { this.close(); this.game.enterHub(parseInt(b.dataset.hub, 10)); };
    });
  }
}
