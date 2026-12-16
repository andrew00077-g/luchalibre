// =====================================================================
//  LUCHADORES CON SPRITES (pixel art): cuadros por animación + objetos en la mano
//  Unidades internas: 1000 = altura del luchador de pie (escala = alto en px / 1000)
// =====================================================================
const REF_H = 1000;
const SIZE = { condor: 1.0, capataz: 1.0, ingeniero: 1.0, general: 1.04, chicote: 0.88, diabla: 0.92, dorada: 0.88, canela: 0.88, referee: 0.96 };
const charScale = (key, h) => h / REF_H;

class RigView extends Phaser.GameObjects.Container {
  constructor(scene, key, opts = {}) {
    super(scene, 0, 0);
    scene.add.existing(this);
    this.key = key; this.skin = opts.skin || (CHARS[key] && CHARS[key].skinKey) || key;
    this.S = SPR[this.skin];
    this.kIn = REF_H / this.S.standH * (SIZE[key] || 1);
    this.propImg = scene.add.image(0, 0, 'prop_baton').setVisible(false);
    this.img = scene.add.image(0, 0, 'sp_' + this.S.anims.idle[0]);
    this.add(this.img); this.add(this.propImg);
    this.anim = 'idle'; this.fi = 0; this.prop = null; this.propOpts = {};
    this.bob = 0; this.sq = 1; this.tilt = 0; this.ang = RigPoses.guard;
    this.setFrameName(this.S.anims.idle[0]);
  }
  setSkin(skin) { this.skin = skin; this.S = SPR[skin]; this.kIn = REF_H / this.S.standH * (SIZE[this.key] || 1); this.setAnim(this.anim, 0, true); return this; }
  setFrameName(nm) {
    if (this._nm === nm) return; this._nm = nm;
    const F = this.S.frames[nm]; this.fk = F.k || 1; this.img.setTexture('sp_' + nm).setOrigin(F.ox, F.oy);
  }
  // anim: nombre; k: número de cuadro (entero) o progreso 0..1 si prog=true
  setAnim(anim, k = 0, prog = false) {
    const A = this.S.anims[anim] || this.S.anims.idle; this.anim = anim;
    const i = prog ? Math.min(A.length - 1, Math.floor(k * A.length)) : ((Math.floor(k) % A.length) + A.length) % A.length;
    this.fi = i; this.setFrameName(A[i]); this.layout(); return this;
  }
  layout() {
    const kk = this.kIn * (this.fk || 1) * SPR_TEXK;
    this.img.setPosition(0, -this.bob).setScale(kk / this.sq * (this._flipIn || 1), kk * this.sq).setRotation(this.tilt);
    this.propImg.setVisible(!!this.prop && !SPRITE_WEAPONS.includes(this.anim));
    if (this.prop) {
      const P = this.prop, pi = this.propImg, s = this.kIn * 0 + 1;
      const sc = (REF_H * 0.0042) * (P.scale || 1);
      if (P.over) pi.setPosition(0, -REF_H * 1.02).setRotation(P.rot || 0).setOrigin(0.5, 0.9).setScale(sc * 1.25);
      else {
        const swing = this.anim === 'punch' || this.anim === 'punch2' ? -0.2 : -1.1;
        pi.setPosition(REF_H * 0.3, -REF_H * 0.58).setRotation(swing + (P.rot || 0)).setOrigin(PROPS[P.name] ? PROPS[P.name].gx : 0.2, PROPS[P.name] ? PROPS[P.name].gy : 0.5).setScale(sc);
      }
    }
  }
  // compatibilidad con las poses de antes: { anim: 'victory' } o nombre
  setPose(a) {
    if (typeof a === 'string') return this.setAnim(a);
    this.ang = a;
    if (a && a.anim) this.setAnim(a.anim, a.k || 0, !!a.prog);
    return this;
  }
  setProp(name, opts = {}) {
    if (!name) { this.prop = null; this.propImg.setVisible(false); return this; }
    if (!this.prop || this.prop.name !== name) this.propImg.setTexture('prop_' + name);
    this.prop = { name, over: !!opts.over, rot: opts.rot || 0, scale: opts.scale || 1 };
    this.propImg.setVisible(!SPRITE_WEAPONS.includes(this.anim)); this.moveTo(this.propImg, opts.over ? 1 : 1); this.layout(); return this;
  }
  get hand() { return { x: REF_H * 0.42, y: -REF_H * 0.7 }; }
  setTint(c) { this.img.setTint(c); return this; }
  setTintFill(c) { this.img.setTintFill(c); return this; }
  clearTint() { this.img.clearTint(); return this; }
  setBlendModeAll(b) { this.img.setBlendMode(b); this.propImg.setBlendMode(b); return this; }
}

