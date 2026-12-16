// ============================================================
//  Render de arenas 3D para "Lucha Libre Bolivia"
//  ?arena=mina|chacaltaya|estadio  &layer=far|ring|front|title
// ============================================================
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const Q = new URLSearchParams(location.search);
const ARENA = Q.get('arena') || 'estadio';
const LAYER = Q.get('layer') || 'far';
const W = +(Q.get('w') || 1920), H = +(Q.get('h') || 1080);

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = rng(ARENA.length * 1013 + 7);

// ---------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = +(Q.get('exp') || 1.0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 400);
camera.position.set(0, 5.5, 11.4);
camera.lookAt(0, 2.15, -1.6);

// ---------------------------------------------------------- etiquetas de capa
const TAGS = [];
function tag(obj, t) { obj.userData.tag = t; TAGS.push(obj); return obj; }
function applyLayer() {
  for (const o of TAGS) {
    const show = LAYER === 'title' || LAYER === 'all' ? true : o.userData.tag === LAYER || (LAYER === 'far' && o.userData.tag === 'far');
    o.traverse(c => { if (show) c.layers.set(0); else c.layers.set(2); });
  }
}

// ---------------------------------------------------------- texturas
function ctex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function noise(g, w, h, a, n = 60000, col = '0,0,0') {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${col},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
}
const RED = '#d52b1e', YEL = '#f9e300', GRN = '#007934';
function tricolorRing(g, cx, cy, r, w) {
  [[RED, -Math.PI * 0.5], [YEL, Math.PI * 0.1667], [GRN, Math.PI * 0.8333]].forEach(([c, a0]) => {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, r, a0, a0 + Math.PI * 2 / 3); g.stroke();
  });
}
function condor(g, cx, cy, s, col) { // silueta estilizada de cóndor
  g.fillStyle = col; g.beginPath();
  g.moveTo(cx, cy - 0.15 * s);
  g.bezierCurveTo(cx - 0.3 * s, cy - 0.35 * s, cx - 0.7 * s, cy - 0.3 * s, cx - 1.0 * s, cy - 0.05 * s);
  for (let i = 0; i < 5; i++) { const x = cx - 1.0 * s + i * 0.09 * s; g.lineTo(x + 0.03 * s, cy + 0.08 * s); g.lineTo(x + 0.09 * s, cy + 0.0 * s); }
  g.quadraticCurveTo(cx - 0.35 * s, cy + 0.02 * s, cx - 0.12 * s, cy + 0.12 * s);
  g.lineTo(cx - 0.08 * s, cy + 0.38 * s); g.lineTo(cx, cy + 0.3 * s); g.lineTo(cx + 0.08 * s, cy + 0.38 * s); g.lineTo(cx + 0.12 * s, cy + 0.12 * s);
  g.quadraticCurveTo(cx + 0.35 * s, cy + 0.02 * s, cx + 0.55 * s, cy + 0.0 * s);
  for (let i = 4; i >= 0; i--) { const x = cx + 1.0 * s - i * 0.09 * s; g.lineTo(x - 0.09 * s, cy + 0.0 * s); g.lineTo(x - 0.03 * s, cy + 0.08 * s); }
  g.lineTo(cx + 1.0 * s, cy - 0.05 * s);
  g.bezierCurveTo(cx + 0.7 * s, cy - 0.3 * s, cx + 0.3 * s, cy - 0.35 * s, cx, cy - 0.15 * s);
  g.fill();
  g.beginPath(); g.arc(cx, cy - 0.2 * s, 0.07 * s, 0, Math.PI * 2); g.fill();
}
const matTex = ctex(2048, 2048, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 100, w / 2, h / 2, w * 0.75); gr.addColorStop(0, '#b9bec7'); gr.addColorStop(1, '#8c929c');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  noise(g, w, h, 0.05, 160000);
  // marcas de uso
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(80,70,60,${Math.random() * 0.07})`; g.lineWidth = 8 + Math.random() * 30; g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 300, y + (Math.random() - 0.5) * 200); g.stroke(); }
  g.globalAlpha = 0.92;
  tricolorRing(g, w / 2, h / 2, 520, 60);
  g.fillStyle = 'rgba(20,24,40,0.9)'; g.beginPath(); g.arc(w / 2, h / 2, 480, 0, Math.PI * 2); g.fill();
  condor(g, w / 2, h / 2 - 140, 330, '#f2f2f2');
  g.fillStyle = YEL; g.font = 'bold 150px "Arial Black", Impact, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('LUCHA', w / 2, h / 2 + 120);
  g.fillStyle = '#ffffff'; g.font = 'bold 110px "Arial Black", Impact, Arial'; g.fillText('TRICOLOR', w / 2, h / 2 + 250);
  g.globalAlpha = 1;
  // borde
  g.strokeStyle = '#2b3550'; g.lineWidth = 60; g.strokeRect(0, 0, w, h);
});
const skirtTex = ctex(2048, 512, (g, w, h) => {
  g.fillStyle = '#0c0d12'; g.fillRect(0, 0, w, h); noise(g, w, h, 0.15, 30000, '255,255,255');
  g.fillStyle = RED; g.fillRect(0, 0, w, 22); g.fillStyle = YEL; g.fillRect(0, 22, w, 22); g.fillStyle = GRN; g.fillRect(0, 44, w, 22);
  g.fillStyle = '#f7d046'; g.font = 'bold 150px "Arial Black", Impact, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('BOLIVIA LUCHA LIBRE', w / 2, h / 2 + 30);
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = 'bold 44px Arial'; g.fillText('★ TEMPORADA 1 · CAMPEONATO TRICOLOR ★', w / 2, h - 70);
});
function bannerTex(text, bg, fg, sub) {
  return ctex(1024, 256, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); noise(g, w, h, 0.08, 8000, '255,255,255');
    g.fillStyle = fg; g.font = 'bold 96px "Arial Black", Impact, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 - (sub ? 18 : 0));
    if (sub) { g.font = 'bold 40px Arial'; g.fillText(sub, w / 2, h - 40); }
  });
}
const screenTex = (title, sub, c1, c2) => ctex(1600, 640, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; g.beginPath(); g.moveTo(Math.random() * w, 0); g.lineTo(Math.random() * w, h); g.lineTo(Math.random() * w + 80, h); g.fill(); }
  condor(g, w / 2, 190, 260, 'rgba(255,255,255,0.95)');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff'; g.font = 'bold 120px "Arial Black", Impact, Arial'; g.fillText(title, w / 2, 400);
  g.fillStyle = YEL; g.font = 'bold 56px Arial'; g.fillText(sub, w / 2, 520);
  g.fillStyle = RED; g.fillRect(0, h - 36, w / 3, 36); g.fillStyle = YEL; g.fillRect(w / 3, h - 36, w / 3, 36); g.fillStyle = GRN; g.fillRect(2 * w / 3, h - 36, w / 3, 36);
  // píxeles LED
  g.fillStyle = 'rgba(0,0,0,0.28)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h);
});
const rockTex = ctex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#5a3a26'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const s = 6 + Math.random() * 60; g.fillStyle = `hsla(${18 + Math.random() * 16},${30 + Math.random() * 25}%,${12 + Math.random() * 26}%,0.55)`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, s, s * (0.4 + Math.random() * 0.6), Math.random() * 3, 0, Math.PI * 2); g.fill(); }
  noise(g, w, h, 0.25, 120000);
  for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(210,170,90,0.35)'; g.lineWidth = 2 + Math.random() * 3; g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - 0.3) * 80; y += (Math.random() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
}, [4, 2]);
const woodTex = ctex(512, 512, (g, w, h) => {
  g.fillStyle = '#6b4526'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(${40 + Math.random() * 40},${20 + Math.random() * 25},10,${0.25 + Math.random() * 0.3})`; g.fillRect(0, y, w, 1 + Math.random() * 2); }
  noise(g, w, h, 0.2, 20000);
}, [1, 1]);
const floorTex = ctex(1024, 1024, (g, w, h) => { g.fillStyle = '#16171c'; g.fillRect(0, 0, w, h); noise(g, w, h, 0.12, 80000, '255,255,255'); }, [20, 20]);
const snowTex = ctex(1024, 1024, (g, w, h) => { g.fillStyle = '#dfe8f3'; g.fillRect(0, 0, w, h); noise(g, w, h, 0.12, 90000, '120,140,170'); }, [30, 30]);

