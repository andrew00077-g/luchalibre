# Portada del juego (estilo carátula de juego de lucha) en pixel art, 640x360 agrandada x2.
import sys, os, json, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
sys.path.insert(0, os.path.dirname(__file__))
from arena_px import person, dither_v, RED, YEL, GRN, FB
G = '/home/claude/lucha/game/'
CW, CH = 640, 360
spr = json.loads((lambda s: s[s.index('{'):s.rindex(';')])(open(G + 'src/sprdata.js').read()))

def frame(ch, anim, i=0):
    nm = spr[ch]['anims'][anim][i]; im = Image.open(G + 'assets/spr/' + nm + '.png').convert('RGBA')
    k = spr[ch]['frames'][nm].get('k', 1)
    if abs(k - 1) > 0.05: im = im.resize((round(im.width * k), round(im.height * k)), Image.NEAREST)
    return im
def shade(im, k, tint=(40, 60, 110), t=0.0):
    a = np.array(im).astype(float); a[..., :3] = a[..., :3] * k * (1 - t) + np.array(tint) * t
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
def rim(im, col=(255, 236, 170)):
    """luz de borde (contra-luz) de 1 px en el lado izquierdo y arriba"""
    a = np.array(im); al = a[..., 3] > 0
    edge = al & ~np.roll(al, 1, axis=1) | al & ~np.roll(al, 1, axis=0)
    a[edge, :3] = (np.array(a[edge, :3], float) * 0.3 + np.array(col) * 0.7).astype(np.uint8)
    return Image.fromarray(a)
def place(cv, im, cx, by, flip=False):
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    cv.alpha_composite(im, (round(cx - im.width / 2), round(by - im.height)))

def chrome_text(txt, size, base=(250, 250, 250), outer=(10, 10, 14), glow=None, stroke=2, bands=None):
    f = ImageFont.truetype(FB, size); bb = f.getbbox(txt)
    w, h = bb[2] - bb[0] + 12, bb[3] - bb[1] + 12
    m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m); d.fontmode = '1'; d.text((6 - bb[0], 6 - bb[1]), txt, font=f, fill=255)
    ma = np.array(m) > 0
    bands = bands or [(255, 255, 255), (226, 230, 238), (186, 192, 206), (120, 126, 142), (200, 206, 218), (250, 250, 255)]
    ys = np.nonzero(ma.any(1))[0]; y0, y1 = ys.min(), ys.max()
    rows = np.clip(((np.arange(h) - y0) / max(1, y1 - y0) * len(bands)).astype(int), 0, len(bands) - 1)
    rgb = np.array(bands)[rows][:, None, :] * np.ones((1, w, 1))
    out = np.zeros((h, w, 4), np.uint8); out[ma, :3] = rgb[ma]; out[ma, 3] = 255
    im = Image.fromarray(out)
    # contornos
    res = Image.new('RGBA', (w + 8, h + 8), (0, 0, 0, 0))
    def grown(n):
        g = Image.fromarray((ma * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * n + 1)); return g
    if glow: res.paste(Image.new('RGBA', (w, h), glow + (255,)), (4, 4), grown(stroke + 2))
    res.paste(Image.new('RGBA', (w, h), outer + (255,)), (4, 4), grown(stroke))
    res.alpha_composite(im, (4, 4))
    return res

