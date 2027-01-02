from PIL import Image, ImageDraw, ImageFont
import numpy as np, json, math, random, os
from scipy.ndimage import map_coordinates,gaussian_filter
from functools import lru_cache
rng=np.random.default_rng(63)
random.seed(32)
W=2400
x,y=np.meshgrid(np.arange(-2400,2400,2,dtype='f'),np.arange(4100,-700,-2,dtype='f'))
from scipy.interpolate import PchipInterpolator
bank=PchipInterpolator([-2450,-2160,-1780,-1340,-910,-600,-330,-135,0,135,335,630,910,1340,1710,2120,2460],
 [358,710,228,-294,337,232,59,0,0,0,71,-181,100,612,325,-222,157])
knots=np.arange(-2600,2600,2)
extra=PchipInterpolator(knots,gaussian_filter(np.minimum(210,abs(bank(knots,1))*151),57))
def breadth(x):
    return 220+21*np.sin(x/141)+20*np.sin(x/311)+np.clip(abs(x)/620-.6,0,1)*extra(x)
def noise(scale):
    n=int(4800/scale)+4
    return map_coordinates(rng.standard_normal((n,n)).astype('f'),[(4100-y)/scale+1,(x+2400)/scale+1],order=3)
def river(x):return bank(x)
d=y-river(x)
q=np.maximum(d,-d-breadth(x))
def bay(x,y):
    return np.hypot((x+13+2*np.sin(y/10))/10.6,(y-8)/34)-1
q=np.where(y>0,np.minimum(q,np.maximum(0,bay(x,y))*10),q)
u=x+noise(430)*90+noise(126)*33+noise(40)*9
v=y+noise(380)*74+noise(115)*29+noise(30)*7
rough=np.zeros_like(x)
for scale in [370,160,74,35,14,6,3]:
    rough+=scale**.83*(.72-np.abs(noise(scale)))*.88
ridge=np.zeros_like(x)
for a,b,h,r in [(0,3280,2550,1550),(-825,3000,2010,1170),(710,3050,2140,1270),(-1620,3260,1900,1450),(1630,3250,1760,1390),(-1240,1980,1290,910),(1160,1800,1080,1120),(-1970,1300,1040,1220),(2120,1080,1280,1260),(-780,880,470,650),(520,950,535,660),(-350,1890,1090,920)]:
    shape=np.hypot((u-a)/r,(v-b)/r*np.where(v>b,2.5,.81))
    ridge=np.maximum(ridge,h*np.maximum(0,1-shape*.73)**1.29)
H=np.maximum(0.135*q,ridge)+rough
H=np.maximum(0,H)*np.clip(q/470,0,1)+np.clip(q,0,300)*.157
near=np.clip((np.abs(x)-500)/400,0,1)
town=np.maximum(near,np.clip((q-195)/360,0,1))
H=np.where(d>0,(1.1+.075*q)* (1-town)+town*H, (.19*q+.43*rough)*np.clip(q/430,0,1)+q*.08)
H=np.where(q<0,0,np.maximum(H,q*.055))
dist=np.hypot(x,y-3280)
H=np.where(H>2020,2020+265*np.tanh((H-2020)/265),H)
H=np.maximum(H,2500-1.62*dist+np.clip(dist/280,0,1)*rough*.61)
H=np.minimum(H,2500-dist*.035)
H=np.where(q<=0,0,H)
import trail
profile,breaks=trail.make()
route=profile[:,:2].tolist()
yy=y[:,0]
blend=lambda v: np.clip(v,0,1)**2*(3-2*np.clip(v,0,1))
grade=np.interp(yy,[186,420,780,1200,1540,2040,2240,2760,3280],[43.5,128,315,594,840,1355,1413,1910,2500])[:,None]
mask=blend((743-np.abs(x+noise(180)*24))/398)*blend((y-165)/90)*blend((3220-y)/404)
# A sloping forest floor across the lower valley and broad flanks higher up.
slope=grade+.32*rough+np.sin(x/122+y/147)*38+np.sin(x/88-y/165)*36
rib=profile[breaks[2]:breaks[3]+1]
offset=np.abs(x-np.interp(yy,rib[:,1],rib[:,0])[:,None])
blade=grade-np.minimum(455,np.maximum(0,offset-3)*2.37)+np.minimum(1,offset/44)*rough*.32
ridgeweight=blend((y-2010)/82)*blend((2260-y)/67)*blend((312-offset)/121)
slope=slope*(1-ridgeweight)+blade*ridgeweight
H=H*(1-mask)+np.maximum(slope,.104*y)*mask
# Overlapping spurs descend towards the river. The crests bend along
# different axes, with broad scree slopes below the exposed rock.
for a,b,alt,r,t,lean in [(778,1080,1340,555,905,.24),(-870,1260,1480,612,1050,-.34),
                         (1090,586,953,557,650,-.21),(-1080,690,1060,590,740,.24),
                         (624,563,705,417,658,.32),(-563,732,816,389,640,-.23)]:
    along=y-b+.52*(v-y)
    across=x-a-lean*along+.48*(u-x)
    z=np.hypot(across/r,along/t)
    spur=alt*np.maximum(0,1-z*.81)**1.32+.64*rough
    H=np.maximum(H,spur*blend((q-50)/320))
