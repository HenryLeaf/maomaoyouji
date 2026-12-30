from PIL import Image,ImageFont,ImageDraw
from functools import lru_cache
import json,math,random
from pathlib import Path
D=json.load(open('data.json'))
ink='#153e3c';paper='#f4efdf';red='#ac482c';cream='#fff6da';gold='#eec079'
@lru_cache(None)
def font(size,s=False):
    return ImageFont.truetype('/usr/share/fonts/opentype/noto/Noto'+('SansCJK-Regular' if s else 'SerifCJK-Bold')+'.ttc',size,index=2)
def text(d,x,y,t,size,c=ink,anchor='mm',halo=None,w=3,s=False):
    d.text((x,y),t,font=font(size,s),fill=c,anchor=anchor,stroke_width=w if halo else 0,stroke_fill=halo)
def line(d,p,c,w):d.line(p,fill=c,width=w,joint='curve')
def scale(d,x,y,l,t,col=ink):
    line(d,[(x,y-11),(x,y),(x+l,y),(x+l,y-11)],col,4)
    line(d,[(x+l*.5,y),(x+l*.5,y-8)],col,3)
    text(d,x+l*.5,y-26,t,23,col,s=True)
def dot(d,x,y,r,c,stroke=None):
    d.ellipse((x-r,y-r,x+r,y+r),fill=c,outline=stroke,width=3)