def plate(w, h, col, slant=10):
    """placa metálica en ángulo con bisel (para el logo)"""
    im = Image.new('RGBA', (w + 4, h + 4), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    pts = [(slant, 0), (w, 0), (w - slant, h), (0, h)]
    d.polygon([(x + 2, y + 2) for x, y in pts], fill=(8, 8, 12, 255))
    d.polygon([(x + 2, y + 2) for x, y in [(slant + 2, 2), (w - 2, 2), (w - slant - 2, h - 2), (2, h - 2)]], fill=(200, 206, 220, 255))
    d.polygon([(x + 2, y + 2) for x, y in [(slant + 4, 4), (w - 4, 4), (w - slant - 4, h - 4), (4, h - 4)]], fill=col + (255,))
    hi = tuple(min(255, int(c * 1.35)) for c in col); lo = tuple(int(c * 0.6) for c in col)
    d.polygon([(x + 2, y + 2) for x, y in [(slant + 4, 4), (w - 4, 4), (w - 6, h // 3), (slant + 1, h // 3)]], fill=hi + (255,))
    d.polygon([(x + 2, y + 2) for x, y in [(4, h - 4), (w - slant - 4, h - 4), (w - slant - 2, h - h // 4), (5, h - h // 4)]], fill=lo + (255,))
    for x in range(slant + 8, w - 8, 6): d.point((x + 2, h // 2 + 2), fill=lo + (255,))
    return im

def build():
    rnd = random.Random(7)
    cv = Image.new('RGBA', (CW, CH), (0, 0, 0, 255))
    bg = Image.open(G + 'assets/bg/estadio_far.png').convert('RGBA').resize((CW, CH), Image.NEAREST)
    bg = shade(bg, 0.42, (24, 34, 70), 0.45); cv.alpha_composite(bg)
    # rayos de luz desde arriba y halo detrás del campeón
    lay = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for i in range(9):
        a = -0.9 + i * 0.225; L = 420
        d.polygon([(320, -20), (320 + math.sin(a - 0.05) * L, -20 + math.cos(a - 0.05) * L), (320 + math.sin(a + 0.05) * L, -20 + math.cos(a + 0.05) * L)], fill=(255, 240, 200, 22))
    for r, al in ((170, 10), (120, 12), (80, 14)):
        d.ellipse([320 - r, 140 - r, 320 + r, 140 + r], fill=(255, 226, 150, al))
    cv.alpha_composite(lay)
    # público abajo (oscuro, a contraluz)
    for row in range(5):
        y = 300 + row * 16; hp = 14 + row * 5
        x = -10 + rnd.random() * 10
        while x < CW + 10:
            person(ImageDraw.Draw(cv), x, y + hp * 0.5, hp, rnd, 0.32 + row * 0.04, (60, 80, 140), 0.25, (14, 18, 34)); x += hp * rnd.uniform(0.55, 0.75)
    # luchadores: fila de atrás (más oscuros), luego el campeón al centro
    back = [('general', 'idle', 46, 318, False, 0.42), ('diabla', 'victory', 596, 312, True, 0.42),
            ('capataz', 'idle', 148, 336, False, 0.62), ('ingeniero', 'victory', 494, 336, True, 0.62),
            ('canela', 'victory', 232, 358, False, 0.8), ('dorada', 'idle', 410, 358, True, 0.8)]
    for ch, an, x, by, fl, k in back:
        im = frame(ch, an); im = shade(im, k, (40, 60, 110), 0.18 * (1 - k)); im = rim(im)
        place(cv, im, x, by, fl)
    hero = rim(frame('condor', 'victory'), (255, 245, 200))
    place(cv, hero, 320, 372)
    # destellos
    dd = ImageDraw.Draw(cv)
    for _ in range(70):
        x, y = rnd.randrange(CW), rnd.randrange(240); c = rnd.choice([(255, 240, 190), (255, 210, 90), (255, 255, 255)])
        dd.point((x, y), fill=c + (255,))
        if rnd.random() < 0.25: dd.point((x + 1, y), fill=c + (160,)); dd.point((x - 1, y), fill=c + (160,)); dd.point((x, y + 1), fill=c + (160,)); dd.point((x, y - 1), fill=c + (160,))
    # ---- logo
    logo = Image.new('RGBA', (CW, 130), (0, 0, 0, 0))
    pl = plate(260, 52, (20, 120, 60), 14); pr = plate(250, 52, (176, 30, 24), 14)
    logo.alpha_composite(pl, (54, 34)); logo.alpha_composite(pr, (334, 34))
    tl = chrome_text('LUCHA', 40, outer=(6, 30, 14), stroke=2); tr = chrome_text('LIBRE', 40, outer=(40, 6, 4), stroke=2)
    logo.alpha_composite(tl, (54 + 134 - tl.width // 2, 34 + 28 - tl.height // 2)); logo.alpha_composite(tr, (334 + 128 - tr.width // 2, 34 + 28 - tr.height // 2))
    gold = [(255, 250, 200), (255, 226, 110), (240, 186, 40), (170, 110, 10), (240, 190, 60), (255, 240, 160)]
    tb = chrome_text('BOLIVIA', 26, outer=(30, 16, 0), stroke=2, bands=gold); logo.alpha_composite(tb, (320 - tb.width // 2, 0))
    # placa inferior
    d2 = ImageDraw.Draw(logo)
    d2.polygon([(196, 88), (444, 88), (430, 118), (210, 118)], fill=(8, 8, 12, 255))
    d2.polygon([(200, 90), (440, 90), (428, 116), (212, 116)], fill=(36, 38, 50, 255))
    for i, c in enumerate((RED, YEL, GRN)): d2.rectangle([212 + i * 72, 112, 212 + (i + 1) * 72, 115], fill=c + (255,))
    tc = chrome_text('CAMPEONATO TRICOLOR', 14, outer=(6, 6, 10), stroke=1); logo.alpha_composite(tc, (320 - tc.width // 2, 92))
    cv.alpha_composite(logo, (0, 214))
    out = cv.resize((CW * 2, CH * 2), Image.NEAREST).convert('RGB')
    out.save(G + 'assets/bg/cover.png'); out.save('/tmp/cover.png'); print('ok')

if __name__ == '__main__': build()
