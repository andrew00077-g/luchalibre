// =====================================================================
//  INTELIGENCIA ARTIFICIAL DE LA CPU
// =====================================================================
class AIBrain {
  constructor(f, diff) { this.f = f; this.d = diff; this.t = 0.6; this.mash = 0; this.plan = null; this.planT = 0; }
  rnd() { return Math.random(); }
  update(dt) {
    const f = this.f, S = f.scene, c = f.ctrl, o = f.opp, d = this.d;
    if (S.phase !== 'fight') { c.release(); return; }
    // -------- reacciones inmediatas (no esperan al "pensamiento")
    if (f.state === 'pinned' || f.state === 'down') {
      this.mash -= dt;
      if (this.mash <= 0) { this.mash = 1 / (2.5 + d * 6 + Math.random() * 2); c.press('punch'); if (f.state === 'pinned') S.mashEscape(f); else f.downT -= 0.06 + d * 0.05; }
      return;
    }
    if (f.state === 'grapple') {
      this.planT -= dt;
      if (this.planT <= 0) {
        const r = this.rnd();
        if (f.sp >= 100 && r < 0.75) c.press('special');
        else if (r < 0.28) c.press('punch'); else if (r < 0.52) c.press('kick'); else if (r < 0.72) c.press('run'); else c.press('grab');
        this.planT = 0.35 + this.rnd() * 0.4;
      }
      return;
    }
    if (o.state === 'whipped' && o.bounces === 1) {
      const dd = Math.abs(o.x - f.x);
      if (dd < 1.6 && dd > 0.6 && Math.sign(o.x - f.x) === -o.runDir) {
        const r = this.rnd(); c.press(r < 0.4 ? 'punch' : r < 0.75 ? 'kick' : 'grab');
      }
      c.release(); return;
    }
    const R = S.rules;
    if (o.state === 'climb' && f.canAct()) {   // ¡que no escape de la jaula!
      c.release(); const dx = o.x - f.x;
      if (Math.abs(dx) < 1.2 && Math.abs(o.z - f.z) < 0.7) { if (this.rnd() < dt * (2 + d * 6)) c.press('grab'); }
      else { c.hold(dx > 0 ? 'right' : 'left'); if (Math.abs(o.z - f.z) > 0.15) c.hold(o.z > f.z ? 'down' : 'up'); }
      return;
    }
    if (f.state === 'top') { if (o.state === 'down' || this.rnd() < 0.02) { if (Math.abs(o.x - f.x) < 3.2) c.press('kick'); else if (f.t > 1.2) c.press('grab'); } return; }
    if (f.state === 'run') {
      c.release();
      const ahead = (o.x - f.x) * f.runDir;
      if (ahead > 0.6 && ahead < 1.6 && Math.abs(o.z - f.z) < 0.5 && (o.canAct() || o.state === 'stunned')) c.press(this.rnd() < 0.5 ? 'punch' : 'kick');
      if (Math.abs(o.z - f.z) > 0.3) c.hold(o.z > f.z ? 'down' : 'up');
      return;
    }
    // -------- pensar cada cierto tiempo
    this.t -= dt;
    if (this.t > 0) { this.steer(); return; }
    this.t = (0.8 - d * 0.4) * (0.6 + this.rnd() * 0.8);
    c.release(); this.plan = null;
    if (!f.canAct()) return;
    const dist = f.dist(), dz = Math.abs(o.z - f.z), hpR = o.hp / o.maxHp;
    // ---- armas (Reglas Extremas)
    if (f.weapon) {
      if (f.weapon.type === 'barrel') { if (dist > 1.0 && dist < 3.6 && dz < 0.35 && this.rnd() < 0.7) { c.press('punch'); return; } }
      else if (dist < 1.35 && dz < 0.5 && this.rnd() < 0.75 && S.hittable(o)) { c.press('punch'); return; }
      if (!o.isDown()) { this.plan = 'approach'; return; }
    } else if (R.bonos.length && f.hp / f.maxHp < 0.7 && dist > 1.2 && this.rnd() < 0.4 + d * 0.4) {
      this.plan = 'bono'; this.target = R.bonos[0]; return;
    } else if ((R.extreme || R.ground.length) && (dist > 1.6 || o.isDown()) && this.rnd() < 0.3 + d * 0.35) {
      const nw = R.nearWeapon(f); if (nw) { c.press('grab'); return; }
      let best = null, bd = 4; for (const w of R.ground) { const dd = Math.hypot(w.x - f.x, w.z - f.z); if (dd < bd) { bd = dd; best = w; } }
      if (best) { this.plan = 'weapon'; this.target = best; return; }
      if (R.extreme && !R.wheel && this.rnd() < 0.5) { this.plan = 'apron'; return; }
    }
    // ---- escapar de la jaula
    if (R.cage && (o.state === 'down' && o.downT > 1.6) && f.hp / f.maxHp > 0.25 && this.rnd() < 0.18 + d * 0.25) {
      if (R.nearWall(f)) { c.press('grab'); return; }
      this.plan = 'escape'; return;
    }
    if (o.state === 'down') {
      if (dist < 1.25 && (hpR < 0.55 || this.rnd() < 0.18) && this.rnd() < 0.4 + d * 0.5) { c.press('grab'); return; }
      const corner = f.nearCorner();
      if (corner && d > 0.35 && this.rnd() < 0.55) { c.press('grab'); return; }
      if (d > 0.4 && this.rnd() < 0.18 && !corner) { this.plan = 'corner'; return; }
      if (dist < 1.5 && this.rnd() < 0.6) { c.press(this.rnd() < 0.5 ? 'punch' : 'kick'); return; }
      if (this.rnd() < 0.25) { c.press('taunt'); return; }
      this.plan = 'approach'; return;
    }
    if (o.state === 'top') { this.plan = 'approach'; if (dist < 1.2) c.press('punch'); return; }
    if (f.sp >= 100 && o.state === 'stunned' && dist < 1.3 && dz < 0.5) { c.press('special'); return; }
    if (dist < 1.05 && dz < 0.5) {
      const r = this.rnd(), agg = 0.55 + d * 0.35;
      if (r > agg) { this.plan = 'retreat'; return; }
      if (f.sp >= 50 && this.rnd() < 0.18 + d * 0.2) { c.press('special'); return; }
      const r2 = this.rnd();
      if (r2 < 0.38) c.press('punch'); else if (r2 < 0.58) c.press('kick'); else c.press('grab');
      return;
    }
    if (dist > 3.2 && dz < 0.4 && this.rnd() < 0.25 + d * 0.15) { c.press('run'); return; }
    if (f.sp >= 50 && dist < 2.6 && this.rnd() < 0.12 * d) { c.press('special'); return; }
    if (this.rnd() < 0.05) { c.press('taunt'); return; }
    this.plan = 'approach';
  }
  steer() {
    const f = this.f, c = f.ctrl, o = f.opp;
    c.hold('left', false); c.hold('right', false); c.hold('up', false); c.hold('down', false);
    if (!f.canAct()) return;
    if (this.plan === 'approach') {
      const tx = o.x - Math.sign(o.x - f.x || 1) * 0.85;
      if (Math.abs(tx - f.x) > 0.12) c.hold(tx > f.x ? 'right' : 'left');
      if (Math.abs(o.z - f.z) > 0.12) c.hold(o.z > f.z ? 'down' : 'up');
    } else if (this.plan === 'weapon') {
      const w = this.target; if (!w || !f.scene.rules.ground.includes(w)) { this.plan = null; return; }
      if (Math.abs(w.x - f.x) > 0.25) c.hold(w.x > f.x ? 'right' : 'left');
      if (Math.abs(w.z - f.z) > 0.2) c.hold(w.z > f.z ? 'down' : 'up');
      if (f.scene.rules.nearWeapon(f) === w) { c.press('grab'); this.plan = null; }
    } else if (this.plan === 'bono') {
      const b = this.target; if (!b || !f.scene.rules.bonos.includes(b)) { this.plan = null; return; }
      if (Math.abs(b.x - f.x) > 0.2) c.hold(b.x > f.x ? 'right' : 'left');
      if (Math.abs(b.z - f.z) > 0.15) c.hold(b.z > f.z ? 'down' : 'up');
    } else if (this.plan === 'apron') {
      const R = f.scene.rules; if (f.weapon || R.wheel) { this.plan = null; return; }
      if (R.nearApron(f)) { c.press('grab'); this.plan = null; } else c.hold(f.x < 0 ? 'left' : 'right');
    } else if (this.plan === 'escape') {
      const tx = f.x < 0 ? RING.x0 : RING.x1;
      if (f.scene.rules.nearWall(f)) { c.press('grab'); this.plan = null; } else c.hold(tx > f.x ? 'right' : 'left');
    } else if (this.plan === 'retreat') {
      c.hold(o.x > f.x ? 'left' : 'right');
    } else if (this.plan === 'corner') {
      const cx = o.x > 0 ? -2.55 : 2.55, cz = o.z > 0 ? -2.35 : 2.45;
      if (Math.abs(cx - f.x) > 0.2) c.hold(cx > f.x ? 'right' : 'left');
      if (Math.abs(cz - f.z) > 0.2) c.hold(cz > f.z ? 'down' : 'up');
    }
  }
}
