import * as T from 'three'
import {roof} from '../../../../skill/m3d/05_技术实践/可复用代码与测试/雨巷/eaves.mjs'
import {builder} from './geometry.js'
import {runs,run,rise,count,rail,height} from './street.js'
import {body} from '../../共同营造/世界.js'
import {resident} from '../residents.js'
const {PI,cos,sin,abs,min,max}=Math
const oak=0x623736,cedar=0x422731,black=0x211d29,red=0x92362a,ink=0x262335,brass=0xcd8855,
 slate=0x4d5264,plum=0x503542,rope=0x9e7352,paper=0xdfb082,blue=0x254557
const both=[-1,1]
const H=body.shoulder
export function build(scene,paint){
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
  box(gap+1.38*s,c,b+tall*levels*.5-.58,2.76,L,tall*levels+1.16,wall)
  const roofLift=levels*tall+b+.05
  addRoof(gap+s*1.25,c,roofLift,L*.57+rand()*.25,2.3+rand()*.44,tall*(.72+rand()*.38),PI/2,detail,.26)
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
      const t=height(m,s*2)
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
 function pavilion(x,n,base,W,D,floors,tall,detail=0){
  const wall=pick([0x664650,0x7c514d,0x483445,0x915143])
  if(n!==25.77){const depth=Math.max(4,base+2);box(x,n,base-depth*.5,W*1.32,D*1.42,depth,slate)}
  for(let i=0;i<floors;i++){
   const y=base+tall*i,w=W*(1-.11*i),d=D*(1-.11*i)
   box(x,n,y+tall*.455,w*1.24,d*1.21,tall*1.14,wall)
   for(const s of both){
    box(x,n+s*.61*d,y+tall*.58,w*1.26,.09,tall*.36,black)
    for(let j=-5;j<=5;j++){
     const u=x+w*j*.118
     box(u,n+s*d*.631,y+tall*.51,.105,.14,tall,red,1)
     if(j<5&&rand()<.37)box(u+w*.06,n+s*d*.623,y+tall*.58,w*.077,.037,tall*.237,paper,4)
    }
   }
   for(let j=0;j<3;j++)box(x,n,y+tall*(.79+j*.069),w*(1.34+j*.15),d*(1.4+j*.15),tall*.062,j===2?oak:black,1)
   addRoof(x,n,y+tall,w,d,i===floors-1?tall*1.1:tall*.54,0,detail,i===floors-1?.31:.46,.62)
  }
 }
 // Long silhouettes above the saddle. They belong to the upper town.
 for(let j=0;j<3;j++)for(let i=-4;i<=4;i++){
  const x=i*8+rand()*2,n=38+j*11+rand()*4
  const h=-1.29+j*3.18+rand()*1.77
  pavilion(x,n,h,3.8+rand()*2.5,3.26,1+Math.floor(rand()*2),1.53)
 }
 pavilion(-10.4,48,1.54,9.09,5.45,2,2.16,1)
 pavilion(11.2,55,5.73,10.44,5.42,3,2.03)
 pavilion(-13.94,62,7.42,14.71,7.52,3,2.67)
 pavilion(4.2,82.4,9.29,21.33,8.46,2,4.1)
 pavilion(-2.24,64,9.14,5.18,4.71,6,2.37)
 for (const s of both)pavilion(s*29,73,11.46,12.6,6.48,3,3.53)
 rod([-2.24,64,25.2],[-2.24,64,28.81],.184,slate)
 for(let j=1;j<5;j++)lathe(-2.24,64,26.33+j*.39,[[-.14,.13],[0,.51-j*.054],[.129,.138]],brass,10)
 for(const s of both){
  for(let j=-3;j<8;j++){
   const n=j*5.55
   pavilion((7.6+rand()*2)*s,n,height(n)-.91,3.11,3.26,2+Math.floor(rand()*3),1.53)
  }
  for(let i=0;i<5;i++)pavilion(i*5.4*s,-13-rand()*5,-.3,3.27,2.83,1+Math.floor(rand()*3),1.46)
 }
 for(const s of both){
  const row=s<0?[-8,-3.7,2.91,6.08,9.54,13.41,17.61,21.32,24.37,28.11,32.71]:
   [-8,-2.04,3.4,7.73,9.89,13.28,17.31,21.8,24.41,27.54,33.5]
  for(let j=1;j<row.length;j++){
   const base=j<=4?2.57:2.18
   const levels=(s<0?[3,3,2,4,3,2,3,4,3,2]:[2,2,4,2,2,4,2,3,2,3])[j-1]
   inn(s,row[j-1],row[j],base+rand()*.47,levels,1.14+rand()*.33,j<=5?2:1)
  }
 }
 // Brackets, split awnings, alternating low and high edges.
 canopy(-1,-4.11,1.94,1.23,1.54,red)
 canopy(-1,2.09,5.35,1.31,1.32,blue)
 canopy(-1,5.8,9.62,1.36,1.87,red)
 canopy(1,-2.96,2.42,1.26,1.96,red)
 canopy(1,2.88,7.07,1.3,1.51,blue)
 canopy(1,7.12,9.47,1.37,1.23,oak)
 for(const s of both)for(let j=0;j<runs.length;j++){
  const a=runs[j]+.16,b=(runs[j+1]||30.8)-.09
  if((j===2&&s>0)||(j===4&&s<0))continue
  canopy(s,a,b,1.43+(j%2)*.09,height(b)+1.36+rand()*.42,j%2?red:oak)
  lamp(s*1.42,b-.41,height(b)+.83,.9,height(b)+1.32)
 }
 // The two sides of the covered crossing are high above the first flight.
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
    box(u,z,y-1,.176,.177,2.08,oak,1)
    stop(u,z,.18,.18)
    rod([u,z,y-.74],[u-.71*s,z,y],.121,cedar)
    lamp(u*.71,z+face*.154,y-.41,1,y)
   }
  }
  for(let j=-5;j<=5;j++)box(0,n+j*.146,y-.05,w*2,.058,.12,black,1)
  addRoof(0,n,y+1.57,w*1.2,1.38,1.32,0,2,.32)
  cover.push([-w,w,n-1.37,n+1.37,y+1.57])
 }
 crossing(15.97,3.55,2.85)
 pavilion(-.91,25.77,5.82,5.84,2.45,2,1.69,1)
 // The pitched roof of the upper gate spans the open gallery.
 // The lane opens towards the far, higher neighbourhood.
 for (const s of both){
  const x=s*1.94
  box(x,31.7,4.908,.124,.124,2.36,cedar,1)
  rod([x,31.7,5.8],[s*1.09,31.7,5.8],.067,black)
  cluster(1.21*s,31.7,5.45,s>0?3:2,.88)
 }
 for(let i=-4;i<=4;i++){
  pavilion(3.83*i,37.72+Math.abs(i)*.5,-.44,2.86,2.49,2,1.15,1)
 }

 for(const s of both){
  for(const f of both){
   const n=25.77+f*1.45,x=1.97*s
   box(x,n,4.28,.21,.24,3.7,cedar,1)
   rod([x,n,4.75],[x-s*.83,n,5.76],.14,red)
   lamp(x*.67,n+f*.02,5.13,1,5.8)
  }
  box(s*3.48,25.77,4,2.74,3.44,3.63,slate)
 }
 for(let i=-6;i<=6;i++)box(0,25.77+i*.244,5.74,5.1,.191,.177,black,1)
 cover.push([-3,3,24.1,27.44,5.82])
 for(const s of both)for(const [n,h] of [[-3.16,.5],[1.88,.47],[5.12,.495],[7.67,.481],[9.22,.479]]){
  const x=s*(1.57+rand()*.25)
  if((s>0&&n===1.88)||(s<0&&n===5.12)||n===9.22)continue
  lamp(x,n,h-.137,.83,h,n<0)
  rod([x,n,0],[x,n,.215],.043,black)
  stop(x,n,.125,.125)
 }
 cluster(1.258,1.716,1.516,3,.995)
 cluster(-1.17,1.74,1.032,1)
 cluster(-1.2,3.72,.856,1,.975)
 cluster(1.23,5.76,1.148,2,.887)
 cluster(-1.31,8.37,1.163,2,.87)
 cluster(1.38,9.11,.85,1,.94)
 cluster(-1.27,-2.67,1.03,2,.93)
 cluster(1.3,-1.79,1.21,1)
 for(let i=0;i<11;i++){
  const n=i*3.4-3,x=i%2===0?1.98:-2.01
  cluster(x,n,height(n)+2.23+i%3*.17,i%3===0?3:1,.86)
 }
 function well(x,n,h,r){
  lathe(x,n,h,[[0,.58*r],[r*.44,r],[.48*r,r],[.51*r,.91*r],[.144*r,.63*r]],0x69868c,20,7)
  lathe(x,n,h,[[.37*r,0],[.37*r,.83*r]],0x404355,20,2)
 }
 function barrel(x,n,h,r){
  lathe(x,n,h,[[0,.86*r],[.97*r,r],[1.86*r,r*.832],[1.86*r,0]],rope,12,1)
  for(let j=0;j<4;j++)lathe(x,n,h,[[r*(.11+.516*j),r*(j%3?.991:.894)],[r*(.21+.516*j),r*(j%3?.991:.894)]],black,12)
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
 function stall(s,n,size){
  const z=.138,x=1.81*s
  for(const side of both)for(const t of both)box(x+.202*side,n+t*(size/2-.1),.067,.052,.051,.134,oak,1)
  stop(x,n,.54,size)
  for(let k=-2;k<=2;k++)box(x+k*.1,n,z-.022,.098,size,.044,0x976149,1)
  box(x-s*.248,n,z-.029,.029,size,.074,cedar,1)
  for(let j=0;j<Math.floor(size/.109)-1;j++){
   if(rand()>.2)fish(x-s*.105,n-size/2+.1+j*.109,z+.004,rand()*.56+(s>0?PI:0),.77+rand()*.62)
  }
  for(let k=-1;k<=1;k++)basket(x+s*.092,n+size*.36*k,z,.089+rand()*.036)
 }
 stall(-1,.84,1.83);stall(1,3.98,1.98);stall(-1,7.21,1.33)
 for(let i=0;i<19;i++){
  const s=pick(both),n=-3+12.4*rand(),x=s*(2.22+rand()*.204),r=.112+rand()*.083
  barrel(x,n,0,r);stop(x,n,2*r,2*r)
 }
 for(const [x,n] of [[-1.34,2.32],[-1.24,2.51],[1.4,1.82],[1.61,7.8],[-1.39,9.2],[-1.55,12.19]]){
  const z=height(n,x)
  basket(x,n,z,.109);stop(x,n,.207,.207)
  if(n<10)fish(x,n,z+.049,n*.618)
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
 curtain(1,4.325,1.289,1.386,6,blue)
 curtain(-1,.364,1.175,1.436,5,0x37495a)
 curtain(-1,7.59,1.34,1.81,5,0x993e28)
 curtain(1,19.41,3.21,1.49,4,0x835244)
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
 cord(6.31,3.846,.46);cord(21.89,5.268,.591);cord(28.88,6.43,.459)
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
 for(const [x,n,k] of [[-1.882,2.779,.61],[1.859,1.2,.88],[1.837,6.057,.59],[-1.742,8.94,.98],[-1.509,16.12,.81],[1.58,20.71,.745],[-1.428,23.74,.628],[-1.437,30.394,.91],[1.794,30.42,1.32]])plant(x,n,height(n,x),k)
 for(let j=0;j<139;j++){
  const n=-1+rand()*32.4,x=pick(both)*(.3+rand()*1.57),y=height(n,x)+.005
  quad([x,n,y],[x+.023,n+.014,y+.006],[x+.048,n-.015,y],[x+.013,n-.014,y],pick([red,brass,rope,0x9b6334]))
 }
 // Painted cloth is a mesh. Each pennant has a different sewn edge.
 function flag(x,n,h,w,r,text,c,background){
  rod([x-w*.6,n,h+.03],[x+w*.6,n,h+.03],.02,oak)
  rod([x+w*.52*Math.sign(x),n,h+.03],[Math.sign(x)*2.81,n,h+.03],.024,cedar)
  signs.push({x,n,h,w,r,text,c,background})
 }
 flag(-1.596,1.568,1.235,.234,.488,'魚',0x2b1921,0xc18859)
 flag(1.59,3.482,1.218,.329,.647,'鮮魚',0xffd8a0,blue)
 flag(-1.54,6.42,1.46,.42,.779,'酒',0xffdfa6,red)
 flag(-1.45,12.15,1.996,.337,.678,'香盞',0xefe1b7,blue)
 flag(1.4,18.57,3.166,.357,.697,'盞',0xffd8a0,blue)
 flag(1.417,28.09,4.97,.29,.6,'木作',0xffe7af,red)
 // Backs of the stalls and bollards, where the walk starts and ends.
 pavilion(.91,-9.54,-.14,5.87,2,2,1.52,1)
 for(let j=-5;j<=5;j++){
  const x=j*.47
  box(x,-5.44,.18,.06,.08,.36,oak,1)
  box(x,31.75,3.863,.079,.078,.239,red,1)
 }
 for(const h of [.12,.32]){
  box(0,-5.44,h,5.04,.053,.05,oak,1);box(0,31.75,3.744+h*.643,5.04,.071,.062,cedar,1)
 }
 // Shelter and a woodworker's table on the landing.
 for(const n of [8.24,13.49,20.94,30.62]){
  const z=height(n),s=n>30?1:-1
  for(let i=0;i<6;i++)box(s*1.482,n+i*.055,z+.023,.43,.054,.044,i%2?0xa16544:0xdaae6d,1)
  well(s*1.395,n+.031,z+.045,.062)
  if(n===30.62){
   for(let i=-4;i<=4;i++)box(s*1.468+i*.04,n+.148,z+.069,.008,.226,.018,oak,1)
   for(const k of both)box(s*1.468,n+.148+k*.101,z+.076,.394,.018,.023,cedar,1)
  }
 }
 // Under the bridge the lane is dark enough to see individual paper lights.
 for(const n of [12.78,13.03,18.94,20.07,23.72,27.19,30.21]){
  const s=n===12.78||n===23.72?1:-1
  lamp(s*1.32,n,height(n)+.37,.91,height(n)+.50)
  rod([s*1.32,n,height(n)],[s*1.32,n,height(n)+.219],.037,black)
  stop(s*1.32,n,.17,.17)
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
 friend(-.781,1.511,'ginger','sit',1,.85,0x274055)
 friend(1.337,3.27,'tux','watch',.85,-.42,0x92442e)
 friend(-2.183,3.97,'calico','sit',1.11,1.4,0x294751)
 friend(1.564,6.705,'tabby','curl',1.02,-1.7,0x684031)
 friend(-.69,8.42,'smoke','stand',.886,1.62,0x34515b)
 friend(-1.18,12.39,'snow','sit',.94,-3.79,0x742f29)
 friend(-.48,16.645,'ginger','stand',.68,2.64,0x8a6948)
 friend(-1.209,19.72,'calico','sit',1.05,1.72,0x386065)
 friend(1.512,23.36,'tux','sit',1.08,-.87,0x91382e)
 friend(-1.161,30.88,'seal','sit',1.1,2.54,0x953526)
 friend(-1.204,-3.421,'marmalade','nap',1.09,2,0x4c4942)
 for(const {x,n,h,size} of cats)paint.shade(x,n,h,size)
 // Slabs are indexed in the same coordinates as the walkable surface.
 function paving(a,b,h){
  box(0,(a+b)/2,h-.175,6,b-a,.35,0x555165,3)
  for(const s of both)for(let j=a+.32;j<b;j+=.64)
   box(s*2.132,j,h+.016,.308,.634,.042,slate,2)
 }
 let a=-8,z=0
 for(const f of runs){
  paving(a,f,z)
  for(let j=0;j<count;j++){
   const end=f+run*j
   box((rail-3)/2,end+run/2,z+rise*(j+1)-.088,rail+3,run,.176,slate,3)
   box((rail-3)/2,end+.016,z+rise*(j+1)-.016,rail+3,.036,.024,0x79828a,2)
  }
  const end=f+run*count*1.74,top=z+rise*count
  quad([rail,f,z],[3,f,z],[3,end,top],[rail,end,top],slate,3)
  for(const s of [rail,2.15])rod([s,f,z+.024],[s,end,top+.024],.074,slate,6,2)
  box((rail-3)/2,(end+f+run*count)/2,top-.157,rail+3,end-f-run*count,.314,slate,3)
  for(const u of [f,end])rod([rail,u,height(u,rail+.01)],[rail,u,height(u,rail+.01)+.156],.054,oak)
  rod([rail,f,z+.159],[rail,end,top+.159],.037,cedar)
  for(let j=0;j<count;j++)box(rail,f+(j+.5)*run,z+rise*(j+1)/2,.056,run+.003,(j+1)*rise,slate)
  a=end;z=top
 }
 paving(a,32.08,z)
 kit.finish()
 return {lights,cats,cover,drops,blocks,signs}
}
