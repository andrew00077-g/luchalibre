# Efectos de sonido: golpes, caídas, campana, público, etc. (mono, MP3)
import numpy as np, sys
sys.path.insert(0, '/home/claude/lucha/tools')
from music import *
def t_(d): return np.arange(int(d * SR)) / SR
def norm(x, p=0.95): return x / (np.max(np.abs(x)) + 1e-9) * p
def thump(f0=90, f1=40, d=0.35, k=9):
    t = t_(d); f = f1 + (f0 - f1) * np.exp(-t * 25); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * k)
def noise(d, k): t = t_(d); return rs.uniform(-1, 1, len(t)) * np.exp(-t * k)
def mono_verb(x, secs=1.2, mix=0.25): return reverb(x, secs, mix).mean(axis=0)
def pad_len(x, d): y = np.zeros(int(d * SR)); y[:min(len(x), len(y))] = x[:len(y)]; return y

def punch(v):
    r = np.random.RandomState(v)
    s = thump(140 + v * 15, 55, 0.25, 16) * 0.9 + lp(noise(0.25, 30), 2500 + v * 400) * 0.8 + pad_len(hp(noise(0.05, 120), 3000), 0.25) * 0.5
    return norm(mono_verb(pad_len(np.tanh(s * 1.8), 0.5), 0.6, 0.12))
def kick_hit():
    s = thump(110, 45, 0.35, 12) + pad_len(lp(noise(0.3, 22), 1800), 0.35) * 0.9 + pad_len(hp(noise(0.06, 90), 2500), 0.35) * 0.6
    return norm(mono_verb(np.tanh(s * 2), 0.6, 0.12))
def slam():  # cuerpo contra la lona: golpe grave + resortes del ring + madera
    d = 1.6; t = t_(d)
    s = thump(85, 32, d, 4.5) * 1.3 + lp(noise(d, 9), 600) * 1.2 + bp(noise(d, 14), 300, 1800) * 0.5
    for f in [146, 223, 318]: s += 0.12 * np.sin(2 * np.pi * f * t * (1 + 0.004 * np.sin(2 * np.pi * 11 * t))) * np.exp(-t * 5)  # resortes
    s += 0.25 * bp(noise(d, 20), 2500, 6000)
    return norm(mono_verb(np.tanh(s * 1.4), 1.6, 0.3))
def bell_hit(d=1.6):
    t = t_(d); s = np.zeros(len(t))
    for f, k, dec in [(1180, 1, 2.2), (2950, 0.6, 3.5), (3280, 0.5, 3.8), (5230, 0.3, 6), (7420, 0.2, 8)]: s += k * np.sin(2 * np.pi * f * t) * np.exp(-t * dec)
    s += hp(noise(d, 200), 3000) * 0.4
    return s
def bell3():
    out = np.zeros(int(2.6 * SR))
    for i in range(3): b = bell_hit(1.6); st = int(i * 0.33 * SR); out[st:st + len(b)] += b[:len(out) - st]
    return norm(mono_verb(out, 1.4, 0.3))
def bell1(): return norm(mono_verb(bell_hit(2.2), 1.4, 0.3))
def slap():  # palmada del árbitro en la lona
    s = bp(noise(0.25, 40), 600, 5000) * 1.0 + pad_len(thump(180, 80, 0.2, 25), 0.25) * 0.6
    return norm(mono_verb(pad_len(np.tanh(s * 2), 1.0), 1.2, 0.35))
def rope():  # rebote en las cuerdas
    d = 0.7; t = t_(d)
    f = 70 * (1 + 0.6 * np.exp(-t * 8)); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5)
    s += 0.4 * bp(noise(d, 10), 200, 900) + 0.2 * np.sin(2 * np.pi * 410 * t * (1 + 0.01 * np.sin(2 * np.pi * 9 * t))) * np.exp(-t * 6)
    return norm(mono_verb(s, 0.8, 0.2))
def whoosh():
    d = 0.35; t = t_(d); s = rs.uniform(-1, 1, len(t)); out = np.zeros(len(t)); blk = 256
    for i in range(0, len(t), blk):
        f = 400 + 3000 * np.sin(np.pi * i / len(t)); b, a = ss.butter(2, [f / (SR / 2), min(f * 2.2, 20000) / (SR / 2)], 'band'); out[i:i + blk] = ss.lfilter(b, a, s[i:i + blk])
    return norm(out * np.sin(np.pi * t / d) ** 2, 0.7)
def metal():  # barril / golpe metálico
    d = 1.3; t = t_(d); s = np.zeros(len(t))
    for f, k in [(180, 1), (423, 0.8), (690, 0.6), (1130, 0.5), (1720, 0.3), (2600, 0.25)]: s += k * np.sin(2 * np.pi * f * t + rs.rand()) * np.exp(-t * (3 + f / 500))
    s += thump(120, 50, d, 10) * 0.8 + bp(noise(d, 30), 1000, 7000) * 0.5
    return norm(mono_verb(np.tanh(s * 1.5), 1.0, 0.2))
def static():
    d = 0.8; t = t_(d); s = bp(rs.uniform(-1, 1, len(t)), 1200, 4500) * (0.6 + 0.4 * (rs.rand(len(t)) > 0.97))
    s *= (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 13 * t))) * np.exp(-t * 2)
    s += 0.2 * ss.square(2 * np.pi * 1200 * t) * (t < 0.08)
    return norm(s, 0.8)
def whistle():
    d = 1.0; t = t_(d); f = 2900 + 300 * ss.square(2 * np.pi * 28 * t)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_adsr(len(t), 0.02, 0.1, 0.9, 0.1) + 0.1 * bp(rs.uniform(-1, 1, len(t)), 2000, 5000)
    return norm(mono_verb(s, 1.0, 0.2), 0.75)
