# Recorte por rectángulos manuales: cada cuadro = componentes cuyo centro cae en el rectángulo (recortados a él).
# Opcional: 'erase' (rectángulos a borrar, ej. el puño del rival) y 'fence' (quitar la malla de la jaula).
import sys, json, os, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(__file__))
from slice import cut

def defence(rgba):
    """quita la malla metálica (grises claros poco saturados) y los barrotes; deja la figura"""
    a = rgba.astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
    sat = (mx - mn) / np.maximum(mx, 1); val = mx / 255
    gray = (sat < 0.16) & (val > 0.42)
    al = (rgba[..., 3] > 0) & ~gray
    al = ndi.binary_opening(al, iterations=2)
    lab, n = ndi.label(al)
    if n:
        sizes = ndi.sum(al, lab, range(1, n + 1)); big = np.argmax(sizes) + 1
        keep = lab == big
        for i, s in enumerate(sizes, 1):
            if s > sizes.max() * 0.04:
                # piezas grandes que tocan (tras dilatar) a la figura principal
                if (ndi.binary_dilation(keep, iterations=4) & (lab == i)).any(): keep |= lab == i
        al = ndi.binary_closing(keep, iterations=1) & (rgba[..., 3] > 0) & ~gray | keep
    out = rgba.copy(); out[..., 3] = np.where(al, 255, 0); return out

def run(spec, outdir):
    os.makedirs(outdir, exist_ok=True)
    for sheet, S in spec.items():
        rgba, _ = cut(S['src'], S.get('tol', 26), S.get('tol_in', 10))
        fg = rgba[..., 3] > 0
        lab, n = ndi.label(ndi.binary_dilation(fg, iterations=1))
        coms = ndi.center_of_mass(fg, lab, range(1, n + 1))
        prev = Image.new('RGBA', (rgba.shape[1], rgba.shape[0]), (60, 60, 80, 255)); prev.alpha_composite(Image.fromarray(rgba)); d = ImageDraw.Draw(prev)
        for name, F in S['frames'].items():
            x0, y0, x1, y1 = F['r']
            m = np.zeros_like(fg)
            for i, (cy, cx) in enumerate(coms, 1):
                if x0 <= cx < x1 and y0 <= cy < y1: m |= lab == i
            if F.get('clip'): m = fg.copy()
            m &= fg; clip = np.zeros_like(fg); clip[y0:y1, x0:x1] = True; m &= clip
            for e in F.get('erase', []): m[e[1]:e[3], e[0]:e[2]] = False
            fr = rgba.copy(); fr[..., 3] = np.where(m, 255, 0)
            fr = fr[y0:y1, x0:x1]
            if F.get('fence'): fr = defence(fr)
            if F.get('clip'):   # deja solo la figura principal (quita el puño del cuadro vecino)
                al0 = fr[..., 3] > 0; lb, nn = ndi.label(ndi.binary_dilation(al0, iterations=1))
                if nn > 1:
                    sz = ndi.sum(al0, lb, range(1, nn + 1)); kp = np.isin(lb, [i + 1 for i, v in enumerate(sz) if v >= sz.max() * 0.06])
                    fr[..., 3] = np.where(kp & al0, 255, 0)
            al = fr[..., 3] > 0
            if al.sum() < 50: print('VACIO', sheet, name); continue
            ys, xs = np.nonzero(al); fr = fr[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
            Image.fromarray(fr).save(f'{outdir}/{sheet}_{name}.png')
            d.rectangle([x0, y0, x1, y1], outline=(255, 0, 0, 255)); d.text((x0 + 3, y0 + 2), name, fill=(255, 255, 0, 255))
        prev.save(f'{outdir}/_prev_{sheet}.png'); print(sheet, len(S['frames']))

if __name__ == '__main__':
    run(json.load(open(sys.argv[1])), sys.argv[2])
