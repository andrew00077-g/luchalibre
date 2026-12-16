// =====================================================================
//  AUDIO: música, efectos y voz del presentador (MP3 decodificados con Web Audio).
// =====================================================================
// ---- mezcla (con valores por defecto por si data.js es de otra versión)
const MIX = {
  get track() { return typeof BGM_TRACK === 'string' ? BGM_TRACK : 'm_bgm'; },
  get normal() { return typeof BGM_NORMAL_VOLUME === 'number' ? BGM_NORMAL_VOLUME : 0.28; },
  get duck() { return typeof BGM_DUCK_VOLUME === 'number' ? BGM_DUCK_VOLUME : 0.07; },
  get voice() { return typeof VOICE_GAIN === 'number' ? VOICE_GAIN : 1.5; }
};
const AUDIO_FILES = ['m_bgm', 'c_ambient', 'c_boo', 'c_cheer', 'c_ooh', 's_bell1', 's_bell3', 's_boom', 's_coin', 's_confirm', 's_error', 's_kick', 's_metal', 's_punch0', 's_punch1', 's_punch2', 's_rope', 's_select', 's_slam', 's_slap', 's_static', 's_whistle', 's_whoosh', 's_zap', 'belt_canela', 'belt_capataz', 'belt_chicote', 'belt_condor', 'belt_diabla', 'belt_dorada', 'belt_general', 'belt_ingeniero', 't1_canela_capataz', 't1_canela_chicote', 't1_canela_condor', 't1_canela_diabla', 't1_canela_dorada', 't1_canela_general', 't1_canela_ingeniero', 't1_capataz_canela', 't1_capataz_chicote', 't1_capataz_condor', 't1_capataz_diabla', 't1_capataz_dorada', 't1_capataz_general', 't1_capataz_ingeniero', 't1_chicote_canela', 't1_chicote_capataz', 't1_chicote_condor', 't1_chicote_diabla', 't1_chicote_dorada', 't1_chicote_general', 't1_chicote_ingeniero', 't1_condor_canela', 't1_condor_capataz', 't1_condor_chicote', 't1_condor_diabla', 't1_condor_dorada', 't1_condor_general', 't1_condor_ingeniero', 't1_diabla_canela', 't1_diabla_capataz', 't1_diabla_chicote', 't1_diabla_condor', 't1_diabla_dorada', 't1_diabla_general', 't1_diabla_ingeniero', 't1_dorada_canela', 't1_dorada_capataz', 't1_dorada_chicote', 't1_dorada_condor', 't1_dorada_diabla', 't1_dorada_general', 't1_dorada_ingeniero', 't1_general_canela', 't1_general_capataz', 't1_general_chicote', 't1_general_condor', 't1_general_diabla', 't1_general_dorada', 't1_general_ingeniero', 't1_ingeniero_canela', 't1_ingeniero_capataz', 't1_ingeniero_chicote', 't1_ingeniero_condor', 't1_ingeniero_diabla', 't1_ingeniero_dorada', 't1_ingeniero_general', 't2_canela', 't2_capataz', 't2_capataz_any', 't2_chicote', 't2_condor', 't2_condor_any', 't2_condor_general', 't2_diabla', 't2_dorada', 't2_general', 't2_general_any', 't2_general_condor', 't2_ingeniero', 't2_ingeniero_any', 'v_c1', 'v_c10', 'v_c2', 'v_c3', 'v_c4', 'v_c5', 'v_c6', 'v_c7', 'v_c8', 'v_c9', 'v_champ', 'v_escape', 'v_fight', 'v_in_canela', 'v_in_capataz', 'v_in_chicote', 'v_in_condor', 'v_in_diabla', 'v_in_dorada', 'v_in_general', 'v_in_ingeniero', 'v_mode_cage', 'v_mode_extreme', 'v_mode_lastman', 'v_mode_normal', 'v_name_canela', 'v_name_capataz', 'v_name_chicote', 'v_name_condor', 'v_name_diabla', 'v_name_dorada', 'v_name_general', 'v_name_ingeniero', 'v_nostand', 'v_pin3', 'v_r_big1', 'v_r_big2', 'v_r_big3', 'v_r_fin', 'v_r_kickout', 'v_r_suplex', 'v_r_table', 'v_r_top', 'v_r_under', 'v_r_weapon', 'v_robbed', 'v_round1', 'v_round2', 'v_round3', 'v_rwin', 'v_story', 'v_welcome', 'v_win_canela', 'v_win_capataz', 'v_win_chicote', 'v_win_condor', 'v_win_diabla', 'v_win_dorada', 'v_win_general', 'v_win_ingeniero', 'vic_canela', 'vic_capataz', 'vic_chicote', 'vic_condor', 'vic_crowd', 'vic_diabla', 'vic_dorada', 'vic_general', 'vic_ingeniero', 'lose_ingeniero', 'ann_select_screen', 'ann_intro1', 'ann_intro2', 'ann_intro3', 'ann_pres_ingeniero', 'ann_pres_general', 'ann_pres_capataz', 'ann_pres_condor', 'ann_round1', 'ann_round2', 'ann_round3', 'ann_last10', 'ann_timeup', 'ann_ko', 'ann_draw', 'ann_win_ingeniero', 'ann_win_general', 'ann_win_capataz', 'ann_win_condor', 'ann_name_ingeniero', 'ann_name_general', 'ann_name_capataz', 'ann_name_condor', 'ann_gameover',
  // frases de las cholitas (assets/audio/cholitas/<nombre>.mp3)
  // presentador para las cholitas: nombre al elegirlas y presentación al entrar al ring
  'ann_name_diabla', 'ann_name_canela', 'ann_name_dorada', 'ann_pres_diabla', 'ann_pres_canela', 'ann_pres_dorada',
  'cho_vs_pollo', 'cho_vs_garantia', 'cho_vs_kencha', 'cho_vs_quico', 'cho_hurt_1', 'cho_hurt_2', 'cho_hurt_3', 'cho_hurt_4', 'cho_victory'];

