// =====================================================================
//  TEMA DE ENTRADA DEL GENERAL TOLETE — sintetizado 100% con Web Audio (sin archivos)
//  Arena rock ochentero de boxeo · 109 BPM · 4/4 · Do menor · 8 compases en bucle (~17.6 s)
//  Riff ORIGINAL de power chords en staccato (sube C–Eb–F–G y remata Ab–Bb–C).
//  - Guitarra: 3 sierras desafinadas (raíz, quinta, octava) -> distorsión -> "caja" de ampli
//  - Bombo seco en cada golpe de guitarra · caja con reverb de estadio en 2 y 4
//  - Bajo pulsando corcheas en C2 todo el tiempo (tensión)
//  Se renderiza una vez con OfflineAudioContext y se reproduce en bucle por el bus de música.
// =====================================================================
const GENERAL_THEME = {
  bpm: 109,
  // nota MIDI de la raíz del power chord por corchea (null = silencio). 8 corcheas por compás.
  riff: [
    [48, null, 48, 48, null, 51, null, 53],      // C . C C . Eb . F
    [55, null, 53, null, 51, null, 48, null],    // G . F . Eb . C .
    [48, null, 48, 48, null, 51, null, 53],      // C . C C . Eb . F
    [56, null, 55, null, 53, null, 55, 55],      // Ab . G . F . G G
    [48, null, 48, 48, null, 51, null, 53],
    [55, null, 53, null, 51, null, 48, null],
    [48, null, 48, 48, null, 51, null, 53],
    [56, 56, 58, 58, 60, null, 60, 60]           // Ab Ab Bb Bb C . C C  (remate hacia el bucle)
  ]
};

