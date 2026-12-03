// MOBA girişleri:
//  Sağ tık   : yürü / düşmana saldır / NPC ile konuş
//  Q W E R   : imleç yönüne yetenek
//  1 / 2     : can / mana iksiri
//  S         : dur      Space : kamerayı ortala    Y : kamera kilidi
//  C         : meslek ağacı   F : etkileşim   Enter : sohbet   ` : geliştirici paneli
export class Input {
  constructor(canvas) {
    this.mouse = { sx: 0, sy: 0, right: false, left: false };
    this.keys = new Set();
    this.handlers = { keydown: [], rightclick: [], leftclick: [], wheel: [] };
    this.enabled = true;

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('mousemove', (e) => { this.mouse.sx = e.clientX; this.mouse.sy = e.clientY; });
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
      if (isTyping(e)) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (!this.keys.has(k)) this.fire('keydown', { key: k, raw: e });
      this.keys.add(k);
      if (['q', 'w', 'e', 'r', ' ', 'Tab'].includes(k)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      this.keys.delete(k);
    });
    window.addEventListener('blur', () => { this.keys.clear(); this.mouse.right = false; });
  }
  on(evt, fn) { this.handlers[evt].push(fn); }
  fire(evt, e) { if (this.enabled || evt === 'keydown') this.handlers[evt].forEach((f) => f(e)); }
}

function isTyping(e) {
  const t = e.target;
  return t && (t.isContentEditable || ['INPUT','TEXTAREA','SELECT'].includes(t.tagName));
}