const Sound = {
  ctx: null, buffers: {}, music: null, musicName: null, crowd: null, ready: false, loading: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC();
    const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 4;
    const lim = this.ctx.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.1;   // limitador: el presentador fuerte no satura
    comp.connect(lim); lim.connect(this.ctx.destination);
    this.master = this.ctx.createGain(); this.master.connect(comp);
    this.mBus = this.ctx.createGain(); this.mBus.gain.value = Save.data.music ? MIX.normal : 0; this.mBus.connect(this.master);
    this.sBus = this.ctx.createGain(); this.sBus.gain.value = Save.data.sfx ? 0.9 : 0; this.sBus.connect(this.master);
    this.vBus = this.ctx.createGain(); this.vBus.gain.value = MIX.voice; this.vBus.connect(this.master);   // canal de voces amplificado
    this.cBus = this.ctx.createGain(); this.cBus.gain.value = Save.data.sfx ? 0.6 : 0; this.cBus.connect(this.master);
    this.aBus = this.makeEcho(this.vBus);   // presentador con eco de estadio
    this.load();
  },
  // eco de estadio: señal seca + reverberación (respuesta de impulso sintética) + rebote corto tipo megafonía
  makeEcho(out) {
    const c = this.ctx, inp = c.createGain(), amt = typeof ANNOUNCER_ECHO === 'number' ? ANNOUNCER_ECHO : 0.35;
    inp.connect(out); if (amt <= 0) return inp;
    const len = Math.floor(c.sampleRate * 1.9), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) { const t = i / c.sampleRate; d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 3.2) * (t < 0.02 ? t / 0.02 : 1); } }
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 250;
    const conv = c.createConvolver(); conv.buffer = ir;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3800;
    const wet = c.createGain(); wet.gain.value = amt * 0.55;
    inp.connect(hp); hp.connect(conv); conv.connect(lp); lp.connect(wet); wet.connect(out);
    const dl = c.createDelay(1); dl.delayTime.value = 0.14; const fb = c.createGain(); fb.gain.value = 0.3;
    const dlp = c.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2600;
    const slap = c.createGain(); slap.gain.value = amt * 0.5;
    hp.connect(dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(slap); slap.connect(out);
    return inp;
  },
  onLoaded(k) {
    if (this._pending && this._pending.name === k) { const p = this._pending; this._pending = null; this.playMusic(p.name, p.opts); }
    if (k === 'c_ambient' && this._crowdPending) this.crowdStart(this._crowdPending);
  },
  load() {
    if (this.loading) return this.loading;
    const dk = (k) => ANN_FILES[k] || (k.startsWith('cho_') ? k.slice(4) : k);   // en el HTML único los audios van por nombre de archivo
    const src = (k) => (window.AUDIO_DATA && window.AUDIO_DATA[dk(k)]) || (k.startsWith('ann_') ? `assets/audio/announcer/${dk(k)}.mp3` : k.startsWith('cho_') ? `assets/audio/cholitas/${dk(k)}.mp3` : `assets/audio/${k}.mp3`);
    // música y público primero: en un servidor (Live Server) los archivos bajan de a pocos,
    // así la música empieza apenas está su archivo, sin esperar a las ~180 voces
    const order = AUDIO_FILES.slice().sort((a, b) => (/^[mc]_/.test(b) ? 1 : 0) - (/^[mc]_/.test(a) ? 1 : 0));
    const one = (k) => (window.AUDIO_DATA && !window.AUDIO_DATA[dk(k)]) ? Promise.resolve() : fetch(src(k)).then(r => { if (!r.ok) throw new Error('sin archivo ' + k); return r.arrayBuffer(); }).then(b => new Promise((res) => this.ctx.decodeAudioData(b, d => { this.buffers[k] = d; this.onLoaded(k); res(); }, () => res()))).catch(() => { });
    this.loading = Promise.all(order.map(one))
      .then(() => { this.ready = true; if (this._pending) { const p = this._pending; this._pending = null; this.playMusic(p.name, p.opts); } if (this._crowdPending) { this.crowdStart(this._crowdPending); } });
    return this.loading;
  },
  setMusic(on) { Save.data.music = on; Save.save(); if (this.mBus) this.mBus.gain.setTargetAtTime(on ? (Announcer.ducked ? MIX.duck : MIX.normal) : 0, this.ctx.currentTime, 0.1); },
  setSfx(on) { Save.data.sfx = on; Save.save(); if (this.sBus) { this.sBus.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.05); this.cBus.gain.setTargetAtTime(on ? 0.6 : 0, this.ctx.currentTime, 0.05); } },

  // TODA la música del juego es una sola pista de fondo (BGM_TRACK) que suena en bucle sin cortarse entre pantallas
  playMusic(name, opts = {}) {
    name = MIX.track; opts = Object.assign({}, opts, { vol: 1, restart: false, loop: true });
    if (!this.ctx) { this._pending = { name, opts }; return; }
    if (!this.ready && !this.buffers[name]) { this._pending = { name, opts }; return; }
    if (this.musicName === name && this.music && !opts.restart) { if (opts.vol != null) this.music.g.gain.setTargetAtTime(opts.vol, this.ctx.currentTime, 0.3); return; }
    this.stopMusic(opts.fade ?? 0.6);
    const buf = this.buffers[name]; if (!buf) return;
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = opts.loop !== false;
    const g = this.ctx.createGain(); const t = this.ctx.currentTime, vol = opts.vol ?? 1;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (opts.fadeIn ?? 0.4));
    src.connect(g); g.connect(this.mBus); src.start(t + 0.02);
    this.music = { src, g }; this.musicName = name;
  },
  musicVol(v, time = 0.4) { if (this.music) this.music.g.gain.setTargetAtTime(Math.max(0.0001, v), this.ctx.currentTime, time / 3); },
  stopMusic(fade = 0.6, force = false) {
    if (!force && this.musicName === MIX.track) return;   // la música de fondo no se corta entre escenas
    if (!this.music) { this.musicName = null; return; }
    const m = this.music, t = this.ctx.currentTime;
    m.g.gain.cancelScheduledValues(t); m.g.gain.setValueAtTime(Math.max(0.0001, m.g.gain.value), t); m.g.gain.exponentialRampToValueAtTime(0.0001, t + fade);
    m.src.stop(t + fade + 0.05); this.music = null; this.musicName = null;
  },
  play(name, vol = 1, rate = 1) {
    if (!this.ctx) return;
    let k = name;
    if (name === 'punch') k = 's_punch' + ((Math.random() * 3) | 0);
    else if (!this.buffers[k]) k = (this.buffers['s_' + name] ? 's_' : 'c_') + name;
    const buf = this.buffers[k]; if (!buf) return;
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate * (0.95 + Math.random() * 0.1);
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(g); g.connect(k.startsWith('c_') ? this.cBus : this.sBus); src.start();
    return src;
  },
  crowdStart(level = 0.5) {
    if (!this.ctx || (!this.ready && !this.buffers.c_ambient)) { this._crowdPending = level; return; }
    if (this.crowd) { this.crowdLevel(level); return; }
    const src = this.ctx.createBufferSource(); src.buffer = this.buffers.c_ambient; src.loop = true;
    const g = this.ctx.createGain(); g.gain.value = 0.0001; src.connect(g); g.connect(this.cBus); src.start();
    this.crowd = { src, g }; this.crowdLevel(level);
  },
  crowdLevel(v) { if (this.crowd) this.crowd.g.gain.setTargetAtTime(Math.max(0.0001, v), this.ctx.currentTime, 0.4); },
  crowdStop() { if (this.crowd) { const c = this.crowd; c.g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.3); c.src.stop(this.ctx.currentTime + 1.5); this.crowd = null; } this._crowdPending = null; },

  // ---- Presentador (voz sintetizada del navegador)
  voice: null,
  say(text, opts = {}) {
    if (!Save.data.voice || !window.speechSynthesis || Announcer.annSpeaking()) return;
    try {
      const synth = window.speechSynthesis;
      if (!this.voice) {
        const vs = synth.getVoices();
        this.voice = vs.find(v => /es[-_](MX|US|419|BO)/i.test(v.lang)) || vs.find(v => /^es/i.test(v.lang)) || null;
      }
      if (opts.cancel !== false) synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = this.voice ? this.voice.lang : 'es-ES'; if (this.voice) u.voice = this.voice;
      u.rate = opts.rate || 1.0; u.pitch = opts.pitch || 0.8; u.volume = 1;
      u.onstart = () => Announcer.duck(); u.onend = u.onerror = () => Announcer.release();
      synth.speak(u);
    } catch (e) { }
  },
  hush() { try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { } Announcer.stop(); }
};

