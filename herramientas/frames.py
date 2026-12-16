# Corta cuadros por bandas (filas) y huecos de columnas; guarda PNG recortados con alfa
import sys, json, os, numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__))
from slice import cut
from scipy import ndimage as ndi
def split_band(alpha, y0, y1, x0, x1, gap=1, minw=25, cuts=()):
    sub = alpha[y0:y1, x0:x1] > 0
    col = sub.sum(0) > 0
    for c in cuts: col[c - x0] = False   # cortes manuales
    boxes = []; x = 0; n = len(col)
    while x < n:
        if col[x]:
            s = x
            while x < n and (col[x] or (x + gap < n and col[x:x + gap].any() and not any(c - x0 == x for c in cuts))): x += 1
            if x - s >= minw: boxes.append((s + x0, x + x0))
        x += 1
    out = []
    for a, b in boxes:
        m = alpha[y0:y1, a:b] > 0
        rows = np.nonzero(m.any(1))[0]
        out.append((a, y0 + rows[0], b, y0 + rows[-1] + 1))
    return out
def keep_main(rgba, box):
    """dentro de un cuadro, deja solo la figura principal (quita restos de cuadros vecinos)"""
    x0, y0, x1, y1 = box; a = rgba[y0:y1, x0:x1].copy(); fg = a[:, :, 3] > 0
    lab, n = ndi.label(ndi.binary_dilation(fg, iterations=2))
    if n > 1:
        sizes = ndi.sum(fg, lab, range(1, n + 1)); big = np.argmax(sizes) + 1
        keep = np.zeros_like(fg)
        for i, s in enumerate(sizes, 1):
            if i == big or s > sizes.max() * 0.08: keep |= lab == i
        a[~keep] = 0
    return a
if __name__ == '__main__':
    spec = json.load(open(sys.argv[1])); outdir = sys.argv[2]; os.makedirs(outdir, exist_ok=True)
    allp = {}
    for name, S in spec.items():
        rgba, _ = cut(S['src'], S.get('tol', 26), S.get('tol_in', 10)); alpha = rgba[:, :, 3]
        boxes = []
        for b in S['bands']: boxes += split_band(alpha, *b[:4], cuts=b[4] if len(b) > 4 else ())
        prev = Image.new('RGBA', (rgba.shape[1], rgba.shape[0]), (60, 60, 80, 255)); prev.alpha_composite(Image.fromarray(rgba)); d = ImageDraw.Draw(prev)
        for i, (x0, y0, x1, y1) in enumerate(boxes):
            d.rectangle([x0, y0, x1, y1], outline=(255, 0, 0, 255)); d.text((x0 + 3, y0 + 2), str(i), fill=(255, 255, 0, 255))
            Image.fromarray(keep_main(rgba, (x0, y0, x1, y1))).save(f'{outdir}/{name}_{i:02d}.png')
        prev.save(f'{outdir}/_prev_{name}.png'); allp[name] = len(boxes); print(name, len(boxes))
