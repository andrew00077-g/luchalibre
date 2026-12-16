# Arma los sprites de los luchadores a partir de los cuadros recortados (work/fr)
# Salida: game/assets/spr/<char>_<anim><n>.png + game/src/sprdata.js (anclas de pies, alturas)
import json, os, numpy as np
from PIL import Image
FR = '/home/claude/lucha/work/fr/'
FR2 = '/home/claude/lucha/work/fr2/'
def fpath(src): return (FR2 if os.path.exists(FR2 + src + '.png') else FR) + src + '.png'
OUT = '/home/claude/lucha/game/assets/spr/'
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT): os.remove(OUT + f)

def L(prefix, *idx): return [f'{prefix}_{i:02d}' for i in idx]
# animación -> lista de cuadros (orden de reproducción)
CHARS = {
  'condor': {   # traje con banda presidencial
    'idle': L('condor', 0), 'walk': L('condor', 0), 'run': L('condor', 6), 'punch': L('condor', 1), 'punch2': L('condor', 8),
    'special': L('condor', 8), 'kick': L('condor', 2), 'jump': L('condor', 3), 'block': L('condor', 4), 'hurt': L('condor', 4),
    'taunt': L('condor', 9), 'victory': L('condor', 9)},
  'condor_b': {  # chaleco rojo (traje alternativo)
    'idle': L('chaleco', 0), 'walk': L('chaleco', 1, 0, 2, 0), 'run': L('chaleco', 1, 2), 'punch': L('chaleco', 3), 'punch2': L('chaleco', 3),
    'special': L('chaleco', 3), 'kick': L('chaleco', 4), 'jump': L('chaleco', 5), 'block': L('chaleco', 6), 'hurt': L('chaleco', 6),
    'taunt': L('chaleco', 11), 'victory': L('chaleco', 11)},
  'capataz': {  # chaqueta verde
    'idle': L('verde', 0), 'walk': L('verde', 0), 'run': L('verde', 6), 'punch': L('verde', 1), 'punch2': L('verde', 1),
    'special': L('verde', 8), 'kick': L('verde', 2), 'jump': L('verde', 3), 'block': L('verde', 4), 'hurt': L('verde', 4),
    'taunt': L('verde', 8), 'victory': L('verde', 9)},
  'ingeniero': {  # traje negro
    'idle': L('ejecutivo', 0), 'walk': L('ejecutivo', 0), 'run': L('ejecutivo', 6), 'punch': L('ejecutivo', 1), 'punch2': L('ejecutivo', 1),
    'special': L('ejecutivo', 7), 'kick': L('ejecutivo', 2), 'jump': L('ejecutivo', 3), 'block': L('ejecutivo', 4), 'hurt': L('ejecutivo', 4),
    'taunt': L('ejecutivo', 7), 'victory': L('ejecutivo', 9), 'slide': L('ejecutivo', 8)},
  'general': {  # policía / militar
    'idle': L('general', 0, 1, 2, 3), 'walk': L('general', 4, 5, 6, 5), 'run': L('general', 7, 8, 9, 10), 'punch': L('general', 14), 'punch2': L('general', 15),
    'special': L('general', 18), 'kick': L('general', 16), 'jump': L('general', 11), 'block': L('general', 13), 'hurt': L('general', 13),
    'taunt': L('general', 17), 'victory': L('general', 19)},
  'chicote': {  # cholita del chicote
    'idle': L('chicote', 0, 1, 2, 3, 4), 'walk': L('chicote', 5, 6, 7, 8, 9), 'run': L('chicote', 13, 14, 15, 16), 'punch': L('chicote', 18), 'punch2': L('chicote', 19),
    'special': L('chicote', 20, 21, 22), 'kick': L('chicote', 24), 'jump': L('chicote', 11), 'block': L('chicote', 12), 'hurt': L('chicote', 17),
    'taunt': L('chicote', 10), 'victory': L('chicote', 23)},
  'diabla': {
    'idle': L('luch', 0), 'walk': L('luch', 0), 'run': L('luch', 0), 'punch': L('luch', 2), 'punch2': L('luch', 2),
    'special': L('luch', 3), 'kick': L('luch', 1), 'jump': L('luch', 2), 'block': L('luch', 0), 'hurt': L('luch', 0),
    'taunt': L('luch', 4), 'victory': L('luch', 4)},
  'dorada': {
    'idle': L('luch', 5, 10), 'walk': L('luch', 5, 10), 'run': L('luch', 10), 'punch': L('luch', 7), 'punch2': L('luch', 7),
    'special': L('luch', 6), 'kick': L('luch', 8), 'jump': L('luch', 8), 'block': L('luch', 10), 'hurt': L('luch', 9),
    'taunt': L('luch', 6), 'victory': L('luch', 6)},
  'canela': {
    'idle': ['canela_guard'], 'walk': ['canela_guard'], 'run': L('luch', 12), 'punch': L('luch', 14), 'punch2': L('luch', 14),
    'special': L('luch', 13), 'kick': L('luch', 14), 'jump': L('luch', 12), 'block': ['canela_guard'], 'hurt': ['canela_guard'],
    'taunt': L('luch', 15), 'victory': L('luch', 15)},
}

