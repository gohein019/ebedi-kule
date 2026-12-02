import { ATTRIBUTES, COMPANIONS, GLYPHS, MEMORIES, TIERS, TIER_COLORS } from '../data/adventure.js';
import { attributeSlots, buyStone, effectiveSkill, etchAttribute, GEAR_SLOTS, glyphAvailable, recruit, skillCost, updateLoadout } from '../systems/Adventure.js';

const TABS = { inventory: 'Hafızalar', skills: 'Yetenekler', forge: 'Nitelik İşleme', party: 'Parti' };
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
    this.el.onclick = (event) => {
      if (event.target === this.el) this.close();
      const button = event.target.closest('[data-action]');
      if (button && !button.disabled) this.handle(button.dataset.action, button.dataset.value);
    };
  }

  get isOpen() { return !this.el.classList.contains('hidden'); }
  close() { this.el.classList.add('hidden'); }
  open(tab = 'inventory') {
    this.tab = tab;
    this.game.shopModal.close();
    this.game.treeModal.close();
    this.el.classList.remove('hidden');
    this.game.stopPlayer();
    this.render();
  }

  handle(command, value) {
    const g = this.game, s = g.save;
    if (command === 'close') { this.close(); return; }
    if (command === 'tab') { this.tab = value; this.render(); return; }
    if (g.net.battle) {
      if (['equip', 'salvage', 'lock', 'upgrade', 'glyph'].includes(command)) {
        g.net.command('loadout', { operation: command, value });
      }
      return;
    }
    let changed = updateLoadout(s, command, value);
    if (g.mode === 'hub') {
      if (command === 'recruit') changed = recruit(s, value);
      if (command === 'stone') changed = buyStone(s, value);
      if (command === 'etch') {
        const [id, attr] = value.split(':');
        changed = etchAttribute(s, Number(id), attr);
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
      const attrs = item.attributes.map(id => ATTRIBUTES[id].name).join(', ');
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
    return Object.entries(this.game.player.cls.skills).map(([slot, id]) => {
      const skill = effectiveSkill(s, id);
      const cost = skillCost(skill.rank), glyphCost = skill.glyph ? 3 : 2;
      const glyphs = Object.entries(GLYPHS).filter(([key]) => skill.dmg || !['ember', 'frost', 'echo'].includes(key))
        .map(([key, entry]) => {
          const unlocked = glyphAvailable(s, key);
          const title = skill.glyph === key ? `✓ ${entry.name}` : unlocked ? `${entry.name} · ${glyphCost} öz` : `${entry.name} · Kilitli`;
          return `<div class="glyph-option">${action(title, 'glyph', `${id}:${key}`, !unlocked || skill.glyph === key || s.essence < glyphCost)}<small>${entry.note}</small></div>`;
        }).join('');
      return block(`${slot} · ${skill.name} · Kademe ${skill.rank}/3`, `${skill.desc}<br>${skill.mana} mana · ${skill.cd.toFixed(1)} sn`,
        action(skill.rank === 3 ? 'Azami kademe' : `Geliştir · ${cost} öz`, 'upgrade', id, skill.rank === 3 || s.essence < cost) + glyphs);
    }).join('');
  }

  forge(s) {
    const hub = this.game.mode === 'hub';
    const available = Object.entries(ATTRIBUTES);
    const gift = s.nerisGift ? '' : block('Neris’in ilk hediyesi', 'Kor veya Ayaz taşı seç. Taşı istediğin silah Hafızasına ücretsiz işle.',
      available.slice(0, 2).map(([id, a]) => action(a.name, 'gift', id, !hub)).join(''));
    const market = available.map(([id, a]) => block(`${a.name} taşı · ${s.stones[id]} adet`, a.note,
      action('12 altın + 3 öz', 'stone', id, !hub || s.gold < 12 || s.essence < 3))).join('');
    const weapons = s.memories.filter(item => MEMORIES[item.template].slot === 'weapon').map(item => {
      const slots = attributeSlots(s, item);
      return block(MEMORIES[item.template].name, `${item.attributes.length}/${slots} yuva · ${item.attributes.map(id => ATTRIBUTES[id].name).join(', ') || 'Boş'}`,
        available.map(([id, a]) => action(`${a.name} işle`, 'etch', `${item.id}:${id}`, !hub || !s.stones[id] || item.attributes.includes(id) || item.attributes.length >= slots)).join(''));
    }).join('');
    return (hub ? '' : '<p>İşlem için sığınağa dön. İlk tezgâh 5. katın ardından açılır.</p>') + gift + weapons + market;
  }

  party(s) {
    return '<p>Bir yoldaşı sığınakta kadrona al. Katlarda seçtiğin bir yoldaş sana eşlik eder.</p>' +
      Object.entries(COMPANIONS).map(([id, member]) => {
        const hired = s.recruits.includes(id);
        const active = s.companion === id;
        return block(`${member.name} · ${member.role}`, member.note,
          action(active ? 'Partiden Çıkar' : hired ? 'Partiye Al' : `Kat · ${member.cost} altın`, 'recruit', id,
            this.game.mode !== 'hub' || s.lastHub < member.hub || !hired && s.gold < member.cost));
      }).join('');
  }

  render() {
    const s = this.game.save;
    const body = this[this.tab](s);
    const tabs = Object.entries(TABS).map(([id, name]) =>
      `<button role="tab" aria-selected="${this.tab === id}" data-action="tab" data-value="${id}">${name}</button>`).join('');
    this.el.innerHTML = `<div class="modal-card shop-card adventure-card" role="dialog" aria-label="${TABS[this.tab]}">
      <div class="modal-head"><div><h2>${TABS[this.tab]}</h2><p>${s.gold} altın · ${s.essence} Hatıra Özü</p></div>
      <button type="button" class="btn-close" aria-label="Kapat" data-action="close">✕</button></div>
      <div class="adventure-tabs" role="tablist">${tabs}</div>
      <div class="shop-body adventure-body">${body}</div></div>`;
  }
}
