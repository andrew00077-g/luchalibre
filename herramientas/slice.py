# Recorta las hojas de sprites: quita el fondo y separa cada cuadro
import sys, json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
def bg_color(a):
    h, w = a.shape[:2]; c = np.concatenate([a[:6, :, :3].reshape(-1, 3), a[-6:, :, :3].reshape(-1, 3), a[:, :6, :3].reshape(-1, 3), a[:, -6:, :3].reshape(-1, 3)])
    return np.median(c, axis=0)
def cut(path, tol=26, tol_in=10):
    im = Image.open(path).convert('RGB'); a = np.asarray(im).astype(float)
    bg = bg_color(a); d = np.sqrt(((a - bg) ** 2).sum(2))
    like = d < tol
    lab, n = ndi.label(like)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    rem = np.isin(lab, list(border))
    # huecos cerrados del mismo color exacto del fondo (entre piernas, brazos)
    near = d < tol_in
    lab2, n2 = ndi.label(near & ~rem)
    if n2:
        sizes = ndi.sum(np.ones_like(d), lab2, range(1, n2 + 1))
        for i, s in enumerate(sizes, 1):
            if s > 25: rem |= lab2 == i
    fg = ~rem
    fg = ndi.binary_opening(fg, iterations=1)
    alpha = (fg * 255).astype(np.uint8)
    rgba = np.dstack([np.asarray(im), alpha])
    return rgba, bg
def frames(rgba, merge=6, min_area=400):
    fg = rgba[:, :, 3] > 0
    grown = ndi.binary_dilation(fg, iterations=merge)
    lab, n = ndi.label(grown)
    objs = ndi.find_objects(lab)
    out = []
    for i, sl in enumerate(objs, 1):
        m = (lab[sl] == i) & fg[sl]
        if m.sum() < min_area: continue
        out.append((sl[0].start, sl[1].start, sl[0].stop, sl[1].stop))
    # orden por filas
    out.sort(key=lambda b: (b[0] // 1, b[1]))
    rows = []
    for b in sorted(out, key=lambda b: (b[0] + b[2]) / 2):
        cy = (b[0] + b[2]) / 2
        for r in rows:
            if abs(r['cy'] - cy) < 0.35 * (b[2] - b[0]): r['b'].append(b); break
        else: rows.append({'cy': cy, 'b': [b]})
    rows.sort(key=lambda r: r['cy'])
    res = []
    for r in rows: res += sorted(r['b'], key=lambda b: b[1])
    return res
if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    rgba, bg = cut(src)
    fr = frames(rgba)
    prev = Image.new('RGBA', (rgba.shape[1], rgba.shape[0]), (60, 60, 80, 255)); prev.alpha_composite(Image.fromarray(rgba)); d = ImageDraw.Draw(prev)
    for i, (y0, x0, y1, x1) in enumerate(fr):
        d.rectangle([x0, y0, x1, y1], outline=(255, 0, 0, 255)); d.text((x0 + 3, y0 + 2), str(i), fill=(255, 255, 0, 255))
    prev.save(out)
    print(len(fr), bg)
