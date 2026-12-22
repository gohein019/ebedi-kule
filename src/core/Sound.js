// Bütün sesler tarayıcıda üretilir, ses dosyası gerekmez.
const KEY = 'kule_ses';
const GAP = { hit: .03, step: .16, coin: .05, kill: .04, hurt: .12 };

export class Sound {
  constructor() {
    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch { /* depolama kapalı */ }
    this.volume = saved === null ? .6 : Math.min(1, Math.max(0, Number(saved) || 0));
    this.last = {};
    // Tarayıcılar sesi ancak ilk tık ya da tuştan sonra açar.
    const wake = () => this.wake();
    for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, wake, { capture: true });
  }

  wake() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    if (!this.ctx) {
      this.ctx = new Context();
      this.out = this.ctx.createGain();
      this.out.gain.value = this.volume * .5;
      const limiter = this.ctx.createDynamicsCompressor();
      this.out.connect(limiter).connect(this.ctx.destination);
      const length = this.ctx.sampleRate, data = (this.noise = this.ctx.createBuffer(1, length, length)).getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setVolume(value) {
    this.volume = Math.min(1, Math.max(0, value));
    if (this.out) this.out.gain.value = this.volume * .5;
    try { localStorage.setItem(KEY, String(this.volume)); } catch { /* depolama kapalı */ }
  }

  play(name, power = 1) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.volume || !VOICES[name]) return;
    const t = this.ctx.currentTime;
    if (t - (this.last[name] ?? -1) < (GAP[name] ?? .02)) return;
    this.last[name] = t;
    VOICES[name](this, t, power);
  }

  /** Perdesi from'dan to'ya kayan kısa nota. */
  tone(at, type, from, to, length, gain) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + length);
    this.fade(g, at, length, gain);
    o.connect(g).connect(this.out);
    o.start(at); o.stop(at + length + .02);
  }

  /** Süzgeçten geçen hışırtı: savuruş, darbe, adım. */
  hiss(at, from, to, length, gain, q = 1) {
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.noise;
    f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(from, at);
    f.frequency.exponentialRampToValueAtTime(to, at + length);
    this.fade(g, at, length, gain);
    s.connect(f).connect(g).connect(this.out);
    s.start(at, Math.random() * .7, length + .02);
  }

  fade(g, at, length, gain) {
    g.gain.setValueAtTime(.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + Math.min(.012, length / 4));
    g.gain.exponentialRampToValueAtTime(.0001, at + length);
  }
}

const around = (n, spread = .08) => n * (1 + (Math.random() * 2 - 1) * spread);
const melody = (s, t, notes, step, type, gain, length = step * 1.8) => notes.forEach((n, i) => s.tone(t + i * step, type, n, n, length, gain));

const VOICES = {
  swing: (s, t) => s.hiss(t, around(900), around(2600), .13, .35, 1.4),
  shoot: (s, t) => { s.hiss(t, 2600, 900, .1, .2, 2); s.tone(t, 'triangle', around(620), 260, .09, .16); },
  hit: (s, t, k) => { s.tone(t, 'square', around(210), 70, .09 + k * .03, .16 * k); s.hiss(t, around(1500), 500, .08, .4 * k, .8); },
  kill: (s, t) => { s.tone(t, 'square', around(330), 60, .2, .14); s.hiss(t, 1200, 200, .22, .35, .7); },
  hurt: (s, t) => { s.tone(t, 'sawtooth', around(190), 80, .18, .2); s.hiss(t, 500, 180, .14, .35, .8); },
  step: (s, t) => s.hiss(t, around(420, .2), 240, .05, .09, 1),
  cast: (s, t) => { s.tone(t, 'triangle', around(320), 760, .2, .2); s.hiss(t, 700, 3200, .22, .16, 2); },
  potion: (s, t) => { for (let i = 0; i < 3; i++) s.tone(t + i * .08, 'sine', 300 + i * 90, 520 + i * 110, .09, .28); },
  coin: (s, t) => melody(s, t, [988, 1319], .055, 'square', .06, .12),
  pickup: (s, t) => melody(s, t, [659, 880, 1175], .07, 'triangle', .22),
  level: (s, t) => melody(s, t, [523, 659, 784, 1047, 1319], .09, 'triangle', .26, .3),
  gate: (s, t) => melody(s, t, [392, 523, 784], .13, 'sine', .3, .5),
  fall: (s, t) => melody(s, t, [392, 330, 262, 196], .16, 'triangle', .28, .32),
  click: (s, t) => s.tone(t, 'square', 540, 420, .04, .06),
};
