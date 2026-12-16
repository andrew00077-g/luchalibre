// =====================================================================
//  CONTROLES Y LUCHADOR (lógica de estados)
// =====================================================================
const BTN = ['up', 'down', 'left', 'right', 'punch', 'kick', 'grab', 'run', 'special', 'taunt'];
const KEYMAP_1P = {
  up: ['UP', 'W'], down: ['DOWN', 'S'], left: ['LEFT', 'A'], right: ['RIGHT', 'D'],
  punch: ['J', 'F', 'NUMPAD_ONE'], kick: ['K', 'G', 'NUMPAD_TWO'], grab: ['L', 'H', 'NUMPAD_THREE'],
  run: ['SHIFT', 'I', 'Q'], special: ['SPACE', 'U', 'E'], taunt: ['O', 'R']
};
const KEYMAP_P1 = { up: ['W'], down: ['S'], left: ['A'], right: ['D'], punch: ['F'], kick: ['G'], grab: ['H'], run: ['Q'], special: ['E'], taunt: ['R'] };
const KEYMAP_P2 = { up: ['UP'], down: ['DOWN'], left: ['LEFT'], right: ['RIGHT'], punch: ['J', 'NUMPAD_ONE'], kick: ['K', 'NUMPAD_TWO'], grab: ['L', 'NUMPAD_THREE'], run: ['I', 'SHIFT'], special: ['U', 'SPACE'], taunt: ['O'] };

class KeyCtrl {
  constructor(scene, map, touch) {
    this.keys = {}; this.prev = {}; this.buf = {}; this.touch = touch || null; this.human = true;
    for (const b of BTN) this.keys[b] = map[b].map(k => scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes[k], true, false));
  }
  update(dt) {
    for (const b of BTN) {
      const cur = this.keys[b].some(k => k.isDown) || !!(this.touch && this.touch[b]);
      if (cur && !this.prev[b]) this.buf[b] = 0.16;
      else if (this.buf[b] > 0) this.buf[b] -= dt;
      this.prev[b] = cur;
    }
  }
  held(b) { return !!this.prev[b]; }
  pressed(b) { if (this.buf[b] > 0) { this.buf[b] = 0; return true; } return false; }
  peek(b) { return this.buf[b] > 0; }
  anyPressed() { let a = false; for (const b of ['punch', 'kick', 'grab', 'special', 'run']) if (this.pressed(b)) a = true; return a; }
  dir() { return { x: (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0), z: (this.held('down') ? 1 : 0) - (this.held('up') ? 1 : 0) }; }
  clear() { for (const b of BTN) this.buf[b] = 0; }
}

// Controlador para la CPU: el "cerebro" (ai.js) escribe aquí
class AICtrl {
  constructor() { this.h = {}; this.p = {}; this.human = false; }
  update() { }
  held(b) { return !!this.h[b]; }
  pressed(b) { if (this.p[b]) { this.p[b] = false; return true; } return false; }
  peek(b) { return !!this.p[b]; }
  anyPressed() { let a = false; for (const b of ['punch', 'kick', 'grab']) if (this.pressed(b)) a = true; return a; }
  dir() { return { x: (this.h.right ? 1 : 0) - (this.h.left ? 1 : 0), z: (this.h.down ? 1 : 0) - (this.h.up ? 1 : 0) }; }
  press(b) { this.p[b] = true; }
  hold(b, v = true) { this.h[b] = v; }
  release() { this.h = {}; }
  clear() { this.p = {}; }
}

