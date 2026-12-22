// Girişler:
//  WASD / oklar : yürü            Sol tık / Boşluk : saldır (basılı tutulabilir)
//  1 2 3 4      : yetenek         Q / E            : can / mana iksiri
//  Sağ tık / F  : konuş, aç       C, I             : meslekler, hafızalar
//  Y            : kamera kilidi   Enter            : sohbet   ` : geliştirici paneli
export class Input {
  constructor(canvas) {
    this.mouse = { sx: 0, sy: 0, right: false, left: false };
    this.keys = new Set();
    this.handlers = { keydown: [], rightclick: [], leftclick: [], wheel: [] };
    this.enabled = true;

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('mousemove', (e) => { this.mouse.sx = e.clientX; this.mouse.sy = e.clientY; });
    canvas.addEventListener('mousedown', (e) => {
      this.mouse.sx = e.clientX; this.mouse.sy = e.clientY;
      if (e.button === 2) { this.mouse.right = true; this.fire('rightclick', e); }
      if (e.button === 0) { this.mouse.left = true; this.fire('leftclick', e); }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 2) this.mouse.right = false;
      if (e.button === 0) this.mouse.left = false;
    });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.fire('wheel', e); }, { passive: false });
    window.addEventListener('keydown', (e) => {
      if (isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = keyOf(e);
      if (!this.keys.has(k)) this.fire('keydown', { key: k, raw: e });
      this.keys.add(k);
      if (HELD.has(k)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(keyOf(e)));
    window.addEventListener('blur', () => { this.keys.clear(); this.mouse.right = this.mouse.left = false; });
  }

  /** Basılı yön tuşlarından yürüme vektörü. */
  direction() {
    const on = (...keys) => keys.some(k => this.keys.has(k)) ? 1 : 0;
    return { dx: on('d', 'ArrowRight') - on('a', 'ArrowLeft'), dz: on('s', 'ArrowDown') - on('w', 'ArrowUp') };
  }

  on(evt, fn) { this.handlers[evt].push(fn); }
  fire(evt, e) { if (this.enabled || evt === 'keydown') this.handlers[evt].forEach((f) => f(e)); }
}

const HELD = new Set([' ', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/** Yürüme ve yuva tuşları klavyedeki yerine göre okunur; Türkçe ı/İ de I sayılır. */
function keyOf(e) {
  if (/^(Key[WASDQE]|Digit\d)$/.test(e.code || '')) return e.code.at(-1).toLowerCase();
  if (e.key === 'ı' || e.key === 'İ') return 'i';
  return e.key.length === 1 ? e.key.toLowerCase() : e.key;
}

function isTyping(e) {
  const t = e.target;
  return t && (t.isContentEditable || ['INPUT','TEXTAREA','SELECT'].includes(t.tagName));
}