// ---------------------------------------------------------- materiales
const M = {
  mat: new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.85 }),
  skirt: new THREE.MeshStandardMaterial({ map: skirtTex, roughness: 0.9 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xb8bcc4, metalness: 0.9, roughness: 0.28 }),
  darkSteel: new THREE.MeshStandardMaterial({ color: 0x30333a, metalness: 0.8, roughness: 0.4 }),
  black: new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.7 }),
  floor: new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55, metalness: 0.1 }),
  pad: (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 }),
  rope: (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.05 }),
  wood: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85 }),
  rock: new THREE.MeshStandardMaterial({ map: rockTex, roughness: 0.95, side: THREE.DoubleSide }),
  emit: (c, i = 3) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i })
};

// ---------------------------------------------------------- ring
const MAT_Y = 1.2, POST = 3.05, ROPES = [0.45, 0.92, 1.38], ROPE_COL = [0x0a8a3e, 0xf2d200, 0xd8261a];
function makeRope(a, b, y, col, sag = 0.035) {
  const mid = a.clone().lerp(b, 0.5); mid.y -= sag;
  const curve = new THREE.CatmullRomCurve3([a, a.clone().lerp(b, 0.25).setY(y - sag * 0.75), mid, a.clone().lerp(b, 0.75).setY(y - sag * 0.75), b]);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.03, 10, false), M.rope(col));
  m.castShadow = true; return m;
}
function makePost(x, z) {
  const g = new THREE.Group();
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, MAT_Y + 1.6, 20), M.steel); p.position.set(x, (MAT_Y + 1.6) / 2, z); p.castShadow = true; g.add(p);
  const cols = [0x0a8a3e, 0xf2d200, 0xd8261a];
  ROPES.forEach((h, i) => {
    const pad = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.3, 0.34, 4, 0.08), M.pad(cols[i]));
    pad.position.set(x - Math.sign(x) * 0.08, MAT_Y + h, z - Math.sign(z) * 0.08); pad.rotation.y = Math.PI / 4; pad.castShadow = true; g.add(pad);
  });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), M.steel); cap.position.set(x, MAT_Y + 1.6, z); g.add(cap);
  return g;
}
function buildRing() {
  const ring = new THREE.Group(), front = new THREE.Group();
  // estructura y lona
  const S = 6.6;
  const box = new THREE.Mesh(new THREE.BoxGeometry(S, MAT_Y - 0.06, S), [M.skirt, M.skirt, M.black, M.black, M.skirt, M.skirt]);
  box.position.y = (MAT_Y - 0.06) / 2; box.castShadow = true; box.receiveShadow = true; ring.add(box);
  const mat = new THREE.Mesh(new RoundedBoxGeometry(S + 0.08, 0.12, S + 0.08, 3, 0.05), [M.mat, M.mat, M.mat, M.mat, M.mat, M.mat]);
  mat.position.y = MAT_Y - 0.06; mat.receiveShadow = true; ring.add(mat);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(S - 0.02, S - 0.02), M.mat); top.rotation.x = -Math.PI / 2; top.position.y = MAT_Y + 0.002; top.receiveShadow = true; ring.add(top);
  // postes
  const P = [[-POST, -POST], [POST, -POST], [POST, POST], [-POST, POST]];
  P.forEach(([x, z]) => (z > 0 ? front : ring).add(makePost(x, z)));
  // cuerdas
  const sides = [[0, 1, ring], [1, 2, ring], [3, 0, ring], [2, 3, front]];
  for (const [i, j, grp] of sides) ROPES.forEach((h, k) => {
    const a = new THREE.Vector3(P[i][0], MAT_Y + h, P[i][1]), b = new THREE.Vector3(P[j][0], MAT_Y + h, P[j][1]);
    grp.add(makeRope(a, b, MAT_Y + h, ROPE_COL[k]));
  });
  // escaleras de acero
  for (const [x, z, r] of [[3.75, -3.75, Math.PI / 4], [-3.75, 3.6, Math.PI / 4]]) {
    const st = new THREE.Group();
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.4 * (i + 1), 0.45), M.darkSteel); b.position.set(0, 0.2 * (i + 1), -i * 0.45); b.castShadow = true; st.add(b); }
    st.position.set(x, 0, z); st.rotation.y = r + (z < 0 ? Math.PI : 0); ring.add(st);
  }
  tag(ring, 'ring'); tag(front, 'front');
  scene.add(ring); scene.add(front);
}

