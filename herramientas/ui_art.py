# Arte de interfaz: portada (póster PPV en V), logo metálico biselado, emblema VS y fondo del menú.
import sys, os, json, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
sys.path.insert(0, os.path.dirname(__file__))
G = '/home/claude/lucha/game/'
OUT = G + 'assets/bg/'
FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
FBC = '/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf'
RED, YEL, GRN = (213, 43, 30), (249, 200, 0), (0, 132, 58)
spr = json.loads((lambda s: s[s.index('{'):s.rindex(';')])(open(G + 'src/sprdata.js').read()))
SS = 2   # supermuestreo para bordes limpios

# ------------------------------------------------------------------ utilidades
def vgrad(w, h, stops):
    """degradé vertical: stops = [(t, (r,g,b)), ...]"""
    ys = np.linspace(0, 1, h); out = np.zeros((h, 3))
    for c in range(3): out[:, c] = np.interp(ys, [t for t, _ in stops], [col[c] for _, col in stops])
    return Image.fromarray(np.repeat(out[:, None, :], w, axis=1).astype(np.uint8)).convert('RGBA')
def mask_text(txt, font, pad=0):
    bb = font.getbbox(txt); w, h = bb[2] - bb[0] + 2 * pad, bb[3] - bb[1] + 2 * pad
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).text((pad - bb[0], pad - bb[1]), txt, font=font, fill=255); return m
def grow(m, r): return m.filter(ImageFilter.MaxFilter(2 * r + 1)) if r > 0 else m
def fill(m, img_or_col):
    src = img_or_col if isinstance(img_or_col, Image.Image) else Image.new('RGBA', m.size, img_or_col + (255,))
    out = Image.new('RGBA', m.size, (0, 0, 0, 0)); out.paste(src.resize(m.size), (0, 0), m); return out
CHROME = [(0, (255, 255, 255)), (0.38, (214, 220, 232)), (0.5, (96, 104, 124)), (0.56, (160, 168, 186)), (0.8, (236, 240, 248)), (1, (170, 176, 194))]
GOLD = [(0, (255, 250, 214)), (0.4, (255, 214, 92)), (0.52, (156, 98, 8)), (0.6, (226, 164, 34)), (0.85, (255, 232, 140)), (1, (196, 136, 20))]
def chrome_text(txt, size, grad=CHROME, stroke=(14, 14, 20), outer=None, ow=0, font=FB):
    f = ImageFont.truetype(font, size * SS); pad = (6 + ow) * SS + 10
    m = mask_text(txt, f, pad); w, h = m.size
    ys = np.nonzero(np.array(m).any(1))[0]; y0, y1 = ys.min(), ys.max()
    gimg = Image.new('RGBA', (w, h)); gimg.paste(vgrad(w, y1 - y0 + 1, grad), (0, y0))
    lay = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    sh = fill(grow(m, (4 + ow) * SS), (0, 0, 0)); sh = sh.filter(ImageFilter.GaussianBlur(4 * SS))
    lay.alpha_composite(sh, (0, 4 * SS))
    if outer: lay.alpha_composite(fill(grow(m, (4 + ow) * SS), outer))
    lay.alpha_composite(fill(grow(m, 3 * SS), stroke))
    lay.alpha_composite(fill(m, gimg))
    # bisel: luz arriba-izquierda, sombra abajo-derecha
    hi = ImageChops.subtract(m, ImageChops.offset(m, SS, SS)); lo = ImageChops.subtract(m, ImageChops.offset(m, -SS, -SS))
    lay.alpha_composite(fill(hi, (255, 255, 255))); lay.alpha_composite(fill(lo.point(lambda v: v * 0.6), (40, 40, 60)))
    return lay
