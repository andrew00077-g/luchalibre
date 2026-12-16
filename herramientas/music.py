# Compositor de música para "Lucha Libre Bolivia": rock + sabor andino.
# Genera pistas WAV estéreo y luego se convierten a MP3 con ffmpeg.
import numpy as np, scipy.signal as ss, os, subprocess, sys
SR = 44100
OUT = '/home/claude/lucha/game/assets/audio/'
TMP = '/home/claude/lucha/work/wav/'
os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
rs = np.random.RandomState(7)

NOTES = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
def midi(n):
    name, octv = n[:-1], int(n[-1]); return 12 * (octv + 1) + NOTES[name]
def hz(n): return 440.0 * 2 ** ((midi(n) - 69) / 12) if isinstance(n, str) else 440.0 * 2 ** ((n - 69) / 12)

# ---------------------------------------------------------------- utilidades
def env_adsr(n, a=0.005, d=0.1, s=0.7, r=0.08):
    e = np.ones(n); A, D, Rr = int(a * SR), int(d * SR), int(r * SR)
    A = min(A, n); e[:A] = np.linspace(0, 1, A, endpoint=False) if A else e[:A]
    D2 = min(D, max(0, n - A)); e[A:A + D2] = np.linspace(1, s, D2, endpoint=False) if D2 else e[A:A + D2]
    e[A + D2:] = s
    if Rr and n > Rr: e[-Rr:] *= np.linspace(1, 0, Rr)
    return e
def lp(x, f, o=2): b, a = ss.butter(o, min(f, SR / 2 - 100) / (SR / 2), 'low'); return ss.lfilter(b, a, x)
def hp(x, f, o=2): b, a = ss.butter(o, f / (SR / 2), 'high'); return ss.lfilter(b, a, x)
def bp(x, f1, f2, o=2): b, a = ss.butter(o, [f1 / (SR / 2), min(f2, SR / 2 - 100) / (SR / 2)], 'band'); return ss.lfilter(b, a, x)
def peak(x, f, gain_db, q=1.0):
    A = 10 ** (gain_db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return ss.lfilter(b, a, x)
def ks(freq, dur, decay=0.996, bright=1.0, seed=None):
    """Karplus-Strong vectorizado (filtro IIR de peine)."""
    n = int(dur * SR); N = max(2, int(round(SR / freq - 0.5)))
    r = np.random.RandomState(seed) if seed is not None else rs
    exc = np.zeros(n); burst = r.uniform(-1, 1, N)
    if bright < 1: burst = lp(burst, 800 + 9000 * bright, 1)
    exc[:N] = burst
    a = np.zeros(N + 2); a[0] = 1; a[N] = -decay / 2; a[N + 1] = -decay / 2
    return ss.lfilter([1.0], a, exc)
_IR = {}
def reverb(x, secs=1.8, mix=0.25, damp=5000, key=None):
    k = (secs, damp)
    if k not in _IR:
        n = int(secs * SR); t = np.arange(n) / SR
        ir = rs.normal(0, 1, (2, n)) * np.exp(-t * 6.9 / secs)
        ir = np.stack([lp(ir[0], damp), lp(ir[1], damp)]); ir[:, :int(0.012 * SR)] = 0
        ir /= np.sqrt((ir ** 2).sum(axis=1, keepdims=True)) * 2.2
        _IR[k] = ir
    ir = _IR[k]
    if x.ndim == 1: x = np.stack([x, x])
    wet = np.stack([ss.fftconvolve(x[0], ir[0])[:x.shape[1]], ss.fftconvolve(x[1], ir[1])[:x.shape[1]]])
    return x * (1 - mix * 0.5) + wet * mix
def pan(x, p):  # p: -1 izq .. 1 der
    l, r = np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4); return np.stack([x * l, x * r])
def master(x, target=0.93):
    x = hp(x, 28) if x.ndim == 1 else np.stack([hp(x[0], 28), hp(x[1], 28)])
    pk = np.max(np.abs(x)) + 1e-9; x = x / pk * 1.35
    x = np.tanh(x) / np.tanh(1.35)  # limitador suave
    return x * target
