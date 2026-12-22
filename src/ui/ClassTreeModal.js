// ─────────────────────────────────────────────────────────────
//  MESLEK (ROL) AĞACI PENCERESİ (C tuşu veya Sınıf Ustası NPC)
//  Çırak → 4 Temel Sınıf (Sv.10) → 8 İleri Sınıf (Sv.25)
//  SVG bağlantı çizgileri ile tam ağaç görünümü + sınıf seçimi.
// ─────────────────────────────────────────────────────────────
import { canChangeClass, CLASS_LIST, CLASSES, childrenOf, lineage, SLOT_KEYS } from '../data/classes.js';
import { SKILLS } from '../data/skills.js';
import { hex } from '../core/math.js';
import { iconHtml } from '../art/pixel.js';

export class ClassTreeModal {
  constructor(game) {
    this.game = game;
    this.selected = null;
    this.el = document.getElementById('modal-tree');
    this.el.addEventListener('click', (e) => { if (e.target === this.el) this.close(); });
  }

  get isOpen() { return !this.el.classList.contains('hidden'); }
  toggle() { this.isOpen ? this.close() : this.open(); }

  open(focusId) {
    const save = this.game.save;
    const nextOpts = childrenOf(save.classId);
    this.selected = focusId || nextOpts[0]?.id || save.classId;
    this.el.classList.remove('hidden');
    this.render();
  }

  close() { this.el.classList.add('hidden'); }

  canAdvanceTo(cls) {
    const s = this.game.save;
    return !this.game.net.battle && canChangeClass(s, cls.id, this.game.mode === 'hub');
  }

  advance(classId) {
    const cls = CLASSES[classId];
    if (!cls || !this.canAdvanceTo(cls)) return;
    if (!this.game.changeClass(classId)) return;
    this.selected = classId;
    this.render();
  }

