// ─────────────────────────────────────────────────────────────
//  SEVİYE: kat üretimi, sığınak (hub) yerleşimi, çarpışma ve çizim
// ─────────────────────────────────────────────────────────────
import { TILT, HEIGHT } from '../core/Renderer.js';
import { seeded, rgba } from '../core/math.js';
import { floorConfig } from '../data/floors.js';

const P = 36; // zemin önbelleği piksel/birim

const HUB_PALETTE = {
  id: 'hub', name: 'Sığınak', floor: ['#4a4540', '#433e39'], wall: '#2a2622', wallTop: '#5e554b', accent: '#ffcf7a', deco: 'town',
};

export class Level {
  constructor({ type, width, height, palette, seed = 1 }) {
    this.type = type;
    this.W = width; this.H = height;
    this.pal = palette;
    this.rng = seeded(seed);
    this.obstacles = [];
    this.decor = [];
    this.torches = [];
    this.portal = { x: width / 2, z: 2.6, active: false, label: '' };
    this.spawn = { x: width / 2, z: height - 3 };
    this.packs = [];
    this.darkness = 0.55;
  }

  // ── ÜRETİCİLER ────────────────────────────────────────────
  static forFloor(floor, { headless = false } = {}) {
    const cfg = floorConfig(floor);
    const L = new Level({ type: 'floor', width: Math.round(cfg.width), height: Math.round(cfg.height), palette: cfg.biome, seed: floor * 7919 + 13 });
    L.cfg = cfg;
    L.darkness = cfg.boss ? 0.5 : 0.58;
    L.portal.label = cfg.boss ? 'Sığınağa Geçit' : `${floor + 1}. Kata Merdiven`;
    const r = L.rng;
    const kinds = {
      crypt: ['pillar', 'pillar', 'sarcophagus', 'rock'],
      grove: ['tree', 'tree', 'rock', 'mushroom'],
      forge: ['pillar', 'crate', 'anvil', 'rock'],
      frost: ['crystal', 'pillar', 'rock', 'crystal'],
      astral: ['crystal', 'pillar', 'rock'],
    }[cfg.biome.id];

    if (!cfg.boss && cfg.biome.id === 'astral') {
      const chapter = Math.floor((floor - 41) / 10);
      if (chapter % 3 === 1) kinds.splice(0, kinds.length, 'crystal', 'crystal', 'rock');
      if (chapter % 3 === 2) kinds.splice(0, kinds.length, 'pillar', 'brazier', 'rock');
    }
    if (cfg.boss) {
      // dairesel arena: kenarlarda simetrik sütunlar
      const cx = L.W / 2, cz = L.H / 2;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        L.obstacles.push({ kind: 'pillar', x: cx + Math.cos(a) * 12, z: cz + Math.sin(a) * 10, r: 0.9, h: 3.4 });
      }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        L.obstacles.push({ kind: 'brazier', x: cx + Math.cos(a) * 7, z: cz + Math.sin(a) * 6, r: 0.45, h: 1 });
      }
      if (floor === 5 || floor === 10) {
        L.obstacles.push({ kind: 'pillar', x: cx - 4, z: cz + 5, r: 0.8, h: 2.4 });
        L.obstacles.push({ kind: 'pillar', x: cx + 4, z: cz + 5, r: 0.8, h: 2.4 });
      }
      L.bossSpawn = { x: cx, z: cz - 2 };
    } else {
      L.placeRandom(cfg.obstacles, kinds);
      // braziers
      for (let i = 0; i < 3 + (floor % 3); i++) L.placeRandom(1, ['brazier']);
      // sürü merkezleri
      for (let i = 0; i < cfg.packs; i++) {
        let tries = 0;
        while (tries++ < 60) {
          const x = 4 + r() * (L.W - 8), z = 4 + r() * (L.H * 0.72 - 4);
          if (!L.blocked(x, z, 2) && L.packs.every((p) => Math.hypot(p.x - x, p.z - z) > 7)) { L.packs.push({ x, z }); break; }
        }
      }
    }
    for (let x = 4; x < L.W - 2; x += 7) L.torches.push({ x, z: 0.05 });
    if (!headless) {
      L.genDecor(cfg.biome.deco, Math.min(92, 40 + floor));
      L.buildFloorCache();
    }
    return L;
  }

  static forHub(hubFloor, isPublic) {
    const L = new Level({ type: 'hub', width: 32, height: 26, palette: HUB_PALETTE, seed: hubFloor * 31 + 7 });
    L.darkness = isPublic ? 0.3 : 0.38;
    L.portal.active = true;
    L.portal.label = `${hubFloor + 1}. Kata Çık`;
    const cx = L.W / 2, cz = L.H / 2 + 1;
    L.obstacles.push({ kind: 'fountain', x: cx, z: cz, r: 2.1, h: 1 });
    for (const [x, z] of [[cx - 5, cz - 4], [cx + 5, cz - 4], [cx - 5, cz + 4], [cx + 5, cz + 4]]) {
      L.obstacles.push({ kind: 'lamp', x, z, r: 0.2, h: 3 });
    }
    for (const [x, z] of [[2.5, 3], [L.W - 2.5, 3], [2.2, L.H - 3], [L.W - 2.2, L.H - 3], [2, L.H / 2], [L.W - 2, L.H / 2]]) {
      L.obstacles.push({ kind: 'tree', x, z, r: 0.8, h: 3 });
    }
    // tezgâhlar
    L.obstacles.push({ kind: 'stall', x: 3.5, z: 5.5, w: 3.4, d: 1.4, h: 1.2, color: '#a93226' });
    L.obstacles.push({ kind: 'stall', x: L.W - 6.9, z: 5.5, w: 3.4, d: 1.4, h: 1.2, color: '#1f618d' });
    L.obstacles.push({ kind: 'stall', x: cx - 5.5, z: 4, w: 2.8, d: 1.2, h: 1.15, color: '#734765' });
    L.obstacles.push({ kind: 'stall', x: cx + 2.7, z: 4, w: 2.8, d: 1.2, h: 1.15, color: '#416657' });
    L.obstacles.push({ kind: 'banner', x: cx - 3.2, z: 1.2, r: 0.2, h: 3.4, color: '#922b21' });
    L.obstacles.push({ kind: 'banner', x: cx + 3.2, z: 1.2, r: 0.2, h: 3.4, color: '#922b21' });
    if (isPublic) L.obstacles.push({ kind: 'board', x: L.W - 6, z: L.H - 9.5, w: 2.4, d: 0.4, h: 2.2 });
    for (let x = 4; x < L.W - 2; x += 6) L.torches.push({ x, z: 0.05 });
    L.genDecor('town', 30);
    L.buildFloorCache();
    return L;
  }

  placeRandom(n, kinds) {
    const r = this.rng;
    for (let i = 0; i < n; i++) {
      let tries = 0;
      while (tries++ < 80) {
        const kind = kinds[Math.floor(r() * kinds.length)];
        const x = 3 + r() * (this.W - 6), z = 3 + r() * (this.H - 6);
        if (Math.hypot(x - this.spawn.x, z - this.spawn.z) < 5) continue;
        if (Math.hypot(x - this.portal.x, z - this.portal.z) < 4.5) continue;
        if (this.obstacles.some((o) => Math.hypot((o.x + (o.w || 0) / 2) - x, (o.z + (o.d || 0) / 2) - z) < 3.4)) continue;
        if (kind === 'crate' || kind === 'sarcophagus' || kind === 'anvil') {
          const w = kind === 'sarcophagus' ? 2.2 : kind === 'anvil' ? 1.2 : 1.1 + r() * 0.6;
          const d = kind === 'sarcophagus' ? 1.1 : kind === 'anvil' ? 0.7 : 1.1;
          this.obstacles.push({ kind, x: x - w / 2, z: z - d / 2, w, d, h: kind === 'crate' ? 1.1 : 0.9 });
        } else {
          const rad = { pillar: 0.75, tree: 0.75, rock: 0.6 + r() * 0.5, crystal: 0.6, mushroom: 0.55, brazier: 0.45 }[kind];
          this.obstacles.push({ kind, x, z, r: rad, h: kind === 'pillar' ? 3.2 : 1.5, seed: r() });
        }
        break;
      }
    }
  }

  genDecor(type, n) {
    const r = this.rng;
    for (let i = 0; i < n; i++) this.decor.push({ type, x: r() * this.W, z: r() * this.H, s: r(), a: r() * Math.PI * 2 });
  }

  // ── ÇARPIŞMA ──────────────────────────────────────────────
  resolve(e) {
    const r = e.radius;
    for (const o of this.obstacles) {
      if (o.kind === 'banner') continue;
      if (o.w) {
        const cx = Math.max(o.x, Math.min(e.x, o.x + o.w));
        const cz = Math.max(o.z, Math.min(e.z, o.z + o.d));
        const dx = e.x - cx, dz = e.z - cz, d = Math.hypot(dx, dz);
        if (d < r) {
          if (d === 0) { e.z = o.z + o.d + r; continue; }
          e.x = cx + (dx / d) * r; e.z = cz + (dz / d) * r;
        }
      } else {
        const dx = e.x - o.x, dz = e.z - o.z, d = Math.hypot(dx, dz), m = o.r + r;
        if (d < m) {
          if (d === 0) { e.x += m; continue; }
          e.x = o.x + (dx / d) * m; e.z = o.z + (dz / d) * m;
        }
      }
    }
    e.x = Math.max(r, Math.min(this.W - r, e.x));
    e.z = Math.max(r + 0.3, Math.min(this.H - r, e.z));
  }

  blocked(x, z, r = 0) {
    if (x < r || z < r || x > this.W - r || z > this.H - r) return true;
    for (const o of this.obstacles) {
      if (o.kind === 'banner' || o.kind === 'lamp' || o.kind === 'brazier') continue;
      if (o.w) { if (x > o.x - r && x < o.x + o.w + r && z > o.z - r && z < o.z + o.d + r) return true; }
      else if ((x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + r) ** 2) return true;
    }
    return false;
  }

  // ── ÇİZİM ─────────────────────────────────────────────────
  buildFloorCache() {
    const c = document.createElement('canvas');
    c.width = this.W * P; c.height = Math.ceil(this.H * P * TILT);
    const g = c.getContext('2d');
    const r = seeded(this.W * 131 + this.H);
    const [c1, c2] = this.pal.floor;
    const grove = this.pal.id === 'grove';
    const astral = this.pal.id === 'astral';
    const tw = grove ? 2.8 : astral ? 2.5 : 2;
    const th = grove ? 1.35 : astral ? 2.5 : 2;
    for (let tz = 0; tz < this.H; tz += th) {
      for (let tx = 0; tx < this.W; tx += tw) {
        const off = this.type === 'hub' ? 0 : (Math.round(tz / th) % 2) * 1;
        g.fillStyle = (Math.round(tx / tw + tz / th) % 2 === 0) ? c1 : c2;
        const x = (tx + off) * P, y = tz * P * TILT, w = tw * P, h = th * P * TILT;
        g.fillRect(x - P, y, w, h);
        for (let n = 0; n < 7; n++) {
          const sx = x - P + r() * w, sy = y + r() * h;
          g.fillStyle = r() > 0.5 ? '#ffffff09' : '#11101913';
          g.fillRect(sx, sy, 1 + r() * 7, 1 + r() * 3);
        }
        // taş dokusu
        g.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.03})`;
        g.fillRect(x - P + 1, y + 1, w - 2, 2);
        g.fillStyle = 'rgba(0,0,0,0.28)';
        g.fillRect(x - P, y + h - 1.5, w, 1.5);
        g.fillRect(x - P + w - 1.5, y, 1.5, h);
        if (r() < 0.18) {
          g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1;
          g.beginPath(); const sx = x - P + r() * w, sy = y + r() * h;
          g.moveTo(sx, sy); g.lineTo(sx + (r() - 0.5) * 30, sy + (r() - 0.5) * 14); g.lineTo(sx + (r() - 0.5) * 40, sy + (r() - 0.5) * 20); g.stroke();
        }
      }
    }
    if (grove || astral) this.drawBiomeInlay(g, c);
    // yol / halı
    if (this.type === 'floor' && this.pal.id === 'crypt') {
      g.fillStyle = 'rgba(110,20,20,0.45)';
      g.fillRect((this.W / 2 - 1.2) * P, 0, 2.4 * P, this.H * P * TILT);
      g.fillStyle = 'rgba(212,172,13,0.35)';
      g.fillRect((this.W / 2 - 1.2) * P, 0, 3, this.H * P * TILT);
      g.fillRect((this.W / 2 + 1.2) * P - 3, 0, 3, this.H * P * TILT);
    }
    if (this.type === 'hub') {
      // meydan çemberi
      g.strokeStyle = 'rgba(255,220,160,0.12)'; g.lineWidth = 6;
      g.beginPath(); g.ellipse(this.W / 2 * P, (this.H / 2 + 1) * P * TILT, 7 * P, 7 * P * TILT, 0, 0, Math.PI * 2); g.stroke();
    }
    if (this.cfg?.boss) {
      // rünlü boss çemberi
      const cx = this.W / 2 * P, cy = this.H / 2 * P * TILT;
      g.strokeStyle = rgba(parseInt(this.pal.accent.slice(1), 16), 0.25); g.lineWidth = 4;
      for (const rr of [9, 9.6]) { g.beginPath(); g.ellipse(cx, cy, rr * P, rr * P * TILT, 0, 0, Math.PI * 2); g.stroke(); }
      g.font = `${P * 0.9}px serif`; g.fillStyle = rgba(parseInt(this.pal.accent.slice(1), 16), 0.3);
      const runes = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗ';
      for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; g.fillText(runes[i], cx + Math.cos(a) * 9.3 * P - 6, cy + Math.sin(a) * 9.3 * P * TILT + 6); }
    }
    // dekor
    for (const d of this.decor) {
      const x = d.x * P, y = d.z * P * TILT;
      switch (d.type) {
        case 'bones':
          g.strokeStyle = 'rgba(230,225,207,0.5)'; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(d.a) * 14, y + Math.sin(d.a) * 7); g.stroke();
          if (d.s > 0.7) { g.fillStyle = 'rgba(230,225,207,0.55)'; g.beginPath(); g.arc(x + 8, y - 4, 5, 0, Math.PI * 2); g.fill(); }
          break;
        case 'mushrooms':
          g.fillStyle = 'rgba(40,80,30,0.5)'; g.beginPath(); g.ellipse(x, y, 18 * d.s + 6, 8 * d.s + 3, 0, 0, Math.PI * 2); g.fill();
          if (d.s > 0.6) { g.fillStyle = 'rgba(150,255,120,0.45)'; g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fill(); }
          break;
        case 'embers':
          g.strokeStyle = `rgba(255,${80 + d.s * 80 | 0},20,0.45)`; g.lineWidth = 2;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 * Math.cos(d.a), y + 8 * Math.sin(d.a)); g.lineTo(x + 30 * Math.cos(d.a + 0.5), y + 10 * Math.sin(d.a + 0.5)); g.stroke();
          break;
        case 'crystals':
          g.fillStyle = 'rgba(190,240,255,0.18)'; g.beginPath(); g.ellipse(x, y, 22 * d.s + 8, 9 * d.s + 4, 0, 0, Math.PI * 2); g.fill();
          break;
        case 'stars':
          g.fillStyle = `rgba(200,190,255,${0.2 + d.s * 0.4})`; g.fillRect(x, y, 2, 2);
          break;
        case 'town':
          if (d.s > 0.5) { g.fillStyle = 'rgba(70,110,40,0.35)'; g.beginPath(); g.ellipse(x, y, 10, 4, 0, 0, Math.PI * 2); g.fill(); }
          break;
      }
    }
    // kenar gölgesi (ambient occlusion)
    const ao = g.createLinearGradient(0, 0, 0, 3 * P * TILT);
    ao.addColorStop(0, 'rgba(0,0,0,0.55)'); ao.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = ao; g.fillRect(0, 0, c.width, 3 * P * TILT);
    for (const [x0, dir] of [[0, 1], [c.width, -1]]) {
      const s = g.createLinearGradient(x0, 0, x0 + dir * 2 * P, 0);
      s.addColorStop(0, 'rgba(0,0,0,0.45)'); s.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = s; g.fillRect(dir > 0 ? 0 : c.width - 2 * P, 0, 2 * P, c.height);
    }
    this.floorCache = c;
  }

  drawBiomeInlay(ctx, canvas) {
    const x = canvas.width, y = canvas.height;
    if (this.pal.id === 'grove') {
      for (const side of [0.17, 0.83]) {
        ctx.fillStyle = '#15281c'; ctx.fillRect(x * side - 13, 0, 26, y);
        ctx.fillStyle = '#48786877'; ctx.fillRect(x * side - 6, 0, 12, y);
        ctx.strokeStyle = '#8aaf9459'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x * side - 9, 0); ctx.lineTo(x * side - 9, y); ctx.stroke();
      }
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = '#443a26b0'; ctx.lineWidth = 5 - i / 2;
        ctx.beginPath(); ctx.moveTo(0, y * (0.18 + i * 0.22));
        ctx.bezierCurveTo(x * 0.2, y * 0.6, x * 0.38, y * 0.35, x * 0.68, y * (0.33 + i * 0.16));
        ctx.stroke();
      }
    } else {
      const accent = this.pal.accent;
      ctx.strokeStyle = accent + '50'; ctx.lineWidth = 3;
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath(); ctx.ellipse(x / 2, y / 2, x * i * 0.097, y * i * 0.098, 0, 0, Math.PI * 2); ctx.stroke();
      }
      for (const side of [0.26, 0.74]) {
        ctx.strokeStyle = accent + '36';
        ctx.beginPath(); ctx.moveTo(x * side, 0); ctx.lineTo(x * (1 - side), y); ctx.stroke();
      }
    }
  }

  update(dt, game) {
    // alev parçacıkları
    const fx = game.fx;
    const emit = (x, z, y, col) => fx.particles.push({ x: x + (Math.random() - 0.5) * 0.2, z, y, vx: (Math.random() - 0.5) * 0.4, vz: 0, vy: 1.5 + Math.random(), life: 0.5, max: 0.5, color: col, size: 3 + Math.random() * 2, grav: 0.5 });
    if (Math.random() < dt * 30) {
      const t = this.torches[Math.floor(Math.random() * this.torches.length)];
      if (t) emit(t.x, t.z + 0.15, 2.3, Math.random() < 0.5 ? 0xffa53a : 0xff6a1a);
      const br = this.obstacles.filter((o) => o.kind === 'brazier');
      const b = br[Math.floor(Math.random() * br.length)];
      if (b) emit(b.x, b.z, 1.1, Math.random() < 0.5 ? 0xffa53a : 0xff5a1a);
    }
  }

  drawFloor(R) {
    const p = R.toScreen(0, 0);
    R.ctx.drawImage(this.floorCache, p.x, p.y, this.W * R.S, this.H * R.S * TILT);
  }

  drawBackWalls(R, t) {
    const wh = 2.6;
    const { wall, wallTop } = this.pal;
    R.box(-1, -1, 1, this.H + 2, wh, wallTop, wall);
    R.box(this.W, -1, 1, this.H + 2, wh, wallTop, wall);
    R.box(-1, -1, this.W + 2, 1, wh, wallTop, wall);
    // tuğla derzleri
    const c = R.ctx;
    const a = R.toScreen(-1, 0, 0), b = R.toScreen(this.W + 1, 0, 0);
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1;
    const rows = 6;
    for (let i = 1; i < rows; i++) {
      const y = a.y - (wh * R.S * HEIGHT * i) / rows;
      c.beginPath(); c.moveTo(a.x, y); c.lineTo(b.x, y); c.stroke();
      const step = R.S * 1.2;
      for (let x = a.x + (i % 2) * step / 2; x < b.x; x += step) {
        c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + (wh * R.S * HEIGHT) / rows); c.stroke();
      }
    }
    // duvar meşaleleri
    for (const tr of this.torches) {
      const p = R.toScreen(tr.x, tr.z, 1.7);
      c.fillStyle = '#3b2a20'; c.fillRect(p.x - 2, p.y, 4, R.S * 0.5);
      c.save(); c.globalCompositeOperation = 'lighter';
      const fl = 0.8 + Math.sin(t * 13 + tr.x) * 0.15;
      const g = c.createRadialGradient(p.x, p.y - 4, 0, p.x, p.y - 4, R.S * 0.6 * fl);
      g.addColorStop(0, 'rgba(255,230,160,1)'); g.addColorStop(0.4, 'rgba(255,140,40,0.7)'); g.addColorStop(1, 'rgba(255,80,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y - 4, R.S * 0.6 * fl, 0, Math.PI * 2); c.fill();
      c.restore();
      R.addLight(tr.x, tr.z + 1.2, 6.5 * fl, 0.9, 'rgba(255,140,50,0.22)');
    }
  }

  drawFrontWall(R) {
    R.box(-1, this.H, this.W + 2, 1, 0.5, this.pal.wallTop, this.pal.wall);
  }

  /** Sıralanabilir engel çizimleri. */
  drawables(R, t) {
    return this.obstacles.filter((o) => o.kind !== 'npc').map((o) => ({
      z: o.w ? o.z + o.d : o.z,
      draw: () => drawObstacle(R, o, t, this.pal),
    }));
  }
}

function drawObstacle(R, o, t, pal) {
  const c = R.ctx;
  if (R.offscreen(o.x, o.z, 5)) return;
  switch (o.kind) {
    case 'pillar': {
      R.groundCircle(o.x, o.z + 0.2, o.r * 1.3, 'rgba(0,0,0,0.35)');
      R.cylinder(o.x, o.z, o.r * 1.15, 0.35, pal.wallTop, pal.wall);
      R.cylinder(o.x, o.z, o.r, o.h, pal.wallTop, shadeHex(pal.wallTop, -0.25));
      R.cylinder(o.x, o.z, o.r * 1.18, 0.3, pal.wallTop, pal.wall);
      // kapak
      const p = R.toScreen(o.x, o.z, o.h + 0.3);
      c.fillStyle = shadeHex(pal.wallTop, 0.1);
      c.beginPath(); c.ellipse(p.x, p.y, o.r * 1.18 * R.S, o.r * 1.18 * R.S * TILT, 0, 0, Math.PI * 2); c.fill();
      break;
    }
    case 'rock': {
      R.groundCircle(o.x, o.z + 0.15, o.r * 1.2, 'rgba(0,0,0,0.35)');
      const p = R.toScreen(o.x, o.z, 0);
      const k = R.S * o.r;
      c.fillStyle = shadeHex(pal.wallTop, -0.15);
      c.beginPath();
      c.moveTo(p.x - k, p.y);
      c.quadraticCurveTo(p.x - k * 1.1, p.y - k * 1.2, p.x - k * 0.2, p.y - k * 1.3);
      c.quadraticCurveTo(p.x + k * 0.9, p.y - k * 1.4, p.x + k, p.y - k * 0.3);
      c.lineTo(p.x + k * 0.9, p.y + k * 0.2);
      c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.08)';
      c.beginPath(); c.ellipse(p.x - k * 0.2, p.y - k * 1.0, k * 0.5, k * 0.2, -0.2, 0, Math.PI * 2); c.fill();
      break;
    }
    case 'crate': case 'anvil': case 'sarcophagus': case 'stall': case 'board': {
      R.groundCircle(o.x + o.w / 2, o.z + o.d / 2 + 0.1, Math.max(o.w, o.d) * 0.6, 'rgba(0,0,0,0.3)');
      const cols = {
        crate: ['#8a6a44', '#6b4f30'], anvil: ['#555b60', '#3a3f44'], sarcophagus: ['#7c7468', '#5a534a'],
        stall: ['#7a5a3a', '#5a3f26'], board: ['#6b4f30', '#4a3520'],
      }[o.kind];
      R.box(o.x, o.z, o.w, o.d, o.h, cols[0], cols[1], 'rgba(0,0,0,0.35)');
      if (o.kind === 'crate') {
        const a = R.toScreen(o.x, o.z + o.d, 0), b = R.toScreen(o.x + o.w, o.z + o.d, o.h);
        c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.moveTo(a.x, b.y); c.lineTo(b.x, a.y); c.stroke();
      }
      if (o.kind === 'stall') {
        // tente
        const h = o.h + 1.3;
        const p1 = R.toScreen(o.x - 0.2, o.z + o.d + 0.3, h - 0.4), p2 = R.toScreen(o.x + o.w + 0.2, o.z + o.d + 0.3, h - 0.4);
        const p3 = R.toScreen(o.x + o.w + 0.2, o.z, h), p4 = R.toScreen(o.x - 0.2, o.z, h);
        const n = 6;
        for (let i = 0; i < n; i++) {
          const f0 = i / n, f1 = (i + 1) / n;
          c.fillStyle = i % 2 ? '#f2e6c9' : o.color;
          c.beginPath();
          c.moveTo(p4.x + (p3.x - p4.x) * f0, p4.y); c.lineTo(p4.x + (p3.x - p4.x) * f1, p4.y);
          c.lineTo(p1.x + (p2.x - p1.x) * f1, p1.y); c.lineTo(p1.x + (p2.x - p1.x) * f0, p1.y);
          c.closePath(); c.fill();
        }
        c.fillStyle = '#3b2a20';
        const s1 = R.toScreen(o.x, o.z + o.d, 0), s2 = R.toScreen(o.x + o.w, o.z + o.d, 0);
        c.fillRect(s1.x - 2, p1.y, 4, s1.y - p1.y); c.fillRect(s2.x - 2, p2.y, 4, s2.y - p2.y);
      }
      if (o.kind === 'board') {
        const p = R.toScreen(o.x + 0.3, o.z + o.d, o.h - 0.3);
        c.fillStyle = '#f2e6c9';
        for (let i = 0; i < 4; i++) c.fillRect(p.x + i * R.S * 0.48, p.y + (i % 2) * 6, R.S * 0.38, R.S * 0.45);
      }
      break;
    }
    case 'tree': {
      R.groundCircle(o.x, o.z + 0.2, 1.4, 'rgba(0,0,0,0.35)');
      R.cylinder(o.x, o.z, 0.22, 1.4, '#4a3520', '#5d4027');
      const base = R.toScreen(o.x, o.z, 2.2);
      const k = R.S;
      const sway = Math.sin(t * 1.2 + o.x) * 2;
      const greens = pal.id === 'frost' ? ['#3d5a5a', '#5b8080', '#8fb3b3'] : ['#1e3d1a', '#2e5a26', '#467a36'];
      [[0, 0, 1.2, 0], [-0.6, 0.3, 0.8, 1], [0.6, 0.25, 0.85, 1], [0, -0.5, 0.8, 2]].forEach(([dx, dy, r, ci]) => {
        c.fillStyle = greens[ci];
        c.beginPath(); c.arc(base.x + dx * k + sway, base.y + dy * k, r * k, 0, Math.PI * 2); c.fill();
      });
      break;
    }
    case 'mushroom': {
      R.groundCircle(o.x, o.z + 0.1, 0.8, 'rgba(0,0,0,0.3)');
      R.cylinder(o.x, o.z, 0.18, 0.9, '#e8dcc0', '#d6c8a6');
      const p = R.toScreen(o.x, o.z, 1.0);
      c.fillStyle = '#9b2335';
      c.beginPath(); c.ellipse(p.x, p.y, R.S * 0.75, R.S * 0.45, 0, Math.PI, 0); c.fill();
      c.fillStyle = '#f5f5dc';
      for (const [dx, dy] of [[-0.3, -0.15], [0.2, -0.3], [0.4, -0.08]]) { c.beginPath(); c.arc(p.x + dx * R.S, p.y + dy * R.S, R.S * 0.07, 0, Math.PI * 2); c.fill(); }
      R.addLight(o.x, o.z, 2.5, 0.35, 'rgba(120,255,120,0.08)');
      break;
    }
    case 'crystal': {
      R.groundCircle(o.x, o.z + 0.1, 0.9, 'rgba(0,0,0,0.3)');
      const p = R.toScreen(o.x, o.z, 0);
      const k = R.S;
      const col = pal.id === 'astral' ? [180, 160, 255] : [150, 230, 255];
      const shards = [[0, 2.4, 0.35], [-0.35, 1.5, 0.25], [0.35, 1.7, 0.28]];
      for (const [dx, h, w] of shards) {
        const g = c.createLinearGradient(p.x + dx * k - w * k, 0, p.x + dx * k + w * k, 0);
        g.addColorStop(0, `rgba(${col},0.95)`.replace('rgba(', 'rgba(').replace(/(\d+),(\d+),(\d+)/, '$1,$2,$3'));
        g.addColorStop(1, `rgba(${col[0] * 0.4 | 0},${col[1] * 0.5 | 0},${col[2] * 0.7 | 0},0.95)`);
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(p.x + dx * k - w * k, p.y);
        c.lineTo(p.x + dx * k, p.y - h * k * HEIGHT);
        c.lineTo(p.x + dx * k + w * k, p.y);
        c.closePath(); c.fill();
      }
      R.addLight(o.x, o.z, 3.5, 0.5, `rgba(${col},0.12)`);
      break;
    }
    case 'brazier': {
      R.cylinder(o.x, o.z, 0.42, 0.9, '#2a1a10', '#4a3a30');
      const p = R.toScreen(o.x, o.z, 1.0);
      c.save(); c.globalCompositeOperation = 'lighter';
      const fl = 0.85 + Math.sin(t * 11 + o.x * 3) * 0.15;
      const g = c.createRadialGradient(p.x, p.y - 6, 0, p.x, p.y - 6, R.S * 0.8 * fl);
      g.addColorStop(0, 'rgba(255,240,180,1)'); g.addColorStop(0.35, 'rgba(255,140,40,0.8)'); g.addColorStop(1, 'rgba(255,60,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y - 6, R.S * 0.8 * fl, 0, Math.PI * 2); c.fill();
      c.restore();
      R.addLight(o.x, o.z, 7 * fl, 1, 'rgba(255,130,40,0.25)');
      break;
    }
    case 'fountain': {
      R.groundCircle(o.x, o.z + 0.2, o.r * 1.15, 'rgba(0,0,0,0.35)');
      R.cylinder(o.x, o.z, o.r, 0.7, '#8a8278', '#6e665c', 'rgba(0,0,0,0.3)');
      const p = R.toScreen(o.x, o.z, 0.7);
      const wg = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, o.r * R.S);
      wg.addColorStop(0, '#5dade2'); wg.addColorStop(1, '#1b4f72');
      c.fillStyle = wg;
      c.beginPath(); c.ellipse(p.x, p.y, (o.r - 0.25) * R.S, (o.r - 0.25) * R.S * TILT, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5;
      const rr = ((t * 0.6) % 1) * (o.r - 0.3);
      c.beginPath(); c.ellipse(p.x, p.y, rr * R.S, rr * R.S * TILT, 0, 0, Math.PI * 2); c.stroke();
      R.cylinder(o.x, o.z, 0.3, 2.0, '#a39a8e', '#8a8278');
      // su sıçraması
      c.save(); c.globalCompositeOperation = 'lighter';
      const top = R.toScreen(o.x, o.z, 2.1);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t;
        const ph = (t * 1.5 + i * 0.13) % 1;
        const x = top.x + Math.cos(a) * ph * R.S * 1.2;
        const y = top.y + Math.sin(a) * ph * R.S * 0.6 + ph * ph * R.S * 1.4 - ph * R.S * 0.5;
        c.fillStyle = `rgba(160,220,255,${1 - ph})`; c.fillRect(x - 1.5, y - 1.5, 3, 3);
      }
      c.restore();
      R.addLight(o.x, o.z, 5, 0.6, 'rgba(90,170,255,0.12)');
      break;
    }
    case 'lamp': {
      R.cylinder(o.x, o.z, 0.08, o.h, '#222', '#333');
      const p = R.toScreen(o.x, o.z, o.h);
      c.fillStyle = '#2a2a2a'; c.fillRect(p.x - 6, p.y - 10, 12, 12);
      c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(p.x, p.y - 4, 0, p.x, p.y - 4, R.S * 0.8);
      g.addColorStop(0, 'rgba(255,230,160,1)'); g.addColorStop(1, 'rgba(255,160,60,0)');
      c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y - 4, R.S * 0.8, 0, Math.PI * 2); c.fill();
      c.restore();
      R.addLight(o.x, o.z, 7, 0.95, 'rgba(255,190,90,0.18)');
      break;
    }
    case 'banner': {
      const b = R.toScreen(o.x, o.z, 0), tp = R.toScreen(o.x, o.z, o.h);
      c.fillStyle = '#3b2a20'; c.fillRect(b.x - 2, tp.y, 4, b.y - tp.y);
      const w = R.S * 0.9, h = R.S * 1.8;
      const wave = Math.sin(t * 2 + o.x) * 3;
      c.fillStyle = o.color;
      c.beginPath(); c.moveTo(tp.x, tp.y + 4); c.lineTo(tp.x + w, tp.y + 4 + wave * 0.3); c.lineTo(tp.x + w + wave, tp.y + h); c.lineTo(tp.x + w / 2 + wave, tp.y + h - 10); c.lineTo(tp.x + wave * 0.5, tp.y + h); c.closePath(); c.fill();
      c.fillStyle = '#f4d03f'; c.font = `${R.S * 0.55}px serif`; c.textAlign = 'center';
      c.fillText('♜', tp.x + w / 2 + wave * 0.5, tp.y + h * 0.55);
      break;
    }
  }
}

function shadeHex(h, f) {
  const n = parseInt(h.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
