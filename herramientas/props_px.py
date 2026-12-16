# Pasa los objetos (silla, mesa, barril, martillo...) al mismo estilo pixel art: rejilla x2, paleta corta y contorno oscuro
import numpy as np
from PIL import Image, ImageFilter
SRC = '/home/claude/lucha/work/props_old/'; OUT = '/home/claude/lucha/game/assets/props/'
def px(name, steel=False):
    im = Image.open(SRC + name + '.png').convert('RGBA')
    w, h = im.size; sm = im.resize((max(1, w // 2), max(1, h // 2)), Image.BOX)
    a = np.array(sm).astype(float)
    if steel:   # barril de metal gris como en las hojas de sprites
        g = a[..., :3].mean(2, keepdims=True); a[..., :3] = np.clip(g * np.array([0.92, 0.98, 1.08]) * 1.25 + 20, 0, 255)
    al = a[..., 3] > 100
    rgb = Image.fromarray(a[..., :3].astype(np.uint8)).quantize(12, method=Image.Quantize.MEDIANCUT).convert('RGB')
    out = np.dstack([np.array(rgb), np.where(al, 255, 0)]).astype(np.uint8)
    grow = np.array(Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
    pad = np.zeros_like(out); pad[grow & ~al] = (14, 12, 16, 255); pad[al] = out[al]
    Image.fromarray(pad).resize((pad.shape[1] * 2, pad.shape[0] * 2), Image.NEAREST).save(OUT + name + '.png')
for n in ['chair', 'table', 'table_broken', 'hammer', 'baton', 'kendo', 'radio', 'flaregun']: px(n)
px('barrel', steel=True)
print('ok')
