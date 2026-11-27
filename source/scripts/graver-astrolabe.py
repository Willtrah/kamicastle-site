"""Gravure procédurale du seuil, à partir de solides, d'orbites projetées et de brume."""
from pathlib import Path
import math
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W,H=1160,1000
S=2
rng=random.Random(11323)
xs,ys=np.meshgrid(np.arange(W),np.arange(H))
cx,cy=592,443
radius=np.hypot((xs-cx)/1.02,(ys-cy)/0.9)
grain=np.random.default_rng(744)
def cloud(size):
    layer=Image.fromarray(grain.integers(0,255,(size,size),dtype=np.uint8))
    return np.asarray(layer.resize((W,H),Image.Resampling.BICUBIC),dtype=float)/255-.5
noise=cloud(8)*.6+cloud(24)*.30+cloud(80)*.1
halo=np.exp(-(radius/342)**2)
rim=np.exp(-((radius-186)/33)**2)
beam=np.exp(-((ys-(470-.30*(xs-cx)))/(85+radius*.06))**2)*halo
mist=(noise+.55)*halo
rgb=np.stack([v+halo*h+rim*r+beam*b+mist*n for v,h,r,b,n in
             [(12,35,19,25,42),(13,19,10,13,19),(27,24,16,22,42)]],-1)
rgb+=grain.normal(0,1.0,(H,W,1))
canvas=Image.fromarray(np.uint8(np.clip(rgb,0,255))).resize((W*S,H*S),Image.Resampling.BICUBIC)
draw=ImageDraw.Draw(canvas)
def line(points,colour,width=1):
    draw.line([(round(x*S),round(y*S)) for x,y in points],fill=colour,width=max(1,round(width*S)),joint='curve')
def poly(points,colour):
    draw.polygon([(round(x*S),round(y*S)) for x,y in points],fill=colour)
def disk(x,y,r,c):
    draw.ellipse(((x-r)*S,(y-r)*S,(x+r)*S,(y+r)*S),fill=c)
def col(a,b,t):
    return tuple(round(u+(v-u)*max(0,min(1,t))) for u,v in zip(a,b))
for i in range(1300):
    x,y=rng.uniform(65,W-65),rng.uniform(45,H-65)
    intensity=rng.random()**2
    disk(x,y,rng.choice([.35,.47,.7,1.05]),col((49,44,68),(187,153,143),intensity))
for x,y in [(215,285),(964,332),(912,615),(361,736),(474,155),(834,192),(306,531)]:
    line([(x-4,y),(x+4,y)],(174,139,125),.7);line([(x,y-5),(x,y+5)],(203,169,146),.7)
# Hachures de relevé. La sphère et les anneaux les occultent devant l'instrument.
for ring in [210,231,301,337]:
    a0=rng.uniform(0,2)
    for j in range(340):
        if j%10 in (7,8,9):continue
        t=a0+j*.018
        line([(cx+ring*math.cos(t),cy+ring*.94*math.sin(t)),
              (cx+ring*math.cos(t+.012),cy+ring*.94*math.sin(t+.012))],(73,58,74),.7)
def orbit(t,rad,flatten,angle):
    x,y=rad*math.cos(t),rad*flatten*math.sin(t)
    return cx+x*math.cos(angle)-y*math.sin(angle),cy+x*math.sin(angle)+y*math.cos(angle)
rings=[(362,.33,-.36,4.2),(287,.73,-.86,3.2),(328,.28,1.06,2.8),(268,.94,-.16,5.5)]
def arches(front):
    for n,(r,flat,ang,w) in enumerate(rings):
        for j in range(360):
            a=j*math.tau/360
            if (math.sin(a)>0)!=front:continue
            t=(.48+.48*math.cos(a-2.9-n*.4))*(1 if front else .70)
            u=orbit(a,r,flat,ang);v=orbit(a+math.tau/360+.001,r,flat,ang)
            line([u,v],col((60,43,56),(230,166,105),t),w)
            line([orbit(a,r-2,flat,ang),orbit(a+.0185,r-2,flat,ang)],col((83,59,75),(255,224,167),t),.85)
            if n in (1,3) and j%3==0:
                size=8 if j%15==0 else 3.5
                line([orbit(a,r+3,flat,ang),orbit(a,r+3+size,flat,ang)],col((76,61,76),(190,148,115),t),1)
