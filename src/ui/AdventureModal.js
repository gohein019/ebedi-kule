import { nextService, openServices } from '../data/hub.js';
import { PACTS, TITLES } from '../data/traditions.js';
import { buyOffer, feedSpirit, offers, openBox, rerollMarket, selectSpirit, spiritPrice } from '../systems/Market.js';
import { SPIRITS } from '../data/economy.js';
import { STAT_LABELS, masteryThreshold } from '../systems/Mastery.js';
import { BALANCE } from '../data/balance.js';
import { SLOT_EFFECTS, ATTRIBUTES, COMPANIONS, GLYPHS, MEMORIES, TIERS, TIER_COLORS } from '../data/adventure.js';
import { activeClassSkill, classSkillOptions, CLASS_SKILL_SLOTS, SLOT_KEYS } from '../data/classes.js';
import {
  attributeCost, attributeMastery, attributeRank, attributeSlots, attributeSynergies, buyStone, canFuseMemory, effectiveSkill,
  etchAttribute, fuseMemories, GEAR_SLOTS, glyphAvailable, MAX_SKILL_RANK, recruit, refineAttribute, removeAttribute,
  skillCost, skillLevelRequired, updateLoadout,
} from '../systems/Adventure.js';

const TABS = { inventory: 'Hafızalar', skills: 'Yetenekler', forge: 'Nitelik İşleme', fusion: 'Hafıza Ocağı', party: 'Yoldaşlar', mastery: 'Unvan ve Ustalık', market: 'Hafıza Vitrini', boxes: 'Kutular', spirits: 'Ruhlar', pact: 'Sözleşmeler' };
const BAG = ['inventory', 'skills', 'mastery'];
const action = (text, cmd, value, disabled = false) =>
  `<button type="button" class="btn-gold" data-action="${cmd}" data-value="${value}" ${disabled ? 'disabled' : ''}>${text}</button>`;
const block = (title, description, buttons = '') =>
  `<article class="shop-item adventure-item"><div><b>${title}</b><p>${description}</p></div><div class="adventure-buttons">${buttons}</div></article>`;
