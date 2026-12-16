// =====================================================================
//  ESCENAS: carga, título, intro, menú, selección, historia, resultados
// =====================================================================
const IMG = (k, path) => (window.ASSETS && window.ASSETS[k]) || path;

class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    const bar = this.add.graphics();
    UI.text(this, W / 2, H / 2 - 50, 'CARGANDO EL RING...', 30, '#ffffff').setOrigin(0.5);
    this.load.on('progress', (v) => { bar.clear(); bar.fillStyle(0x222222); bar.fillRect(W / 2 - 260, H / 2, 520, 18); bar.fillStyle(BOL.yellow); bar.fillRect(W / 2 - 260, H / 2, 520 * v, 18); });
    for (const a of ARENA_ORDER) {
      this.load.image(a + '_far', IMG(a + '_far', `assets/bg/${a}_far.png`));
      this.load.image(a + '_ring', IMG(a + '_ring', `assets/bg/${a}_ring.png`));
      this.load.image(a + '_front', IMG(a + '_front', `assets/bg/${a}_front.png`));
      if (a === ARENA_ORDER[0]) {   // interfaz HD (assets/hd_ui)
        for (const k of ['cover', 'logo_big', 'vs_emblem', 'menu_bg', 'title_bg']) this.load.image(k, IMG(k, `assets/hd_ui/backgrounds/${k}.png`));
        for (const k of ['condor', 'condor_b', 'capataz', 'ingeniero', 'general', 'chicote', 'diabla', 'dorada', 'canela']) this.load.image('r_' + k, IMG('r_' + k, `assets/hd_ui/renders/r_${k}.png`));
        for (const k of ARENA_ORDER) this.load.image('a_' + k, IMG('a_' + k, `assets/hd_ui/arenas/a_${k}.png`));
      }
      this.load.image(a + '_title', IMG(a + '_title', `assets/bg/${a}_title.png`));
    }
    for (const sk in SPR) for (const nm in SPR[sk].frames) this.load.image('sp_' + nm, IMG('sp_' + nm, `assets/spr/${nm}.png`));
    for (const k in PROPS) if (!PROPS[k].gen) this.load.image('prop_' + k, IMG('prop_' + k, `assets/props/${k}.png`));
    for (const k of ICONS) this.load.image(k, IMG('prop_' + k, `assets/props/${k}.png`));
    for (const k of [...CHAR_ORDER, 'condor_b']) this.load.image('face_' + k, IMG('face_' + k, `assets/chars/face_${k}.png`));
  }
  create() {
    makeTextures(this);
    upscaleSprites(this);   // bordes limpios de los luchadores al acercar la cámara
    Sound.init();   // empieza a decodificar la música mientras se ve el título
    this.scene.start('Title');
  }
}

