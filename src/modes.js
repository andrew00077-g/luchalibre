// =====================================================================
//  MODOS DE LUCHA: Normal · Reglas Extremas · Último en Pie · Jaula de Acero
// =====================================================================
const WEAPONS = {
  chair:  { name: 'SILLA', dmg: 13, range: 1.35, uses: 4, snd: 'metal', hitName: '¡SILLAZO!', lie: -Math.PI / 2 },
  kendo:  { name: 'PALO DE KENDO', dmg: 11, range: 1.55, uses: 5, snd: 'slap', hitName: '¡KENDAZO!', lie: 0 },
  baton:  { name: 'TOLETE', dmg: 10, range: 1.25, uses: 6, snd: 'punch', hitName: '¡TOLETAZO!', lie: 0 },
  radio:  { name: 'RADIO', dmg: 8, range: 1.15, uses: 3, snd: 'zap', hitName: '¡RADIAZO!', lie: 0, zap: true },
  barrel: { name: 'BARRIL', dmg: 17, range: 1.0, uses: 1, snd: 'metal', hitName: '¡BARRILAZO!', lie: 0, heavy: true },
  hammer: { name: 'MARTILLO', dmg: 15, range: 1.3, uses: 3, snd: 'metal', hitName: '¡MARTILLAZO!', lie: 0, heavy: true }
};
PROPS.hammer = { w: 120, h: 44, gx: 0.08, gy: 0.5 };
// ---- objetos de campaña que caen al ring en cualquier modo
WEAPONS.urna = { name: 'URNA', dmg: 14, range: 1.25, uses: 3, snd: 'metal', hitName: '¡URNAZO!', lie: 0 };
PROPS.urna = { w: 60, h: 70, gx: 0.5, gy: 0.12, gen: true };   // gen: textura dibujada por código
// texturas dibujadas por código (urna electoral y bono)
function makeItemTextures(scene) {
  canvasTex(scene, 'prop_urna', 60, 70, (c) => {
    c.fillStyle = '#1b1f2a'; c.fillRect(2, 8, 56, 60);                  // contorno
    c.fillStyle = '#e9edf2'; c.fillRect(5, 11, 50, 54);                 // caja
    c.fillStyle = '#c9d0da'; c.fillRect(5, 54, 50, 11);                 // sombra inferior
    c.fillStyle = '#1b1f2a'; c.fillRect(0, 2, 60, 10);                  // tapa
    c.fillStyle = '#9aa4b3'; c.fillRect(3, 4, 54, 6);
    c.fillStyle = '#111'; c.fillRect(18, 5, 24, 3);                     // ranura
    c.fillStyle = '#fff'; c.fillRect(22, 0, 14, 6); c.fillStyle = '#111'; c.fillRect(22, 0, 14, 1);   // voto asomando
    c.fillStyle = '#d52b1e'; c.fillRect(5, 22, 50, 5); c.fillStyle = '#f9e300'; c.fillRect(5, 27, 50, 5); c.fillStyle = '#007934'; c.fillRect(5, 32, 50, 5);
    c.fillStyle = '#1b1f2a'; c.font = 'bold 13px Arial Black, Arial'; c.textAlign = 'center'; c.fillText('VOTO', 30, 52);
  });
  canvasTex(scene, 'prop_bono', 72, 46, (c) => {
    c.fillStyle = '#123b1f'; c.fillRect(0, 0, 72, 46);
    c.fillStyle = '#58c26b'; c.fillRect(3, 3, 66, 40);
    c.fillStyle = '#8be39a'; c.fillRect(6, 6, 60, 34);
    c.fillStyle = '#2f8f45'; c.beginPath(); c.arc(36, 23, 12, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#eaffef'; c.font = 'bold 15px Arial Black, Arial'; c.textAlign = 'center'; c.fillText('Bs', 36, 28);
    c.fillStyle = '#123b1f'; c.font = 'bold 9px Arial Black, Arial'; c.fillText('BONO', 14, 15); c.fillText('BONO', 58, 39);
  });
}
// lo que se puede sacar de debajo del ring (ruleta)
const UNDER = [
  { id: 'chair', name: 'SILLA' }, { id: 'hammer', name: 'MARTILLO' }, { id: 'table', name: 'MESA' },
  { id: 'kendo', name: 'KENDO' }, { id: 'baton', name: 'TOLETE' }, { id: 'barrel', name: 'BARRIL' }
];
const SRC_M = 2.15 / 235;   // metros por píxel de los sprites grandes

class Rules {
  constructor(S, mode) {
    this.S = S; this.mode = mode || 'normal'; this.ground = []; this.flying = []; this.table = null; this.count = null;
    this.spawnT = 14; this.climbers = [];
    this.itemT = 10; this.bonos = []; this.lastItem = null;
  }
  get extreme() { return this.mode === 'extreme'; }
  get lastman() { return this.mode === 'lastman'; }
  get cage() { return this.mode === 'cage'; }
  canPin() { return !this.lastman; }
  setup() {
    makeItemTextures(this.S);
    if (this.extreme) {
      this.addWeapon('chair', -1.2, -1.5); this.addWeapon('kendo', 1.4, 1.7); this.addWeapon('barrel', 2.25, -2.0);
      const pool = { condor: 'chair', capataz: 'barrel', ingeniero: 'radio', general: 'baton' };
      const extra = pool[this.S.f2.key]; if (extra && extra !== 'barrel' && extra !== 'chair') this.addWeapon(extra, 0.3, 2.0);
      this.table = { x: 0.2, z: -1.9, broken: false, img: this.S.add.image(0, 0, 'prop_table') };
      this.placeTable();
    }
    if (this.cage) this.buildCage();
  }
  // ------------------------------------------------------------------ armas
  addWeapon(type, x, z) {
    const img = this.S.add.image(0, 0, 'prop_' + type);
    const w = { type, x, z, img, uses: WEAPONS[type].uses };
    this.ground.push(w); this.placeGround(w); return w;
  }
  placeGround(w) {
    const P = proj(w.x, MAT_Y, w.z), s = pxPerM(w.x, w.z) * SRC_M, def = WEAPONS[w.type];
    w.img.setVisible(true).setPosition(P.x, P.y).setScale(s);
    if (w.type === 'barrel') w.img.setOrigin(0.5, 0.97).setRotation(0);
    else w.img.setOrigin(0.5, 0.5).setRotation(def.lie);
    w.img.setDepth(ySort(w.x, w.z, -0.3));
  }
  placeTable() {
    const T = this.table, P = proj(T.x, MAT_Y, T.z), s = pxPerM(T.x, T.z) * SRC_M * 1.15;
    T.img.setTexture(T.broken ? 'prop_table_broken' : 'prop_table').setOrigin(0.5, T.broken ? 0.95 : 0.97).setPosition(P.x, P.y).setScale(s).setDepth(ySort(T.x, T.z, -0.4));
  }
  nearWeapon(f) {
    let best = null, bd = 9;
    for (const w of this.ground) { const d = Math.hypot(w.x - f.x, (w.z - f.z) * 1.4); if (d < bd) { bd = d; best = w; } }
    return best && bd < 0.8 ? best : null;
  }
  pickUp(f, w) {
    const S = this.S; this.ground.splice(this.ground.indexOf(w), 1);
    S.runSeq(f, null, 0.28, (k) => { f.pose = 'wide'; f.lean = 0.35 * Math.sin(k * Math.PI); f.x += (w.x - f.x) * 0.2; },
      () => { f.weapon = w; w.img.setVisible(false); f.setState('idle'); if (w.type === 'urna') S.crowdReact(f, 'ooh'); S.hud.popup(f.side, '¡TOMA ' + (w.type === 'chair' ? 'UNA ' : w.type === 'barrel' || w.type === 'baton' || w.type === 'kendo' ? 'EL ' : 'LA ') + WEAPONS[w.type].name + '!', '#ffffff', 22); Sound.play('select', 0.7); S.crowdReact(f, 'ooh'); });
  }
  drop(f, broke) {
    const w = f.weapon; if (!w) return; f.weapon = null;
    if (broke) { Sound.play('metal', 0.5); return; }
    w.x = Phaser.Math.Clamp(f.x + f.face * 0.5, RING.x0 + 0.1, RING.x1 - 0.1); w.z = Phaser.Math.Clamp(f.z + 0.25, RING.z0 + 0.1, RING.z1 - 0.1);
    this.ground.push(w); this.placeGround(w);
  }
  // golpe con arma (llamado desde el estado "punch" del luchador)
  swing(f, o) {
    const w = f.weapon, def = WEAPONS[w.type];
    if (w.type === 'barrel') { if (f.t > 0.12 && !f._thrown) { f._thrown = true; this.throwWeapon(f, o); } return; }
    if (f.t > 0.09 && f.t < 0.2) this.S.tryHit(f, o, { dmg: def.dmg, range: def.range, kind: 'weapon' });
  }
  onWeaponHit(a, d) {
    const w = a.weapon; if (!w) return {};
    const def = WEAPONS[w.type]; w.uses--;
    Sound.play(def.snd, 1); if (def.zap) { this.S.fxZap.explode(20, ...Object.values(proj(d.x, MAT_Y + 1.3, d.z))); Sound.play('static', 0.6); }
    const broke = w.uses <= 0;
    if (broke) { this.S.hud.popup(a.side, w.type === 'urna' ? '¡SE ROMPIÓ LA URNA! ¡FRAUDE!' : '¡SE ROMPIÓ ' + (w.type === 'chair' ? 'LA SILLA' : 'EL ARMA') + '!', '#ffb347', 20); if (w.type === 'urna') this.ballots(d); this.drop(a, true); w.img.destroy(); }
    return { name: def.hitName, heavy: true, down: def.heavy || Math.random() < 0.3 || d.hp / d.maxHp < 0.25 };
  }
  throwWeapon(f, o) {
    const S = this.S, w = f.weapon; f.weapon = null; Sound.play('whoosh');
    const def = WEAPONS[w.type], dir = f.face, x0 = f.x, z0 = f.z, tz = Math.abs(o.z - f.z) < 0.8 ? o.z : f.z;
    w.img.setVisible(true).setOrigin(0.5, 0.5);
    const fl = { w, t: 0, dur: 0.55, x0, z0, x1: Phaser.Math.Clamp(x0 + dir * 3.6, RING.x0, RING.x1), z1: tz, owner: f, hit: false };
    this.flying.push(fl);
  }
  updateFlying(dt) {
    for (const fl of this.flying.slice()) {
      fl.t += dt; const k = Math.min(1, fl.t / fl.dur), w = fl.w;
      w.x = fl.x0 + (fl.x1 - fl.x0) * k; w.z = fl.z0 + (fl.z1 - fl.z0) * k;
      const y = MAT_Y + 1.5 * (1 - k) + Math.sin(k * Math.PI) * 0.8;
      const P = proj(w.x, y, w.z); w.img.setPosition(P.x, P.y).setScale(pxPerM(w.x, w.z) * SRC_M).setRotation(w.img.rotation + dt * 9).setDepth(ySort(w.x, w.z, 0.5));
      const o = fl.owner.opp;
      if (!fl.hit && Math.abs(o.x - w.x) < 0.5 && Math.abs(o.z - w.z) < 0.5 && this.S.hittable(o) && k > 0.1) {
        fl.hit = true; const def = WEAPONS[w.type];
        Sound.play(def.snd); this.S.damage(fl.owner, o, def.dmg + (w.type === 'barrel' ? 0 : -2), { kind: 'slam', down: true, heavy: true, name: def.hitName });
        w.uses -= 2; k < 1 && (fl.t = fl.dur);
      }
      if (k >= 1) {
        this.flying.splice(this.flying.indexOf(fl), 1);
        if (w.uses <= 0 && w.type !== 'barrel') { w.img.destroy(); continue; }
        w.uses = Math.max(1, w.uses); this.ground.push(w); this.placeGround(w); this.S.dust(w.x, w.z); Sound.play('slam', 0.5);
      }
    }
  }
  // el público lanza armas nuevas
  crowdThrow() {
    const types = ['chair', 'kendo', 'baton', 'chair', 'radio', 'barrel'];
    const type = types[(Math.random() * types.length) | 0];
    const side = Math.random() < 0.5 ? -1 : 1;
    const w = { type, x: side * 4.2, z: Phaser.Math.FloatBetween(-1.5, 2), img: this.S.add.image(0, 0, 'prop_' + type), uses: WEAPONS[type].uses };
    const fl = { w, t: 0, dur: 0.9, x0: w.x, z0: w.z, x1: side * Phaser.Math.FloatBetween(0.6, 2.0), z1: Phaser.Math.FloatBetween(-1.6, 2.0), owner: { opp: { x: 99, z: 99 } }, hit: true };
    this.flying.push(fl);
    this.S.hud.popup(side < 0 ? 0 : 1, '¡EL PÚBLICO LANZA ' + (type === 'chair' ? 'UNA SILLA' : type === 'kendo' ? 'UN KENDO' : type === 'baton' ? 'UN TOLETE' : type === 'radio' ? 'UNA RADIO' : 'UN BARRIL') + '!', CSS.yellow, 20);
    Sound.play('cheer', 0.6);
  }
  // mesa: si un golpe fuerte lo tumba cerca, ¡a través de la mesa!
  onSlam(a, d, o) {
    const T = this.table; if (!T || T.broken) return;
    if (!(o.down || o.kind === 'slam' || o.kind === 'finisher')) return;
    if (Math.hypot(d.x - T.x, (d.z - T.z) * 1.3) > 1.5) return;
    T.broken = true; d.x = T.x; d.z = T.z + 0.1; this.placeTable();
    this.S.applyHp(d, 7); this.S.boomFx(T.x, T.z, 0xc8925a);
    this.S.hud.popup(a.side, '¡A TRAVÉS DE LA MESA!', CSS.yellow, 34); Sound.play('slam'); Sound.play('cheer', 1); Announcer.react('table');
    for (let i = 0; i < 14; i++) this.S.fxSpark.explode(1, ...Object.values(proj(T.x + Math.random() - 0.5, MAT_Y + 0.4, T.z)));
  }
  // ------------------------------------------------------------------ último en pie: cuenta de 10
  downTime(f, base) {
    if (!this.lastman) return base;
    const hpR = f.hp / f.maxHp; if (f.hp <= 0) return 99;
    return base * (1 + 4.5 * Math.pow(1 - hpR, 2));
  }
  updateCount(dt) {
    const S = this.S, F = S.F;
    const downed = F.filter(f => ['down', 'ko'].includes(f.state));
    if (downed.length !== 1 || F.some(f => f.state === 'seqd')) {
      if (this.count && downed.length === 0) { S.hud.popup(this.count.f.side, '¡SE LEVANTA EN ' + this.count.n + '!', CSS.yellow, 26); Sound.play('ooh', 0.6); }
      if (downed.length === 0) this.count = null; return;
    }
    const f = downed[0];
    if (!this.count || this.count.f !== f) this.count = { f, n: 0, t: 0.25 };
    const C = this.count; C.t += dt;
    if (C.t >= 0.62) {
      C.t = 0; C.n++; S.hud.count(C.n, 10); Sound.play('slap', 0.7); if (C.n >= 6) Sound.crowdLevel(0.6 + C.n * 0.04);
      if (C.n >= 10) { this.count = null; S.endMatch(f.opp, f, 'lastman'); }
    }
  }
  // ------------------------------------------------------------------ jaula
  buildCage() {
    const S = this.S, X = 3.0, Z0 = -2.85, Z1 = 2.95, Y0 = MAT_Y - 0.1, Y1 = MAT_Y + 3.7;
    const back = S.add.graphics().setDepth(LAYER.cageBack), front = S.add.graphics().setDepth(LAYER.cageFront);
    const wall = (g, a, b, alpha, step = 0.22) => {   // a,b: extremos horizontales [x,z]
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / step), m = Math.ceil((Y1 - Y0) / step);
      const pt = (u, v) => proj(a[0] + (b[0] - a[0]) * u, Y0 + (Y1 - Y0) * v, a[1] + (b[1] - a[1]) * u);
      g.lineStyle(2, 0xb9c2cc, alpha);
      for (let i = -m; i <= n; i++) { // rombos de la malla
        const p1 = pt(Math.max(0, i / n), Math.max(0, -i / m)), p2 = pt(Math.min(1, (i + m) / n), Math.min(1, (n - i) / m));
        g.lineBetween(p1.x, p1.y, p2.x, p2.y);
        const q1 = pt(Math.max(0, i / n), Math.min(1, 1 + i / m)), q2 = pt(Math.min(1, (i + m) / n), Math.max(0, 1 - (n - i) / m));
        g.lineBetween(q1.x, q1.y, q2.x, q2.y);
      }
      g.lineStyle(5, 0x5d6670, Math.min(1, alpha * 3)); const t1 = pt(0, 1), t2 = pt(1, 1); g.lineBetween(t1.x, t1.y, t2.x, t2.y);
      g.lineStyle(3, 0x5d6670, Math.min(1, alpha * 3)); const b1 = pt(0, 0.5), b2 = pt(1, 0.5); g.lineBetween(b1.x, b1.y, b2.x, b2.y);
    };
    wall(back, [-X, Z0], [X, Z0], 0.42); wall(back, [-X, Z0], [-X, Z1], 0.3); wall(back, [X, Z0], [X, Z1], 0.3);
    wall(front, [-X, Z1], [X, Z1], 0.16);
    for (const [x, z, g] of [[-X, Z0, back], [X, Z0, back], [-X, Z1, front], [X, Z1, front]]) {
      const a = proj(x, Y0, z), b = proj(x, Y1, z); g.lineStyle(9, 0x2e343b, 1); g.lineBetween(a.x, a.y, b.x, b.y); g.lineStyle(3, 0x8a939d, 1); g.lineBetween(a.x - 2, a.y, b.x - 2, b.y);
    }
    this.cageG = [back, front];
  }
  nearWall(f) { return f.x < RING.x0 + 0.35 || f.x > RING.x1 - 0.35 || f.z < RING.z0 + 0.35; }
  startClimb(f) {
    const S = this.S; f.setState('climb', { climbK: 0 }); f.vx = f.vz = 0;
    f.face = f.x < RING.x0 + 0.35 ? -1 : f.x > RING.x1 - 0.35 ? 1 : f.face;
    S.hud.popup(f.side, '¡INTENTA ESCAPAR!', CSS.yellow, 26); S.crowdReact(f, 'ooh'); Sound.crowdLevel(0.85);
  }
  updateClimb(f, dt) {
    const S = this.S;
    f.climbK += dt / 3.4; f.y = 3.3 * f.climbK; f.walkPh += dt * 6;
    if (f.climbK >= 1) { f.y = 3.3; S.endMatch(f, f.opp, 'escape'); }
  }
  pullDown(a, f) {
    const S = this.S; f.y = 0;
    S.damage(a, f, 8, { kind: 'slam', down: true, heavy: true, name: '¡LO BAJÓ DE LA JAULA!' });
  }
  // golpe contra la jaula cuando lo lanzan a las cuerdas
  cageSlam(f) {
    const S = this.S; Sound.play('metal'); S.cameras.main.shake(220, 0.01);
    S.damage(f.opp, f, 8, { kind: 'slam', heavy: true, keep: true, name: '¡CONTRA LA JAULA!' });
    f.vx = -f.runDir * 1.2; f.setState('hurt', { hurtT: 0.7 }); f.stunPending = f.hp / f.maxHp < 0.5;
  }
  // ------------------------------------------------------------------
  // ------------------------------------------------------------------ debajo del ring: ruleta de objetos
  nearApron(f) { return f.x < RING.x0 + 0.45 || f.x > RING.x1 - 0.45 || f.z > RING.z1 - 0.45; }
  startRummage(f) {
    const S = this.S; f.setState('rummage'); f.vx = f.vz = 0;
    f.face = f.x < RING.x0 + 0.45 ? -1 : f.x > RING.x1 - 0.45 ? 1 : f.face;
    this.wheel = { f, sel: 0, t: 0, human: !!f.ctrl.human };
    S.hud.openWheel(this.wheel); S.slow = 0.35; Sound.play('whoosh');
  }
  updateRummage(f, dt) {
    const W = this.wheel; if (!W || W.f !== f) { f.setState('idle'); return; }
    W.t += dt; const c = f.ctrl, n = UNDER.length;
    if (W.human) {
      if (c.pressed('left') || c.pressed('up')) { W.sel = (W.sel + n - 1) % n; Sound.play('select', 0.6); this.S.hud.wheelSel(W.sel); }
      if (c.pressed('right') || c.pressed('down')) { W.sel = (W.sel + 1) % n; Sound.play('select', 0.6); this.S.hud.wheelSel(W.sel); }
      if (c.pressed('punch') || c.pressed('grab')) return this.choose(f, W.sel);
      if (c.pressed('kick') || W.t > 6) return this.closeWheel(f, true);
    } else {
      if (W.t > 0.35 && !W.pick) { W.pick = [0, 1, 2, 0, 1, 3, 4, 5][(Math.random() * 8) | 0]; }
      if (W.pick != null && W.sel !== W.pick && W.t > 0.35 + 0.12 * (W.steps = (W.steps || 0) + 1)) { W.sel = (W.sel + 1) % n; this.S.hud.wheelSel(W.sel); Sound.play('select', 0.4); }
      if (W.pick != null && W.sel === W.pick && W.t > 1.0) return this.choose(f, W.sel);
    }
  }
  closeWheel(f, cancel) {
    this.wheel = null; this.S.hud.closeWheel(); this.S.slow = 1;
    if (cancel && f.state === 'rummage') f.setState('idle');
  }
  choose(f, i) {
    const S = this.S, it = UNDER[i]; this.closeWheel(f);
    if (it.id === 'table') f._tableT = S.time.now + 900;
    S.runSeq(f, null, 0.6, (k) => { f.pose = 'hurt'; f.lean = 0.55 * Math.sin(k * Math.PI); }, () => {
      f.lean = 0; f.setState('idle');
      if (it.id === 'table') this.placeTableNear(f);
      else { f.weapon = { type: it.id, x: f.x, z: f.z, img: S.add.image(0, 0, 'prop_' + it.id).setVisible(false), uses: WEAPONS[it.id].uses }; }
      S.hud.popup(f.side, '¡SACÓ ' + (it.id === 'chair' || it.id === 'table' ? 'UNA ' : 'UN ') + it.name + '!', CSS.yellow, 26);
      Sound.play('metal', 0.6); S.crowdReact(f, 'ooh'); Announcer.react('under');
    });
  }
  placeTableNear(f) {
    if (this.table) this.table.img.destroy();
    const x = Phaser.Math.Clamp(f.x - f.face * 1.0, RING.x0 + 0.6, RING.x1 - 0.6), z = Phaser.Math.Clamp(f.z, RING.z0 + 0.4, RING.z1 - 0.6);
    this.table = { x, z, broken: false, img: this.S.add.image(0, 0, 'prop_table') }; this.placeTable();
  }
  // ------------------------------------------------------------------ objetos de campaña: urna (arma) y bono (vida)
  urnaCount() { return this.ground.filter(w => w.type === 'urna').length + this.flying.filter(fl => fl.w.type === 'urna').length + this.S.F.filter(f => f.weapon && f.weapon.type === 'urna').length; }
  freeSpot() {
    for (let i = 0; i < 12; i++) {
      const x = Phaser.Math.FloatBetween(-2.2, 2.2), z = Phaser.Math.FloatBetween(-1.5, 1.8);
      if (this.S.F.every(f => Math.hypot(f.x - x, f.z - z) > 1.1)) return { x, z };
    }
    return { x: 0, z: 1.6 };
  }
  spawnItem() {
    const canUrna = this.urnaCount() === 0, canBono = this.bonos.length === 0;
    let type = canUrna && canBono ? (this.lastItem === 'urna' ? 'bono' : 'urna') : canUrna ? 'urna' : canBono ? 'bono' : null;
    if (!type) return; this.lastItem = type;
    const S = this.S, { x, z } = this.freeSpot(), side = x < 0 ? 0 : 1;
    let img;
    if (type === 'urna') { const w = this.addWeapon('urna', x, z); img = w.img; S.hud.popup(side, '¡CAYÓ UNA URNA AL RING!', CSS.yellow, 24); }
    else {
      img = S.add.image(0, 0, 'prop_bono');
      const glow = S.add.image(0, 0, 'flare').setBlendMode('ADD').setTint(0x6cff8a).setAlpha(0.55);
      const b = { x, z, img, glow, t: 0 }; this.bonos.push(b); this.placeBono(b);
      S.hud.popup(side, '¡APARECIÓ UN BONO! (+VIDA)', '#8be39a', 24);
    }
    Sound.play('whoosh'); const y1 = img.y;
    S.tweens.add({ targets: img, y: { from: y1 - 320, to: y1 }, duration: 650, ease: 'Bounce.Out', onComplete: () => { S.dust(x, z); Sound.play('slam', 0.4); } });
  }
  placeBono(b) {
    const P = proj(b.x, MAT_Y + 0.28 + Math.sin(b.t * 4) * 0.07, b.z), G = proj(b.x, MAT_Y, b.z), s = pxPerM(b.x, b.z) * SRC_M * 0.9;
    b.img.setPosition(P.x, P.y).setScale(s).setRotation(Math.sin(b.t * 2.2) * 0.12).setDepth(ySort(b.x, b.z, -0.2));
    b.glow.setPosition(G.x, G.y - 10).setScale(s * 3.2, s * 1.1).setDepth(ySort(b.x, b.z, -0.25)).setAlpha(0.35 + 0.2 * Math.sin(b.t * 5));
    if (b.t > 11) { const a = Math.sin(b.t * 18) > 0 ? 1 : 0.3; b.img.setAlpha(a); }   // parpadea antes de desaparecer
  }
  removeBono(b) { b.img.destroy(); b.glow.destroy(); this.bonos.splice(this.bonos.indexOf(b), 1); }
  updateItems(dt) {
    const S = this.S;
    this.itemT -= dt;
    if (this.itemT <= 0) { this.itemT = ITEM_EVERY + Math.random() * 6; this.spawnItem(); }
    for (const b of this.bonos.slice()) {
      b.t += dt; this.placeBono(b);
      if (b.t > 14) { this.removeBono(b); continue; }
      const f = S.F.find(f => ['idle', 'walk', 'run', 'taunt', 'hurt'].includes(f.state) && Math.hypot(f.x - b.x, (f.z - b.z) * 1.4) < 0.6);
      if (f) {
        const heal = Math.round(f.maxHp * 0.18); f.hp = Math.min(f.maxHp, f.hp + heal); f.sp = Math.min(100, f.sp + 10);
        S.hud.popup(f.side, '¡COBRÓ EL BONO! +' + heal + ' VIDA', '#8be39a', 26); Sound.play('cheer', 0.7); S.boomFx(b.x, b.z, 0x6cff8a);
        this.removeBono(b);
      }
    }
  }
  // papeletas que vuelan cuando se rompe una urna
  ballots(d) {
    const P = proj(d.x, MAT_Y + 1.3, d.z);
    for (let i = 0; i < 16; i++) {
      const p = this.S.add.image(P.x, P.y, 'confetti').setScale(1.6, 1.2).setDepth(700).setTint(0xffffff);
      this.S.tweens.add({ targets: p, x: P.x + Phaser.Math.Between(-160, 160), y: P.y + Phaser.Math.Between(-140, 60), angle: Phaser.Math.Between(-360, 360), alpha: 0, duration: Phaser.Math.Between(700, 1200), onComplete: () => p.destroy() });
    }
  }
  clearItems() { for (const b of this.bonos.slice()) this.removeBono(b); this.itemT = 10; }
  update(dt) {
    if (this.wheel && this.wheel.f.state !== 'rummage') this.closeWheel(this.wheel.f);
    this.updateFlying(dt);
    for (const f of this.S.F) if (f.weapon && !['idle', 'walk', 'run', 'punch', 'taunt', 'whiff', 'enter', 'celebrate'].includes(f.state)) this.drop(f);
    this.updateItems(dt);
    if (this.extreme) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) { this.spawnT = 16 + Math.random() * 8; if (this.ground.length + this.flying.length + this.S.F.filter(f => f.weapon).length < 4) this.crowdThrow(); }
    }
    if (this.lastman) this.updateCount(dt);
  }
}