N = lambda p, *n: [f'{p}_{x}' for x in n]
NEW = {
  'condor': dict(hurt=N('condor2','hit'), stagger=N('condor2','fall'), fall=N('condor2','fall2'), down=N('condor2','down1'), ko=N('condor2','down4'),
                 getup=N('condor2','down2','sit'), climb=N('condor2','climb1','climb2'), chair=N('condor2','chair'), hammer=N('condor2','hammer'),
                 barrel=N('condor2','barrel'), table=N('condor2','table')),
  'condor_b': dict(hurt=N('chal2','hit'), stagger=N('chal2','fall'), fall=N('chal2','fall3'), down=N('chal2','down1'), ko=N('chal2','down2'),
                 getup=N('chal2','sit','crawl'), climb=N('chal2','climb1'), chair=N('chal2','chair'), hammer=N('chal2','hammer'),
                 barrel=N('chal2','barrel'), table=N('chal2','table')),
  'capataz': dict(hurt=N('verde2','hit'), stagger=N('verde2','fall'), fall=N('verde2','fall'), down=N('verde2','down1'), ko=N('verde2','down4'),
                 getup=N('verde2','down2','sit'), climb=N('verde2','climb1','climb2'), chair=N('verde2','chair'), hammer=N('verde2','hammer'),
                 barrel=N('verde2','barrel'), table=N('verde2','table')),
  'ingeniero': dict(hurt=N('ejec2','hit'), stagger=N('ejec2','fall'), fall=N('ejec2','sit'), down=N('ejec2','down1'), ko=N('ejec2','down4'),
                 getup=N('ejec2','down2','crawl'), climb=N('ejec2','climb1','climb2'), chair=N('ejec2','chair'), hammer=N('ejec2','hammer'),
                 barrel=N('ejec2','barrel'), table=N('ejec2','table')),
  'diabla': dict(run=N('diab','run'), hurt=N('diab','bend'), stagger=N('diab','bend'), fall=N('diab','fall'), down=N('diab','down'), ko=N('diab','down'),
                 getup=N('diab','bend'), climb=N('diab','climb1'), chair=N('diab','chair'), hammer=N('diab','hammer'), barrel=N('diab','barrel'),
                 table=N('diab','table'), block=N('diab','ready'), victory=N('diab','victory'), taunt=N('diab','victory')),
  'dorada': dict(idle=N('chol','y_idle'), walk=N('chol','y_idle'), block=N('chol','y_idle'), hurt=N('chol','y_hit'), stagger=N('chol','y_bend'), fall=N('chol','y_down'),
                 down=N('chol','y_down'), ko=N('chol','y_down'), getup=N('chol','y_bend'), climb=N('chol','y_climb'), chair=N('chol','y_chair'),
                 hammer=N('chol','y_hammer'), barrel=N('chol','y_barrel'), table=N('chol','y_bend')),
  'canela': dict(idle=N('chol','o_idle','o_idle2'), walk=N('chol','o_idle','o_idle2'), block=N('chol','o_idle'), hurt=N('chol','o_hit','o_hit2'), stagger=N('chol','o_bend'),
                 fall=N('chol','o_wave'), down=N('chol','o_down'), ko=N('chol','o_down2'), getup=N('chol','o_wave','o_bend'), climb=N('chol','o_climb'),
                 chair=N('chol','o_chair'), hammer=N('chol','o_hammer'), barrel=N('chol','o_barrel'), table=N('chol','o_table')),
  'referee': dict(idle=N('ref','idle'), walk=N('ref','idle'), count=N('ref','c2','c1'), count2=N('ref','c5','c4'), watch=N('ref','crouch'),
                 signal=N('ref','arms'), point=N('ref','point'), **{'raise': N('ref','raise1')}, armsup=N('ref','armsup'), kneel=N('ref','kneel')),
}
for ch, d in NEW.items():
    CHARS.setdefault(ch, {}).update(d)
