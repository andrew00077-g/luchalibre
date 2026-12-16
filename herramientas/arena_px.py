# Arenas en PIXEL ART (mismo estilo que los sprites): se dibuja a 640x360 con la MISMA cámara del juego
# y se agranda x2 sin suavizar.  Capas: <arena>_far.png (fondo), _ring.png (ring detrás de los luchadores),
# _front.png (cuerdas y postes delanteros), _title.jpg (para menús).
import sys, os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
from cam import proj, depth

S = 0.5; CW, CH = 640, 360
OUT = '/home/claude/lucha/game/assets/bg/'
FB = '/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf'
MAT = 1.2; E = 3.2; POST = 3.05; ROPES = [MAT + 0.45, MAT + 0.85, MAT + 1.25]; PTOP = MAT + 1.42
RED, YEL, GRN = (213, 43, 30), (249, 214, 0), (0, 140, 60)

def P(x, y, z): return proj(x, y, z, S)
def ppm(x, z, y=1.0): return P(x, y, z)[1] - P(x, y + 1, z)[1]
def C(c, k=1.0, a=255): return (max(0, min(255, int(c[0] * k))), max(0, min(255, int(c[1] * k))), max(0, min(255, int(c[2] * k))), a)
def mixc(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0

def font(sz): return ImageFont.truetype(FB, sz)
class Canvas:
    def __init__(s, bg=(0, 0, 0, 0)):
        s.im = Image.new('RGBA', (CW, CH), bg); s.d = ImageDraw.Draw(s.im); s.d.fontmode = '1'
    def poly(s, pts, fill, outline=None):
        s.d.polygon([(round(x), round(y)) for x, y in pts], fill=fill, outline=outline)
    def quad3(s, pts3, fill, outline=None): s.poly([P(*p) for p in pts3], fill, outline)
    def line3(s, a, b, fill, w=1): s.d.line([tuple(map(round, P(*a))), tuple(map(round, P(*b)))], fill=fill, width=w)
    def over(s, layer): s.im.alpha_composite(layer.im if isinstance(layer, Canvas) else layer)

def dither_v(w, h, cols, stops=None):
    """degradé vertical con tramado ordenado (bayer) entre varios colores"""
    n = len(cols) - 1; ys = np.linspace(0, 1, h)[:, None] * np.ones((1, w))
    t = ys * n; i = np.clip(t.astype(int), 0, n - 1); f = t - i
    th = np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w]
    pick = np.where(f > th, i + 1, i)
    pal = np.array([list(c) + [255] for c in cols], dtype=np.uint8)
    return Image.fromarray(pal[pick])

def text_img(txt, size, col, out=(10, 8, 6), stroke=1, shadow=True):
    f = font(size); bb = f.getbbox(txt, stroke_width=stroke)
    im = Image.new('RGBA', (bb[2] - bb[0] + 4, bb[3] - bb[1] + 4), (0, 0, 0, 0)); d = ImageDraw.Draw(im); d.fontmode = '1'
    if shadow: d.text((2 - bb[0] + 1, 2 - bb[1] + 1), txt, font=f, fill=C(out), stroke_width=stroke, stroke_fill=C(out))
    d.text((2 - bb[0], 2 - bb[1]), txt, font=f, fill=C(col), stroke_width=stroke, stroke_fill=C(out))
    return im

def warp_to_quad(src, quad):
    """pega una imagen plana sobre un cuadrilátero de pantalla (TL,TR,BR,BL) sin suavizar"""
    xs = [p[0] for p in quad]; ys = [p[1] for p in quad]
    x0, y0, x1, y1 = int(min(xs)), int(min(ys)), int(math.ceil(max(xs))), int(math.ceil(max(ys)))
    w, h = max(1, x1 - x0), max(1, y1 - y0)
    # transform QUAD: para cada pixel destino busca en la fuente -> necesitamos la inversa: usamos PERSPECTIVE
    dst = [(p[0] - x0, p[1] - y0) for p in quad]; srcp = [(0, 0), (src.width, 0), (src.width, src.height), (0, src.height)]
    A = []; B = []
    for (X, Y), (u, v) in zip(dst, srcp):
        A.append([X, Y, 1, 0, 0, 0, -u * X, -u * Y]); B.append(u)
        A.append([0, 0, 0, X, Y, 1, -v * X, -v * Y]); B.append(v)
    coef = np.linalg.solve(np.array(A, float), np.array(B, float))
    out = src.transform((w, h), Image.PERSPECTIVE, tuple(coef), Image.NEAREST)
    return out, (x0, y0)

# ------------------------------------------------------------------ público
SKIN = [(238, 196, 160), (214, 160, 120), (190, 136, 98), (160, 108, 74), (124, 82, 56), (226, 178, 140)]
HAIR = [(30, 22, 18), (52, 36, 26), (18, 16, 16), (84, 58, 36), (40, 30, 26)]
SHIRT = [RED, YEL, GRN, (240, 240, 236), (34, 60, 140), (200, 60, 120), (250, 120, 30), (60, 170, 220), (30, 30, 34), (120, 40, 160), (150, 30, 30), (230, 200, 60), (40, 120, 70)]

TEE = [(34, 34, 38), (34, 34, 38), (40, 40, 46), (236, 236, 232), (210, 210, 206), (60, 70, 140), (40, 120, 170), (30, 140, 120), (140, 30, 30), RED, YEL, GRN,
       (220, 110, 40), (90, 90, 96), (120, 110, 60), (150, 60, 130), (70, 100, 60)]
