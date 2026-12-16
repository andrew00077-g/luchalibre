# Estructura de assets HD de la interfaz:  assets/hd_ui/{renders, arenas, backgrounds}
#  renders/     cuerpo completo de cada luchador (x2 sin suavizar + contraluz)  -> clave r_<skin>
#  arenas/      miniaturas de cada arena (recorte del ring)                     -> clave a_<arena>
#  backgrounds/ fondos de portada / menú / logo / emblema                      -> clave = nombre
import os, sys, json, shutil, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
from ui_art import dramatic
G = '/home/claude/lucha/game/'; HD = G + 'assets/hd_ui/'
for d in ('renders', 'arenas', 'backgrounds'): os.makedirs(HD + d, exist_ok=True)
spr = json.loads((lambda s: s[s.index('{'):s.rindex(';')])(open(G + 'src/sprdata.js').read()))
# fondos ya generados por ui_art.py -> backgrounds/
for k in ('cover', 'logo_big', 'vs_emblem', 'menu_bg'):
    if os.path.exists(G + 'assets/bg/' + k + '.png'): shutil.move(G + 'assets/bg/' + k + '.png', HD + 'backgrounds/' + k + '.png')
# renders de cuerpo completo
POSE = {'condor': 'victory', 'condor_b': 'victory', 'capataz': 'idle', 'ingeniero': 'victory', 'general': 'idle', 'chicote': 'idle', 'diabla': 'victory', 'dorada': 'idle', 'canela': 'victory'}
for sk, an in POSE.items():
    nm = spr[sk]['anims'][an][0]; im = Image.open(G + 'assets/spr/' + nm + '.png').convert('RGBA')
    k = spr[sk]['frames'][nm].get('k', 1) * 2
    im = im.resize((round(im.width * k), round(im.height * k)), Image.NEAREST)
    pad = Image.new('RGBA', (im.width + 40, im.height + 40), (0, 0, 0, 0)); pad.alpha_composite(im, (20, 20))
    dramatic(pad, 0.96, (255, 240, 205), 3).save(HD + f'renders/r_{sk}.png')
# miniaturas de arenas (zona del ring)
for a in ('mina', 'chacaltaya', 'estadio'):
    im = Image.open(G + f'assets/bg/{a}_title.png').convert('RGB').crop((120, 40, 1160, 700)).resize((520, 330), Image.LANCZOS)
    im.save(HD + f'arenas/a_{a}.png')
# fondo cinematográfico de portada: humo + luces volumétricas + estadio en penumbra
rnd = random.Random(5); Wc, Hc = 1280, 720
bg = Image.open(G + 'assets/bg/estadio_title.png').convert('RGB').filter(ImageFilter.GaussianBlur(9))
a = np.array(bg).astype(float) * 0.22 + np.array([8, 8, 18]) * 0.6
cv = Image.fromarray(a.clip(0, 255).astype(np.uint8)).convert('RGBA')
beams = Image.new('RGBA', (Wc, Hc), (0, 0, 0, 0)); d = ImageDraw.Draw(beams)
for sx, tx, col, al in [(160, 420, (255, 214, 150), 60), (420, 330, (255, 240, 210), 46), (1100, 900, (180, 200, 255), 40), (820, 1000, (255, 214, 150), 36)]:
    d.polygon([(sx - 20, -20), (sx + 20, -20), (tx + 170, Hc), (tx - 170, Hc)], fill=col + (al,))
cv.alpha_composite(beams.filter(ImageFilter.GaussianBlur(18)))
smoke = Image.new('RGBA', (Wc, Hc), (0, 0, 0, 0)); sd = ImageDraw.Draw(smoke)
for _ in range(90):
    x, y, r = rnd.randint(-100, Wc + 100), rnd.randint(380, Hc + 80), rnd.randint(60, 180)
    sd.ellipse([x - r, y - r * 0.5, x + r, y + r * 0.5], fill=(190, 196, 214, rnd.randint(10, 26)))
cv.alpha_composite(smoke.filter(ImageFilter.GaussianBlur(30)))
yy, xx = np.mgrid[0:Hc, 0:Wc]; v = (((xx - 640) / 820) ** 2 + ((yy - 360) / 560) ** 2).clip(0, 1) * 230
vig = Image.new('RGBA', (Wc, Hc), (0, 0, 0, 255)); vig.putalpha(Image.fromarray(v.astype(np.uint8))); cv.alpha_composite(vig)
cv.convert('RGB').save(HD + 'backgrounds/title_bg.png')
print('hd_ui ok', sorted(os.listdir(HD + 'renders')))
