# Corta la grabación del presentador para las cholitas (6 frases) en assets/audio/announcer/.
# Uso: python herramientas/cortar_presentador_cholitas.py <audio_cholitas.mp3>
# Tiempos: silencedetect (-38 dB) + comparación (MFCC/DTW) de cada nombre suelto con el final de cada presentación.
# "La Diablada Roja" y "La Cholita Canela" vienen casi pegadas: se separan en la pausa de 1.17-1.35 s.
import subprocess, sys, re, pathlib
OUT = pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'audio' / 'announcer'
SRC = sys.argv[1]
CORTES = [
    ('select_diablada_roja',  0.30, 1.25),   # La Diablada Roja
    ('select_cholita_canela', 1.25, 2.45),   # La Cholita Canela
    ('select_cholita_dorada', 2.90, 3.95),   # La Cholita Dorada
    ('intro_diablada_roja',   4.88, 8.85),   # Desde las alturas con fuego en la pollera, ¡La Diablada Roja!
    ('intro_cholita_canela',  9.17, 12.30),  # Dulce por fuera pero letal en el ring, ¡La Cholita Canela!
    ('intro_cholita_dorada',  12.72, 15.96), # Brillo puro y golpe pesado en cada trenza, ¡La Cholita Dorada!
]
def peak(f):
    o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.search(r'max_volume: (-?[0-9.]+)', o).group(1))
for name, a, b in CORTES:
    d = b - a; tmp = f'/tmp/{name}.wav'
    # misma cadena que los demás clips del presentador (ann_*)
    chain = f'highpass=f=80,acompressor=threshold=0.015:ratio=8:attack=3:release=120:makeup=6,alimiter=limit=0.6:attack=2:release=50,afade=t=in:d=0.01,afade=t=out:st={max(0, d - 0.08):.3f}:d=0.08'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{a:.3f}', '-to', f'{b:.3f}', '-i', SRC, '-af', chain, '-ac', '1', '-ar', '24000', tmp], check=True)
    g = -1.8 - peak(tmp)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', f'volume={g:.2f}dB', '-ac', '1', '-ar', '24000', '-b:a', '80k', str(OUT / f'{name}.mp3')], check=True)
    print(f'{name}.mp3  {d:.2f}s')