// ---------------------------------------------------------- público
function addCrowd(spots, opt = {}) {
  const n = spots.length;
  const body = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.19, 0.38, 3, 8), new THREE.MeshStandardMaterial({ roughness: 0.85 }), n);
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.115, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.7 }), n);
  const armsN = spots.filter(s => s.arms).length;
  const arm = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.05, 0.42, 2, 6), new THREE.MeshStandardMaterial({ roughness: 0.8 }), armsN * 2);
  const hat = opt.hat ? new THREE.InstancedMesh(new THREE.SphereGeometry(0.135, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.5 }), n) : null;
  const lamp = opt.lamp ? new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 4), M.emit(0xfff0b0, 6), n) : null;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  const skins = [0x8d5a3b, 0xa86b45, 0x6e4329, 0xc58b62, 0x5a3622, 0xb47a52];
  let ai = 0;
  spots.forEach((s, i) => {
    const h = s.stand ? 1 : 0.82;
    e.set((R() - 0.5) * 0.15, (s.ry || 0) + (R() - 0.5) * 0.5, (R() - 0.5) * 0.18); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(s.x, s.y + 0.45 * h, s.z), q, new THREE.Vector3(1, h, 1)); body.setMatrixAt(i, m4);
    c.set(s.col); { const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, hsl.s * 0.75, Math.min(hsl.l, 0.5) * (0.55 + R() * 0.35)); } body.setColorAt(i, c);
    m4.compose(new THREE.Vector3(s.x, s.y + 0.95 * h + 0.06, s.z), q, new THREE.Vector3(1, 1, 1)); head.setMatrixAt(i, m4);
    head.setColorAt(i, c.set(skins[(R() * skins.length) | 0]));
    if (hat) { m4.compose(new THREE.Vector3(s.x, s.y + 0.95 * h + 0.11, s.z), q, new THREE.Vector3(1, 1, 1)); hat.setMatrixAt(i, m4); hat.setColorAt(i, c.set(opt.hat(R))); }
    if (lamp) { m4.compose(new THREE.Vector3(s.x + (s.fx || 0) * 0.13, s.y + 0.95 * h + 0.14, s.z + (s.fz || 0.13)), q, new THREE.Vector3(1, 1, 1)); lamp.setMatrixAt(i, m4); }
    if (s.arms) for (const sd of [-1, 1]) {
      e.set(0, s.ry || 0, sd * (0.25 + R() * 0.35)); q.setFromEuler(e);
      const ox = Math.cos(s.ry || 0) * sd * 0.22, oz = -Math.sin(s.ry || 0) * sd * 0.22;
      m4.compose(new THREE.Vector3(s.x + ox, s.y + 1.15 * h, s.z + oz), q, new THREE.Vector3(1, 1, 1)); arm.setMatrixAt(ai, m4); arm.setColorAt(ai, c.set(s.col)); ai++;
    }
  });
  [body, head, arm, hat, lamp].forEach(o => { if (o) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; tag(o, 'far'); scene.add(o); } });
}
const SHIRTS = [0xd52b1e, 0xf9e300, 0x00a046, 0xffffff, 0x1e3a8a, 0x222222, 0x7c3aed, 0xf97316, 0x0ea5e9, 0x9f1239, 0x444444, 0x15803d];
function standsRect(o) { // filas rectas de gradas
  const spots = [];
  for (let r = 0; r < o.rows; r++) {
    for (let t = o.from; t <= o.to; t += o.gap) {
      if (R() < (o.empty || 0.04)) continue;
      const along = t + (R() - 0.5) * 0.12, depth = o.d0 + r * o.dr;
      const y = o.y0 + r * o.yr;
      const p = o.axis === 'x' ? { x: along, z: o.sign * depth } : { x: o.sign * depth, z: along };
      const ry = o.axis === 'x' ? (o.sign < 0 ? 0 : Math.PI) : (o.sign < 0 ? Math.PI / 2 : -Math.PI / 2);
      const fz = o.axis === 'x' ? -o.sign * 0.13 : 0, fx = o.axis === 'x' ? 0 : -o.sign;
      spots.push(Object.assign(p, { y, ry, fx, fz, stand: R() < 0.55, arms: R() < 0.3, col: o.col ? o.col(R) : SHIRTS[(R() * SHIRTS.length) | 0] }));
    }
  }
  return spots;
}
function seatTiers(o) { // gradas (bloques) para que el público no flote
  for (let r = 0; r < o.rows; r++) {
    const len = o.to - o.from + 1, depth = o.d0 + r * o.dr, y = o.y0 + r * o.yr;
    const b = new THREE.Mesh(new THREE.BoxGeometry(o.axis === 'x' ? len : o.dr, 0.12 + (r ? o.yr : 0.2), o.axis === 'x' ? o.dr : len), o.mat || M.black);
    b.position.set(o.axis === 'x' ? (o.from + o.to) / 2 : o.sign * depth, y - (0.06 + (r ? o.yr : 0.2)) / 2, o.axis === 'x' ? o.sign * depth : (o.from + o.to) / 2);
    b.receiveShadow = true; tag(b, 'far'); scene.add(b);
  }
}
function flashes(n, box) { // flashes de cámaras de fotos
  const g = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 4), M.emit(0xffffff, 18), n), m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { m4.makeTranslation(box.x0 + R() * (box.x1 - box.x0), box.y0 + R() * (box.y1 - box.y0), box.z0 + R() * (box.z1 - box.z0)); g.setMatrixAt(i, m4); }
  tag(g, 'far'); scene.add(g);
}
function signs(list, area) { // carteles de la hinchada
  list.forEach((txt, i) => {
    const t = ctex(512, 256, (g, w, h) => { g.fillStyle = ['#fff', '#f9e300', '#d52b1e', '#00a046'][i % 4]; g.fillRect(0, 0, w, h); g.fillStyle = i % 4 === 0 || i % 4 === 1 ? '#111' : '#fff'; g.font = 'bold 64px "Arial Black", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.65), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25 }));
    const p = area[i % area.length]; m.position.set(p[0], p[1], p[2]); m.rotation.y = p[3] || 0; m.rotation.z = (R() - 0.5) * 0.2;
    tag(m, 'far'); scene.add(m);
  });
}

// ---------------------------------------------------------- luces
const beamMat = (col, k = 0.25) => new THREE.ShaderMaterial({
  uniforms: { color: { value: new THREE.Color(col) }, k: { value: k } },
  vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'uniform vec3 color; uniform float k; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float edge=pow(abs(dot(vN,vV)),2.2); float along=0.12+0.88*pow(vUv.y,1.8); gl_FragColor=vec4(color*k*edge*along,1.0); }',
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
});
function spot(pos, target, col, intensity, opt = {}) {
  const l = new THREE.SpotLight(col, intensity, opt.dist || 60, opt.angle || 0.42, opt.pen || 0.5, 1.6);
  l.position.copy(pos); l.target.position.copy(target);
  if (opt.shadow) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0002; l.shadow.camera.near = 1; l.shadow.camera.far = 50; l.shadow.camera.layers.enableAll(); }
  scene.add(l); scene.add(l.target);
  if (opt.beam !== false) {
    const dir = target.clone().sub(pos), len = Math.min(dir.length() * (opt.beamLen || 1), 40);
    const r = Math.tan(opt.angle || 0.42) * len * (opt.beamW || 0.75);
    const geo = new THREE.ConeGeometry(r, len, 40, 1, true); geo.translate(0, -len / 2, 0);
    const cone = new THREE.Mesh(geo, beamMat(col, opt.beamK || 0.22)); cone.position.copy(pos);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
    tag(cone, 'far'); scene.add(cone);
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.5, 16), M.darkSteel); housing.position.copy(pos); housing.quaternion.copy(cone.quaternion); tag(housing, 'far'); scene.add(housing);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.26, 20), M.emit(col, 8)); lens.position.copy(pos).add(dir.clone().multiplyScalar(0.27)); lens.lookAt(pos.clone().add(dir)); tag(lens, 'far'); scene.add(lens);
  }
  return l;
}
function truss(y, half, col = 0x2a2d35) {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: col, metalness: 0.7, roughness: 0.45 });
  const bar = (x, z, lx, lz) => { const b = new THREE.Mesh(new THREE.BoxGeometry(lx, 0.32, lz), mat); b.position.set(x, y, z); g.add(b); };
  bar(0, -half, half * 2 + 0.32, 0.32); bar(0, half, half * 2 + 0.32, 0.32); bar(-half, 0, 0.32, half * 2); bar(half, 0, 0.32, half * 2);
  for (const [x, z] of [[-half, -half], [half, -half]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 30, 6), M.darkSteel); c.position.set(x, y + 15, z); g.add(c); }
  tag(g, 'far'); scene.add(g);
}
function ringLights(warm = 0xfff1d6, k = 1) {
  const L = [];
  const tY = 8.2, h = 3.6;
  truss(tY, h);
  for (const [x, z] of [[-h, -h], [h, -h], [-h, h], [h, h]]) L.push(spot(new THREE.Vector3(x, tY - 0.3, z), new THREE.Vector3(x * 0.15, MAT_Y, z * 0.15), warm, 75 * k, { shadow: true, angle: 0.55, pen: 0.6, beamK: 0.07, beamW: 0.6 }));
  for (const x of [-1.8, 0, 1.8]) for (const z of [-h, h]) spot(new THREE.Vector3(x, tY - 0.3, z), new THREE.Vector3(x * 0.5, MAT_Y, -z * 0.2), warm, 18 * k, { angle: 0.5, beamK: 0.035, beamW: 0.55 });
  // relleno
  const fill = new THREE.DirectionalLight(0xbfd2ff, 0.5 * k); fill.position.set(0, 6, 14); fill.target.position.set(0, 1, 0); scene.add(fill.target); scene.add(fill);
  return L;
}
function standardArenaBits(o) {
  // piso
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), o.floorMat || M.floor); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; tag(fl, 'far'); scene.add(fl);
  // colchonetas alrededor
  const mats = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 13.5), new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.9 })); mats.rotation.x = -Math.PI / 2; mats.position.y = 0.01; mats.receiveShadow = true; tag(mats, 'far'); scene.add(mats);
  // valla de protección
  const bx = 8.6, bz = 7.6, bh = 1.1;
  const bt = o.barrierTex || bannerTex('¡VAMOS BOLIVIA!', '#0d2b6b', '#ffffff', 'LUCHA LIBRE · TEMPORADA 1');
  const bm = new THREE.MeshStandardMaterial({ map: bt, roughness: 0.6 });
  const seg = (x, z, lx, lz) => { const b = new THREE.Mesh(new THREE.BoxGeometry(lx, bh, lz), [M.black, M.black, M.black, M.black, bm, bm]); if (lz > lx) b.material = [bm, bm, M.black, M.black, M.black, M.black]; b.position.set(x, bh / 2, z); b.castShadow = true; b.receiveShadow = true; tag(b, 'far'); scene.add(b); };
  for (let x = -bx + 1.5; x < bx; x += 3) seg(x, -bz, 3, 0.25);
  for (let z = -bz + 1.5; z < bz + 2; z += 3) { seg(-bx, z, 0.25, 3); seg(bx, z, 0.25, 3); }
  // mesa de comentaristas
  const table = new THREE.Group();
  const tb = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 0.9), new THREE.MeshStandardMaterial({ map: bannerTex('TRANSMISIÓN EN VIVO', '#111', '#f9e300'), roughness: 0.6 })); tb.position.y = 0.45; table.add(tb);
  for (const x of [-1, 0.2]) { const mon = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.38, 0.05), M.emit(0x5ab0ff, 1.2)); mon.position.set(x, 1.12, 0.1); mon.rotation.x = -0.2; table.add(mon); }
  table.position.set(-5.6, 0, 4.2); table.rotation.y = Math.PI / 2.4; tag(table, 'far'); scene.add(table);
}
function stageAndScreen(o) {
  const sx = o.x ?? -1.5, sz = o.z ?? -15.5;
  const stage = new THREE.Mesh(new THREE.BoxGeometry(12, 1.0, 5), new THREE.MeshStandardMaterial({ color: 0x15161b, roughness: 0.4, metalness: 0.3 })); stage.position.set(sx, 0.5, sz); stage.receiveShadow = true; tag(stage, 'far'); scene.add(stage);
  // rampa
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 8.5), new THREE.MeshStandardMaterial({ color: 0x1b1d24, roughness: 0.5, metalness: 0.2 }));
  ramp.position.set(sx - 2.6, 0.5, sz + 6.6); ramp.rotation.x = 0.12; ramp.receiveShadow = true; tag(ramp, 'far'); scene.add(ramp);
  for (const s of [-1, 1]) { const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 8.5), M.emit(o.led || 0xf9e300, 4)); led.position.set(sx - 2.6 + s * 1.3, 0.58, sz + 6.6); led.rotation.x = 0.12; tag(led, 'far'); scene.add(led); }
  // pantalla gigante
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(13, 5.2), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: o.screen, emissiveIntensity: o.screenK || 1.25 }));
  scr.position.set(sx, 6.3, sz - 2.2); tag(scr, 'far'); scene.add(scr);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(13.4, 5.6, 0.3), M.black); frame.position.set(sx, 6.3, sz - 2.4); tag(frame, 'far'); scene.add(frame);
  // paneles LED laterales
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), M.emit([0xd52b1e, 0xf9e300, 0x00a046][(k + (s > 0 ? 1 : 0)) % 3], 1.6));
    p.position.set(sx + s * (7.8 + (k % 2) * 1.7), 1.8 + Math.floor(k / 2) * 1.3, sz - 2.1); tag(p, 'far'); scene.add(p);
  }
  // postes de pirotecnia con chispas
  for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.5, 12), M.darkSteel); c.position.set(sx + s * 5.4, 1.25, sz + 1.6); tag(c, 'far'); scene.add(c);
    if (o.pyro) {
      const sp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 4, 3), M.emit(0xffc35a, 14), 240), m4 = new THREE.Matrix4();
      for (let i = 0; i < 240; i++) { const t = R(), a = R() * 6.28, r = t * 0.6 * R(); m4.makeTranslation(sx + s * 5.4 + Math.cos(a) * r, 1.5 + t * 4.5, sz + 1.6 + Math.sin(a) * r); sp.setMatrixAt(i, m4); }
      tag(sp, 'far'); scene.add(sp);
    }
  }
  // luces de escenario barriendo
  for (const [x, col] of [[-5, 0xd52b1e], [-2, 0xf9e300], [1, 0x00c853], [4, 0x3b82f6]]) spot(new THREE.Vector3(sx + x, 10.5, sz - 1.5), new THREE.Vector3(sx + x * 2.4 + (R() - 0.5) * 6, 0, sz + 8 + R() * 6), col, 40, { angle: 0.18, beamK: 0.35, beamW: 0.8 });
}