function _distCurve(k = 60) {
  const n = 2048, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); }
  return c;
}
function _stadiumIR(ctx, secs = 1.9) {
  const len = Math.floor(ctx.sampleRate * secs), ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * (i < 400 ? i / 400 : 1);
  }
  return ir;
}
const _hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Renderiza el tema completo a un AudioBuffer (para bucle sin cortes)
async function renderGeneralTheme(sampleRate = 44100) {
  const T = GENERAL_THEME, e8 = 60 / T.bpm / 2, bars = T.riff.length, dur = bars * 8 * e8;
  const ctx = new OfflineAudioContext(2, Math.ceil(dur * sampleRate), sampleRate);
  const master = ctx.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 4; master.attack.value = 0.004; master.release.value = 0.12;
  // salida: ganancia + recorte suave (tanh) para que nunca sature
  const out = ctx.createGain(); out.gain.value = 0.5;
  const soft = ctx.createWaveShaper(); soft.curve = (() => { const n = 2048, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i * 2 / n - 1) * 1.6; c[i] = Math.tanh(x) * 0.92; } return c; })();
  master.connect(out); out.connect(soft); soft.connect(ctx.destination);
  // reverb de estadio (envío)
  const rev = ctx.createConvolver(); rev.buffer = _stadiumIR(ctx); const revG = ctx.createGain(); revG.gain.value = 0.55; rev.connect(revG); revG.connect(master);

  // --- cadena de guitarra
  const gIn = ctx.createGain(); gIn.gain.value = 0.9;
  const pre = ctx.createBiquadFilter(); pre.type = 'highpass'; pre.frequency.value = 90;
  const ws = ctx.createWaveShaper(); ws.curve = _distCurve(80); ws.oversample = '4x';
  const cab = ctx.createBiquadFilter(); cab.type = 'lowpass'; cab.frequency.value = 3600; cab.Q.value = 0.7;
  const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 900; mid.gain.value = 4; mid.Q.value = 1;
  const gOut = ctx.createGain(); gOut.gain.value = 0.32;
  gIn.connect(pre); pre.connect(ws); ws.connect(cab); cab.connect(mid); mid.connect(gOut); gOut.connect(master);
  const gSend = ctx.createGain(); gSend.gain.value = 0.12; gOut.connect(gSend); gSend.connect(rev);

  const chord = (t, root, len) => {
    for (const [iv, det, lvl] of [[0, -6, 0.5], [0, 7, 0.5], [7, -4, 0.42], [12, 5, 0.3]]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = _hz(root + iv); o.detune.value = det;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lvl, t + 0.004);
      g.gain.setValueAtTime(lvl, t + len * 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + len);   // staccato (palm mute)
      o.connect(g); g.connect(gIn); o.start(t); o.stop(t + len + 0.02);
    }
  };
  // --- bombo seco
  const kick = (t, v = 1) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    const g = ctx.createGain(); g.gain.setValueAtTime(1.1 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.25);
    const n = ctx.createBufferSource(); const nb = ctx.createBuffer(1, 600, ctx.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < 600; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / 600);
    n.buffer = nb; const ng = ctx.createGain(); ng.gain.value = 0.35 * v; n.connect(ng); ng.connect(master); n.start(t);   // "click" del parche
  };
  // --- caja con reverb de estadio
  const snareBuf = (() => { const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.3), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
  const snare = (t, v = 1) => {
    const n = ctx.createBufferSource(); n.buffer = snareBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.9 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    n.connect(bp); bp.connect(g); g.connect(master); n.start(t); n.stop(t + 0.3);
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(160, t + 0.08);
    const og = ctx.createGain(); og.gain.setValueAtTime(0.5 * v, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.12); o.connect(og); og.connect(master); o.start(t); o.stop(t + 0.14);
    const s = ctx.createGain(); s.gain.value = 0.9; g.connect(s); s.connect(rev);   // envío a la reverb
  };
  // --- bajo: corcheas constantes en C2
  const bass = (t, len) => {
    const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = _hz(36);
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = _hz(36);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(220, t + len);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.28, t + 0.006); g.gain.exponentialRampToValueAtTime(0.02, t + len * 0.95);
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(master); o.start(t); o2.start(t); o.stop(t + len); o2.stop(t + len);
  };
  // --- platillo (choque al inicio de cada 4 compases) y hi-hat en corcheas
  const hat = (t, v, open) => {
    const n = ctx.createBufferSource(); n.buffer = snareBuf; const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = open ? 6000 : 8000;
    const g = ctx.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + (open ? 0.9 : 0.05));
    n.connect(hp); hp.connect(g); g.connect(master); if (open) { const s = ctx.createGain(); s.gain.value = 0.4; g.connect(s); s.connect(rev); } n.start(t); n.stop(t + (open ? 1 : 0.06));
  };

  for (let b = 0; b < bars; b++) for (let i = 0; i < 8; i++) {
    const t = (b * 8 + i) * e8, root = T.riff[b][i];
    bass(t, e8 * 0.9);
    hat(t, i % 2 ? 0.05 : 0.08, false);
    if (root != null) { chord(t, root, e8 * (T.riff[b][i + 1] == null ? 0.85 : 0.6)); kick(t, i % 2 ? 0.75 : 1); }
    if (i === 2 || i === 6) snare(t, 1);           // tiempos 2 y 4
    if (i === 0 && b % 4 === 0) hat(t, 0.22, true);
  }
  // redoble final antes de volver al inicio
  for (let k = 0; k < 4; k++) snare((bars * 8 - 2) * e8 + k * e8 / 2, 0.55 + k * 0.12);
  return ctx.startRendering();
}

// Lista para el AudioManager: renderiza (una vez) y toca el tema en bucle por el bus de música.
async function playGeneralEntranceTheme(opts = {}) {
  if (!Sound.ctx) return;
  if (!Sound.buffers.m_general_synth) Sound.buffers.m_general_synth = await renderGeneralTheme(Sound.ctx.sampleRate);
  Sound.playMusic('m_general_synth', Object.assign({ vol: 0.9, restart: true }, opts));
}
