// =====================================================================
//  UTILIDADES DE INTERFAZ
// =====================================================================
const UI = {
  text(scene, x, y, str, size = 24, color = '#ffffff', opts = {}) {
    return scene.add.text(x, y, str, Object.assign({
      fontFamily: FONT, fontSize: size + 'px', color, stroke: '#000000',
      strokeThickness: Math.max(3, Math.round(size / 6)), align: 'center',
      shadow: { offsetX: 0, offsetY: Math.max(2, size / 14), color: '#000000', blur: 6, fill: true, stroke: true }
    }, opts));
  },
  // globo de diálogo de cómic: (x,y) centro; tail = punto al que apunta la colita
  bubble(scene, x, y, str, opts = {}) {
    const size = opts.size || 24, wrap = opts.w || 360;
    const t = scene.add.text(0, 0, str, { fontFamily: FONT, fontSize: size + 'px', color: '#111111', align: 'center', wordWrap: { width: wrap }, fontStyle: opts.italic ? 'italic' : 'normal' }).setOrigin(0.5);
    const bw = t.width + 44, bh = t.height + 30, g = scene.add.graphics();
    const tx = (opts.tail ? opts.tail.x : x) - x, ty = (opts.tail ? opts.tail.y : y + bh) - y;
    const base = Math.max(-bw / 2 + 30, Math.min(bw / 2 - 30, tx * 0.35));
    const by = ty > 0 ? bh / 2 - 4 : -bh / 2 + 4;
    g.fillStyle(0x111111, 1);
    if (opts.tail) g.fillTriangle(base - 20, by, base + 20, by, tx, ty);
    g.fillRoundedRect(-bw / 2 - 4, -bh / 2 - 4, bw + 8, bh + 8, Math.min(30, bh / 2 + 4));
    g.fillStyle(opts.fill ?? 0xffffff, 1);
    if (opts.tail) g.fillTriangle(base - 13, by - (ty > 0 ? 6 : -6), base + 13, by - (ty > 0 ? 6 : -6), tx + (ty > 0 ? 0 : 0), ty + (ty > 0 ? -8 : 8));
    g.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, Math.min(26, bh / 2));
    const c = scene.add.container(x, y, [g, t]); c.txt = t; c.bw = bw; c.bh = bh;
    if (opts.pop !== false) { c.setScale(0.2); scene.tweens.add({ targets: c, scale: 1, duration: 260, ease: 'Back.Out' }); }
    return c;
  },
  tricolor(scene, x, y, w, h) {
    const g = scene.add.graphics();
    g.fillStyle(BOL.red); g.fillRect(x, y, w, h / 3); g.fillStyle(BOL.yellow); g.fillRect(x, y + h / 3, w, h / 3); g.fillStyle(BOL.green); g.fillRect(x, y + 2 * h / 3, w, h / 3);
    return g;
  },
  panel(scene, x, y, w, h, alpha = 0.72) {
    const g = scene.add.graphics();
    g.fillStyle(0x05070f, alpha); g.fillRoundedRect(x, y, w, h, 12);
    g.lineStyle(2, 0xf7d046, 0.85); g.strokeRoundedRect(x, y, w, h, 12);
    return g;
  },
  logo(scene, x, y, s = 1) {
    const o = [];
    const t1 = scene.add.text(x, y, 'DEBATE A MUERTE', { fontFamily: FONT, fontSize: Math.round(92 * s) + 'px', stroke: '#140700', strokeThickness: Math.round(14 * s), shadow: { offsetX: 0, offsetY: 8 * s, color: '#000', blur: 18, fill: true, stroke: true } }).setOrigin(0.5);
    const grd = t1.context.createLinearGradient(0, 0, 0, t1.height);
    grd.addColorStop(0.18, '#ff3b30'); grd.addColorStop(0.41, '#d52b1e'); grd.addColorStop(0.42, '#ffe14d'); grd.addColorStop(0.6, '#f9c300'); grd.addColorStop(0.61, '#20c05a'); grd.addColorStop(0.85, '#007934');
    t1.setFill(grd); o.push(t1);
    const t2 = scene.add.text(x, y + 92 * s, 'TODOS POR EL PODER', { fontFamily: FONT, fontSize: Math.round(72 * s) + 'px', stroke: '#000', strokeThickness: Math.round(10 * s), shadow: { offsetX: 0, offsetY: 6 * s, color: '#000', blur: 14, fill: true, stroke: true } }).setOrigin(0.5);
    const g2 = t2.context.createLinearGradient(0, 0, 0, t2.height); g2.addColorStop(0.2, '#fff8d8'); g2.addColorStop(0.55, '#f7d046'); g2.addColorStop(0.9, '#a8780c'); t2.setFill(g2); o.push(t2);
    o.push(UI.text(scene, x, y + 158 * s, 'TEMPORADA 1 · LA SILLA PRESIDENCIAL', Math.round(26 * s), '#ffffff').setOrigin(0.5));
    return o;
  },
  // menú vertical (teclado + mouse/táctil)
  menu(scene, x, y, items, onPick, opts = {}) {
    const gap = opts.gap || 54, size = opts.size || 30;
    let sel = items.findIndex(it => !it.disabled); if (sel < 0) sel = 0;
    const objs = items.map((it, i) => {
      const t = UI.text(scene, x, y + i * gap, it.label, size, '#ffffff').setOrigin(opts.alignLeft ? 0 : 0.5, 0.5).setDepth(opts.depth || 10);
      t.setInteractive({ useHandCursor: !it.disabled });
      t.on('pointerover', () => { if (!it.disabled && sel !== i) { sel = i; refresh(); Sound.play('select', 0.6); } });
      t.on('pointerdown', () => { if (!it.disabled) { Sound.play('confirm'); onPick(it, i); } else Sound.play('error'); });
      return t;
    });
    const bar = scene.add.graphics().setDepth((opts.depth || 10) - 1);
    const refresh = () => {
      objs.forEach((o, i) => { o.setColor(items[i].disabled ? '#6b6b6b' : (i === sel ? '#111111' : '#ffffff')); o.setStroke(i === sel ? '#f7d046' : '#000000', i === sel ? 0 : Math.max(3, size / 6)); });
      const o = objs[sel], w = Math.max(o.width + 60, opts.minW || 0);
      bar.clear(); bar.fillStyle(0xf7d046, 1);
      const bx = opts.alignLeft ? o.x - 22 : o.x - w / 2;
      bar.fillRoundedRect(bx, o.y - size * 0.72, w, size * 1.44, 8);
      bar.fillStyle(BOL.red); bar.fillRect(bx, o.y + size * 0.62, w / 3, 4); bar.fillStyle(BOL.yellow); bar.fillRect(bx + w / 3, o.y + size * 0.62, w / 3, 4); bar.fillStyle(BOL.green); bar.fillRect(bx + 2 * w / 3, o.y + size * 0.62, w / 3, 4);
    };
    refresh();
    const move = (d) => { let n = sel; for (let k = 0; k < items.length; k++) { n = (n + d + items.length) % items.length; if (!items[n].disabled) break; } sel = n; refresh(); Sound.play('select', 0.6); };
    const onKey = (e) => {
      if (api.locked) return;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') move(-1);
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') move(1);
      else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyJ' || e.code === 'KeyF') { if (!items[sel].disabled) { Sound.play('confirm'); onPick(items[sel], sel); } }
      else if (opts.onBack && (e.code === 'Escape' || e.code === 'Backspace')) opts.onBack();
    };
    scene.input.keyboard.on('keydown', onKey);
    scene.events.once('shutdown', () => scene.input.keyboard.off('keydown', onKey));
    const api = { objs, bar, locked: false, get sel() { return sel; }, destroy() { scene.input.keyboard.off('keydown', onKey); objs.forEach(o => o.destroy()); bar.destroy(); }, refresh, setLabel(i, l) { objs[i].setText(l); refresh(); } };
    return api;
  },
  // menú de navegación con botones biselados inclinados (estilo transmisión PPV)
  navMenu(scene, x, y, items, onPick, opts = {}) {
    const bw = opts.w || 430, bh = opts.h || 52, gap = opts.gap || 62, sl = 18;
    let sel = items.findIndex(it => !it.disabled); if (sel < 0) sel = 0;
    const btns = items.map((it, i) => {
      const by = y + i * gap;
      const g = scene.add.graphics().setDepth(10);
      const t = scene.add.text(x + 34, by, it.label, { fontFamily: FONT, fontSize: '24px', color: '#ffffff', stroke: '#000000', strokeThickness: 4 }).setOrigin(0, 0.5).setDepth(11);
      const zone = scene.add.zone(x + bw / 2, by, bw, bh).setInteractive({ useHandCursor: true }).setDepth(12);
      zone.on('pointerover', () => { if (!it.disabled && sel !== i) { sel = i; refresh(); Sound.play('select', 0.6); } });
      zone.on('pointerdown', () => { if (!it.disabled) { Sound.play('confirm'); onPick(it, i); } else Sound.play('error'); });
      return { g, t, by, zone };
    });
    const glint = scene.add.graphics().setDepth(11).setBlendMode('ADD');
    const para = (g, x0, y0, w, h, s) => g.fillPoints([{ x: x0 + s, y: y0 }, { x: x0 + w, y: y0 }, { x: x0 + w - s, y: y0 + h }, { x: x0, y: y0 + h }], true);
    const draw = (b, on, it) => {
      const g = b.g, y0 = b.by - bh / 2, ox = on ? 14 : 0; g.clear();
      if (on) {   // resplandor tricolor
        [[BOL.red, 0], [BOL.yellow, 1], [BOL.green, 2]].forEach(([c, k]) => { g.fillStyle(c, 0.28); g.fillRect(x + ox - 8 + k * (bw + 16) / 3, y0 - 6, (bw + 16) / 3, bh + 12); });
        g.fillStyle(0x0c0f1a, 0.92); g.fillRect(x + ox, y0, bw, bh);
        g.fillGradientStyle(0xffffff, 0xffffff, 0xffffff, 0xffffff, 0.16, 0.0, 0.16, 0.0); g.fillRect(x + ox, y0, bw, bh);
        [BOL.red, BOL.yellow, BOL.green].forEach((c, k) => { g.fillStyle(c, 1); g.fillRect(x + ox + k * bw / 3, y0, bw / 3, 3); g.fillRect(x + ox + k * bw / 3, y0 + bh - 3, bw / 3, 3); });
        g.fillStyle(BOL.red, 1); g.fillRect(x + ox, y0, 6, bh / 3); g.fillStyle(BOL.yellow, 1); g.fillRect(x + ox, y0 + bh / 3, 6, bh / 3); g.fillStyle(BOL.green, 1); g.fillRect(x + ox, y0 + 2 * bh / 3, 6, bh / 3);
      } else {
        g.fillStyle(0x05070d, 0.5); g.fillRect(x + ox, y0, bw, bh);
        g.fillGradientStyle(0xffffff, 0xffffff, 0xffffff, 0xffffff, 0.07, 0.0, 0.07, 0.0); g.fillRect(x + ox, y0, bw, bh);
        g.fillStyle(0xffffff, 0.12); g.fillRect(x + ox, y0 + bh - 1, bw, 1);
      }
      b.t.setX(x + ox + 28).setColor(it.disabled ? '#6b6b6b' : on ? '#ffffff' : '#c9cedc').setStroke('#000000', 4).setScale(on ? 1.06 : 1);
    };
    const refresh = () => btns.forEach((b, i) => draw(b, i === sel, items[i]));
    refresh();
    // brillo que recorre el botón activo
    const tw = scene.tweens.addCounter({ from: -0.3, to: 1.3, duration: 1600, repeat: -1, repeatDelay: 500, onUpdate: (c) => {
      const b = btns[sel], k = c.getValue(), y0 = b.by - bh / 2, gx = x + 14 + k * bw;
      glint.clear(); if (k < 0 || k > 1) return; glint.fillStyle(0xffffff, 0.16); glint.fillPoints([{ x: gx, y: y0 }, { x: gx + 26, y: y0 }, { x: gx + 8, y: y0 + bh }, { x: gx - 18, y: y0 + bh }], true);
    } });
    const move = (d) => { let n = sel; for (let k = 0; k < items.length; k++) { n = (n + d + items.length) % items.length; if (!items[n].disabled) break; } sel = n; refresh(); Sound.play('select', 0.6); if (opts.onMove) opts.onMove(sel); };
    const onKey = (e) => {
      if (api.locked) return;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') move(-1);
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') move(1);
      else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyJ' || e.code === 'KeyF') { if (!items[sel].disabled) { Sound.play('confirm'); onPick(items[sel], sel); } }
      else if (opts.onBack && (e.code === 'Escape' || e.code === 'Backspace')) opts.onBack();
    };
    scene.input.keyboard.on('keydown', onKey);
    scene.events.once('shutdown', () => { scene.input.keyboard.off('keydown', onKey); tw.remove(); });
    const api = { locked: false, get sel() { return sel; }, refresh };
    return api;
  },
  // placa metálica con nombre (para vitrinas y cara a cara)
  nameplate(scene, x, y, w, title, sub, col = 0xf7d046, depth = 20, flip = false) {
    const g = scene.add.graphics().setDepth(depth), h = sub ? 74 : 52, sl = 22, x0 = x - w / 2, y0 = y - h / 2;
    const P = (xx, yy, ww, hh, s) => flip ? [{ x: xx, y: yy }, { x: xx + ww - s, y: yy }, { x: xx + ww, y: yy + hh }, { x: xx + s, y: yy + hh }] : [{ x: xx + s, y: yy }, { x: xx + ww, y: yy }, { x: xx + ww - s, y: yy + hh }, { x: xx, y: yy + hh }];
    g.fillStyle(0x000000, 0.6); g.fillPoints(P(x0 + 5, y0 + 6, w, h, sl), true);
    g.fillStyle(0xb8bfcf, 1); g.fillPoints(P(x0 - 3, y0 - 3, w + 6, h + 6, sl), true); g.fillGradientStyle(0xffffff, 0xffffff, 0x7c8498, 0x7c8498, 1); g.fillPoints(P(x0 - 3, y0 - 3, w + 6, h + 6, sl), true);
    g.fillStyle(0x161a28, 1); g.fillPoints(P(x0 + 2, y0 + 2, w - 4, h - 4, sl), true); g.fillGradientStyle(0x2c3247, 0x2c3247, 0x080a12, 0x080a12, 1); g.fillPoints(P(x0 + 2, y0 + 2, w - 4, h - 4, sl), true);
    g.fillStyle(col, 1); g.fillRect(x0 + sl, y0 + h - 7, w - 2 * sl, 4);
    const t = UI.text(scene, x, y0 + (sub ? 24 : h / 2), title, 28, '#ffffff').setOrigin(0.5).setDepth(depth + 1);
    const objs = [g, t];
    if (sub) objs.push(UI.text(scene, x, y0 + 52, sub, 16, Phaser.Display.Color.IntegerToColor(col).rgba).setOrigin(0.5).setDepth(depth + 1));
    return objs;
  },
  fadeTo(scene, key, data, ms = 450) {
    if (scene._leaving) return; scene._leaving = true;
    scene.cameras.main.fadeOut(ms, 0, 0, 0);
    scene.cameras.main.once('camerafadeoutcomplete', () => scene.scene.start(key, data));
  },
  bg(scene, key, dark = 0.35) {
    const im = scene.add.image(W / 2, H / 2, key).setDisplaySize(W, H);
    if (dark) scene.add.rectangle(0, 0, W, H, 0x000000, dark).setOrigin(0);
    return im;
  },
  hint(scene, str) { return UI.text(scene, W / 2, H - 22, str, 16, '#d8d8d8').setOrigin(0.5).setDepth(50); },
  // tarjeta de diálogo (historia)
  dialog(scene, who, text, cb, opts = {}) {
    const ch = CHARS[who], left = opts.left ?? ch.hero;
    const objs = [];
    const g = scene.add.graphics().setDepth(800);
    g.fillStyle(0x05070f, 0.9); g.fillRoundedRect(60, 470, W - 120, 200, 16); g.lineStyle(3, ch.hero ? 0xf7d046 : 0xff4d4d, 1); g.strokeRoundedRect(60, 470, W - 120, 200, 16);
    objs.push(g);
    const face = scene.add.image(left ? 150 : W - 150, 570, 'face_' + who).setDisplaySize(150, 150).setDepth(801);
    const fr = scene.add.graphics().setDepth(801); fr.lineStyle(4, ch.hero ? 0xf7d046 : 0xff4d4d); fr.strokeRect(face.x - 75, 495, 150, 150);
    objs.push(face, fr);
    const tx = left ? 255 : 100;
    objs.push(UI.text(scene, tx, 488, ch.name, 26, ch.hero ? CSS.gold : '#ff6b6b', { align: 'left' }).setDepth(801));
    const body = UI.text(scene, tx, 532, '', 25, '#ffffff', { align: 'left', wordWrap: { width: W - 380 }, strokeThickness: 3 }).setDepth(801);
    objs.push(body);
    objs.push(UI.text(scene, left ? W - 90 : W - 260, 642, 'ENTER ▶', 16, '#bbbbbb').setOrigin(1, 0.5).setDepth(801));
    let i = 0, done = false;
    const typer = scene.time.addEvent({ delay: 24, repeat: text.length - 1, callback: () => { i++; body.setText(text.slice(0, i)); if (i % 3 === 0) Sound.play('select', 0.12, 1.8); } });
    const finish = () => {
      if (done) return;
      if (i < text.length) { typer.remove(); i = text.length; body.setText(text); return; }
      done = true; scene.input.keyboard.off('keydown', onKey); scene.input.off('pointerdown', finish); auto.remove();
      objs.forEach(o => o.destroy()); cb && cb();
    };
    const onKey = (e) => { if (['Enter', 'Space', 'KeyJ', 'KeyF', 'Escape'].includes(e.code)) finish(); };
    const auto = scene.time.delayedCall(4500 + text.length * 40, () => { i = text.length; finish(); });
    scene.time.delayedCall(200, () => { scene.input.keyboard.on('keydown', onKey); scene.input.on('pointerdown', finish); });
    return { finish };
  }
};