for a in ('run', 'punch', 'punch2', 'special', 'kick', 'jump', 'block', 'hurt', 'taunt', 'victory'): CHARS['referee'].setdefault(a, CHARS['referee']['idle'])
# escala por hoja (las hojas nuevas están dibujadas a otro tamaño): multiplicador del cuadro
SHEET_K = {'condor2': 1.16, 'chal2': 1.08, 'verde2': 1.12, 'ejec2': 1.14, 'diab': 1.0, 'luch': 1.0, 'canela': 0.97, 'chol': 1.0, 'ref': 1.0}
FRAME_K = {**{f'luch_{i:02d}': 0.88 for i in range(5, 11)}, **{f'luch_{i:02d}': 0.97 for i in range(11, 16)},
           **{f'general_{i:02d}': 1.22 for i in range(7, 20)},           # fila de abajo de la hoja del General: dibujada más chica
           **{f'condor2_{n}': 0.98 for n in ('hit', 'fall', 'climb1', 'climb2')}}   # fila de arriba de la hoja del traje: más grande
def kof(src):
    if src in FRAME_K: return FRAME_K[src]
    return SHEET_K.get(src.split('_')[0], 1.0)
LYING = {'down', 'ko', 'fall'}
AIR = {'jump'}
PAD = 2
def finish(arr):
    """luz de borde (rim light) arriba/izquierda, píxeles transparentes limpios y margen de 2 px (sin sangrado al filtrar)"""
    # contorno oscuro de 1 px alrededor de la silueta (separa al luchador de la lona y de otros trajes)
    a0 = np.zeros((arr.shape[0] + 2, arr.shape[1] + 2, 4), np.uint8); a0[1:-1, 1:-1] = arr; arr = a0
    al = arr[:, :, 3] > 0
    grow = al.copy(); grow[1:] |= al[:-1]; grow[:-1] |= al[1:]; grow[:, 1:] |= al[:, :-1]; grow[:, :-1] |= al[:, 1:]
    ring_ = grow & ~al; arr[ring_] = (16, 12, 18, 255); al = arr[:, :, 3] > 0
    up = np.zeros_like(al); up[1:] = al[:-1]; lf = np.zeros_like(al); lf[:, 1:] = al[:, :-1]
    rimm = al & (~up | ~lf)
    rgb = arr[:, :, :3].astype(float)
    lum = rgb.mean(2)
    k = np.where(lum < 90, 0.38, 0.18)[rimm][:, None]      # más luz en los trajes oscuros
    rgb[rimm] = rgb[rimm] * (1 - k) + np.array([255, 236, 200]) * k
    out = np.zeros((arr.shape[0] + 2 * PAD, arr.shape[1] + 2 * PAD, 4), np.uint8)
    out[PAD:-PAD, PAD:-PAD, :3] = np.where(al[..., None], rgb, 0).astype(np.uint8); out[PAD:-PAD, PAD:-PAD, 3] = np.where(al, 255, 0)
    return out
