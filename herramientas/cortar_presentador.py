# Corta las grabaciones del presentador (Debate a Muerte) en clips sueltos para assets/audio/announcer/.
# Uso: python herramientas/cortar_presentador.py <ANUNCIO_GANADOR.mp3> <PRESENTACION.mp3>
# Los encabezados hablados ("Anuncio del ganador", "Presentación al entrar al ring", ...) quedan FUERA de los cortes.
# Tiempos medidos con silencedetect + envolvente de energía de cada grabación.
import subprocess, sys, re, pathlib
OUT = pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'audio' / 'announcer'
GANADOR, PRESENTACION = sys.argv[1], sys.argv[2]
CORTES = [
    # anuncio del ganador (0.40-1.35 = encabezado "Anuncio del ganador": descartado)
    ('ann_win_ingeniero', GANADOR, 1.80, 5.95),    # ... el nuevo dueño de la silla es Quico
    ('ann_win_general',   GANADOR, 6.00, 10.30),   # ... el ganador es La Garantía
    ('ann_win_capataz',   GANADOR, 10.35, 14.50),  # ... el ganador es El Kencha
    ('ann_win_condor',    GANADOR, 14.60, 18.43),  # ... el nuevo presidente es El Pollo
    # solo el nombre (final de cada presentación) -> se dice al elegir luchador
    ('ann_name_ingeniero', PRESENTACION, 6.69, 7.58),   # Quico
    ('ann_name_general',   PRESENTACION, 10.36, 11.60), # La Garantía
    ('ann_name_capataz',   PRESENTACION, 15.42, 16.40), # El Kencha
    ('ann_name_condor',    PRESENTACION, 21.42, 22.128),# El Pollo
]
def peak(f):
    o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.search(r'max_volume: (-?[0-9.]+)', o).group(1))
for name, src, a, b in CORTES:
    tmp = f'/tmp/{name}.wav'; d = b - a
    chain = f'highpass=f=80,acompressor=threshold=0.015:ratio=8:attack=3:release=120:makeup=6,alimiter=limit=0.6:attack=2:release=50,afade=t=in:d=0.01,afade=t=out:st={max(0, d - 0.08):.3f}:d=0.08'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{a:.3f}', '-to', f'{b:.3f}', '-i', src, '-af', chain, '-ac', '1', '-ar', '24000', tmp], check=True)
    g = -1.8 - peak(tmp)   # mismo pico que los clips ann_ existentes
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', f'volume={g:.2f}dB', '-ac', '1', '-ar', '24000', '-b:a', '80k', str(OUT / f'{name}.mp3')], check=True)
    print(name, f'{d:.2f}s', f'+{g:.1f}dB')
