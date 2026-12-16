// =====================================================================
//  ÁRBITRO: se mueve por el ring sin estorbar, cuenta los toques y levanta la mano del ganador
// =====================================================================
class Referee {
  constructor(S) {
    this.S = S; this.x = 0.6; this.z = -1.7; this.face = -1; this.t = 0; this.walkPh = 0; this.anim = 'idle';
    this.view = new RigView(S, 'referee'); this.view.setVisible(false);
    this.shadow = S.add.image(0, 0, 'shadow').setDepth(LAYER.shadow).setVisible(false);
    this.raiseFor = null;
  }
  // ¿ya llegó al lado del que está cubierto?
  ready(d) { return Math.abs(this.x - (d.x + this.offX(d))) < 0.35 && Math.abs(this.z - (d.z - 0.55)) < 0.3; }
  offX(d) { return d.x > 1.6 ? -0.7 : d.x < -1.6 ? 0.7 : (this.x > d.x ? 0.7 : -0.7); }
  update(dt) {
    const S = this.S, F = S.F; this.t += dt;
    const show = S.phase === 'fight' || S.phase === 'end' || S.phase === 'roundEnd';
    this.view.setVisible(show); this.shadow.setVisible(show);
    if (!show) return;
    let tx, tz, anim = 'idle';
    const P = S.pinS, C = S.rules && S.rules.count;
    if (this.raiseFor) {   // levanta la mano del ganador
      const w = this.raiseFor; tx = w.x - w.face * 0.75; tz = w.z; anim = 'raise';
    } else if (P) {        // cuenta de 3
      const d = P.d; tx = d.x + this.offX(d); tz = d.z - 0.55;
      if (this.ready(d)) { const slapAt = 0.6 + P.count * 0.95; anim = 'count'; this.fi = (slapAt - P.t) < 0.16 ? 1 : 0; }
    } else if (C && C.f) { // cuenta de 10
      const d = C.f; tx = d.x + this.offX(d); tz = d.z - 0.5; anim = 'signal';
    } else {               // se queda detrás de los luchadores, a un lado
      const mx = (F[0].x + F[1].x) / 2, mz = Math.min(F[0].z, F[1].z);
      tz = Math.max(RING.z0 + 0.25, mz - 1.3);
      tx = Phaser.Math.Clamp(mx + (this.x > mx ? 1.2 : -1.2), RING.x0 + 0.3, RING.x1 - 0.3);
      if (Math.abs(F[0].z - F[1].z) > 1.6) tz = RING.z0 + 0.25;
    }
    const dx = tx - this.x, dz = tz - this.z, dist = Math.hypot(dx, dz), sp = (P || this.raiseFor) ? 3.6 : 1.6;
    if (dist > 0.08) {
      const k = Math.min(1, sp * dt / dist); this.x += dx * k; this.z += dz * k; this.walkPh += dt * 9;
      if (anim === 'idle' || (anim === 'count' && dist > 0.3)) anim = 'walk';
      if (Math.abs(dx) > 0.05) this.face = dx > 0 ? 1 : -1;
    } else if (anim !== 'idle') {
      const look = P ? P.d : this.raiseFor ? this.raiseFor : C && C.f; if (look) this.face = look.x > this.x ? 1 : -1;
    } else { const mx = (F[0].x + F[1].x) / 2; this.face = mx > this.x ? 1 : -1; }
    this.anim = anim;
    this.draw();
  }
  draw() {
    const S = this.S, v = this.view;
    const G = proj(this.x, MAT_Y, this.z), ppm = pxPerM(this.x, this.z);
    const h = ppm * CHAR_H * 0.95, s = h / REF_H;
    v.bob = this.anim === 'walk' ? Math.abs(Math.sin(this.walkPh)) * 14 : 0; v.tilt = this.anim === 'walk' ? Math.sin(this.walkPh) * 0.03 : 0;
    if (this.anim === 'count') v.setAnim('count', this.fi || 0);
    else if (this.anim === 'walk') v.setAnim('walk', this.walkPh / Math.PI);
    else if (this.anim === 'signal') v.setAnim('signal', this.t * 3);
    else v.setAnim(this.anim, this.t * 2);
    v.setPosition(Math.round(G.x), Math.round(G.y)).setScale(s * this.face, s).setDepth(ySort(this.x, this.z, -0.2));
    this.shadow.setPosition(G.x, G.y + 2).setDisplaySize(ppm * 0.8, ppm * 0.28);
  }
}