arches(False)
# Disque éclipsé, éclairé sur sa lèvre supérieure gauche.
R=169
box=(cx-R,cy-R,cx+R,cy+R)
layer=Image.new('RGBA',((R*2+8)*S,)*2)
yx,xx=np.mgrid[-R-4:R+4:1/S,-R-4:R+4:1/S]
rr=np.hypot(xx,yx);edge=np.maximum(0,1-(R-rr)/12)
lights=np.clip((-xx*.52-yx*.86)/R*.5+.62,.08,1)
atmo=np.maximum(0,1-np.abs(rr-R+2)/3.5)*lights
fog=np.asarray(Image.fromarray(np.uint8((noise+.55)*170)).crop(box).resize((xx.shape[1],xx.shape[0])),dtype=float)/255
rgba=np.stack([v+fog*n+(np.clip(edge,0,1)**2)*lights*s+atmo*t for v,n,s,t in
              [(24,41,119,101),(20,26,77,78),(38,56,52,50)]],-1)
alpha=np.clip((R+1-rr)*S,0,1)*255
diskimg=Image.fromarray(np.uint8(np.clip(np.dstack((rgba,alpha)),0,255)))
canvas.paste(diskimg,((cx-R-4)*S,(cy-R-4)*S),diskimg);draw=ImageDraw.Draw(canvas)
for i in range(100):
    a=rng.uniform(-2.7,-.65);d=rng.uniform(R+1,R+7)
    disk(cx+math.cos(a)*d,cy+math.sin(a)*d,rng.uniform(.4,1.1),(242,194,132))
# Le château est un assemblage isométrique de tours et de toits en papier plié.
def proj(x,y,z):
    return cx+(x-z)*.87,cy+73+(x+z)*.28-y
for i in range(42):
    a=i*math.tau/42;b=(i+1)*math.tau/42
    v=(math.cos(a)*93,0,math.sin(a)*55);u=(math.cos(b)*93,0,math.sin(b)*55)
    tip=(math.cos(a)*40,-rng.uniform(28,96),math.sin(a)*22)
    poly([proj(*v),proj(*u),proj(*tip)],col((33,29,55),(117,78,89),rng.random()*.8))
def tower(x,z,w,h,roof):
    base=[(x-w,z-w),(x+w,z-w),(x+w,z+w),(x-w,z+w)]
    top=[proj(a,h,b) for a,b in base];foot=[proj(a,0,b) for a,b in base]
    poly([foot[0],foot[1],top[1],top[0]],(134,102,112))
    poly([foot[1],foot[2],top[2],top[1]],(71,57,83))
    poly([foot[2],foot[3],top[3],top[2]],(165,126,127))
    poly(top,(199,161,143))
    tip=proj(x,h+roof,z)
    poly([top[1],top[2],tip],(102,81,105));poly([top[2],top[3],tip],(224,185,151))
    line([top[3],tip,top[1]],(244,207,165),.65)
    if w>=10:
        for y in range(13,int(h)-4,14):
            for dx in (-.43*w,.43*w):
                a,b=proj(x+dx,y,z+w+.08)
                line([(a,b),(a,b-4.8)],(255,216,153),1.35)
    if roof>36:
        a,b=tip;line([(a,b+1),(a,b-9)],(240,201,154))
        poly([(a,b-9),(a+10,b-8),(a+2,b-5)],(226,175,128))
for x,z,w,h,roof in sorted([(-48,-22,12,57,38),(-30,-40,10,86,35),(6,-37,11,99,52),
    (-7,-12,18,125,61),(29,-20,13,78,42),(-32,5,15,68,31),(8,7,18,66,43),
    (47,-3,11,49,38),(-45,25,10,31,28),(0,25,12,42,31),(25,22,9,35,29)],key=lambda t:t[0]+t[1]):
    tower(x,z,w,h,roof)
arches(True)
# Deux satellites aux pôles de l'orbite. Les reflets suivent une source commune.
for x,y,r,light in [(*orbit(3.72,*rings[0][:3]),10,(248,208,157)),(*orbit(.72,*rings[2][:3]),7,(172,207,214))]:
    for i in range(32,0,-1):
        k=i/32
        disk(x+(k-1)*r*.31,y+(k-1)*r*.52,r*k,col(light,(55,40,55),k**1.4))
final=canvas.resize((W,H),Image.Resampling.LANCZOS)
target=Path(__file__).resolve().parents[1]/'porte'/'astrolabe.webp'
final.save(target,'WEBP',quality=84,method=6)