def save(name, x, loop=True):
    path = TMP + name + '.wav'
    import wave
    y = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    if y.ndim == 2: y = y.T.copy()
    with wave.open(path, 'wb') as w:
        w.setnchannels(2 if y.ndim == 2 else 1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes())
    br = '112k' if (y.ndim == 2) else '64k'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', path, '-codec:a', 'libmp3lame', '-b:a', br, OUT + name + '.mp3'], check=True)
    print(name, round(len(y) / SR, 1), 's', os.path.getsize(OUT + name + '.mp3') // 1024, 'KB', flush=True)

# ---------------------------------------------------------------- instrumentos
def guitar_chord(root, dur, mute=False, kind='5', seed=None):
    f = hz(root) if isinstance(root, str) else hz(root)
    ints = {'5': [0, 7, 12], 'm': [0, 7, 12, 15], 'M': [0, 7, 12, 16], '1': [0, 12]}[kind]
    d = 0.18 if mute else dur
    sig = np.zeros(int(d * SR))
    for i, iv in enumerate(ints):
        s = ks(f * 2 ** (iv / 12), d, 0.985 if mute else 0.9975, 0.9, seed=(seed or 0) + i * 31)
        off = int(i * 0.004 * SR); sig[off:] += s[:len(sig) - off]
    if mute: sig *= np.exp(-np.arange(len(sig)) / SR * 18)
    return sig
def distort(x, drive=8.0, tone=3600):
    x = hp(x, 110); x = np.tanh(x * drive); x = np.tanh(x * 1.6)
    x = peak(x, 1600, 4, 0.8); x = peak(x, 320, -3, 1.0); x = lp(x, tone, 4)
    return x
def kick(v=1.0):
    n = int(0.42 * SR); t = np.arange(n) / SR
    f = 46 + 110 * np.exp(-t * 28); ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t * 7.5) + 0.35 * rs.uniform(-1, 1, n) * np.exp(-t * 300)
    return np.tanh(s * 1.6) * v
def snare(v=1.0):
    n = int(0.32 * SR); t = np.arange(n) / SR
    nz = bp(rs.uniform(-1, 1, n), 1500, 9000) * np.exp(-t * 16)
    body = np.sin(2 * np.pi * 185 * t) * np.exp(-t * 22) + 0.5 * np.sin(2 * np.pi * 330 * t) * np.exp(-t * 30)
    return (nz * 1.1 + body * 0.8) * v
def hat(v=1.0, open_=False):
    n = int((0.35 if open_ else 0.07) * SR); t = np.arange(n) / SR
    s = hp(rs.uniform(-1, 1, n), 7000, 4) * np.exp(-t * (9 if open_ else 55))
    return s * v * 0.6
def crash(v=1.0):
    n = int(2.2 * SR); t = np.arange(n) / SR
    s = hp(rs.uniform(-1, 1, n), 4200, 2) * np.exp(-t * 2.2)
    for f in [3150, 4870, 6230, 7900]: s += 0.06 * np.sin(2 * np.pi * f * t + rs.rand() * 6) * np.exp(-t * 3)
    return s * v * 0.55
def tom(f=110, v=1.0):
    n = int(0.5 * SR); t = np.arange(n) / SR
    ff = f * (1 + 0.5 * np.exp(-t * 20)); s = np.sin(2 * np.pi * np.cumsum(ff) / SR) * np.exp(-t * 7)
    return (s + 0.2 * lp(rs.uniform(-1, 1, n), 2000) * np.exp(-t * 25)) * v