// ---------------------------------------------------------- ARENAS
function arenaEstadio() {
  scene.background = new THREE.Color(0x05070e);
  scene.fog = new THREE.FogExp2(0x0a0f22, 0.012);
  standardArenaBits({});
  stageAndScreen({ screen: screenTex('GRAN FINAL', 'CAMPEONATO TRICOLOR · LA PAZ', '#1a0b4a', '#b0121b'), pyro: true });
  ringLights();
  // gradas: atrás e laterales (muchas filas)
  const rowsBack = { axis: 'x', sign: -1, from: -30, to: 30, gap: 0.6, d0: 21, dr: 0.85, y0: 1.2, yr: 0.55, rows: 26 };
  const left = { axis: 'z', sign: -1, from: -20, to: 12, gap: 0.6, d0: 11, dr: 0.85, y0: 1.2, yr: 0.55, rows: 26 };
  const right = Object.assign({}, left, { sign: 1 });
  const tierMat = new THREE.MeshStandardMaterial({ color: 0x1c2233, roughness: 0.9 });
  [rowsBack, left, right].forEach(o => { o.mat = tierMat; seatTiers(o); addCrowd(standsRect(o)); });
  // banderas gigantes
  const flagT = ctex(512, 340, (g, w, h) => { g.fillStyle = RED; g.fillRect(0, 0, w, h / 3); g.fillStyle = YEL; g.fillRect(0, h / 3, w, h / 3); g.fillStyle = GRN; g.fillRect(0, 2 * h / 3, w, h / 3); });
  for (const [x, y, z, ry] of [[-10.6, 6, -8, Math.PI / 2], [10.6, 7, -4, -Math.PI / 2], [-14, 10, -27, 0], [12, 9, -27, 0], [-10.6, 9, 2, Math.PI / 2]]) {
    const geo = new THREE.PlaneGeometry(4, 2.6, 20, 6); const pa = geo.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 1.6) * 0.18);
    const f = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: flagT, side: THREE.DoubleSide, roughness: 0.7, emissive: 0xffffff, emissiveMap: flagT, emissiveIntensity: 0.15 }));
    f.position.set(x, y, z); f.rotation.y = ry; tag(f, 'far'); scene.add(f);
  }
  signs(['¡CÓNDOR!', 'TRICOLOR', 'BOLIVIA', '¡3-2-1!', 'LA PAZ', 'ORURO', 'COCHA', 'SANTA CRUZ'], [[-6, 4.6, -21.5], [5, 6.2, -23], [9, 3.8, -21.3], [-10.8, 4.3, -5, Math.PI / 2], [10.8, 5.5, -9, -Math.PI / 2], [-12, 6, 6, Math.PI / 2], [12.2, 7, 3, -Math.PI / 2], [-14, 8, -26]]);
  flashes(260, { x0: -30, x1: 30, y0: 2, y1: 16, z0: -40, z1: -21 });
  flashes(180, { x0: -33, x1: -11, y0: 2, y1: 16, z0: -20, z1: 12 });
  flashes(180, { x0: 11, x1: 33, y0: 2, y1: 16, z0: -20, z1: 12 });
  // torres de iluminación del estadio
  for (const [x, z] of [[-24, -34], [24, -34]]) {
    const tw = new THREE.Mesh(new THREE.BoxGeometry(0.6, 30, 0.6), M.darkSteel); tw.position.set(x, 15, z); tag(tw, 'far'); scene.add(tw);
    const pnl = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), M.emit(0xfff6e0, 9)); pnl.position.set(x, 30, z + 0.4); tag(pnl, 'far'); scene.add(pnl);
  }
  // confeti tricolor en el aire
  const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.05), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.25 }), 900);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), cc = new THREE.Color();
  for (let i = 0; i < 900; i++) { e.set(R() * 6, R() * 6, R() * 6); q.setFromEuler(e); m4.compose(new THREE.Vector3((R() - 0.5) * 34, 4 + R() * 12, -28 + R() * 22), q, new THREE.Vector3(1, 1, 1)); conf.setMatrixAt(i, m4); conf.setColorAt(i, cc.set([0xd52b1e, 0xf9e300, 0x00a046, 0xffffff][i % 4])); }
  tag(conf, 'far'); scene.add(conf);
  const hemi = new THREE.HemisphereLight(0x4a5a9a, 0x0a0a12, 0.3); scene.add(hemi);
  for (const [x, z, c] of [[-16, -12, 0x6a5cff], [16, -12, 0xff4d6d], [0, -26, 0x4dd2ff]]) { const p = new THREE.PointLight(c, 260, 45, 1.6); p.position.set(x, 12, z); scene.add(p); }
}