def plate(w, h, col, slant, border=(200, 206, 222)):
    """placa metálica en paralelogramo con marco de acero, panel de color brillante y perforaciones"""
    W_, H_ = w * SS, h * SS; s = slant * SS
    im = Image.new('RGBA', (W_ + 20, H_ + 20), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    def para(i): return [(10 + s + i, 10 + i), (10 + W_ - i, 10 + i), (10 + W_ - s - i, 10 + H_ - i), (10 + i, 10 + H_ - i)]
    sh = Image.new('L', im.size, 0); ImageDraw.Draw(sh).polygon(para(0), fill=255)
    shadow = fill(sh, (0, 0, 0)).filter(ImageFilter.GaussianBlur(6 * SS)); out = Image.new('RGBA', im.size, (0, 0, 0, 0)); out.alpha_composite(shadow, (0, 6 * SS))
    m0 = Image.new('L', im.size, 0); ImageDraw.Draw(m0).polygon(para(0), fill=255); out.alpha_composite(fill(m0, (10, 10, 16)))
    m1 = Image.new('L', im.size, 0); ImageDraw.Draw(m1).polygon(para(3 * SS), fill=255)
    out.alpha_composite(fill(m1, vgrad(*im.size, [(0, (250, 252, 255)), (0.45, border), (0.55, (110, 116, 134)), (1, (220, 224, 236))])))
    m2 = Image.new('L', im.size, 0); ImageDraw.Draw(m2).polygon(para(9 * SS), fill=255)
    hi = tuple(min(255, int(c * 1.45 + 30)) for c in col); lo = tuple(int(c * 0.45) for c in col)
    out.alpha_composite(fill(m2, vgrad(*im.size, [(0, hi), (0.48, col), (0.52, tuple(int(c * 0.75) for c in col)), (1, lo)])))
    # perforaciones
    dots = Image.new('L', im.size, 0); dd = ImageDraw.Draw(dots)
    for yy in range(10 + 14 * SS, 10 + H_ - 12 * SS, 7 * SS):
        for xx in range(10, 10 + W_, 7 * SS): dd.ellipse([xx, yy, xx + 2 * SS, yy + 2 * SS], fill=70)
    out.alpha_composite(fill(ImageChops.multiply(dots, m2), (0, 0, 0)))
    # brillo diagonal
    gl = Image.new('L', im.size, 0); ImageDraw.Draw(gl).polygon([(10 + W_ * 0.15, 10), (10 + W_ * 0.32, 10), (10 + W_ * 0.22, 10 + H_), (10 + W_ * 0.05, 10 + H_)], fill=60)
    out.alpha_composite(fill(ImageChops.multiply(gl, m2), (255, 255, 255)))
    # remaches
    for (bx, by) in [(10 + s + 6 * SS, 10 + 6 * SS), (10 + W_ - 9 * SS, 10 + 6 * SS), (10 + 7 * SS, 10 + H_ - 8 * SS), (10 + W_ - s - 10 * SS, 10 + H_ - 8 * SS)]:
        ImageDraw.Draw(out).ellipse([bx - 2 * SS, by - 2 * SS, bx + 2 * SS, by + 2 * SS], fill=(240, 240, 250, 255), outline=(60, 60, 70, 255))
    return out
def down(im): return im.resize((im.width // SS, im.height // SS), Image.LANCZOS)

# ------------------------------------------------------------------ logo
def logo():
    Wl, Hl = 1000, 380
    L = Image.new('RGBA', (Wl * SS, Hl * SS), (0, 0, 0, 0))
    # placa amarilla arriba: BOLIVIA
    py = plate(380, 76, (226, 170, 0), 18); L.alpha_composite(py, ((Wl // 2 - 190) * SS - 10, 0))
    tb = chrome_text('BOLIVIA', 54, GOLD, (40, 22, 0)); L.alpha_composite(tb, (Wl * SS // 2 - tb.width // 2, 38 * SS - tb.height // 2 + 4 * SS))
    # placas roja y verde
    pr = plate(470, 128, RED, 30); pg = plate(470, 128, GRN, 30)
    L.alpha_composite(pr, (20 * SS - 10, 92 * SS)); L.alpha_composite(pg, ((Wl - 490) * SS - 10, 92 * SS))
    t1 = chrome_text('LUCHA', 104, CHROME, (10, 10, 16), (90, 10, 6), 3); t2 = chrome_text('LIBRE', 104, CHROME, (10, 10, 16), (0, 50, 20), 3)
    L.alpha_composite(t1, (255 * SS - t1.width // 2, 156 * SS - t1.height // 2)); L.alpha_composite(t2, ((Wl - 255) * SS - t2.width // 2, 156 * SS - t2.height // 2))
    # barra cromada inferior
    pb = plate(600, 58, (34, 36, 48), 16); L.alpha_composite(pb, ((Wl // 2 - 300) * SS - 10, 232 * SS))
    tc = chrome_text('CAMPEONATO TRICOLOR', 34, GOLD, (20, 12, 0), font=FBC); L.alpha_composite(tc, (Wl * SS // 2 - tc.width // 2, 261 * SS - tc.height // 2 + 2 * SS))
    d = ImageDraw.Draw(L)
    for i, c in enumerate((RED, YEL, GRN)): d.rectangle([(Wl // 2 - 250 + i * 167) * SS, 300 * SS, (Wl // 2 - 250 + (i + 1) * 167) * SS - 2, 306 * SS], fill=c + (255,))
    out = down(L); bb = out.getbbox(); out = out.crop(bb)
    out.save(OUT + 'logo_big.png'); print('logo', out.size)
    return out

# ------------------------------------------------------------------ emblema VS
def vs_emblem():
    S = 360 * SS; im = Image.new('RGBA', (S, S + 120 * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = S // 2
    sh = Image.new('L', im.size, 0); ImageDraw.Draw(sh).ellipse([10 * SS, 10 * SS, S - 10 * SS, S - 10 * SS], fill=255)
    im.alpha_composite(fill(sh, (0, 0, 0)).filter(ImageFilter.GaussianBlur(10 * SS)), (0, 8 * SS))
    def disc(r, img):
        m = Image.new('L', im.size, 0); ImageDraw.Draw(m).ellipse([c - r, c - r, c + r, c + r], fill=255); im.alpha_composite(fill(m, img))
    disc(166 * SS, (10, 10, 16))
    disc(160 * SS, vgrad(*im.size, [(0, (255, 255, 255)), (0.45, (190, 196, 210)), (0.5, (90, 96, 112)), (1, (230, 234, 244))]))
    disc(140 * SS, (14, 14, 20))
    # anillo tricolor
    for i, col in enumerate((RED, YEL, GRN)):
        d.pieslice([c - 134 * SS, c - 134 * SS, c + 134 * SS, c + 134 * SS], 150 + i * 120, 270 + i * 120, fill=col + (255,))
    disc(116 * SS, vgrad(*im.size, [(0, (60, 10, 8)), (0.5, (24, 6, 6)), (1, (8, 8, 12))]))
    for a in range(0, 360, 30):   # remaches
        x = c + math.cos(math.radians(a)) * 150 * SS; y = c + math.sin(math.radians(a)) * 150 * SS
        d.ellipse([x - 4 * SS, y - 4 * SS, x + 4 * SS, y + 4 * SS], fill=(250, 250, 255, 255), outline=(50, 50, 60, 255))
    tv = chrome_text('VS', 150, GOLD, (30, 16, 0), (0, 0, 0), 2); im.alpha_composite(tv, (c - tv.width // 2, c - tv.height // 2 + 6 * SS))
    # cinta inferior
    rb = plate(420, 64, (180, 24, 20), 20); im.alpha_composite(rb, (c - rb.width // 2, S - 40 * SS))
    tt = chrome_text('¡CARA A CARA!', 38, CHROME, (10, 10, 16)); im.alpha_composite(tt, (c - tt.width // 2, S - 40 * SS + 42 * SS - tt.height // 2))
    out = down(im); out = out.crop(out.getbbox()); out.save(OUT + 'vs_emblem.png'); print('vs', out.size)

# ------------------------------------------------------------------ fondo del menú
def menu_bg():
    im = Image.open(OUT + 'estadio_title.png').convert('RGB')
    im = im.filter(ImageFilter.GaussianBlur(5))
    a = np.array(im).astype(float) * 0.42; a = a * 0.8 + np.array([12, 16, 34]) * 0.2
    yy, xx = np.mgrid[0:im.height, 0:im.width]; v = 1 - 0.55 * (((xx - 900) / 900) ** 2 + ((yy - 360) / 520) ** 2).clip(0, 1)
    a *= v[..., None]
    Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(OUT + 'menu_bg.png'); print('menu_bg')

# ------------------------------------------------------------------ portada (póster PPV en V)
def frame(ch, anim, i=0):
    nm = spr[ch]['anims'][anim][i]; im = Image.open(G + 'assets/spr/' + nm + '.png').convert('RGBA')
    k = spr[ch]['frames'][nm].get('k', 1) * 2
    return im.resize((round(im.width * k), round(im.height * k)), Image.NEAREST)
def dramatic(im, dark, rimc=(255, 240, 200), rw=3):
    """sombra profunda de frente + contraluz blanco/dorado en el borde superior/lateral"""
    a = np.array(im).astype(float); al = a[..., 3] > 0
    a[..., :3] *= dark
    m = Image.fromarray((al * 255).astype(np.uint8))
    inner = np.array(m.filter(ImageFilter.MinFilter(2 * rw + 1))) > 0
    sh = np.zeros_like(al); sh[rw * 2:] = al[:-rw * 2]   # borde que mira hacia arriba
    edge = al & ~inner
    up = al & ~np.roll(al, rw * 2, axis=0)
    for e, k in ((edge, 0.55), (up, 0.85)):
        a[e, :3] = a[e, :3] * (1 - k) + np.array(rimc) * k
    out = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    glow = Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(8))
    halo = Image.new('RGBA', im.size, rimc + (0,)); halo.putalpha(glow.point(lambda v: int(v * 0.35)))
    res = Image.new('RGBA', im.size, (0, 0, 0, 0)); res.alpha_composite(halo); res.alpha_composite(out); return res
def cover():
    rnd = random.Random(11); Wc, Hc = 1280, 720
    bg = Image.open(OUT + 'estadio_title.png').convert('RGB').filter(ImageFilter.GaussianBlur(7))
    a = np.array(bg).astype(float) * 0.3 + np.array([6, 10, 26]) * 0.5
    a[:330, 300:980] *= 0.55
    cv = Image.fromarray(a.clip(0, 255).astype(np.uint8)).convert('RGBA')
    lay = Image.new('RGBA', (Wc, Hc), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    # luces del estadio arriba
    for x in range(40, Wc, 110):
        for k in range(4): d.ellipse([x + k * 15, 20, x + k * 15 + 10, 30], fill=(255, 250, 230, 230))
        d.rectangle([x - 4, 16, x + 62, 34], outline=(70, 76, 90, 255), width=2)
    glow = lay.filter(ImageFilter.GaussianBlur(14)); cv.alpha_composite(glow); cv.alpha_composite(lay)
    # haces volumétricos cruzados
    beams = Image.new('RGBA', (Wc, Hc), (0, 0, 0, 0)); bd = ImageDraw.Draw(beams)
    for (sx, tx, col) in [(80, 820, (255, 220, 150)), (1200, 460, (255, 220, 150)), (300, 980, (180, 210, 255)), (980, 300, (180, 210, 255)), (640, 640, (255, 240, 210))]:
        bd.polygon([(sx - 14, -10), (sx + 14, -10), (tx + 120, Hc), (tx - 120, Hc)], fill=col + (34,))
    cv.alpha_composite(beams.filter(ImageFilter.GaussianBlur(10)))
    # halo central detrás del campeón
    h = Image.new('RGBA', (Wc, Hc), (0, 0, 0, 0)); ImageDraw.Draw(h).ellipse([380, 60, 900, 560], fill=(255, 214, 120, 90))
    cv.alpha_composite(h.filter(ImageFilter.GaussianBlur(60)))
    # formación en V: de atrás (afuera) hacia adelante (centro)
    rows = [  # (char, anim, cx, bottom, flip, oscuridad)
        ('dorada', 'idle', 120, 560, False, 0.42), ('canela', 'victory', 1160, 560, True, 0.42),
        ('general', 'idle', 255, 610, False, 0.5), ('diabla', 'victory', 1030, 600, True, 0.5),
        ('capataz', 'idle', 410, 680, False, 0.62), ('ingeniero', 'victory', 880, 680, True, 0.62),
    ]
    for ch, an, x, by, fl, dk in rows:
        im = dramatic(frame(ch, an), dk)
        if fl: im = im.transpose(Image.FLIP_LEFT_RIGHT)
        cv.alpha_composite(im, (round(x - im.width / 2), round(by - im.height)))
    hero = frame('condor', 'victory'); hero = hero.resize((round(hero.width * 1.25), round(hero.height * 1.25)), Image.NEAREST)
    hero = dramatic(hero, 0.92, (255, 236, 170), 4)
    cv.alpha_composite(hero, (640 - hero.width // 2, Hc + 40 - hero.height))
    # chispas de pirotecnia
    sp = Image.new('RGBA', (Wc, Hc), (0, 0, 0, 0)); sd = ImageDraw.Draw(sp)
    for cx, cy in [(200, 120), (1080, 110), (640, 40)]:
        for _ in range(70):
            ang = rnd.uniform(0, math.pi * 2); r = rnd.uniform(10, 120)
            x, y = cx + math.cos(ang) * r, cy + math.sin(ang) * r * 0.8 + r * r * 0.004
            c = rnd.choice([(255, 220, 120), (255, 160, 40), (255, 255, 230)])
            sd.line([x, y, x - math.cos(ang) * 6, y - math.sin(ang) * 6], fill=c + (230,), width=2)
    cv.alpha_composite(sp.filter(ImageFilter.GaussianBlur(1.2))); cv.alpha_composite(sp)
    # viñeta y degradé abajo para el logo
    yy, xx = np.mgrid[0:Hc, 0:Wc]; v = (((xx - 640) / 760) ** 2 + ((yy - 330) / 520) ** 2).clip(0, 1) * 200
    bottom = ((yy - 430) / 290).clip(0, 1) * 170
    vm = Image.fromarray(np.maximum(v, bottom).astype(np.uint8)); vig = Image.new('RGBA', (Wc, Hc), (0, 0, 0, 255)); vig.putalpha(vm)
    cv.alpha_composite(vig)
    cv.convert('RGB').save(OUT + 'cover.png'); print('cover')

if __name__ == '__main__':
    logo(); vs_emblem(); menu_bg(); cover()
    # vista previa: portada + logo
    c = Image.open(OUT + 'cover.png').convert('RGBA'); lg = Image.open(OUT + 'logo_big.png'); lg = lg.resize((int(lg.width * 0.78), int(lg.height * 0.78)), Image.LANCZOS)
    c.alpha_composite(lg, (640 - lg.width // 2, 400)); c.convert('RGB').save('/tmp/cover_prev.png')