def anvil(v=1.0):  # golpe metálico industrial
    n = int(1.2 * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f, k in [(523, 1), (1270, 0.7), (2110, 0.5), (3380, 0.35), (4710, 0.25)]: s += k * np.sin(2 * np.pi * f * t) * np.exp(-t * (4 + f / 900))
    s += 0.6 * hp(rs.uniform(-1, 1, n), 2000) * np.exp(-t * 60)
    return s * v * 0.5
def bass(note, dur, drive=2.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(note)
    s = ss.sawtooth(2 * np.pi * f * t) * 0.6 + np.sin(2 * np.pi * f * t)
    s = lp(np.tanh(s * drive), 900 + 600 * np.exp(-t * 10).mean(), 2)
    return s * env_adsr(n, 0.004, 0.15, 0.75, 0.04)
def quena(note, dur, vib=True, slide_from=None):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(note)
    if slide_from is not None:
        f0 = hz(slide_from); fr = f + (f0 - f) * np.exp(-t * 30)
    else: fr = np.full(n, f)
    if vib: fr = fr * (1 + 0.012 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.18) / 0.25, 0, 1))
    ph = 2 * np.pi * np.cumsum(fr) / SR
    s = np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    breath = bp(rs.uniform(-1, 1, n), f * 1.2, f * 3.2) * 0.22
    e = env_adsr(n, 0.045, 0.08, 0.85, min(0.08, dur * 0.3))
    chiff = np.exp(-t * 40) * bp(rs.uniform(-1, 1, n), 2000, 6000) * 0.25
    return (s * e + breath * e + chiff) * 0.5