function arenaMina() {
  scene.background = new THREE.Color(0x070402);
  scene.fog = new THREE.FogExp2(0x1c0f06, 0.03);
  standardArenaBits({ barrierTex: bannerTex('SOCAVÓN SLAM', '#3a1a08', '#ffb347', 'COLISEO MINERO · POTOSÍ') });
  stageAndScreen({ screen: screenTex('SOCAVÓN SLAM', 'COLISEO MINERO · CERRO RICO DE POTOSÍ', '#3b1404', '#a3460f'), led: 0xff9a2e, screenK: 1.0 });
  ringLights(0xffe2b8, 0.95);
  // cueva: paredes de roca
  const cave = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 30, 96, 24, true), M.rock);
  const pa = cave.geometry.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pa.count; i++) {
    v.fromBufferAttribute(pa, i); const a = Math.atan2(v.z, v.x);
    const d = 1 + 0.08 * Math.sin(a * 7 + v.y * 0.4) + 0.06 * Math.sin(a * 17 - v.y * 0.9) + (R() - 0.5) * 0.04;
    pa.setXYZ(i, v.x * d, v.y, v.z * d);
  }
  cave.geometry.computeVertexNormals(); cave.position.set(0, 13, -6); tag(cave, 'far'); scene.add(cave);
  const roof = new THREE.Mesh(new THREE.SphereGeometry(31, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.rock); roof.position.set(0, 27, -6); tag(roof, 'far'); scene.add(roof);
  // vigas de madera (arcos de soporte)
  for (const z of [-26, -18, -10, 4]) {
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 16, 0.6), M.wood); p.position.set(s * 16, 8, z); p.castShadow = true; tag(p, 'far'); scene.add(p); }
    const b = new THREE.Mesh(new THREE.BoxGeometry(33, 0.7, 0.7), M.wood); b.position.set(0, 16, z); tag(b, 'far'); scene.add(b);
  }
  // lámparas mineras colgantes
  for (const [x, z] of [[-11, -24], [-4, -24], [4, -24], [11, -24], [-13, -12], [13, -12], [-13, -2], [13, -2]]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4), M.black); cord.position.set(x, 14, z); tag(cord, 'far'); scene.add(cord);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), M.emit(0xffb347, 10)); bulb.position.set(x, 11.9, z); tag(bulb, 'far'); scene.add(bulb);
    const pl = new THREE.PointLight(0xff9a40, 70, 18, 1.8); pl.position.set(x, 11.6, z); scene.add(pl);
  }
  // público minero (con casco y lámpara)
  const tierMat = new THREE.MeshStandardMaterial({ map: rockTex, roughness: 1 });
  const back = { axis: 'x', sign: -1, from: -14, to: 14, gap: 0.62, d0: 20.5, dr: 0.9, y0: 1.1, yr: 0.6, rows: 9, mat: tierMat };
  const left = { axis: 'z', sign: -1, from: -18, to: 8, gap: 0.62, d0: 10.5, dr: 0.9, y0: 1.1, yr: 0.6, rows: 9, mat: tierMat };
  const right = Object.assign({}, left, { sign: 1 });
  const mcol = (r) => [0x2f5aa8, 0xff8c1a, 0x444444, 0x5b3a1e, 0x1f6f3a, 0x8a1c1c][(r() * 6) | 0];
  [back, left, right].forEach(o => { seatTiers(o); o.col = mcol; addCrowd(standsRect(o), { hat: (r) => r() < 0.75 ? 0xf2c100 : 0xf5f5f5, lamp: true }); });
  // barriles y carro minero
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0xa4441a, roughness: 0.55, metalness: 0.45 });
  for (const [x, z, y] of [[-8.6, -4, 0], [-8.6, -3.2, 0], [-8.6, -3.6, 0.95], [8.5, 1, 0], [8.4, 1.8, 0], [8.4, -6, 0], [-7.2, -9.2, 0], [-6.4, -9.3, 0], [3, -9.4, 0]]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.95, 20), barrelMat); b.position.set(x, y + 0.475, z); b.castShadow = true; tag(b, 'far'); scene.add(b);
    for (const yy of [0.2, 0.75]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.385, 0.025, 6, 24), M.darkSteel); ring.rotation.x = Math.PI / 2; ring.position.set(x, y + yy, z); tag(ring, 'far'); scene.add(ring); }
  }
  const cart = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.1), new THREE.MeshStandardMaterial({ color: 0x5b5146, metalness: 0.6, roughness: 0.6 })); body.position.y = 0.75; cart.add(body);
  const ore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 1), new THREE.MeshStandardMaterial({ color: 0x8a8a8a, metalness: 0.8, roughness: 0.35 })); ore.scale.set(1.3, 0.5, 0.9); ore.position.y = 1.2; cart.add(ore);
  for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 16), M.darkSteel); w.rotation.x = Math.PI / 2; w.position.set(x, 0.22, z); cart.add(w); }
  cart.position.set(9.6, 0, -10); cart.rotation.y = 0.4; tag(cart, 'far'); scene.add(cart);
  for (const s of [-0.5, 0.5]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 30), M.steel); r.position.set(10.5 + s, 0.03, -10); tag(r, 'far'); scene.add(r); }
  flashes(60, { x0: -14, x1: 14, y0: 2, y1: 7, z0: -29, z1: -21 });
  const hemi = new THREE.HemisphereLight(0x8a5a30, 0x0a0502, 0.5); scene.add(hemi);
}