H=np.where(q<=0,0,H)
H=np.minimum(H,2500)
terrace=blend((233-abs(x))/121)*blend((247-y)/60)*blend(y/3)
H=H*(1-terrace)+terrace*(1.1+.075*y+.165*np.maximum(y-10,0))*blend((bay(x,y)+.06)*7)
H=np.where(q<=0,0,H)
H=trail.shape(H,profile)
# Rock shoulder adjoining the lower end of the ridge. Keep the approach
# level, then roll off on the exposed south side.
shoulder=blend((56-abs(x+16))/43)*blend((y-1954)/26)*blend((2050-y)/32)
H+=shoulder*(1355-H)

trail.patch(H,profile)

def h(a,b):return float(H[round((4100-b)/2),round((a+2400)/2)])
np.save('heights.npy',H)
H[::4,::4].astype('<f4').tofile('grid.bin')
gy,gx=np.gradient(gaussian_filter(H,1.35),2)
sun=(-.79*-gx+.46*gy+.72)/np.sqrt(1+gx*gx+gy*gy)
ambient=(H-gaussian_filter(H,14))/50
shade=np.clip(.78+.32*(sun-.4)+ambient*.35,.29,1.32)
grain=rng.normal(0,4,H.shape).astype('f')
def palette(z,key):
    return np.stack([np.interp(z,[a for a,c in key],[c[j] for a,c in key]) for j in range(3)],-1).astype('f')
elev=H+noise(68)*32+noise(17)*18
rgb=palette(elev,[(0,(198,196,145)),(200,(131,158,112)),(600,(85,132,105)),(1100,(69,116,101)),(1500,(111,141,127)),(1850,(173,175,148)),(2170,(202,190,159)),(2500,(237,228,201))])
cont=np.mod(H,100)
shade*=np.where((cont<np.minimum(7,np.hypot(gx,gy)*2.5))&(H>45),.84,1)
rgb=rgb*shade[:,:,None]+grain[:,:,None]+np.array([7,13,18])
sea=palette(-q+noise(31)*2,[(0,(229,219,177)),(5,(148,198,181)),(28,(69,154,158)),(124,(29,103,130))])
rgb=np.where((q<=0)[:,:,None],sea+grain[:,:,None]*.7,rgb)
base=Image.fromarray(np.uint8(np.clip(rgb,0,255)))
base.save('relief.jpg',quality=93,subsampling=0)
# Survey drawing. World axes point east and north.
R=random.uniform
roads=[];homes=[];piers=[];groves=[]
def road(p,w,kind='street'):roads.append([p,w,kind])
def home(a,b,w,l,n,kind='民居'):
    floor=2.2 if kind in ['香盏肆','后街客栈'] else (1.9 if kind!='民居' else 1.6)
    rise={'香盏肆':1.3,'后街客栈':1.4}.get(kind,1.2 if kind!='民居' else (1.3 if n==2 else 1.1))
    homes.append([a,b,w,l,n,floor+(n-1)*(1.9 if kind=='香盏肆' else 1.6),rise,kind])
streetpts=[(0,0),(1,11),(5,23),(5,31),(1,44),(-1,52),(-1,67),(3,82),(4,97),(-4,123),(-5,144),(4,164),(0,186)]
def street(b):return float(np.interp(b,[p[1] for p in streetpts],[p[0] for p in streetpts]))
road(streetpts,4.2,'main')
for xs in [range(-500,-24,5),range(0,501,5)]:road([(a,float(river(a))+5) for a in xs],7.5)
road([(5,24),(41,24),(58,5),(68,5)],3.4)
road([(40,24),(55,31),(36,42),(16,42)],3.4)
for j,b in enumerate([31,46,59,72,86,100,115,129,143,158,172]):
    extent=round(157-b*.53+math.sin(b)*11)
    for s in [-1,1]:
        start=street(b) if b>40 or s>0 else -27
        road([(start,b),(s*26,b),(s*extent*.48,b+math.sin(j)*3),(s*extent,b-3+j%3*2)],1.8)
for a in [-72,-36,31,74]:
    road([(a+math.sin(b/17)*2.3,b) for b in range(6 if a<0 else 46,161 if abs(a)<45 else 104,8)],1.55)
for a,b,w,l,n,k in [(10,13,7.6,5.6,2,'香盏肆'),(-9,52,8.3,6,3,'后街客栈'),(-8,65,6.4,6,2,'竹器铺'),(6,65,6.6,6,2,'蓝记'),(36,13,12,6,1,'货棚'),(14,37,7,5,1,'鱼市')]:
    home(a,b,w,l,n,k)
