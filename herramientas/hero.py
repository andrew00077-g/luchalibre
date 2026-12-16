# Construye al héroe de cuerpo completo (de pie) a partir del sprite en moto.
from PIL import Image, ImageDraw
import math
SRC='/home/claude/bolivia-moto/assets/heroe_moto.png'
OUT='/home/claude/lucha/game/assets/chars/'
im=Image.open(SRC).convert('RGBA'); px=im.load()
# --- torso (cabeza, brazos, saco) ---
top=Image.new('RGBA',(256,256),(0,0,0,0)); pt=top.load()
for y in range(0,151):
    for x in range(256):
        r,g,b,a=px[x,y]
        if a==0: continue
        if y>104 and x>140: continue                      # manubrio y moto
        if y>141 and x>129: continue                      # tanque de la moto
        if y>146 and (x<93): continue
        if y>113 and x>133 and not (r>150 and g>100 and b<150): continue  # partes negras del manubrio
        if b>150 and r<120 and y>110: continue            # azul de la moto
        pt[x,y]=(r,g,b,a)
# dobladillo del saco: limpiar fila inferior
OUTL=(6,7,14,255); BASE=(26,37,63,255); DARK=(15,21,40,255); HI=(46,64,101,255); SHOE=(52,32,22,255); SHOE_HI=(92,60,40,255); SOLE=(20,14,10,255)
def leg(d, hip, knee, ank, toe_dir=1, w=15):
    # dibuja pierna (muslo + pantorrilla + zapato) con contorno
    def quad(p1,p2,w1,w2):
        dx,dy=p2[0]-p1[0],p2[1]-p1[1]; L=math.hypot(dx,dy) or 1; nx,ny=-dy/L,dx/L
        return [(p1[0]+nx*w1/2,p1[1]+ny*w1/2),(p2[0]+nx*w2/2,p2[1]+ny*w2/2),(p2[0]-nx*w2/2,p2[1]-ny*w2/2),(p1[0]-nx*w1/2,p1[1]-ny*w1/2)]
    segs=[(hip,knee,w,w-2),(knee,ank,w-2,w-4)]
    for a,b,w1,w2 in segs: d.polygon(quad(a,b,w1+3,w2+3),fill=OUTL)
    d.ellipse([knee[0]-(w)/2-1,knee[1]-(w)/2-1,knee[0]+(w)/2+1,knee[1]+(w)/2+1],fill=OUTL)
    # zapato
    sx=ank[0]; sy=ank[1]
    shoe=[(sx-7*toe_dir,sy-6),(sx+10*toe_dir,sy-5),(sx+17*toe_dir,sy+1),(sx+17*toe_dir,sy+5),(sx-8*toe_dir,sy+5)]
    d.polygon([(p[0]+(1 if i in (1,2,3) else -1)*toe_dir, p[1]+(1 if i>=3 else -1)) for i,p in enumerate(shoe)],fill=OUTL)
    for a,b,w1,w2 in segs: d.polygon(quad(a,b,w1,w2),fill=BASE)
    d.ellipse([knee[0]-(w-2)/2,knee[1]-(w-2)/2,knee[0]+(w-2)/2,knee[1]+(w-2)/2],fill=BASE)
    # sombra trasera y brillo delantero
    for a,b,w1,w2 in segs:
        q=quad(a,b,w1,w2); d.polygon([q[2],q[3],((q[2][0]+q[1][0]*0.0+q[3][0])/2*0+ (q[3][0]*0.6+q[0][0]*0.4)), ((q[3][1]*0.6+q[0][1]*0.4))] if False else [q[3],q[2],((q[2][0]*0.65+q[1][0]*0.35),(q[2][1]*0.65+q[1][1]*0.35)),((q[3][0]*0.65+q[0][0]*0.35),(q[3][1]*0.65+q[0][1]*0.35))],fill=DARK)
        d.line([((q[0][0]*0.8+q[3][0]*0.2),(q[0][1]*0.8+q[3][1]*0.2)),((q[1][0]*0.8+q[2][0]*0.2),(q[1][1]*0.8+q[2][1]*0.2))],fill=HI,width=2)
    d.polygon(shoe,fill=SHOE)
    d.line([(sx-6*toe_dir,sy+4),(sx+16*toe_dir,sy+4)],fill=SOLE,width=2)
    d.line([(sx+2*toe_dir,sy-3),(sx+11*toe_dir,sy-2)],fill=SHOE_HI,width=2)
HIPY=147
POSES={
 'idle':  [((108,HIPY),(103,196),(100,240),1), ((124,HIPY),(129,196),(134,240),1)],
 'walk1': [((108,HIPY),(97,194),(88,238),1),   ((124,HIPY),(136,193),(146,236),1)],
 'walk2': [((108,HIPY),(112,196),(114,240),1), ((124,HIPY),(121,196),(120,240),1)],
 'kick':  [((106,HIPY),(100,195),(97,240),1),  ((124,HIPY),(166,142),(210,136),1)],
 'wide':  [((106,HIPY),(88,190),(80,240),1),   ((126,HIPY),(146,190),(154,240),1)],
 'jump':  [((106,HIPY),(96,180),(118,200),1),  ((124,HIPY),(144,176),(150,210),1)],
}
frames=[]
for name,legs in POSES.items():
    fr=Image.new('RGBA',(256,256),(0,0,0,0)); d=ImageDraw.Draw(fr)
    # pierna trasera primero
    for (hip,knee,ank,td) in legs: leg(d,hip,knee,ank,td)
    fr.alpha_composite(top)
    # cinturón sobre las piernas
    d=ImageDraw.Draw(fr); d.rectangle([99,HIPY-5,131,HIPY-2],fill=(12,12,16,255)); d.rectangle([113,HIPY-5,117,HIPY-2],fill=(190,170,90,255))
    # alinear pies a y=248
    frames.append(fr)
sheet=Image.new('RGBA',(256*len(frames),256),(0,0,0,0))
for i,f in enumerate(frames):
    bb=f.getbbox(); dy=248-bb[3] if i not in (5,) else 248-240
    sheet.alpha_composite(f,(i*256,dy))
sheet.save(OUT+'heroe_sheet.png')
bg=Image.new('RGBA',sheet.size,(90,90,110,255)); bg.alpha_composite(sheet); bg.resize((sheet.width*2,512),Image.NEAREST).save('/tmp/claude-0/-home-claude/ef2fe984-626b-5538-8bc4-33a006e87e90/scratchpad/hero_sheet_v.png')
print(list(POSES))
