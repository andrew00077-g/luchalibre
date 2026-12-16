# Viñetas de cómic para las provocaciones (lo que se están diciendo) + pistola de bengalas
import math, os, random
from PIL import Image, ImageDraw, ImageFilter
OUT = '/home/claude/lucha/game/assets/props/'
K = (12, 12, 16, 255)
def canvas(w=220, h=220): im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
def ol_ellipse(d, box, fill, w=5):
    x0, y0, x1, y1 = box; d.ellipse([x0 - w, y0 - w, x1 + w, y1 + w], fill=K); d.ellipse(box, fill=fill)
def ol_poly(d, pts, fill, w=5):
    d.line(pts + [pts[0]], fill=K, width=w * 2, joint='curve'); d.polygon(pts, fill=fill)
def save(im, name): im.save(OUT + name + '.png'); print(name, im.size)

# --- pajarito (pollito con alitas cortas y cara de susto)
im, d = canvas()
ol_ellipse(d, [50, 70, 170, 190], (250, 214, 60, 255))
ol_ellipse(d, [70, 30, 150, 110], (250, 214, 60, 255))
ol_poly(d, [(148, 68), (190, 78), (148, 88)], (240, 130, 30, 255), 3)
ol_ellipse(d, [112, 52, 128, 70], (255, 255, 255, 255), 3); d.ellipse([118, 58, 125, 66], fill=K)
ol_poly(d, [(60, 120), (28, 140), (64, 150)], (236, 190, 40, 255), 3)
for x in (95, 125): d.line([(x, 190), (x - 6, 210)], fill=(240, 130, 30, 255), width=6); d.line([(x - 6, 210), (x - 18, 212)], fill=(240, 130, 30, 255), width=5); d.line([(x - 6, 210), (x + 4, 214)], fill=(240, 130, 30, 255), width=5)
for i in range(3): d.line([(100 + i * 10, 30), (96 + i * 12, 12)], fill=K, width=4)
for (x, y) in [(176, 40), (186, 58)]: d.line([(x, y), (x + 14, y - 6)], fill=K, width=4)
save(im, 'ico_pajarito')

# --- barrilito (barril pequeño y abollado)
im, d = canvas()
ol_poly(d, [(62, 50), (158, 50), (166, 190), (54, 190)], (196, 86, 30, 255))
d.rectangle([62, 50, 80, 188], fill=(150, 58, 20, 255)); d.rectangle([140, 50, 158, 188], fill=(120, 44, 16, 255))
for y in (95, 145): d.line([(56, y), (164, y)], fill=K, width=8)
ol_ellipse(d, [62, 38, 158, 62], (170, 70, 26, 255), 4)
d.line([(100, 120), (115, 112), (108, 132)], fill=K, width=4)
save(im, 'ico_barrilito')

# --- antenita (radio diminuta con antena larga y doblada)
im, d = canvas()
d.line([(140, 92), (150, 20), (178, 10)], fill=K, width=8); d.ellipse([170, 2, 188, 20], fill=(220, 40, 40, 255), outline=K, width=3)
ol_poly(d, [(80, 90), (160, 90), (160, 200), (80, 200)], (240, 196, 30, 255))
d.rectangle([94, 104, 146, 136], fill=(40, 40, 40, 255)); d.rectangle([100, 110, 120, 120], fill=(120, 230, 120, 255))
for y in (152, 166, 180): d.line([(96, y), (144, y)], fill=(150, 110, 10, 255), width=4)
for r in (30, 50): d.arc([180 - r, 10 - r, 180 + r, 10 + r], 200, 340, fill=K, width=4)
save(im, 'ico_antenita')

