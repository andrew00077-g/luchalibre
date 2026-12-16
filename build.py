# Genera dist/BoliviaLuchaLibre.html (Debate a Muerte): un solo archivo con todo (juego, Phaser, imágenes y audio).
import base64, re, pathlib, json
root = pathlib.Path(__file__).parent
html = (root / 'index.html').read_text(encoding='utf-8')
def b64(p, mime): return f'data:{mime};base64,' + base64.b64encode(p.read_bytes()).decode()
assets = {}
for p in (root / 'assets' / 'bg').iterdir():
    assets[p.stem] = b64(p, 'image/jpeg' if p.suffix == '.jpg' else 'image/png')
for p in (root / 'assets' / 'hd_ui').rglob('*.png'):
    assets[p.stem] = b64(p, 'image/png')
for p in (root / 'assets' / 'chars').glob('face_*.png'):
    assets[p.stem] = b64(p, 'image/png')
for p in (root / 'assets' / 'spr').glob('*.png'):
    assets['sp_' + p.stem] = b64(p, 'image/png')
for p in (root / 'assets' / 'props').glob('*.png'):
    assets['prop_' + p.stem] = b64(p, 'image/png')
audio = {p.stem: b64(p, 'audio/mpeg') for p in (root / 'assets' / 'audio').rglob('*.mp3')}
def inline(m):
    code = (root / m.group(1)).read_text(encoding='utf-8').replace('</script', '<\\/script')
    return '<script>\n' + code + '\n</script>'
html = re.sub(r'<script src="([^"?]+)(?:\?v=\d+)?"></script>', inline, html)
data = '<script>window.ASSETS = ' + json.dumps(assets) + ';\nwindow.AUDIO_DATA = ' + json.dumps(audio) + ';</script>\n'
html = html.replace('<div id="game"></div>', '<div id="game"></div>\n' + data, 1)
out = root / 'dist' / 'BoliviaLuchaLibre.html'; out.parent.mkdir(exist_ok=True)
out.write_text(html, encoding='utf-8')
print(out, round(out.stat().st_size / 1e6, 2), 'MB')
