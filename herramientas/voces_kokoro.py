# Voces naturales (Kokoro TTS, voces en español) para presentador, provocaciones y victorias
# uso: python3 voces_kokoro.py [clave ...]   (sin claves: genera todo)
import os, sys, json, subprocess, wave, hashlib
import numpy as np
from scipy import signal
OUT = '/home/claude/lucha/game/assets/audio/'
TMP = '/home/claude/tts/tmp/'; os.makedirs(TMP, exist_ok=True)
SR = 24000
SID = {'alex': 29, 'santa': 53, 'dora': 28}
sys.path.insert(0, os.path.dirname(__file__))

def tts(text, voice, speed=1.0):
    key = hashlib.md5(f'{voice}|{speed}|{text}'.encode()).hexdigest()[:16]; f = TMP + key + '.wav'
    if not os.path.exists(f):
        subprocess.run(['/home/claude/tts/ksay.sh', str(SID[voice]), str(round(1 / speed, 3)), f, text], check=True)
    with wave.open(f) as w: a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    return a
def trim(a, th=0.008):
    i = np.nonzero(np.abs(a) > th)[0]
    return a[max(0, i[0] - 240): i[-1] + 1200] if len(i) else a
def norm(a, p=0.92): return (a / (np.max(np.abs(a)) + 1e-6) * p).astype(np.float32)
def pitch(a, k): return a if k == 1 else signal.resample(a, int(len(a) / k)).astype(np.float32)
def bp(a, lo, hi, o=2): b, aa = signal.butter(o, [lo / (SR / 2), hi / (SR / 2)], 'band'); return signal.lfilter(b, aa, a)
def peak(x, f, g, q=1.0):
    A = 10 ** (g / 40); w0 = 2 * np.pi * f / SR; al = np.sin(w0) / (2 * q)
    return signal.lfilter([1 + al * A, -2 * np.cos(w0), 1 - al * A], [1 + al / A, -2 * np.cos(w0), 1 - al / A], x)
def reverb(a, wet, length=1.2, decay=6.5, seed=3):
    rng = np.random.default_rng(seed); n = int(SR * length)
    ir = rng.standard_normal(n).astype(np.float32) * np.exp(-np.linspace(0, decay, n)).astype(np.float32)
    ir = signal.lfilter(*signal.butter(1, 3200 / (SR / 2)), ir)
    out = np.concatenate([a, np.zeros(n, np.float32)]); cv = signal.fftconvolve(a, ir)[:len(out)]
    cv = cv / (np.max(np.abs(cv)) + 1e-6) * np.max(np.abs(a)); out[:len(cv)] += cv * wet; return out
def comp(a, drive=1.4): a = norm(a, 1.0); return np.tanh(a * drive) / np.tanh(drive)

FX = {
    'arena': lambda a: reverb(comp(peak(peak(a, 200, 2.5, 0.8), 3000, 3, 1.1), 1.5), 0.32, 1.6, 5.5),   # presentador
    'clean': lambda a: reverb(comp(a, 1.15), 0.07, 0.5, 8),
    'gruff': lambda a: reverb(comp(peak(a, 160, 4, 0.8), 1.9), 0.08, 0.5, 8),
    'mega':  lambda a: reverb(comp(bp(a, 280, 3800), 2.2), 0.12, 0.6, 8),
    'bright': lambda a: reverb(comp(peak(a, 2500, 2.5, 1.0), 1.25), 0.07, 0.5, 8),
}
# personaje -> (voz, velocidad, tono, efecto)
CV = {
    'announcer': ('alex', 0.95, 0.94, 'arena'),
    'condor': ('alex', 1.0, 1.0, 'clean'),
    'capataz': ('santa', 0.98, 0.95, 'gruff'),
    'ingeniero': ('alex', 1.06, 1.05, 'bright'),
    'general': ('santa', 0.97, 0.98, 'mega'),
    'chicote': ('dora', 1.03, 1.0, 'clean'),
    'diabla': ('dora', 1.05, 1.07, 'bright'),
    'dorada': ('dora', 1.0, 0.96, 'clean'),
    'canela': ('dora', 0.98, 0.91, 'gruff'),
}
def line(who, parts):
    v, sp, k, fx = CV[who]; segs = []
    for p in parts:
        txt, pause = (p if isinstance(p, tuple) else (p, 0.25))
        a = pitch(trim(tts(txt, v, sp * k)), k)
        segs += [a, np.zeros(int(SR * pause), np.float32)]
    return trim(norm(FX[fx](np.concatenate(segs))), 0.003)
