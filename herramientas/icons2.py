# Iconos de cómic para las provocaciones (apodos y frases)
import math
from PIL import Image, ImageDraw
OUT = '/home/claude/lucha/game/assets/props/'
K = (12, 12, 16, 255)
def cv(w=220, h=220): im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
def E(d, b, fill, w=5): x0, y0, x1, y1 = b; d.ellipse([x0 - w, y0 - w, x1 + w, y1 + w], fill=K); d.ellipse(b, fill=fill)
def Pg(d, pts, fill, w=5): d.line(pts + [pts[0]], fill=K, width=w * 2, joint='curve'); d.polygon(pts, fill=fill)
def R(d, b, fill, r=10, w=5): x0, y0, x1, y1 = b; d.rounded_rectangle([x0 - w, y0 - w, x1 + w, y1 + w], r + w, fill=K); d.rounded_rectangle(b, r, fill=fill)
def save(im, n): im.save(OUT + n + '.png'); print(n)
# pajarito
im, d = cv(); E(d, [50, 70, 170, 190], (250, 214, 60, 255)); E(d, [70, 30, 150, 110], (250, 214, 60, 255))
Pg(d, [(148, 68), (190, 78), (148, 88)], (240, 130, 30, 255), 3); E(d, [112, 52, 128, 70], (255, 255, 255, 255), 3); d.ellipse([118, 58, 125, 66], fill=K)
Pg(d, [(60, 120), (28, 140), (64, 150)], (236, 190, 40, 255), 3)
for x in (95, 125): d.line([(x, 190), (x - 6, 210)], fill=(240, 130, 30, 255), width=6)
save(im, 'ico_pajarito')
# barbita: barba + lentes
im, d = cv(); E(d, [55, 40, 165, 175], (236, 184, 140, 255))
Pg(d, [(52, 110), (168, 110), (160, 170), (128, 200), (92, 200), (60, 170)], (110, 80, 60, 255), 4)
d.rectangle([90, 140, 130, 150], fill=(200, 120, 110, 255))
for x in (78, 122): E(d, [x, 88, x + 32, 116], (210, 235, 255, 255), 4)
d.line([(110, 100), (122, 100)], fill=K, width=5); Pg(d, [(55, 70), (165, 70), (150, 35), (70, 35)], (110, 80, 60, 255), 4)
save(im, 'ico_barbita')
# corbata
im, d = cv(); Pg(d, [(95, 20), (125, 20), (132, 40), (110, 52), (88, 40)], (30, 60, 140, 255)); Pg(d, [(100, 52), (120, 52), (140, 170), (110, 205), (80, 170)], (40, 80, 170, 255))
for y in (80, 115, 150): d.line([(92, y + 10), (128, y - 10)], fill=(240, 200, 60, 255), width=6)
save(im, 'ico_corbata')
# silbato
im, d = cv(); Pg(d, [(40, 100), (150, 100), (150, 70), (178, 70), (178, 112), (150, 112)], (190, 196, 206, 255)); E(d, [40, 90, 120, 170], (190, 196, 206, 255)); d.ellipse([66, 112, 94, 140], fill=K)
d.line([(40, 130), (10, 190)], fill=(200, 40, 40, 255), width=6)
save(im, 'ico_silbatito')
# pollera
im, d = cv(); cols = [(240, 100, 30, 255), (220, 80, 20, 255)]
Pg(d, [(80, 40), (140, 40), (200, 190), (20, 190)], cols[0])
for i, y in enumerate((80, 120, 160)): d.line([(80 - (y - 40) * 0.4, y), (140 + (y - 40) * 0.4, y)], fill=(160, 50, 10, 255), width=5)
d.rectangle([76, 30, 144, 46], fill=(90, 150, 210, 255), outline=K, width=4)
save(im, 'ico_pollera')
# máscara de diablada
im, d = cv(); Pg(d, [(60, 70), (40, 10), (90, 55)], (230, 40, 30, 255)); Pg(d, [(160, 70), (180, 10), (130, 55)], (230, 40, 30, 255))
E(d, [50, 50, 170, 200], (220, 30, 30, 255)); Pg(d, [(70, 100), (105, 90), (105, 120), (70, 125)], (250, 210, 40, 255), 3); Pg(d, [(150, 100), (115, 90), (115, 120), (150, 125)], (250, 210, 40, 255), 3)
d.ellipse([82, 102, 96, 116], fill=K); d.ellipse([124, 102, 138, 116], fill=K); d.arc([80, 140, 140, 185], 10, 170, fill=K, width=6)
for x in (95, 108, 121): Pg(d, [(x, 160), (x + 8, 160), (x + 4, 172)], (255, 255, 255, 255), 2)
save(im, 'ico_mascara')
# sombrero (bombín)
im, d = cv(); E(d, [20, 140, 200, 180], (90, 60, 40, 255)); E(d, [55, 50, 165, 160], (110, 75, 50, 255)); d.rectangle([58, 120, 162, 138], fill=(50, 30, 20, 255))
save(im, 'ico_sombrero')
# trenzas
im, d = cv()
for x in (70, 150):
    for i in range(6): E(d, [x - 16, 20 + i * 28, x + 16, 52 + i * 28], (60, 36, 24, 255), 3)
    d.line([(x, 200), (x - 8, 215)], fill=(230, 40, 40, 255), width=6); d.line([(x, 200), (x + 8, 215)], fill=(240, 200, 40, 255), width=6)
