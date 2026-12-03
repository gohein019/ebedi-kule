// Kompakt karelerde konumlar santimetre, süreler saniyenin yüzde biri olarak taşınır.
const q = (n) => Math.round((n ?? 0) * 100);
const options = ['name', 'team', 'shape', 'color', 'look', 'radius', 'scale', 'rank', 'mark', 'isBoss', 'isCompanion', 'profile', 'owner', 'title', 'bossTier', 'riftGuard'];

function unitRow(u) {
  const flags = +u.alive | (+u.moving << 1) | (+u.aggro << 2) | (+u.stunned << 3);
  return [u.id, q(u.x), q(u.z), q(u.hp), q(u.maxHp), q(u.facing), flags,
    q((u.walkPhase || 0) % (Math.PI * 2)), q(u.attackAnim), q(u.flash), u.buffs.map(b => b.color ?? null)];
}

const mapEffects = {
  zones: ['x', 'z', 'r', 'age', 'delay', 'duration', 'color'],
  lines: ['x', 'z', 'angle', 'len', 'width', 'life', 'max', 'color'],
  rings: ['x', 'z', 'r0', 'r1', 'life', 'max', 'color'],
  slashes: ['x', 'z', 'angle', 'spread', 'r', 'life', 'max', 'color'],
};
const encodeEffect = (effect, fields) => fields.map(key => key === 'color' ? effect[key] : q(effect[key]));
const decodeEffect = (row, fields) => Object.fromEntries(fields.map((key, i) => [key, key === 'color' ? row[i] : row[i] / 100]));
const actor = (u) => ({ ...u, x: q(u.x) / 100, z: q(u.z) / 100, hp: q(u.hp) / 100,
  mp: q(u.mp) / 100, walkPhase: q((u.walkPhase || 0) % (Math.PI * 2)) / 100 });

export function writeBattleFrame(m, known) {
  const catalog = new Map();
  const definitions = [];
  const u = m.units.map(unit => {
    const meta = options.map(key => unit[key] ?? null);
    const old = known.get(unit.id);
    if (!old || meta.some((value, i) => value !== old[i])) definitions.push([unit.id, ...meta]);
    catalog.set(unit.id, meta);
    return unitRow(unit);
  });
  const frame = {
    t: 'battleFrame', room: m.room, seq: m.seq, player: actor(m.player),
    actors: m.actors.map(peer => ({ id: peer.id, state: actor(peer.state) })), u,
    ...(definitions.length && { defs: definitions }),
    p: m.projectiles.map(p => [q(p.x), q(p.z), q(p.y), p.color, q(p.size),
      p.trail.length ? q(p.trail[0].x) : null, p.trail.length ? q(p.trail[0].z) : null, p.id, q(p.vx), q(p.vz)]),
    fx: Object.entries(mapEffects).map(([key, fields]) => m[key].map(effect => encodeEffect(effect, fields))),
    ...(m.rift && {rift:m.rift}), portal: m.portal, goal: m.goal, event: m.event, ...(m.chest && { chest: m.chest }), drops: m.drops,
    ...(m.save && { save: m.save }), ...(m.progress && { progress: m.progress }),
  };
  return { frame, catalog };
}

export function readBattleFrame(m, known) {
  for (const [id, ...meta] of m.defs || []) {
    known.set(id, Object.fromEntries(options.map((key, i) => [key, meta[i]])));
  }
  const active = new Set(m.u.map(row => row[0]));
  for (const id of known.keys()) if (!active.has(id)) known.delete(id);
  return {
    ...m,
    units: m.u.map(([id, x, z, hp, maxHp, facing, flags, phase, attack, flash, buffs]) => ({
      ...known.get(id), id, x: x / 100, z: z / 100, hp: hp / 100, maxHp: maxHp / 100,
      facing: facing / 100, alive: !!(flags & 1), moving: !!(flags & 2), aggro: !!(flags & 4), stunned: !!(flags & 8),
      walkPhase: phase / 100, attackAnim: attack / 100, flash: flash / 100, buffs: buffs.map(color => ({ color })),
    })),
    projectiles: m.p.map(([x,z,y,color,size,tx,tz,id,vx,vz]) => ({ x:x/100,z:z/100,y:y/100,color,size:size/100,
      id,vx:vx/100,vz:vz/100, trail:tx === null ? [] : [{x:tx/100,z:tz/100}] })),
    ...Object.fromEntries(Object.entries(mapEffects).map(([key, fields], i) =>
      [key, m.fx[i].map(row => decodeEffect(row, fields))])),
  };
}