const SPRITE_WEAPONS = ['chair', 'hammer', 'barrel', 'table'];
const LYING_ANIMS = ['down', 'ko', 'fall', 'getup'];
const RigPoses = {
  guard: { anim: 'idle' }, raise: { anim: 'victory' }, flex: { anim: 'taunt' }, point: { anim: 'special' }, relax: { anim: 'idle' }
};
const mix = (A, B, k) => (k > 0.5 ? B : A);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// ¿qué cuadro mostrar según el estado del luchador?  ->  { anim, k, prog, bob, sq, tilt }
function spriteFrame(f, now) {
  const st = f.state, t = f.t, ph = f.walkPh, pose = f.pose, S = SPR[f.view ? f.view.root.skin : f.key] || SPR[f.key];
  const many = (a) => S.anims[a] && S.anims[a].length > 1;
  const breath = Math.sin(now / 300 + f.side * 2);
  const idle = { anim: 'idle', k: now / 1000 * 6, bob: breath * 2 };
  const walk = many('walk') ? { anim: 'walk', k: ph / Math.PI * 1.0 } : { anim: 'walk', bob: Math.abs(Math.sin(ph)) * 22, tilt: Math.sin(ph) * 0.035 };
  const run = many('run') ? { anim: 'run', k: ph / Math.PI * 1.0 } : { anim: 'run', bob: Math.abs(Math.sin(ph)) * 30, tilt: 0.05 };
  const has = (a) => !!S.anims[a];
  const pick = (a, fb) => (has(a) ? a : fb);
  const wpn = f.weapon && has(f.weapon.type) && SPRITE_WEAPONS.includes(f.weapon.type) ? f.weapon.type : null;
  if (f._tableT && now < f._tableT && has('table')) return { anim: 'table' };
  if (wpn && ['idle', 'walk', 'run', 'enter'].includes(st)) return { anim: wpn, bob: st === 'idle' ? breath * 2 : Math.abs(Math.sin(ph)) * 16, tilt: st === 'idle' ? 0 : Math.sin(ph) * 0.03 };
  if (!wpn && f.weapon && f.weapon.type === 'barrel' && ['idle', 'walk', 'run'].includes(st)) return { anim: 'victory', bob: st === 'idle' ? 0 : Math.abs(Math.sin(ph)) * 18 };
  switch (st) {
    case 'punch':
      if (wpn) return { anim: wpn, tilt: t < 0.1 ? -0.12 : Math.min(0.28, (t - 0.1) * 2.2), bob: t < 0.1 ? 10 : 0 };
      if (f.weapon || f._thrown) return { anim: f.t < 0.08 ? 'idle' : 'punch' };
      if (f.combo === 1) return { anim: t < 0.04 || t > 0.24 ? 'idle' : 'punch' };
      if (f.combo === 2) return { anim: t < 0.04 || t > 0.24 ? 'idle' : 'punch2' };
      return { anim: t < 0.05 || t > 0.4 ? 'idle' : 'special', k: clamp01((t - 0.05) / 0.3), prog: true };
    case 'kick': return { anim: t < 0.05 || t > 0.42 ? 'idle' : 'kick' };
    case 'walk': return walk;
    case 'run': case 'whipped': return run;
    case 'idle': return idle;
    case 'clothes': return { anim: 'punch' };
    case 'whiff': return { anim: 'punch', tilt: 0.12 };
    case 'taunt': return { anim: 'taunt', k: now / 1000 * 5, bob: Math.abs(Math.sin(t * 8)) * 10 };
    case 'celebrate': case 'top': return { anim: 'victory', k: now / 1000 * 4, bob: Math.abs(Math.sin(t * 6)) * 14 };
    case 'hurt': return t < 0.2 || !has('stagger') ? { anim: 'hurt', k: t * 8, tilt: -0.12 * clamp01(1 - t * 3) } : { anim: 'stagger' };
    case 'stunned': return { anim: pick('stagger', 'hurt'), tilt: Math.sin(t * 4) * 0.06 };
    case 'down': return has('down') ? { anim: f.y > 0.15 ? 'fall' : 'down' } : { anim: 'hurt' };
    case 'pinned': return { anim: pick('down', 'hurt') };
    case 'ko': return { anim: pick('ko', 'hurt') };
    case 'getup': return has('getup') ? { anim: t < 0.5 ? 'getup' : 'idle', k: clamp01(t / 0.5), prog: true } : { anim: 'hurt' };
    case 'grapple': return { anim: 'punch2' };
    case 'grappled': return { anim: pick('stagger', 'hurt') };
    case 'pinning': return { anim: 'block' };
    case 'climb': return has('climb') ? { anim: 'climb', k: now / 1000 * 3, bob: Math.sin(now / 160) * 6 } : { anim: 'jump', bob: 0 };
    case 'enter': if (f.entering && pose === 'walk') return walk; if (!f.entering && pose === 'wide') return { anim: 'taunt', k: now / 1000 * 4 }; return idle;
  }
  switch (pose) {
    case 'kick': return { anim: 'kick' };
    case 'jump': return { anim: 'jump' };
    case 'wide': return { anim: 'punch2' };
    case 'hurt': return { anim: 'hurt' };
    case 'attack': return { anim: 'special', k: now / 1000 * 8 };
    case 'angry': return { anim: 'block' };
    case 'charge': return run;
    case 'lift': return { anim: 'victory' };
    case 'smash': return { anim: 'punch' };
    case 'swing': return { anim: 'punch' };
    case 'whistle': return { anim: 'taunt' };
    case 'climb': return has('climb') ? { anim: 'climb', k: now / 1000 * 3 } : { anim: 'jump' };
    case 'walk': return walk;
  }
  return idle;
}

