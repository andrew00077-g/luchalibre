// =====================================================================
//  ESCENA DE LA LUCHA
// =====================================================================
const CHAR_H = 2.15;   // altura visual de los luchadores (m)

class MatchScene extends Phaser.Scene {
  constructor() { super('Match'); }
  init(data) {
    this.cfg = Object.assign({ p1: 'condor', p2: 'capataz', arena: 'mina', cpu1: false, cpu2: true, diff: 0.5, story: null, twoP: false }, data);
    this._leaving = false;
  }
  diffOf(f) { return f.ctrl.human ? 0.5 : this.cfg.diff; }

  create() {
    const C = this.cfg, A = ARENAS[C.arena];
    this._cz = this._cx = this._cy = null;
    this._skipping = false; this.introObjs = []; this._lastCrowd = 0; this.hitstop = 0;
    this.phase = 'intro'; this.climbG = null; this.ghosts = []; this.ghostI = 0; this.seqs = []; this.grap = null; this.pinS = null; this.hitstop = 0; this.slow = 1; this.slowT = 0; this.time0 = 0; this.paused = false;
    this.cameras.main.fadeIn(600);
    // ---- capas del escenario 3D
    this.farImg = this.add.image(0, 0, C.arena + '_far').setOrigin(0).setDepth(LAYER.far).setTint(A.crowdTint || 0xa9adc4);   // público más oscuro = profundidad
    if (this.farImg.preFX) this.farImg.preFX.addBlur(0, 0.6, 0.6, 0.7);   // desenfoque sutil (profundidad de campo)
    this.ringImg = this.add.image(0, 0, C.arena + '_ring').setOrigin(0).setDepth(LAYER.ring);
    this.add.image(0, 0, C.arena + '_front').setOrigin(0).setDepth(LAYER.front);
    this.addLights(A);
    this.dim = this.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0).setDepth(-4.5);
    // brillo de luces del público que parpadean
    this.flashes = this.add.particles(0, 0, 'flare', { x: { min: 0, max: W }, y: { min: 0, max: 300 }, lifespan: 140, scale: { start: 0.18, end: 0 }, quantity: 1, frequency: 70, blendMode: 'ADD', alpha: { start: 0.9, end: 0 } }).setDepth(-9);
    // ---- controles
    this.touch = {};
    const t2 = C.twoP;
    const ctrl1 = C.cpu1 ? new AICtrl() : new KeyCtrl(this, t2 ? KEYMAP_P1 : KEYMAP_1P, this.touch);
    const ctrl2 = C.cpu2 ? new AICtrl() : new KeyCtrl(this, t2 ? KEYMAP_P2 : KEYMAP_1P, t2 ? null : this.touch);
    this.f1 = new Fighter(this, C.p1, 0, ctrl1); this.f2 = new Fighter(this, C.p2, 1, ctrl2);
    const defSkin = (k) => k === 'condor' ? (Save.data.condorSkin || 'condor') : k;
    this.f1.skin = C.skin1 || defSkin(C.p1); this.f2.skin = C.skin2 || defSkin(C.p2);
    if (C.p1 === C.p2 && this.f1.skin === this.f2.skin && CHARS[C.p1].skins) this.f2.skin = CHARS[C.p1].skins.find(s => s !== this.f1.skin);
    if (C.story != null && C.p2 === 'general') { this.f2.maxHp = this.f2.hp = 135; }
    this.brains = [];
    if (C.cpu1) this.brains.push(new AIBrain(this.f1, C.diff));
    if (C.cpu2) this.brains.push(new AIBrain(this.f2, C.diff));
    this.F = [this.f1, this.f2];
    for (const f of this.F) this.makeView(f, A.tint);
    this.ropes = new Ropes(this);
    this.ref = new Referee(this); this.ref.view.setTint(A.tint);
    this.rules = new Rules(this, C.mode || 'normal'); this.howWon = null; this.roundWins = [0, 0]; this.round = 1; this.clock = ROUND_TIME; this._warned = false;
    this.moves = new Moves(this);
    // ---- efectos
    this.fxSpark = this.add.particles(0, 0, 'spark', { lifespan: 380, speed: { min: 120, max: 420 }, scale: { start: 0.9, end: 0 }, blendMode: 'ADD', emitting: false }).setDepth(700);
    this.fxStar = this.add.particles(0, 0, 'star', { lifespan: 320, speed: { min: 60, max: 200 }, scale: { start: 0.55, end: 0 }, rotate: { min: 0, max: 360 }, blendMode: 'ADD', emitting: false }).setDepth(701);
    this.fxDust = this.add.particles(0, 0, 'smoke', { lifespan: 650, speed: { min: 40, max: 160 }, angle: { min: 180, max: 360 }, scale: { start: 0.35, end: 1.1 }, alpha: { start: 0.45, end: 0 }, tint: 0xd8d2c8, emitting: false }).setDepth(590);
    this.fxPyro = this.add.particles(0, 0, 'spark', { lifespan: 1300, speed: { min: 60, max: 220 }, angle: { min: 250, max: 290 }, gravityY: 260, scale: { start: 0.7, end: 0 }, tint: [0xffe08a, 0xffb347, 0xffffff], blendMode: 'ADD', emitting: false }).setDepth(-7);
    this.fxConf = this.add.particles(0, 0, 'confetti', { lifespan: 3200, speedX: { min: -140, max: 140 }, speedY: { min: 80, max: 240 }, rotate: { min: 0, max: 360 }, tint: [BOL.red, BOL.yellow, BOL.green, 0xffffff], emitting: false }).setDepth(650);
    this.fxZap = this.add.particles(0, 0, 'spark', { lifespan: 300, speed: { min: 80, max: 300 }, scale: { start: 1.1, end: 0 }, tint: [0x7df9ff, 0xffffff, 0x4aa8ff], blendMode: 'ADD', emitting: false }).setDepth(701);
    this.fxTrail = [];
    // ---- HUD
    this.scene.launch('HUD', { match: this });
    this.hud = this.scene.get('HUD');
    this.input.keyboard.on('keydown-P', () => this.togglePause());
    this.input.keyboard.on('keydown-ESC', () => { if (this.phase === 'intro') this.skipIntro(); else this.togglePause(); });
    this.input.keyboard.on('keydown-ENTER', () => { if (this.phase === 'intro') this.skipIntro(); });
    this.events.once('shutdown', () => { this.scene.stop('HUD'); Sound.hush(); Sound.crowdStop(); });
    Sound.crowdStart(0.45 * A.crowd);
    this.rules.setup();
    this.titantron = this.computeTitantron();
    this.startIntro();
  }

  // ---- focos volumétricos (ADD) sobre el ring y viñeteado de los bordes
  addLights(A) {
    const warm = A.beam || 0xffd9a0;
    this.beams = [];
    for (const [x, ang, al] of [[260, -0.42, 0.16], [640, 0, 0.13], [1020, 0.42, 0.16]]) {
      const b = this.add.image(x, -30, 'beam').setOrigin(0.5, 0).setRotation(ang).setBlendMode('ADD').setTint(warm).setAlpha(al).setDepth(LAYER.light);
      b.baseRot = ang; this.beams.push(b);
    }
    this.add.image(W / 2, H / 2, 'vignette').setDepth(LAYER.vignette);
  }
  impact(x, y, heavy) {
    const s = this.add.image(x, y, 'impact').setDepth(LAYER.front + 1).setBlendMode('ADD').setScale(heavy ? 0.9 : 0.55).setRotation(Math.random() * 0.6 - 0.3);
    this.tweens.add({ targets: s, scale: s.scale * 1.6, alpha: 0, duration: heavy ? 220 : 150, onComplete: () => s.destroy() });
  }
  drawClimbMeter() {
    const g = this.climbG || (this.climbG = this.add.graphics().setDepth(720)); g.clear();
    for (const c of this.F) {
      if (c.state !== 'climb') continue;
      const P = proj(c.x, c.base + c.y + 2.4, c.z);
      g.fillStyle(0x000000, 0.7); g.fillRect(P.x - 62, P.y - 9, 124, 18);
      g.fillStyle(BOL.yellow, 1); g.fillRect(P.x - 59, P.y - 6, 118 * c.climbK, 12);
    }
  }
  makeView(f, tint) {
    const ch = f.ch;
    const shadow = this.add.image(0, 0, 'shadow').setDepth(LAYER.shadow);
    const root = new RigView(this, f.key, { skin: f.skin });
    root.setTint(tint); f.baseTint = tint; f._flashOn = false;
    f.view = { root, shadow };
  }
  drawFighter(f) {
    const v = f.view, ch = f.ch;
    const P = proj(f.x, f.base + f.y, f.z), ppm = pxPerM(f.x, f.z, f.base);
    const h = ppm * CHAR_H;
    const s = charScale(f.key, h);
    const rt = v.root;
    // cuadro de animación según el estado
    const A = spriteFrame(f, this.time.now);
    // cuadros "en el suelo" (dibujados acostados): sin rotar, apoyados en la lona
    const lying = LYING_ANIMS.includes(A.anim) && !!rt.S.anims[A.anim];
    const r = lying ? 0 : f.rot + f.face * f.lean;
    const ly = lying ? 0 : Math.abs(Math.sin(f.rot));
    const cx = P.x, cy = P.y - h * (0.5 - 0.4 * ly);
    const fx = lying ? P.x : cx - 0.5 * Math.sin(r) * h, fy = lying ? P.y + 4 : cy + 0.5 * Math.cos(r) * h;
    const fdir = lying && A.anim !== 'getup' ? -f.face : f.face;
    rt.bob = A.bob || 0; rt.sq = A.sq || 1; rt.tilt = A.tilt || 0;
    // objeto en la mano (armas de Reglas Extremas, barril / tolete / radio en los remates)
    const pr = f.propShow || (f.weapon ? f.weapon.type : null);
    rt.setProp(pr, f.propShow ? (f.propOpts || {}) : (f.weapon && f.weapon.type === 'barrel' ? { over: true } : {}));
    rt.setAnim(A.anim, A.k || 0, !!A.prog);
    rt.setPosition(Math.round(fx), Math.round(fy)).setRotation(r).setScale(s * fdir, s).setAlpha(f.alpha);   // escala fija: nunca se estira ni encoge
    f.flashFill = Math.max(0, (f.flashFill || 0) - (this._dt || 0.016));
    const fl = f.flashFill > 0 ? 2 : f.flash > 0 ? 1 : 0;
    if (fl !== f._flashOn) { f._flashOn = fl; if (fl === 2) rt.setTintFill(0xfff0c0); else { rt.clearTint(); rt.setTint(fl ? 0xffd0d0 : f.baseTint); } }
    const outside = f.outside;
    rt.setDepth(outside ? LAYER.ringOut : ySort(f.x, f.z, (f.state === 'pinning' || f.state === 'seq' ? 0.3 : 0) + (f.state === 'top' ? 0.5 : 0)));
    const G = proj(f.x, f.base, f.z);
    const sh = 1 / (1 + (f.y + (f.state === 'top' ? 0 : 0)) * 0.9);
    v.shadow.setPosition(Math.round(G.x), Math.round(G.y + 2)).setDisplaySize(ppm * (0.85 + 1.4 * (lying ? 1 : ly)) * (0.55 + 0.45 * sh), ppm * 0.3 * (0.55 + 0.45 * sh)).setAlpha(sh).setVisible(f.base >= MAT_Y - 0.01 || f.base < 0.5).setDepth(outside ? LAYER.ringOut - 0.5 : LAYER.shadow);
  }
  // ---- pantalla gigante (proyección de su rectángulo)
  computeTitantron() {
    const c = [proj(-8.0, 8.9, -17.7), proj(5.0, 8.9, -17.7), proj(5.0, 3.7, -17.7), proj(-8.0, 3.7, -17.7)];
    return { x: c[0].x, y: c[0].y, w: c[1].x - c[0].x, h: c[3].y - c[0].y };
  }

  // =================================================================== intro
  startIntro() {
    const C = this.cfg;
    for (const f of this.F) { f.setState('enter'); f.alpha = 0; f.outside = true; f.base = STAGE.y; f.x = STAGE.x; f.z = STAGE.z - 1.2; }
    this.tweens.add({ targets: this.dim, fillAlpha: 0.55, duration: 600 });
    const first = C.twoP ? this.f1 : this.f2, second = C.twoP ? this.f2 : this.f1;   // 2 jugadores: J1 y luego J2
    this.entrance(first, () => this.entrance(second, () => this.faceOff()));
  }
  entrance(f, done) {
    if (this.phase !== 'intro') return;
    const ch = f.ch, tt = this.titantron;
    Sound.playMusic(ch.theme, { vol: 0.9, restart: true });
    // pantalla gigante con el luchador
    const g = this.add.graphics().setDepth(-8); g.fillStyle(0x000000, 0.75); g.fillRect(tt.x, tt.y, tt.w, tt.h);
    const pic = this.add.image(tt.x + tt.w / 2, tt.y + tt.h * 0.42, 'face_' + (f.skin === 'condor_b' ? 'condor_b' : f.key)).setDisplaySize(tt.h * 0.68, tt.h * 0.68).setDepth(-8).setBlendMode('ADD');
    const nm = UI.text(this, tt.x + tt.w / 2, tt.y + tt.h * 0.88, ch.name, Math.max(12, Math.round(tt.h * 0.12)), ch.hero ? CSS.gold : '#ff6b6b').setOrigin(0.5).setDepth(-8);
    this.tweens.add({ targets: [pic], alpha: { from: 0.4, to: 1 }, yoyo: true, repeat: -1, duration: 260 });
    this.introObjs = (this.introObjs || []).concat([g, pic, nm]);
    // nombre grande en pantalla
    this.hud.bigName(f);
    const isHero = f.side === 0;
    Sound.play(ch.hero ? 'cheer' : 'boo', 0.8); Sound.crowdLevel(0.7);
    this.time.delayedCall(350, () => { if (this.phase === 'intro' && !this._skipping) Announcer.intro(f.key); });
    // pirotecnia
    this.time.delayedCall(200, () => this.pyro());
    // caminata: escenario -> rampa -> ring
    const pts = [[STAGE.x, STAGE.y, STAGE.z - 1.2], [STAGE.x, STAGE.y, STAGE.z], [STAGE.x, 0.05, STAGE.rampEndZ], [-3.85, 0, -3.7]];
    f.alpha = 1; f.entering = true;
    const legs = []; let tot = 0;
    for (let i = 1; i < pts.length; i++) { const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); legs.push(L); tot += L; }
    const walkDur = tot / 2.6 * 1000;
    this.introTween = this.tweens.addCounter({
      from: 0, to: tot, duration: walkDur, delay: 900,
      onStart: () => { f.face = 1; },
      onUpdate: (tw) => {
        let d = tw.getValue(), i = 0; while (i < legs.length - 1 && d > legs[i]) { d -= legs[i]; i++; }
        const k = Math.min(1, d / legs[i]), a = pts[i], b = pts[i + 1];
        f.x = lerp(a[0], b[0], k); f.base = lerp(a[1], b[1], k); f.z = lerp(a[2], b[2], k);
        f.face = (b[0] - a[0]) < -0.01 ? -1 : 1;
      },
      onComplete: () => {
        // salto al ring
        const sx = f.x, sz = f.z, tx = f.side === 0 ? -1.6 : 1.6, tz = 0.25;
        f.entering = false; Sound.play('whoosh');
        this.tweens.addCounter({ from: 0, to: 1, duration: 700, onUpdate: (tw) => {
          const k = tw.getValue(); f.x = lerp(sx, -2.4, k); f.z = lerp(sz, -1.6, k); f.base = lerp(0, MAT_Y, Math.min(1, k * 1.6)); f.y = ease.arc(k) * 0.5; f.pose = 'jump';
          if (k > 0.55) f.outside = false;
        }, onComplete: () => {
          f.base = MAT_Y; f.y = 0; f.outside = false; Sound.play('rope', 0.6);
          this.tweens.addCounter({ from: 0, to: 1, duration: 650, onUpdate: (tw) => { const k = tw.getValue(); f.x = lerp(-2.4, tx, k); f.z = lerp(-1.6, tz, k); f.entering = true; f.face = tx > -2.4 ? 1 : -1; },
            onComplete: () => { f.entering = false; f.face = f.side === 0 ? 1 : -1; f.setState('taunt'); f.state = 'enter'; f.pose = 'wide'; this.time.delayedCall(500 + Math.min(7000, Announcer.busyLeft()), () => { [g, pic, nm].forEach(o => o.destroy()); done(); }); } });
        } });
      }
    });
  }
  pyro() {
    for (const p of [STAGE.pyroL, STAGE.pyroR]) {
      const s = proj(p[0], p[1], p[2]);
      this.fxPyro.explode(60, s.x, s.y);
      const fl = this.add.image(s.x, s.y - 20, 'flare').setScale(0.8).setBlendMode('ADD').setDepth(-7).setTint(0xffd080);
      this.tweens.add({ targets: fl, alpha: 0, scale: 1.3, duration: 600 }); this.time.delayedCall(650, () => fl.destroy());
    }
    Sound.play('boom', 0.55);
    this.cameras.main.flash(120, 255, 220, 160, true);
  }
  faceOff() {
    if (this.phase !== 'intro') return;
    Sound.musicVol(0.25); this.hud.clearBig();
    this.hud.trashTalk(() => this.bellStart());
  }
  skipIntro() {
    if (this.phase !== 'intro' || this._skipping) return; this._skipping = true;
    if (this.hud.endTalk) this.hud.endTalk(); Announcer.stop();
    this.tweens.killAll(); (this.introObjs || []).forEach(o => o.destroy()); this.hud.clearBig();
    for (const f of this.F) { f.alpha = 1; f.outside = false; f.base = MAT_Y; f.y = 0; f.x = f.side === 0 ? -1.6 : 1.6; f.z = 0.25; f.entering = false; f.face = f.side === 0 ? 1 : -1; f.state = 'enter'; }
    this.bellStart();
  }
  bellStart() {
    if (this.phase !== 'intro') return;
    this.phase = 'ready';
    (this.introObjs || []).forEach(o => o.destroy());
    this.tweens.add({ targets: this.dim, fillAlpha: 0, duration: 500 });
    Sound.stopMusic(0.8);
    if ((this.cfg.mode || 'normal') !== 'normal') Announcer.mode(this.cfg.mode);
    this.hud.vs(() => {
      Sound.play('bell3'); Announcer.round(1);
      Sound.playMusic(MIX.track, { vol: 1 });   // música de fondo principal en bucle Sound.crowdLevel(0.5 * ARENAS[this.cfg.arena].crowd);
      for (const f of this.F) f.setState('idle');
      this.phase = 'fight';
    });
  }

  // =================================================================== bucle
  // ---- cámara cercana de transmisión ("hard cam"): plano abierto en las entradas, cerrado en la lucha
  updateCam(dt) {
    const cam = this.cameras.main, close = this.phase !== 'intro';
    const zT = UI_ZOOM * (close ? HARDCAM.zoom : 1);
    let cx = W / 2, cy = H / 2;
    if (close) {
      const a = proj(this.f1.x, MAT_Y, this.f1.z), b = proj(this.f2.x, MAT_Y, this.f2.z);
      cx = W / 2 + ((a.x + b.x) / 2 - W / 2) * HARDCAM.follow; cy = HARDCAM.cy + (((a.y + b.y) / 2) - 470) * 0.25;
      const vw = W / HARDCAM.zoom / 2, vh = H / HARDCAM.zoom / 2;   // no salir del escenario dibujado
      cx = Phaser.Math.Clamp(cx, vw, W - vw); cy = Phaser.Math.Clamp(cy, vh, H - vh);
    }
    const k = Math.min(1, dt * (close ? 2.2 : 4));
    this._cz = this._cz == null ? cam.zoom : this._cz + (zT - this._cz) * k;
    this._cx = this._cx == null ? W / 2 : this._cx + (cx - this._cx) * k; this._cy = this._cy == null ? H / 2 : this._cy + (cy - this._cy) * k;
    cam.setZoom(this._cz).centerOn(this._cx, this._cy);
  }
  update(time, delta) {
    if (this.paused) return;
    let dt = Math.min(delta, 50) / 1000;
    this.updateCam(dt);
    if (this.ropes) this.ropes.update(dt);
    if (this.slowT > 0) { this.slowT -= dt; if (this.slowT <= 0) this.slow = 1; }
    const sdt = dt * this.slow; this._dt = sdt;
    for (const f of this.F) if (f.ctrl.update) f.ctrl.update(dt);
    if (this.phase === 'fight') {
      this.time0 += dt;
      if (!this.pinS && this.hitstop <= 0) {   // el reloj se congela durante la cuenta de tres
        this.clock = Math.max(0, this.clock - dt);
        if (!this._warned && this.clock <= 10) { this._warned = true; Announcer.last10(); this.hud.clockWarn(); Sound.crowdLevel(0.75); }
        if (this.clock <= 0) { this.timeUp(); return; }
      }
      for (const b of this.brains) b.update(sdt);
      if (this.beams) { const tt = this.time.now / 1000; this.beams.forEach((b, i) => b.setRotation(b.baseRot + Math.sin(tt * 0.5 + i * 2) * 0.06)); }
      if (this.hitstop > 0) { this.hitstop -= dt; }
      else {
        this.moves.updateGrapple(sdt);
        for (const f of this.F) f.update(sdt);
        this.updateSeqs(sdt);
        this.separate();
        this.updatePin(sdt);
        this.rules.update(sdt);
      }
    } else if (this.phase === 'end' || this.phase === 'roundEnd') {
      for (const f of this.F) { f.t += dt; f.anim(dt); }
      this.updateSeqs(sdt);
    } else {
      for (const f of this.F) { f.t += dt; if (f.state === 'enter') { f.walkPh += dt * 10; f.anim(dt); if (!f.entering) f.pose = f.pose === 'jump' ? 'jump' : f.pose; } }
    }
    for (const f of this.F) { f.dispHp += (f.hp - f.dispHp) * Math.min(1, dt * 2.5); this.drawFighter(f); }
    if (this.ref) this.ref.update(this.phase === 'fight' ? (this._dt || dt) : dt);
    if (this.rules.cage) this.drawClimbMeter();
    for (const tr of this.fxTrail) { tr.life -= dt; tr.img.setAlpha(Math.max(0, tr.life * 2.5)); if (tr.life <= 0) tr.img.destroy(); }
    this.fxTrail = this.fxTrail.filter(t => t.life > 0);
  }
  separate() {
    const a = this.f1, b = this.f2;
    const standing = (f) => ['idle', 'walk', 'run', 'punch', 'kick', 'hurt', 'stunned', 'taunt', 'whiff', 'clothes', 'getup'].includes(f.state);
    if (!standing(a) || !standing(b)) return;
    const dx = b.x - a.x, dz = (b.z - a.z) * 1.6, d = Math.hypot(dx, dz);
    if (d < 0.6 && d > 0.0001) { const push = (0.6 - d) / 2, nx = dx / d; a.x -= nx * push; b.x += nx * push; a.clamp(); b.clamp(); }
    else if (d <= 0.0001) { a.x -= 0.3; b.x += 0.3; }
  }

  // ---- secuencias
  runSeq(a, d, dur, step, end) {
    const s = { a, d, t: 0, dur, step, end, flags: {}, once(n, c) { if (c && !this.flags[n]) { this.flags[n] = true; return true; } return false; } };
    if (a) { a.setState('seq'); a.vx = a.vz = 0; }
    if (d) { d.setState('seqd'); d.vx = d.vz = 0; }
    if (this.grap && (this.grap.a === a || this.grap.d === a)) this.grap = null;
    this.seqs.push(s); return s;
  }
  updateSeqs(dt) {
    for (const s of this.seqs.slice()) {
      if (s.dead) continue;
      s.t += dt; const k = Math.min(1, s.t / s.dur);
      s.step(k, s);
      if (k >= 1) { s.dead = true; this.seqs.splice(this.seqs.indexOf(s), 1); s.end && s.end(); }
    }
  }

  // =================================================================== combate
  grabbable(o) { return ['idle', 'walk', 'hurt', 'stunned', 'taunt', 'whiff', 'getup'].includes(o.state) && o.inv <= 0.0 || (o.state === 'stunned'); }
  hittable(d) { return !['seq', 'seqd', 'getup', 'enter', 'pinned', 'pinning'].includes(d.state) && d.inv <= 0 && !(d.state === 'down'); }
  tryHit(a, d, o) {
    if (a.hits.has(d)) return;
    const dx = (d.x - a.x) * a.face, dz = Math.abs(d.z - a.z);
    if (dx < -0.15 || dx > o.range || dz > 0.55) return;
    if (d.state === 'top') { a.hits.add(d); d.y = 0; this.damage(a, d, 8, { kind: 'punch', down: true, name: '¡LO BAJÓ DEL ESQUINERO!' }); return; }
    if (d.state === 'climb') { a.hits.add(d); this.rules.pullDown(a, d); return; }
    if (!this.hittable(d)) return;
    a.hits.add(d);
    const opts = { kind: o.kind };
    if (o.kind === 'weapon') { Object.assign(opts, this.rules.onWeaponHit(a, d)); this.damage(a, d, o.dmg, opts); return; }
    if (o.down || d.state === 'whipped' || d.state === 'run' || (o.kind === 'upper' && Math.random() < (d.hp / d.maxHp < 0.5 ? 0.6 : 0.3))) { opts.down = true; opts.heavy = o.kind !== 'punch'; }
    if (d.state === 'whipped') opts.name = o.kind === 'kick' ? 'BIG BOOT' : 'LARIAT';
    if (d.state === 'whipped' && a.ctrl.peek && false) { }
    this.damage(a, d, o.dmg, opts);
  }
  applyHp(f, n) { f.hp = Math.max(0, f.hp - n); }
  damage(a, d, dmg, o = {}) {
    if (!a || !d) return;
    let n = dmg * (a.ch.power || 1) * 0.58;
    if (o.kind === 'finisher') d.lastFinisherAt = this.time0;
    if (o.down || o.kind === 'slam' || o.kind === 'finisher') this.rules.onSlam(a, d, o);
    if (o.groundHit) n *= 0.9;
    n = Math.round(n * (0.9 + Math.random() * 0.2));
    this.applyHp(d, n);
    a.sp = Math.min(100, a.sp + n * 1.35); d.sp = Math.min(100, d.sp + n * 0.45);
    a.stats.dmg += n; a.stats.moves++;
    // efectos
    const P = proj(d.x, d.base + (o.groundHit || d.isDown() ? 0.25 : 1.35), d.z);
    const heavy = o.heavy || o.kind === 'finisher';
    d.flash = 0.05; if (heavy) d.flashFill = 0.034;   // destello blanco/dorado de 2 cuadros
    this.hitstop = heavy ? 0.07 : 0.045;   // 3-4 cuadros de pausa de impacto
    if (o.kind === 'zap') { this.fxZap.explode(20, P.x, P.y); if (!o.quiet) Sound.play('zap'); }
    else { this.fxStar.explode(heavy ? 10 : 5, P.x, P.y); this.fxSpark.explode(heavy ? 16 : 7, P.x, P.y); }
    if (o.kind === 'slam' || o.kind === 'finisher') { this.slamFx(d.x, d.z, o.kind === 'finisher' ? 1.6 : 1); }
    else if (o.kind === 'weapon') { }
    else if (!o.quiet) { Sound.play(o.kind === 'kick' || o.kind === 'knee' || o.kind === 'clothes' ? 'kick' : 'punch', heavy ? 1 : 0.85); }
    if (heavy) this.cameras.main.shake(200, 0.008); else this.cameras.main.shake(70, 0.0025);
    this.impact(P.x, P.y, heavy);
    if (o.name) this.hud.popup(a.side, o.name, o.kind === 'finisher' ? CSS.yellow : '#ffffff', o.kind === 'finisher' ? 40 : 30);
    if (o.kind === 'finisher' || (heavy && Math.random() < 0.3)) Announcer.react(o.kind === 'finisher' ? 'finisher' : o.kind === 'weapon' ? 'weapon' : o.name === 'SUPLEX' ? 'suplex' : 'big');
    this.hud.dmg(d, n, P);
    this.crowdReact(a, heavy ? 'big' : 'hit');
    if (o.keep) return;
    if (o.groundHit && d.state === 'down') { d.downT = Math.max(d.downT, 0.6); return; }
    // reacción
    if (o.down) { if (!o.noKnock) this.knockDown(d, null, a.face * 1.6); }
    else { d.vx = a.face * (o.kind === 'kick' ? 2.6 : 1.4); d.vz = 0; d.face = -a.face; d.setState('hurt', { hurtT: o.kind === 'kick' ? 0.42 : 0.3 }); }
    if (d.hp / d.maxHp < 0.3 && heavy && Math.random() < 0.45) d.stunPending = true;
    if (d.ch.cholita) this.cholitaHurt(d, heavy);
  }
  // las cholitas se quejan al bajar del 60 % y del 25 % de vida, o a veces con un golpe fuerte (con espera entre frases)
  cholitaHurt(d, heavy) {
    if (d.hp <= 0) return;
    const r = d.hp / d.maxHp, now = this.time0;
    d._hurtMarks = d._hurtMarks || {};
    let mark = null; for (const m of [0.6, 0.25]) if (r <= m && !d._hurtMarks[m]) { d._hurtMarks[m] = true; mark = m; }
    if (!mark && !(heavy && Math.random() < 0.35)) return;
    if (now < (d._hurtCd || 0) || Announcer.annSpeaking()) return;
    const pool = CHOLITA_HURT.filter(h => h.key !== d._lastHurt && Sound.buffers[h.key]); if (!pool.length) return;
    const h = pool[(Math.random() * pool.length) | 0]; d._lastHurt = h.key; d._hurtCd = now + 7;
    Announcer.line(h.key, { overlap: true, vol: 1.2 }); this.hud.popup(d.side, '"' + h.text + '"', '#ffb6dd', 18);
  }
  knockDown(f, t, vx) {
    if (this.ropes) this.time.delayedCall(250, () => this.ropes.bump(f, 0.1));
    if (!f) return;
    const hpR = f.hp / f.maxHp;
    const base = t != null ? t : 1.1 + (1 - hpR) * 2.0 + Math.random() * 0.4;
    f.setState('down', { downT: this.rules.downTime(f, base), vx: vx || 0, y: 0, lean: 0 });
    f.rot = -f.face * Math.PI / 2;
    if (vx) { Sound.play('slam', 0.8); this.slamFx(f.x, f.z, 0.6); }
  }

  // ---- cuerdas
  ropeBounce(f) {
    Sound.play('rope', 0.8); this.ropes.bump(f, 0.24);
    const P = proj(f.runDir > 0 ? RING.x1 + 0.3 : RING.x0 - 0.3, MAT_Y + 1, f.z);
    this.fxDust.explode(3, P.x, P.y + 40);
  }

  // ---- cuenta de tres
  startPin(a, d) {
    const hpR = d.hp / d.maxHp;
    const fin = this.time0 - (d.lastFinisherAt ?? -99) < 7 ? 8 : 0;
    const need = d.hp <= 0 ? 999 : Math.round(4 + 22 * Math.pow(1 - hpR, 3) + fin);
    this.pinS = { a, d, t: 0, count: 0, esc: 0, need, auto: hpR > 0.5 && !fin ? (Math.random() < 0.5 ? 1 : 2) : 9 };
    this.hud.popup(a.side, '¡CUBRE!', '#ffffff', 30); Sound.crowdLevel(0.8);
    d.ctrl.clear && d.ctrl.clear();
  }
  mashEscape(f) { if (this.pinS && this.pinS.d === f && this.pinS.t > 0.25) this.pinS.esc++; }
  updatePin(dt) {
    const P = this.pinS; if (!P) return;
    const { a, d } = P;
    if (a.state !== 'pinning' || d.state !== 'pinned') { this.pinS = null; return; }
    P.t += dt;
    if (d.ctrl.human && d.ctrl.anyPressed()) P.esc++;
    this.hud.pinMeter(P);
    if (this.ref && !this.ref.ready(d)) { P.wait = (P.wait || 0) + dt; if (P.wait < 1.2) return; }
    const slapAt = 0.6 + P.count * 0.95;
    if (P.t >= slapAt) {
      P.count++;
      Sound.play('slap'); this.hud.count(P.count); Sound.crowdLevel(0.6 + P.count * 0.15);
      const G = proj(d.x, MAT_Y, d.z + 0.5); this.fxDust.explode(6, G.x, G.y);
      if (P.count >= 3) { this.pinS = null; this.hud.pinMeter(null); return this.endMatch(a, d); }
    }
    if (P.esc >= P.need || (P.count >= P.auto && P.t > slapAt - 0.4)) {
      this.pinS = null; this.hud.pinMeter(null);
      Sound.play('ooh'); Announcer.react('kickout'); this.hud.popup(d.side, P.count >= 2 ? '¡SE SALVÓ EN DOS!' : '¡SE ESCAPA!', CSS.yellow, 32);
      a.setState('hurt', { hurtT: 0.5, vx: -a.face * 1.5, rot: 0, y: 0 }); a.rot = 0;
      d.setState('down', { downT: 0.35 });
    }
  }

  // =================================================================== efectos
  slamFx(x, z, power = 1) {
    const G = proj(x, MAT_Y, z);
    this.fxDust.explode(Math.round(10 * power), G.x, G.y);
    Sound.play('slam', Math.min(1, 0.6 + power * 0.3));
    this.cameras.main.shake(200 + power * 120, 0.008 * power);
    const ring = this.add.image(G.x, G.y, 'ringwave').setDepth(-3).setScale(0.2, 0.06).setAlpha(0.8);
    this.tweens.add({ targets: ring, scaleX: 1.6 * power, scaleY: 0.45 * power, alpha: 0, duration: 450, onComplete: () => ring.destroy() });
  }
  boomFx(x, z, tint = 0xffd060) {
    const G = proj(x, MAT_Y + 0.6, z);
    const fl = this.add.image(G.x, G.y, 'flare').setScale(1).setBlendMode('ADD').setTint(tint).setDepth(702);
    this.tweens.add({ targets: fl, scale: 5, alpha: 0, duration: 600, onComplete: () => fl.destroy() });
    this.fxSpark.explode(40, G.x, G.y); this.fxConf.explode(40, G.x, G.y - 200);
    Sound.play('boom', 0.9); this.cameras.main.flash(160, 255, 255, 255);
    this.zoomPunch(G.x, G.y);
  }
  zoomPunch(x, y) {
    const cam = this.cameras.main;
    this.tweens.add({ targets: cam, zoom: 1.12, duration: 120, yoyo: true, hold: 260, ease: 'Quad.Out' });
  }
  slowmo(s, ms) { this.slow = s; this.slowT = ms / 1000; }
  dust(x, z) { const G = proj(x, MAT_Y, z); this.fxDust.explode(1, G.x, G.y); }
  trail(f) {
    if (Math.random() < 0.5) return;
    // estela: copia del cuadro actual del luchador
    const v = f.view.root;
    const img = this.add.image(v.x, v.y, v.img.texture.key).setOrigin(v.img.originX, v.img.originY).setRotation(v.rotation + v.img.rotation)
      .setScale(v.scaleX * v.img.scaleX, v.scaleY * v.img.scaleY).setDepth(v.depth - 1)
      .setTintFill([BOL.red, BOL.yellow, BOL.green][(this.time.now / 70 | 0) % 3]).setAlpha(0.5).setBlendMode('ADD');
    this.fxTrail.push({ img, life: 0.25 });
  }

  wings(f, k) {
    if (Math.random() < 0.6) return;
    const P = proj(f.x, f.base + f.y + 1.4, f.z);
    for (const s of [-1, 1]) {
      const w = this.add.image(P.x + s * 30, P.y, 'wing').setOrigin(s < 0 ? 1 : 0, 0.5).setFlipX(s < 0).setScale(0.5 + k * 0.8).setDepth(f.view.root.depth - 2).setBlendMode('ADD').setAlpha(0.8)
        .setTint([BOL.red, BOL.yellow, BOL.green][(Math.random() * 3) | 0]);
      this.tweens.add({ targets: w, alpha: 0, scale: w.scale * 1.3, duration: 350, onComplete: () => w.destroy() });
    }
  }
  bolt(x, z) {
    const G = proj(x, MAT_Y + 1.2, z);
    const g = this.add.graphics().setDepth(703);
    const drawB = (wd, col, a) => { g.lineStyle(wd, col, a); g.beginPath(); let px = G.x + Phaser.Math.Between(-40, 40); g.moveTo(px, 0); for (let y = 40; y <= G.y; y += 40) { px = G.x + Phaser.Math.Between(-30, 30); g.lineTo(px, y); } g.strokePath(); };
    drawB(10, 0x4aa8ff, 0.5); drawB(4, 0xffffff, 1);
    this.tweens.add({ targets: g, alpha: 0, duration: 280, onComplete: () => g.destroy() });
    this.cameras.main.flash(90, 160, 210, 255); Sound.play('zap'); this.fxZap.explode(30, G.x, G.y);
  }
  wave(f) {
    const S = this; const o = f.opp; let x = f.x, hit = false; const dir = f.face, z = f.z;
    const img = this.add.image(0, 0, 'ringwave').setTint(0x7df9ff).setBlendMode('ADD').setDepth(702);
    this.tweens.addCounter({ from: 0, to: 1, duration: 700, onUpdate: (tw) => {
      const k = tw.getValue(); x = f.x + dir * (0.5 + 4.5 * k);
      const P = proj(x, MAT_Y + 1.2, z); img.setPosition(P.x, P.y).setScale(0.35 + k * 0.3, 0.6 + k * 0.5).setAlpha(1 - k * 0.6).setAngle(90);
      if (!hit && Math.abs(o.x - x) < 0.4 && Math.abs(o.z - z) < 0.6 && S.hittable(o)) { hit = true; S.damage(f, o, 12, { kind: 'zap', heavy: true }); }
    }, onComplete: () => img.destroy() });
  }
  rings(f) {
    const P = proj(f.x + f.face * 0.4, MAT_Y + 1.6, f.z);
    for (let i = 0; i < 3; i++) {
      const c = this.add.circle(P.x, P.y, 20).setStrokeStyle(5, 0xffffff, 0.9).setDepth(702);
      this.tweens.add({ targets: c, radius: 170, alpha: 0, delay: i * 120, duration: 520, onComplete: () => c.destroy() });
    }
  }
  finisherIntro(a) {
    Sound.play('cheer', 1); Sound.crowdLevel(1);
    this.hud.finisher(a);
    this.cameras.main.flash(200, 255, 230, 120);
  }
  crowdReact(f, kind) {
    const now = this.time.now; if (now - (this._lastCrowd || 0) < 900 && kind !== 'big') return; this._lastCrowd = now;
    // aprobación popular: el público hace subir la barra especial de quien lo emociona
    if (f && f.sp != null) { const add = kind === 'big' ? 10 : kind === 'taunt' ? 6 : 4; f.sp = Math.min(100, f.sp + add); this.hud.approval(f, add); }
    if (kind === 'big') { Sound.play(f.ch.hero ? 'cheer' : 'ooh', 0.75); Sound.crowdLevel(0.8); this.time.delayedCall(1500, () => Sound.crowdLevel(0.5)); }
    else if (kind === 'taunt') Sound.play(f.ch.hero ? 'cheer' : 'boo', 0.8);
    else if (kind === 'ooh') Sound.play('ooh', 0.7);
  }

  // =================================================================== final
  endMatch(w, l, how) {
    if (this.phase === 'end' || this.phase === 'roundEnd') return;
    this.roundWins[w.side]++; if (this.ref) this.ref.raiseFor = w;
    if (this.roundWins[w.side] < 2) return this.endRound(w, l, how || 'pin');
    this.howWon = how || 'pin'; this.hud.drawRounds();
    this.phase = 'end'; this.grap = null;
    Sound.play('bell3'); Sound.play('cheer', 1); Sound.crowdLevel(0.9);
    for (const f of this.F) { f.propShow = null; f.propOpts = null; }
    w.setState('celebrate'); w.rot = 0; w.lean = 0; l.setState('ko');
    if (how === 'escape') { w.alpha = 1; this.tweens.add({ targets: w, y: 0, duration: 600, ease: 'Bounce.Out' }); this.hud.popup(w.side, '¡ESCAPÓ DE LA JAULA!', CSS.yellow, 40); }
    else w.y = 0;
    if (how === 'lastman') this.hud.popup(w.side, '¡NO SE LEVANTÓ!', CSS.yellow, 40);
    if (how === 'time') this.hud.popup(w.side, '¡SE CERRARON LAS URNAS! GANA POR VIDA', CSS.yellow, 34);
    if (Math.abs(w.x - l.x) < 1.2) { const tx = Phaser.Math.Clamp(l.x + (l.x < 0 ? 1.4 : -1.4), RING.x0, RING.x1); this.tweens.add({ targets: w, x: tx, duration: 500 }); }
    w.face = 1;
    this.hud.winner(w);
    const humanWon = w.ctrl.human;
    Sound.playMusic(humanWon || this.cfg.cpu1 ? 'm_victory' : w.ch.theme, { loop: !humanWon, vol: 0.9 });
    const winAt = how === 'pin' || !how ? 300 : 700, winEnd = winAt + Announcer.winnerDur(w.key, how || 'pin') * 1000;
    this.time.delayedCall(winAt, () => Announcer.winner(w.key, how || 'pin'));
    this.fxConf.explode(80, W / 2, 0);
    this.time.addEvent({ delay: 500, repeat: 6, callback: () => this.fxConf.explode(30, Phaser.Math.Between(200, 1080), 0) });
    const lose = 'lose_' + l.key, ld = Announcer.dur(lose);
    const loseAt = Math.max(2900, winEnd + 250);
    if (ld) this.time.delayedCall(loseAt, () => { Announcer.line(lose, { deep: true }); this.hud.popup(l.side, '"' + LOSE_TXT[l.key] + '"', '#ffffff', 18); });
    this.time.delayedCall(ld ? Math.max(5200, loseAt + ld * 1000 + 700) : Math.max(5200, winEnd + 600), () => UI.fadeTo(this, 'Victory', { cfg: this.cfg, winner: w.side, w: w.key, l: l.key, how: this.howWon, skinW: w.skin, time: this.time0, stats: [this.f1.stats, this.f2.stats], hp: [this.f1.hp / this.f1.maxHp, this.f2.hp / this.f2.maxHp] }));
  }
  // ---- fin de una ronda (al mejor de 3)
  endRound(w, l, how) {
    this.phase = 'roundEnd'; this.grap = null; this.pinS = null; this.hud.pinMeter(null);
    for (const f of this.F) { f.propShow = null; f.propOpts = null; }
    Sound.play('bell3'); Sound.play(w.ch.hero ? 'cheer' : 'boo', 0.9); Sound.crowdLevel(0.85);
    w.setState('celebrate'); w.rot = 0; w.lean = 0; if (how !== 'escape') w.y = 0; l.setState('ko');
    if (how === 'escape') this.tweens.add({ targets: w, y: 0, duration: 600, ease: 'Bounce.Out' });
    this.hud.roundWin(w, this.round);
    if (how === 'time') this.hud.popup(w.side, '¡SE CERRARON LAS URNAS!', CSS.yellow, 30);
    Announcer.lines([Announcer.howKey(how), 'v_rwin'], 0.05);
    this.nextRound(3800);
  }
  nextRound(wait) {
    this.time.delayedCall(wait, () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.time.delayedCall(320, () => {
        this.resetRound(); this.cameras.main.fadeIn(300);
        this.round++; this.hud.roundBanner(this.round); Announcer.round(Math.min(3, this.round));
        this.time.delayedCall(1900, () => { Sound.play('bell3'); for (const f of this.F) f.setState('idle'); this.phase = 'fight'; Sound.crowdLevel(0.5); });
      });
    });
  }
  // ---- se acabó el tiempo: gana quien tenga más vida (en %); igual = empate técnico
  timeUp() {
    if (this.phase !== 'fight') return;
    const r1 = this.f1.hp / this.f1.maxHp, r2 = this.f2.hp / this.f2.maxHp;
    if (Math.abs(r1 - r2) >= 0.015) { const w = r1 > r2 ? this.f1 : this.f2; return this.endMatch(w, w.opp, 'time'); }
    // empate: después de la ronda 3, si alguien ya ganó más rondas, gana la lucha
    const [a, b] = this.roundWins;
    if (this.round >= 3 && a !== b) { const w = a > b ? this.f1 : this.f2; this.roundWins[w.side] = 1; return this.endMatch(w, w.opp, 'time'); }
    this.drawRound();
  }
  drawRound() {
    this.phase = 'roundEnd'; this.grap = null; this.pinS = null; this.hud.pinMeter(null);
    for (const f of this.F) { f.propShow = null; f.propOpts = null; f.setState('idle'); }
    Sound.play('bell3'); Sound.play('ooh', 0.9); Sound.crowdLevel(0.8);
    this.hud.drawBanner();
    Announcer.lines(['ann_timeup', 'ann_draw'], 0.15);
    this.nextRound(4300);
  }
  resetRound() {
    if (this.ref) this.ref.raiseFor = null;
    this.seqs = []; this.grap = null; this.pinS = null; this.rules.count = null; this.clock = ROUND_TIME; this._warned = false; this.rules.clearItems(); this.hud.clockWarn(false);
    for (const f of this.F) {
      if (f.weapon) this.rules.drop(f);
      f.hp = f.maxHp; f.sp = Math.min(f.sp, 60); f._hurtMarks = {}; f.stunPending = false; f.propShow = null; f.propOpts = null;
      f.x = f.side === 0 ? -1.6 : 1.6; f.z = 0.25; f.y = 0; f.rot = 0; f.lean = 0; f.base = MAT_Y; f.outside = false; f.alpha = 1; f.sx = f.sy = 1;
      f.face = f.side === 0 ? 1 : -1; f.vx = f.vz = 0; f.inv = 0.5; f.setState('enter'); f.entering = false;
    }
  }
  togglePause() {
    if (this.phase !== 'fight' && !this.paused) return;
    this.paused = !this.paused;
    if (this.paused) { this.tweens.pauseAll(); this.time.paused = true; this.hud.pause(true); Sound.musicVol(0.3); }
    else { this.tweens.resumeAll(); this.time.paused = false; this.hud.pause(false); Sound.musicVol(1); }
  }
  quit(to) { this.paused = false; this.time.paused = false; this.tweens.resumeAll(); Sound.stopMusic(); UI.fadeTo(this, to, to === 'Match' ? this.cfg : {}); }
}