def render(w,h,cx,cy,k,level):
    def pt(a,b):return (w/2+(a-cx)*k,h/2-(b-cy)*k)
    def box(a,b,W,H):return (*pt(a-W/2,b+H/2),*pt(a+W/2,b-H/2))
    pic=Image.open('relief.jpg').crop((round((2400+cx-w/2/k)/2),round((4100-cy-h/2/k)/2),round((2400+cx+w/2/k)/2),round((4100-cy+h/2/k)/2))).resize((w,h),Image.Resampling.BICUBIC)
    d=ImageDraw.Draw(pic)
    if level==2:
        d.rectangle((0,0,w,h),'#dcd3b5')
        d.rectangle((0,pt(0,0)[1],w,h),'#57989b')
        bay=[pt(-13-2*math.sin((8+34*math.sin(i/50))/10)+10.6*math.cos(i/50),8+34*math.sin(i/50)) for i in range(315)]
        d.polygon(bay,fill='#57989b')
        line(d,[pt(-13-2*math.sin((8+34*math.sin(i/50))/10)+10.6*math.cos(i/50),8+34*math.sin(i/50)) for i in range(-10,169)],'#786d58',5)
        random.seed(3)
        for _ in range(300):
            xx=random.random()*w;yy=random.uniform(pt(0,0)[1],h)
            line(d,[(xx,yy),(xx+random.random()*41,yy)],random.choice(['#70abab','#4a9196']),1)
    for pts,width,kind in D['roads']:
        xy=[pt(*p) for p in pts]
        line(d,xy,'#877657',max(1,round(k*(width+.36))))
        line(d,xy,cream if kind=='main' else '#f6e4b9',max(1,round(k*width)))
    if level==2:
        for a,b in zip(D['roads'][0][0],D['roads'][0][0][1:]):
            for j in range(int(b[1]-a[1])):
                if (a[1]+j)%10<5:continue
                x=a[0]+(b[0]-a[0])*j/(b[1]-a[1])
                line(d,[pt(x-2,a[1]+j),pt(x+2,a[1]+j)],'#99825b',2)
    for a,b in D['groves']:
        for i in range(3):dot(d,*pt(a+i*1.5,b+math.cos(i)*2),max(1,k*2.2),'#66835f','#58714c')
    for a,b,wid,dep,n,_,__,name in D['homes']:
        dark='#344846' if name=='民居' else '#983c25'
        d.rectangle(box(a+.6,b-.7,wid+.6,dep+.6),'#9c906c')
        d.rectangle(box(a,b,wid+.6,dep+.6),dark)
        d.rectangle(box(a,b+dep/4,wid+.6,dep*.5),'#69756b' if name=='民居' else '#d6834e')
        if level==2:
            line(d,[pt(a-wid/2-.5,b),pt(a+wid/2+.5,b)],'#e9c694',2)
    for a,b,l,wid in D['piers']:
        d.rectangle(box(a,b-l/2,wid,l+.4),'#815639')
        if level==2:
            for i in range(int(l)):line(d,[pt(a-wid/2,b-i),pt(a+wid/2,b-i)],'#cc9d6e',2)
    for a,b,l in [(-13,9,7),(-16,24,6),(-3.52,-5.56,5.18),(49,-30,16),(71,-19,12),(-42,-16,11),(25,-33,9),(-228,-104,12),(322,4,13)]:
        d.polygon([pt(a+l*u,b+l*v)for u,v in [(-.5,0),(-.36,.102),(.33,.102),(.5,0),(.34,-.102),(-.36,-.102)]],'#5f432c')
        d.rectangle(box(a,b,l*.46,l*.145),'#efd4a1')
    if level==0:
        xy=[pt(*p) for p in D['route']]+[]
        for color,size in [(ink,12),(cream,8),(red,5)]:line(d,xy,color,size)
        for b in range(-4,-219,-26):line(d,[pt(0,b),pt(0,b-13)],cream,4)
        for x,y,t in [(380,390,'雾  霭  山'),(1830,270,'北 面 绝 壁'),(1970,1420,'南  麓')]:
            text(d,x,y,t,82 if x==380 else 44,cream,halo=ink,w=3)
        for a,b,dx,dy,name in [(0,3280,124,-95,'云猫峰  2,500 m'),(-56,2760,-146,38,'山门'),(-3,2140,226,-20,'短脊石阶'),(228,2391,195,-40,'山腰折道'),(-101,1100,-164,-29,'林间缓坡'),(-16,1980,-185,-76,'观云台'),(146,801,174,-45,'南路'),(-82,414,-177,-82,'栗树宽坡'),(0,90,-310,-42,'山下镇'),(0,-14,325,-82,'雾月渡')]:
            xx,yy=pt(a,b);X=xx+dx;Y=yy+dy
            path=[(xx,yy),(xx+dx*.55,Y),(X,Y)]
            line(d,path,ink,7);line(d,path,cream,3)
            dot(d,xx,yy,11,red,cream)
            if b==3280:d.polygon([(xx-21,yy+13),(xx,yy-26),(xx+21,yy+13)],ink,cream,width=4)
            text(d,X+(14 if dx>0 else -14),Y,name,52 if b in [3280,90,-14] else 40,cream,'lm' if dx>0 else 'rm',ink,4)
        text(d,560,2234,'清  水  江',48,cream,halo='#236774')
        line(d,[(675,2212),(769,2212),(749,2199)],cream,5)
        text(d,1390,2184,'横 渡',29,cream,halo=ink)
        for xx in [130,2270]:
            for yy in [120,2280]:
                line(d,[(xx-12,yy),(xx+12,yy)],cream,2);line(d,[(xx,yy-12),(xx,yy+12)],cream,2)
        text(d,2224,151,'北',38,cream,halo=ink,w=2)
        d.polygon([(2224,190),(2197,307),(2224,277),(2251,307)],cream,ink,width=2)
        d.polygon([(2224,190),(2224,277),(2251,307)],ink)
        d.rounded_rectangle((116,129,696,206),radius=7,fill=ink)
        scale(d,150,188,500,'1 公里',cream)
        text(d,2170,2282,'等高距 100 米',31,cream,halo=ink,w=2,s=True)
    if level==1:
        x1,y1,x2,y2=box(17,70,205,226)
        d.rectangle((x1,y1,x2,y2),outline=red,width=4)
        text(d,x2+16,y1+2,'02',26,red,'lt',paper,s=True)
        for a,b,t in [(-298,127,'上游住家'),(294,166,'下游住家'),(-115,203,'青石坡街'),(3,-88,'雾 月 渡')]:
            text(d,*pt(a,b),t,33,ink,halo=paper)
        text(d,*pt(-292,-75),'清水江  →',33,cream,halo='#306b6e',w=2)
        scale(d,54,79,200*k,'200 米',cream)
    if level==2:
        for a,b in [(-1,51.4),(-1,65.4),(2.3,79.4),(3.8,93.4)]:
            for side in [-1,1]:
                d.rectangle(box(a+side*1.73,b,1.25,2.6),'#b6522c' if side<0 else '#25716c')
        for a,b,dx,dy,t in [(-9,52,-120,-2,'后街客栈'),(-8,65,-125,-36,'竹器铺'),(6,65,78,-24,'蓝记'),(14,37,71,-40,'鱼市'),(10,13,39,70,'香盏肆'),(36,13,61,-47,'货棚'),(-13,18,-110,17,'回水湾'),(-28,-5,-72,41,'低水阶'),(0,-4,0,86,'雾月渡短栈'),(62,-17,32,63,'客货船埠'),(3,79,-85,-33,'青石坡街'),(-1,52,142,7,'出山集'),(53,31,55,-51,'运货坡道')]:
            xx,yy=pt(a,b);X=xx+dx;Y=yy+dy
            line(d,[(xx,yy),(X,Y)],ink,3);dot(d,xx,yy,6,red,paper)
            text(d,X,Y,t,29,ink,'mm' if dx==0 else ('lm' if dx>0 else 'rm'),paper,4)
        scale(d,45,h-37,k*20,'20 米',cream)
    return pic