def brass(notes, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for nt in notes:
        f = hz(nt)
        for d in (-0.08, 0.0, 0.08):
            s += ss.sawtooth(2 * np.pi * f * (1 + d / 100) * t)
    e = env_adsr(n, 0.04, 0.2, 0.7, 0.1)
    cut = 600 + 3200 * np.minimum(1, t / 0.08) * np.exp(-t * 2)
    out = np.zeros(n); blk = 512
    for i in range(0, n, blk):  # filtro con barrido por bloques
        b, a = ss.butter(2, min(cut[i], 18000) / (SR / 2)); out[i:i + blk] = ss.lfilter(b, a, s[i:i + blk])
    return out * e * 0.18
def pulse(note, dur, width=0.25, cut=2500):
    n = int(dur * SR); t = np.arange(n) / SR
    s = ss.square(2 * np.pi * hz(note) * t, width) * env_adsr(n, 0.002, 0.08, 0.3, 0.03)
    return lp(s, cut, 2) * 0.35
def pad(notes, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for nt in notes:
        for d in (-0.15, 0.15): s += ss.sawtooth(2 * np.pi * hz(nt) * (1 + d / 100) * t)
    return lp(s, 1400, 2) * env_adsr(n, 0.6, 0.3, 0.8, 0.6) * 0.08
def charango(notes, dur, up=False):
    sig = np.zeros(int(dur * SR))
    order = notes[::-1] if up else notes
    for i, nt in enumerate(order):
        s = ks(hz(nt) * 2, dur, 0.994, 1.0, seed=i * 7 + int(hz(nt))); off = int(i * 0.012 * SR)
        sig[off:] += s[:len(sig) - off]
    return hp(sig, 300) * 0.35

# ---------------------------------------------------------------- secuenciador
class Song:
    def __init__(self, bpm, bars, beats=4):
        self.bpm = bpm; self.beat = 60 / bpm; self.len = bars * beats * self.beat
        self.n = int(self.len * SR) + SR * 3
        self.bus = {k: np.zeros((2, self.n)) for k in ['drums', 'gtr', 'bass', 'lead', 'fx', 'pad']}
    def t(self, bar, beat=0.0): return (bar * 4 + beat) * self.beat
    def add(self, bus, sig, at, p=0.0, gain=1.0):
        i = int(at * SR)
        if i >= self.n: return
        st = pan(sig, p) if sig.ndim == 1 else sig
        m = min(st.shape[1], self.n - i); self.bus[bus][:, i:i + m] += st[:, :m] * gain
    def render(self, loop=True, mix=None, verb=0.18):
        mix = mix or {}
        d = self.bus['drums'] * mix.get('drums', 1.0)
        g = self.bus['gtr'] * mix.get('gtr', 0.32)
        b = self.bus['bass'] * mix.get('bass', 0.5)
        l = reverb(self.bus['lead'], 2.2, 0.35) * mix.get('lead', 1.15)
        f = reverb(self.bus['fx'], 1.6, 0.3) * mix.get('fx', 0.7)
        pdd = reverb(self.bus['pad'], 2.8, 0.5) * mix.get('pad', 0.8)
        drums = reverb(d, 1.1, verb)
        out = drums + g + b + l + f + pdd
        N = int(self.len * SR)
        if loop:  # la cola del final se suma al principio para que el bucle sea perfecto
            tail = out[:, N:]; out = out[:, :N].copy(); m = min(tail.shape[1], N); out[:, :m] += tail[:, :m]
        else:
            out = out[:, :N + SR * 2]
        return master(out)

def drum_pattern(S, bars, start, style='rock', fill_every=4, crash_first=True):
    for bar in range(start, start + bars):
        if crash_first and (bar - start) % 4 == 0: S.add('drums', crash(0.9), S.t(bar), 0.3)
        for s16 in range(16):
            beat = s16 / 4
            if style == 'rock':
                if s16 in (0, 6, 8, 10) : S.add('drums', kick(), S.t(bar, beat))
                if s16 in (4, 12): S.add('drums', snare(), S.t(bar, beat), 0.05)
                if s16 % 2 == 0: S.add('drums', hat(0.7 if s16 % 4 else 0.9), S.t(bar, beat), -0.3)
            elif style == 'gallop':
                if s16 in (0, 3, 4, 8, 11, 12): S.add('drums', kick(0.95), S.t(bar, beat))
                if s16 in (4, 12): S.add('drums', snare(), S.t(bar, beat), 0.05)
                if s16 % 2 == 0: S.add('drums', hat(0.8), S.t(bar, beat), -0.3)
            elif style == 'heavy':
                if s16 in (0, 2, 7, 10): S.add('drums', kick(1.0), S.t(bar, beat))
                if s16 in (4, 12): S.add('drums', snare(1.1), S.t(bar, beat), 0.05)
                if s16 % 4 == 0: S.add('drums', hat(0.9, s16 == 8), S.t(bar, beat), -0.3)
            elif style == 'four':
                if s16 % 4 == 0: S.add('drums', kick(1.0), S.t(bar, beat))
                if s16 in (4, 12): S.add('drums', snare(0.9), S.t(bar, beat), 0.05)
                if s16 % 4 == 2: S.add('drums', hat(0.9, True), S.t(bar, beat), -0.3)
                elif s16 % 2 == 1: S.add('drums', hat(0.45), S.t(bar, beat), 0.3)
            elif style == 'march':
                if s16 in (0, 8): S.add('drums', kick(1.0), S.t(bar, beat))
                if s16 in (4, 12): S.add('drums', snare(1.1), S.t(bar, beat), 0.05)
                if s16 in (2, 3, 6, 10, 11, 14, 15): S.add('drums', snare(0.32), S.t(bar, beat), 0.1)
                if s16 % 2 == 0: S.add('drums', hat(0.5), S.t(bar, beat), -0.3)
        if fill_every and (bar - start) % fill_every == fill_every - 1:
            for k, f in enumerate([180, 150, 120, 95]):
                S.add('drums', tom(f, 0.9), S.t(bar, 3 + k * 0.25), -0.5 + k * 0.33)

def riff(S, bar, pattern, chords, mute_dur=0.25, seed=0):
    """pattern: 16 pasos por compás; 'x' = power chord, 'm' = muteado, '-' = sostener, '.' = silencio"""
    for s16, ch in enumerate(pattern):
        if ch in 'xm':
            L = 1
            while s16 + L < 16 and pattern[s16 + L] == '-': L += 1
            dur = L * S.beat / 4 + 0.05
            root = chords[s16 // (16 // len(chords))] if isinstance(chords, list) else chords
            sig = guitar_chord(root, dur if ch == 'x' else 0.2, mute=(ch == 'm'), seed=seed + s16)
            sig = distort(sig)
            S.add('gtr', sig, S.t(bar, s16 / 4), -0.65, 0.9)
            S.add('gtr', distort(guitar_chord(root, dur if ch == 'x' else 0.2, mute=(ch == 'm'), seed=seed + s16 + 999)), S.t(bar, s16 / 4) + 0.009, 0.65, 0.9)
def bassline(S, bar, pattern, roots):
    for s16, ch in enumerate(pattern):
        if ch == 'x':
            L = 1
            while s16 + L < 16 and pattern[s16 + L] == '-': L += 1
            root = roots[s16 // (16 // len(roots))] if isinstance(roots, list) else roots
            S.add('bass', bass(root, L * S.beat / 4 + 0.02), S.t(bar, s16 / 4))
def melody(S, bar0, notes, inst='quena', p=0.15, gain=1.0):
    """notes: lista de (nota|None, duración en tiempos); avanza desde bar0"""
    tpos = S.t(bar0); prev = None
    for nt, d in notes:
        if nt is not None:
            dur = d * S.beat
            if inst == 'quena': s = quena(nt, dur * 0.97, slide_from=prev if prev and abs(midi(prev) - midi(nt)) <= 2 and rs.rand() < 0.3 else None)
            elif inst == 'pulse': s = pulse(nt, dur * 0.9)
            S.add('lead', s, tpos, p, gain)
            prev = nt
        tpos += d * S.beat

def oct_(n, k): return n[:-1] + str(int(n[-1]) + k)

# ================================================================ PISTAS
def track_match():
    S = Song(150, 24)
    prog = ['E2', 'E2', 'C2', 'D2'] * 2
    for bar in range(24):
        sec = bar // 8
        ch = ['E2', 'G2', 'A2', 'C3', 'E2', 'G2', 'D2', 'B1'][bar % 8]
        if sec == 0:
            riff(S, bar, 'xmmmxmmmx-mmx-mm', ch, seed=bar * 50)
            bassline(S, bar, 'x-x-x-x-x-x-x-x-', ch.replace('2', '1').replace('3', '2'))
        elif sec == 1:
            riff(S, bar, 'x---x---x-x-x---', ch, seed=bar * 50)
            bassline(S, bar, 'x-x-x-x-x-x-x-x-', ch.replace('2', '1').replace('3', '2'))
        else:
            riff(S, bar, 'xmxmx-mmxmxmx-x-', ch, seed=bar * 50)
            bassline(S, bar, 'xxxxxxxxxxxxxxxx', ch.replace('2', '1').replace('3', '2'))
    drum_pattern(S, 0, 8, 'rock'); drum_pattern(S, 8, 8, 'gallop'); drum_pattern(S, 16, 8, 'rock')
    m = [('E5', 1), ('G5', 0.5), ('A5', 0.5), ('B5', 1.5), ('A5', 0.5), ('G5', 1), ('E5', 1), ('D5', 1), ('E5', 1),
         ('E5', 1), ('G5', 0.5), ('A5', 0.5), ('B5', 1), ('D6', 1), ('B5', 2), ('A5', 2),
         ('G5', 1), ('A5', 0.5), ('B5', 0.5), ('A5', 1), ('G5', 1), ('E5', 1), ('D5', 1), ('E5', 2),
         ('D5', 1), ('E5', 1), ('G5', 1), ('F#5', 1), ('E5', 4)]
    melody(S, 8, m, gain=0.9)
    melody(S, 16, [(oct_(n, 0) if n else None, d) for n, d in m], gain=1.0)
    return S.render()

def track_title():
    S = Song(124, 20)
    chords = [('D3', ['D3', 'F3', 'A3']), ('Bb2', ['Bb2', 'D3', 'F3']), ('F2', ['F3', 'A3', 'C4']), ('C3', ['C3', 'E3', 'G3'])]
    for bar in range(20):
        r, ns = chords[bar % 4]
        S.add('pad', pad([oct_(n, 1) for n in ns], S.beat * 4 + 0.3), S.t(bar))
        if bar < 4:
            for b in range(4): S.add('drums', tom(70 if b % 2 == 0 else 95, 0.8 if b else 1.1), S.t(bar, b))
            S.add('fx', charango(ns, S.beat * 2, up=bar % 2 == 1) * 1.1, S.t(bar), 0.3)
            S.add('fx', charango(ns, S.beat * 2, up=True), S.t(bar, 2), 0.3)
        else:
            riff(S, bar, 'x-----x-x---x-x-' if bar < 12 else 'x-mmx-mmx-mmx-x-', oct_(r, -1) if r[-1] == '3' else r, seed=bar * 77)
            bassline(S, bar, 'x-----x-x---x-x-', oct_(r, -1))
            for b in (0, 1, 2, 3): S.add('fx', charango(ns, S.beat, up=b % 2 == 1) * 0.6, S.t(bar, b), 0.4)
    drum_pattern(S, 4, 8, 'heavy'); drum_pattern(S, 12, 8, 'rock')
    m1 = [('A4', 1.5), ('D5', 0.5), ('F5', 1), ('E5', 1), ('D5', 2), ('C5', 1), ('A4', 1),
          ('Bb4', 1.5), ('C5', 0.5), ('D5', 1), ('F5', 1), ('E5', 3), (None, 1),
          ('A4', 1.5), ('D5', 0.5), ('F5', 1), ('G5', 1), ('A5', 2), ('G5', 1), ('F5', 1),
          ('E5', 1), ('F5', 1), ('E5', 1), ('C5', 1), ('D5', 4)]
    melody(S, 0, m1, gain=0.85)
    melody(S, 4, m1, gain=0.95)
    m2 = [('D6', 2), ('C6', 1), ('A5', 1), ('Bb5', 2), ('A5', 1), ('F5', 1), ('A5', 2), ('G5', 1), ('F5', 1), ('E5', 2), ('C5', 2),
          ('D5', 1), ('F5', 1), ('A5', 1), ('D6', 1), ('C6', 2), ('A5', 2), ('Bb5', 1), ('A5', 1), ('G5', 1), ('E5', 1), ('D5', 4)]
    melody(S, 12, m2, gain=1.0)
    return S.render()

def track_condor():  # entrada del héroe
    S = Song(146, 12)
    prog = ['E2', 'E2', 'C2', 'D2']
    for bar in range(12):
        r = ['E2', 'C2', 'G2', 'D2'][bar % 4]
        riff(S, bar, 'x-x-mmx-x-mmx-x-' if bar >= 4 else 'x---------------', r, seed=bar * 13)
        bassline(S, bar, 'x-x-x-x-x-x-x-x-', oct_(r, -1))
    S.add('drums', crash(1.0), S.t(0)); S.add('fx', anvil(0.4), S.t(0))
    for b in range(4): S.add('drums', tom(90 - b * 10), S.t(3, b))
    drum_pattern(S, 4, 8, 'gallop')
    hook = [('B4', 0.5), ('E5', 0.5), ('G5', 1), ('F#5', 0.5), ('E5', 0.5), ('B5', 2), ('A5', 1), ('G5', 1), ('F#5', 1), ('E5', 1), ('D5', 1), ('E5', 3)]
    melody(S, 0, hook, gain=0.9)
    melody(S, 4, hook + [(None, 1)] + hook, gain=1.0)
    return S.render()

def track_capataz():  # industrial pesado
    S = Song(96, 10)
    for bar in range(10):
        r = ['D2', 'D2', 'F2', 'C2'][bar % 4]
        riff(S, bar, 'xmm.xmm.x.m.x---' if bar % 2 == 0 else 'xmm.xmm.x-x-mmmm', r, seed=bar * 9)
        bassline(S, bar, 'x--.x--.x.x.x---', oct_(r, -1))
        for b in (0, 2): S.add('fx', anvil(0.9 if b == 0 else 0.6), S.t(bar, b + 0.5), 0.6 if b else -0.6)
    drum_pattern(S, 0, 10, 'heavy', fill_every=0)
    return S.render(mix={'gtr': 0.38})

def track_ingeniero():  # electrónico con interferencias
    S = Song(128, 12)
    arp_notes = [['A3', 'C4', 'E4', 'A4'], ['F3', 'A3', 'C4', 'F4'], ['G3', 'B3', 'D4', 'G4'], ['E3', 'G#3', 'B3', 'E4']]
    for bar in range(12):
        ns = arp_notes[bar % 4]
        for s16 in range(16): S.add('lead', pulse(oct_(ns[s16 % 4], 1), S.beat / 4, 0.25, 3200), S.t(bar, s16 / 4), 0.35 if s16 % 2 else -0.35, 0.7)
        if bar >= 4: riff(S, bar, 'x-----x---x-----', oct_(ns[0], -1), seed=bar * 5)
        bassline(S, bar, 'x.x.x.x.x.x.x.x.', oct_(ns[0], -1))
        # estática de radio
        n = int(S.beat * SR * 0.5); S.add('fx', bp(rs.uniform(-1, 1, n), 1800, 3500) * np.exp(-np.arange(n) / SR * 10) * 0.6, S.t(bar, 3.5), 0.8)
    drum_pattern(S, 0, 12, 'four', fill_every=0, crash_first=False)
    return S.render(mix={'lead': 0.75})

def track_general():  # marcha militar metalera
    S = Song(112, 10)
    for bar in range(10):
        r = ['C2', 'C2', 'Ab1', 'G1'][bar % 4]
        S.add('pad', brass([oct_(r, 2), oct_(r, 2)[:-1] + 'b' * 0 + oct_(r, 2)[-1]], 0.1) * 0, S.t(bar))
        riff(S, bar, 'x.xx.xx.x.xx.x--' if bar >= 2 else '................', oct_(r, 1), seed=bar * 21)
        bassline(S, bar, 'x.xx.xx.x.xx.x--', r)
    fan = [(['C4', 'Eb4', 'G4'], 0, 1.5), (['C4', 'Eb4', 'G4'], 1.5, 0.5), (['D4', 'F4', 'Ab4'], 2, 2),
           (['Eb4', 'G4', 'C5'], 4, 1.5), (['D4', 'F4', 'Bb4'], 5.5, 0.5), (['G3', 'B3', 'D4'], 6, 2)]
    for rep in range(0, 10, 2):
        for ns, st, d in fan: S.add('lead', brass(ns, d * S.beat), S.t(rep, st), 0.0, 1.0)
    drum_pattern(S, 0, 10, 'march', fill_every=0)
    return S.render(mix={'lead': 1.2})

def track_victory():
    S = Song(132, 5)
    seq = [(['C4', 'E4', 'G4'], 0, 0.5), (['C4', 'E4', 'G4'], 0.5, 0.5), (['C4', 'E4', 'G4'], 1, 0.5), (['C4', 'E4', 'G4'], 1.5, 2.5),
           (['Ab3', 'C4', 'Eb4'], 4, 2), (['Bb3', 'D4', 'F4'], 6, 2), (['C4', 'E4', 'G4', 'C5'], 8, 8)]
    for ns, st, d in seq: S.add('lead', brass(ns, d * S.beat), S.t(0, st), 0, 1.1)
    melody(S, 2, [('G5', 1), ('A5', 0.5), ('B5', 0.5), ('C6', 6)], gain=0.9)
    S.add('drums', crash(1.0), S.t(0)); S.add('drums', crash(1.0), S.t(2))
    for k in range(8): S.add('drums', snare(0.4 + k * 0.08), S.t(1, 2 + k * 0.25))
    S.add('drums', kick(1), S.t(2)); S.add('drums', tom(80, 1), S.t(2))
    riff(S, 2, 'x---------------', 'C3', seed=3)
    bassline(S, 2, 'x---------------', 'C2')
    return S.render(loop=False)

def track_rock():  # rock ochentero de entrenamiento (original) para la victoria del General
    S = Song(118, 7)
    prog = ['E2', 'E2', 'C2', 'D2', 'E2', 'G2', 'A2']
    for bar in range(7):
        r = prog[bar]
        if bar == 0: riff(S, bar, 'mmmmmmmmmmmmx-x-', r, seed=bar * 13)
        else: riff(S, bar, 'x-mmx-mmx-mmx.x.', r, seed=bar * 13)
        bassline(S, bar, 'x.x.x.x.x.x.x.x.', r)
    lead = [('E4', 1), ('G4', 1), ('A4', 1.5), ('B4', 0.5), ('B4', 1), ('A4', 1), ('G4', 2),
            ('E4', 1), ('G4', 1), ('A4', 1), ('D5', 1), ('B4', 4),
            ('E5', 1.5), ('D5', 0.5), ('B4', 1), ('A4', 1), ('B4', 4)]
    melody(S, 1, lead, inst='pulse', gain=0.8)
    drum_pattern(S, 6, 1, 'rock', fill_every=3)
    S.add('drums', crash(1.0), S.t(6)); S.add('drums', kick(1), S.t(6))
    return S.render(loop=False, mix={'lead': 0.9, 'gtr': 0.36})

def matraca(v=1.0):   # matraca de la morenada: ráfaga de clics de madera
    n = int(0.22 * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for k in range(9):
        i = int(k * 0.022 * SR); L = int(0.012 * SR)
        s[i:i + L] += bp(rs.uniform(-1, 1, L), 1500, 5200) * np.exp(-np.arange(L) / SR * 300)
    return s * v * 0.9
def tuba(note, dur):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(note)
    s = ss.sawtooth(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * t)
    return lp(s, 700, 2) * env_adsr(n, 0.02, 0.1, 0.8, 0.06) * 0.5
def track_cholitas():   # caporal / morenada rockera para las Cholitas Luchadoras
    S = Song(138, 16)
    prog = ['D3', 'D3', 'A2', 'A2', 'Bb2', 'Bb2', 'A2', 'A2'] * 2
    chords = {'D3': ['D4', 'F4', 'A4'], 'A2': ['C#4', 'E4', 'A4'], 'Bb2': ['D4', 'F4', 'Bb4']}
    for bar in range(16):
        r = prog[bar]
        # bombo y caja de banda + platillos
        for s16 in range(16):
            beat = s16 / 4
            if s16 in (0, 8): S.add('drums', kick(1.0), S.t(bar, beat))
            if s16 in (6, 14): S.add('drums', kick(0.6), S.t(bar, beat))
            if s16 in (4, 12): S.add('drums', snare(1.0), S.t(bar, beat), 0.05)
            if s16 % 2 == 1: S.add('drums', hat(0.5), S.t(bar, beat), -0.4)
        S.add('fx', matraca(0.8), S.t(bar, 0), 0.5); S.add('fx', matraca(0.6), S.t(bar, 2), 0.5)
        if bar % 4 == 0: S.add('drums', crash(0.8), S.t(bar), 0.3)
        # tuba (bajo de banda)
        for b, nt in enumerate([r, oct_(r, 1), r, oct_(r, 1)]): S.add('bass', tuba(nt, S.beat * 0.9), S.t(bar, b))
        # metales: acordes en contratiempo
        for b in (0.5, 1.5, 2.5, 3.5): S.add('pad', brass(chords[r], S.beat * 0.4) * 2.2, S.t(bar, b), -0.2)
        if bar >= 8: riff(S, bar, 'x-x-x-x-x-x-x-x-', r[:-1] + '2', seed=bar * 9)
    lead = [('D5', 1), ('E5', 0.5), ('F5', 0.5), ('A5', 1), ('G5', 0.5), ('F5', 0.5), ('E5', 2), ('C#5', 1), ('E5', 1),
            ('F5', 1), ('E5', 0.5), ('D5', 0.5), ('Bb4', 1), ('D5', 1), ('C#5', 2), ('A4', 2),
            ('D5', 1), ('E5', 0.5), ('F5', 0.5), ('A5', 1), ('Bb5', 1), ('A5', 1), ('G5', 1), ('F5', 1), ('E5', 1),
            ('D5', 1), ('C#5', 1), ('E5', 1), ('A4', 1), ('D5', 4)]
    t = S.t(0)
    for rep in range(2):
        tpos = S.t(rep * 8)
        for nt, d in lead:
            S.add('lead', brass([nt], d * S.beat * 0.92) * 3.0, tpos, 0.15); S.add('lead', quena(nt, d * S.beat * 0.95) * 0.5, tpos, -0.2)
            tpos += d * S.beat
    return S.render(mix={'gtr': 0.22, 'pad': 1.0, 'lead': 1.0, 'fx': 0.9}, verb=0.2)

if __name__ == '__main__':
    which = sys.argv[1:] or ['match', 'title', 'condor', 'capataz', 'ingeniero', 'general', 'victory']
    for w in which:
        save('m_' + w, globals()['track_' + w](), loop=(w != 'victory'))