// brillos en pixel art: círculos escalonados por bloques (sin degradés suaves)
function pixGlow(c, w, h, blk, levels, rgb, sy = 1) {
  const cx = w / 2, cy = h / 2;
  for (let y = 0; y < h; y += blk) for (let x = 0; x < w; x += blk) {
    const dx = (x + blk / 2 - cx) / cx, dy = (y + blk / 2 - cy) / cy / sy; const d = Math.sqrt(dx * dx + dy * dy);
    let a = 0; for (const [r, al] of levels) if (d <= r) { a = al; break; }
    if (a > 0) { c.fillStyle = `rgba(${rgb},${a})`; c.fillRect(x, y, blk, blk); }
  }
}
// Escalado Scale2x (EPX) de todos los cuadros de los luchadores al cargar: duplica la resolución
// conservando los bordes del pixel art (sin borrón). Luego se dibujan con suavizado a su tamaño normal,
// así al acercar la cámara se ven limpios y definidos. (SPR_TEXK compensa el tamaño doble)
let SPR_TEXK = 1;
function upscaleSprites(scene) {
  const T = scene.textures; let n = 0;
  for (const key of T.getTextureKeys()) {
    if (!key.startsWith('sp_')) continue;
    const src = T.get(key).getSourceImage(), w = src.width, h = src.height;
    const c0 = document.createElement('canvas'); c0.width = w; c0.height = h; const x0 = c0.getContext('2d'); x0.drawImage(src, 0, 0);
    const A = new Uint32Array(x0.getImageData(0, 0, w, h).data.buffer);
    const c1 = document.createElement('canvas'); c1.width = w * 2; c1.height = h * 2; const x1 = c1.getContext('2d');
    const out = x1.createImageData(w * 2, h * 2), B = new Uint32Array(out.data.buffer), W2 = w * 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const P = A[y * w + x], a = y > 0 ? A[(y - 1) * w + x] : P, b = x < w - 1 ? A[y * w + x + 1] : P, c = x > 0 ? A[y * w + x - 1] : P, d = y < h - 1 ? A[(y + 1) * w + x] : P;
      const o = (2 * y) * W2 + 2 * x;
      B[o] = (c === a && c !== d && a !== b) ? a : P;
      B[o + 1] = (a === b && a !== c && b !== d) ? b : P;
      B[o + W2] = (d === c && d !== b && c !== a) ? c : P;
      B[o + W2 + 1] = (b === d && b !== a && d !== c) ? d : P;
    }
    x1.putImageData(out, 0, 0);
    T.remove(key); T.addCanvas(key, c1); n++;
  }
  if (n) SPR_TEXK = 0.5;
}
function canvasTex(scene, key, w, h, fn) { if (scene.textures.exists(key)) return; const t = scene.textures.createCanvas(key, w, h); fn(t.getContext(), w, h); t.refresh(); }
function makeTextures(s) {
  canvasTex(s, 'flare', 128, 128, (c) => { pixGlow(c, 128, 128, 8, [[0.13, 1], [0.3, 0.6], [0.55, 0.3], [0.85, 0.12]], '255,255,255'); c.fillStyle = 'rgba(255,255,255,0.8)'; c.fillRect(60, 8, 8, 112); c.fillRect(8, 60, 112, 8); });
  canvasTex(s, 'spark', 16, 16, (c) => { c.fillStyle = 'rgb(255,190,60)'; c.fillRect(4, 0, 8, 16); c.fillRect(0, 4, 16, 8); c.fillStyle = 'rgb(255,255,220)'; c.fillRect(4, 4, 8, 8); });
  canvasTex(s, 'star', 48, 48, (c) => { c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? 6 : 24; c.lineTo(24 + Math.cos(a) * r, 24 + Math.sin(a) * r); } c.fill(); });
  canvasTex(s, 'smoke', 64, 64, (c) => { pixGlow(c, 64, 64, 4, [[0.45, 0.8], [0.75, 0.5], [1.0, 0.22]], '255,255,255'); });
  canvasTex(s, 'confetti', 8, 12, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 8, 12); });
  canvasTex(s, 'shadow', 128, 40, (c) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(0.55, 'rgba(0,0,0,0.36)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.scale(1, 40 / 128); c.fillStyle = g; c.fillRect(0, 0, 128, 128); c.restore(); });
  // haz de luz (triángulo con degradé), viñeta y destello de impacto
  canvasTex(s, 'beam', 260, 760, (c) => { const g = c.createLinearGradient(0, 0, 0, 760); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.7, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(118, 0); c.lineTo(142, 0); c.lineTo(260, 760); c.lineTo(0, 760); c.closePath(); c.fill();
    c.globalCompositeOperation = 'destination-in'; const h = c.createLinearGradient(0, 0, 260, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = h; c.fillRect(0, 0, 260, 760); });
  canvasTex(s, 'softglow', 128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.4, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  canvasTex(s, 'vignette', W, H, (c) => { const g = c.createRadialGradient(W / 2, H * 0.55, H * 0.42, W / 2, H * 0.55, W * 0.68); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)'); c.fillStyle = g; c.fillRect(0, 0, W, H); });
  canvasTex(s, 'impact', 96, 96, (c) => { c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 12 : 46; c.lineTo(48 + Math.cos(a) * r, 48 + Math.sin(a) * r); } c.fill(); c.fillStyle = '#ffe27a'; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + 0.2, r = i % 2 ? 8 : 26; c.lineTo(48 + Math.cos(a) * r, 48 + Math.sin(a) * r); } c.fill(); });
  canvasTex(s, 'ringwave', 256, 256, (c) => { c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 14; c.beginPath(); c.arc(128, 128, 110, 0, Math.PI * 2); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 30; c.beginPath(); c.arc(128, 128, 96, 0, Math.PI * 2); c.stroke(); });
  canvasTex(s, 'wing', 220, 120, (c) => {
    c.fillStyle = '#fff';
    for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(0, 60); c.quadraticCurveTo(80, 10 + i * 6, 210 - i * 22, 20 + i * 13); c.quadraticCurveTo(90, 50 + i * 8, 0, 70); c.fill(); }
  });
  canvasTex(s, 'belt', 520, 220, (c) => {
    c.fillStyle = '#111'; c.beginPath(); c.roundRect ? c.roundRect(0, 70, 520, 80, 30) : c.fillRect(0, 70, 520, 80); c.fill();
    c.fillStyle = '#2a2a2a'; for (let x = 20; x < 520; x += 26) { c.beginPath(); c.arc(x, 110, 3, 0, Math.PI * 2); c.fill(); }
    for (const sx of [60, 460]) { const g = c.createRadialGradient(sx - 8, 100, 4, sx, 110, 50); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.4, '#f2c434'); g.addColorStop(1, '#8a6208'); c.fillStyle = g; c.beginPath(); c.ellipse(sx, 110, 48, 40, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#5a3e05'; c.lineWidth = 3; c.stroke(); }
    const g = c.createRadialGradient(240, 80, 10, 260, 110, 130); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.35, '#f7d046'); g.addColorStop(0.8, '#b8860b'); g.addColorStop(1, '#6b4a05');
    c.fillStyle = g; c.beginPath(); c.ellipse(260, 110, 125, 105, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#5a3e05'; c.lineWidth = 5; c.stroke();
    c.beginPath(); c.ellipse(260, 110, 100, 82, 0, 0, Math.PI * 2); c.strokeStyle = '#fff3b0'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#d52b1e'; c.fillRect(185, 95, 150, 12); c.fillStyle = '#f9e300'; c.fillRect(185, 107, 150, 12); c.fillStyle = '#007934'; c.fillRect(185, 119, 150, 12);
    c.fillStyle = '#5a3e05'; c.font = 'bold 22px Arial Black, Arial'; c.textAlign = 'center'; c.fillText('PRESIDENTE', 260, 75); c.font = 'bold 18px Arial Black, Arial'; c.fillText('A PUÑO LIMPIO', 260, 160);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.fillStyle = i % 2 ? '#ff4d4d' : '#4dd2ff'; c.beginPath(); c.arc(260 + Math.cos(a) * 113, 110 + Math.sin(a) * 94, 5, 0, Math.PI * 2); c.fill(); }
  });
}

// --------------------------------------------------------------- dibujar un luchador "de cuerpo entero" en menús
function showFighter(scene, key, x, y, h, opts = {}) {
  const ch = CHARS[key];
  const skin = opts.skin || (key === 'condor' ? (Save.data.condorSkin || 'condor') : key);
  const img = new RigView(scene, key, { skin }); img.setPosition(x, y);
  const s = h / REF_H; const face = opts.face ?? (opts.faceRight ? 1 : 1);
  img.setAnim(opts.anim || (key === 'condor' ? 'victory' : 'idle'));
  img.setScale(s * face, s);
  return img;
}

// ===================================================================
class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    this._leaving = false; this._go = false; this.cameras.main.fadeIn(600);
    const bg = this.add.image(W / 2, H / 2, 'title_bg');
    UI.text(this, 10, H - 8, 'versión 15', 12, '#9a9a9a').setOrigin(0, 1).setDepth(100);   // para comprobar que el navegador cargó la última versión
    this.tweens.add({ targets: bg, scale: 1.04, duration: 12000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    // luces volumétricas que barren
    for (const [x, a0, c, al] of [[170, -0.25, 0xffd9a0, 0.2], [420, 0.1, 0xfff0d8, 0.12], [1100, 0.35, 0xbcd4ff, 0.14]]) {
      const bm = this.add.image(x, -60, 'beam').setOrigin(0.5, 0).setBlendMode('ADD').setTint(c).setAlpha(al).setRotation(a0).setScale(1.4, 1.15);
      this.tweens.add({ targets: bm, rotation: a0 + 0.22, duration: 5000 + x * 2, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    // humo
    this.add.particles(0, 0, 'smoke', { x: { min: -100, max: W + 100 }, y: { min: 480, max: 760 }, lifespan: 7000, speedX: { min: -14, max: 14 }, speedY: { min: -10, max: -3 }, scale: { start: 2.2, end: 4.5 }, alpha: { start: 0.12, end: 0 }, tint: 0xc8cee0, frequency: 160 });
    // campeón vivo (izquierda): animación real + respiración + aura dorada
    const glow = this.add.image(330, 380, 'softglow').setScale(5).setTint(0xffd28a).setBlendMode('ADD').setAlpha(0.25);
    this.tweens.add({ targets: glow, alpha: 0.4, duration: 1800, yoyo: true, repeat: -1 });
    const hero = new LiveFighter(this, 'condor', { x: 330, y: H - 70, h: 600, anim: 'victory', fps: 8, glow: 0xffd27a, depth: 3 }).slideIn(220, 800);
    this.time.addEvent({ delay: 4200, loop: true, callback: () => { hero.setAnim(hero.anim === 'victory' ? 'taunt' : 'victory'); } });
    risingParticles(this, 2);
    // pirotecnia
    const pyro = this.add.particles(0, 0, 'spark', { lifespan: 1300, speed: { min: 80, max: 240 }, gravityY: 170, scale: { start: 0.6, end: 0 }, tint: [0xffe08a, 0xffb347, 0xffffff], blendMode: 'ADD', emitting: false });
    this.time.addEvent({ delay: 1700, loop: true, callback: () => pyro.explode(30, Phaser.Math.Between(640, 1220), Phaser.Math.Between(60, 180)) });
    // logo metálico (derecha) con caída y brillo
    const lg = this.add.image(900, 300, 'logo_big').setScale(1.4).setAlpha(0);
    this.tweens.add({ targets: lg, scale: 0.68, alpha: 1, duration: 450, delay: 300, ease: 'Back.Out', onComplete: () => { this.cameras.main.shake(160, 0.005); this.cameras.main.flash(120, 255, 240, 200); } });
    this.time.delayedCall(800, () => addSheen(this, lg, 2600));
    // barra roja inferior "PRESIONA ENTER / START"
    const bar = this.add.graphics();
    bar.fillGradientStyle(0x8a0c06, 0xd52b1e, 0x8a0c06, 0xd52b1e, 0.92); bar.fillRect(0, H - 74, W, 46);
    bar.fillStyle(0xffffff, 0.18); bar.fillRect(0, H - 74, W, 2); bar.fillStyle(0x000000, 0.4); bar.fillRect(0, H - 30, W, 2);
    [BOL.red, BOL.yellow, BOL.green].forEach((c, i) => { bar.fillStyle(c, 1); bar.fillRect(i * W / 3, H - 28, W / 3, 4); });
    const t = UI.text(this, W / 2, H - 51, 'PRESIONA  ENTER  /  START', 26, '#ffffff', { strokeThickness: 4 }).setOrigin(0.5);
    this.tweens.add({ targets: t, alpha: 0.35, scale: 1.04, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    UI.text(this, W - 14, H - 8, 'Temporada 1', 12, '#8890a8', { strokeThickness: 2 }).setOrigin(1, 1);
    const go = () => { if (this._go) return; this._go = true; Sound.init(); Sound.play('confirm'); Sound.playMusic('m_title', { vol: 0.9 }); this.cameras.main.flash(200, 255, 255, 255); UI.fadeTo(this, 'Menu'); };
    this.input.keyboard.once('keydown', go); this.input.once('pointerdown', go);
  }
}

// ===================================================================
class IntroScene extends Phaser.Scene {
  constructor() { super('Intro'); }
  create(data) {
    this._leaving = false; this._done = false; this.shot = -1; this.objs = []; this.nextTo = data && data.next;
    Sound.playMusic('m_title', { vol: 0.9 }); Sound.crowdStart(0.25);
    this.events.once('shutdown', () => { Sound.crowdStop(); Sound.hush(); });
    const adv = () => this.next();
    this.input.keyboard.on('keydown-ENTER', adv); this.input.keyboard.on('keydown-SPACE', adv); this.input.on('pointerdown', adv);
    this.input.keyboard.on('keydown-ESC', () => this.finish());
    UI.text(this, W - 18, H - 14, 'ENTER: siguiente · ESC: saltar', 15, '#bbbbbb').setOrigin(1, 1).setDepth(100);
    this.add.rectangle(0, 0, W, 64, 0x000000).setOrigin(0).setDepth(90); this.add.rectangle(0, H - 64, W, 64, 0x000000).setOrigin(0).setDepth(90);
    this.next();
  }
  keep(o) { this.objs.push(o); return o; }
  clear() { this.time.removeAllEvents(); this.objs.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); this.objs = []; }
  finish() { if (this._done) return; this._done = true; this.time.removeAllEvents(); Save.data.seenIntro = true; Save.save(); Announcer.stop(); const n = this.nextTo; UI.fadeTo(this, n ? n.scene : 'Menu', n ? n.data : undefined); }
  bg(key) { const b = this.keep(this.add.image(W / 2, H / 2, key).setDisplaySize(W * 1.08, H * 1.08)); this.tweens.add({ targets: b, x: W / 2 - 40, scale: b.scale * 1.05, duration: 9000 }); this.keep(this.add.rectangle(0, 0, W, H, 0x000000, 0.4).setOrigin(0)); return b; }
  line(str, y, size = 34, color = '#ffffff', delay = 0) {
    const t = this.keep(UI.text(this, W / 2, y, str, size, color, { wordWrap: { width: 1100 } }).setOrigin(0.5).setAlpha(0).setDepth(95));
    this.tweens.add({ targets: t, alpha: 1, y: y - 10, delay, duration: 700 });
    return t;
  }
  next() {
    if (this._done) return;
    Announcer.stop();   // ENTER / clic: el presentador deja de hablar al pasar de escena
    this.shot++; this.clear(); this.cameras.main.fadeIn(400);
    const s = this.shot;
    if (s === 0) {
      this.bg('mina_title');
      this.line('La democracia colapsó.', 230, 44, '#ffffff', 300);
      this.line('Las elecciones ya no se deciden en las urnas...', 310, 30, CSS.yellow, 1500);
      this.line('...sino a puño limpio en un cuadrilátero clandestino.', 360, 30, CSS.yellow, 2700);
      Announcer.lines(['ann_intro1']);
      this.time.delayedCall(7000, () => this.next());
    } else if (s === 1) {
      this.bg('estadio_title');
      const glow = this.keep(this.add.image(W / 2, 330, 'softglow').setScale(5).setTint(0xffe28a).setBlendMode('ADD').setAlpha(0.6));
      const belt = this.keep(this.add.image(W / 2, 340, 'prop_chair').setScale(0.4));
      this.tweens.add({ targets: belt, scale: 2.2, duration: 900, ease: 'Back.Out' });
      this.tweens.add({ targets: glow, alpha: 0.25, yoyo: true, repeat: -1, duration: 700 });
      this.line('LA SILLA PRESIDENCIAL', 150, 54, CSS.gold, 600);
      this.line('Sin inmunidad parlamentaria. Sin guardaespaldas.', 520, 28, '#ffffff', 1200);
      Announcer.lines(['ann_intro2']);
      Sound.play('cheer', 0.7);
      this.time.delayedCall(3800, () => {
        const blk = this.keep(this.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0).setDepth(80));
        this.tweens.add({ targets: blk, fillAlpha: 0.9, duration: 80, yoyo: true, repeat: 3, onComplete: () => { blk.fillAlpha = 0.88; belt.setVisible(false); glow.setVisible(false); } });
        Sound.play('boom', 0.8); Sound.play('ooh', 0.8);
        this.time.delayedCall(700, () => { const r = this.keep(UI.text(this, W / 2, 360, '¡QUE COMIENCE\nLA CAMPAÑA SUCIA!', 72, '#ff3b30', { align: 'center' }).setOrigin(0.5).setDepth(96).setScale(2)); this.tweens.add({ targets: r, scale: 1, duration: 300, ease: 'Back.Out' }); this.cameras.main.shake(400, 0.012); });
      });
      this.time.delayedCall(8200, () => this.next());
    } else if (s === 2) {
      this.keep(this.add.image(W / 2, H / 2, 'chacaltaya_title').setDisplaySize(W, H).setTint(0x552222));
      this.keep(this.add.rectangle(0, 0, W, H, 0x200000, 0.55).setOrigin(0));
      this.line('LOS CANDIDATOS', 120, 50, '#ff4d4d', 200);
      const keys = ['capataz', 'ingeniero', 'general'], xs = [260, 640, 1020], snd = ['boom', 'whoosh', 'whistle'];
      keys.forEach((k, i) => {
        const img = this.keep(showFighter(this, k, xs[i], 560, 330, { anim: 'taunt' })); img.setTintFill(0x000000).setAlpha(0);
        this.time.delayedCall(900 + i * 1300, () => {
          img.setAlpha(1); Sound.play(snd[i]); this.cameras.main.shake(150, 0.006); Announcer.name(k);
          this.time.delayedCall(220, () => img.clearTint());
          const n = this.keep(UI.text(this, xs[i], 595, CHARS[k].name, 22, CSS.yellow).setOrigin(0.5).setDepth(96)); n.setScale(0.3); this.tweens.add({ targets: n, scale: 1, duration: 250, ease: 'Back.Out' });
          this.keep(UI.text(this, xs[i], 624, CHARS[k].nick, 16, '#ffffff').setOrigin(0.5).setDepth(96));
        });
      });
      this.time.delayedCall(7400, () => this.next());
    } else if (s === 3) {
      this.bg('chacaltaya_title');
      this.line('...y las Cholitas Luchadoras también quieren la silla. Pero primero...', 120, 30, '#ff9ad0', 100); this.line('Un candidato se atreve a enfrentarlos a todos...', 170, 34, '#ffffff', 900);
      const h = this.keep(showFighter(this, 'condor', -200, 650, 420));
      this.tweens.add({ targets: h, x: 560, duration: 1100, delay: 900, ease: 'Cubic.Out', onComplete: () => { Sound.play('slam'); this.cameras.main.shake(250, 0.01); Sound.play('cheer'); } });
      this.time.delayedCall(2100, () => {
        const n = this.keep(UI.text(this, 900, 420, CHARS.condor.name.replace(' ', '\n'), 70, CSS.gold).setOrigin(0.5).setScale(0.2).setDepth(96));
        this.tweens.add({ targets: n, scale: 1, duration: 400, ease: 'Back.Out' });
        this.keep(UI.tricolor(this, 700, 510, 400, 12).setDepth(96));
        Announcer.name('condor');
      });
      this.time.delayedCall(7000, () => this.next());
    } else {
      this.bg('estadio_title');
      UI.logo(this, W / 2, 230, 1.1).forEach(o => { this.keep(o.setDepth(95)); o.setScale(0.2); this.tweens.add({ targets: o, scale: 1, duration: 600, ease: 'Back.Out' }); });
      const p = this.keep(UI.text(this, W / 2, 540, this.nextTo ? '' : 'PRESIONA ENTER', 30, CSS.yellow).setOrigin(0.5).setDepth(95));
      this.tweens.add({ targets: p, alpha: 0.2, yoyo: true, repeat: -1, duration: 600 });
      Sound.play('cheer'); Sound.play('boom', 0.5);
      if (s === 4) { Announcer.lines(['ann_intro3']); if (this.nextTo) this.time.delayedCall(5200, () => this.finish()); }
      if (s > 4) this.finish();
    }
  }
}

// ===================================================================
class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }
  create() {
    this._leaving = false; this.cameras.main.fadeIn(400);
    Sound.playMusic('m_title', { vol: 0.9 }); Sound.crowdStop();
    this.add.image(W / 2, H / 2, 'menu_bg');
    // foco sobre la vitrina
    const bm = this.add.image(920, -40, 'beam').setOrigin(0.5, 0).setBlendMode('ADD').setTint(0xffe2b0).setAlpha(0.22).setScale(1.5, 1.05);
    this.tweens.add({ targets: bm, rotation: { from: -0.06, to: 0.06 }, duration: 3800, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    risingParticles(this, 1);
    // logo (arriba a la izquierda, sin tapar nada) con reflejo metálico
    const lg = this.add.image(300, 112, 'logo_big').setScale(0.5).setDepth(5); addSheen(this, lg, 3000);
    // focos que oscilan
    for (const [x, a0] of [[700, -0.3], [1180, 0.3]]) { const b = this.add.image(x, -40, 'beam').setOrigin(0.5, 0).setBlendMode('ADD').setTint(0xffe2b0).setAlpha(0.1).setRotation(a0).setScale(1.2, 1.05);
      this.tweens.add({ targets: b, rotation: -a0, duration: 5200, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); }
    // vitrina de personajes (derecha)
    const d = Save.data;
    this.show = { i: 0, objs: [] }; this.roster = d.champion ? ['condor'].concat(CHAR_ORDER.filter(k => k !== 'condor')) : CHAR_ORDER.slice();
    this.showChar(0); this.rot = this.time.addEvent({ delay: 4200, loop: true, callback: () => this.showChar(this.show.i + 1) });
    // navegación (izquierda)
    const items = [
      { label: d.story > 0 && d.story < STORY.length ? 'CONTINUAR TEMPORADA 1' : 'TEMPORADA 1 · HISTORIA', id: 'story' },
      { label: 'EXHIBICIÓN VS CPU', id: 'exh' },
      { label: '2 JUGADORES', id: '2p' },
      { label: 'CONTROLES', id: 'ctrl' },
      { label: 'OPCIONES', id: 'opt' },
      { label: 'CRÉDITOS', id: 'cred' }
    ];
    UI.navMenu(this, 70, 262, items, (it) => {
      if (it.id === 'story') { const idx = d.story >= STORY.length ? 0 : d.story;   // temporada nueva: primero la historia con el presentador
        if (idx === 0) UI.fadeTo(this, 'Intro', { next: { scene: 'Story', data: { idx: 0 } } }); else UI.fadeTo(this, 'Story', { idx }); }
      if (it.id === 'exh') UI.fadeTo(this, 'Select', { twoP: false });
      if (it.id === '2p') UI.fadeTo(this, 'Select', { twoP: true });
      if (it.id === 'ctrl') UI.fadeTo(this, 'Controls');
      if (it.id === 'opt') UI.fadeTo(this, 'Options');
      if (it.id === 'intro') UI.fadeTo(this, 'Intro');
      if (it.id === 'cred') UI.fadeTo(this, 'Ending', { creditsOnly: true });
    }, { w: 440, h: 50, gap: 62, onMove: (i) => { this.showChar(i); this.rot.reset({ delay: 4200, loop: true, callback: () => this.showChar(this.show.i + 1) }); } });
    if (d.champion) UI.text(this, 290, 702, '¡ERES EL DUEÑO DE LA SILLA!', 18, CSS.gold).setOrigin(0.5);
    UI.text(this, W - 16, H - 12, 'Temporada 2 · Próximamente', 14, '#9aa0b8').setOrigin(1, 1);
  }
  showChar(i) {
    const S = this.show; i = ((i % this.roster.length) + this.roster.length) % this.roster.length; S.i = i;
    const old = S.objs; S.objs = []; const oldF = S.fighter;
    if (oldF) this.tweens.add({ targets: oldF, ox: 140, alpha: 0, duration: 260, ease: 'Cubic.In', onComplete: () => oldF.destroy() });
    old.forEach(o => this.tweens.add({ targets: o, alpha: 0, duration: 200, onComplete: () => o.destroy() }));
    const key = this.roster[i], ch = CHARS[key], x = 930, y = 618;
    const anims = ['victory', 'taunt', 'idle'];
    S.fighter = new LiveFighter(this, key, { x, y, h: ch.cholita ? 430 : 500, anim: key === 'condor' ? 'victory' : anims[i % 3], glow: ch.color, depth: 3 }).slideIn(150, 450);
    UI.nameplate(this, x, 668, 440, ch.name, ch.nick.toUpperCase(), ch.color, 20).forEach(o => { S.objs.push(o); o.setAlpha(0); this.tweens.add({ targets: o, alpha: 1, duration: 300, delay: 150 }); });
  }
}

class OptionsScene extends Phaser.Scene {
  constructor() { super('Options'); }
  create() {
    this._leaving = false; UI.bg(this, 'chacaltaya_title', 0.55);
    UI.text(this, W / 2, 120, 'OPCIONES', 60, CSS.yellow).setOrigin(0.5);
    const d = Save.data, lbl = () => [`MÚSICA: ${d.music ? 'SÍ' : 'NO'}`, `EFECTOS Y PÚBLICO: ${d.sfx ? 'SÍ' : 'NO'}`, `VOZ DEL PRESENTADOR: ${d.voice ? 'SÍ' : 'NO'}`, `ROPA DEL POLLO: ${(d.condorSkin || 'condor') === 'condor' ? 'TRAJE CON BANDA' : 'CHALECO ROJO'}`, 'BORRAR PROGRESO', 'VOLVER'];
    const L = lbl();
    const m = UI.menu(this, W / 2, 270, L.map((l, i) => ({ label: l, id: i })), (it) => {
      if (it.id === 0) Sound.setMusic(!d.music);
      if (it.id === 1) Sound.setSfx(!d.sfx);
      if (it.id === 2) { d.voice = !d.voice; Save.save(); if (d.voice) Announcer.lines(['ann_intro1']); }
      if (it.id === 3) { d.condorSkin = (d.condorSkin || 'condor') === 'condor' ? 'condor_b' : 'condor'; Save.save(); Sound.play('select'); }
      if (it.id === 4) { Save.reset(); Sound.play('coin'); }
      if (it.id === 5) return UI.fadeTo(this, 'Menu');
      const nl = lbl(); nl.forEach((l, i) => m.setLabel(i, l));
    }, { gap: 70, size: 30, minW: 560, onBack: () => UI.fadeTo(this, 'Menu') });
  }
}

class ControlsScene extends Phaser.Scene {
  constructor() { super('Controls'); }
  create() {
    this._leaving = false; UI.bg(this, 'mina_title', 0.62);
    UI.text(this, W / 2, 56, 'CONTROLES', 52, CSS.yellow).setOrigin(0.5);
    UI.panel(this, 50, 100, 570, 560); UI.panel(this, 660, 100, 570, 560);
    UI.text(this, 335, 130, '1 JUGADOR', 28, '#ffffff').setOrigin(0.5);
    UI.text(this, 945, 130, 'LLAVES Y TRUCOS', 28, '#ffffff').setOrigin(0.5);
    const a = [['Flechas / WASD', 'Moverse por el ring'], ['J', 'Golpe (3 seguidos = combo)'], ['K', 'Patada'], ['L', 'Agarre / Cubrir / Esquinero'], ['SHIFT', 'Correr (rebota en cuerdas)'], ['ESPACIO', 'Especial (50%) y Remate (100%)'], ['O', 'Burla: llena el especial'], ['P / ESC', 'Pausa'], ['Táctil', 'Botones en pantalla']];
    const b = [['Agarre + J', 'SUPLEX'], ['Agarre + K', 'BODY SLAM'], ['Agarre + L', 'Rodillazos'], ['Agarre + SHIFT', 'Lanzar a las cuerdas'], ['Al volver: J / K / L', 'Lariat / Big boot / Powerslam'], ['Correr + J / K', 'Lariat / Patada doble'], ['Rival en el piso: L', 'CUBRIR → cuenta de 3'], ['Esquina + L', 'Subir; luego J para volar'], ['Te cubren', '¡Aprieta botones rápido!'], ['Te agarran: L', 'Contraataque (rápido)'], ['Extremas: L en las cuerdas', 'Ruleta: saca silla, martillo, mesa...'], ['Jaula: L en la pared', 'Trepar y escapar']];
    a.forEach((r, i) => { UI.text(this, 80, 180 + i * 50, r[0], 20, CSS.yellow, { align: 'left' }); UI.text(this, 290, 180 + i * 50, r[1], 18, '#ffffff', { align: 'left' }); });
    b.forEach((r, i) => { UI.text(this, 690, 172 + i * 40, r[0], 18, CSS.yellow, { align: 'left' }); UI.text(this, 940, 172 + i * 40, r[1], 17, '#ffffff', { align: 'left' }); });
    UI.text(this, W / 2, 690, '2 JUGADORES → J1: WASD + F G H, Q correr, E especial · J2: Flechas + J K L, I correr, U especial', 16, '#cfd6ff').setOrigin(0.5);
    const back = () => UI.fadeTo(this, 'Menu');
    this.input.keyboard.once('keydown-ENTER', back); this.input.keyboard.once('keydown-ESC', back); this.input.once('pointerdown', back);
  }
}

// ===================================================================
//  SELECCIÓN (exhibición / 2 jugadores)
// ===================================================================
class SelectScene extends Phaser.Scene {
  constructor() { super('Select'); }
  init(d) { this.twoP = !!d.twoP; this._leaving = false; }
  create() {
    UI.bg(this, 'menu_bg', 0.25);
    this.cameras.main.fadeIn(300);
    this.time.delayedCall(250, () => Announcer.lines(['ann_select_screen']));
    // pantalla dividida en diagonal (lado J1 rojo/dorado, lado rival verde)
    const cx1 = W * 0.575, cx2 = W * 0.425, sg = this.add.graphics().setDepth(0);
    sg.fillStyle(0x3a0604, 0.8); sg.fillPoints([{ x: 0, y: 0 }, { x: cx1, y: 0 }, { x: cx2, y: H }, { x: 0, y: H }], true);
    sg.fillStyle(0x02200f, 0.8); sg.fillPoints([{ x: cx1, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: cx2, y: H }], true);
    sg.fillGradientStyle(0xff7a30, 0x000000, 0x000000, 0x000000, 0.35, 0, 0, 0); sg.fillPoints([{ x: 0, y: 0 }, { x: cx1, y: 0 }, { x: cx2, y: H }, { x: 0, y: H }], true);
    sg.fillGradientStyle(0x000000, 0x30ff90, 0x000000, 0x000000, 0, 0.25, 0, 0); sg.fillPoints([{ x: cx1, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: cx2, y: H }], true);
    sg.lineStyle(6, 0x000000, 0.7); sg.lineBetween(cx1, 0, cx2, H); sg.lineStyle(2, 0xfff2b0, 0.9); sg.lineBetween(cx1, 0, cx2, H);
    this.add.particles(0, 0, 'spark', { emitZone: { type: 'random', source: new Phaser.Geom.Line(cx1, 0, cx2, H) }, lifespan: 500, speed: { min: 40, max: 160 }, scale: { start: 0.45, end: 0 }, tint: [0xffe08a, 0xffffff], blendMode: 'ADD', frequency: 60 }).setDepth(1);
    this.step = 0; this.pick = { p1: 'condor', p2: 'capataz', skin1: Save.data.condorSkin || 'condor', skin2: null, arena: 'estadio', diff: 1, mode: 'normal' };
    this.title = UI.text(this, W / 2, 40, '', 38, CSS.yellow).setOrigin(0.5).setDepth(10);
    this.sub = UI.text(this, W / 2, 78, '', 16, '#cfd6ff').setOrigin(0.5).setDepth(10);
    this.sel = 0; this.objs = []; this.charObjs = [];
    this.buildChars();
    this.input.keyboard.on('keydown', (e) => {
      if (this._leaving) return;
      const c = e.code;
      if (['ArrowLeft', 'KeyA'].includes(c)) this.move(-1, 0);
      else if (['ArrowRight', 'KeyD'].includes(c)) this.move(1, 0);
      else if (['ArrowUp', 'KeyW'].includes(c)) this.move(0, -1);
      else if (['ArrowDown', 'KeyS'].includes(c)) this.move(0, 1);
      else if (['KeyC', 'KeyR', 'Tab'].includes(c)) { e.preventDefault && e.preventDefault(); this.outfit(); }
      else if (['Enter', 'Space', 'KeyJ', 'KeyF'].includes(c)) this.confirm();
      else if (['Escape', 'Backspace'].includes(c)) this.back();
    });
    this.hint = UI.hint(this, '');
    this.refresh();
  }
  // ---------------------------------------------------------------- pantalla de luchadores
  buildChars() {
    const G = this.add.graphics().setDepth(3); this.gridG = G;
    this.vs = this.add.image(W / 2, 176, 'vs_emblem').setScale(0.42).setDepth(4);
    this.time.delayedCall(500, () => { if (this.vs.visible) this.vsSheen = addSheen(this, this.vs, 2800); });
    this.tweens.add({ targets: this.vs, scale: 0.45, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    // lista vertical con scroll (estilo selector de consola): el elegido siempre al centro
    this.list = { cy: 452, gap: 40, pos: 0 };
    const hb = this.add.graphics().setDepth(3); this.listBar = hb;
    const bx = W / 2 - 190, by = this.list.cy - 22;
    hb.fillStyle(0xd52b1e, 0.35); hb.fillRect(bx - 10, by - 6, 400, 56);
    hb.fillGradientStyle(0x8a0c06, 0xd52b1e, 0x8a0c06, 0xd52b1e, 0.95); hb.fillRect(bx, by, 380, 44);
    hb.fillStyle(0xffffff, 0.22); hb.fillRect(bx, by, 380, 3);
    [BOL.red, BOL.yellow, BOL.green].forEach((c, k) => { hb.fillStyle(c, 1); hb.fillRect(bx + k * 380 / 3, by + 41, 380 / 3, 3); });
    hb.fillStyle(0xffffff, 1); hb.fillTriangle(bx + 10, this.list.cy - 7, bx + 10, this.list.cy + 7, bx + 20, this.list.cy); hb.fillTriangle(bx + 370, this.list.cy - 7, bx + 370, this.list.cy + 7, bx + 360, this.list.cy);
    this.listMask = this.add.graphics().setVisible(false); this.listMask.fillStyle(0xffffff); this.listMask.fillRect(W / 2 - 220, this.list.cy - 140, 440, 280);
    const mask = this.listMask.createGeometryMask();
    this.cells = CHAR_ORDER.map((k, i) => {
      const t = UI.text(this, W / 2, this.list.cy, CHARS[k].name, 22, '#ffffff', { strokeThickness: 4 }).setOrigin(0.5).setDepth(4).setMask(mask);
      const tag = UI.text(this, W / 2 + 175, this.list.cy, '', 12, CSS.gold, { strokeThickness: 3 }).setOrigin(1, 0.5).setDepth(4).setMask(mask);
      t.setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => { if (this.step < 2) { if (this.sel === i) this.confirm(); else { this.sel = i; Sound.play('select', 0.5); this.refresh(); } } });
      return { k, t, tag };
    });
    this.listHint = UI.text(this, W / 2, this.list.cy + 172, '↑ ↓  ELEGIR   ·   C  ROPA   ·   ENTER  CONFIRMAR', 12, '#c9cedc', { strokeThickness: 3 }).setOrigin(0.5).setDepth(4);
    this.rowLbl = [UI.text(this, W / 2, this.list.cy - 158, 'LUCHADORES  ·  CHOLITAS LUCHADORAS', 13, '#d8dcea', { strokeThickness: 3 }).setOrigin(0.5).setDepth(4)];
    // renders grandes y placas (J1 izquierda, rival derecha)
    this.side = [0, 1].map(sd => {
      const x = sd === 0 ? 225 : W - 225;
      const view = this.add.image(x, 580, 'r_condor').setOrigin(0.5, 1).setDepth(2).setVisible(false);
      const sh = this.add.image(x, 577, 'shadow').setDisplaySize(300, 54).setDepth(1).setVisible(false);
      const g = this.add.graphics().setDepth(7);
      const tag = UI.text(this, x, 596, '', 12, '#d8dcea', { strokeThickness: 3 }).setOrigin(0.5).setDepth(8);
      const name = UI.text(this, x, 620, '', 22, '#ffffff').setOrigin(0.5).setDepth(8);
      const nick = UI.text(this, x, 646, '', 13, '#ffffff', { strokeThickness: 3 }).setOrigin(0.5).setDepth(8);
      const move = UI.text(this, x, 688, '', 12, '#ffd27a', { strokeThickness: 3 }).setOrigin(0.5).setDepth(8);
      const quote = UI.text(this, x, 96, '', 14, '#ffffff', { fontStyle: 'italic', wordWrap: { width: 380 }, strokeThickness: 3 }).setOrigin(0.5, 0).setDepth(8);
      const skin = UI.text(this, x, 667, '', 12, '#9fe0ff', { strokeThickness: 3 }).setOrigin(0.5).setDepth(8);
      return { x, g, view, sh, tag, name, nick, quote, skin, move, shown: null };
    });
    this.statsG = this.add.graphics().setDepth(5);
    this.statLbl = [];
    this.info = UI.text(this, W / 2, 586, '', 14, '#e4e6ee', { wordWrap: { width: 400 }, align: 'center', strokeThickness: 3 }).setOrigin(0.5, 0).setDepth(5);
    this.charObjs = [G, this.vs, this.listBar, this.listHint, ...this.cells.flatMap(c => [c.t, c.tag]), ...this.rowLbl, ...this.side.flatMap(s => [s.g, s.view, s.sh, s.tag, s.name, s.nick, s.quote, s.skin, s.move]), this.statsG, this.info];
  }
  skinOf(k, sd) { const ch = CHARS[k]; const cur = sd === 0 ? this.pick.skin1 : this.pick.skin2; return ch.skins && ch.skins.includes(cur) ? cur : (ch.skins ? ch.skins[0] : k); }
  outfit() {
    if (this.step > 1) return;
    const k = CHAR_ORDER[this.sel], ch = CHARS[k]; if (!ch.skins) return;
    const key = this.step === 0 ? 'skin1' : 'skin2';
    const cur = this.skinOf(k, this.step); this.pick[key] = ch.skins[(ch.skins.indexOf(cur) + 1) % ch.skins.length];
    Sound.play('whoosh', 0.6); this.side[this.step].shown = null; this.refresh();
  }
  move(dx, dy) {
    if (this.step < 2) {
      const n = CHAR_ORDER.length; this.sel = (this.sel + (dy || dx) + n) % n;
    } else {
      const n = this.step === 2 ? ARENA_ORDER.length : this.step === 3 ? MODE_ORDER.length : DIFFS.length;
      this.sel = (this.sel + dx + dy + n) % n;
    }
    Sound.play('select', 0.6); this.refresh();
  }
  back() {
    Sound.play('select'); if (this.step === 0) return UI.fadeTo(this, 'Menu');
    this.step--;
    this.sel = this.step === 0 ? CHAR_ORDER.indexOf(this.pick.p1) : this.step === 1 ? CHAR_ORDER.indexOf(this.pick.p2) : this.step === 2 ? ARENA_ORDER.indexOf(this.pick.arena) : this.step === 3 ? MODE_ORDER.indexOf(this.pick.mode) : 1;
    this.refresh();
  }
  confirm() {
    Sound.play('confirm');
    if (this.step === 0) {
      this.pick.p1 = CHAR_ORDER[this.sel]; this.pick.skin1 = this.skinOf(this.pick.p1, 0); Announcer.name(this.pick.p1);
      this.step = 1; this.sel = (this.sel + 1) % CHAR_ORDER.length;
    } else if (this.step === 1) {
      this.pick.p2 = CHAR_ORDER[this.sel]; this.pick.skin2 = this.skinOf(this.pick.p2, 1);
      if (this.pick.p2 === this.pick.p1 && CHARS[this.pick.p1].skins && this.pick.skin1 === this.pick.skin2) this.pick.skin2 = CHARS[this.pick.p1].skins.find(s => s !== this.pick.skin1);
      Announcer.name(this.pick.p2); this.step = 2; this.sel = ARENA_ORDER.indexOf(this.pick.arena);
    } else if (this.step === 2) { this.pick.arena = ARENA_ORDER[this.sel]; this.step = 3; this.sel = MODE_ORDER.indexOf(this.pick.mode); }
    else if (this.step === 3) { this.pick.mode = MODE_ORDER[this.sel]; Announcer.mode(this.pick.mode); if (this.twoP) return this.start(); this.step = 4; this.sel = 1; }
    else return this.start();
    this.refresh();
  }
  start() {
    const p = this.pick;
    if (p.p1 === 'condor') { Save.data.condorSkin = p.skin1; Save.save(); }
    UI.fadeTo(this, 'Match', { p1: p.p1, p2: p.p2, skin1: p.skin1, skin2: p.skin2, arena: p.arena, mode: p.mode, cpu2: !this.twoP, twoP: this.twoP, diff: DIFFS[p.diff ?? 1].v });
  }
  // coloca los nombres: el elegido al centro, los vecinos más chicos y translúcidos (lista circular)
  layoutList(snap) {
    const L = this.list, n = CHAR_ORDER.length;
    this.cells.forEach((c, i) => {
      let d = i - L.pos; d = ((d % n) + n + n / 2) % n - n / 2;
      const a = Math.abs(d), on = a < 0.5;
      c.t.y = L.cy + d * L.gap; c.tag.y = c.t.y;
      c.t.setScale(on ? 1.08 : Math.max(0.72, 0.92 - a * 0.07)).setAlpha(a > 3.4 ? 0 : on ? 1 : Math.max(0.15, 0.8 - a * 0.2));
      c.t.setColor(on ? (this.step === 0 ? '#ffe27a' : '#ffffff') : CHARS[c.k].cholita ? '#ffb3dd' : '#d8dcea');
      c.tag.setAlpha(c.t.alpha);
    });
  }
  update(time, delta) {
    if (this.step > 1 || !this.side) return;
    if (this.list) {   // scroll suave hacia el elegido por el camino más corto
      const L = this.list, n = CHAR_ORDER.length; let d = this.sel - L.pos; d = ((d % n) + n + n / 2) % n - n / 2;
      if (Math.abs(d) > 0.001) { L.pos += d * Math.min(1, delta / 1000 * 14); L.pos = (L.pos + n) % n; this.layoutList(); }
    }
  }
  drawStats(ch, x) {
    const g = this.statsG; const lab = ['FUERZA', 'VELOCIDAD', 'AGUANTE'];
    [ch.stats.fuerza, ch.stats.velocidad, ch.stats.resistencia].forEach((v, i) => {
      const y = 640 + i * 22; g.fillStyle(0x111111, 0.9); g.fillRect(x - 70, y, 200, 10); g.fillStyle([BOL.red, BOL.yellow, BOL.green][i]); g.fillRect(x - 70, y, 20 * v, 10);
      this.statLbl.push(UI.text(this, x - 80, y + 5, lab[i], 11, '#dddddd').setOrigin(1, 0.5).setDepth(5));
    });
  }
  refresh() {
    const st = this.step, showChars = st < 2;
    this.title.setText([this.twoP ? 'JUGADOR 1: ELIGE LUCHADOR' : 'ELIGE TU LUCHADOR', this.twoP ? 'JUGADOR 2: ELIGE LUCHADOR' : 'ELIGE A TU RIVAL', 'ELIGE LA ARENA', 'TIPO DE LUCHA', 'DIFICULTAD'][st]);
    this.sub.setText('');
    this.hint.setText(showChars ? '' : '← → elegir   ·   ENTER confirmar   ·   ESC volver');
    this.objs.forEach(o => o.destroy()); this.objs = [];
    this.statLbl.forEach(t => t.destroy()); this.statLbl = []; this.statsG.clear();
    this.charObjs.forEach(o => o.setVisible(showChars));
    if (this.side) this.side.forEach(sd => sd.live && sd.live.setVisible(showChars));
    if (this.vsSheen) this.vsSheen.setVisible(showChars);
    if (this.side) this.side.forEach(sd => { sd.view.setVisible(false); sd.sh.setVisible(false); });
    if (showChars) {
      this.gridG.clear();
      this.cells.forEach((c, i) => { c.tag.setText(st === 1 && c.k === this.pick.p1 ? (this.twoP ? 'J1' : 'TÚ') : ''); });
      this.layoutList(true);
      const k = CHAR_ORDER[this.sel], ch = CHARS[k];
      [0, 1].forEach(sd => {
        const s = this.side[sd]; s.g.clear();
        const picked = sd < st, choosing = sd === st;
        const key = choosing ? k : picked ? (sd === 0 ? this.pick.p1 : this.pick.p2) : null;
        // placa negra con borde blanco brillante
        const px = s.x - 200, py = 582;
        s.g.fillStyle(0xffffff, 0.25); s.g.fillRect(px - 4, py - 4, 408, 130);
        s.g.fillStyle(0x05060a, 0.92); s.g.fillRect(px, py, 400, 122); s.g.lineStyle(2, 0xffffff, 0.95); s.g.strokeRect(px, py, 400, 122);
        s.g.fillStyle(sd === 0 ? 0xf7d046 : 0x30ff90, 1); s.g.fillRect(px, py + 118, 400, 4);
        const who = sd === 0 ? (this.twoP ? 'JUGADOR 1' : 'JUGADOR 1') : (this.twoP ? 'JUGADOR 2' : 'CPU');
        if (!key) { if (s.live) { s.live.destroy(); s.live = null; s.liveId = null; } s.tag.setText(who); s.name.setText('?'); s.nick.setText(''); s.quote.setText(''); s.skin.setText(''); s.move.setText(''); return; }
        const C = CHARS[key], skin = this.skinOf(key, sd);
        const id = key + skin;
        if (s.liveId !== id) {   // nuevo luchador: entra deslizándose, a todo color y animado
          if (s.live) { const o = s.live; this.tweens.add({ targets: o, alpha: 0, duration: 160, onComplete: () => o.destroy() }); }
          s.live = new LiveFighter(this, key, { skin, x: s.x, y: 572, h: C.cholita ? 400 : 460, face: sd === 0 ? 1 : -1, anim: 'idle', glow: sd === 0 ? 0xffb347 : 0x5cff9a, depth: 2 }).slideIn(120, 320);
          s.liveId = id; s.liveDone = false;
        }
        if (picked && !s.liveDone) { s.liveDone = true; s.live.confirm(); this.cameras.main.flash(120, 255, 255, 255); }
        if (!picked && s.liveDone) { s.liveDone = false; s.live.setAnim('idle'); }
        s.tag.setText(who + (picked ? '  ·  LISTO' : '  ·  ELIGIENDO...')).setColor(picked ? '#5cff9a' : '#d8dcea');
        s.name.setText(C.name).setColor(C.cholita ? '#ff9ad0' : CSS.gold); s.nick.setText(C.nick);
        s.quote.setText(picked ? '' : '"' + C.catch + '"');
        s.skin.setText(C.skins ? 'ROPA: ' + C.skinNames[C.skins.indexOf(skin)] + (picked ? '' : '   ·   C cambiar ropa') : 'ROPA: ÚNICA');
        s.move.setText('ESPECIAL: ' + C.signature + '   ·   REMATE: ' + C.finisher);
      });
      this.info.setText('');
      return;
    }
    if (st === 2) {
      ARENA_ORDER.forEach((a, i) => {
        const x = 230 + i * 410, y = 340, on = i === this.sel, cw = 380, chh = 241;
        const g = this.add.graphics();
        if (on) { g.fillStyle(0xff2a1a, 0.3); g.fillRect(x - cw / 2 - 12, y - chh / 2 - 12, cw + 24, chh + 24); }
        g.fillStyle(0x000000, 0.8); g.fillRect(x - cw / 2 - 4, y - chh / 2 - 4, cw + 8, chh + 8);
        const im = this.add.image(x, y, 'a_' + a).setDisplaySize(cw, chh).setInteractive({ useHandCursor: true });
        if (!on) im.setTint(0x6a6e80);
        im.on('pointerdown', () => { this.sel = i; this.confirm(); });
        im.on('pointerover', () => { if (this.sel !== i) { this.sel = i; Sound.play('select', 0.5); this.refresh(); } });
        const fr = this.add.graphics(); fr.lineStyle(on ? 5 : 2, on ? 0xff3322 : 0x555a6e, 1); fr.strokeRect(x - cw / 2, y - chh / 2, cw, chh);
        if (on) this.tweens.add({ targets: fr, alpha: 0.45, duration: 420, yoyo: true, repeat: -1 });
        const pl = UI.nameplate(this, x, y + chh / 2 + 48, cw, ARENAS[a].name, ARENAS[a].place.toUpperCase(), on ? 0xff3322 : 0x666a7e, 6);
        this.objs.push(g, im, fr, ...pl);
      });
    }
    if (st === 3) {
      const cols = { normal: 0xf7d046, extreme: 0xff4d4d, lastman: 0x7dd3ff, cage: 0xb9c2cc };
      MODE_ORDER.forEach((m, i) => {
        const on = i === this.sel, x = 175 + i * 310, y = 170;
        const g = this.add.graphics(); g.fillStyle(0x000000, on ? 0.75 : 0.45); g.fillRoundedRect(x - 140, y, 280, 400, 14);
        g.lineStyle(on ? 5 : 2, on ? cols[m] : 0x666666, 1); g.strokeRoundedRect(x - 140, y, 280, 400, 14);
        const ic = this.add.graphics(); drawModeIcon(ic, m, x, y + 80, cols[m]);
        const t = UI.text(this, x, y + 170, MODES[m].name, on ? 26 : 22, on ? CSS.yellow : '#ffffff').setOrigin(0.5);
        const ds = UI.text(this, x, y + 205, MODES[m].desc, 15, '#dddddd', { wordWrap: { width: 245 } }).setOrigin(0.5, 0);
        const z = this.add.rectangle(x, y + 200, 280, 400, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
        z.on('pointerdown', () => { this.sel = i; this.confirm(); });
        this.objs.push(g, ic, t, ds, z);
      });
    }
    if (st === 4) {
      DIFFS.forEach((d, i) => {
        const on = i === this.sel; const t = UI.text(this, W / 2, 260 + i * 90, d.name, on ? 56 : 40, on ? CSS.yellow : '#ffffff').setOrigin(0.5).setInteractive({ useHandCursor: true });
        t.on('pointerdown', () => { this.sel = i; this.pick.diff = i; this.start(); });
        this.objs.push(t);
      });
      this.pick.diff = this.sel;
    }
  }
}
// íconos dibujados de cada tipo de lucha
function drawModeIcon(g, m, x, y, col) {
  g.lineStyle(6, col, 1); g.fillStyle(col, 1);
  if (m === 'normal') {   // campana del ring
    g.fillTriangle(x - 46, y + 30, x + 46, y + 30, x, y - 40); g.fillCircle(x, y - 22, 26); g.fillStyle(0x111111, 1); g.fillCircle(x, y + 36, 9);
    g.lineBetween(x - 60, y + 30, x + 60, y + 30);
  } else if (m === 'extreme') {   // silla plegable
    g.lineBetween(x - 30, y - 50, x - 22, y + 50); g.lineBetween(x - 30, y + 2, x + 40, y + 2); g.lineBetween(x + 30, y + 2, x + 40, y + 50); g.lineBetween(x - 26, y + 2, x + 34, y + 50);
    g.fillRoundedRect(x - 40, y - 54, 26, 44, 5);
  } else if (m === 'lastman') {   // cuenta de 10
    g.strokeCircle(x, y, 52); g.lineBetween(x, y, x, y - 38); g.lineBetween(x, y, x + 28, y + 10);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; g.fillCircle(x + Math.sin(a) * 44, y - Math.cos(a) * 44, 3); }
  } else {   // jaula
    g.lineStyle(3, col, 1);
    for (let i = -4; i <= 4; i++) { g.lineBetween(x + i * 14 - 40, y - 50, x + i * 14 + 40, y + 50); g.lineBetween(x + i * 14 + 40, y - 50, x + i * 14 - 40, y + 50); }
    g.lineStyle(7, col, 1); g.strokeRect(x - 60, y - 52, 120, 104);
  }
}

// ===================================================================
//  HISTORIA
// ===================================================================
class StoryScene extends Phaser.Scene {
  constructor() { super('Story'); }
  init(d) { this.idx = d.idx || 0; this.after = d.after || false; this._leaving = false; }
  create() {
    const ch = STORY[this.idx];
    this.cameras.main.fadeIn(500);
    Sound.playMusic('m_title', { vol: 0.75 });
    if (this.after) {
      UI.bg(this, STORY[this.idx].arena + '_title', 0.5);
      UI.dialog(this, ch.after[0], ch.after[1], () => {
        const nx = this.idx + 1;
        if (nx >= STORY.length) UI.fadeTo(this, 'Ending', {});
        else UI.fadeTo(this, 'Story', { idx: nx });
      }, { left: false });
      return;
    }
    UI.bg(this, ch.arena + '_title', 0.45);
    // presentación del capítulo
    const opp = CHARS[ch.opp];
    UI.text(this, W / 2, 70, 'TEMPORADA 1 · ' + (this.idx + 1) + ' / ' + STORY.length, 22, '#dddddd').setOrigin(0.5);
    const t = UI.text(this, W / 2, 120, ch.title, 50, CSS.yellow).setOrigin(0.5).setScale(0.3); this.tweens.add({ targets: t, scale: 1, duration: 400, ease: 'Back.Out' });
    UI.text(this, W / 2, 172, ARENAS[ch.arena].place + '  ·  ' + MODES[ch.mode || 'normal'].name, 22, '#ffffff').setOrigin(0.5);
    const h = showFighter(this, 'condor', -200, 450, 300, { anim: 'idle' }); const v = showFighter(this, ch.opp, W + 200, 450, 300, { face: -1, anim: 'taunt' });
    this.tweens.add({ targets: h, x: 330, duration: 600, ease: 'Cubic.Out' }); this.tweens.add({ targets: v, x: W - 330, duration: 600, ease: 'Cubic.Out' });
    const vs = UI.text(this, W / 2, 330, 'VS', 90, '#ffffff').setOrigin(0.5).setAlpha(0); this.tweens.add({ targets: vs, alpha: 1, delay: 500, duration: 300 });
    Sound.play('boom', 0.4);
    let i = 0;
    const nextLine = () => {
      if (i >= ch.intro.length) return this.go();
      const [who, txt] = ch.intro[i++];
      UI.dialog(this, who, txt, nextLine);
    };
    this.time.delayedCall(1100, nextLine);
    this.input.keyboard.on('keydown-ESC', () => this.go());
  }
  go() {
    const ch = STORY[this.idx];
    UI.fadeTo(this, 'Match', { p1: 'condor', p2: ch.opp, arena: ch.arena, mode: ch.mode || 'normal', cpu2: true, diff: ch.diff, story: this.idx });
  }
}


// ===================================================================
//  CELEBRACIÓN DE VICTORIA (cinemática de cada luchador)
// ===================================================================
class VictoryScene extends Phaser.Scene {
  constructor() { super('Victory'); }
  init(d) { this.r = d; this._leaving = false; this.t = 0; this.anim = null; this.pump = 0; this.smashed = false; }
  at(sec, fn) { this.time.delayedCall(sec * 1000, () => { if (!this._leaving) fn(); }); }
  create() {
    const r = this.r, k = r.w, ch = CHARS[k];
    this.cameras.main.fadeIn(300);
    Sound.stopMusic(0.3); Sound.crowdStart(0.5);
    const comic = k === 'ingeniero';
    if (comic) {   // viñeta de cómic
      this.add.rectangle(0, 0, W, H, 0xf2ead6).setOrigin(0);
      const g = this.add.graphics(); g.lineStyle(2, 0xd8ccae, 1);
      for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; g.lineBetween(560, 330, 560 + Math.cos(a) * 1200, 330 + Math.sin(a) * 1200); }
      g.fillStyle(0xc9bd9c, 1); for (let x = 0; x < W; x += 18) for (let y = 470; y < H; y += 18) g.fillCircle(x + (y / 18 % 2) * 9, y, 3);
      g.lineStyle(4, 0x222222, 1); for (let i = 0; i < 5; i++) g.strokeRect(760 + i * 40, 420 - i * 34, 520, 34);
    } else {
      this.add.image(W / 2, H / 2, r.cfg.arena + '_title').setDisplaySize(W, H).setTint(0x777777);
      this.add.image(W / 2, 300, 'softglow').setScale(9).setBlendMode('ADD').setAlpha(0.35).setTint(ch.hero ? 0xffe9a0 : ch.cholita ? 0xffa0d8 : 0xffb0a0);
    }
    this.add.rectangle(0, 0, W, 64, 0x000000).setOrigin(0).setDepth(50); this.add.rectangle(0, H - 64, W, 64, 0x000000).setOrigin(0).setDepth(50);
    UI.text(this, W / 2, H - 32, '¡VICTORIA DE ' + ch.name + '!', 30, ch.hero ? CSS.gold : ch.cholita ? '#ff9ad0' : '#ff6b6b').setOrigin(0.5).setDepth(51);
    UI.text(this, W - 16, 32, 'ENTER para seguir', 15, '#bbbbbb').setOrigin(1, 0.5).setDepth(51);
    const hx = comic ? 560 : W / 2, hy = 650, hh = 500;
    const skin = r.skinW || (k === 'condor' ? (Save.data.condorSkin || 'condor') : k);
    this.v = showFighter(this, k, hx, hy, hh, { skin, anim: 'victory' }).setDepth(5);
    this.hx = hx; this.hy = hy; this.hh = hh; this.base = this.v.scaleY;
    this.dur = ch.cholita ? 7 : { condor: 6.5, capataz: 6.2, general: Math.max(9.5, 1.1 + (Announcer.dur('vic_general') || 4) + 1.8), ingeniero: 8.5 }[k];
    this.fx = this.add.particles(0, 0, 'confetti', { lifespan: 3500, speedX: { min: -160, max: 160 }, speedY: { min: 60, max: 240 }, rotate: { min: 0, max: 360 }, tint: [BOL.red, BOL.yellow, BOL.green, 0xffffff], emitting: false }).setDepth(40);
    (this['play_' + k] || this.play_cholita).call(this);
    // portada de periódico: en lucha libre siempre; en la historia, solo al ganar la final
    const news = r.cfg.story == null || (r.winner === 0 && r.cfg.story + 1 >= STORY.length);
    const go = () => { if (this._leaving) return; Announcer.stop(); UI.fadeTo(this, news ? 'News' : 'Result', r); };
    this.at(this.dur, go);
    this.input.keyboard.on('keydown-ENTER', go); this.input.keyboard.on('keydown-ESC', go); this.input.on('pointerdown', go);
  }
  say(x, y, txt, tail, opts = {}) { const b = UI.bubble(this, x, y, txt, Object.assign({ size: 32, w: 520, tail }, opts)); b.setDepth(45); return b; }
  head() { return { x: this.hx + 10, y: this.hy - this.hh * 0.86 }; }
  // ---------------- Cóndor: ¡Bolivia! ¡Bolivia! ¡Bolivia!
  play_condor() {
    Sound.play('cheer', 1); Sound.crowdLevel(0.9);
    Announcer.line('vic_crowd', { vol: 0.9 }); this.at(0.15, () => Announcer.line('vic_condor', { overlap: true }));
    this.flags = this.add.graphics().setDepth(4);
    this.at(0.15, () => {
      const b = this.say(900, 160, '¡Sin platita y ganando!', this.head(), { size: 40 });
      this.tweens.add({ targets: b, alpha: 0, delay: Math.max(1200, Announcer.dur('vic_condor') * 1000 + 500), duration: 250, onComplete: () => b.destroy() });
    });
    [0.15, 1.3, 2.45].forEach((t) => this.at(t, () => { this.pump = 1; this.fx.explode(40, Phaser.Math.Between(300, 980), 64); this.cameras.main.shake(120, 0.004); }));
    this.at(3.6, () => { this.fx.explode(90, W / 2, 64); Sound.play('cheer', 1); });
    this.anim = (t) => {
      this.pump = Math.max(0, this.pump - 0.05);
      this.v.setAnim(this.pump > 0.3 || t > 3.6 ? 'victory' : 'taunt'); this.v.bob = this.pump * 40 + (t > 3.6 ? Math.abs(Math.sin(t * 5.4)) * 24 : 0); this.v.layout();
      const g = this.flags; g.clear();
      for (const [x0, s] of [[150, 1], [1130, -1]]) {
        g.fillStyle(0x553311, 1); g.fillRect(x0 - 4, 120, 8, 420);
        const cols = [BOL.red, BOL.yellow, BOL.green];
        for (let i = 0; i < 3; i++) for (let j = 0; j < 20; j++) { const x = x0 + s * j * 9, wv = Math.sin(t * 7 - j * 0.45) * 10 * (j / 20); g.fillStyle(cols[i], 1); g.fillRect(s > 0 ? x : x - 9, 125 + i * 40 + wv, 10, 41); }
      }
    };
  }
  // ---------------- Barba Verde: no puedo perder... ¡CARAJO!
  play_capataz() {
    Announcer.line('vic_capataz');
    const dC = 0.1;
    this.at(0.75, () => { this.b1 = this.say(900, 330, '¡Yo no puedo perder!', this.head(), { size: 34 }); });
    this.at(dC, () => {
      const t = UI.text(this, W / 2, 170, '¡CARAJO!', 110, '#ff3b30', { strokeThickness: 14 }).setOrigin(0.5).setScale(2.5).setDepth(46);
      this.tweens.add({ targets: t, scale: 1, duration: 220, ease: 'Back.Out' });
      this.cameras.main.shake(700, 0.02); this.cameras.main.flash(180, 255, 90, 60);
      Sound.play('boom', 1); Sound.play('slam', 1); this.fx.explode(60, W / 2, 64);
    });
    this.anim = (t) => {
      if (t < dC) { this.v.setAnim('block'); this.v.x = this.hx + Math.sin(t * 60) * 2; }
      else { this.v.setAnim('victory'); this.v.x = this.hx; this.v.bob = Math.abs(Math.sin(t * 6)) * 20; this.v.layout(); }
    };
  }
  // ---------------- General: "yo soy la garantía" con rock ochentero
  play_general() {
    // canta su audio de victoria: música y público muy bajos mientras canta
    Sound.stopMusic(0.5); Sound.play('cheer', 0.6);
    this.at(1.1, () => Announcer.line('vic_general', { deep: true }));
    const d = Announcer.dur('vic_general') || 4;
    this.at(1.1 + d + 0.2, () => { this.fx.explode(80, W / 2, 64); Sound.play('cheer', 1); });
    const beat = 60 / 118;
    this.anim = (t) => {
      const b = Math.floor(t / beat), seq = ['punch', 'punch2', 'kick', 'taunt', 'special', 'idle', 'victory', 'victory'];
      this.v.setAnim(seq[b % seq.length], t * 4); this.v.bob = Math.abs(Math.sin(t * Math.PI / beat)) * 14; this.v.layout();
      if (Math.random() < 0.035) { const n = this.add.image(this.hx + Phaser.Math.Between(-260, 260), 430, 'star').setTint(BOL.yellow).setDepth(44).setScale(0.8); this.tweens.add({ targets: n, y: 120, alpha: 0, angle: 180, duration: 1800, onComplete: () => n.destroy() }); }
    };
  }
  // ---------------- Ejecutivo: viñeta de cómic con la maleta lista
  play_ingeniero() {
    const loser = this.r.l;
    this.lv = showFighter(this, loser, 1080, 620, 300, { face: -1, anim: 'hurt' }).setDepth(3);
    Announcer.line('vic_ingeniero');
    const d = Announcer.dur('vic_ingeniero') || 5;
    const plane = this.add.image(-200, 140, 'ico_avion').setScale(0.9).setDepth(6);
    this.at(0.1, () => { this.b1 = this.say(300, 150, '¡Ya no más robadera, gastadera ni mamadera!', this.head(), { size: 26, w: 380 }); this.tweens.add({ targets: plane, x: 300, duration: 1600, ease: 'Sine.InOut' }); Sound.play('whoosh'); });
    this.at(d * 0.8, () => { this.tweens.add({ targets: plane, x: W + 300, y: -60, duration: 1400, ease: 'Quad.In' }); Sound.play('boom', 0.6); this.fx.explode(50, this.hx, 64); });
    this.at(d + 0.3, () => {
      this.lv.setAnim('block'); this.add.image(1000, 470, 'belt').setScale(0.42).setDepth(4);
    });
    this.dur = d + 3.0;
    this.anim = (t) => { this.v.setAnim(t < d * 0.55 ? 'idle' : 'victory'); this.v.bob = t > d * 0.55 ? Math.abs(Math.sin(t * 6)) * 16 : 0; this.v.layout(); };
  }
  // ---------------- Cholitas: "¡Carajo, no puedo perder con este sonso!"
  play_cholita() {
    Sound.play('cheer', 1); Sound.crowdLevel(0.9);
    Sound.playMusic('m_cholitas', { vol: 0.7, fadeIn: 0.2 });
    const vk = Sound.buffers.cho_victory ? 'cho_victory' : 'vic_' + this.r.w;   // "¡La pollera me la respetas!"
    this.at(0.2, () => Announcer.line(vk, { vol: 1.2 }));
    const d = Math.max(4.5, Announcer.dur(vk) + 1.5);
    this.at(0.1, () => { this.b1 = this.say(900, 160, '¡LA POLLERA ME LA RESPETAS!', this.head(), { size: 30, w: 420 }); });
    this.at(d * 0.6, () => { if (this.b1) this.b1.destroy(); this.say(360, 170, '¡QUE VIVA LA CHOLITA LUCHADORA!', this.head(), { size: 28, w: 380 }); this.fx.explode(80, W / 2, 64); Sound.play('cheer', 1); });
    this.anim = (t) => {
      this.v.setAnim(t < d * 0.6 ? 'taunt' : 'victory', t * 5); this.v.bob = Math.abs(Math.sin(t * 7)) * 22;
      this.v.scaleX = this.base * (t > d * 0.6 && Math.floor(t * 3) % 2 ? -1 : 1); this.v.layout();
    };
  }
  update(time, delta) { const dt = Math.min(delta, 50) / 1000; this.t += dt; if (this.anim) this.anim(this.t); }
}

// ===================================================================
//  PORTADA DE PERIÓDICO: "¡X, NUEVO PRESIDENTE!"
// ===================================================================
class NewsScene extends Phaser.Scene {
  constructor() { super('News'); }
  init(d) { this.r = d; this._leaving = false; }
  create() {
    const r = this.r, wk = r.w, lk = r.l, wc = CHARS[wk], lc = CHARS[lk], how = r.how || 'pin';
    this.cameras.main.fadeIn(300);
    this.add.rectangle(0, 0, W, H, 0x0b0a10).setOrigin(0);
    this.add.image(W / 2, H / 2, 'softglow').setScale(10).setBlendMode('ADD').setAlpha(0.25).setTint(0xfff0c8);
    const serif = (x, y, txt, size, opts = {}) => this.add.text(x, y, txt, Object.assign({ fontFamily: 'Georgia, "Times New Roman", serif', fontSize: size + 'px', color: '#141210', fontStyle: 'bold', align: 'center' }, opts)).setOrigin(opts.ox ?? 0.5, opts.oy ?? 0.5);
    const page = this.add.container(W / 2, H / 2 + 8);
    const PW = 840, PH = 640, L = -PW / 2, T = -PH / 2;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.45); g.fillRect(L + 14, T + 16, PW, PH);                      // sombra
    g.fillStyle(0xefe8d6, 1); g.fillRect(L, T, PW, PH);                                  // papel
    g.fillStyle(0xe2d9c2, 1); for (let i = 0; i < 26; i++) g.fillRect(L + Phaser.Math.Between(0, PW - 60), T + Phaser.Math.Between(0, PH - 4), Phaser.Math.Between(20, 70), 2);   // manchitas
    g.lineStyle(3, 0x141210, 1); g.lineBetween(L + 24, T + 20, -L - 24, T + 20); g.lineBetween(L + 24, T + 108, -L - 24, T + 108);
    g.lineStyle(1, 0x141210, 1); g.lineBetween(L + 24, T + 113, -L - 24, T + 113); g.lineBetween(L + 24, T + 140, -L - 24, T + 140);
    page.add(g);
    page.add(serif(0, T + 64, 'EL CUADRILÁTERO', 66, { fontStyle: 'bold' }));
    page.add(serif(0, T + 127, 'EDICIÓN EXTRAORDINARIA  ·  DEBATE A MUERTE  ·  PRECIO: UN VOTO', 15, { fontStyle: 'normal' }));
    const pres = wc.cholita ? 'NUEVA PRESIDENTA' : 'NUEVO PRESIDENTE';
    const head = serif(0, T + 190, '¡' + wc.name + ', ' + pres + '!', 64, { fontFamily: 'Impact, "Arial Black", Arial, sans-serif', fontStyle: 'normal' });
    for (let fs = 64; head.width > PW - 50 && fs > 30; fs -= 2) head.setFontSize(fs);   // titular en una sola línea
    page.add(head);
    const sub = { pin: 'Ganó con el conteo de tres: uno, dos, tres... ¡y directo a Palacio!',
      lastman: 'Destituyó por nocaut ' + ((n) => n.startsWith('El ') ? 'al ' + n.slice(3) : 'a ' + n)(lc.name.toLowerCase().replace(/(^|\s)\S/g, m => m.toUpperCase())) + ' y nadie se levantó a reclamar',
      time: 'Se impuso por mayoría de vida al cierre de las urnas',
      escape: 'Escapó de la jaula directo a la Silla Presidencial' }[how] || 'Ganó la Silla Presidencial a puño limpio';
    page.add(serif(0, T + 248, sub, 22, { fontStyle: 'italic', color: '#3a342c', wordWrap: { width: PW - 80 } }));
    // foto principal (ganador) en blanco y negro
    const px = L + 28, py = T + 280, pw = 400, ph = 330;
    const ph1 = this.add.graphics(); ph1.fillStyle(0x6d6a63, 1); ph1.fillRect(px, py, pw, ph); ph1.fillStyle(0x8b877d, 1); ph1.fillRect(px, py + ph * 0.72, pw, ph * 0.28);
    ph1.lineStyle(3, 0x141210, 1); ph1.strokeRect(px, py, pw, ph); page.add(ph1);
    const hero = showFighter(this, wk, px + pw / 2, py + ph - 10, 290, { anim: 'victory', skin: r.skinW }); hero.setTint(0xb8b0a0); page.add(hero);
    const stamp = serif(px + pw - 70, py + 34, '¡EXCLUSIVO!', 20, { color: '#c4161c', fontFamily: 'Impact, "Arial Black", Arial, sans-serif', fontStyle: 'normal', backgroundColor: '#efe8d6', padding: { x: 6, y: 2 } }).setAngle(12);
    page.add(stamp);
    // columna derecha: el perdedor pide recuento
    const cx = 60, cw = -L - 28 - cx;
    page.add(serif(cx, py + 4, lc.name + ' PIDE RECUENTO DE VOTOS', 22, { ox: 0, oy: 0, align: 'left', wordWrap: { width: cw } }));
    const ph2 = this.add.graphics(), qx = cx + cw - 140, qy = py + 70; ph2.fillStyle(0x6d6a63, 1); ph2.fillRect(qx, qy, 140, 150); ph2.lineStyle(2, 0x141210, 1); ph2.strokeRect(qx, qy, 140, 150); page.add(ph2);
    const los = showFighter(this, lk, qx + 70, qy + 146, 135, { anim: 'idle' }); los.setTint(0x9c958a); page.add(los);
    const lines = this.add.graphics(); lines.fillStyle(0x8f877a, 1);
    for (let i = 0; i < 9; i++) lines.fillRect(cx, qy + 4 + i * 16, cw - 160 - (i % 3 === 2 ? 30 : 0), 6);
    for (let i = 0; i < 4; i++) lines.fillRect(cx, qy + 232 + i * 16, cw - (i === 3 ? 90 : 0), 6);
    page.add(lines);
    const appr = Math.round(50 + 45 * Math.max(0, Math.min(1, r.hp ? r.hp[r.winner] : 0.6)));
    page.add(serif(cx, qy + 176, 'APROBACIÓN POPULAR: ' + appr + '%', 20, { ox: 0, oy: 0, align: 'left', color: '#c4161c' }));
    page.add(serif(cx, qy + 202, 'Fuente: encuesta a puño limpio', 14, { ox: 0, oy: 0, align: 'left', fontStyle: 'italic', color: '#3a342c' }));
    // la portada entra girando
    page.setScale(0.05).setAngle(-720);
    Sound.play('whoosh');
    this.tweens.add({ targets: page, scale: 1, angle: -2.5, duration: 1000, ease: 'Cubic.Out', onComplete: () => {
      Sound.play('slam', 0.8); Sound.play('cheer', 0.7); this.cameras.main.shake(180, 0.006);
      UI.text(this, W - 16, H - 22, 'ENTER para seguir', 15, '#bbbbbb').setOrigin(1, 0.5);
    } });
    const go = () => { if (this._leaving) return; UI.fadeTo(this, 'Result', r); };
    this.time.delayedCall(7500, go);
    this.time.delayedCall(900, () => { this.input.keyboard.on('keydown-ENTER', go); this.input.keyboard.on('keydown-ESC', go); this.input.on('pointerdown', go); });
  }
}
// ===================================================================
class ResultScene extends Phaser.Scene {
  constructor() { super('Result'); }
  init(d) { this.r = d; this._leaving = false; }
  create() {
    const r = this.r, cfg = r.cfg, wch = CHARS[r.w];
    this.cameras.main.fadeIn(400);
    UI.bg(this, cfg.arena + '_title', 0.55);
    const story = cfg.story != null, playerWon = (r.winner === 0 && !cfg.cpu1) || (cfg.twoP);
    const won = r.winner === 0;
    showFighter(this, r.w, 300, 690, 400, { anim: 'victory', skin: r.skinW });
    UI.panel(this, 560, 90, 660, 560, 0.78);
    UI.text(this, 890, 140, won || cfg.twoP ? '¡VICTORIA!' : '¡FUERA DEL PALACIO!', won || cfg.twoP ? 60 : 46, won || cfg.twoP ? CSS.yellow : '#ff5a5a').setOrigin(0.5);
    UI.text(this, 890, 205, 'Ganador: ' + wch.name + '  ·  ' + MODES[cfg.mode || 'normal'].short, 22, '#ffffff').setOrigin(0.5);
    const s1 = r.stats[0], s2 = r.stats[1];
    const rows = [['', CHARS[cfg.p1].short, CHARS[cfg.p2].short], ['Daño causado', s1.dmg, s2.dmg], ['Golpes y llaves', s1.moves, s2.moves], ['Contraataques', s1.reversals, s2.reversals], ['Vida final', Math.round(r.hp[0] * 100) + '%', Math.round(r.hp[1] * 100) + '%']];
    rows.forEach((row, i) => { UI.text(this, 620, 260 + i * 44, String(row[0]), 20, '#cfd6ff', { align: 'left' }); UI.text(this, 980, 260 + i * 44, String(row[1]), 22, i ? '#ffffff' : CSS.gold).setOrigin(0.5, 0); UI.text(this, 1130, 260 + i * 44, String(row[2]), 22, i ? '#ffffff' : '#ff7a7a').setOrigin(0.5, 0); });
    UI.text(this, 620, 490, 'Duración: ' + Math.floor(r.time / 60) + ':' + String(Math.floor(r.time % 60)).padStart(2, '0'), 18, '#dddddd', { align: 'left' });
    const items = [];
    if (story && won) {
      Save.data.story = Math.max(Save.data.story, cfg.story + 1); Save.data.wins++; Save.save();
      items.push({ label: cfg.story + 1 >= STORY.length ? 'VER EL FINAL' : 'CONTINUAR HISTORIA', id: 'next' });
    }
    if (!story && won && !cfg.twoP) { Save.data.wins++; Save.save(); }
    items.push({ label: won && story ? 'REPETIR LUCHA' : won || cfg.twoP ? 'REVANCHA' : 'PEDIR RECUENTO · CONTINUAR', id: 'again' });
    if (!story) items.push({ label: 'CAMBIAR LUCHADORES', id: 'select' });
    items.push({ label: 'MENÚ PRINCIPAL', id: 'menu' });
    UI.menu(this, 890, 545, items, (it) => {
      if (it.id === 'next') UI.fadeTo(this, 'Story', { idx: cfg.story, after: true });
      if (it.id === 'again') UI.fadeTo(this, 'Match', cfg);
      if (it.id === 'select') UI.fadeTo(this, 'Select', { twoP: cfg.twoP });
      if (it.id === 'menu') UI.fadeTo(this, 'Menu');
    }, { gap: 46, size: 22, minW: 420 });
    if (won) Sound.play('cheer', 0.6);
    else if (!cfg.twoP) this.time.delayedCall(500, () => Announcer.lines(['ann_gameover']));   // game over / continuar
    this.events.once('shutdown', () => Announcer.stop());
  }
}

// ===================================================================
class EndingScene extends Phaser.Scene {
  constructor() { super('Ending'); }
  init(d) { this.creditsOnly = !!(d && d.creditsOnly); this._leaving = false; }
  create() {
    this.cameras.main.fadeIn(800);
    if (this.creditsOnly) { Sound.playMusic('m_title', { vol: 0.8 }); return this.credits(); }
    Save.data.champion = true; Save.data.story = 3; Save.save();
    Sound.playMusic('m_condor', { vol: 0.9 }); Sound.crowdStart(0.8); Sound.play('cheer');
    this.events.once('shutdown', () => Sound.crowdStop());
    UI.bg(this, 'estadio_title', 0.25);
    const fw = this.add.particles(0, 0, 'flare', { lifespan: 900, speed: { min: 120, max: 320 }, scale: { start: 0.3, end: 0 }, gravityY: 120, blendMode: 'ADD', emitting: false });
    this.time.addEvent({ delay: 550, loop: true, callback: () => { fw.setParticleTint(Phaser.Utils.Array.GetRandom([BOL.red, BOL.yellow, BOL.green, 0xffffff])); fw.explode(40, Phaser.Math.Between(120, W - 120), Phaser.Math.Between(60, 300)); Sound.play('boom', 0.25); } });
    this.add.particles(0, 0, 'confetti', { x: { min: 0, max: W }, y: -10, lifespan: 5000, speedY: { min: 100, max: 220 }, speedX: { min: -50, max: 50 }, rotate: { min: 0, max: 360 }, tint: [BOL.red, BOL.yellow, BOL.green], frequency: 25 });
    const hero = showFighter(this, 'condor', 640, 700, 470);
    const belt = this.add.image(780, 200, 'prop_chair').setScale(1.3).setAngle(-8);
    this.tweens.add({ targets: belt, y: 175, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.InOut' });
    const t = UI.text(this, W / 2, 70, '¡NUEVO PRESIDENTE!', 68, CSS.yellow).setOrigin(0.5).setScale(0.2);
    this.tweens.add({ targets: t, scale: 1, duration: 600, ease: 'Back.Out' });
    UI.text(this, W / 2, 140, 'Ganó la Silla Presidencial a puño limpio. ¡Sin recuento!', 26, '#ffffff').setOrigin(0.5);
    if (Sound.buffers.ann_win_condor) Announcer.lines(['ann_win_condor']); else Announcer.say('champ');
    this.time.delayedCall(7000, () => {
      Sound.crowdStop(); Sound.stopMusic(1);
      const dark = this.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0).setDepth(50);
      this.tweens.add({ targets: dark, fillAlpha: 0.9, duration: 900 });
      const gen = showFighter(this, 'general', 1100, 720, 520).setDepth(51).setTintFill(0x000000).setAlpha(0);
      this.tweens.add({ targets: gen, alpha: 1, x: 1000, duration: 1500 });
      Sound.play('boom', 0.6);
      this.time.delayedCall(1300, () => {
        UI.text(this, 480, 220, 'Pero en las sombras...\n"¡Esto no termina aquí, Pollo!"', 32, '#ff6b6b').setOrigin(0.5).setDepth(52);
        Sound.playMusic('m_general', { vol: 0.8 });
        this.time.delayedCall(2200, () => {
          const s2 = UI.text(this, 480, 400, 'TEMPORADA 2', 86, CSS.yellow).setOrigin(0.5).setDepth(52).setScale(0.3);
          this.tweens.add({ targets: s2, scale: 1, duration: 500, ease: 'Back.Out' });
          UI.text(this, 480, 475, 'PRÓXIMAMENTE', 34, '#ffffff').setOrigin(0.5).setDepth(52);
          this.time.delayedCall(4000, () => this.credits());
        });
      });
    });
  }
  credits() {
    this.add.rectangle(0, 0, W, H, 0x04050c, 1).setOrigin(0).setDepth(60);
    const lines = [['DEBATE A MUERTE: TODOS POR EL PODER', 36, CSS.yellow], ['Temporada 1 · La Silla Presidencial', 24, '#ffffff'], ['', 20], ['Proyecto de videojuego · Unifranz', 22, '#ffffff'], ['Ingeniería de Sistemas', 20, '#cccccc'], ['', 20],
      ['EQUIPO', 30, CSS.yellow], ['Leonardo Dante Herrera Fernández', 24, '#ffffff'], ['David Condori Romero', 24, '#ffffff'], ['Andrew Gonzales Butron', 24, '#ffffff'], ['', 20],
      ['DOCENTE', 30, CSS.yellow], ['Ing. Richard Gimenez Velazco', 24, '#ffffff'], ['', 20],
      ['Hecho con Phaser 3 · Arenas renderizadas en 3D', 20, '#cfd6ff'], ['Música y sonido originales generados para el juego', 20, '#cfd6ff'], ['', 20], ['¡Gracias por jugar!', 34, CSS.yellow], ['', 20], ['Presiona ENTER', 20, '#bbbbbb']];
    const c = this.add.container(W / 2, H + 20).setDepth(61);
    let y = 0; for (const [s, z, col] of lines) { c.add(UI.text(this, 0, y, s, z, col || '#ffffff').setOrigin(0.5)); y += z * 1.75; }
    this.tweens.add({ targets: c, y: 60, duration: 16000 });
    const back = () => UI.fadeTo(this, 'Menu');
    this.time.delayedCall(1500, () => { this.input.keyboard.once('keydown-ENTER', back); this.input.keyboard.once('keydown-ESC', back); this.input.once('pointerdown', back); });
  }
}
