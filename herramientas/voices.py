# Voces de los luchadores (provocaciones antes de la lucha y frases de victoria)
# Piper (voces neuronales en español) + efecto por personaje (radio, megáfono, voz grave...)
import json, subprocess, os, sys, wave
import numpy as np, onnxruntime as ort
from scipy import signal
TTS = '/home/claude/tts/'
OUT = '/home/claude/lucha/game/assets/audio/'
SR_OUT = 22050
MODELS = {
    'ald': TTS + 'x_vits-piper-es_MX-ald-medium/vits-piper-es_MX-ald-medium/es_MX-ald-medium',
    'dave': TTS + 'x_vits-piper-es_ES-davefx-medium/vits-piper-es_ES-davefx-medium/es_ES-davefx-medium',
    'claude': TTS + 'x_vits-piper-es_MX-claude-high/vits-piper-es_MX-claude-high/es_MX-claude-high',
    'carl': TTS + 'voice-es-carlfm-x-low/es-carlfm-x-low',
}
_cache = {}
def model(name):
    if name not in _cache:
        base = MODELS[name]; cfg = json.load(open(base + '.onnx.json'))
        _cache[name] = (ort.InferenceSession(base + '.onnx', providers=['CPUExecutionProvider']), cfg)
    return _cache[name]
def phon(text, lang):
    r = subprocess.run([TTS + 'piper/piper_phonemize', '-l', lang, '--espeak_data', TTS + 'piper/espeak-ng-data'],
                       input=text, capture_output=True, text=True, env={'LD_LIBRARY_PATH': TTS + 'piper'})
    ph = []
    for line in r.stdout.strip().split('\n'):
        if line: ph += json.loads(line)['phonemes']
    return ph
def synth(vname, text, ls=1.0, ns=0.55, nw=0.75):
    sess, cfg = model(vname); idmap = cfg['phoneme_id_map']
    ids = [1, 0]
    for p in phon(text, cfg['espeak']['voice']):
        if p in idmap: ids += idmap[p] + [0]
    ids += [2]
    x = np.array([ids], dtype=np.int64)
    a = sess.run(None, {'input': x, 'input_lengths': np.array([x.shape[1]], dtype=np.int64), 'scales': np.array([ns, ls, nw], dtype=np.float32)})[0].squeeze().astype(np.float32)
    sr = cfg['audio']['sample_rate']
    if sr != SR_OUT: a = signal.resample_poly(a, SR_OUT, sr).astype(np.float32)
    return a
def trim(a, th=0.01):
    idx = np.nonzero(np.abs(a) > th)[0]
    return a[max(0, idx[0] - 200): idx[-1] + 800] if len(idx) else a
def pitch(a, k):     # k<1 más grave (y algo más lento)
    return signal.resample(a, int(len(a) / k)).astype(np.float32) if k != 1 else a
def norm(a, p=0.9): return (a / (np.max(np.abs(a)) + 1e-6) * p).astype(np.float32)
def bp(a, lo, hi, order=2):
    b, aa = signal.butter(order, [lo / (SR_OUT / 2), hi / (SR_OUT / 2)], 'band'); return signal.lfilter(b, aa, a)
def room(a, wet=0.12, length=0.5):
    rng = np.random.default_rng(2); n = int(SR_OUT * length)
    ir = rng.standard_normal(n).astype(np.float32) * np.exp(-np.linspace(0, 8, n)).astype(np.float32)
    ir = signal.lfilter(*signal.butter(1, 3500 / (SR_OUT / 2)), ir)
    out = np.concatenate([a, np.zeros(n, np.float32)]); cv = signal.fftconvolve(a, ir)[:len(out)]; cv = cv / (np.max(np.abs(cv)) + 1e-6) * np.max(np.abs(a)); out[:len(cv)] += cv * wet * 0.3
    return out