  render() {
    const save = this.game.save;
    const pathIds = new Set(lineage(save.classId).map((c) => c.id));
    const t1 = childrenOf('novice');
    const sel = CLASSES[this.selected] || CLASSES[save.classId];

    const nodeHtml = (c) => {
      const owned = pathIds.has(c.id);
      const current = c.id === save.classId;
      const unlockable = this.canAdvanceTo(c);
      const reachable = c.parent === save.classId || c.tier >= 3 || unlockable;
      const cls = ['tree-node', owned && 'owned', current && 'current', unlockable && 'unlockable',
        !owned && !reachable && 'locked', this.selected === c.id && 'selected'].filter(Boolean).join(' ');
      return `<button class="${cls}" data-cls="${c.id}" style="--c:${hex(c.color)}">
        <span class="tn-icon">${iconHtml(c.icon)}</span>
        <span class="tn-name">${c.name}</span>
        <span class="tn-req">${current ? 'Aktif' : owned ? 'Açıldı' : 'Sv.' + c.reqLevel}</span>
      </button>`;
    };

    const skillsHtml = ['Q', 'W', 'E', 'R'].map((slot) => {
      const sid = sel.skills[slot];
      const sk = sid ? SKILLS[sid] : null;
      if (!sk) return `<div class="sk-row empty"><span class="sk-key">${SLOT_KEYS[slot]}</span><span class="sk-empty">— Bu kademede kilitli —</span></div>`;
      return `<div class="sk-row">
        <span class="sk-key">${SLOT_KEYS[slot]}</span>
        <span class="sk-ico">${iconHtml(sk.icon)}</span>
        <div class="sk-body">
          <div class="sk-head"><b>${sk.name}</b><span>⏱ ${sk.cd}sn · 💧 ${sk.mana}</span></div>
          <div class="sk-desc">${sk.desc}</div>
        </div>
      </div>`;
    }).join('');

    const multBar = (label, v, max = 2) => {
      const pct = Math.min(100, Math.round((v / max) * 100));
      return `<div class="stat-bar"><span>${label}</span><div class="sb-track"><i style="width:${pct}%"></i></div><em>×${v.toFixed(2)}</em></div>`;
    };

    let actionBtn = '';
    if (sel.id === save.classId) {
      actionBtn = `<div class="adv-note ok">Şu anki mesleğin</div>`;
    } else if (this.canAdvanceTo(sel)) {
      actionBtn = `<button class="btn-primary adv-btn" id="btn-advance">${sel.icon} ${sel.name} Mesleğine Yüksel!</button>`;
     } else if (sel.tier === 4) {
      actionBtn = '<div class="adv-note">Sv.99’da sığınakta Usta Valen yanında seçilebilir.</div>';
    } else if (sel.tier === 3) {
      actionBtn = '<div class="adv-note">Sv.40’da sığınakta Usta Valen yanında seçilebilir.</div>';
    } else if (sel.parent === save.classId) {
      actionBtn = `<div class="adv-note">Yükselmek için <b>Seviye ${sel.reqLevel}</b> gerekli (Şu an: Sv.${save.level})</div>`;
    } else if (pathIds.has(sel.id)) {
      actionBtn = `<div class="adv-note">Önceki kademen</div>`;
    } else {
      const parent = CLASSES[sel.parent];
      actionBtn = `<div class="adv-note">Önce <b>${parent?.name || ''}</b> dalını seçmelisin</div>`;
    }

    this.el.innerHTML = `
      <div class="modal-card tree-card">
        <div class="modal-head">
          <div>
            <div class="eyebrow">KULE LONCASI · MESLEK AĞACI</div>
            <h2>Kader Yolu</h2>
          </div>
          <button class="btn-close" id="tree-close">✕</button>
        </div>
        <div class="tree-layout">
          <div class="tree-diagram" id="tree-diagram">
            <svg class="tree-lines" id="tree-svg"></svg>
            <div class="tier-row" data-tier="0">
              <div class="tier-tag">Başlangıç · Sv.1</div>
              ${nodeHtml(CLASSES.novice)}
            </div>
            <div class="tier-row" data-tier="1">
              <div class="tier-tag">Temel Meslekler · Sv.10</div>
              <div class="tier-group">${t1.map(nodeHtml).join('')}</div>
            </div>
            <div class="tier-row" data-tier="2">
              <div class="tier-tag">İhtisas Dalları · Sv.25</div>
              <div class="tier-branches">
                ${t1.map((p) => `<div class="branch-pair">${childrenOf(p.id).map(nodeHtml).join('')}</div>`).join('')}
              </div>
            </div>
            <div class="tier-row" data-tier="3">
              <div class="tier-tag">Usta Meslekler · Sv.40 · Sığınak</div>
              <div class="tier-group">${CLASS_LIST.filter(c => c.tier === 3).map(nodeHtml).join('')}</div>
            </div>
            <div class="tier-row" data-tier="4">
              <div class="tier-tag">Eşik Rolleri · Sv.99 · Sığınak</div>
              <div class="tier-group">${CLASS_LIST.filter(c => c.tier === 4).map(nodeHtml).join('')}</div>
            </div>
          </div>
          <aside class="tree-detail">
            <div class="td-header" style="--c:${hex(sel.color)}">
              <div class="td-ico">${iconHtml(sel.icon)}</div>
              <div>
                <span class="td-role">${sel.role}</span>
                <h3>${sel.name}</h3>
              </div>
            </div>
            <p class="td-desc">${sel.desc}</p>
            <div class="td-stats">
              ${multBar('Can', sel.mult.hp)}
              ${multBar('Mana', sel.mult.mp)}
              ${multBar('Saldırı', sel.mult.atk)}
              ${multBar('Zırh', sel.mult.def)}
            </div>
            <div class="td-skills">${skillsHtml}</div>
            ${actionBtn}
          </aside>
        </div>
      </div>`;

    this.el.querySelector('#tree-close').onclick = () => this.close();
    this.el.querySelectorAll('[data-cls]').forEach((b) => {
      b.onclick = () => { this.selected = b.dataset.cls; this.render(); };
    });
    const adv = this.el.querySelector('#btn-advance');
    if (adv) adv.onclick = () => this.advance(sel.id);

    requestAnimationFrame(() => this.drawLines(pathIds));
  }

  drawLines(pathIds) {
    const wrap = this.el.querySelector('#tree-diagram');
    const svg = this.el.querySelector('#tree-svg');
    if (!wrap || !svg) return;
    const wr = wrap.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${wr.width} ${wr.height}`);
    const center = (id) => {
      const el = wrap.querySelector(`[data-cls="${id}"]`);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left - wr.left + r.width / 2, top: r.top - wr.top, bot: r.bottom - wr.top };
    };
    let paths = '';
    for (const c of Object.values(CLASSES)) {
      if (!c.parent) continue;
      const a = center(c.parent), b = center(c.id);
      if (!a || !b) continue;
      const my = (a.bot + b.top) / 2;
      const active = pathIds.has(c.id) && pathIds.has(c.parent);
      const avail = c.parent === this.game.save.classId;
      const cls = active ? 'line-active' : avail ? 'line-avail' : 'line-dim';
      paths += `<path class="${cls}" d="M${a.x},${a.bot} C${a.x},${my} ${b.x},${my} ${b.x},${b.top}"/>`;
    }
    svg.innerHTML = paths;
  }
}
