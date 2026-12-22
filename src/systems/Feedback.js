// Savaşın sesi ve ortak oda görselleri. Oyunun görünen durumunu izler,
// bu yüzden tek kişilik ve ortak savaşta aynı çalışır.
export class Feedback {
  constructor(sound) { this.sound = sound; this.seen = new Map(); }

  update(game) {
    const p = game.player, s = game.save, sound = this.sound;
    const now = {
      level: game.level, hp: p.hp, anim: p.attackAnim, alive: p.alive, gate: game.level.portal.active,
      step: Math.floor((p.walkPhase || 0) / Math.PI), lv: s.level, gold: s.gold, memory: s.memorySerial, potions: s.potions.hp + s.potions.mp,
    };
    const old = this.last;
    this.last = now;
    if (!old || old.level !== now.level) { this.seen.clear(); this.track(game); return; }

    if (now.anim > old.anim + .3) sound.play(p.basic.projectile ? 'shoot' : 'swing');
    if (p.moving && now.step !== old.step) sound.play('step');
    if (old.alive && !now.alive) sound.play('fall');
    else if (old.hp - now.hp >= 1) {
      sound.play('hurt');
      if (game.net.battle) game.fx.float(p.x, p.z, String(Math.round(old.hp - now.hp)), '#ff5e5e', 15);
    }
    if (now.potions < old.potions) sound.play('potion');
    if (now.memory > old.memory) sound.play('pickup');
    if (now.lv > old.lv) sound.play('level');
    else if (now.gold > old.gold) sound.play('coin');
    if (now.gate && !old.gate) sound.play('gate');
    this.track(game);
  }

  track(game) {
    const present = new Set(), shared = game.net.battle, { fx } = game;
    for (const u of game.units) {
      if (u.team !== 'enemy') continue;
      present.add(u);
      const old = this.seen.get(u), lost = old === undefined ? 0 : old - u.hp;
      if (lost >= 1) {
        this.sound.play('hit', Math.min(1.4, .8 + lost / u.maxHp));
        if (shared) {
          fx.float(u.x, u.z, String(Math.round(lost)), '#ffffff', 16, (u.scale || 1) * 2);
          fx.burst(u.x, u.z, 0xfff0c8, 5, { speed: 4, life: .25 });
        }
      }
      this.seen.set(u, u.hp);
    }
    for (const u of this.seen.keys()) if (!present.has(u)) {
      this.seen.delete(u);
      this.sound.play('kill');
      if (shared) fx.burst(u.x, u.z, u.color || 0xffffff, u.isBoss ? 45 : 16, { speed: u.isBoss ? 8 : 4, life: .7 });
    }
  }
}