def person(d, cx, by, hp, rnd, light, tint, haze=0.0, hazec=(30, 20, 16)):
    """persona del público con detalle según el tamaño (hp = alto en px desde el asiento a la coronilla)"""
    if hp < 3: return
    def col(c, kk=1.0):
        c = mixc(c, tint, 0.18); c = tuple(int(v * light * kk) for v in c); c = mixc(c, hazec, haze)
        return (max(0, min(255, c[0])), max(0, min(255, c[1])), max(0, min(255, c[2])), 255)
    sk0 = rnd.choice(SKIN); sh0 = rnd.choice(TEE); hr0 = rnd.choice(HAIR)
    sk, skd = col(sk0), col(sk0, 0.72); sh, shd, shl = col(sh0), col(sh0, 0.6), col(sh0, 1.25); hr = col(hr0)
    ol = col((10, 8, 10), 0.6)
    big = hp >= 9; det = hp >= 14
    sw = max(3, round(hp * 0.56)); bh = max(2, round(hp * 0.5)); hw = max(2, round(hp * 0.33)); hh = max(3, round(hp * 0.4))
    x0 = round(cx - sw / 2); y0 = round(by - bh); cxi = round(cx)
    hx = round(cx - hw / 2); hy = y0 - hh + 1
    pose = rnd.random()
    arms = 'up2' if pose < 0.14 else 'up1' if pose < 0.28 else 'clap' if pose < 0.36 else 'down'
    ups = []
    if arms == 'up2': ups = [(-1, x0), (1, x0 + sw - 1)]
    elif arms == 'up1': ups = [rnd.choice([(-1, x0), (1, x0 + sw - 1)])]
    ah = max(3, round(hp * 0.55)); aw = 1 if hp < 16 else 2
    def arm(sx, dirx, c, w):
        tx = sx + dirx * rnd.randint(0, max(1, int(hp // 8))); ty = y0 - ah
        if big: d.line([sx, y0 + 1, tx, ty], fill=ol, width=w + 2)
        d.line([sx, y0 + 1, tx, ty], fill=c, width=w)
        r = max(1, w)
        d.rectangle([tx - r // 2, ty - r, tx + r - r // 2 - 1, ty], fill=sk)
        return tx, ty
    tops = []
    for dirx, sx in ups: tops.append(arm(sx, dirx, sh if rnd.random() < 0.5 else sk, aw))
    # torso con hombros caídos
    tor = [(x0 + 1, y0), (x0 + sw - 2, y0), (x0 + sw - 1, y0 + 2), (x0 + sw - 1, by), (x0, by), (x0, y0 + 2)]
    if big: d.polygon([(x - (1 if x <= cx else -1), y - (1 if y <= y0 + 2 else 0)) for x, y in tor], fill=ol)
    d.polygon(tor, fill=sh)
    d.polygon([(x0 + sw - max(1, sw // 4), y0 + 1), (x0 + sw - 2, y0), (x0 + sw - 1, y0 + 2), (x0 + sw - 1, by), (x0 + sw - max(1, sw // 4), by)], fill=shd)
    if big: d.line([x0 + 2, y0, x0 + sw - 3, y0], fill=shl)
    if det and rnd.random() < 0.55:
        pw, ph = max(2, sw // 3), max(2, bh // 3); px_ = round(cx - pw / 2); py_ = y0 + max(2, bh // 4)
        d.rectangle([px_, py_, px_ + pw - 1, py_ + ph - 1], fill=col(rnd.choice([(240, 240, 240), YEL, RED, (40, 40, 40), (90, 160, 220), GRN])))
    if arms == 'clap' and big: d.rectangle([cxi - 1, y0 + 2, cxi + 1, y0 + 3], fill=sk)
    if arms == 'down' and det:   # brazos a los lados
        d.line([x0, y0 + 2, x0, by], fill=shd); d.line([x0 + sw - 1, y0 + 2, x0 + sw - 1, by], fill=shd)
    # cabeza redonda
    if big: d.ellipse([hx - 1, hy - 1, hx + hw, y0 + 1], fill=ol)
    d.ellipse([hx, hy, hx + hw - 1, y0], fill=sk)
    if hw >= 4: d.chord([hx, hy, hx + hw - 1, y0], 300, 60, fill=skd)
    style = rnd.random()
    if style < 0.09 and hp >= 8:   # bombín de cholita
        d.rectangle([hx - 1, hy + 1, hx + hw, hy + 1], fill=col((58, 40, 28))); d.rectangle([hx + 1, hy - 2, hx + hw - 2, hy + 1], fill=col((78, 52, 36)))
    elif style < 0.22:             # gorra
        cc = col(rnd.choice([RED, YEL, GRN, (30, 30, 34), (240, 240, 240), (40, 80, 160)]))
        d.chord([hx, hy, hx + hw - 1, y0], 180, 360, fill=cc); d.line([hx + hw - 1, hy + hh // 2 - 1, hx + hw + max(0, hw // 4), hy + hh // 2 - 1], fill=cc)
    elif style < 0.28: pass        # calvo
    elif style < 0.40 and det:     # pelo largo
        d.chord([hx - 1, hy, hx + hw, y0 + 2], 160, 380, fill=hr); d.ellipse([hx + 1, hy + 2, hx + hw - 2, y0], fill=sk)
    else: d.chord([hx, hy, hx + hw - 1, y0 - max(1, hh // 4)], 180, 360, fill=hr)
    if det:
        ey = hy + max(2, round(hh * 0.55)); e = col((22, 14, 12))
        d.point((hx + max(1, hw // 4), ey), fill=e); d.point((hx + hw - 1 - max(1, hw // 4), ey), fill=e)
    # banderas, carteles y celulares en las manos levantadas
    if tops and hp >= 7:
        r = rnd.random(); fx, fy = tops[-1]
        if r < 0.14:
            fw = max(4, round(hp * 0.42)); fh = max(3, round(hp * 0.3)); st = fh / 3
            if big: d.rectangle([fx - 1, round(fy - fh) - 1, fx + fw + 1, fy], fill=ol)
            for i, c in enumerate((RED, YEL, GRN)): d.rectangle([fx, round(fy - fh + i * st), fx + fw, round(fy - fh + (i + 1) * st) - 1], fill=col(c, 1.1))
        elif r < 0.22 and len(tops) == 2:
            (ax, ay), (bx, byy) = tops; fh = max(3, round(hp * 0.38)); top = min(ay, byy) - fh
            d.rectangle([ax - 1, top - 1, bx + 1, min(ay, byy) + 1], fill=ol); d.rectangle([ax, top, bx, min(ay, byy)], fill=col((242, 238, 222)))
            for ln in range(1, fh - 1, 2): d.line([ax + 1, top + ln, bx - 1 - rnd.randint(0, 2), top + ln], fill=col(rnd.choice([RED, (20, 20, 20), GRN, (30, 60, 160)])))
        elif r < 0.30: d.rectangle([fx, fy - 2, fx + 1, fy], fill=(250, 250, 240, 255))

def stands(cv, T, rnd):
    """gradas con público en 3D (izquierda, derecha y fondo a los lados del escenario)"""
    seats = []
    rows = T.get('rows', 12)
    for r in range(rows):
        y = 0.15 + r * 0.62
        # laterales
        for side in (-1, 1):
            x = side * (7.4 + r * 0.95); z = -16.5
            while z < 7:
                seats.append((x + rnd.uniform(-0.15, 0.15), y + rnd.uniform(-0.05, 0.12), z + rnd.uniform(-0.1, 0.1), r, 'side')); z += rnd.uniform(0.4, 0.52)
        # fondo (a los costados del escenario)
        z = -17.0 - r * 0.95
        for xr in ((-26, -11.8), (8.8, 26)):
            x = xr[0]
            while x < xr[1]:
                seats.append((x + rnd.uniform(-0.1, 0.1), y + rnd.uniform(-0.05, 0.12), z, r, 'back')); x += rnd.uniform(0.4, 0.52)
    # escalones de las gradas (debajo del público)
    for r in range(rows - 1, -1, -1):
        y = 0.15 + r * 0.62; col = C(T['seat'], 0.55 + 0.03 * (rows - r))
        for side in (-1, 1):
            xa = side * (7.4 + r * 0.95 - 0.45); xb = side * (7.4 + (r + 1) * 0.95 - 0.45)
            cv.quad3([(xa, y, -17.2), (xa, y, 7.5), (xb, y + 0.62, 7.5), (xb, y + 0.62, -17.2)], C(T['seat'], 0.45 + 0.02 * r))
            cv.quad3([(xa, y - 0.62, -17.2), (xa, y - 0.62, 7.5), (xa, y, 7.5), (xa, y, -17.2)], C(T['seat'], 0.3 + 0.015 * r))
        z = -17.0 - r * 0.95 + 0.45
        for xr in ((-30, -11.4), (8.4, 30)):
            cv.quad3([(xr[0], y, z), (xr[1], y, z), (xr[1], y + 0.62, z - 0.95), (xr[0], y + 0.62, z - 0.95)], C(T['seat'], 0.45 + 0.02 * r))
            cv.quad3([(xr[0], y - 0.62, z), (xr[1], y - 0.62, z), (xr[1], y, z), (xr[0], y, z)], C(T['seat'], 0.3 + 0.015 * r))
    seats.sort(key=lambda s: -depth(s[0], s[1], s[2]))
    for (x, y, z, r, kind) in seats:
        sx, sy = P(x, y, z)
        if sx < -20 or sx > CW + 20 or sy < -20 or sy > CH + 30: continue
        hp = ppm(x, z, y) * rnd.uniform(1.02, 1.18)
        # luz: más clara cerca del ring y en las filas bajas
        dist = math.hypot(x, z + 2); light = T['crowdL'] * (1.18 - min(0.5, dist / 36)) * (1 - r * 0.012)
        haze = min(0.6, max(0.0, (dist - 9) / 26)) + r * 0.012
        person(cv.d, sx, sy, hp, rnd, light, T['tint'], haze, T['haze'])
    # barandas delante de las gradas
    for side in (-1, 1):
        x = side * 6.95
        cv.quad3([(x, 0.0, -17), (x, 0.9, -17), (x, 0.9, 7.5), (x, 0.0, 7.5)], C((30, 32, 42), 1, 230))
        cv.line3((x, 0.9, -17), (x, 0.9, 7.5), C((170, 176, 190)), 2)
        for i in range(0, 25):
            cv.line3((x, 0.0, -17 + i), (x, 0.9, -17 + i), C((70, 74, 86)), 1)

# ------------------------------------------------------------------ escenario y rampa
def stage(cv, T, name, place):
    # paredón detrás
    cv.quad3([(-12.2, 0, -18.3), (9.2, 0, -18.3), (9.2, 14, -18.3), (-12.2, 14, -18.3)], C(T['wall']))
    # paneles led verticales con los colores de la bandera
    for i, x in enumerate([-11.6, -10.2, 7.0, 8.4]):
        cols = [RED, YEL, GRN]
        for j in range(12):
            c = cols[(j + i) % 3]
            cv.quad3([(x, 1 + j * 0.9, -18.2), (x + 1.1, 1 + j * 0.9, -18.2), (x + 1.1, 1.8 + j * 0.9, -18.2), (x, 1.8 + j * 0.9, -18.2)], C(c, 0.55 + 0.35 * ((j * 7 + i) % 3 == 0)), C((12, 12, 16)))
    # pantalla gigante (titantron) - mismo rectángulo que usa el juego
    tl, tr, br, bl = P(-8.0, 8.9, -17.7), P(5.0, 8.9, -17.7), P(5.0, 3.7, -17.7), P(-8.0, 3.7, -17.7)
    cv.poly([(tl[0] - 4, tl[1] - 4), (tr[0] + 4, tr[1] - 4), (br[0] + 4, br[1] + 4), (bl[0] - 4, bl[1] + 4)], C((14, 14, 18)))
    cv.poly([(tl[0] - 2, tl[1] - 2), (tr[0] + 2, tr[1] - 2), (br[0] + 2, br[1] + 2), (bl[0] - 2, bl[1] + 2)], C((90, 96, 110)))
    w, h = int(tr[0] - tl[0]), int(bl[1] - tl[1])
    scr = dither_v(w, h, T['screen'])
    sd = ImageDraw.Draw(scr); sd.fontmode = '1'
    for yy in range(0, h, 2): sd.line([0, yy, w, yy], fill=(0, 0, 0, 60))   # líneas del led
    t1 = text_img('BOLIVIA LUCHA LIBRE', 22, (255, 214, 60), (60, 20, 0), 1)
    t2 = text_img(name, 16, (255, 255, 255), (20, 20, 40), 1)
    t3 = text_img(place, 9, (220, 220, 230), (10, 10, 20), 0)
    # cóndor estilizado en pixel art
    cx = w // 2; cy = int(h * 0.36)
    sd.polygon([(cx - 40, cy + 2), (cx - 12, cy - 8), (cx, cy - 2), (cx + 12, cy - 8), (cx + 40, cy + 2), (cx + 14, cy + 2), (cx, cy + 8), (cx - 14, cy + 2)], fill=(250, 250, 250, 255))
    sd.rectangle([cx - 3, cy - 12, cx + 3, cy - 5], fill=(250, 250, 250, 255))
    scr.alpha_composite(t1, (cx - t1.width // 2, int(h * 0.5)))
    scr.alpha_composite(t2, (cx - t2.width // 2, int(h * 0.5) + t1.height))
    if h > 100: scr.alpha_composite(t3, (cx - t3.width // 2, h - t3.height - 6))
    # barra tricolor inferior
    for i, c in enumerate((RED, YEL, GRN)): sd.rectangle([i * w // 3, h - 4, (i + 1) * w // 3, h], fill=C(c))
    cv.im.alpha_composite(scr, (int(tl[0]), int(tl[1])))
    # estructura (truss) alrededor
    for x in (-9.0, 6.0):
        for k in range(14):
            a = (x, k * 0.8, -17.9); b = (x + 0.6, k * 0.8 + 0.8, -17.9)
            cv.line3(a, b, C((120, 124, 136)), 1); cv.line3((x + 0.6, k * 0.8, -17.9), (x, k * 0.8 + 0.8, -17.9), C((120, 124, 136)), 1)
        cv.line3((x, 0, -17.9), (x, 12, -17.9), C((170, 176, 190)), 1); cv.line3((x + 0.6, 0, -17.9), (x + 0.6, 12, -17.9), C((170, 176, 190)), 1)
    # tarima
    cv.quad3([(-12.2, 1.0, -18.2), (9.2, 1.0, -18.2), (9.2, 1.0, -13.9), (-12.2, 1.0, -13.9)], C(T['stage']))
    cv.quad3([(-12.2, 0, -13.9), (9.2, 0, -13.9), (9.2, 1.0, -13.9), (-12.2, 1.0, -13.9)], C(T['stage'], 0.75))
    for i in range(0, 22):
        cv.line3((-12.2 + i, 0, -13.9), (-12.2 + i, 1.0, -13.9), C(T['stage'], 0.5), 1)
    cv.line3((-12.2, 1.0, -13.9), (9.2, 1.0, -13.9), C(T['stage'], 1.8), 1)
    # cañones de fuego (pirotecnia) a los lados
    for x in (-6.9, 3.9):
        cv.quad3([(x - 0.35, 1.0, -13.95), (x + 0.35, 1.0, -13.95), (x + 0.3, 1.6, -13.95), (x - 0.3, 1.6, -13.95)], C((30, 30, 36)), C((8, 8, 10)))
        a = P(x, 1.6, -13.95); cv.d.rectangle([round(a[0]) - 2, round(a[1]) - 1, round(a[0]) + 2, round(a[1])], fill=C((255, 150, 40)))
    # luces del borde de la tarima
    for i in range(44):
        x = -12 + i * 0.49; c = (RED, YEL, GRN)[i % 3]
        a = P(x, 0.92, -13.88); cv.d.rectangle([round(a[0]), round(a[1]), round(a[0]) + 1, round(a[1])], fill=C(c, 1.1))
    # puerta de entrada (túnel iluminado)
    cv.quad3([(-5.6, 1.0, -18.1), (-2.6, 1.0, -18.1), (-2.6, 3.5, -18.1), (-5.6, 3.5, -18.1)], C((10, 10, 14)))
    for i, c in enumerate((RED, YEL, GRN)):
        cv.quad3([(-5.6 + i * 1.0, 3.3, -18.08), (-4.6 + i * 1.0, 3.3, -18.08), (-4.6 + i * 1.0, 3.5, -18.08), (-5.6 + i * 1.0, 3.5, -18.08)], C(c))
    grd = dither_v(64, 64, [(10, 8, 10), mixc(T['door'], (0, 0, 0), 0.5), T['door']])
    q = [P(-5.2, 3.2, -18.05), P(-3.0, 3.2, -18.05), P(-3.0, 1.0, -18.05), P(-5.2, 1.0, -18.05)]
    im, at = warp_to_quad(grd, q); cv.im.alpha_composite(im, at)
    for k in range(9):   # tiras de la cortina
        x = -5.2 + k * 0.275; cv.line3((x, 3.2, -18.04), (x, 1.0, -18.04), C((0, 0, 0), 1, 120), 1)
    # rampa
    cv.quad3([(-5.3, 1.0, -13.9), (-2.9, 1.0, -13.9), (-2.9, 1.05, -5.0), (-5.3, 1.05, -5.0)], C((30, 30, 36)))
    cv.quad3([(-5.3, 0, -5.0), (-2.9, 0, -5.0), (-2.9, 1.05, -5.0), (-5.3, 1.05, -5.0)], C((20, 20, 26)))
    cv.quad3([(-5.0, 1.02, -13.9), (-3.2, 1.02, -13.9), (-3.2, 1.07, -5.0), (-5.0, 1.07, -5.0)], C(T['carpet']))
    for i in range(30):
        z = -13.8 + i * 0.3
        for x, c in ((-5.25, (RED, YEL, GRN)[i % 3]), (-2.95, (RED, YEL, GRN)[(i + 1) % 3])):
            a = P(x, 1.06, z); cv.d.point((round(a[0]), round(a[1])), fill=C(c, 1.1))
    cv.quad3([(-5.3, 0, -13.9), (-5.3, 1.0, -13.9), (-5.3, 1.05, -5.0), (-5.3, 0, -5.0)], C((24, 24, 30)))

def floor(cv, T):
    cv.quad3([(-40, 0, -18), (40, 0, -18), (40, 0, 12), (-40, 0, 12)], C(T['floor']))
    # colchonetas alrededor del ring
    cv.quad3([(-6.6, 0.01, -6.0), (6.6, 0.01, -6.0), (6.6, 0.01, 8), (-6.6, 0.01, 8)], C(T['mats']))
    for i in range(-6, 7, 2):
        cv.line3((i, 0.01, -6), (i, 0.01, 8), C(T['mats'], 0.8), 1)
    lay = Canvas()
    for rr, a in ((8.5, 22), (6.5, 22), (4.8, 26)):
        lay.poly([P(math.cos(t) * rr, 0.02, math.sin(t) * rr * 0.9) for t in np.linspace(0, 2 * math.pi, 48)], C(T['tint'], 1, a))
    cv.over(lay)
    # vallas (barricadas) atrás y a los costados
    def barricade(a, b, gaps=()):
        n = int(math.hypot(b[0] - a[0], b[2] - a[2]) / 0.5)
        cv.quad3([a, b, (b[0], 1.1, b[2]), (a[0], 1.1, a[2])], C((26, 30, 40), 1, 200))
        cv.line3((a[0], 1.1, a[2]), (b[0], 1.1, b[2]), C((180, 186, 200)), 1)
        cv.line3((a[0], 0.55, a[2]), (b[0], 0.55, b[2]), C((110, 116, 130)), 1)
        for i in range(n + 1):
            t = i / n; x = a[0] + (b[0] - a[0]) * t; z = a[2] + (b[2] - a[2]) * t
            cv.line3((x, 0, z), (x, 1.1, z), C((140, 146, 160)), 1)
    barricade((-6.6, 0, -6.0), (-5.4, 0, -6.0)); barricade((-2.8, 0, -6.0), (6.6, 0, -6.0))
    barricade((-6.6, 0, -6.0), (-6.6, 0, 8)); barricade((6.6, 0, -6.0), (6.6, 0, 8))
    # mesa del cronometrista con campana (atrás a la derecha)
    cv.quad3([(3.6, 0.0, -5.2), (5.6, 0.0, -5.2), (5.6, 0.85, -5.2), (3.6, 0.85, -5.2)], C((22, 24, 34)))
    cv.quad3([(3.6, 0.85, -5.6), (5.6, 0.85, -5.6), (5.6, 0.85, -5.2), (3.6, 0.85, -5.2)], C((60, 64, 80)))
    for i, c in enumerate((RED, YEL, GRN)):
        cv.quad3([(3.6 + i * 0.66, 0.55, -5.19), (4.26 + i * 0.66, 0.55, -5.19), (4.26 + i * 0.66, 0.7, -5.19), (3.6 + i * 0.66, 0.7, -5.19)], C(c))
    b = P(4.2, 0.95, -5.4); cv.d.ellipse([round(b[0]) - 2, round(b[1]) - 2, round(b[0]) + 2, round(b[1]) + 1], fill=C((240, 200, 60)), outline=C((90, 60, 10)))

def beams(cv, T, rnd):
    """haces de luz de los reflectores (planos, semitransparentes, estilo pixel)"""
    lay = Canvas()
    for i, (sx, col) in enumerate(zip([60, 170, 470, 580], T['beams'])):
        tx = 320 + (sx - 320) * 0.25 + rnd.uniform(-20, 20)
        lay.poly([(sx - 4, 0), (sx + 4, 0), (tx + 46, 300), (tx - 46, 300)], C(col, 1, 26))
        lay.poly([(sx - 2, 0), (sx + 2, 0), (tx + 20, 300), (tx - 20, 300)], C(col, 1, 22))
    cv.over(lay)

def roof(cv, T, rnd, arena):
    if arena == 'chacaltaya':
        sky = dither_v(CW, 200, [(6, 8, 24), (14, 20, 56), (34, 40, 96), (70, 60, 120)])
        cv.im.alpha_composite(sky, (0, 0))
        for _ in range(260):
            x, y = rnd.randrange(CW), rnd.randrange(180); b = rnd.choice([120, 170, 230, 255])
            cv.d.point((x, y), fill=(b, b, min(255, b + 20), 255))
            if b == 255 and rnd.random() < 0.3: cv.d.point((x + 1, y), fill=(160, 160, 200, 255)); cv.d.point((x - 1, y), fill=(160, 160, 200, 255)); cv.d.point((x, y - 1), fill=(160, 160, 200, 255)); cv.d.point((x, y + 1), fill=(160, 160, 200, 255))
        cv.d.ellipse([520, 24, 546, 50], fill=(236, 236, 214, 255)); cv.d.ellipse([528, 22, 552, 46], fill=(14, 20, 56, 255))
        # cordillera nevada
        pts = [(0, 150)]; x = 0
        while x < CW: x += rnd.randint(18, 50); pts.append((x, rnd.randint(70, 140)))
        pts += [(CW, 200), (0, 200)]
        cv.poly(pts, C((44, 52, 86)))
        for i in range(1, len(pts) - 3):
            (x1, y1), (x2, y2) = pts[i], pts[i + 1]
            if y1 < 110: cv.poly([(x1, y1), (x1 + (x2 - x1) * 0.35, y1 + 14), (x1 - 8, y1 + 12)], C((220, 228, 245)))
    elif arena == 'mina':
        bg = dither_v(CW, 220, [(18, 10, 6), (40, 24, 14), (66, 40, 22), (40, 26, 16)])
        cv.im.alpha_composite(bg, (0, 0))
        for _ in range(140):   # rocas
            x, y, r = rnd.randrange(CW), rnd.randrange(200), rnd.randint(4, 14)
            cv.d.ellipse([x - r, y - r // 2, x + r, y + r // 2], fill=C((80, 52, 30), rnd.uniform(0.6, 1.1)))
            cv.d.arc([x - r, y - r // 2, x + r, y + r // 2], 200, 340, fill=C((130, 92, 54)))
        # vigas de madera de la mina
        for x in range(10, CW, 106):
            cv.d.rectangle([x, 0, x + 9, 220], fill=C((92, 58, 28))); cv.d.rectangle([x + 7, 0, x + 9, 220], fill=C((60, 36, 18))); cv.d.rectangle([x, 0, x + 1, 220], fill=C((130, 86, 44)))
        cv.d.rectangle([0, 14, CW, 24], fill=C((92, 58, 28))); cv.d.rectangle([0, 22, CW, 24], fill=C((56, 34, 16))); cv.d.rectangle([0, 14, CW, 15], fill=C((132, 88, 46)))
        for x in range(54, CW, 106):   # faroles
            cv.d.line([x, 24, x, 40], fill=C((30, 20, 10))); cv.d.rectangle([x - 3, 40, x + 3, 48], fill=C((60, 40, 20))); cv.d.rectangle([x - 2, 41, x + 2, 47], fill=(255, 200, 90, 255))
            glow = Canvas(); glow.d.ellipse([x - 16, 28, x + 16, 60], fill=(255, 170, 60, 40)); cv.over(glow)
    else:  # estadio
        bg = dither_v(CW, 220, [(8, 10, 20), (20, 24, 44), (40, 44, 70), (30, 32, 50)])
        cv.im.alpha_composite(bg, (0, 0))
    # truss de luces arriba (todas las arenas)
    y = 8 if arena != 'mina' else 30
    cv.d.rectangle([0, y, CW, y + 6], fill=C((40, 42, 50))); cv.d.line([0, y, CW, y], fill=C((150, 156, 170))); cv.d.line([0, y + 6, CW, y + 6], fill=C((90, 94, 104)))
    for x in range(0, CW, 8): cv.d.line([x, y, x + 8, y + 6], fill=C((110, 114, 126)))
    for x in range(20, CW, 40):
        cv.d.rectangle([x - 4, y + 7, x + 4, y + 15], fill=C((24, 24, 28))); cv.d.rectangle([x - 3, y + 13, x + 3, y + 15], fill=(255, 250, 220, 255))

def ring(cv):
    # faldón (frente del ring)
    fl, fr = P(-E, MAT, E), P(E, MAT, E); bl, br = P(-E, 0, E), P(E, 0, E)
    cv.quad3([(-E, 0, E), (E, 0, E), (E, MAT, E), (-E, MAT, E)], C((16, 16, 24)))
    # banda tricolor arriba del faldón
    for i, c in enumerate((RED, YEL, GRN)):
        cv.quad3([(-E, MAT - 0.06 - i * 0.06, E), (E, MAT - 0.06 - i * 0.06, E), (E, MAT - i * 0.06, E), (-E, MAT - i * 0.06, E)], C(c))
    t = text_img('BOLIVIA LUCHA LIBRE', 30, (250, 204, 40), (70, 30, 0), 1)
    sub = text_img('★ CAMPEONATO TRICOLOR ★', 16, (230, 230, 240), (10, 10, 20), 1)
    pan = Image.new('RGBA', (max(t.width, sub.width) + 40, t.height + sub.height + 16), (0, 0, 0, 0))
    pan.alpha_composite(t, ((pan.width - t.width) // 2, 4)); pan.alpha_composite(sub, ((pan.width - sub.width) // 2, t.height + 8))
    q = [P(-2.4, MAT - 0.25, E + 0.001), P(2.4, MAT - 0.25, E + 0.001), P(2.4, 0.05, E + 0.001), P(-2.4, 0.05, E + 0.001)]
    im, at = warp_to_quad(pan, q); cv.im.alpha_composite(im, at)
    # lona
    mat = [(-E, MAT, -E), (E, MAT, -E), (E, MAT, E), (-E, MAT, E)]
    cv.quad3(mat, C((40, 44, 60)))   # borde (delantal)
    inner = [(-POST, MAT, -POST), (POST, MAT, -POST), (POST, MAT, POST), (-POST, MAT, POST)]
    q = [P(*p) for p in inner]
    w = int(q[1][0] - q[0][0]) + 2; h = int(q[3][1] - q[0][1]) + 2
    can = dither_v(700, 520, [(150, 168, 190), (176, 194, 214), (196, 212, 228), (186, 202, 220)])
    cd = ImageDraw.Draw(can); cd.fontmode = '1'
    rnd = random.Random(3)
    for _ in range(260): x, y = rnd.randrange(700), rnd.randrange(520); cd.point((x, y), fill=(170, 188, 208, 255))
    for x in range(0, 700, 70): cd.line([x, 0, x, 520], fill=(166, 184, 206, 255))
    for y in range(0, 520, 4):        # trama de la lona
        for x in range((y // 4) % 2 * 2, 700, 4): cd.point((x, y), fill=(182, 198, 218, 255))
    # pliegues de tensión que salen de las esquinas
    for (x0, y0, dx, dy) in ((0, 0, 1, 1), (700, 0, -1, 1), (0, 520, 1, -1), (700, 520, -1, -1)):
        for k in range(5):
            cd.line([x0, y0 + dy * k * 9, x0 + dx * (120 - k * 14), y0 + dy * (60 + k * 6)], fill=(158, 176, 198, 255))
    # logo central
    cx, cy, R = 350, 260, 150
    cd.ellipse([cx - R, cy - R, cx + R, cy + R], fill=(28, 28, 40, 255))
    cd.pieslice([cx - R, cy - R, cx + R, cy + R], 150, 270, fill=RED + (255,)); cd.pieslice([cx - R, cy - R, cx + R, cy + R], 270, 30, fill=YEL + (255,)); cd.pieslice([cx - R, cy - R, cx + R, cy + R], 30, 150, fill=GRN + (255,))
    cd.ellipse([cx - R + 16, cy - R + 16, cx + R - 16, cy + R - 16], fill=(28, 28, 40, 255))
    lt = text_img('LUCHA LIBRE', 40, (250, 204, 40), (10, 10, 10), 2, False)
    can.alpha_composite(lt, (cx - lt.width // 2, cy - lt.height // 2 + 34))
    # oclusión ambiental: bordes de la lona (bajo las cuerdas) y alrededor de los esquineros
    ao = Image.new('RGBA', can.size, (0, 0, 0, 0)); ad = ImageDraw.Draw(ao)
    for i, al_ in enumerate((70, 48, 30, 16)):
        m = i * 10; ad.rectangle([m, m, 699 - m, 519 - m], outline=(20, 26, 44, al_), width=10)
    for (cx_, cy_) in ((0, 0), (700, 0), (0, 520), (700, 520)):
        for r_, al_ in ((90, 26), (60, 30), (34, 40)): ad.ellipse([cx_ - r_, cy_ - r_, cx_ + r_, cy_ + r_], fill=(16, 20, 36, al_))
    can.alpha_composite(ao)
    im, at = warp_to_quad(can, q); cv.im.alpha_composite(im, at)
    # sombra suave del borde
    cv.quad3([(-POST, MAT, POST - 0.1), (POST, MAT, POST - 0.1), (POST, MAT, POST), (-POST, MAT, POST)], C((140, 156, 178)))
    # postes traseros + cuerdas traseras y laterales
    for x in (-POST, POST): post(cv, x, -POST, MAT)
    # escalera de metal (lado derecho)
    for i in range(3):
        y0 = i * 0.4; x0 = 3.3 + (2 - i) * 0.35
        cv.quad3([(x0, y0 + 0.4, -1.2), (4.4, y0 + 0.4, -1.2), (4.4, y0 + 0.4, -0.2), (x0, y0 + 0.4, -0.2)], C((150, 156, 170)))
        cv.quad3([(x0, y0, -0.2), (4.4, y0, -0.2), (4.4, y0 + 0.4, -0.2), (x0, y0 + 0.4, -0.2)], C((96, 102, 116)))
        cv.line3((x0, y0 + 0.4, -0.2), (4.4, y0 + 0.4, -0.2), C((210, 214, 224)), 1)

def post(cv, x, z, y0=0.0):
    a, b = P(x, y0, z), P(x, PTOP, z)
    w = max(2, round(ppm(x, z) * 0.13))
    cv.d.rectangle([round(a[0] - w / 2) - 1, round(b[1]) - 1, round(a[0] + w / 2), round(a[1])], fill=C((10, 10, 14)))
    cv.d.rectangle([round(a[0] - w / 2), round(b[1]), round(a[0] + w / 2) - 1, round(a[1])], fill=C((70, 74, 86)))
    cv.d.line([round(a[0] - w / 2) + 1, round(b[1]), round(a[0] - w / 2) + 1, round(a[1])], fill=C((170, 176, 192)))
    # protectores (esquineros) acolchados en cada cuerda
    pw = max(4, round(ppm(x, z) * 0.26)); ph = max(4, round(ppm(x, z) * 0.24))
    for y, c in zip(ROPES[::-1], (RED, YEL, GRN)):
        p = P(x, y, z); x0, y0 = round(p[0] - pw / 2), round(p[1] - ph / 2)
        cv.d.rounded_rectangle([x0 - 1, y0 - 1, x0 + pw, y0 + ph], radius=2, fill=C((8, 8, 12)))
        cv.d.rounded_rectangle([x0, y0, x0 + pw - 1, y0 + ph - 1], radius=2, fill=C(c))
        cv.d.line([x0 + 1, y0 + 1, x0 + pw - 3, y0 + 1], fill=C(c, 1.45))
        cv.d.rectangle([x0 + pw - max(1, pw // 4), y0 + 1, x0 + pw - 2, y0 + ph - 2], fill=C(c, 0.7))
        cv.d.line([x0 + 1, y0 + ph - 2, x0 + pw - 2, y0 + ph - 2], fill=C(c, 0.55))
        if pw >= 7: cv.d.line([x0 + pw // 2, y0 + 2, x0 + pw // 2, y0 + ph - 3], fill=C(c, 0.8))
    t = P(x, PTOP + 0.05, z); cv.d.ellipse([round(t[0]) - 2, round(t[1]) - 2, round(t[0]) + 2, round(t[1]) + 1], fill=C((200, 204, 214)), outline=C((10, 10, 14)))

def rope(cv, a, b, c, w):
    pa, pb = P(*a), P(*b)
    cv.d.line([round(pa[0]), round(pa[1]) + 1, round(pb[0]), round(pb[1]) + 1], fill=C((10, 10, 14)), width=w)
    cv.d.line([round(pa[0]), round(pa[1]), round(pb[0]), round(pb[1])], fill=C(c), width=w)
    if w > 1: cv.d.line([round(pa[0]), round(pa[1]) - 1, round(pb[0]), round(pb[1]) - 1], fill=C(c, 1.4))

def front(cv):
    for x in (-POST, POST): post(cv, x, POST)

THEMES = {
  'mina': dict(name='SOCAVÓN SLAM', place='COLISEO MINERO · CERRO RICO DE POTOSÍ', floor=(34, 24, 18), mats=(58, 44, 36), seat=(96, 70, 50), wall=(26, 18, 14), stage=(46, 34, 28),
               screen=[(80, 20, 10), (140, 50, 14), (60, 16, 10)], door=(255, 170, 70), carpet=(170, 30, 24), crowdL=0.92, tint=(255, 170, 90), rows=8, haze=(70, 40, 22),
               beams=[(255, 180, 80), (255, 220, 120), (255, 220, 120), (255, 180, 80)]),
  'chacaltaya': dict(name='NOCHE EN LA CUMBRE', place='CHACALTAYA · 5.300 M', floor=(22, 26, 40), mats=(36, 44, 70), seat=(60, 66, 96), wall=(16, 18, 32), stage=(30, 34, 54),
               screen=[(16, 24, 70), (40, 70, 150), (14, 20, 60)], door=(120, 200, 255), carpet=(40, 70, 170), crowdL=0.85, tint=(140, 170, 255), rows=6, haze=(24, 30, 64),
               beams=[(130, 180, 255), (200, 220, 255), (200, 220, 255), (130, 180, 255)]),
  'estadio': dict(name='GRAN FINAL', place='ESTADIO HERNANDO SILES · LA PAZ', floor=(26, 28, 34), mats=(30, 50, 110), seat=(70, 74, 90), wall=(18, 18, 26), stage=(34, 36, 46),
               screen=[(70, 10, 10), (160, 30, 20), (60, 8, 8)], door=(255, 230, 140), carpet=(190, 26, 26), crowdL=1.05, tint=(255, 240, 210), rows=16, haze=(50, 44, 52),
               beams=[(255, 240, 200), (255, 220, 120), (255, 220, 120), (255, 240, 200)]),
}

def build(arena):
    T = THEMES[arena]; rnd = random.Random(hash(arena) & 0xffff)
    far = Canvas((0, 0, 0, 255))
    roof(far, T, rnd, arena)
    floor(far, T)
    stands(far, T, rnd)
    stage(far, T, T['name'], T['place'])
    beams(far, T, rnd)
    rg = Canvas(); ring(rg)
    fr = Canvas(); front(fr)
    up = lambda im: im.resize((CW * 2, CH * 2), Image.NEAREST)
    up(far.im).convert('RGB').save(OUT + f'{arena}_far.png')
    up(rg.im).save(OUT + f'{arena}_ring.png'); up(fr.im).save(OUT + f'{arena}_front.png')
    comp = far.im.copy(); comp.alpha_composite(rg.im); comp.alpha_composite(fr.im)
    up(comp).convert('RGB').save(OUT + f'{arena}_title.png')
    up(comp).convert('RGB').save(f'/tmp/arena_{arena}.png')
    print('ok', arena)

if __name__ == '__main__':
    for a in (sys.argv[1:] or THEMES): build(a)
