# Corta la grabación de frases de las cholitas en 9 clips para assets/audio/cholitas/.
# Uso: python herramientas/cortar_cholitas.py <frases_cholita.mp3>
# Tiempos medidos con silencedetect (-38 dB, 0.15 s): 9 frases separadas por pausas.
import subprocess, sys, re, pathlib
OUT = pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'audio' / 'cholitas'
OUT.mkdir(parents=True, exist_ok=True)
SRC = sys.argv[1]
CORTES = [
    ('vs_pollo',    0.05, 1.40),   # En serio, ¿por este hemos votado?
    ('vs_garantia', 1.72, 3.08),   # Este sonso solo se sienta
    ('vs_kencha',   3.18, 4.90),   # Siempre participas y siempre pierdes
    ('vs_quico',    5.16, 6.62),   # Tú solo apareces en elecciones
    ('hurt_1',      6.81, 8.12),   # No puedo perder con este sonso
    ('hurt_2',      8.47, 10.27),  # A mí no me vas a engañar con tus promesas
    ('hurt_3',      10.51, 12.42), # Más fuerza tienen mis trenzas que tus golpes
    ('hurt_4',      12.75, 14.55), # Qué vas a gobernar si ni aguantas un sopapo
    ('victory',     14.65, 16.176),# La pollera me la respetas
]
def peak(f):
    o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.search(r'max_volume: (-?[0-9.]+)', o).group(1))
for name, a, b in CORTES:
    d = b - a; tmp = f'/tmp/cholita_{name}.wav'
    chain = f'highpass=f=90,acompressor=threshold=0.015:ratio=6:attack=3:release=120:makeup=6,alimiter=limit=0.6:attack=2:release=50,afade=t=in:d=0.01,afade=t=out:st={max(0, d - 0.08):.3f}:d=0.08'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{a:.3f}', '-to', f'{b:.3f}', '-i', SRC, '-af', chain, '-ac', '1', '-ar', '24000', tmp], check=True)
    g = -1.5 - peak(tmp)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', f'volume={g:.2f}dB', '-ac', '1', '-ar', '24000', '-b:a', '80k', str(OUT / f'{name}.mp3')], check=True)
    print(f'{name}.mp3  {d:.2f}s')
