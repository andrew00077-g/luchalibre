import json, sys
from PIL import Image, ImageDraw
s=open('game/src/sprdata.js').read(); D=json.loads(s[s.index('{'):s.rindex(';')])
OUT='game/assets/spr/'
chars=sys.argv[1].split(',')
rows=[]
for ch in chars:
    S=D[ch]; kIn=200/S['standH']; names=[]
    for an,lst in S['anims'].items():
        for n in lst:
            if n not in names: names.append((an,n))
    seen=set(); names=[x for x in names if not (x[1] in seen or seen.add(x[1]))]
    row=Image.new('RGBA',(3400,280),(70,70,95,255)); x=5; d=ImageDraw.Draw(row)
    for an,n in names:
        F=S['frames'][n]; im=Image.open(OUT+n+'.png'); sc=kIn*F['k']
        im=im.resize((max(1,int(im.width*sc)),max(1,int(im.height*sc))),Image.NEAREST)
        row.alpha_composite(im,(x,260-int(im.height*F['oy']))); d.text((x,264),an[:7],fill=(255,255,0,255)); x+=im.width+6
    d.line([(0,60),(3400,60)],fill=(255,0,0,255)); d.line([(0,260),(3400,260)],fill=(0,255,0,255)); rows.append(row.crop((0,0,min(3400,x+10),280)))
Wd=max(r.width for r in rows); big=Image.new('RGBA',(Wd,280*len(rows)))
for i,r in enumerate(rows): big.alpha_composite(r,(0,i*280))
big.save('/tmp/lu.png'); print(big.size)
