# Voz del presentador: Piper (modelo neuronal es_MX) + procesado "arena" (EQ, compresión, eco de estadio)
import json, subprocess, os, sys
import numpy as np, onnxruntime as ort
from scipy import signal
TTS = '/home/claude/tts/'
VOICE = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('-') else 'es_MX-claude-high'
D = TTS + f'x_vits-piper-{VOICE}/vits-piper-{VOICE}/'
cfg = json.load(open(D + VOICE + '.onnx.json')); idmap = cfg['phoneme_id_map']; SR = cfg['audio']['sample_rate']
sess = ort.InferenceSession(D + VOICE + '.onnx', providers=['CPUExecutionProvider'])
OUT = '/home/claude/lucha/game/assets/audio/'

def phon(text):
    r = subprocess.run([TTS + 'piper/piper_phonemize', '-l', cfg['espeak']['voice'], '--espeak_data', TTS + 'piper/espeak-ng-data'],
                       input=text, capture_output=True, text=True, env={'LD_LIBRARY_PATH': TTS + 'piper'})
    ph = []
    for line in r.stdout.strip().split('\n'): ph += json.loads(line)['phonemes']
    return ph
def synth(text, ls=1.0, ns=0.5, nw=0.7):
    ids = [1, 0]
    for p in phon(text):
        if p in idmap: ids += idmap[p] + [0]
    ids += [2]
    x = np.array([ids], dtype=np.int64)
    out = sess.run(None, {'input': x, 'input_lengths': np.array([x.shape[1]], dtype=np.int64), 'scales': np.array([ns, ls, nw], dtype=np.float32)})[0]
    return out.squeeze().astype(np.float32)

def trim(a, th=0.012):
    idx = np.nonzero(np.abs(a) > th)[0]
    return a[max(0, idx[0] - 200): idx[-1] + 600] if len(idx) else a
def deepen(a, k=0.93):
    # baja el tono: re-muestrea (más grave y algo más lento)
    n = int(len(a) / k); return signal.resample(a, n).astype(np.float32)
def stretch_tail(a, frac=0.35, factor=1.45):
    """alarga el final (estilo "¡Tricolooor!") con time-stretch por superposición"""
    cut = int(len(a) * (1 - frac)); head, tail = a[:cut], a[cut:]
    win = 1024; hop_in = 256; hop_out = int(hop_in * factor)
    w = np.hanning(win).astype(np.float32); out = np.zeros(int(len(tail) * factor) + win, np.float32); norm = np.zeros_like(out)
    pos_in, pos_out = 0, 0
    while pos_in + win < len(tail):
        seg = tail[pos_in:pos_in + win] * w
        # buscar el mejor alineamiento (WSOLA simple)
        out[pos_out:pos_out + win] += seg; norm[pos_out:pos_out + win] += w
        pos_in += hop_in; pos_out += hop_out
    out = out / np.maximum(norm, 1e-3); out = out[:pos_out]
    return np.concatenate([head, out])

def arena(a):
    sr = SR
    # EQ: corte de graves, cuerpo en 180 Hz, presencia en 2.8 kHz
    b, aa = signal.butter(2, 90 / (sr / 2), 'high'); a = signal.lfilter(b, aa, a)
    def peak(x, f, g, q=1.0):
        A = 10 ** (g / 40); w0 = 2 * np.pi * f / sr; al = np.sin(w0) / (2 * q)
        bb = [1 + al * A, -2 * np.cos(w0), 1 - al * A]; ab = [1 + al / A, -2 * np.cos(w0), 1 - al / A]
        return signal.lfilter(bb, ab, x)
    a = peak(a, 180, 3.5, 0.8); a = peak(a, 2800, 4, 1.2); a = peak(a, 6500, -3, 1.0)
    # compresión suave + saturación ligera (megafonía)
    a = a / (np.max(np.abs(a)) + 1e-6)
    a = np.tanh(a * 1.6) / np.tanh(1.6)
    # eco de estadio: varias reflexiones + cola difusa
    out = np.zeros(len(a) + int(sr * 1.6), np.float32); out[:len(a)] += a
    for dt, g in [(0.085, 0.32), (0.19, 0.22), (0.31, 0.15), (0.47, 0.09), (0.66, 0.05)]:
        o = int(dt * sr); lp = signal.lfilter(*signal.butter(1, 3000 / (sr / 2)), a)
        out[o:o + len(a)] += lp * g
    rng = np.random.default_rng(1); ir = rng.standard_normal(int(sr * 1.3)).astype(np.float32) * np.exp(-np.linspace(0, 7, int(sr * 1.3))).astype(np.float32)
    ir = signal.lfilter(*signal.butter(1, 2500 / (sr / 2)), ir)
    tail = signal.fftconvolve(a, ir)[:len(out)] * 0.025
    out[:len(tail)] += tail
    out = out / (np.max(np.abs(out)) + 1e-6) * 0.92
    return trim(out.astype(np.float32), 0.004)