save(im, 'ico_trenzas')
# bandera de Bolivia
im, d = cv(240, 200); d.rectangle([20, 10, 30, 195], fill=(80, 50, 30, 255), outline=K, width=3)
for i, c in enumerate([(213, 43, 30, 255), (249, 227, 0, 255), (0, 121, 52, 255)]):
    pts = [(30 + j * 10, 20 + i * 45 + math.sin(j / 2) * 8) for j in range(20)] + [(30 + j * 10, 65 + i * 45 + math.sin(j / 2) * 8) for j in range(19, -1, -1)]
    d.polygon(pts, fill=c)
d.line([(30, 20), (220, 20)], fill=K, width=0)
save(im, 'ico_bandera')
# trofeo
im, d = cv(); Pg(d, [(60, 30), (160, 30), (150, 100), (110, 125), (70, 100)], (245, 200, 50, 255))
d.arc([25, 35, 75, 95], 90, 270, fill=K, width=8); d.arc([145, 35, 195, 95], 270, 90, fill=K, width=8)
R(d, [95, 125, 125, 160], (220, 170, 40, 255), 4, 4); R(d, [65, 160, 155, 190], (120, 80, 40, 255), 6, 4)
save(im, 'ico_trofeo')
# avión (rumbo a USA)
im, d = cv(240, 200); Pg(d, [(20, 110), (200, 80), (225, 92), (205, 110), (30, 125)], (230, 235, 245, 255))
Pg(d, [(100, 100), (150, 30), (170, 34), (135, 100)], (200, 205, 220, 255)); Pg(d, [(100, 118), (150, 180), (170, 176), (135, 112)], (200, 205, 220, 255))
Pg(d, [(25, 112), (10, 70), (30, 72), (50, 108)], (200, 40, 40, 255), 3)
for x in (80, 100, 120, 140, 160): d.ellipse([x, 98, x + 8, 106], fill=(80, 140, 220, 255))
save(im, 'ico_avion')
# placa policial
im, d = cv(); pts = [(110 + 85 * math.cos(a) * (1 if i % 2 == 0 else 0.62), 110 + 85 * math.sin(a) * (1 if i % 2 == 0 else 0.62)) for i, a in enumerate([j * math.pi / 6 - math.pi / 2 for j in range(12)])]
Pg(d, pts, (230, 190, 60, 255)); E(d, [75, 75, 145, 145], (250, 220, 110, 255), 4)
for i, c in enumerate([(213, 43, 30, 255), (249, 227, 0, 255), (0, 121, 52, 255)]): d.rectangle([88, 92 + i * 13, 132, 104 + i * 13], fill=c)
save(im, 'ico_placa')
