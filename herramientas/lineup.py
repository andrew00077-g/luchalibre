import json
from PIL import Image, ImageDraw
s=open('game/src/sprdata.js').read(); D=json.loads(s[s.index('{'):s.rindex(';')])
OUT='game/assets/spr/'
rows=[]
for ch in ['condor','condor_b','capataz','ingeniero','diabla','dorada','canela','referee']:
    S=D[ch]; kIn=200/S['standH']
    names=[]
    for an in ['idle','punch','kick','hurt','stagger','fall','down','getup','climb','chair','hammer','barrel','table','victory','count','raise']:
        for n in S['anims'].get(an,[])[:2]:
            if n not in names: names.append(n)
    row=Image.new('RGBA',(2900,260),(70,70,95,255)); x=5
    for n in names:
        F=S['frames'][n]; im=Image.open(OUT+n+'.png'); sc=kIn*F['k']
        im=im.resize((max(1,int(im.width*sc)),max(1,int(im.height*sc))),Image.LANCZOS)
        row.alpha_composite(im,(x,250-int(im.height*F['oy']))); x+=im.width+4
        if x>2750: break
    ImageDraw.Draw(row).line([(0,50),(2900,50)],fill=(255,0,0,255)); rows.append(row)
big=Image.new('RGBA',(2900,260*len(rows)))
for i,r in enumerate(rows): big.alpha_composite(r,(0,i*260))
big.resize((1450,130*len(rows))).save('/tmp/lineup.png')