// =====================================================================
//  LUCHADOR VIVO PARA LA INTERFAZ (portada, menú, selección, cara a cara)
//  - reproduce su animación real a 10 FPS (guardia, burla, victoria)
//  - respiración procedural (scaleY 1.5%), balanceo suave y flotación
//  - entrada deslizante con desaceleración, aura del color de su esquina y sombra paralela
//  - confirm(): destello blanco + golpe de cámara + pose de festejo
// =====================================================================
class LiveFighter {
  constructor(scene, key, o = {}) {
    this.S = scene; this.key = key; this.o = o;
    this.skin = o.skin || (key === 'condor' ? (Save.data.condorSkin || 'condor') : key);
    this.x = o.x; this.y = o.y; this.h = o.h || 500; this.face = o.face || 1; this.anim = o.anim || 'idle';
    this.fps = o.fps || 10; this.ox = 0; this.alpha = 1; this.t0 = scene.time.now; this.dead = false;
    this.sh = scene.add.image(o.x, o.y, 'shadow').setDepth((o.depth || 2) - 0.5);
    this.v = new RigView(scene, key, { skin: this.skin }).setDepth(o.depth || 2);
    if (this.v.img.preFX) {
      try { this.v.img.preFX.addShadow(0, 0, 0.1, 1.2, 0x000000, 6, 0.6); } catch (e) {}
      this.glow = this.v.img.preFX.addGlow(o.glow ?? 0xffd27a, 3, 0, false, 0.1, 12);
    }
    this.tick = (time) => this.update(time);
    scene.events.on('update', this.tick);
    scene.events.once('shutdown', () => this.destroy());
    this.update(scene.time.now);
  }
  setAnim(a) { if (this.anim !== a) { this.anim = a; this.t0 = this.S.time.now; } return this; }
  slideIn(dx = 160, ms = 420) {
    this.ox = -dx * this.face; this.alpha = 0;
    this.S.tweens.add({ targets: this, ox: 0, alpha: 1, duration: ms, ease: 'Cubic.Out' });
    return this;
  }
  confirm(pose) {
    const pick = pose || (SPR[this.skin].anims.taunt ? 'taunt' : 'victory');
    this.setAnim(pick);
    this.v.setTintFill(0xffffff); this.S.time.delayedCall(90, () => { if (!this.dead) this.v.clearTint(); });
    this.S.cameras.main.shake(140, 0.006);
    this.pop = 1.08; this.S.tweens.add({ targets: this, pop: 1, duration: 320, ease: 'Back.Out' });
  }
  update(time) {
    if (this.dead) return;
    const t = (time - this.t0) / 1000, A = SPR[this.skin].anims[this.anim] || SPR[this.skin].anims.idle;
    this.v.setAnim(this.anim, Math.floor(t * this.fps) % A.length);
    const br = Math.sin(time / 520 + this.x) * 0.015, sway = Math.sin(time / 1300 + this.x) * 0.012, pop = this.pop || 1;
    const s = this.h / REF_H * pop;
    this.v.setPosition(Math.round(this.x + this.ox), Math.round(this.y + Math.sin(time / 900) * 2)).setScale(s * this.face, s * (1 + br)).setRotation(sway).setAlpha(this.alpha);
    this.sh.setPosition(this.x + this.ox, this.y + 2).setDisplaySize(this.h * 0.55 * (1 - br * 2), this.h * 0.09).setAlpha(this.alpha);
  }
  setVisible(v) { this.v.setVisible(v); this.sh.setVisible(v); return this; }
  destroy() { if (this.dead) return; this.dead = true; this.S.events.off('update', this.tick); this.v.destroy(); this.sh.destroy(); }
}
// reflejo diagonal que recorre una imagen metálica (logo, emblema VS) cada pocos segundos
function addSheen(scene, img, every = 3200) {
  const w = img.displayWidth, h = img.displayHeight;
  const sh = scene.add.image(img.x - w, img.y, 'beam').setRotation(0.55).setScale(0.28 * h / 300 + 0.1, h / 520 + 0.2).setBlendMode('ADD').setAlpha(0.85).setDepth(img.depth + 0.1);
  sh.setMask(img.createBitmapMask());
  scene.tweens.add({ targets: sh, x: img.x + w, duration: 1100, delay: 900, repeat: -1, repeatDelay: every });
  return sh;
}
// partículas que suben (chispas doradas/rojas y polvo iluminado)
function risingParticles(scene, depth = 1, area = { x0: 0, x1: W }) {
  return scene.add.particles(0, 0, 'spark', { x: { min: area.x0, max: area.x1 }, y: H + 10, lifespan: { min: 3500, max: 6500 }, speedY: { min: -90, max: -40 }, speedX: { min: -14, max: 14 },
    scale: { start: 0.35, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: [0xffd27a, 0xff7a3a, 0xffffff, 0xd52b1e], blendMode: 'ADD', frequency: 90 }).setDepth(depth);
}
