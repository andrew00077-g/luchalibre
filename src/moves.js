const mv = (a) => CHARS[a.key].moves || a.key;
// =====================================================================
//  LLAVES, GOLPES ESPECIALES Y REMATES (secuencias animadas)
// =====================================================================
const ease = {
  out: (k) => 1 - (1 - k) * (1 - k), in: (k) => k * k, inOut: (k) => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2,
  arc: (k) => Math.sin(Math.PI * k)
};
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (k, a, b) => Phaser.Math.Clamp((k - a) / (b - a), 0, 1);

class Moves {
  constructor(S) { this.S = S; }
  // ----------------------------------------------------- golpes al suelo
  stomp(a, d) {
    const S = this.S; a.facingOpp();
    S.runSeq(a, null, 0.42, (k, s) => {
      a.pose = 'kick'; a.lean = k < 0.5 ? -0.1 : 0.15; a.y = ease.arc(seg(k, 0, 0.5)) * 0.25;
      if (s.once('hit', k > 0.45)) S.damage(a, d, 5, { kind: 'stomp', groundHit: true, name: k > 2 ? '' : null });
    }, () => a.setState('idle'));
  }
  elbowDrop(a, d) {
    const S = this.S; a.facingOpp(); const x0 = a.x, z0 = a.z, tx = d.x - a.face * 0.1, tz = d.z;
    Sound.play('whoosh');
    S.runSeq(a, null, 0.75, (k, s) => {
      a.pose = 'jump'; a.x = lerp(x0, tx, ease.out(k)); a.z = lerp(z0, tz, k); a.y = ease.arc(k) * 1.0;
      a.rot = -a.face * Math.PI / 2 * ease.in(seg(k, 0.3, 1));
      if (s.once('hit', k > 0.92)) {
        if (d.state === 'down' && Math.abs(d.x - a.x) < 1.1 && Math.abs(d.z - a.z) < 0.7) S.damage(a, d, 10, { kind: 'slam', groundHit: true, heavy: true, name: 'CODAZO' });
        else { S.slamFx(a.x, a.z, 0.5); S.hud.popup(a.side, '¡FALLÓ!', '#aaaaaa', 22); }
      }
    }, () => { S.knockDown(a, 0.45, 0); });
  }
  // ----------------------------------------------------- carrera
  dropkick(a, d) {
    const S = this.S; const x0 = a.x, dir = a.face; Sound.play('whoosh');
    S.runSeq(a, null, 0.65, (k, s) => {
      a.pose = 'kick'; a.x = Phaser.Math.Clamp(x0 + dir * 1.9 * ease.out(k), RING.x0, RING.x1); a.y = ease.arc(k) * 0.75;
      a.rot = -dir * Math.PI / 2 * 0.85 * Math.min(1, k * 3);
      if (!s.hit && k > 0.2 && k < 0.75 && d.dx && (d.x - a.x) * dir > -0.2 && (d.x - a.x) * dir < 1.0 && Math.abs(d.z - a.z) < 0.55 && S.hittable(d)) {
        s.hit = true; S.damage(a, d, 14, { kind: 'kick', down: true, heavy: true, name: 'PATADA DOBLE' });
      }
    }, () => S.knockDown(a, 0.5, 0));
  }
  tackle(a, d) {
    a.setState('idle'); this.S.damage(a, d, 7, { kind: 'slam', down: true, name: 'TACLEADA' });
  }
  collide(w, a) {
    const S = this.S; Sound.play('slam', 0.7);
    S.damage(w, a, 4, { kind: 'punch' }); S.damage(a, w, 4, { kind: 'punch' });
  }
  // ----------------------------------------------------- agarre
  grapple(a, d) {
    const S = this.S;
    a.facingOpp(); d.face = -a.face; Sound.play('whoosh', 0.6);
    a.setState('grapple'); d.setState('grappled');
    S.grap = { a, d, t: 0, knees: 0, rev: !d.ctrl.human && Math.random() < 0.06 + S.diffOf(d) * 0.3 };
    d.x = a.x + a.face * 0.6; d.z = a.z;
    a.ctrl.clear && a.ctrl.clear();
  }
  updateGrapple(dt) {
    const S = this.S, G = S.grap; if (!G) return;
    const { a, d } = G; G.t += dt;
    if (a.state !== 'grapple' || d.state !== 'grappled') { S.grap = null; return; }
    d.x = Phaser.Math.Clamp(a.x + a.face * 0.6, RING.x0, RING.x1); d.z = a.z;
    if (Math.abs(d.x - a.x) < 0.4) { a.x = d.x - a.face * 0.6; }
    // contraataque de quien recibe la llave
    const humanRev = d.ctrl.human && G.t < 0.42 && d.ctrl.pressed('grab');
    if ((G.rev && G.t > 0.18) || humanRev) { S.grap = null; d.stats.reversals++; S.hud.popup(d.side, '¡CONTRAATAQUE!', CSS.yellow, 28); return this.armDrag(d, a); }
    const c = a.ctrl;
    if (c.pressed('special')) { if (a.sp >= 100) { S.grap = null; return this.finisher(a, d, true); } S.hud.popup(a.side, 'ESPECIAL SIN CARGA', '#aaaaaa', 18); Sound.play('error', 0.5); }
    if (c.pressed('punch')) { S.grap = null; return this.suplex(a, d); }
    if (c.pressed('kick')) { S.grap = null; return this.bodySlam(a, d); }
    if (c.pressed('run')) { S.grap = null; return this.whip(a, d); }
    if (c.pressed('grab')) {
      G.knees++; G.t = Math.min(G.t, 0.6);
      a.lean = 0.35; S.damage(a, d, 6, { kind: 'knee', keep: true, name: G.knees === 3 ? 'RODILLAZOS' : null });
      if (G.knees >= 3) { S.grap = null; d.vx = a.face * 1.5; d.setState('hurt', { hurtT: 0.5 }); a.setState('idle'); }
      return;
    }
    if (G.t > 1.9) { S.grap = null; a.setState('idle'); d.setState('idle'); a.x -= a.face * 0.25; d.x += a.face * 0.25; }
  }
  armDrag(a, d) { // a = quien contraataca
    const S = this.S; a.facingOpp(); const x0 = d.x, dir = a.face; Sound.play('whoosh');
    S.runSeq(a, d, 0.6, (k, s) => {
      a.pose = 'wide'; a.lean = -0.2 * ease.arc(k);
      d.y = ease.arc(k) * 1.1; d.rot = dir * Math.PI * 1.5 * ease.inOut(k); d.x = Phaser.Math.Clamp(a.x - dir * 0.9 * ease.inOut(k) + dir * 0.6 * (1 - k), RING.x0, RING.x1);
    }, () => { d.face = dir; S.damage(a, d, 7, { kind: 'slam', down: true, name: 'ARRASTRE' }); a.setState('idle'); });
  }
  suplex(a, d) {
    const S = this.S, f = a.face, ax = a.x;
    let bx = Phaser.Math.Clamp(ax - f * 1.25, RING.x0, RING.x1);
    S.runSeq(a, d, 1.25, (k, s) => {
      a.pose = 'wide';
      const k1 = seg(k, 0, 0.22), k2 = seg(k, 0.22, 0.78), k3 = seg(k, 0.78, 1);
      a.lean = -0.1 * k1 - 0.55 * ease.inOut(k2) + 0.4 * k3; a.y = 0;
      if (k < 0.22) { d.x = ax + f * 0.6; d.y = 0.6 * k1; d.rot = 0; }
      else if (k < 0.78) { const th = ease.inOut(k2) * Math.PI; d.x = ax + f * 0.6 * Math.cos(th) - f * 0.6 * ease.in(k2); d.y = 0.6 + Math.sin(th) * 1.5 - 0.5 * k2; d.rot = -f * Math.PI * 1.5 * ease.inOut(k2); }
      else { d.x = lerp(ax - f * 0.6, bx, k3); d.y = 0.1 * (1 - k3); d.rot = -f * Math.PI * 1.5; }
      if (s.once('slam', k > 0.78)) S.damage(a, d, 13, { kind: 'slam', down: true, heavy: true, name: 'SUPLEX', noKnock: true });
    }, () => { d.face = -f; S.knockDown(d, null, 0); a.setState('idle'); });
  }
  bodySlam(a, d) {
    const S = this.S, f = a.face, ax = a.x;
    const lx = Phaser.Math.Clamp(ax + f * 1.0, RING.x0, RING.x1);
    S.runSeq(a, d, 1.15, (k, s) => {
      a.pose = 'wide';
      const k1 = seg(k, 0, 0.45), k2 = seg(k, 0.45, 0.62), k3 = seg(k, 0.62, 0.8);
      a.lean = -0.18 * k1 + 0.4 * k3;
      d.face = -f;
      if (k < 0.45) { d.x = lerp(ax + f * 0.6, ax + f * 0.15, k1); d.y = 1.75 * ease.out(k1); d.rot = f * Math.PI / 2 * ease.inOut(k1); }
      else if (k < 0.62) { d.x = ax + f * 0.15; d.y = 1.75 + Math.sin(k2 * Math.PI) * 0.08; d.rot = f * Math.PI / 2; }
      else { d.x = lerp(ax + f * 0.15, lx, ease.in(k3)); d.y = 1.75 * (1 - ease.in(k3)); d.rot = f * Math.PI / 2; }
      if (s.once('slam', k > 0.8)) S.damage(a, d, 12, { kind: 'slam', down: true, heavy: true, name: 'BODY SLAM', noKnock: true });
    }, () => { S.knockDown(d, null, 0); a.setState('idle'); });
  }
  whip(a, d) {
    const S = this.S; let dir = a.face;
    if ((dir > 0 && RING.x1 - d.x < 0.8) || (dir < 0 && d.x - RING.x0 < 0.8)) dir = -dir;
    Sound.play('whoosh'); S.hud.popup(a.side, '¡A LAS CUERDAS!', '#ffffff', 22);
    a.setState('idle'); d.setState('whipped', { runDir: dir, bounces: 0 });
  }
  powerslam(a, d) {
    const S = this.S, f = a.face, ax = a.x;
    S.runSeq(a, d, 1.0, (k, s) => {
      a.pose = 'wide'; const k1 = seg(k, 0, 0.4), k2 = seg(k, 0.4, 0.75);
      d.face = -f;
      if (k < 0.4) { d.x = ax + f * 0.5; d.y = 1.3 * ease.out(k1); d.rot = f * Math.PI / 2 * k1; }
      else { d.x = ax + f * (0.5 + 0.6 * k2); d.y = 1.3 * (1 - ease.in(k2)); d.rot = f * Math.PI / 2; a.lean = 0.6 * k2; a.x = ax + f * 0.4 * k2; }
      if (s.once('slam', k > 0.75)) S.damage(a, d, 15, { kind: 'slam', down: true, heavy: true, name: 'POWERSLAM', noKnock: true });
    }, () => { S.knockDown(d, null, 0); a.setState('idle'); a.lean = 0; });
  }
  // ----------------------------------------------------- esquinero
  climb(a, c) {
    const S = this.S; a.facingOpp(); const x0 = a.x, z0 = a.z;
    S.runSeq(a, null, 0.55, (k) => {
      a.pose = 'jump'; a.x = lerp(x0, c.x, k); a.z = lerp(z0, c.z, k); a.y = 1.45 * ease.out(k);
    }, () => { a.setState('top'); a.y = 1.45; Sound.play('rope', 0.6); this.S.hud.popup(a.side, '¡AL ESQUINERO!', CSS.yellow, 22); this.S.crowdReact(a, 'ooh'); });
  }
  dive(a, d) {
    const S = this.S; const x0 = a.x, z0 = a.z, y0 = a.y;
    let tx = d.x, tz = d.z;
    if (Math.hypot(tx - x0, tz - z0) > 3.6) { tx = x0 + Math.sign(d.x - x0) * 2.2; tz = z0 + Math.sign(d.z - z0) * 0.8; }
    const f = Math.sign(tx - x0) || 1; a.face = f;
    Sound.play('whoosh'); S.slowmo(0.55, 500); S.hud.popup(a.side, '¡SALTO DESDE LA TERCERA CUERDA!', CSS.yellow, 24); Announcer.react('top');
    S.runSeq(a, null, 0.95, (k, s) => {
      a.pose = 'jump'; a.x = lerp(x0, tx, k); a.z = lerp(z0, tz, k); a.y = lerp(y0, 0.15, k) + ease.arc(k) * 1.6;
      a.rot = -f * Math.PI / 2 * ease.in(seg(k, 0.25, 0.9));
      if (s.once('hit', k > 0.94)) {
        if ((d.state === 'down' || d.state === 'stunned') && Math.hypot(d.x - a.x, d.z - a.z) < 1.2) S.damage(a, d, 19, { kind: 'slam', down: true, heavy: true, groundHit: true, name: 'BOMBA AÉREA' });
        else { S.slamFx(a.x, a.z, 1); S.applyHp(a, 7); S.hud.popup(a.side, '¡SE ESTRELLÓ!', '#ff6b6b', 26); S.crowdReact(a, 'ooh'); }
      }
    }, () => S.knockDown(a, 0.9, 0));
  }
  // ----------------------------------------------------- cuenta
  pin(a, d) {
    const S = this.S; const x0 = a.x, z0 = a.z;
    if (!S.rules.canPin()) { if (!a._pinWarn) { S.hud.popup(a.side, '¡AQUÍ NO HAY CUENTA DE 3!', '#ffffff', 22); a._pinWarn = true; } return this.stomp(a, d); }
    a.pinRot = -d.face * Math.PI / 2 + (d.face > 0 ? -0.25 : 0.25);
    S.runSeq(a, null, 0.32, (k) => { a.x = lerp(x0, d.x + d.face * 0.15, k); a.z = lerp(z0, d.z + 0.06, k); a.rot = a.pinRot * k; a.y = 0.18 * k; a.pose = 'wide'; },
      () => {
        if (d.state !== 'down') { a.setState('idle'); return; }
        a.setState('pinning'); d.setState('pinned');
        S.startPin(a, d);
      });
  }
  // ----------------------------------------------------- especiales y remates
  signature(a, d) {
    const S = this.S; a.sp -= 50; a.facingOpp(); S.hud.popup(a.side, CHARS[a.key].signature, CSS.yellow, 30); S.crowdReact(a, 'ooh');
    const f = a.face, x0 = a.x;
    if (mv(a) === 'condor') {
      Sound.play('whoosh');
      S.runSeq(a, null, 0.75, (k, s) => {
        a.pose = k < 0.75 ? 'kick' : 'jump'; a.x = Phaser.Math.Clamp(x0 + f * 2.4 * ease.out(k), RING.x0, RING.x1); a.y = ease.arc(k) * 1.05; a.lean = -0.25;
        S.trail(a);
        if (!s.hit && k > 0.2 && (d.x - a.x) * f > -0.2 && (d.x - a.x) * f < 1.0 && Math.abs(d.z - a.z) < 0.6 && S.hittable(d)) { s.hit = true; S.damage(a, d, 15, { kind: 'kick', down: true, heavy: true }); }
      }, () => a.setState('idle'));
    } else if (mv(a) === 'capataz') {
      Sound.play('metal', 0.6);
      S.runSeq(a, null, 0.8, (k, s) => {
        a.pose = 'charge'; a.walkPh += 0.5; a.lean = 0.3; a.x = Phaser.Math.Clamp(x0 + f * 3.0 * ease.inOut(k), RING.x0, RING.x1); a.y = Math.abs(Math.sin(k * 18)) * 0.05;
        if (Math.random() < 0.5) S.dust(a.x, a.z);
        if (!s.hit && (d.x - a.x) * f > -0.2 && (d.x - a.x) * f < 0.9 && Math.abs(d.z - a.z) < 0.6 && S.hittable(d)) { s.hit = true; Sound.play('metal'); S.damage(a, d, 14, { kind: 'slam', down: true, heavy: true }); }
      }, () => a.setState('idle'));
    } else if (mv(a) === 'ingeniero') {
      Sound.play('static'); Sound.play('zap', 0.7);
      a.setState('seq'); S.wave(a);
      a.propShow = 'radio';
      S.runSeq(a, null, 0.6, (k) => { a.pose = 'attack'; a.lean = 0.1; }, () => { a.propShow = null; a.setState('idle'); });
    } else if (mv(a) === 'general') {
      Sound.play('whistle');
      S.runSeq(a, null, 0.7, (k, s) => {
        a.pose = 'whistle'; a.lean = -0.15 * ease.arc(k);
        if (s.once('blow', k > 0.2)) {
          S.rings(a);
          const dd = (d.x - a.x) * f;
          if (dd > -0.3 && dd < 2.6 && Math.abs(d.z - a.z) < 0.9 && S.hittable(d) && !d.isDown()) { S.damage(a, d, 6, { kind: 'stun', keep: true }); d.setState('stunned', { stunT: 1.8 }); S.hud.popup(d.side, '¡MAREADO!', CSS.yellow, 24); }
        }
      }, () => a.setState('idle'));
    }
  }
  finisher(a, d, fromGrapple) {
    const S = this.S; a.sp = 0; a.facingOpp(); d.face = -a.face;
    // contraataque al remate
    const canRev = d.state !== 'stunned' && d.hp > 0;
    if (canRev && !d.ctrl.human && Math.random() < 0.06 + S.diffOf(d) * 0.22) { S.hud.popup(d.side, '¡CONTRAATAQUE!', CSS.yellow, 30); d.stats.reversals++; return this.armDrag(d, a); }
    S.finisherIntro(a);
    const f = a.face, ax = a.x;
    if (d.state === 'pinned' || d.state === 'down') { d.setState('idle'); }
    if (mv(a) === 'condor') {
      const lx = Phaser.Math.Clamp(ax + f * 0.9, RING.x0, RING.x1);
      S.runSeq(a, d, 2.3, (k, s) => {
        const k1 = seg(k, 0, 0.25), k2 = seg(k, 0.25, 0.62), k3 = seg(k, 0.62, 0.72);
        a.pose = k < 0.25 ? 'wide' : 'jump';
        if (k < 0.25) { d.x = ax + f * 0.55; d.y = 1.6 * ease.out(k1); d.rot = -f * Math.PI * ease.inOut(k1); a.y = 0; }
        else if (k < 0.62) { a.y = 1.35 * ease.out(k2); d.x = ax + f * 0.3; d.y = a.y + 1.45; d.rot = -f * Math.PI; S.wings(a, k2); S.trail(a); }
        else if (k < 0.72) { a.y = 1.35 * (1 - ease.in(k3)); d.x = lerp(ax + f * 0.3, lx, k3); d.y = (a.y + 1.45) * (1 - ease.in(k3)); d.rot = -f * Math.PI * (1 + 0.5 * k3); }
        else { a.y = 0; d.x = lx; d.y = 0; d.rot = -f * Math.PI * 1.5; a.lean = 0.4; }
        if (s.once('up', k > 0.25)) { Sound.play('whoosh'); S.slowmo(0.45, 900); }
        if (s.once('slam', k > 0.72)) { S.damage(a, d, 30, { kind: 'finisher', down: true, heavy: true, noKnock: true }); S.boomFx(lx, d.z); }
      }, () => { d.face = -f; S.knockDown(d, 4.2, 0); a.setState('idle'); a.lean = 0; });
    } else if (mv(a) === 'capataz') {
      S.runSeq(a, d, 1.8, (k, s) => {
        const k1 = seg(k, 0, 0.45), k2 = seg(k, 0.45, 0.62);
        d.x = ax + f * 0.75; d.y = 0; d.pose = 'hurt';
        a.pose = k < 0.55 ? 'lift' : 'smash'; a.propShow = k < 0.66 ? 'barrel' : null; a.propOpts = { over: true, rot: k < 0.55 ? 0 : 0.9 * seg(k, 0.55, 0.62) };
        if (s.once('pull', k > 0.02)) Sound.play('metal', 0.5);
        if (k < 0.45) { a.lean = -0.3 * k1; d.rot = Math.sin(k * 30) * 0.05; }
        else if (k < 0.62) { a.y = ease.arc(k2) * 0.9; a.lean = -0.3 + 0.9 * k2; a.x = ax + f * 0.25 * k2; }
        else { a.lean = 0.5; a.sx = a.sy = 1; d.rot = -d.face * Math.PI / 2 * ease.out(seg(k, 0.62, 0.8)); d.x = ax + f * (0.75 + 0.4 * seg(k, 0.62, 0.8)); }
        if (s.once('smash', k > 0.6)) { Sound.play('metal'); Sound.play('metal', 0.8, 0.7); S.damage(a, d, 28, { kind: 'finisher', heavy: true, keep: true }); S.boomFx(d.x, d.z, 0xffa040); }
      }, () => { a.sx = a.sy = 1; a.propShow = null; a.propOpts = null; S.knockDown(d, 4.0, 0); a.setState('idle'); a.lean = 0; });
    } else if (mv(a) === 'ingeniero') {
      S.runSeq(a, d, 2.0, (k, s) => {
        a.pose = k < 0.2 ? 'angry' : 'attack'; a.propShow = k < 0.2 ? null : 'radio'; d.x = ax + f * 1.0; d.pose = 'hurt';
        d.lean = Math.sin(k * 60) * 0.12 * (k > 0.25 ? 1 : 0); d.flash = (k > 0.25 && k < 0.85 && Math.sin(k * 80) > 0) ? 0.05 : 0;
        for (const [nm, at] of [['b1', 0.28], ['b2', 0.45], ['b3', 0.62]]) if (s.once(nm, k > at)) { S.bolt(d.x, d.z); S.damage(a, d, 11, { kind: 'zap', keep: true, quiet: nm !== 'b3', heavy: nm === 'b3' }); }
        if (k > 0.85) d.rot = -d.face * Math.PI / 2 * ease.out(seg(k, 0.85, 1));
      }, () => { a.propShow = null; S.knockDown(d, 4.0, 0); a.setState('idle'); S.damage(a, d, 6, { kind: 'zap', keep: true, quiet: true }); });
    } else if (mv(a) === 'general') {
      Sound.play('whistle');
      S.runSeq(a, d, 1.9, (k, s) => {
        a.pose = 'swing'; a.propShow = 'baton'; d.x = ax + f * 0.8; d.pose = 'hurt';
        const sw = [[0.08, 0.2], [0.2, 0.32], [0.32, 0.44], [0.54, 0.66]].find(([p, q]) => k >= p && k < q + 0.05);
        a.swingK = sw ? seg(k, sw[0], sw[1]) : 1;
        for (const [nm, at] of [['h1', 0.2], ['h2', 0.32], ['h3', 0.44]]) if (s.once(nm, k > at)) { a.lean = 0.35; Sound.play('punch'); S.damage(a, d, 5, { kind: 'punch', keep: true, quiet: true }); d.lean = -0.2; }
        if (k > 0.44 && k < 0.6) { a.lean = -0.4 * seg(k, 0.44, 0.6); a.y = 0.4 * ease.arc(seg(k, 0.44, 0.7)); }
        if (s.once('big', k > 0.66)) { a.lean = 0.5; S.damage(a, d, 16, { kind: 'finisher', heavy: true, keep: true }); S.boomFx(d.x, d.z, 0x8fd16a); }
        if (k > 0.66) { a.y = 0; d.rot = -d.face * Math.PI / 2 * ease.out(seg(k, 0.66, 0.85)); }
      }, () => { a.propShow = null; S.knockDown(d, 4.0, 0); a.setState('idle'); a.lean = 0; });
    }
  }
}