def clip(parts):
    """parts: lista de (texto, length_scale, pausa_s, estirar_final)"""
    segs = []
    for p in parts:
        txt, ls, pause, st = (list(p) + [1.0, 0.25, False])[:4] if isinstance(p, (tuple, list)) else (p, 1.0, 0.25, False)
        a = trim(synth(txt, ls * 0.93))
        a = deepen(a, 0.93)
        if st: a = stretch_tail(a, 0.3, 1.5)
        segs += [a, np.zeros(int(SR * pause), np.float32)]
    return arena(np.concatenate(segs))

def save(name, audio):
    wav = '/tmp/' + name + '.wav'
    import wave
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(audio, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-b:a', '80k', OUT + name + '.mp3'], check=True)
    os.remove(wav)

NAMES = {'condor': 'el Cóndor Tricolor', 'capataz': 'el Capataz Barril', 'ingeniero': 'el Ingeniero Interferencia', 'general': 'el General Tolete'}
FROM = {'condor': 'La Paz, Bolivia', 'capataz': 'Potosí, Bolivia', 'ingeniero': 'Chacaltaya, Bolivia', 'general': 'el Estadio Hernando Siles'}
WEIGHT = {'condor': 'noventa y dos kilos', 'capataz': 'ciento veintiocho kilos', 'ingeniero': 'ochenta kilos', 'general': 'ciento cinco kilos'}
LINES = {}
for k, n in NAMES.items():
    LINES['v_name_' + k] = [('¡' + n[0].upper() + n[1:] + '!', 1.1, 0.1, True)]
    LINES['v_in_' + k] = [('Presentándose... desde ' + FROM[k] + '...', 1.0, 0.25), ('con un peso de ' + WEIGHT[k] + '...', 1.0, 0.35), ('¡' + n[0].upper() + n[1:] + '!', 1.12, 0.1, True)]
    LINES['v_win_' + k] = [('¡Y el ganador de esta lucha...!', 1.0, 0.55), ('¡' + n[0].upper() + n[1:] + '!', 1.12, 0.1, True)]
LINES.update({
    'v_fight': [('¡A luchar!', 1.0, 0.1, True)],
    'v_round1': [('¡Primera ronda!', 1.0, 0.1, True)],
    'v_round2': [('¡Segunda ronda!', 1.0, 0.1, True)],
    'v_round3': [('¡Tercera... y última ronda!', 1.0, 0.1, True)],
    'v_rwin': [('¡Se lleva la ronda!', 1.0, 0.1)],
    'v_welcome': [('¡Damas y caballeros!', 1.0, 0.3), ('¡Bienvenidos a Bolivia Lucha Libre!', 1.0, 0.1, True)],
    'v_story': [('En Bolivia... la lucha libre se vive con el corazón.', 1.05, 0.1)],
    'v_robbed': [('¡Fue robado!', 1.0, 0.1, True)],
    'v_champ': [('¡Y el nuevo campeón tricolor...!', 1.0, 0.5), ('¡El Cóndor Tricolor!', 1.12, 0.1, True)],
    'v_mode_normal': [('¡Esta lucha es a una caída, sin límite de tiempo!', 1.0, 0.1)],
    'v_mode_extreme': [('¡Esta lucha... es bajo reglas extremas!', 1.0, 0.25), ('¡Todo se vale!', 1.0, 0.1, True)],
    'v_mode_lastman': [('¡Esta es una lucha de último en pie!', 1.0, 0.25), ('¡Sin cuenta de tres!', 1.0, 0.1)],
    'v_mode_cage': [('¡Esta lucha se disputa... dentro de la jaula de acero!', 1.0, 0.1, True)],
    'v_pin3': [('¡Uno!', 0.9, 0.18), ('¡Dos!', 0.9, 0.18), ('¡Tres!', 1.0, 0.1, True)],
    'v_escape': [('¡Escapó de la jaula!', 1.0, 0.1, True)],
    'v_nostand': [('¡No se pudo levantar!', 1.0, 0.1, True)],
    'v_r_big1': [('¡Qué golpe!', 1.0, 0.05)], 'v_r_big2': [('¡Increíble!', 1.0, 0.05, True)], 'v_r_big3': [('¡Tremendo impacto!', 1.0, 0.05)],
    'v_r_suplex': [('¡Suplex!', 1.0, 0.05, True)], 'v_r_fin': [('¡Remate! ¡Esto se puede acabar!', 1.0, 0.05)],
    'v_r_weapon': [('¡Le dio con todo!', 1.0, 0.05)], 'v_r_table': [('¡A través de la mesa!', 1.0, 0.05, True)],
    'v_r_kickout': [('¡Se salvó!', 1.0, 0.05, True)], 'v_r_top': [('¡Desde la tercera cuerda!', 1.0, 0.05, True)],
})
for i, w in enumerate(['¡Uno!', '¡Dos!', '¡Tres!', '¡Cuatro!', '¡Cinco!', '¡Seis!', '¡Siete!', '¡Ocho!', '¡Nueve!', '¡Diez!'], 1):
    LINES[f'v_c{i}'] = [(w, 0.9, 0.02)]

if __name__ == '__main__':
    only = [a for a in sys.argv[1:] if a.startswith('-')]
    keys = list(LINES) if not only else [o[1:] for o in only]
    for k in keys:
        save(k, clip(LINES[k])); print(k, end=' ', flush=True)
    print()
    json.dump(sorted(LINES), open('/home/claude/lucha/tools/announcer_keys.json', 'w'))