const escapeText = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export class AdventureModal {
  constructor(game) {
    this.game = game;
    this.el = document.getElementById('modal-adventure');
    this.tab = 'inventory';
    this.npc = null; // konuşulan kişi; çanta açıkken boş
    this.fusionTier = 0;
    this.selected = new Set();
    this.el.onclick = (event) => {
      if (event.target === this.el) this.close();
      const button = event.target.closest('[data-action]');
      if (button && !button.disabled) this.handle(button.dataset.action, button.dataset.value);
    };
  }

  get isOpen() { return !this.el.classList.contains('hidden'); }
  close() { this.el.classList.add('hidden'); }
  /** Çanta: Hafızalar, yetenekler, unvanlar. */
  open() { this.show('inventory', null); }
  /** Sığınaktaki bir kişinin açık işleri. */
  talk(npc, service) { this.show(service || openServices(npc, this.game.save)[0], npc); }

  /** Unvan sekmesi ilk unvan kazanılana ya da ustalık açılana kadar görünmez. */
  tabs() {
    const s = this.game.save;
    if (this.npc) return openServices(this.npc, s);
    return BAG.filter(id => id !== 'mastery' || s.level >= 99 || Object.values(TITLES).some(t => t.earned(s)));
  }

  show(tab, npc) {
    this.tab = tab;
    this.npc = npc;
    this.selected.clear();
    this.game.shopModal.close();
    this.game.treeModal.close();
    this.el.classList.remove('hidden');
    this.render();
  }

  handle(command, value) {
    const g = this.game, s = g.save;
    if (command === 'close') { this.close(); return; }
    if (command === 'tab' && this.tabs().includes(value)) { this.tab = value; this.selected.clear(); this.render(); return; }
    if (command === 'fusionTier') { this.fusionTier = Number(value); this.selected.clear(); this.render(); return; }
    if (command === 'fusionSelect') {
      const id = Number(value);
      if (!this.selected.delete(id) && this.selected.size < 5) this.selected.add(id);
      this.render();
      return;
    }
    if (g.net.battle) {
      if (['equip', 'salvage', 'lock', 'upgrade', 'glyph', 'selectSkill', 'mastery', 'masteryAuto', 'title'].includes(command)) {
        g.net.command('loadout', { operation: command, value });
      }
      return;
    }
    let changed = updateLoadout(s, command, value);
    if (g.mode === 'hub') {
      if (command === 'pact' && Object.hasOwn(PACTS,value)) { s.pact = s.pact === value ? null : value; changed = true; }
      if (command === 'buyOffer') changed = buyOffer(s,Number(value));
      if (command === 'reroll') changed = rerollMarket(s);
      if (command === 'spiritFeed') changed = feedSpirit(s,value);
      if (command === 'spiritSelect') changed = selectSpirit(s,value);
      if (command === 'box') {
        const result = openBox(s,value);
        if (result) {
          this.prize = `${['Küçük ödül','Orta ödül','Büyük ödül'][result.rank]} · ${result.gold} altın + ${result.essence} öz`;
          g.hud.toast(this.prize);
          changed = true;
        }
      }
      if (command === 'recruit') changed = recruit(s, value);
      if (command === 'stone') changed = buyStone(s, value);
      if (command === 'fuse') {
        const item = fuseMemories(s, [...this.selected]);
        if (item) {
          this.selected.clear();
          g.hud.toast(`Üretildi · ${MEMORIES[item.template].name} · Kademe ${item.tier + 1}`);
          changed = true;
        }
      }
      const attributeAction = { etch: etchAttribute, refine: refineAttribute, unetch: removeAttribute }[command];
      if (attributeAction) {
        const [id, attr] = value.split(':');
        changed = attributeAction(s, Number(id), attr);
      }
      if (command === 'gift' && !s.nerisGift && ATTRIBUTES[value] && ['ember', 'frost'].includes(value)) {
        s.nerisGift = true;
        s.stones[value]++;
        changed = true;
      }
    }
    if (!changed) return;
    g.player.refreshStats();
    g.hud.rebuildSkillBar();
    g.persist();
    this.render();
  }

  inventory(s) {
    const slots = Object.entries(GEAR_SLOTS).map(([key, label]) => {
      const item = s.memories.find(entry => entry.id === s.gear[key]);
      return `<span>${label} <strong>${item ? MEMORIES[item.template].name : 'Boş'}</strong></span>`;
    }).join('');
    const stat = (item) => Math.round(MEMORIES[item.template].stat * (1 + item.tier * 0.29));
    const entries = [...s.memories].sort((a, b) => b.tier - a.tier || b.id - a.id).map(item => {
      const template = MEMORIES[item.template];
      const active = s.gear[template.slot] === item.id;
      const compared = s.memories.find(entry => entry.id === s.gear[template.slot]);
      const delta = compared && !active ? stat(item) - stat(compared) : 0;
      const attrs = item.attributes.map(id => `${ATTRIBUTES[id].name} ${attributeRank(item, id)}`).join(', ');
      const name = `<span style="color:${TIER_COLORS[item.tier]}">${template.name} · ${TIERS[item.tier]} ${item.tier + 1}</span>`;
      const statText = template.slot === 'weapon' ? `+${stat(item)} saldırı` : template.slot === 'armor'
        ? `+${stat(item) * 2} can · +${(stat(item) / 4).toFixed(1)} savunma` : `+${stat(item)} mana`;
      return block(name, `${GEAR_SLOTS[template.slot]} · ${statText}${delta ? ` (${delta > 0 ? '+' : ''}${delta} eşya gücü)` : ''} · ${escapeText(item.source)}${attrs ? ` · ${attrs}` : ''}<br>${template.note}`,
        action(active ? 'Çıkar' : 'Kuşan', 'equip', item.id) + action(item.locked ? 'Kilidi Aç' : 'Kilitle', 'lock', item.id) +
        action(`Ayrıştır +${2 + item.tier * 2} öz`, 'salvage', item.id, active || item.locked));
    });
    return `<div class="adventure-slots">${slots}</div>${entries.join('') || '<p>İlk Hafıza 1. katta düşer. Işığın üzerine yürüyerek al.</p>'}`;
  }

  skills(s) {
    const slots = CLASS_SKILL_SLOTS.map(slot => {
      const active = activeClassSkill(s, slot);
      const options = classSkillOptions(s.classId, slot);
      if (!options.length) return '';
      const entries = options.map(id => {
        const skill = effectiveSkill(s, id);
        const cost = skillCost(skill.rank), glyphCost = skill.glyph ? 3 : 2;
        const level = skillLevelRequired(skill.rank + 1);
        const glyphs = Object.entries(GLYPHS).filter(([key]) => skill.dmg || !['ember', 'frost', 'echo'].includes(key))
          .map(([key, entry]) => {
            const unlocked = glyphAvailable(s, key);
            const title = skill.glyph === key ? `✓ ${entry.name}` : unlocked ? `${entry.name} · ${glyphCost} öz` : `${entry.name} · Kilitli`;
            return `<div class="glyph-option">${action(title, 'glyph', `${id}:${key}`, !unlocked || skill.glyph === key || s.essence < glyphCost)}<small>${entry.note}</small></div>`;
          }).join('');
        const rankLabel = skill.rank === MAX_SKILL_RANK ? 'Azami kademe' : s.level < level ? `Gerekli Sv.${level}` : `Geliştir · ${cost} öz`;
        return block(`${skill.icon} ${skill.name} · Kademe ${skill.rank}/${MAX_SKILL_RANK}`, `${skill.desc}<br>${skill.mana} mana · ${skill.cd.toFixed(1)} sn`,
          action(active === id ? `✓ ${SLOT_KEYS[slot]}. yuvada` : `${SLOT_KEYS[slot]}. yuvaya tak`, 'selectSkill', `${slot}:${id}`, active === id)
          + action(rankLabel, 'upgrade', id, skill.rank === MAX_SKILL_RANK || s.level < level || s.essence < cost)
          + `<details class="skill-glyphs" data-glyph="${slot}:${id}"><summary>Yetenek izleri${skill.glyph ? ' · ' + GLYPHS[skill.glyph].name : ''}</summary><div class="adventure-buttons">${glyphs}</div></details>`);
      }).join('');
      return `<section class="skill-group"><div class="skill-group-head"><b>${SLOT_KEYS[slot]}</b>${action('Yuvayı Boşalt', 'selectSkill', `${slot}:none`, !active)}</div>${entries}</section>`;
    }).join('');
    return '<p>Her tuşa en fazla bir yetenek takılır. Yuvayı değiştirince mevcut bekleme süresi devam eder.</p>' + slots;
  }

  fusion(s) {
    const hub = this.game.mode === 'hub';
    const items = s.memories.filter(item => item.tier === this.fusionTier && canFuseMemory(s, item));
    const selected = items.filter(item => this.selected.has(item.id));
    const tabs = TIERS.slice(0, -1).map((label, tier) =>
      action(`${tier + 1} · ${label}`, 'fusionTier', tier, tier === this.fusionTier)).join('');
    const entries = items.map(item => {
      const picked = this.selected.has(item.id);
      const template = MEMORIES[item.template];
      const attributes = item.attributes.map(key => ATTRIBUTES[key].name).join(', ');
      return block(template.name, `${GEAR_SLOTS[template.slot]} · ${escapeText(item.source)}${attributes ? ' · ' + attributes : ''}`,
        action(picked ? '✓ Seçili' : 'Seç', 'fusionSelect', item.id, !hub || !picked && selected.length >= 5));
    }).join('');
    return `<div class="adventure-buttons">${tabs}</div>
      <p>Beş aynı kademeyi seç. Ocak, rastgele bir ${TIERS[this.fusionTier + 1]} Hafıza verir. Takılı ve kilitli Hafızalar korunur. Seçilen Hafızaların nitelikleri de harcanır.</p>
      ${action(`Birleştir · ${selected.length}/5`, 'fuse', '', !hub || selected.length !== 5)}
      ${entries || '<p>Bu kademede birleştirilebilecek Hafıza yok.</p>'}`;
  }

  market(s) {
    const hub = this.game.mode === 'hub';
    return block(`${s.market.floor}. kat vitrini`, 'Ulaştığın en yüksek kat değişince vitrinin yenilenir. Fazla Hafızalarını çantandan ayrıştırabilirsin.',
      action(`Vitrini yenile · ${BALANCE.market.reroll} altın`, 'reroll','',!hub || s.gold < BALANCE.market.reroll)) +
      offers(s).map(o => block(MEMORIES[o.template].name, `${TIERS[o.tier]} · ${GEAR_SLOTS[MEMORIES[o.template].slot]}`,
        action(s.market.sold.includes(o.index) ? 'Satıldı' : `${o.gold} altın + ${o.essence} öz`, 'buyOffer',o.index,
          !hub || s.market.sold.includes(o.index) || s.gold < o.gold || s.essence < o.essence))).join('');
  }

  boxes(s) {
    const hub = this.game.mode === 'hub', percent = n => Number((n*100).toFixed(1));
    return '<p>Kutular oyun içi altınla açılır. Her kutunun garantisi ayrı sayılır.</p>' + (this.prize ? `<p role="status">${this.prize}</p>` : '') +
      Object.entries(BALANCE.boxes).map(([id,b]) => {
        const odds = [1-b.mid-b.top,b.mid,b.top];
        const table = b.prizes.map(([g,e],i) => `%${percent(odds[i])} → ${g} altın + ${e} öz`).join('<br>');
        return block(b.name, `${table}<br>Büyük ödül garantisi · ${s.boxPity[id]}/${BALANCE.boxPity} · En geç ${BALANCE.boxPity-s.boxPity[id]} açılışta.`,
          action(`Aç · ${b.cost} altın`, 'box',id,!hub || s.gold < b.cost));
      }).join('');
  }

  spirits(s) {
    const hub = this.game.mode === 'hub';
    return '<p>Bir ruh sana eşlik eder. Besleyerek güçlendirirsin. Dinlenirken seviyesini korur.</p>' +
      Object.entries(SPIRITS).map(([id,v]) => {
        const level=s.spirits[id] || 0, price=spiritPrice(level), full=level >= BALANCE.spirits.cap;
        return block(`${v.name} · ${level}/${BALANCE.spirits.cap}`,
          `${v.label} +%${Number((level*BALANCE.spirits.step*100).toFixed(1))} · Her kademe +%${BALANCE.spirits.step*100}`,
          action(full ? 'Azami' : `${level ? 'Besle' : 'Bağ kur'} · ${price.gold} altın + ${price.essence} öz`, 'spiritFeed', id,
            !hub || full || s.gold < price.gold || s.essence < price.essence) +
          action(s.activeSpirit === id ? 'Dinlendir' : 'Etkinleştir','spiritSelect',id,!hub || !level));
      }).join('');
  }

  pact(s) {
    return Object.entries(PACTS).map(([id,p]) => block(p.name,
      `Kazanç: +%${BALANCE.pactGain*100} ${p.benefit}. Bedel: azami can −%${BALANCE.pactHealth*100}. Aynı anda tek sözleşme taşınır. Çıkarma ücretsizdir.`,
      action(s.pact === id ? 'Sözleşmeyi çıkar' : 'Bedeli kabul et', 'pact',id,this.game.mode !== 'hub'))).join('');
  }

  mastery(s) {
    const titles = Object.entries(TITLES).map(([id,t]) => block(t.name, `${t.note} · +%2 ${STAT_LABELS[t.stat].toLowerCase()}`,
      action(s.title === id ? 'Unvanı çıkar' : 'Unvanı tak','title',id,!t.earned(s)))).join('');
    if (s.level < 99) return titles + '<p>99. seviyede deneyim kazanarak can, mana, saldırı veya savunmaya kalıcı puan verebilirsin.</p>';
    return titles + block(`Ustalık · ${s.mastery.points} puan`, `Sonraki puan: ${s.xp} / ${masteryThreshold(s.mastery)} DP. Otomatik dağıtım en az puan verdiğin niteliği seçer.`,
      action(s.mastery.auto ? 'Otomatik dağıtımı kapat' : 'Otomatik dağıtımı aç', 'masteryAuto', '')) +
      Object.entries(STAT_LABELS).map(([key,name]) => block(name, `${s.mastery.stats[key]} puan · Puan başına +${BALANCE.statStep[key]} temel ${name.toLowerCase()}`,
        action('+1 puan ver', 'mastery', key, !s.mastery.points))).join('');
  }

  forge(s) {
    const hub = this.game.mode === 'hub';
    const available = Object.entries(ATTRIBUTES);
    const gift = s.nerisGift ? '' : block('Neris’in ilk hediyesi', 'Kor veya Ayaz taşı seç. Taşı istediğin silah Hafızasına ücretsiz işle.',
      available.slice(0, 2).map(([id, a]) => action(a.name, 'gift', id, !hub)).join(''));
    const market = available.map(([id, a]) => block(`${a.name} taşı · ${s.stones[id]} adet`, a.note,
      action('12 altın + 3 öz', 'stone', id, !hub || s.gold < 12 || s.essence < 3))).join('');
    const gear = s.memories.map(item => {
      const slot = MEMORIES[item.template].slot;
      const note = id => SLOT_EFFECTS[slot]?.[id] ? SLOT_EFFECTS[slot][id] + ' · kademe başına %3' : ATTRIBUTES[id].note;
      const slots = attributeSlots(s, item);
      const synergies = attributeSynergies(item.attributes);
      const loaded = item.attributes.map(id => {
        const rank = attributeRank(item, id);
        const cost = attributeCost(rank), max = attributeMastery(s, item);
        return block(`${ATTRIBUTES[id].name} · ${['', 'I', 'II', 'III'][rank]}`, note(id),
          action(rank === 3 ? 'Azami' : rank >= max ? 'Ustalık Kapalı' : `Geliştir · 1 taş + ${cost.gold} altın + ${cost.essence} öz`,
            'refine', `${item.id}:${id}`, !hub || rank >= max || !s.stones[id] || s.gold < cost.gold || s.essence < cost.essence)
          + action('Sök · 10 altın', 'unetch', `${item.id}:${id}`, !hub || s.gold < 10));
      }).join('');
      return `<section class="forge-weapon">${block(MEMORIES[item.template].name, `${GEAR_SLOTS[slot]} · ${item.attributes.length}/${slots} yuva · Kademe ${item.tier + 1}
        ${synergies.length ? '<br>' + synergies.join('<br>') : ''}`,
        available.filter(([id]) => !item.attributes.includes(id)).map(([id, a]) =>
          action(`${a.name} işle · ${SLOT_EFFECTS[slot]?.[id] || (id === "haste" ? "bekleme" : "vuruş")}`, 'etch', `${item.id}:${id}`, !hub || !s.stones[id] || item.attributes.length >= slots)).join(''))}${loaded}</section>`;
    }).join('');
    return '<p>Kademe II nitelikler için İşlenmiş Hafıza, Kademe III için Yadigâr Hafıza ve 15. kat sığınağı gerekir. Söktüğün nitelikten bir taş geri alırsın.</p>' + gift + gear + market;
  }

  party(s) {
    return '<p>İki yoldaş seçebilirsin. Partide toplam üç yer vardır. Arkadaşın geldiğinde boş yer kadar yoldaş savaşır.</p>' +
      Object.entries(COMPANIONS).map(([id, member]) => {
        const hired = s.recruits.includes(id);
        const active = s.companions.includes(id);
        return block(`${member.name} · ${member.role}`, member.note,
          action(active ? 'Partiden Çıkar' : hired ? 'Partiye Al' : `Kat · ${member.cost} altın`, 'recruit', id,
            this.game.mode !== 'hub' || !active && s.companions.length >= 2 || s.lastHub < member.hub || !hired && s.gold < member.cost));
      }).join('');
  }

  render() {
    const s = this.game.save;
    const previous = this.el.querySelector('.shop-body');
    const scroll = previous?.dataset.tab === this.tab ? previous.scrollTop : 0;
    const openGlyphs = new Set([...this.el.querySelectorAll('details[open]')].map(details => details.dataset.glyph));
    const body = this[this.tab](s);
    const visible = this.tabs(), next = this.npc && nextService(this.npc, s);
    const tabs = visible.map(id =>
      `<button role="tab" aria-selected="${this.tab === id}" data-action="tab" data-value="${id}">${TABS[id]}</button>`).join('');
    const title = this.npc ? this.npc.name : TABS[this.tab];
    this.el.innerHTML = `<div class="modal-card shop-card adventure-card" role="dialog" aria-label="${title}">
      <div class="modal-head"><div><h2>${title}</h2>${this.npc ? `<p class="npc-quote">${this.npc.quote}</p>` : ''}<p>${s.gold} altın · ${s.essence} Hatıra Özü</p></div>
      <button type="button" class="btn-close" aria-label="Kapat" data-action="close">✕</button></div>
      ${visible.length > 1 ? `<div class="adventure-tabs" role="tablist">${tabs}</div>` : ''}
      <div class="shop-body adventure-body" data-tab="${this.tab}">${body}${next ? `<p class="next-service">${next[1]}. kat sığınağında açılacak: ${TABS[next[0]]}</p>` : ''}</div></div>`;
    this.el.querySelector('.shop-body').scrollTop = scroll;
    for (const details of this.el.querySelectorAll('details[data-glyph]')) details.open = openGlyphs.has(details.dataset.glyph);
  }
}
