# Corta las grabaciones del presentador en frases (por pausas) y transcribe cada trozo
import subprocess, re, sys, json, os
B = '/home/claude/tts/sh/sherpa-onnx-v1.12.20-linux-x64-shared/bin/sherpa-onnx-offline'
M = '/home/claude/tts/sherpa-onnx-whisper-small/small-'
OUT = '/home/claude/lucha/work/ann/'
def dur(f): return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
def segs(f, d):
    o = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', f'silencedetect=n=-45dB:d={d}', '-f', 'null', '-'], capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([0-9.]+)', o)]; en = [float(x) for x in re.findall(r'silence_end: ([0-9.]+)', o)]
    T = dur(f); cuts = []; pos = 0.0
    for a, b in zip(st, en):
        if a > pos + 0.05: cuts.append((pos, a))
        pos = b
    if T > pos + 0.05: cuts.append((pos, T))
    return cuts
def asr(w):
    o = subprocess.run([B, f'--whisper-encoder={M}encoder.int8.onnx', f'--whisper-decoder={M}decoder.int8.onnx', f'--tokens={M}tokens.txt', '--whisper-language=es', w], capture_output=True, text=True)
    m = re.search(r'"text": "([^"]*)"', o.stdout + o.stderr); return m.group(1).strip() if m else ''
res = {}
for name in sys.argv[2:]:
    f = f'/mnt/user-data/uploads/{name}.mp3'; tag = name.split('-', 1)[1]; res[tag] = []
    for i, (a, b) in enumerate(segs(f, float(sys.argv[1]))):
        w = f'{OUT}{tag}_{i:02d}.wav'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{max(0, a - 0.08):.3f}', '-to', f'{b + 0.12:.3f}', '-i', f, '-ar', '16000', '-ac', '1', w])
        t = asr(w); res[tag].append([round(a, 2), round(b, 2), t]); print(tag, i, round(a, 2), round(b, 2), t, flush=True)
json.dump(res, open(OUT + 'segs.json', 'w'), ensure_ascii=False, indent=1)