# --- silbatito
im, d = canvas()
ol_poly(d, [(40, 100), (150, 100), (150, 70), (178, 70), (178, 112), (150, 112)], (190, 196, 206, 255))
ol_ellipse(d, [40, 90, 120, 170], (190, 196, 206, 255))
d.ellipse([66, 112, 94, 140], fill=K); d.line([(60, 100), (100, 98)], fill=(250, 250, 255, 255), width=5)
d.line([(40, 130), (10, 190)], fill=(200, 40, 40, 255), width=6)
for i, a in enumerate((-30, -10, 10)): d.line([(186, 90), (186 + 30 * math.cos(math.radians(a)), 90 + 30 * math.sin(math.radians(a)))], fill=K, width=4)
save(im, 'ico_silbatito')

# --- alas (el cóndor vuela alto)
im, d = canvas(260, 200)
for s in (-1, 1):
    pts = [(130, 110)] + [(130 + s * (20 + i * 22), 110 - 70 * math.sin(i / 5 * math.pi * 0.9) + i * 4) for i in range(6)] + [(130 + s * 100, 150), (130 + s * 40, 130)]
    ol_poly(d, pts, (30, 30, 36, 255), 4)
    for i in range(4): d.line([(130 + s * (40 + i * 20), 120 - i * 6), (130 + s * (52 + i * 22), 150 - i * 2)], fill=(240, 240, 240, 255), width=4)
ol_ellipse(d, [112, 70, 148, 108], (240, 240, 240, 255), 4)
for i, c in enumerate([(213, 43, 30, 255), (249, 227, 0, 255), (0, 121, 52, 255)]): d.rectangle([110, 150 + i * 12, 150, 162 + i * 12], fill=c)
save(im, 'ico_alas')

# --- casco y picota (mina)
im, d = canvas()
d.line([(40, 190), (170, 60)], fill=K, width=16); d.line([(40, 190), (170, 60)], fill=(140, 92, 50, 255), width=8)
ol_poly(d, [(130, 40), (200, 70), (190, 84), (150, 66), (126, 96), (112, 86)], (150, 156, 168, 255), 3)
ol_ellipse(d, [40, 70, 160, 170], (240, 196, 30, 255))
d.rectangle([28, 118, 172, 136], fill=K); d.rectangle([32, 121, 168, 133], fill=(230, 180, 20, 255))
d.ellipse([86, 84, 112, 108], fill=(255, 250, 200, 255), outline=K, width=4)
save(im, 'ico_mina')

# --- ondas de interferencia
im, d = canvas()
for i, r in enumerate((30, 55, 80, 105)):
    d.arc([110 - r, 110 - r, 110 + r, 110 + r], -60, 60, fill=K, width=12); d.arc([110 - r, 110 - r, 110 + r, 110 + r], -60, 60, fill=(125, 249, 255, 255), width=6)
d.line([(40, 60), (70, 100), (50, 110), (80, 160)], fill=K, width=12); d.line([(40, 60), (70, 100), (50, 110), (80, 160)], fill=(255, 240, 80, 255), width=6)
save(im, 'ico_ondas')

# --- esposas
im, d = canvas(240, 200)
for cx in (70, 170):
    d.ellipse([cx - 45, 70, cx + 45, 160], fill=K); d.ellipse([cx - 33, 82, cx + 33, 148], fill=(0, 0, 0, 0))
    d.ellipse([cx - 40, 75, cx + 40, 155], outline=(190, 196, 206, 255), width=7)
d.line([(110, 100), (130, 100)], fill=K, width=12); d.line([(110, 100), (130, 100)], fill=(190, 196, 206, 255), width=6)
save(im, 'ico_esposas')

# --- pistola de bengalas (juguete naranja), apunta a la derecha, agarre a la izquierda abajo
im = Image.new('RGBA', (70, 40), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
ol_poly(d, [(8, 6), (64, 6), (64, 18), (30, 18), (26, 36), (12, 36), (14, 18), (8, 18)], (240, 120, 30, 255), 2)
d.rectangle([52, 8, 62, 16], fill=(250, 170, 60, 255)); d.line([(20, 20), (28, 26)], fill=K, width=2)
im.save(OUT + 'flaregun.png'); print('flaregun')