def zap():
    d = 0.7; t = t_(d); f = 220 + 2800 * np.exp(-t * 7) * (1 + 0.3 * ss.square(2 * np.pi * 60 * t))
    s = ss.sawtooth(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4) + hp(noise(d, 6), 3000) * 0.5
    return norm(mono_verb(np.tanh(s * 2), 0.8, 0.2))
def boom():
    d = 2.4; t = t_(d); s = thump(70, 25, d, 2.5) * 1.4 + lp(noise(d, 3), 700) * 1.6 + bp(noise(d, 7), 600, 4000) * 0.4
    return norm(mono_verb(np.tanh(s * 1.8), 2.0, 0.35))
def ui(kind):
    if kind == 'select': t = t_(0.08); s = ss.square(2 * np.pi * 880 * t, 0.3) * np.exp(-t * 40)
    elif kind == 'confirm':
        t = t_(0.3); s = ss.square(2 * np.pi * 660 * t, 0.3) * (t < 0.1) + ss.square(2 * np.pi * 990 * t, 0.3) * (t >= 0.1)
        s *= np.exp(-t * 6)
    elif kind == 'error': t = t_(0.25); s = ss.square(2 * np.pi * 140 * t) * np.exp(-t * 8)
    else: t = t_(0.5); s = sum(np.sin(2 * np.pi * f * t) * ((t > i * 0.08)) for i, f in enumerate([523, 659, 784, 1046])) * np.exp(-t * 4)
    return norm(lp(s, 5000), 0.5)

# -------------------- público --------------------
def crowd_bed(d, energy=0.5, seed=1, cheer=False, boo=False):
    r = np.random.RandomState(seed); n = int(d * SR); t = np.arange(n) / SR
    out = np.zeros(n)
    # muchas "voces": ruido filtrado por formantes con modulación lenta
    for k in range(70):
        f1 = r.uniform(300, 900) if not boo else r.uniform(250, 450)
        f2 = r.uniform(900, 2600) if not boo else r.uniform(600, 1000)
        src = r.uniform(-1, 1, n)
        v = bp(src, f1 * 0.8, f1 * 1.25, 1) + 0.6 * bp(src, f2 * 0.85, f2 * 1.2, 1)
        am = 0.5 + 0.5 * np.sin(2 * np.pi * r.uniform(0.1, 0.8) * t + r.rand() * 6.28)
        am *= 0.6 + 0.4 * np.sin(2 * np.pi * r.uniform(2, 6) * t + r.rand() * 6.28) ** 2
        out += v * am
    out += 0.6 * lp(rs.uniform(-1, 1, n), 1200) * (0.4 + energy)
    if cheer: out *= np.minimum(1, t / 0.15) * (0.6 + 0.4 * np.exp(-t * 0.6)); out += 0.3 * hp(rs.uniform(-1, 1, n), 4000) * np.exp(-t * 1.5)  # aplausos/gritos
    if boo:
        out = out * np.minimum(1, t / 0.3) * np.exp(-t * 0.5)
    return out
def loopify(x, xf=1.0):
    n = int(xf * SR); a = x[:n]; b = x[-n:]; w = np.linspace(0, 1, n)
    y = x[n:-n].copy() if False else x[:-n].copy(); y[:n] = a * w + b * (1 - w); return y
def applause(d, seed=3):
    r = np.random.RandomState(seed); n = int(d * SR); out = np.zeros(n)
    for i in range(int(d * 260)):
        st = r.randint(0, n - 2000); c = bp(r.uniform(-1, 1, 1500), 800, 5000) * np.exp(-np.arange(1500) / SR * 220)
        out[st:st + 1500] += c * r.uniform(0.2, 1)
    return out

def save1(name, x):
    import wave
    path = TMP + name + '.wav'; y = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(path, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', path, '-codec:a', 'libmp3lame', '-b:a', '64k', OUT + name + '.mp3'], check=True)
    print(name, round(len(y) / SR, 2), 's', os.path.getsize(OUT + name + '.mp3') // 1024, 'KB', flush=True)

if __name__ == '__main__':
    for i in range(3): save1(f's_punch{i}', punch(i))
    save1('s_kick', kick_hit()); save1('s_slam', slam()); save1('s_bell3', bell3()); save1('s_bell1', bell1())
    save1('s_slap', slap()); save1('s_rope', rope()); save1('s_whoosh', whoosh()); save1('s_metal', metal())
    save1('s_static', static()); save1('s_whistle', whistle()); save1('s_zap', zap()); save1('s_boom', boom())
    for k in ['select', 'confirm', 'error', 'coin']: save1('s_' + k, ui(k))
    bed = crowd_bed(12, 0.4, seed=2) + 0.5 * applause(12) * 0.3
    save1('c_ambient', norm(loopify(mono_verb(bed, 1.6, 0.3), 1.5), 0.7))
    ch = crowd_bed(3.5, 1.0, seed=5, cheer=True) + applause(3.5, 9) * 0.6
    save1('c_cheer', norm(mono_verb(ch, 1.8, 0.3), 0.9))
    bo = crowd_bed(2.8, 0.6, seed=8, boo=True)
    save1('c_boo', norm(mono_verb(bo, 1.8, 0.3), 0.85))
    oo = crowd_bed(1.8, 0.8, seed=11); oo *= np.sin(np.pi * np.arange(len(oo)) / len(oo)) ** 0.7
    save1('c_ooh', norm(mono_verb(lp(oo, 1500), 1.6, 0.3), 0.8))