def save(name, audio):
    w = TMP + name + '.wav'
    with wave.open(w, 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(audio, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-ac', '1', '-ar', '24000', '-b:a', '64k', OUT + name + '.mp3'], check=True); os.remove(w)

# ------------------------------------------------------------------ guiones
NAMES = {'condor': 'el Cóndor Tricolor', 'capataz': 'el Barba Verde', 'ingeniero': 'el Ejecutivo', 'general': 'el General Tolete',
         'chicote': 'la Cholita del Chicote', 'diabla': 'la Diablada Roja', 'dorada': 'la Cholita Dorada', 'canela': 'la Cholita Canela'}
FROM = {'condor': 'La Paz', 'capataz': 'La Paz', 'ingeniero': 'Cochabamba', 'general': 'Santa Cruz', 'chicote': 'El Alto', 'diabla': 'Oruro', 'dorada': 'Potosí', 'canela': 'Cochabamba'}
APODO = {'condor': 'Pajarito', 'capataz': 'Barbita', 'ingeniero': 'Corbatita', 'general': 'Silbatito', 'chicote': 'Pollerita', 'diabla': 'Diablita', 'dorada': 'Sombrerito', 'canela': 'Trencitas'}
T1 = {
    'condor': '¿Así que tú eres el famoso {a}? ¡Hoy te bajo del ring!',
    'capataz': '¡Mira quién vino, el {a}! ¡Te voy a dar una lección!',
    'ingeniero': 'Escúchame, {a}: esta lucha la gano en un dos por tres.',
    'general': '¡Alto ahí, {a}! Documentos, por favor.',
    'chicote': '¡Ven acá, {a}, que te enseño a respetar la pollera!',
    'diabla': '¡Oye {a}, hoy bailas con la Diablada!',
    'dorada': '¡Ay {a}, te voy a hacer girar como trompo!',
    'canela': '¡{a}, te voy a cargar como bulto de la feria!',
}
CATCH = {'condor': [('¡Bolivia!', 0.3), ('¡Bolivia!', 0.3), ('¡Bolivia!', 0.1)], 'capataz': [('¡Carajo!', 0.25), ('¡No puedo perder!', 0.1)],
         'ingeniero': [('¡Si pierdo, me voy a USA!', 0.1)], 'general': [('¡Yo soy la garantía!', 0.1)]}
for k in ['chicote', 'diabla', 'dorada', 'canela']: CATCH[k] = [('¡Carajo!', 0.2), ('¡No puedo perder con este sonso!', 0.1)]
VIC = {
    'condor': [('¡Bolivia!', 0.5), ('¡Bolivia!', 0.5), ('¡Bolivia!', 0.1)],
    'capataz': [('No puedo perder...', 0.7), ('¡Carajo!', 0.1)],
    'ingeniero': [('¡Ya tenía la maleta lista para irme a USA!', 0.45), ('¡Pero gané! ¡Me quedo!', 0.1)],
    'general': [('¡Yo soy la garantía!', 0.45), ('¡Y el cinturón también es mío!', 0.1)],
}
for k in ['chicote', 'diabla', 'dorada', 'canela']: VIC[k] = [('¡Carajo, no puedo perder con este sonso!', 0.4), ('¡Que viva la cholita luchadora!', 0.1)]
J = {}
A = 'announcer'
J['v_welcome'] = (A, [('¡Damas y caballeros!', 0.35), ('¡Bienvenidos a Bolivia Lucha Libre!', 0.1)])
J['v_story'] = (A, [('En Bolivia, la lucha libre se vive con el corazón.', 0.1)])
J['v_robbed'] = (A, [('¡Le robaron el cinturón!', 0.1)])
J['v_champ'] = (A, [('¡Y el nuevo campeón tricolor...!', 0.5), ('¡El Cóndor Tricolor!', 0.1)])
J['v_fight'] = (A, [('¡A luchar!', 0.1)])
J['v_round1'] = (A, [('¡Primera ronda!', 0.1)]); J['v_round2'] = (A, [('¡Segunda ronda!', 0.1)]); J['v_round3'] = (A, [('¡Tercera y última ronda!', 0.1)])
J['v_rwin'] = (A, [('¡Se lleva la ronda!', 0.1)])
J['v_mode_normal'] = (A, [('¡Lucha a tres rondas!', 0.1)])
J['v_mode_extreme'] = (A, [('¡Esta lucha es bajo reglas extremas!', 0.3), ('¡Todo se vale!', 0.1)])
J['v_mode_lastman'] = (A, [('¡Lucha de último en pie!', 0.3), ('¡Sin cuenta de tres!', 0.1)])
J['v_mode_cage'] = (A, [('¡Esta lucha se disputa dentro de la jaula de acero!', 0.1)])
J['v_pin3'] = (A, [('¡Uno!', 0.15), ('¡Dos!', 0.15), ('¡Tres!', 0.1)])
J['v_escape'] = (A, [('¡Escapó de la jaula!', 0.1)]); J['v_nostand'] = (A, [('¡No se pudo levantar!', 0.1)])
for k, t in {'v_r_big1': '¡Qué golpe!', 'v_r_big2': '¡Increíble!', 'v_r_big3': '¡Tremendo impacto!', 'v_r_suplex': '¡Suplex!', 'v_r_fin': '¡Remate! ¡Esto se puede acabar!',
             'v_r_weapon': '¡Le dio con todo!', 'v_r_table': '¡A través de la mesa!', 'v_r_kickout': '¡Se salvó!', 'v_r_top': '¡Desde la tercera cuerda!',
             'v_r_under': '¡Sacó algo de debajo del ring!'}.items(): J[k] = (A, [(t, 0.05)])
for i, w in enumerate(['¡Uno!', '¡Dos!', '¡Tres!', '¡Cuatro!', '¡Cinco!', '¡Seis!', '¡Siete!', '¡Ocho!', '¡Nueve!', '¡Diez!'], 1): J[f'v_c{i}'] = (A, [(w, 0.02)])
for k, n in NAMES.items():
    N = n[0].upper() + n[1:]
    J['v_name_' + k] = (A, [('¡' + N + '!', 0.1)])
    J['v_in_' + k] = (A, [('Desde ' + FROM[k] + ', Bolivia...', 0.3), ('¡' + N + '!', 0.1)])
    J['v_win_' + k] = (A, [('¡Y el ganador de esta lucha...!', 0.45), ('¡' + N + '!', 0.1)])
    J['t2_' + k] = (k, CATCH[k]); J['vic_' + k] = (k, VIC[k]); J['belt_' + k] = (k, [('¡El cinturón es suyo, señor!', 0.1)])
    for t in NAMES:
        if t != k: J[f't1_{k}_{t}'] = (k, [(T1[k].format(a=APODO[t]), 0.1)])

def crowd_chant():
    rng = np.random.default_rng(4); base = []
    for v, k in [('alex', 1.0), ('santa', 0.95), ('dora', 1.0), ('alex', 0.88), ('santa', 1.08), ('dora', 0.9), ('alex', 1.12), ('dora', 1.1)]:
        base.append(norm(pitch(trim(tts('¡Bolivia!', v, 1.0 * k)), k)))
    L = int(SR * 4.2); out = np.zeros(L, np.float32)
    for t0 in [0.05, 1.2, 2.35]:
        for a in base:
            for _ in range(3):
                d = int((t0 + rng.uniform(0, 0.08)) * SR); s = a * rng.uniform(0.4, 0.9)
                out[d:d + len(s)] += s[:max(0, min(len(s), L - d))]
    out = reverb(norm(out), 0.6, 1.4, 5)
    n = signal.lfilter(*signal.butter(2, [300 / (SR / 2), 3000 / (SR / 2)], 'band'), rng.standard_normal(len(out)).astype(np.float32)) * 0.05
    return norm(out + n)

if __name__ == '__main__':
    only = sys.argv[1:]
    for name, (who, parts) in J.items():
        if only and name not in only: continue
        save(name, line(who, parts)); print(name, end=' ', flush=True)
    if not only or 'vic_crowd' in only: save('vic_crowd', crowd_chant()); print('vic_crowd')
    json.dump(sorted(list(J) + ['vic_crowd']), open('/home/claude/lucha/tools/voice_keys.json', 'w'))
