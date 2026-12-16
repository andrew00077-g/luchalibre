// =====================================================================
//  CUERDAS DEL RING con física visual: se dibujan cada cuadro y vibran
//  (onda amortiguada con el punto de contacto donde rebotó o cayó el luchador)
//  - traseras y laterales: detrás de los luchadores    - delanteras: delante (bajo los esquineros)
// =====================================================================
const ROPE_H = [MAT_Y + 1.25, MAT_Y + 0.85, MAT_Y + 0.45];
const ROPE_COL = [[0xd52b1e, 0xff6a58, 0x5a0c06], [0xf9d600, 0xfff08a, 0x6a5400], [0x008c3c, 0x40d07a, 0x003416]];
const RP = 3.05;
class Ropes {
  constructor(S) {
    this.S = S;
    this.back = S.add.graphics().setDepth(LAYER.ring + 0.5);
    this.front = S.add.graphics().setDepth(LAYER.front - 0.5);
    // lados: 0 trasera (z=-RP), 1 izquierda (x=-RP), 2 derecha (x=+RP), 3 delantera (z=+RP)
    this.sides = [0, 1, 2, 3].map(() => ({ amp: 0, t0: 0.5, ph: 0, rope: -1 }));
  }
  // golpe a una cuerda: lado, posición a lo largo (0..1), fuerza en metros
  hit(side, t0, amp, rope = -1) {
    const s = this.sides[side]; if (amp < s.amp * 0.6) return;
    s.amp = amp; s.t0 = Phaser.Math.Clamp(t0, 0.08, 0.92); s.ph = 0; s.rope = rope;
  }
  // el luchador choca/rebota o cae cerca de un borde
  bump(f, amp = 0.16) {
    const tz = (f.z + RP) / (2 * RP), tx = (f.x + RP) / (2 * RP);
    if (f.x > RING.x1 - 0.3) this.hit(2, tz, amp);
    else if (f.x < RING.x0 + 0.3) this.hit(1, tz, amp);
    if (f.z > RING.z1 - 0.35) this.hit(3, tx, amp);
    else if (f.z < RING.z0 + 0.35) this.hit(0, tx, amp);
  }
  update(dt) {
    for (const s of this.sides) { if (s.amp > 0.002) { s.ph += dt * 26; s.amp *= Math.exp(-dt * 3.2); } else s.amp = 0; }
    this.draw();
  }
  // punto del lado en el parámetro t con desplazamiento d (hacia afuera del ring)
  pt(side, t, y, d) {
    const u = -RP + 2 * RP * t;
    if (side === 0) return proj(u, y, -RP - d);
    if (side === 3) return proj(u, y, RP + d);
    if (side === 1) return proj(-RP - d, y, u);
    return proj(RP + d, y, u);
  }
  strand(g, side, k, s, w) {
    const N = 16, pts = [];
    const shape = (t) => (t < s.t0 ? t / s.t0 : (1 - t) / (1 - s.t0));
    for (let i = 0; i <= N; i++) {
      const t = i / N; let d = 0;
      if (s.amp > 0) d = s.amp * shape(t) * Math.cos(s.ph) * (s.rope < 0 || s.rope === k ? 1 : 0.55);
      const p = this.pt(side, t, ROPE_H[k] - Math.abs(d) * 0.15, d); pts.push({ x: Math.round(p.x), y: Math.round(p.y) });
    }
    const C = ROPE_COL[k];
    g.lineStyle(w + 2, 0x0a0a0e, 1); g.strokePoints(pts.map(p => ({ x: p.x, y: p.y + 1 })));
    g.lineStyle(w, C[0], 1); g.strokePoints(pts);
    if (w >= 3) { g.lineStyle(1, C[1], 0.9); g.strokePoints(pts.map(p => ({ x: p.x, y: p.y - 1 }))); }
  }
  draw() {
    const b = this.back, f = this.front; b.clear(); f.clear();
    for (let k = 0; k < 3; k++) {
      this.strand(b, 0, k, this.sides[0], 3);
      this.strand(b, 1, k, this.sides[1], 2);
      this.strand(b, 2, k, this.sides[2], 2);
      this.strand(f, 3, k, this.sides[3], 4);
    }
  }
}