class Fighter {
  constructor(scene, charKey, side, ctrl) {
    this.scene = scene; this.ch = CHARS[charKey]; this.key = charKey; this.side = side; this.ctrl = ctrl;
    this.maxHp = this.ch.hp; this.hp = this.maxHp; this.sp = 0; this.dispHp = this.maxHp;
    this.x = side === 0 ? -1.5 : 1.5; this.z = 0.3; this.y = 0; this.vx = 0; this.vz = 0; this.vy = 0;
    this.base = MAT_Y; this.face = side === 0 ? 1 : -1;
    this.state = 'idle'; this.t = 0; this.rot = 0; this.lean = 0; this.sx = 1; this.sy = 1; this.pose = 'idle'; this.alpha = 1;
    this.combo = 0; this.inv = 0; this.downT = 0; this.stunT = 0; this.stunPending = false; this.bounces = 0; this.runDir = 1;
    this.hits = null; this.walkPh = 0; this.tint = null; this.flash = 0; this.outside = false; this.knees = 0;
    this.stats = { dmg: 0, moves: 0, reversals: 0 };
  }
  get opp() { return this.side === 0 ? this.scene.f2 : this.scene.f1; }
  dist(o = this.opp) { return Math.hypot(o.x - this.x, (o.z - this.z) * 1.3); }
  dx(o = this.opp) { return (o.x - this.x) * this.face; }
  setState(s, extra) { this.state = s; this.t = 0; this.hits = new Set(); if (extra) Object.assign(this, extra); }
  isDown() { return ['down', 'pinned', 'ko'].includes(this.state); }
  canAct() { return ['idle', 'walk'].includes(this.state); }
  busy() { return !['idle', 'walk', 'run'].includes(this.state); }
  facingOpp() { const o = this.opp; if (Math.abs(o.x - this.x) > 0.08) this.face = o.x > this.x ? 1 : -1; }
  clamp() {
    this.x = Phaser.Math.Clamp(this.x, RING.x0, RING.x1);
    this.z = Phaser.Math.Clamp(this.z, RING.z0, RING.z1);
  }
  nearCorner() {
    let best = null;
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const px = cx * 2.55, pz = cz * (cz < 0 ? 2.35 : 2.45);
      const d = Math.hypot(this.x - px, this.z - pz);
      if (d < 0.95 && (!best || d < best.d)) best = { d, x: px, z: pz, cx, cz };
    }
    return best;
  }

  // --------------------------------------------------------------- lógica
  update(dt) {
    const S = this.scene, c = this.ctrl, o = this.opp;
    this.t += dt; this.inv = Math.max(0, this.inv - dt); this.flash = Math.max(0, this.flash - dt);
    if (S.phase !== 'fight') { this.anim(dt); return; }
    const st = this.state;
    if (st === 'seq' || st === 'seqd') { this.anim(dt); return; }

    if (st === 'idle' || st === 'walk') {
      const d = c.dir(); const sp = this.ch.speed;
      this.vx = d.x * 2.3 * sp; this.vz = d.z * 1.7 * sp;
      this.state = (d.x || d.z) ? 'walk' : 'idle';
      this.facingOpp();
      if (c.pressed('punch')) {
        if (o.isDown() && this.dist() < 1.25) S.moves.stomp(this, o);
        else this.setState('punch', { combo: 1 });
      } else if (c.pressed('kick')) {
        if (o.state === 'down' && this.dist() < 1.6) S.moves.elbowDrop(this, o);
        else this.setState('kick');
      } else if (c.pressed('grab')) {
        const corner = this.nearCorner(), R = S.rules, nw = !this.weapon ? R.nearWeapon(this) : null;
        const oppClose = this.dist() < 1.0 && Math.abs(o.z - this.z) < 0.55 && S.grabbable(o);
        if (o.state === 'climb' && Math.abs(o.x - this.x) < 1.3 && Math.abs(o.z - this.z) < 0.8) { R.pullDown(this, o); return this.anim(dt); }
        const oppDown = o.state === 'down' && this.dist() < 1.35;
        if (this.weapon && !oppClose && !oppDown) { this.setState('punch', { combo: 1 }); this._thrown = true; R.throwWeapon(this, o); return this.anim(dt); }
        if (nw && !oppClose && !oppDown) { R.pickUp(this, nw); return this.anim(dt); }
        if (R.cage && R.nearWall(this) && !oppClose && o.state !== 'pinned') { R.startClimb(this); return this.anim(dt); }
        if (R.extreme && !this.weapon && !nw && !oppClose && !oppDown && R.nearApron(this) && !R.wheel) { R.startRummage(this); return this.anim(dt); }
        if (this.weapon) R.drop(this);
        if (o.state === 'down' && this.dist() < 1.35) S.moves.pin(this, o);
        else if (o.state === 'whipped' && Math.abs(o.x - this.x) < 1.3 && Math.abs(o.z - this.z) < 0.6) S.moves.powerslam(this, o);
        else if (this.dist() < 1.0 && Math.abs(o.z - this.z) < 0.55 && S.grabbable(o)) S.moves.grapple(this, o);
        else if (corner && (o.isDown() || this.dist() > 2.2)) S.moves.climb(this, corner);
        else this.setState('whiff');
      } else if (c.pressed('run')) {
        this.runDir = d.x ? Math.sign(d.x) : this.face; this.bounces = 0; this.setState('run');
      } else if (c.pressed('special')) {
        if (this.sp >= 100 && this.dist() < 1.4 && Math.abs(o.z - this.z) < 0.6 && ['stunned', 'idle', 'walk', 'hurt', 'getup'].includes(o.state)) S.moves.finisher(this, o);
        else if (this.sp >= 50) S.moves.signature(this, o);
        else { S.hud.popup(this.side, 'ESPECIAL SIN CARGA', '#aaaaaa', 18); Sound.play('error', 0.5); }
      } else if (c.pressed('taunt')) {
        this.setState('taunt'); S.crowdReact(this, 'taunt');
        const sp = talkVs(this.key, o.key);
        if (sp && S.time.now > (this._spT || 0)) { this._spT = S.time.now + 15000; Announcer.line(sp.key, { vol: 1.15, deep: true }); S.hud.popup(this.side, '"' + sp.text + '"', '#ffffff', 16); }
      }
      this.x += this.vx * dt; this.z += this.vz * dt; this.clamp();
    } else if (st === 'punch' && this.weapon) {
      S.rules.swing(this, o);
      if (this.t > 0.42) { this._thrown = false; this.setState('idle'); }
    } else if (st === 'punch' && this._thrown) {
      if (this.t > 0.3) { this._thrown = false; this.setState('idle'); }
    } else if (st === 'rummage') {
      this.pose = 'hurt'; S.rules.updateRummage(this, dt);
    } else if (st === 'climb') {
      S.rules.updateClimb(this, dt);
    } else if (st === 'punch') {
      const T = [0.27, 0.27, 0.42][this.combo - 1];
      if (this.t > 0.07 && this.t < 0.16) S.tryHit(this, o, { dmg: [4, 5, 9][this.combo - 1], range: 1.05, kind: this.combo === 3 ? 'upper' : 'punch' });
      if (this.t > 0.12 && this.combo < 3 && c.peek('punch') && this.t > 0.16) { c.pressed('punch'); this.setState('punch', { combo: this.combo + 1 }); }
      else if (this.t > T) this.setState('idle');
    } else if (st === 'kick') {
      if (this.t > 0.14 && this.t < 0.28) S.tryHit(this, o, { dmg: 9, range: 1.25, kind: 'kick' });
      if (this.t > 0.48) this.setState('idle');
    } else if (st === 'whiff') {
      if (this.t > 0.3) this.setState('idle');
    } else if (st === 'taunt') {
      this.sp = Math.min(100, this.sp + dt * 14);
      if (this.t > 1.25) this.setState('idle');
    } else if (st === 'run') {
      const d = c.dir(), RUN = 5.6 * this.ch.speed;
      this.face = this.runDir; this.x += this.runDir * RUN * dt; this.z += d.z * 1.4 * dt;
      if (d.x && Math.sign(d.x) !== this.runDir && this.t > 0.15) { this.setState('idle'); return; }
      if ((this.runDir > 0 && this.x >= RING.x1) || (this.runDir < 0 && this.x <= RING.x0)) {
        this.clamp(); S.ropeBounce(this); this.runDir *= -1; this.bounces++; this.t = 0.05;
        if (this.bounces > 2) { this.setState('idle'); return; }
      }
      this.clamp();
      if (c.pressed('punch')) { this.setState('clothes'); return; }
      if (c.pressed('kick')) { S.moves.dropkick(this, o); return; }
      if (o.canAct() || o.state === 'hurt' || o.state === 'stunned' || o.state === 'whipped') {
        if (this.dx() > 0 && this.dx() < 0.75 && Math.abs(o.z - this.z) < 0.5) { S.moves.tackle(this, o); return; }
      }
    } else if (st === 'clothes') {
      const RUN = 5.0 * this.ch.speed; this.x += this.face * RUN * dt * Math.max(0, 1 - this.t * 1.6); this.clamp();
      if (this.t < 0.3) S.tryHit(this, o, { dmg: 12, range: 1.15, kind: 'clothes', down: true });
      if (this.t > 0.55) this.setState('idle');
    } else if (st === 'hurt') {
      this.x += this.vx * dt; this.z += this.vz * dt; this.vx *= Math.pow(0.02, dt); this.vz *= Math.pow(0.02, dt); this.clamp();
      if (this.t > (this.hurtT || 0.32)) this.setState(this.stunPending ? 'stunned' : 'idle', this.stunPending ? { stunT: 2.2 } : {}), this.stunPending = false;
    } else if (st === 'down') {
      this.x += this.vx * dt; this.vx *= Math.pow(0.01, dt); this.clamp();
      this.downT -= dt;
      if (c.anyPressed && c.human) { if (c.anyPressed()) this.downT -= 0.12; }
      if (this.downT <= 0) { this.setState('getup'); this.inv = 0.6; }
    } else if (st === 'getup') {
      if (this.t > 0.55) { if (this.stunPending) { this.stunPending = false; this.setState('stunned', { stunT: 2.3 }); S.hud.popup(this.side, '¡MAREADO!', CSS.yellow, 24); } else this.setState('idle'); }
    } else if (st === 'stunned') {
      this.stunT -= dt; if (this.stunT <= 0) this.setState('idle');
    } else if (st === 'whipped') {
      const RUN = 6.2; this.x += this.runDir * RUN * dt; this.face = this.runDir;
      if ((this.runDir > 0 && this.x >= RING.x1) || (this.runDir < 0 && this.x <= RING.x0)) {
        this.clamp();
        if (S.rules.cage && this.bounces === 0) { S.rules.cageSlam(this); return this.anim(dt); }
        S.ropeBounce(this); this.runDir *= -1; this.bounces++;
        if (this.bounces > 1) { this.setState('idle'); this.inv = 0.2; }
      }
      // choque con el atacante si nadie hace nada
      if (this.bounces === 1 && o.canAct() && Math.abs(o.x - this.x) < 0.5 && Math.abs(o.z - this.z) < 0.5) {
        S.moves.collide(this, o);
      }
    } else if (st === 'top') {
      this.y = 1.45; this.facingOpp();
      if (c.pressed('punch') || c.pressed('kick') || c.pressed('special')) S.moves.dive(this, o);
      else if (c.pressed('grab') || this.t > 6) { this.y = 0; this.setState('idle'); this.x -= Math.sign(this.x) * 0.3; }
    } else if (st === 'pinned') {
      // la lógica de la cuenta está en MatchScene
    }
    this.anim(dt);
  }

  // --------------------------------------------------------------- pose visual
  anim(dt) {
    const st = this.state;
    if (st === 'seq' || st === 'seqd') return;
    this.walkPh += dt * (st === 'run' || st === 'whipped' ? 16 : 10);
    if (st === 'enter' && !this.entering && this.walkPh > 1e6) this.walkPh = 0;
    let lean = 0, y = (st === 'top') ? this.y : 0, rot = 0, pose = 'idle', sx = 1, sy = 1;
    switch (st) {
      case 'idle': sy = 1 + Math.sin(this.scene.time.now / 260 + this.side) * 0.012; break;
      case 'walk': pose = 'walk'; y = Math.abs(Math.sin(this.walkPh)) * 0.04; lean = Math.sin(this.walkPh) * 0.03; break;
      case 'run': case 'whipped': pose = 'walk'; lean = 0.22; y = Math.abs(Math.sin(this.walkPh)) * 0.07; break;
      case 'punch': pose = 'punch'; lean = this.t < 0.13 ? 0.2 : 0.08; if (this.combo === 3) { lean = -0.1 + Math.min(this.t * 2, 0.35); y = Math.sin(Math.min(1, this.t / 0.3) * Math.PI) * 0.12; } break;
      case 'kick': pose = 'kick'; lean = this.t < 0.3 ? -0.2 : -0.06; break;
      case 'clothes': pose = 'wide'; lean = 0.28; break;
      case 'whiff': pose = 'wide'; lean = 0.15; break;
      case 'taunt': pose = 'wide'; y = Math.abs(Math.sin(this.t * 7)) * 0.18; sx = 1 + Math.sin(this.t * 14) * 0.03; break;
      case 'hurt': pose = 'hurt'; lean = -0.28 * Math.max(0, 1 - this.t * 2.5); break;
      case 'down': pose = 'hurt'; rot = -this.face * Math.PI / 2; y = 0; break;
      case 'getup': { const k = Math.min(1, this.t / 0.5); pose = 'hurt'; rot = -this.face * Math.PI / 2 * (1 - k * k); break; }
      case 'stunned': pose = 'hurt'; rot = Math.sin(this.t * 4.5) * 0.12; break;
      case 'top': pose = 'wide'; break;
      case 'ko': pose = 'hurt'; rot = -this.face * Math.PI / 2; break;
      case 'celebrate': pose = 'wide'; y = Math.abs(Math.sin(this.t * 5)) * 0.25; break;
      case 'grapple': pose = 'wide'; lean = 0.17; break;
      case 'grappled': pose = 'hurt'; lean = 0.12; break;
      case 'pinned': pose = 'hurt'; rot = -this.face * Math.PI / 2; break;
      case 'pinning': pose = 'wide'; rot = this.pinRot || 0; y = 0.18; break;
      case 'climb': pose = 'climb'; y = this.y; break;
      case 'enter': pose = this.entering ? 'walk' : 'idle'; y = this.entering ? Math.abs(Math.sin(this.walkPh)) * 0.04 : 0; break;
    }
    const k = Math.min(1, dt * 18);
    this.lean += (lean - this.lean) * k;
    this.rot = (st === 'down' || st === 'getup' || st === 'ko' || st === 'pinned' || st === 'pinning') ? rot : this.rot + (rot - this.rot) * k;
    this.y = (st === 'top' || st === 'climb') ? this.y : y; this.pose = pose; this.sx = sx; this.sy = sy;
  }
}
