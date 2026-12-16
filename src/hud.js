// =====================================================================
//  HUD DE LA LUCHA (barras de vida, especial, cuenta, mensajes)
// =====================================================================
class HUDScene extends Phaser.Scene {
  constructor() { super('HUD'); }
  init(d) { this.M = d.match; }
  create() {
    const M = this.M; this.roundTxt = null; this.roundG = null; this.talkObjs = []; this.talkDone = true; this.talkT = null;
    this.bars = this.add.graphics();
    this.parts = [];
    // HUD compacto y semitransparente: retrato pequeño, nombre, vida y especial en una franja
    for (const f of [M.f1, M.f2]) {
      const L = f.side === 0, col = f.ch.hero ? 0xf7d046 : f.ctrl.human ? 0x7dd3ff : 0xff5a4d;
      const fr = this.add.graphics(), x0 = L ? 12 : W - 12 - 392;
      fr.fillStyle(0x000000, 0.42); fr.fillPoints(L ? [{ x: x0, y: 10 }, { x: x0 + 392, y: 10 }, { x: x0 + 376, y: 62 }, { x: x0, y: 62 }] : [{ x: x0, y: 10 }, { x: x0 + 392, y: 10 }, { x: x0 + 392, y: 62 }, { x: x0 + 16, y: 62 }], true);
      fr.fillStyle(col, 0.9); fr.fillRect(L ? x0 : x0 + 16, 60, 376, 2);
      const face = this.add.image(L ? 38 : W - 38, 36, 'face_' + (f.skin === 'condor_b' ? 'condor_b' : f.key)).setDisplaySize(44, 44);
      const fb = this.add.graphics(); fb.lineStyle(2, col, 1); fb.strokeRect(face.x - 22, 14, 44, 44);
      UI.text(this, L ? 68 : W - 68, 13, f.ch.short, 15, '#ffffff', { strokeThickness: 3, shadow: { offsetY: 1, blur: 2, color: '#000', fill: true } }).setOrigin(L ? 0 : 1, 0);
      UI.text(this, L ? 380 : W - 380, 15, f.ctrl.human ? (M.cfg.twoP ? (f.side === 0 ? 'J1' : 'J2') : 'TÚ') : 'CPU', 11, '#bfc6d8', { strokeThickness: 2, shadow: { offsetY: 0, blur: 0 } }).setOrigin(L ? 1 : 0, 0);
      const spT = UI.text(this, L ? 68 : W - 68, 64, '', 11, CSS.yellow, { strokeThickness: 3, shadow: { offsetY: 0, blur: 0 } }).setOrigin(L ? 0 : 1, 0);
      this.parts.push({ f, L, spT });
    }
    this.bars.setDepth(5);
    this.pinG = this.add.graphics();
    this.pinTxt = UI.text(this, W / 2, 610, '', 22, '#ffffff').setOrigin(0.5);
    this.countTxt = UI.text(this, W / 2, 300, '', 150, '#ffffff', { strokeThickness: 14 }).setOrigin(0.5).setAlpha(0);
    this.hint = UI.text(this, W / 2, H - 14, '', 12, '#ffffff').setOrigin(0.5, 1).setAlpha(0);   // los controles están en el menú y en pausa
    this.popY = [0, 0];
    const mode = this.M.cfg.mode || 'normal';
    if (mode !== 'normal') {
      UI.text(this, W / 2, 96, MODES[mode].name, 12, mode === 'extreme' ? '#ff8a8a' : '#d8dcea', { strokeThickness: 3, shadow: { offsetY: 0, blur: 0 } }).setOrigin(0.5);
    }
    // reloj de la ronda ("cierre de urnas")
    this.clockBg = this.add.graphics().setDepth(5); this.clockBg.fillStyle(0x000000, 0.5); this.clockBg.fillRoundedRect(W / 2 - 42, 46, 84, 40, 8);
    this.clockTxt = UI.text(this, W / 2, 66, String(ROUND_TIME), 30, '#ffffff', { strokeThickness: 4, shadow: { offsetY: 0, blur: 0 } }).setOrigin(0.5).setDepth(6);
    this.clockRed = false;
    if (this.sys.game.device.input.touch) this.makeTouch();
    this.drawRounds();
  }
  clockWarn(on = true) {
    this.clockRed = on; if (!this.clockTxt) return;
    this.clockTxt.setColor(on ? '#ff4d4d' : '#ffffff');
    if (on) this.popup(0, '¡ÚLTIMOS 10 SEGUNDOS!', '#ff8a8a', 22), this.popup(1, '¡CIERRAN LAS MESAS!', '#ff8a8a', 22);
  }
  // la barra de "aprobación popular" sube con el público
  approval(f, n) {
    const p = this.parts.find(p => p.f === f); if (!p) return;
    p.bump = 1; if (n >= 8) this.popup(f.side, '+' + n + '% APROBACIÓN', '#ffe680', 16);
  }
  drawBanner() {
    this.pinMeter(null);
    const objs = [], g = this.add.graphics(); g.fillStyle(0x000000, 0.6); g.fillRect(0, 230, W, 140); objs.push(g); objs.push(UI.tricolor(this, 0, 230, W, 6));
    const t = UI.text(this, W / 2, 285, '¡EMPATE TÉCNICO!', 58, '#ffffff').setOrigin(0.5).setScale(0.3); objs.push(t);
    objs.push(UI.text(this, W / 2, 340, 'Se cerraron las urnas · nadie gana la silla', 22, '#cfd6ff').setOrigin(0.5));
    this.tweens.add({ targets: t, scale: 1, duration: 350, ease: 'Back.Out' });
    this.time.delayedCall(3300, () => objs.forEach(o => o.destroy()));
  }
  update() {
    const g = this.bars; g.clear();
    if (this.clockTxt) {
      const c = Math.ceil(this.M.clock ?? ROUND_TIME), t = String(c);
      if (this.clockTxt.text !== t) { this.clockTxt.setText(t); if (this.clockRed && this.M.phase === 'fight') { this.clockTxt.setScale(1.35); this.tweens.add({ targets: this.clockTxt, scale: 1, duration: 250 }); Sound.play('select', 0.35); } }
    }
    for (const p of this.parts) {
      const f = p.f, L = p.L, bw = 300, bx = L ? 68 : W - 68 - bw, by = 34;
      const r = Math.max(0, f.hp / f.maxHp), rd = Math.max(0, f.dispHp / f.maxHp);
      g.fillStyle(0x000000, 0.55); g.fillRect(bx - 1, by - 1, bw + 2, 13);
      g.fillStyle(0xffffff, 0.7); g.fillRect(L ? bx : bx + bw * (1 - rd), by, bw * rd, 11);
      const col = r > 0.5 ? 0x2ecc71 : r > 0.25 ? 0xf1c40f : 0xe74c3c;
      g.fillStyle(col, 1); g.fillRect(L ? bx : bx + bw * (1 - r), by, bw * r, 11);
      g.fillStyle(0xffffff, 0.3); g.fillRect(L ? bx : bx + bw * (1 - r), by, bw * r, 3);
      // especial tricolor (línea fina)
      const sw = 300, sx = bx, sy = by + 15, sp = f.sp / 100;
      g.fillStyle(0x000000, 0.55); g.fillRect(sx, sy, sw, 5);
      const segs = [BOL.red, BOL.yellow, BOL.green];
      for (let i = 0; i < 3; i++) { const fill = Phaser.Math.Clamp(sp * 3 - i, 0, 1); const x = L ? sx + i * sw / 3 : sx + sw - (i + 1) * sw / 3 + (1 - fill) * sw / 3; g.fillStyle(segs[i], 1); g.fillRect(x, sy, sw / 3 * fill, 5); }
      if (p.bump > 0) { p.bump = Math.max(0, p.bump - 0.04); g.fillStyle(0xffffff, p.bump * 0.7); g.fillRect(sx, sy - 1, sw, 7); }
      const ready = f.sp >= 100 ? ' · ★ REMATE LISTO' : f.sp >= 50 ? ' · ESPECIAL LISTO' : '';
      const txt = 'APROBACIÓN POPULAR ' + Math.floor(f.sp) + '%' + ready;
      if (p.spT.text !== txt) p.spT.setText(txt);
      p.spT.setAlpha(ready ? 0.6 + 0.4 * Math.sin(this.time.now / 120) : 0.85);
    }
  }
  // ---- mensajes
  popup(side, str, color = '#ffffff', size = 30) {
    const x = side === 0 ? 330 : W - 330, y = 175 + (this.popY[side] % 3) * (size + 12); this.popY[side]++;
    const t = UI.text(this, x, y, str, size, color).setOrigin(0.5).setScale(0.3).setDepth(50);
    this.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.Out' });
    this.tweens.add({ targets: t, alpha: 0, y: y - 40, delay: 900, duration: 450, onComplete: () => { t.destroy(); this.popY[side] = Math.max(0, this.popY[side] - 1); } });
  }
  dmg(f, n, P) {
    const t = UI.text(this, P.x + Phaser.Math.Between(-20, 20), P.y - 30, '-' + n, n >= 15 ? 34 : 24, n >= 15 ? CSS.yellow : '#ffffff').setOrigin(0.5);
    this.tweens.add({ targets: t, y: t.y - 60, alpha: 0, duration: 750, ease: 'Cubic.Out', onComplete: () => t.destroy() });
  }
  bigName(f) {
    this.clearBig();
    const L = f.side === 0;
    const g = this.add.graphics(); g.fillStyle(0x000000, 0.65); g.fillRect(0, 470, W, 130);
    const tc = UI.tricolor(this, 0, 470, W, 6);
    const n = UI.text(this, L ? -500 : W + 500, 515, f.ch.name, 56, f.ch.hero ? CSS.gold : '#ff5a5a').setOrigin(0.5);
    const s = UI.text(this, W / 2, 568, f.ch.nick + '   ·   ' + f.ch.from + '   ·   ' + f.ch.weight, 20, '#ffffff').setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: n, x: W / 2, duration: 500, ease: 'Back.Out' });
    this.tweens.add({ targets: s, alpha: 1, delay: 350, duration: 400 });
    this.big = [g, n, s, tc];
    this.time.delayedCall(3600, () => this.clearBig());
  }
  clearBig() { if (this.big) { this.big.forEach(o => o && o.destroy && o.destroy()); this.big = null; } }
  vs(cb) {
    this.clearBig();
    const objs = [];
    const g = this.add.graphics(); g.fillStyle(0x000000, 0.55); g.fillRect(0, 250, W, 200); objs.push(g);
    const a = UI.text(this, -300, 350, this.M.f1.ch.short, 70, CSS.gold).setOrigin(0.5); const b = UI.text(this, W + 300, 350, this.M.f2.ch.short, 70, '#ff5a5a').setOrigin(0.5);
    const v = UI.text(this, W / 2, 350, 'VS', 96, '#ffffff').setOrigin(0.5).setScale(3).setAlpha(0);
    objs.push(a, b, v);
    this.tweens.add({ targets: a, x: 320, duration: 420, ease: 'Back.Out' }); this.tweens.add({ targets: b, x: W - 320, duration: 420, ease: 'Back.Out' });
    this.tweens.add({ targets: v, scale: 1, alpha: 1, delay: 300, duration: 300, ease: 'Back.Out' });
    Sound.play('whoosh'); this.time.delayedCall(300, () => Sound.play('boom', 0.5));
    this.time.delayedCall(1700, () => {
      objs.forEach(o => o.destroy());
      const t = UI.text(this, W / 2, 330, '¡A LUCHAR!', 110, CSS.yellow).setOrigin(0.5).setScale(2.4); this.goTxt = t;
      this.tweens.add({ targets: t, scale: 1, duration: 260, ease: 'Back.Out' });
      this.tweens.add({ targets: t, alpha: 0, delay: 800, duration: 400, onComplete: () => t.destroy() });
      cb();
    });
  }
  // ------------------------------------------------ provocaciones antes de la lucha (estilo cómic)
  trashTalk(done) {
    // pantalla "¡CARA A CARA!" estilo transmisión PPV: corte diagonal, retratos grandes, placas metálicas y emblema VS
    const M = this.M, A = M.f1, B = M.f2; const objs = []; this.talkObjs = objs; this.talkDone = false;
    const keep = (o) => { objs.push(o); return o; };
    const cx1 = W * 0.585, cx2 = W * 0.415;   // corte diagonal (arriba / abajo)
    const bgL = keep(this.add.graphics().setDepth(40)), bgR = keep(this.add.graphics().setDepth(40));
    bgL.fillStyle(0x3a0604, 1); bgL.fillPoints([{ x: 0, y: 0 }, { x: cx1, y: 0 }, { x: cx2, y: H }, { x: 0, y: H }], true);
    bgR.fillStyle(0x03200f, 1); bgR.fillPoints([{ x: cx1, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: cx2, y: H }], true);
    bgL.fillGradientStyle(0x7a0d08, 0x3a0604, 0x2a0503, 0x0a0202, 1); bgL.fillPoints([{ x: 0, y: 0 }, { x: cx1, y: 0 }, { x: cx2, y: H }, { x: 0, y: H }], true);
    bgR.fillGradientStyle(0x02160c, 0x064a26, 0x010805, 0x033118, 1); bgR.fillPoints([{ x: cx1, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: cx2, y: H }], true);
    // ondas de energía animadas
    const waves = keep(this.add.graphics().setDepth(41).setBlendMode('ADD'));
    const drawWaves = () => {
      const t = this.time.now / 1000; waves.clear();
      for (let i = 0; i < 9; i++) {
        const k = ((t * 0.35 + i / 9) % 1), r = 80 + k * 620, a = 0.22 * (1 - k);
        waves.lineStyle(10 - k * 6, i % 2 ? 0xffb020 : 0xff3a20, a); waves.beginPath(); waves.arc(300, 420, r, Math.PI * 0.95, Math.PI * 1.95); waves.strokePath();
        waves.lineStyle(10 - k * 6, i % 2 ? 0x30ff90 : 0x10a050, a); waves.beginPath(); waves.arc(980, 420, r, -Math.PI * 0.95, Math.PI * 0.05); waves.strokePath();
      }
      for (let i = 0; i < 6; i++) {   // vetas diagonales que corren
        const y = ((t * 220 + i * 140) % (H + 200)) - 100;
        waves.fillStyle(0xffd27a, 0.08); waves.fillRect(0, y, cx2 - 40, 3);
        waves.fillStyle(0x7affb4, 0.08); waves.fillRect(cx1 + 40, H - y, W - cx1, 3);
      }
    };
    drawWaves(); const wv = this.time.addEvent({ delay: 33, loop: true, callback: drawWaves }); this.talkWaves = wv;
    // retratos en gran escala con contraluz
    const big = (f, x, face, rim) => {
      const lf = new LiveFighter(this, f.key, { skin: f.skin || f.key, x, y: H + 60, h: f.ch.cholita ? 560 : 640, face, anim: 'idle', glow: rim, depth: 42 }).slideIn(200, 520);
      objs.push({ destroy: () => lf.destroy() }); return lf;
    };
    const vA = big(A, 300, 1, 0xff9a3a), vB = big(B, 980, -1, 0x5cff9a);
    // línea del corte con chispas
    const cut = keep(this.add.graphics().setDepth(43)); cut.lineStyle(10, 0x000000, 0.8); cut.lineBetween(cx1, -10, cx2, H + 10);
    cut.lineStyle(4, 0xfff2b0, 1); cut.lineBetween(cx1, -10, cx2, H + 10);
    const sp = keep(this.add.particles(0, 0, 'spark', { emitZone: { type: 'random', source: new Phaser.Geom.Line(cx1, 0, cx2, H) }, lifespan: 600, speed: { min: 60, max: 220 }, scale: { start: 0.6, end: 0 }, tint: [0xffe08a, 0xffffff, 0xffb347], blendMode: 'ADD', frequency: 25 }).setDepth(44));
    // bandera tricolor a lo largo del corte
    const flag = keep(this.add.graphics().setDepth(43));
    [[BOL.red, -14], [BOL.yellow, 0], [BOL.green, 14]].forEach(([c, o]) => { flag.lineStyle(8, c, 0.9); flag.lineBetween(cx1 + o + 30, -10, cx2 + o + 30, H + 10); });
    // placas con los nombres
    UI.nameplate(this, 300, 662, 470, A.ch.name, A.ch.nick.toUpperCase(), 0xf7d046, 46).forEach(keep);
    UI.nameplate(this, 980, 662, 470, B.ch.name, B.ch.nick.toUpperCase(), 0x20c05a, 46, true).forEach(keep);
    // emblema central
    const em = keep(this.add.image(W / 2, 330, 'vs_emblem').setDepth(47).setScale(2.4).setAlpha(0));
    this.tweens.add({ targets: em, scale: 0.85, alpha: 1, duration: 380, delay: 350, ease: 'Back.Out', onComplete: () => { this.cameras.main.shake(200, 0.008); Sound.play('boom', 0.5); if (!this.talkDone) keep(addSheen(this, em, 2200)); } });
    this.tweens.add({ targets: em, scale: 0.9, duration: 700, delay: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    keep(UI.text(this, W / 2, H - 18, 'ENTER para saltar', 15, '#d8d8d8').setOrigin(0.5).setDepth(48));
    // provocaciones como rótulos de TV (sin globos)
    const panels = { 0: { v: vA, x: 300, L: true }, 1: { v: vB, x: 980, L: false } };
    let lines = [[B, A, 1], [A, B, 1], [B, A, 2], [A, B, 2]];
    const own = [[A, B, 2], [B, A, 2]].filter(([x, y]) => talkVs(x.key, y.key));
    if (own.length) lines = own.sort((p, q) => talkVs(p[0].key, p[1].key).ord - talkVs(q[0].key, q[1].key).ord);   // solo sus audios
    // la cholita siempre contesta con su frase según el rival (vs_pollo, vs_garantia, vs_kencha, vs_quico)
    const cho = [[A, B], [B, A]].filter(([x, y]) => x.ch.cholita && CHOLITA_VS[y.key] && Sound.buffers[CHOLITA_VS[y.key].key]).map(([x, y]) => [x, y, 1]);
    if (own.length && cho.length) lines = lines.concat(cho);
    let i = 0, cur = [];
    const next = () => {
      if (this.talkDone) return;
      cur.forEach(o => o.destroy()); cur = [];
      if (i >= lines.length) { this.endTalk(); return done(); }
      const [s, t, n] = lines[i++], P = panels[s.side], O = panels[t.side], L = P.L;
      const sp = n === 2 ? talkVs(s.key, t.key) : (n === 1 && s.ch.cholita && CHOLITA_VS[t.key] && Sound.buffers[CHOLITA_VS[t.key].key]) ? CHOLITA_VS[t.key] : null;   // línea especial con audio propio
      const txt = sp ? sp.text : n === 1 ? TALK.t1[s.key].replace('{a}', TALK.apodo[t.key]) : TALK.t2[s.key];
      // rótulo inclinado arriba del que habla
      const bx = L ? 20 : W - 20 - 560, by = 500, bw = 560;
      const g = this.add.graphics().setDepth(45); cur.push(g);
      g.fillStyle(0x000000, 0.75); g.fillPoints([{ x: bx + 20, y: by }, { x: bx + bw, y: by }, { x: bx + bw - 20, y: by + 118 }, { x: bx, y: by + 118 }], true);
      g.fillStyle(L ? 0xf7d046 : 0x20c05a, 1); g.fillRect(bx + 20, by, bw - 20, 5);
      const who = UI.text(this, bx + 34, by + 22, s.ch.short + ':', 20, L ? CSS.gold : '#5cff9a').setOrigin(0, 0.5).setDepth(46); cur.push(who);
      const tx = this.add.text(bx + 34, by + 42, '“' + txt + '”', { fontFamily: FONT, fontSize: '25px', color: '#ffffff', fontStyle: 'italic', wordWrap: { width: bw - 70 }, stroke: '#000', strokeThickness: 4 }).setDepth(46); cur.push(tx);
      g.setAlpha(0); who.setAlpha(0); tx.setAlpha(0); [g, who, tx].forEach(o => this.tweens.add({ targets: o, alpha: 1, duration: 200 }));
      // el que habla se ilumina y avanza; el otro queda en penumbra
      P.v.v.clearTint(); O.v.v.setTint(0x777777);
      P.v.pop = 1.06; this.tweens.add({ targets: P.v, pop: 1, duration: 300, ease: 'Back.Out' });
      P.v.setAnim(n === 2 ? 'taunt' : 'punch');
      this.time.delayedCall(sp ? (Announcer.dur(sp.key) * 1000 || 2500) : 700, () => { if (!this.talkDone && !P.v.dead) P.v.setAnim('idle'); });
      if (!sp) Sound.play('whoosh', 0.4);
      const key = sp ? sp.key : n === 1 ? `t1_${s.key}_${t.key}` : `t2_${s.key}`;
      const d = Announcer.line(key, sp ? { deep: true } : {}) || (1.4 + txt.length * 0.045);
      if (!sp) { if (!s.ch.hero) Sound.play('boo', 0.35); else Sound.play('cheer', 0.35); }
      this.talkT = this.time.delayedCall((d + 0.55) * 1000, next);
      this.talkCur = cur;
    };
    if (own.length) Announcer.holdDeep(true);
    // no empezar a hablar encima del presentador: esperar a que termine (máx. 6 s)
    this.time.delayedCall((own.length ? 1100 : 900) + Math.min(6000, Announcer.busyLeft()), next);
  }
  endTalk() {
    if (Announcer.hold) Announcer.holdDeep(false);
    this.talkDone = true; if (this.talkT) this.talkT.remove(false); if (this.talkWaves) this.talkWaves.remove(false);
    (this.talkCur || []).forEach(o => o.destroy()); this.talkCur = [];
    (this.talkObjs || []).forEach(o => o.destroy()); this.talkObjs = [];
    this.children.list.filter(o => o.depth >= 44 && o.depth <= 45).forEach(o => o.destroy());
  }
  // ------------------------------------------------ ruleta "debajo del ring" (Reglas Extremas)
  openWheel(Wh) {
    this.closeWheel(); const objs = []; this.wheelObjs = objs; const cx = W / 2, cy = 390, R = 175;
    const dim = this.add.rectangle(0, 0, W, H, 0x000000, 0.45).setOrigin(0).setDepth(60); objs.push(dim);
    const g = this.add.graphics().setDepth(61); objs.push(g);
    g.fillStyle(0x0b0d18, 0.92); g.fillCircle(cx, cy, R + 70); g.lineStyle(6, 0xff4d4d, 1); g.strokeCircle(cx, cy, R + 70);
    g.lineStyle(2, 0x444a66, 1); for (let i = 0; i < UNDER.length; i++) { const a = (i + 0.5) / UNDER.length * Math.PI * 2 - Math.PI / 2; g.lineBetween(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60, cx + Math.cos(a) * (R + 66), cy + Math.sin(a) * (R + 66)); }
    objs.push(UI.text(this, cx, cy - 12, 'DEBAJO', 22, '#ff6b6b').setOrigin(0.5).setDepth(63), UI.text(this, cx, cy + 14, 'DEL RING', 22, '#ff6b6b').setOrigin(0.5).setDepth(63));
    this.wheelSlots = UNDER.map((it, i) => {
      const a = i / UNDER.length * Math.PI * 2 - Math.PI / 2, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
      const ring = this.add.circle(x, y, 60, 0x1c2033, 1).setStrokeStyle(4, 0x555b77).setDepth(62);
      const tex = 'prop_' + it.id, src = this.textures.get(tex).getSourceImage();
      const im = this.add.image(x, y - 6, tex).setDepth(63); im.setScale(Math.min(82 / src.width, 70 / src.height));
      if (it.id === 'kendo' || it.id === 'baton' || it.id === 'hammer') im.setAngle(-35);
      const lb = UI.text(this, x, y + 44, it.name, 15, '#ffffff').setOrigin(0.5).setDepth(64);
      objs.push(ring, im, lb); return { ring, im, lb, sc: im.scale };
    });
    if (Wh.human) objs.push(UI.text(this, cx, cy + R + 100, '← → elegir   ·   J o L sacar   ·   K cancelar', 18, '#ffffff').setOrigin(0.5).setDepth(64));
    else objs.push(UI.text(this, cx, cy + R + 100, Wh.f.ch.short + ' BUSCA ALGO DEBAJO DEL RING...', 18, '#ffb0b0').setOrigin(0.5).setDepth(64));
    this.wheelSel(Wh.sel);
  }
  wheelSel(i) {
    (this.wheelSlots || []).forEach((s, k) => { const on = k === i; s.ring.setStrokeStyle(on ? 7 : 4, on ? 0xf7d046 : 0x555b77).setFillStyle(on ? 0x3a2f10 : 0x1c2033); s.im.setScale(s.sc * (on ? 1.25 : 1)); s.lb.setColor(on ? CSS.yellow : '#ffffff'); });
  }
  closeWheel() { (this.wheelObjs || []).forEach(o => o.destroy()); this.wheelObjs = []; this.wheelSlots = []; }
  // ------------------------------------------------ rondas
  drawRounds() {
    const g = this.roundG || (this.roundG = this.add.graphics().setDepth(6)); g.clear();
    const M = this.M;
    for (const f of [M.f1, M.f2]) for (let i = 0; i < 2; i++) {
      const x = f.side === 0 ? 420 + i * 16 : W - 420 - i * 16, y = 36, on = (M.roundWins || [0, 0])[f.side] > i;
      g.fillStyle(0x000000, 0.8); g.fillCircle(x, y, 6); g.fillStyle(on ? 0xf7d046 : 0x3a3a44, 1); g.fillCircle(x, y, 4.5);
    }
    if (!this.roundTxt) this.roundTxt = UI.text(this, W / 2, 32, '', 15, '#ffffff', { strokeThickness: 3, shadow: { offsetY: 0, blur: 0 } }).setOrigin(0.5).setDepth(6);
    this.roundTxt.setText('RONDA ' + (M.round || 1));
  }
  roundWin(w, n) {
    this.pinMeter(null); this.drawRounds();
    const objs = [];
    const g = this.add.graphics(); g.fillStyle(0x000000, 0.6); g.fillRect(0, 230, W, 140); objs.push(g); objs.push(UI.tricolor(this, 0, 230, W, 6));
    const t = UI.text(this, W / 2, 300, '¡' + w.ch.short + ' GANA LA RONDA ' + n + '!', 54, w.ch.hero ? CSS.gold : '#ff5a5a').setOrigin(0.5).setScale(0.3); objs.push(t);
    this.tweens.add({ targets: t, scale: 1, duration: 350, ease: 'Back.Out' });
    this.time.delayedCall(3000, () => objs.forEach(o => o.destroy()));
  }
  roundBanner(n) {
    this.drawRounds(); this.tweens.killTweensOf(this.countTxt); this.countTxt.setAlpha(0);
    if (this.goTxt && this.goTxt.active) { this.tweens.killTweensOf(this.goTxt); this.goTxt.destroy(); }
    const t = UI.text(this, W / 2, 330, n >= 4 ? '¡VOTO DIRIMIDOR!' : n === 3 ? '¡RONDA FINAL!' : 'RONDA ' + n, n >= 4 ? 86 : 100, CSS.yellow).setOrigin(0.5).setScale(2.5).setAlpha(0);
    this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 300, ease: 'Back.Out' });
    this.tweens.add({ targets: t, alpha: 0, delay: 1400, duration: 300, onComplete: () => t.destroy() });
  }
  count(n, max = 3) {
    const t = this.countTxt; t.setText(String(n)).setAlpha(1).setScale(2).setColor(n === max ? CSS.yellow : n >= max - 2 && max > 3 ? '#ff8a5a' : '#ffffff');
    this.tweens.killTweensOf(t);
    this.tweens.add({ targets: t, scale: 1, duration: 200, ease: 'Back.Out' });
    this.tweens.add({ targets: t, alpha: 0, delay: n < max ? (max > 3 ? 300 : 450) : 1600, duration: 250 });
    if (max === 10) Announcer.count(n);
  }
  pinMeter(P) {
    const g = this.pinG; g.clear(); this.pinTxt.setText('');
    if (!P) return;
    const human = P.d.ctrl.human;
    const r = Math.min(1, P.esc / P.need);
    g.fillStyle(0x000000, 0.7); g.fillRoundedRect(W / 2 - 210, 630, 420, 24, 8);
    g.fillStyle(r > 0.7 ? 0x2ecc71 : 0xf1c40f); g.fillRoundedRect(W / 2 - 206, 634, 412 * r, 16, 6);
    this.pinTxt.setText(human ? '¡PRESIONA BOTONES RÁPIDO PARA ESCAPAR!' : 'CUENTA...').setAlpha(0.6 + 0.4 * Math.sin(this.time.now / 80));
  }
  finisher(a) {
    const objs = [];
    const g = this.add.graphics(); g.fillStyle(0x000000, 0.6); g.fillRect(0, 200, W, 120); objs.push(g);
    const st = UI.tricolor(this, 0, 200, W, 8); objs.push(st);
    const t = UI.text(this, W / 2, 262, '★ ' + a.ch.finisher + ' ★', 64, CSS.yellow).setOrigin(0.5).setScale(0.3); objs.push(t);
    this.tweens.add({ targets: t, scale: 1, duration: 300, ease: 'Back.Out' });
    this.time.delayedCall(1700, () => objs.forEach(o => this.tweens.add({ targets: o, alpha: 0, duration: 300, onComplete: () => o.destroy() })));
  }
  winner(w) {
    this.pinMeter(null);
    this.tweens.add({ targets: this.countTxt, alpha: 0, delay: 700, duration: 300 });
    const g = this.add.graphics(); g.fillStyle(0x000000, 0.6); g.fillRect(0, 118, W, 150);
    UI.tricolor(this, 0, 118, W, 8);
    UI.text(this, W / 2, 158, '¡GANADOR!', 44, '#ffffff').setOrigin(0.5);
    const n = UI.text(this, W / 2, 222, w.ch.name, 58, w.ch.hero ? CSS.gold : '#ff5a5a').setOrigin(0.5).setScale(0.3);
    this.tweens.add({ targets: n, scale: 1, duration: 400, ease: 'Back.Out' });
  }
  pause(on) {
    if (on) {
      this.pObjs = [this.add.rectangle(0, 0, W, H, 0x000000, 0.65).setOrigin(0).setDepth(100), UI.text(this, W / 2, 200, 'PAUSA', 80, CSS.yellow).setOrigin(0.5).setDepth(101),
        UI.text(this, W / 2, 590, this.M.cfg.twoP ? 'J1: WASD · F golpe · G patada · H agarre · Q correr · E especial · R burla\nJ2: Flechas · J golpe · K patada · L agarre · I correr · U especial · O burla'
          : '←↑→↓ mover · J golpe · K patada · L agarre/cubrir · SHIFT correr · ESPACIO especial · O burla · P pausa', 16, '#d8dcea').setOrigin(0.5).setDepth(101)];
      this.pMenu = UI.menu(this, W / 2, 330, [{ label: 'Continuar', id: 'c' }, { label: 'Reiniciar lucha', id: 'r' }, { label: 'Salir al menú', id: 'm' }], (it) => {
        if (it.id === 'c') this.M.togglePause(); else this.M.quit(it.id === 'r' ? 'Match' : 'Menu');
      }, { depth: 102, minW: 380 });
    } else if (this.pObjs) { this.pObjs.forEach(o => o.destroy()); this.pMenu.destroy(); this.pObjs = null; }
  }
  makeTouch() {
    const T = this.M.touch; this.input.addPointer(4);
    const btn = (x, y, r, label, key) => {
      const c = this.add.circle(x, y, r, 0xffffff, 0.16).setStrokeStyle(3, 0xffffff, 0.45).setInteractive().setDepth(40);
      UI.text(this, x, y, label, 15, '#ffffff').setOrigin(0.5).setDepth(41);
      c.on('pointerdown', () => { T[key] = true; c.setFillStyle(0xf7d046, 0.4); }); const up = () => { T[key] = false; c.setFillStyle(0xffffff, 0.16); };
      c.on('pointerup', up); c.on('pointerout', up);
    };
    btn(110, H - 200, 36, '▲', 'up'); btn(110, H - 90, 36, '▼', 'down'); btn(50, H - 145, 36, '◀', 'left'); btn(170, H - 145, 36, '▶', 'right');
    btn(W - 230, H - 90, 40, 'GOLPE', 'punch'); btn(W - 135, H - 130, 40, 'PATADA', 'kick'); btn(W - 60, H - 200, 40, 'AGARRE', 'grab');
    btn(W - 250, H - 190, 34, 'CORRER', 'run'); btn(W - 150, H - 250, 34, 'ESPECIAL', 'special');
  }
}