FX = {
    'warm': lambda a: room(norm(np.tanh(norm(a) * 1.3)), 0.6),
    'gruff': lambda a: room(norm(np.tanh(norm(signal.lfilter(*signal.butter(2, 4200 / (SR_OUT / 2)), a)) * 2.4)), 0.7),
    'radio': lambda a: norm(np.tanh(norm(bp(a, 380, 3200, 2)) * 2.0) + np.random.default_rng(5).standard_normal(len(a)).astype(np.float32) * 0.01),
    'megaphone': lambda a: room(norm(np.tanh(norm(bp(a, 320, 3600, 2)) * 2.6)), 0.8),
}
CHAR_VOICE = {   # modelo, tono, velocidad, efecto
    'condor': ('ald', 0.97, 0.95, 'warm'),
    'capataz': ('dave', 0.84, 1.0, 'gruff'),
    'ingeniero': ('carl', 1.03, 0.95, 'radio'),
    'general': ('claude', 0.86, 0.95, 'megaphone'),
}
def static_burst(n=0.25):
    rng = np.random.default_rng(int(n * 1000)); s = rng.standard_normal(int(SR_OUT * n)).astype(np.float32)
    return norm(bp(s, 800, 5000, 2), 0.35) * np.hanning(len(s)).astype(np.float32)
def line(ch, parts):
    """parts: lista de (texto, velocidad, pausa)"""
    vm, k, sp, fx = CHAR_VOICE[ch]; segs = []
    for p in parts:
        txt, ls, pause = (p if isinstance(p, tuple) else (p, 1.0, 0.25))
        a = pitch(trim(synth(vm, txt, sp * ls * k)), k)
        segs += [a, np.zeros(int(SR_OUT * pause), np.float32)]
    a = np.concatenate(segs)
    if fx == 'radio': a = np.concatenate([static_burst(0.18), np.zeros(800, np.float32), a, static_burst(0.22)])
    return trim(norm(FX[fx](a), 0.92), 0.003)
def save(name, audio):
    wav = '/tmp/' + name + '.wav'
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR_OUT); w.writeframes((np.clip(audio, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-b:a', '72k', OUT + name + '.mp3'], check=True); os.remove(wav)

# ------------------------------------------------------------------ guiones (deben coincidir con TALK en data.js)
APODO = {'condor': 'Pajarito', 'capataz': 'Barrilito', 'ingeniero': 'Antenita', 'general': 'Silbatito'}
TAUNT1 = {   # insulto al rival (usa su apodo)
    'condor': '¿Así que tú eres el famoso {a}? ¡Hoy te bajo del pedestal!',
    'capataz': '¡Mira quién vino! ¡El {a}! ¡Te voy a meter al socavón!',
    'ingeniero': 'Te copio fuerte y claro, {a}... ¡Vas a perder! Cambio.',
    'general': '¡Alto ahí, {a}! Documentos, por favor.',
}
TAUNT2 = {   # fanfarronada
    'condor': 'Yo vuelo alto... ¡y tú vas a besar la lona!',
    'capataz': '¡Ciento veintiocho kilos de pura mina, carajo!',
    'ingeniero': 'Interferencia total en tu frecuencia. ¡Cambio y fuera!',
    'general': '¡Circulen! Esta lucha queda bajo arresto.',
}
VICTORY = {
    'condor': [('¡Bolivia!', 0.95, 0.55), ('¡Bolivia!', 0.95, 0.55), ('¡Bolivia!', 1.05, 0.1)],
    'capataz': [('No puedo perder...', 1.15, 0.7), ('¡Carajo!', 1.1, 0.1)],
    'general': [('¡Soy el general, nadie me va a ganar!', 1.0, 0.5), ('¡Con mi silbato a todos voy a arrestar!', 1.0, 0.1)],
    'ingeniero': [('¡Quietos todos!', 1.0, 0.5), ('¡A la lona!... eh... ¡Al techo!', 1.0, 0.5), ('¡Viva la interferencia! ¡Cambio!', 1.0, 0.1)],
}
BELT = {  # el perdedor le entrega el cinturón al ingeniero (gag de la viñeta)
    k: [('¡El cinturón es suyo, señor!', 1.0, 0.1)] for k in APODO
}
if __name__ == '__main__':
    only = sys.argv[1:]
    jobs = {}
    for s in APODO:
        jobs[f't2_{s}'] = (s, [(TAUNT2[s], 1.0, 0.1)])
        jobs[f'vic_{s}'] = (s, VICTORY[s])
        jobs[f'belt_{s}'] = (s, BELT[s])
        for t in APODO:
            if s != t: jobs[f't1_{s}_{t}'] = (s, [(TAUNT1[s].format(a=APODO[t]), 1.0, 0.1)])
    for k, (ch, parts) in jobs.items():
        if only and k not in only: continue
        save(k, line(ch, parts)); print(k, end=' ', flush=True)
    print(); json.dump(sorted(jobs), open('/home/claude/lucha/tools/voice_keys.json', 'w'))