function arenaChacaltaya() {
  // cielo estrellado
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 24), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, map: ctex(4096, 2048, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#01030c'); gr.addColorStop(0.42, '#08133a'); gr.addColorStop(0.5, '#1d3b75'); gr.addColorStop(0.53, '#0a1430'); gr.addColorStop(1, '#01030c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const y = Math.random() * h * 0.5; g.fillStyle = `rgba(255,255,255,${Math.random() * Math.random()})`; g.fillRect(Math.random() * w, y, Math.random() < 0.05 ? 2.5 : 1.2, Math.random() < 0.05 ? 2.5 : 1.2); }
    // vía láctea
    for (let i = 0; i < 26000; i++) { const t = Math.random(), x = t * w, y = h * 0.12 + Math.sin(t * 6.28) * h * 0.12 + (Math.random() - 0.5) * 120 * Math.random(); g.fillStyle = `rgba(${200 + Math.random() * 55},${200 + Math.random() * 40},255,${Math.random() * 0.25})`; g.fillRect(x, y, 1.5, 1.5); }
  }) }));
  sky.rotation.y = 1.2; tag(sky, 'far'); scene.add(sky);
  scene.fog = new THREE.FogExp2(0x0b1630, 0.0045);
  // luna
  const moon = new THREE.Mesh(new THREE.SphereGeometry(4, 32, 16), new THREE.MeshBasicMaterial({ color: 0xf2f4ff, fog: false })); moon.position.set(60, 70, -150); tag(moon, 'far'); scene.add(moon);
  standardArenaBits({ floorMat: new THREE.MeshStandardMaterial({ map: snowTex, roughness: 0.8 }), barrierTex: bannerTex('CUMBRE 5.300 m', '#0b2a52', '#cfe8ff', 'CHACALTAYA · LA PAZ') });
  stageAndScreen({ screen: screenTex('NOCHE EN LA CUMBRE', 'CHACALTAYA · 5.300 m s.n.m.', '#04193d', '#1b6fb0'), led: 0x6fd0ff });
  ringLights(0xeef4ff, 1);
  // montañas nevadas
  const mtnMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI * 0.95 + i / 15 * Math.PI * 0.9, dist = 75 + R() * 50, hgt = 22 + R() * 34;
    const geo = new THREE.ConeGeometry(18 + R() * 16, hgt, 28, 10); const p = geo.attributes.position; const cols = [];
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k), n = (R() - 0.5) * 2.4; p.setX(k, p.getX(k) + n); p.setZ(k, p.getZ(k) + (R() - 0.5) * 2.4);
      const tt = (y + hgt / 2) / hgt; const snow = tt > 0.45 + (R() - 0.5) * 0.15;
      if (snow) cols.push(0.88, 0.92, 1.0); else cols.push(0.18, 0.2, 0.26);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mtnMat); m.position.set(Math.cos(a) * dist, hgt / 2 - 4, Math.sin(a) * dist - 10); tag(m, 'far'); scene.add(m);
  }
  const moonL = new THREE.DirectionalLight(0x9db8ff, 1.1); moonL.position.set(60, 70, -150); scene.add(moonL);
  // antena de radio de celosía
  const tower = new THREE.Group(), tm = new THREE.MeshStandardMaterial({ color: 0xc9ced8, metalness: 0.6, roughness: 0.4 });
  const TH = 26;
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, TH), tm); leg.position.set(x * 0.9, TH / 2, z * 0.9); tower.add(leg); }
  for (let y = 1; y < TH; y += 1.3) for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) {
    const p1 = new THREE.Vector3(a[0] * 0.9, y, a[1] * 0.9), p2 = new THREE.Vector3(b[0] * 0.9, y + 1.3, b[1] * 0.9);
    const d = p2.clone().sub(p1); const br = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, d.length()), tm);
    br.position.copy(p1).add(p2).multiplyScalar(0.5); br.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); tower.add(br);
  }
  const red = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), M.emit(0xff1a1a, 16)); red.position.y = TH + 0.3; tower.add(red);
  const red2 = red.clone(); red2.position.y = TH * 0.6; tower.add(red2);
  tower.position.set(15, 0, -22); tag(tower, 'far'); scene.add(tower);
  // observatorio
  const obs = new THREE.Group();
  const ob = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 2.6, 24), new THREE.MeshStandardMaterial({ color: 0xd8dde6, roughness: 0.7 })); ob.position.y = 1.3; obs.add(ob);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xeef1f6, metalness: 0.5, roughness: 0.3 })); dome.position.y = 2.6; obs.add(dome);
  obs.position.set(-17, 0, -26); tag(obs, 'far'); scene.add(obs);
  // público abrigado sobre gradas metálicas
  const tierMat = new THREE.MeshStandardMaterial({ color: 0x3a4154, metalness: 0.5, roughness: 0.5 });
  const back = { axis: 'x', sign: -1, from: -12, to: 12, gap: 0.62, d0: 20.5, dr: 0.9, y0: 1.1, yr: 0.55, rows: 8, mat: tierMat };
  const left = { axis: 'z', sign: -1, from: -16, to: 8, gap: 0.62, d0: 10.5, dr: 0.9, y0: 1.1, yr: 0.55, rows: 8, mat: tierMat };
  const right = Object.assign({}, left, { sign: 1 });
  const jackets = (r) => [0xd52b1e, 0xf9e300, 0x00a046, 0x1e40af, 0xf97316, 0xe11d48, 0x0ea5e9, 0xffffff, 0x7c3aed][(r() * 9) | 0];
  [back, left, right].forEach(o => { seatTiers(o); o.col = jackets; addCrowd(standsRect(o), { hat: (r) => [0xd52b1e, 0xf9e300, 0x00a046, 0x222222, 0xffffff][(r() * 5) | 0] }); });
  // nieve cayendo
  const sn = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 4, 3), new THREE.MeshBasicMaterial({ color: 0xffffff }), 2500), m4 = new THREE.Matrix4();
  for (let i = 0; i < 2500; i++) { m4.makeTranslation((R() - 0.5) * 50, R() * 16, -30 + R() * 38); sn.setMatrixAt(i, m4); }
  tag(sn, 'far'); scene.add(sn);
  flashes(90, { x0: -12, x1: 12, y0: 2, y1: 7, z0: -28, z1: -21 });
  const hemi = new THREE.HemisphereLight(0x6f8fd8, 0x1a2030, 0.6); scene.add(hemi);
}

// ---------------------------------------------------------- construir
({ estadio: arenaEstadio, mina: arenaMina, chacaltaya: arenaChacaltaya })[ARENA]();
buildRing();
if (LAYER === 'title') {
  camera.fov = 46; camera.updateProjectionMatrix();
  camera.position.set(4.8, 2.1, 7.4); camera.lookAt(1.2, 3.6, -6);
}
applyLayer();
camera.layers.set(0);

camera.updateMatrixWorld(true);
const pv = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
window.CAM = Array.from(pv.elements);

if (LAYER === 'far' || LAYER === 'title' || LAYER === 'all') {
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(1); composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  if (Q.get('dof') !== '0') composer.addPass(new BokehPass(scene, camera, { focus: LAYER === 'title' ? 6.5 : 12.5, aperture: +(Q.get('ap') || 0.0013), maxblur: 0.006 }));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), +(Q.get('bloom') || 0.42), 0.55, 0.9));
  composer.addPass(new OutputPass());
  composer.render();
} else {
  scene.background = null; renderer.setClearColor(0x000000, 0);
  renderer.render(scene, camera);
}
window.DONE = true;