// clips del presentador cuyo archivo tiene otro nombre (assets/audio/announcer/<archivo>.mp3)
const ANN_FILES = {
  ann_name_diabla: 'select_diablada_roja', ann_name_canela: 'select_cholita_canela', ann_name_dorada: 'select_cholita_dorada',
  ann_pres_diabla: 'intro_diablada_roja', ann_pres_canela: 'intro_cholita_canela', ann_pres_dorada: 'intro_cholita_dorada'
};
// ---- Presentador del ring: frases grabadas (voz neuronal procesada como megafonía de estadio)
const Announcer = {
  cur: null, lastReact: 0, queue: [], active: new Set(), annUntil: 0,
  ok() { return Sound.ctx && Save.data.voice; },
  // ¿está hablando el presentador nuevo (clips ann_*)? Mientras tanto la voz antigua (v_*) se calla
  annSpeaking() { return performance.now() < this.annUntil; },
  // corta TODO lo que esté sonando (frases encimadas incluidas) y la cola pendiente
  stop() {
    this.active.forEach(s => { try { s.onended = null; s.stop(); } catch (e) { } }); this.active.clear(); this.cur = null;
    this.queue.forEach(t => clearTimeout(t)); this.queue = []; this.busyUntil = 0; this.annUntil = 0; this.release();
  },
  stopOld() { this.active.forEach(s => { if (s._old) { try { s.onended = null; s.stop(); } catch (e) { } this.active.delete(s); if (this.cur === s) this.cur = null; } }); },
  // ================= VOCES + AUDIO DUCKING (centralizado) =================
  // TODA voz del juego (presentador, luchadores, cholitas) se reproduce aquí:
  //  - el clip suena a volumen 1.0 por el canal de voces (Sound.vBus, ganancia VOICE_GAIN)
  //  - al empezar (onplay) la música baja a BGM_DUCK_VOLUME en 100 ms
  //  - al terminar (onended / error) se libera; si no queda otra voz sonando ni en cola, la música vuelve a BGM_NORMAL_VOLUME
  play(buf, vol, bus, old) {
    const src = Sound.ctx.createBufferSource(); src.buffer = buf; src._old = !!old;
    const g = Sound.ctx.createGain(); g.gain.value = Math.min(1, vol ?? 1); src.connect(g); g.connect(bus);
    this.active.add(src); this.cur = src;
    this.duck();                                                         // onplay
    const done = () => { if (!this.active.delete(src)) return; if (this.cur === src) this.cur = null; this.release(); };
    src.onended = done;                                                  // onended
    try { src.start(); } catch (e) { done(); }                           // onerror
    return src;
  },
  // ¿queda alguna voz sonando o esperando en la cola? si no, sube la música
  release() {
    clearTimeout(this._relT);
    if (this.active.size || this.hold) return;
    const wait = this.busyLeft();
    if (wait > 60) { this._relT = setTimeout(() => this.release(), wait + 40); return; }   // la próxima frase de la cola ya viene
    this.unduck();
  },
  duck() {
    if (!Sound.ctx) return; const t = Sound.ctx.currentTime; clearTimeout(this._relT);
    if (Sound.mBus && Save.data.music) { const g = Sound.mBus.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(MIX.duck, t + 0.1); }
    if (Sound.cBus && Save.data.sfx) Sound.cBus.gain.setTargetAtTime(0.15, t, 0.05);   // el público también baja
    this.ducked = true;
  },
  unduck() {
    if (!Sound.ctx || this.hold || this.active.size) return; const t = Sound.ctx.currentTime;
    if (Sound.mBus && Save.data.music) { const g = Sound.mBus.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(MIX.normal, t, 0.25); }
    if (Sound.cBus && Save.data.sfx) Sound.cBus.gain.setTargetAtTime(0.6, t, 0.3);
    this.ducked = false;
  },
  stopCur() { if (this.cur) { const c = this.cur; try { c.onended = null; c.stop(); } catch (e) { } this.active.delete(c); this.cur = null; } },
  // mantener la música abajo durante todo un diálogo (cara a cara), aunque haya pausas entre frases
  holdDeep(on) { this.hold = on; if (on) this.duck(); else this.release(); },
  // reproduce una frase; devuelve su duración en segundos
  // voz antigua del presentador (v_*): no habla si el presentador nuevo está hablando
  say(key, opts = {}) {
    if (!this.ok() || this.annSpeaking()) return 0;
    const buf = Sound.buffers[key.startsWith('v_') ? key : 'v_' + key] || Sound.buffers['v_r_' + key]; if (!buf) return 0;
    if (!opts.overlap) this.stopCur();
    this.play(buf, 1, Sound.vBus, true); this.busy(buf.duration);
    return buf.duration;
  },
  busy(sec) { this.busyUntil = Math.max(this.busyUntil || 0, performance.now() + sec * 1000); },
  seq(keys, gap = 0.05) {   // varias frases seguidas
    this.stop(); let t = 0;
    keys.forEach((k, i) => { const buf = Sound.buffers['v_' + k]; if (!buf) return; const id = setTimeout(() => this.say(k), t * 1000); this.queue.push(id); t += buf.duration * (i < keys.length - 1 ? 0.78 : 1) + gap; });
  },
  // frases del presentador en cola (claves completas): no se pisan entre sí
  // opts.after: no corta lo que está sonando; espera a que termine (como mucho opts.maxWait ms) y luego habla
  lines(keys, gap = 0.12, opts = {}) {
    let t = 0;
    if (opts.after) t = Math.min(opts.maxWait ?? 4000, this.busyLeft()) / 1000 + (this.busyLeft() > 0 ? gap : 0);
    else this.stop();
    const t0 = t;
    keys.forEach((k) => { const buf = Sound.buffers[k]; if (!buf) return; const id = setTimeout(() => this.line(k, { overlap: !!opts.after }), t * 1000); this.queue.push(id); t += buf.duration + gap; });
    if (t > t0) this.busyUntil = performance.now() + t * 1000; return t;
  },
  linesDur(keys, gap = 0.12) { return keys.reduce((s, k) => s + (Sound.buffers[k] ? Sound.buffers[k].duration + gap : 0), 0); },
  busyLeft() { return Math.max(0, (this.busyUntil || 0) - performance.now()); },
  intro(ch) { if (Sound.buffers['ann_pres_' + ch]) this.lines(ANNOUNCER_SAYS_NAME ? ['ann_pres_' + ch, 'v_name_' + ch] : ['ann_pres_' + ch], 0.15); else this.say('in_' + ch); },
  round(n) { if (Sound.buffers['ann_round' + n]) this.lines(['ann_round' + n], 0.12, { after: true, maxWait: 3000 }); else this.say(n === 1 ? 'fight' : 'round' + n, { overlap: true }); },
  howKey(how) { return how === 'time' ? 'ann_timeup' : how === 'escape' ? 'v_escape' : how === 'lastman' ? (Sound.buffers.ann_ko ? 'ann_ko' : 'v_nostand') : 'v_pin3'; },
  // voz de un luchador (provocaciones / victoria); devuelve la duración
  line(key, opts = {}) {
    if (!this.ok()) return 0; const buf = Sound.buffers[key]; if (!buf) return 0;
    const ann = key.startsWith('ann_'), old = key.startsWith('v_');
    if (old && this.annSpeaking()) return 0;          // la voz antigua no pisa al presentador nuevo
    if (ann) this.stopOld();                           // y si estaba hablando, se calla
    if (!opts.overlap) this.stopCur();
    this.play(buf, 1, ann && Sound.aBus ? Sound.aBus : Sound.vBus, old);   // todas las voces a 1.0; el refuerzo lo da VOICE_GAIN
    if (ann) this.annUntil = Math.max(this.annUntil, performance.now() + buf.duration * 1000 + 150);
    this.busy(buf.duration);
    return buf.duration;
  },
  dur(key) { const b = Sound.buffers[key]; return b ? b.duration : 0; },
  // nombre del luchador al elegirlo en la pantalla de selección
  name(ch) { if (Sound.buffers['ann_name_' + ch]) this.lines(['ann_name_' + ch]); else this.say('name_' + ch); },
  mode(m) { this.say('mode_' + (m || 'normal')); },
  count(n) { this.say('c' + n, { overlap: true }); },
  winKeys(ch, how) { return [this.howKey(how), Sound.buffers['ann_win_' + ch] ? 'ann_win_' + ch : 'v_win_' + ch]; },
  winner(ch, how) { this.lines(this.winKeys(ch, how), 0.05); },
  winnerDur(ch, how) { return this.linesDur(this.winKeys(ch, how), 0.05); },
  // eventos de reloj / empate (listos para cuando el juego tenga cronómetro o doble KO)
  last10() { this.lines(['ann_last10'], 0.12, { after: true, maxWait: 1500 }); },
  timeUp() { this.lines(['ann_timeup']); },
  draw() { this.lines(['ann_draw']); },
  react(kind) {
    const now = performance.now(); if (now - this.lastReact < 5000 || (this.cur && kind !== 'finisher')) return;
    if (kind !== 'finisher' && kind !== 'table' && Math.random() < 0.45) return;
    this.lastReact = now;
    const pick = { big: ['r_big1', 'r_big2', 'r_big3'], suplex: ['r_suplex'], finisher: ['r_fin'], weapon: ['r_weapon', 'r_big2'], table: ['r_table'], kickout: ['r_kickout'], top: ['r_top'] }[kind] || ['r_big1'];
    this.say(pick[(Math.random() * pick.length) | 0], { overlap: true, vol: 0.9 });
  }
};
['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, () => Sound.init(), { passive: true }));
if (window.speechSynthesis) { window.speechSynthesis.onvoiceschanged = () => { Sound.voice = null; }; }