for b in [19,27,34,43,52,58,72,79,86,93,100,107,114,121,128,135,142,149,156,163,170,177]:
    for side in [-1,1]:
        if side<0 and b<47 or side>0 and b in [34,43]:continue
        home(round(street(b)+side*R(6.05,6.5),2),b,R(5.2,5.65),R(5.1,5.85),random.choice([1,2,2,2,3]))
for j,b in enumerate([13,26,38,52,65,79,93,107,122,136,151,165,179]):
    for a in range(-132,136,9):
        A=a+R(-1.2,1.2);B=b+R(-1.85,1.85)
        if abs(A)>150-b*.48 or abs(A-street(B))<14 or min(abs(A-z) for z in [-72,-36,31,74])<5.6:continue
        if A<0 and b<46 and A>-29 or 0<A<67 and 18<b<46 or 44<A<66 and b==13:continue
        if any(abs(A-i[0])<8.3 and abs(B-i[1])<6.6 for i in homes):continue
        if random.random()<.16:groves.append([A,B]);continue
        home(A,B,R(5,6.6),R(4,5.45),random.choice([1,2,2]))
for s in [-1,1]:
    for i in range(10):
        A=(157+i*35)*s
        road([(A,float(river(A))+5),(A,float(river(A))+59)],2)
        for j in range(random.randint(3,11)):
            a=A+s*(6+10*(j%3))
            b=float(river(a))+14+(j//3)*12+R(-1,1)
            if abs(a)<500:home(a,b,R(5,7.5),R(4,6),random.choice([1,1,2]))
        groves.append([A-6*s,float(river(A))+15])
# 保留主街与手置店铺。背街先看横巷，渡外散户看河湾，择门前落差小的地。
def resite():
    lanes=[(a,b,c,d,w) for path,w,_ in roads for (a,b),(c,d) in zip(path,path[1:])]
    fixed=[]; plots=[]
    for lot in homes:
        x0,y0=lot[:2]
        (fixed if lot[7]!='民居' or abs(x0-street(y0))<14 else plots).append(lot)
    for lot in plots:
        x0,y0,w,d=lot[:4]
        outer=abs(x0)>150
        near=[s for s in lanes if min(s[0],s[2])-10<x0<max(s[0],s[2])+10
              and min(s[1],s[3])-15<y0<max(s[1],s[3])+15]
        options=[]
        for dx in [0,-1.8,1.8,-3.4,3.4]:
            x=x0+dx
            bank_y=float(river(x))
            if abs(x-street(y0))<14:continue
            for dy in [0,-1.65,1.65,-3.2,3.2]:
                y=y0+dy
                if y-bank_y<9+d/2:continue
                if any(abs(x-a)<(w+u)/2+1.49 and abs(y-b)<(d+v)/2+1.46 for a,b,u,v,*_ in fixed):continue
                walk=20
                for a,b,c,e,width in near:
                    if a==c:
                        if abs(x-a)<(width+w)/2+.35 and min(b,e)-d/2<y<max(b,e)+d/2:break
                        continue
                    t=max(0,min(1,(x-a)/(c-a)))
                    gap=y-(b+t*(e-b))
                    offset=abs(x-a-t*(c-a))
                    if offset<(w+width)/2 and abs(gap)<(d+width)/2+.24:break
                    if gap>0:walk=min(walk,math.hypot(offset,gap-d/2))
                else:
                    elev=[h(x+u,y+v) for u in [-w/2,0,w/2] for v in [-d/2,0,d/2]]
                    rise=max(elev)-min(elev)
                    cost=rise+abs(h(x,y)-h(x,y-d/2-.65))+.08*math.hypot(dx,dy)
                    if outer:cost+=.19*abs(y-bank_y-14-round((y0-bank_y-14)/12)*12-1.5*math.sin(x*.24))
                    else:cost+=.15*abs(walk-2.8)
                    options.append((cost,x,y))
        if options:
            _,lot[0],lot[1]=min(options)
            fixed.append(lot)
    homes[:]=fixed
resite()
for _ in range(500):
    a=R(-146,146);b=R(11,178)
    if abs(a-street(b))<11 or -30<a<0 and b<50 or min(abs(a-z) for z in [-68,-31,24,76,street(b)])<4 or 0<a<64 and b<55 or min(abs(b-z) for z in [23,39,54,72,90,108,126,144,162])<3:continue
    if not any(abs(a-i[0])<i[2]/2+1.6 and abs(b-i[1])<i[3]/2+1.3 for i in homes):groves.append([a,b])
for a,l,w in [(0,4.5,1.14),(-28,6,5),(46,27,4),(62,20,3),(79,14,3),(-184,16,2),(212,16,2),(-354,11,2),(330,20,3)]:
    piers.append([a,float(river(a)),l,w])
# Follow the flanks of the mountain. The gate is below the peak.

print('gate',h(*route[-1]),'peak',h(0,3280),'houses',len(homes))
json.dump(dict(levels=profile[:,2].tolist(),breaks=breaks,homes=homes,roads=roads,piers=piers,route=route,groves=groves),open('data.json','w'),ensure_ascii=False)