# cuadro extra: la cholita canela sacada del cuadro del agarre (mitad izquierda)
im = Image.open(FR + 'luch_11.png'); a = np.array(im); a[:, 104:] = 0
Image.fromarray(a).save(FR + 'canela_guard.png')

def anchor(arr, air=False):
    al = arr[:, :, 3] > 0
    ys, xs = np.nonzero(al)
    y1 = ys.max()
    if air: return float((xs.min() + xs.max()) / 2), float(y1)
    band = al[max(0, y1 - 8):y1 + 1]
    bx = np.nonzero(band.any(0))[0]
    return float((bx.min() + bx.max()) / 2), float(y1)

data = {}
for ch, anims in CHARS.items():
    D = {'anims': {}, 'frames': {}}
    idle0 = np.array(Image.open(fpath(anims['idle'][0])))
    ys = np.nonzero((idle0[:, :, 3] > 0).any(1))[0]; D['standH'] = int((ys.max() - ys.min() + 1) * kof(anims['idle'][0]))
    for an, lst in anims.items():
        names = []
        for src in lst:
            nm = f'{ch}__{src}'
            if nm not in D['frames']:
                arr = np.array(Image.open(fpath(src)).convert('RGBA'))
                from scipy import ndimage as ndi
                if src == 'luch_02': hh_, ww_ = arr.shape[:2]; arr[int(hh_ * 0.72):, :int(ww_ * 0.45)] = 0
                al0 = arr[:, :, 3] > 0; lb, nn = ndi.label(ndi.binary_dilation(al0, iterations=1))
                if nn > 1:
                    sz = ndi.sum(al0, lb, range(1, nn + 1)); kp = np.isin(lb, [i + 1 for i, v in enumerate(sz) if v >= sz.max() * 0.12])
                    arr[~(kp & al0)] = 0
                ys2, xs2 = np.nonzero(arr[:, :, 3] > 0); arr = arr[ys2.min():ys2.max() + 1, xs2.min():xs2.max() + 1]
                ax, ay = anchor(arr, an in AIR or an in LYING)
                if an in LYING: ax = arr.shape[1] / 2
                arr = finish(arr); ax += PAD + 1; ay += PAD + 1
                Image.fromarray(arr).save(OUT + nm + '.png')
                D['frames'][nm] = {'w': arr.shape[1], 'h': arr.shape[0], 'ox': round(ax / arr.shape[1], 4), 'oy': round((ay + 1) / arr.shape[0], 4), 'k': kof(src)}
            names.append(nm)
        D['anims'][an] = names
    data[ch] = D
    print(ch, D['standH'], {k: len(v) for k, v in D['anims'].items()})
open('/home/claude/lucha/game/src/sprdata.js', 'w').write('// generado por tools/sprites.py\nconst SPR = ' + json.dumps(data) + ';\n')

# ---- caras para el marcador (recorte de la cabeza del cuadro "idle")
FACE = '/home/claude/lucha/game/assets/chars/'
for ch in ['condor', 'condor_b', 'capataz', 'ingeniero', 'general', 'chicote', 'diabla', 'dorada', 'canela']:
    arr = np.array(Image.open(OUT + data[ch]['anims']['idle'][0] + '.png'))
    al = arr[:, :, 3] > 0; ys = np.nonzero(al.any(1))[0]; top = ys.min(); hh = data[ch]['standH']
    size = int(hh * 0.27)
    rows = al[top:top + int(size * 0.6)]; xs = np.nonzero(rows.any(0))[0]; cx = int((xs.min() + xs.max()) / 2)
    x0 = max(0, cx - size // 2); crop = Image.fromarray(arr).crop((x0, max(0, top - 4), x0 + size, max(0, top - 4) + size))
    bg = Image.new('RGBA', crop.size, (0, 0, 0, 0)); bg.alpha_composite(crop)
    bg.resize((128, 128), Image.LANCZOS).save(FACE + f'face_{ch}.png')
print('caras ok')
