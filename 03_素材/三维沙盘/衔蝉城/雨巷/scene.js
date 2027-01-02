import * as T from 'three'
import {roof} from '../../../../skill/m3d/05_技术实践/可复用代码与测试/雨巷/eaves.mjs'
import {builder} from './geometry.js'
import {m,N,landings} from './anchor.js'
import {body} from '../../共同营造/世界.js'
import {resident} from '../residents.js'
const {PI,cos,sin,abs,min,max}=Math
const oak=0x623736,cedar=0x422731,black=0x211d29,red=0x92362a,ink=0x262335,brass=0xcd8855,
 slate=0x4d5264,plum=0x503542,rope=0x9e7352,paper=0xdfb082,blue=0x254557
const both=[-1,1]
const H=body.shoulder
export function build(scene,paint,deck){
 const {flights,height}=landings(deck)
 let seed=1742
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const pick=a=>a[Math.floor(rand()*a.length)]
 const kit=builder(scene,paint),{quad,box,rod,lathe}=kit
 const drops=[],cover=[],lights=[],blocks=[],cats=[],signs=[]
 const stop=(x,n,w,d)=>blocks.push([x,n,w/2+.092,d/2+.092])
 const addRoof=(x,n,h,w,d,r,angle=0,detail=1,curl=.25,hip=.64)=>{
  return roof(kit,{origin:[x,n,h],span:w,depth:d,rise:r,angle,detail:paint.soft?0:detail,curl,hip,spacing:.136,
   tile:pick([0x424056,0x373b4d,0x2f3447]),lip:0x4f5466,wood:0x2d212b})
 }
 function glow(x,n,y,r=1,color=0xff431e){lights.push([x,n,y,r,color])}
 function lamp(x,n,y,r=1,from=y+.38,light=true){
  const R=.34*H*r,h=H*.5*r
  if(from>y+h)rod([x,n,y+h],[x,n,from],.009,black,4)
  const rows=[]
  for(let j=0;j<=10;j++){
   const t=(j/10-.5)*2
   rows.push([h*t,R*Math.sqrt(1-.80*t*t)])
  }
  lathe(x,n,y,rows,0xff3921,16,5)
  for(const s of both){
   lathe(x,n,y+s*h,[[-.014,.047*r],[.014,.047*r]],black,10,1)
   lathe(x,n,y+s*h,[[-.002,.049*r],[.002,.049*r]],brass,10,1)
  }
  rod([x,n,y-h-.014],[x,n,y-h-.104*r],.016*r,red,5)
  if(!paint.soft&&n<32&&n>-4&&r>.83){
   for(let i=-1;i<=1;i++)rod([x,n,y-h-.039],[x+.019*i+.009,n+.008*i,y-h-(.12+i*.009)*r],.0083,0xb03419,4)
   lathe(x,n,y-h-.038,[[-.01,.016],[.004,.016]],brass,7,1)
  }
  if(light)glow(x,n,y,r)
 }
 function cluster(x,n,h,num=3,r=1){
  for(let j=0;j<num;j++)lamp(x,n,h-j*.375*r,r,h+(j?.265*r:.36)-j*.375*r)
 }
 function windowBay(x,n,z,w,h,side,lit,ornate=true){
  const X=a=>x-a*side
  const panel=(u,y,b,r,d,c,t=1)=>box(X(d),u,y,.029,b,r,c,t)
  panel(n,z,w,h,0,lit?pick([0xef7a43,0xdc5d35,0xffb65e]):0x393043,lit?4:0)
  for(const s of both){
   panel(n+s*w/2,z,.047,h+.07,.028,black)
   panel(n,z+s*h/2,w+.08,.055,.048,oak)
   if(ornate)panel(n,z+s*h*.31,w,.018,.027,cedar)
  }
  const bars=Math.round(w/(ornate?.072:.14))
  for(let j=1;j<bars;j++)panel(n+(j/bars-.5)*w,z,j%3?.012:.027,h,.023,black)
  if(ornate)for(const s of both)for(let j=-2;j<3;j++)panel(n+w*.172*j,z+h*.39*s,.013,.16*h,.019,black)
 }
 function inn(side,start,end,X,levels,tall=1.24,detail=1){
  const s=side,c=(end+start)/2,L=end-start,b=height(c),gap=X*s
  const wall=pick([0x7c5450,0x784b42,0x755754,0x655359,0x594047])
  const nbay=Math.max(2,Math.round(L/1.27))
  box(gap+.486*s,c,b+tall*levels*.5-.58,.972,L,tall*levels+1.16,wall)
  stop(gap+.486*s,c,.972,L)
  const roofLift=levels*tall+b+.05
  addRoof(gap+s*.55,c,roofLift,L*.57+rand()*.25,1.57+rand()*.38,tall*(.72+rand()*.38),PI/2,detail,.26)
  for(let f=0;f<levels;f++){
   const z=b+f*tall
   box(gap-.09*s,c,z+tall-.104,.27,L+.16,.123,cedar,1)
   box(gap-.21*s,c,z+tall-.02,.34,L+.16,.056,brass,1)
   if(f>0){
    box(gap-.31*s,c,z-.044,.71,L+.1,.109,black,1)
    box(gap-.655*s,c,z+.202,.058,L+.12,.044,red,1)
    box(gap-.655*s,c,z+.077,.051,L+.12,.035,cedar,1)
    const m=Math.round(L/.128)
    for(let k=0;k<m;k++)box(gap-.65*s,start+L*k/m,z+.102,.031,.031,.207,k%4?cedar:red,1)
    if(f===levels-1&&levels>=3&&rand()<.67)
     addRoof(gap+.67*s,c,z+.044,L*.58,1.78,.51,PI/2,1,.34)
   }
   for(let j=0;j<=nbay;j++){
    const v=start+L*j/nbay
    box(gap-.094*s,v,z+tall/2,.162,.134,tall+.1,j%2?oak:cedar,1)
    for(let k=0;k<3;k++)box(gap-(.175+.11*k)*s,v,z+tall-.25+.06*k,.34+.16*k,.18+.07*k,.053,k===1?red:cedar,1)
    if(j<nbay){
     const m=v+L/nbay/2,lit=rand()<.46&&f>0
     if(f||j!==Math.floor(nbay/2)){
      windowBay(gap-.025*s,m,z+tall*.555,L/nbay-.184,tall*.595,s,lit,detail===2)
     }else{
      const w=Math.min((body.door.w1+body.door.w2)/2,L/nbay-.142),h=(body.door.h1+body.door.h2)/2
      const t=height(m)
      box(gap-.048*s,m,t+h/2,.109,w+.063,h+.096,black,1)
      for(const k of both){
       box(gap-.12*s,m+k*w*.249,t+h/2,.043,w*.48,h,cedar,1)
       windowBay(gap-.144*s,m+k*w*.249,t+h*.686,w*.434,h*.405,s,(start<2.5||s>0)&&j%2===1,false)
       box(gap-.154*s,m+k*w*.249,t+h*.24,.014,w*.376,h*.33,oak,1)
       box(gap-.175*s,m+k*.036,t+h*.419,.042,.027,.052,brass,1)
      }
     }
    }
   }
  }
 }
 function canopy(s,a,b,w,y,tint){
  // A short independent shed: collect runoff from the actual low edge.
  const x=s*w,z=y+.26,c=(b+a)/2
  const roofPoint=addRoof(s*(w+1.14),c,y,(b-a)/2+.11,1.14,.38,PI/2,2,.36,.79)
  cover.push([x,s*3.4,a,b,y])
  for(let i=0;i<38;i++)drops.push(roofPoint((rand()-.5)*1.96,s))
  const beam=(height,W,D,col)=>box(x+s*.148,c,height,W,b-a+.09,D,col,1)
  beam(y-.115,.133,.098,cedar);beam(y-.077,.185,.031,tint)
  beam(y-.172,.105,.018,brass)
  const posts=Math.ceil((b-a)/2.85)
  for(let j=0;j<=posts;j++){
   const v=a+j*(b-a)/posts,u=x+s*.25,h=height(v,u)
   rod([u,v,h-.14],[u,v,y-.11],.103,cedar,10)
   stop(u,v,.104,.104)
   lathe(u,v,h,[[-.09,.119],[.047,.119],[.083,.079],[.128,.075]],slate,8)
   for(const t of both){
    rod([u,v,y-.47],[u,v+.35*t,y-.134],.059,oak,5)
    box(u,v+.094*t,y-.208,.132,.288,.044,tint,1)
   }
   for(const r of [.17,y-h-.293])lathe(u,v,h+r,[[-.014,.057],[.014,.057]],brass,9,1)
  }
 }
 function crossing(n,y,w){
  const center=y+.76
  box(0,n,center,2*w,1.49,1.52,cedar,1)
  for(const face of both){
   const z=n+face*.75
   box(0,z,center,w*1.97,.042,.78,black)
   box(0,z,center,w*1.88,.069,.5,paper,4)
   for(let j=-24;j<=24;j++)box(w*j/25,z+face*.061,center,.035,.063,.82,black,1)
   for(let j=-4;j<=4;j++)box(w*j/4,z+face*.105,center,.103,.114,1.59,red,1)
   for(const h of [-.71,-.5,.28,.52,.74])box(0,z+face*.086,center+h,w*2,.127,.102,black,1)
   for(const s of both){
    const u=1.69*s
    box(u,z,(y+height(z))/2,.176,.177,y-height(z),oak,1)
    stop(u,z,.18,.18)
    rod([u,z,y-.74],[u-.71*s,z,y],.121,cedar)
    lamp(u*.71,z+face*.154,y-.41,1,y)
   }
  }
  for(let j=-5;j<=5;j++)box(0,n+j*.146,y-.05,w*2,.058,.12,black,1)
  addRoof(0,n,y+1.57,w*1.2,1.38,1.32,0,2,.32)
  cover.push([-w,w,n-1.37,n+1.37,y+1.57])
 }
 function bowl(x,n,h,r,liquid=0x404355){
  lathe(x,n,h,[[0,.58*r],[r*.44,r],[.48*r,r],[.51*r,.91*r],[.144*r,.63*r]],0x69868c,20,7)
  lathe(x,n,h,[[.37*r,0],[.37*r,.83*r]],liquid,20,2)
 }
 function basket(x,n,h,r){
  lathe(x,n,h,[[0,r*.7],[r*.73,r],[r*.74,r*.91],[.01,r*.67],[.01,0]],0xab6e41,19,1)
  for(let j=0;j<7;j++)lathe(x,n,h,[[.12*j*r,r*(.71+j*.051)],[.12*j*r+.006,r*(.71+j*.051)]],0xe0ae66,16,1)
 }
 function fish(x,n,z,a,size=1){
  const v=(u,w,h)=>[x+size*(u*cos(a)-w*sin(a)),n+size*(u*sin(a)+w*cos(a)),z+h*size]
  const body=(u,w,t)=>v(u,sin(t)*w,cos(t)*w+.021)
  const rows=[[-.081,.006],[-.028,.024],[.032,.028],[.062,.02],[.075,.005]]
  for(let j=1;j<rows.length;j++)for(let i=0;i<8;i++){
   const p=i*PI/4,q=p+PI/4
   quad(body(...rows[j-1],p),body(...rows[j],p),body(...rows[j],q),body(...rows[j-1],q),i<4?0x7596a1:0xebceb0,7)
  }
  quad(v(-.08,0,.021),v(-.117,-.022,.015),v(-.11,0,.017),v(-.12,.024,.02),0x798c98,7)
  rod(v(.052,-.018,.038),v(.052,-.018,.044),.009,black,6)
 }
 function stall(s,n,size,soup=false){
  const z=.138,x=1.81*s
  for(const side of both)for(const t of both)box(x+.202*side,n+t*(size/2-.1),.067,.052,.051,.134,oak,1)
  stop(x,n,.54,size)
  for(let k=-2;k<=2;k++)box(x+k*.1,n,z-.022,.098,size,.044,0x976149,1)
  box(x-s*.248,n,z-.029,.029,size,.074,cedar,1)
  for(let j=0;j<Math.floor(size/.109)-1;j++){
   if(!soup&&rand()>.2){
    const yaw=rand()*.56+(s>0?PI:0),scale=.77+rand()*.62
    fish(x-s*.105,n-size/2+.1+j*.109,z+.004,yaw,scale)
   }
  }
  if(soup){
   for(const offset of [-.47,-.22,.03])bowl(x-s*.115,n+offset,z,.099,0xffedc7)
   bowl(x-s*.084,n+.41,z,.151,0xffedc7)
  }
  if(!soup)for(let k=-1;k<=1;k++)basket(x+s*.092,n+size*.36*k,z,.089+rand()*.036)
 }
 // Above the counter a split indigo shop curtain clears a cat carrying a basket.
 function curtain(s,n,z,width,m,tint){
  const x=1.618*s,a=n-width*.5
  rod([x,a-.037,z],[x,n+width*.5+.037,z],.025,rope)
  for(let j=0;j<m;j++){
   const u=a+width/m*j,l=.343+.072*Math.sin(j*2.9)+.018*j
   const P=(t,y)=>[x-.062*s*y+.014*Math.sin(t*7+j*1.3)*y,u+t*(width/m-.013),z-y*l-.018*Math.sin(3*t)*y]
   for(let k=0;k<6;k++){
    const v=k/6,w=v+1/6
    for(const [a,b,dye] of [[0,.86,tint],[.86,.895,paper],[.895,1,tint]])
     quad(P(v,a),P(w,a),P(w,b),P(v,b),dye)
   }
   if(j%2===0){
    const E=(x,y)=>{const p=P(x,y);p[0]-=.007*s;return p}
    quad(E(.31,.43),E(.52,.31),E(.71,.43),E(.52,.55),paper)
   }
  }
 }
 // A sagging mooring cord holds short strips of tied fabric, clear of the stair.
 function cord(n,h,sag){
  const P=t=>[t*2.49,n+.093*Math.cos(t*3.4),h-sag*(1-t*t)+t*.23]
  for(let j=-18;j<18;j++){
   const a=P(j/18)
   rod(a,P((j+1)/18),.012,rope,4)
   if(j%3!==0&&j!==-5)continue
   const [x,v,z]=a,r=.082+.21*rand()
   rod(a,[x,v,z-.069],.006,black,3)
   const q=rand()*.078
   quad([x-.021,v,z-.068],[x+.021,v,z-.068],[x+.025+q,v+.051,z-r-.08],[x-.017+q,v+.051,z-r-.092],pick([red,red,oak,paper,blue]))
  }
 }
 // Wet bamboo and a scatter of fallen leaves. Keep the navigable lane clear.
 function plant(x,n,h,k){
  lathe(x,n,h,[[0,.097],[.157,.159],[.197,.136],[.203,.152],[.209,.115],[.171,0]],0x536464,12,7)
  const base=[x,n,h+.17]
  for(let a=0;a<6;a++){
   const tip=[x+(rand()-.5)*.55,n+(rand()-.5)*.5,h+.31+k*(.4+rand()*.58)]
   rod(base,tip,.012,0x706549,4)
   for(let j=0;j<13;j++){
    const f=rand()*.59,p=tip.map((v,i)=>v+(base[i]-v)*f)
    const t=rand()*PI*2,r=(.104+.139*rand())*k**.42
    const [x1,y1,z]=p
    const Q=(t1,w,h1)=>[x1+r*t1*cos(t)-w*sin(t),y1+r*t1*sin(t)+w*cos(t),z+h1]
    const color=pick([0x607950,0x37544d,0x587467,0x65815c,0x9b9c61])
    quad(p,Q(.411,.015,.038),Q(1,0,-.032),Q(.42,-.015,.038),color,0)
   }
  }
  stop(x,n,.283,.283)
 }
 // Painted cloth is a mesh. Each pennant has a different sewn edge.
 function flag(x,n,h,w,r,text,c,background){
  rod([x-w*.6,n,h+.03],[x+w*.6,n,h+.03],.02,oak)
  rod([x+w*.52*Math.sign(x),n,h+.03],[Math.sign(x)*2.81,n,h+.03],.024,cedar)
  signs.push({x,n,h,w,r,text,c,background})
 }
 function friend(x,n,coat,pose,size,yaw,cloth){
  const h=height(n,x)
  const cat=resident(scene,new T.Vector3(x,h,-n),{coat,cloth,pose,size,yaw,tail:x>0?-1:1})
  cat.root.scale.multiplyScalar(H/.549)
  cat.root.scale.z*=body.length/(.878*(H/.549))
  cat.root.traverse(m=>{if(m.isMesh&&!m.material.transparent)paint.fur(m)})
  cats.push({...cat,x,n,h,size})
  stop(x,n,.315*size,.35*size)
 }
 // The existing centre stair starts north of the market. Do not change its
 // collision surface, its step count, or the east-west lanes between flights.
 function paving(a,b,z,half){
  const y=z+.009
  quad([-half,a,y],[half,a,y],[half,b,y],[-half,b,y],slate,3)
 }
 let ground=N(16.04)
 for(const {i,start,run,rise,bottom,steps} of flights){
  paving(ground,start,bottom,2.32)
  for(let j=0;j<steps;j++){
   const a=start+run*j/steps,top=bottom+(j+1)*rise,w=3*m
   paving(a,a+run/steps,top,w)
   // A thin wet lip catches the sky even from the foot of the flight.
   const front=a-.005
   quad([-w,front,top-rise],[w,front,top-rise],[w,front,top],[ -w,front,top],j%3?slate:0x656273,6)
   quad([-w,front,top],[w,front,top],[w,a,top+.009],[-w,a,top+.009],0x868598,2)
  }
  ground=start+run
  for(const s of both){
   const finish=bottom+steps*rise
   // The existing gate occupies the lower part of the second flight.
   const edge=start+(i===2?2*m:0)
   inn(s,edge+.05,ground-.06,2.04+(i%2)*.15,s<0?3:2,1.27)
   for(let j=0;j<2;j++){
    const a=edge+(ground-edge)*j/2,b=edge+(ground-edge)*(j+1)/2
    const h=height(b-.01)+1.19+(s===1?.18:0)
    canopy(s,a+.03,b-.04,1.08,h,j?red:oak)
    lamp(s*1.046,b-.246,h-.51,.94,h)
    if(s<0||j)cluster(s*1.066,a+.32,h-.44,j?2:1,.78)
   }
   const n=ground+.43
   lamp(s*1.26,n,finish+.393,.88,finish+.524)
   rod([s*1.26,n,finish],[s*1.26,n,finish+.27],.032,oak)
   stop(s*1.26,n,.136,.136)
  }
 }
 paving(ground,N(115.8),height(ground+.1),2.15)
 // Keep the two busy cross-streets open. The old market is to the west.
 for(const s of both){
  inn(s,N(16.24),N(19.33),2.46,s<0?3:2,1.23)
  inn(s,N(21.34),N(23.1),2.52,2,1.19)
  inn(s,N(24.74),N(27.87),2.31,s>0?4:3,1.29)
  canopy(s,N(16.42),N(22.66),1.255,s<0?1.56:2.02,red)
  canopy(s,N(23.2),N(27.82),1.34,s<0?1.65:1.45,blue)
  for(const city of [39.6,62.1,70.36,84.2,91.44,106.3]){
   const n=N(city),z=height(n)
   if(city===62.1&&s>0||city===91.44&&s<0)continue
   inn(s,n-.674,n+.674,2.238,s>0?2:3,1.19)
   canopy(s,n-.713,n+.713,1.32,z+1.62,oak)
   cluster(s*1.28,n-.34,z+1.21,city>85?2:1,.88)
  }
 }
 // The grey walls and gate at 48 already belong to the city.
 cover.push([-3*m,3*m,N(44.5),N(51.5),height(N(44))+6.8*m])
 for(const side of both){
  const n=N(48+side*3.64),z=height(N(44))+6.8*m
  for(const s of both)cluster(s*1.19,n,z-.39,3,.93)
 }
 crossing(N(67.1),height(N(67.1))+2.57,2.52)
 cluster(1.245,1.847,1.527,3)
 cluster(-1.178,1.909,1.072,1)
 cluster(-1.215,3.61,1.07,2,.921)
 cluster(1.29,4.21,.909,1,.882)
 stall(-1,N(22),1.12)
 stall(1,N(22),1.27)
 stall(-1,N(26.32),1.342,true)
 curtain(-1,N(22),1.21,1.028,4,blue)
 curtain(1,N(22),1.59,1.31,5,blue)
 curtain(-1,N(26.48),1.37,1.08,4,red)
 flag(-1.49,1.415,1.31,.271,.533,'魚',0x2b1921,0xc18859)
 flag(1.535,3.05,1.298,.334,.65,'鮮魚',0xffd8a0,blue)
 flag(-1.469,3.221,1.413,.379,.887,'魚白湯',0xffdfa6,red)
 for(const [s,city,text] of [[-1,39,'香盞'],[1,62,'木作'],[-1,84,'盞'],[1,106,'香盞']]){
  const n=N(city)
  flag(s*1.34,n,height(n)+1.42,.355,.67,text,0xffdfa6,blue)
 }
 for(const city of [25,41,87,108]){
  const n=N(city)
  cord(n,height(n)+3.489,.427)
 }
 plant(1.736,1.074,0,.75)
 plant(-1.813,2.644,0,.66)
 for(const [x,n] of [[-1.337,2.284],[1.315,3.624],[1.479,3.941]]){
  basket(x,n,0,.122);stop(x,n,.208,.208)
 }
 friend(-.78,1.604,'ginger','sit',.99,.89,0x274055)
 friend(1.183,2.278,'tux','watch',.842,-.42,0x92442e)
 friend(1.536,3.325,'tabby','curl',1.004,-1.7,0x684031)
 friend(-.79,4.51,'smoke','stand',.87,1.72,0x34515b)
 friend(-1.033,N(41.45),'snow','sit',.91,-3.79,0x742f29)
 friend(.898,N(68.87),'calico','sit',.949,-.86,0x386065)
 friend(-1.205,N(86.417),'seal','sit',1.03,1.18,0x953526)
 friend(-1.041,N(107.09),'marmalade','sit',.83,.78,0x294751)
 for(const {x,n,h,size} of cats)paint.shade(x,n,h,size)
 kit.finish()
 return {lights,cats,cover,drops,blocks,signs,height}
}