canvas=Image.new('RGB',(3950,2520),paper);d=ImageDraw.Draw(canvas)
canvas.paste(render(2400,2400,0,1700,.5,0),(60,60))
canvas.paste(render(1360,560,0,48,1.16,1),(2526,624))
canvas.paste(render(1360,910,17,28,6.6,2),(2526,1338))
for x,y,w,h in [(60,60,2400,2400),(2526,624,1360,560),(2526,1338,1360,910)]:
    d.rectangle((x-1,y-1,x+w,y+h),outline=ink,width=3)
def tx(x,y,t,n,c=ink,s=False):text(d,x,y,t,n,c,'lm',s=s)
tx(2530,115,'猫 猫 游 记    /    云 山 州                                       地 理 图 稿     03',34,ink,True)
line(d,[(2526,179),(3886,179)],ink,3)
tx(2525,292,'雾霭山与清水江',116)
tx(2532,425,'山下镇   ·   雾月渡',56,red)
def section(y,n,title,sub):
    line(d,[(2526,y-66),(3886,y-66)],ink,2)
    tx(2530,y,n,42,red,True);tx(2620,y,title,46)
    text(d,3882,y,sub,30,ink,'rm',s=True)
section(558,'01','沿江聚落','沿岸约 1,000 米    /    横渡约 220 米')
section(1274,'02','街巷与船埠','主街净宽 4.2 米    /    集市街净宽 7.5 米')
line(d,[(2532,2320),(2614,2320)],red,7)
tx(2634,2319,'南路',33)
d.rectangle((2780,2305,2822,2332),'#ad522f');tx(2844,2319,'店铺与客栈',33)
d.rectangle((3120,2305,3162,2332),'#364947');tx(3182,2319,'民居',33)
tx(3472,2319,'北向上   ·   江水向东',32)
tx(2532,2419,'尺度试用稿   /   南路水平里程约 9.8 公里，窄脊段约 210 米。',32,red,True)
canvas.save('atlas.png');canvas.resize((1316,840),Image.Resampling.LANCZOS).save('preview.jpg',quality=92)
