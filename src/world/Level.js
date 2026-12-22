// ─────────────────────────────────────────────────────────────
//  SEVİYE: kat üretimi, sığınak (hub) yerleşimi, çarpışma ve çizim
// ─────────────────────────────────────────────────────────────
import { seeded } from '../core/math.js';
import { buildBackdrop, themeFor } from '../art/tiles.js';
import { drawProp, drawTorch } from '../art/props.js';
import { floorConfig } from '../data/floors.js';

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
    this.torches = [];
    this.portal = { x: width / 2, z: 2.6, active: false, label: '' };
    this.spawn = { x: width / 2, z: height - 3 };
    this.packs = [];
    this.darkness = 0;
  }

  // ── ÜRETİCİLER ────────────────────────────────────────────
  static forFloor(floor, { headless = false } = {}) {
    const cfg = floorConfig(floor);
    const L = new Level({ type: 'floor', width: Math.round(cfg.width), height: Math.round(cfg.height), palette: cfg.biome, seed: floor * 7919 + 13 });
    L.cfg = cfg;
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
      L.finishArt();
    }
    return L;
  }

  /** cast: sığınakta bulunan kişiler (data/hub.js); tezgâhlar onlarla birlikte gelir. */
  static forHub(hubFloor, isPublic, cast) {
    const L = new Level({ type: 'hub', width: 28, height: 21, palette: HUB_PALETTE, seed: hubFloor * 31 + 7 });
    L.portal.active = true;
    L.portal.label = `${hubFloor + 1}. Kata Çık`;
    const cx = L.W / 2, cz = L.H / 2 + 1;
    L.spawn.z = cz + 3.2; // girişte herkes görüş alanında kalsın
    L.obstacles.push({ kind: 'fountain', x: cx, z: cz, r: 2.1, h: 1 });
    for (const [x, z] of [[cx - 6.6, cz - 3.6], [cx + 6.6, cz - 3.6], [cx - 6.6, cz + 4.2], [cx + 6.6, cz + 4.2]]) {
      L.obstacles.push({ kind: 'lamp', x, z, r: 0.2, h: 3 });
    }
    for (const [x, z] of [[2.5, 3], [L.W - 2.5, 3], [2.2, L.H - 3], [L.W - 2.2, L.H - 3], [2, L.H / 2], [L.W - 2, L.H / 2]]) {
      L.obstacles.push({ kind: 'tree', x, z, r: 0.8, h: 3 });
    }
    // tezgâhlar
    const stalls = { red: [3.5, 5.5, 3.4, '#a93226'], blue: [L.W - 6.9, 5.5, 3.4, '#1f618d'],
      purple: [cx - 5.5, 4, 2.8, '#734765'], green: [L.W - 6.6, L.H - 8.4, 2.8, '#416657'] };
    for (const npc of cast) {
      if (npc.stall) {
        const [x, z, w, color] = stalls[npc.stall];
        L.obstacles.push({ kind: 'stall', x, z, w, d: w > 3 ? 1.4 : 1.2, h: 1.2, color });
      }
      if (npc.fire) L.obstacles.push({ kind: 'brazier', x: L.W + npc.x - 1.5, z: L.H + npc.z - .1, r: .45, h: 1 });
    }
    L.obstacles.push({ kind: 'banner', x: cx - 3.2, z: 1.2, r: 0.2, h: 3.4, color: '#922b21' });
    L.obstacles.push({ kind: 'banner', x: cx + 3.2, z: 1.2, r: 0.2, h: 3.4, color: '#922b21' });
    if (isPublic) L.obstacles.push({ kind: 'board', x: 4, z: L.H - 9.5, w: 2.4, d: 0.4, h: 2.2 });
    for (let x = 4; x < L.W - 2; x += 6) L.torches.push({ x, z: 0.05 });
    L.finishArt();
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

  /** Arka planı bir kez boyar; sunucuda çağrılmaz. */
  finishArt() {
    const theme = themeFor(this);
    this.darkness = theme.dark;
    this.shade = theme.shade;
    this.backdrop = buildBackdrop(this);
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
  drawFloor(R) {
    const p = R.toScreen(0, 0), b = this.backdrop;
    R.ctx.drawImage(b.canvas, p.x - b.ox, p.y - b.oy);
  }

  drawBackWalls(R, t) { for (const tr of this.torches) if (Math.abs(tr.x - this.portal.x) > 2.4) drawTorch(R, tr.x, tr.z, t, this.darkness); }

  /** Sıralanabilir engel çizimleri. */
  drawables(R, t, player) {
    return this.obstacles.map((o) => ({ z: o.w ? o.z + o.d : o.z, draw: () => drawProp(R, o, t, this, player) }));
  }

  update(dt, game) {
    // alev parçacıkları
    const fx = game.fx;
    const emit = (x, z, y, col) => fx.particles.push({ x: x + (Math.random() - 0.5) * 0.2, z, y, vx: (Math.random() - 0.5) * 0.4, vz: 0, vy: 1.5 + Math.random(), life: 0.5, max: 0.5, color: col, size: 3 + Math.random() * 2, grav: 0.5 });
    if (Math.random() < dt * 9) {
      const t = this.torches[Math.floor(Math.random() * this.torches.length)];
      if (t) emit(t.x, t.z + 0.15, 1.6, Math.random() < 0.5 ? 0xffa53a : 0xff6a1a);
      const br = this.obstacles.filter((o) => o.kind === 'brazier');
      const b = br[Math.floor(Math.random() * br.length)];
      if (b) emit(b.x, b.z, 1.1, Math.random() < 0.5 ? 0xffa53a : 0xff5a1a);
    }
  }
}
