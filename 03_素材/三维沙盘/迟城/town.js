import {size,floor,ground,lane,PI,sin,cos,max,hypot,abs} from './atlas.js'
import {reseed,put,box,beam,post,local,shadow,detail,rnd,rand,pick,tint,geo,shape} from './parts.js'
import {elm,leaves} from './land.js'
const wood=0x603623,stone=0x827660
// Tile courses follow two gently bowed slopes. Both ends rise above the street.
function roofShape(){
 const p=[],c=[],f=[],n=38
 for(const side of [-1,1])for(let j=0;j<=5;j++){
  const t=j/5
  for(let i=0;i<=n;i++){
   const x=i/n-.5,z=side*.5*t,y=(1-t)**1.44+.139*(2*x)**6*(.5+.5*t)
   const v=p.length/3
   p.push(x,y,z);c.push(...tint(0xffffff,(i%2?.66:.91),i%2?.77:1.16).toArray())
   if(i&&j)for(const a of [[v-n-2,v-1,v],[v,v-n-1,v-n-2]])f.push(...(side>0?a:a.reverse()))
  }
 }
 return geo(p,f,c)
}
shape.tile=roofShape()
// Close the two gables under the curved roof. Keep a slight overlap under the tiles.
function gable(){
 const p=[],f=[]
 for(const side of [-1,1]){
  for(let j=-6;j<=6;j++){
   const n=p.length/3,z=j/12,t=Math.abs(z)*1.6
   p.push(side*.5,0,z,side*.5,(1-t)**1.44+.022,z)
   if(j>-6)for(const a of [[n-2,n-1,n],[n,n-1,n+1]])f.push(...(side>0?a:a.reverse()))
  }
 }
 return geo(p,f)
}
shape.gable=gable()
function sideWall(s,w,h,d,n,rise){
 const x=s*w*.5,[ww,wh]=size.window
 box(x,h/2,0,.055,h,.061,wood)
 box(x,.036,0,.05,.074,d,stone)
 box(x,h-.065,0,.068,.082,d,wood)
 box(x,h+rise*.46,0,.052,rise*.96,.052,wood)
 for(const k of [-1,1]){
  const z=k*d*.242
  for(let i=0;i<n;i++){
   const y=h*(i+.45)/n
   box(x,y,z,.068,wh+.079,ww+.083,wood)
   put('light',x+.032*s,y,z,.019,wh,ww,0xfcd59b)
   detail(()=>{
    for(let j=-1;j<=1;j++)box(x+.046*s,y,z+j*ww*.25,.018,wh,.012,wood)
    box(x+.047*s,y+.046,z,.019,.011,ww,wood)
    box(x+.033*s,y-wh*.5-.026,z,size.sill,.033,ww+.12,wood)
   })
  }
  for(let j=0;j<4;j++){
   const v=t=>[x+s*.008,h+rise*((1-t*.8)**1.44-.011),k*d*.5*t]
   beam(v(j/4),v((j+1)/4),.046,wood)
  }
 }
}
export function roof(w,d,h,b=.7,trim=wood){
 const slate=pick([0x3e4650,0x3f4247,0x454a51,0x383e48,0x484c51])
 put('tile',0,h,0,w,b,d,slate)
 box(0,h-.046,0,w-.06,.078,d-.05,trim)
 box(0,h+b,0,w*.85,.077,.066,0x282d34)
 for(const s of [-1,1]){
  beam([s*w*.41,h+b,0],[s*w*.53,h+b+.113,0],.072,0x33363c)
  box(0,h-.032,d*.5*s,w*.89,.067,.061,0x27292b)
  for(const k of [-1,1]){
   beam([k*w*.428,h-.027,s*.5*d],[k*w*.5,h+.049,s*.5*d],.052,0x292d33)
   for(const a of [0,1,2]){
    const side=t=>[k*w*.498,h+b*((1-t)**1.44+.139*(.5+.5*t)),s*d*.5*t]
    beam(side(a/3),side((a+1)/3),.04,0x272f35)
   }
  }
  detail(()=>{for(let i=-18;i<=18;i+=2){
   const xx=i/38,yy=h+b*.139*(2*xx)**6
   beam([xx*w,yy+.076,s*.399*d],[xx*w,yy+.006,s*.504*d],.027,0x414953)
  }})
 }
}
export function lantern(x,y,z,r=.08){
 const col=pick([0xdd632a,0xbd3618,0xffab4c])
 put('globe',x,y,z,r,r*1.21,r,col)
 post(x,y-1.53*r,z,r*.24,r*.55,0x94290e)
 post(x,y+1.08*r,z,r*.44,r*1.45,wood)
 detail(()=>{for(let j=-1;j<=1;j++)put('rim',x,y+j*r*.66,z,r*(j?.834:1.01),r,r*(j?.834:1.01),0x8c3113,0,PI/2)})
}
function facade(w,h,d,levels,shop){
 const z=d/2+.016
 for(const x of [-w*.48,w*.48])box(x,h/2,z,.067,h,.072,wood)
 const [dw,dh]=size.door,[ww,wh]=size.window
 box(0,.04,z,w,.08,.046,stone)
 box(0,dh/2,z+.024,dw,dh,.041,0x312320)
 for(const s of [-1,1]){
  box(s*(dw+.036)/2,dh/2,z+.056,.036,dh,.064,wood)
  detail(()=>{box(s*(dw/2+.125),dh/2,z+.053,.188,dh,.023,0x88543a)
   for(const j of [-1,1])box(s*(dw/2+.125),dh/2+dh*.31*j,z+.068,.19,.024,.02,wood)})
 }
 box(0,dh+.032,z+.05,dw+.15,.064,.065,wood)
 for(let l=0;l<levels;l++){
  const y=h*(l+.46)/levels
  box(0,h*(l+.927)/levels,z,w,.078,.09,wood)
  for(const s of (l?[0,-1,1]:[-1,1])){
   const x=s*.315*w
   box(x,y,z,ww+.086,wh+.09,.055,0x59301d)
   put('light',x,y,z+.031,ww,wh,.018,pick([0xfac994,0xfde7ae,0xffdda6]))
   detail(()=>{
    for(let k=-1;k<=1;k++)box(x+ww*.25*k,y,z+.048,.012,wh,.02,wood)
    box(x,y+.046,z+.049,ww,.011,.02,wood)
    box(x,y-wh*.5-.015,z+.021,ww+.09,.028,size.sill,wood)
   })
  }
 }
 if(shop){
  const cloth=pick([0xa94223,0xdfb373,0x497974,0xe5d5a5,0x466275])
  const sw=w*.79
  box(0,.798,z+.34,sw,.022,.73,cloth,0,.18)
  box(0,.68,z+.682,sw,.112,.018,cloth)
  box(0,.645,z+.694,sw,.012,.012,0xf9cb89)
  for(const s of [-1,1]){
   post(s*(sw/2-.055),0,z+.63,.019,.78,wood)
   lantern(s*sw*.36,.56,z+.74,.068)
  }
 }else if(rnd()<.44)lantern(.37,.584,z+.143,.062)
}
let original=0
function house(x,z,ang,w,d,n,shop=false){
 original++
 const h=.95*n+.115,step=size.step[1],q=ground(x,z)
 const y=max(q,ground(x-.9,z-.91),ground(x+.9,z+.91),ground(x+.9,z-.91),ground(x-.9,z+.91))+.02
 const coat=pick([0xf1dab6,0xf1dfc9,0xe4cba4,0xd9c6ac,0xe6cfa4,0xe6dbc4])
 local(x,y,z,ang,()=>{
  box(0,-.24,0,w+.04,.48,d+.04,stone)
  box(0,h/2,0,w,h,d,coat)
  shadow(0,-.018,0,w*1.82,d*1.83)
  facade(w,h,d,n,shop)
  for(let i=1;i<n;i++){
   box(0,.95*i,0,w+.142,.095,d+.12,wood)
   box(0,.95*i+.012,0,w+.21,.056,d+.22,0x394047)
  }
  for(const s of [-1,1]){
   box(w*.482*s,h/2,-d/2,.074,h,.075,wood)
   box(w*.257*s,h*.56,-d*.502,.39,.296,.033,wood)
   put('light',w*.257*s,h*.56,-d*.515,.315,.235,.041,0xf6d298)
  }
  if(shop||n===1){
   box(0,step*.45,d*.5+.125,.57,step*.9,.208,stone)
   box(0,.007,d*.5+.284,.49,.019,.157,stone,0,.176)
  }
  const rise=.54+.056*d
  put('gable',0,h-.013,0,w,rise,d,coat)
  for(const s of [-1,1])sideWall(s,w,h,d,n,rise)
  roof(w+.43,d+.55,h,rise)
 })
}
export function buildTown(){
 // 固定原来那 63 栋房屋的随机序列，地形加宽不改变旧街坊。
 original=0;reseed(795288748)
 const lots=[]
 // Long yards open between the market and the water. Only the centre-facing shops
 // touch the winding lane. The rows behind them turn towards the two side streets.
 for(const z of [-19,-15.7,-12.42,-5.78,-1.97,1.97,5.8,12.6,16.38,20.05]){
  for(const sign of [-1,1]){
   const x=lane(z)+sign*(z===1.97||z===-1.97?3.84:3.22)
   if(!(z===1.97&&sign===-1))house(x,z,-sign*PI/2,rand(2.51,2.86),2.22,pick([1,2,2]),true)
   lots.push([x,z])
   const stations=sign===1?[7.55,11.3,15.2,19.35,23.5]:[-5.96,-9.75]
   for(const a of stations){
    if(abs(a-x)<3.27||abs(z)<7&&(a>5&&a<13||a<0&&z===-1.97))continue
    if(abs(z)>15&&rnd()<.26||a>19&&rnd()<.38)continue
    if(a===-9.75&&abs(z)>13)continue
    const yaw=z>9||z>-9&&z<0?PI:0
    house(a+rand(-.15,.15),z+rand(-.14,.14),yaw+rand(-.084,.084),rand(2.63,3.07),rand(1.85,2.06),pick([1,1,2,2,2,3]),false)
    lots.push([a,z])
   }
  }
 }
 for(const j of [-1,1]){
  for(let i=0;i<9;i++){
   const x=rand(-5,19),z=j*rand(24,30)
   if(abs(x-lane(z))<3.5 || abs(x-4)<3 || lots.some(p=>hypot(x-p[0],z-p[1])<4.4)||ground(x,z)<1.4)continue
   house(x,z,rand(-.52,.52),2.92,2.07,pick([1,2]));lots.push([x,z])
  }
 }
 house(-9.65,-1.96,-PI*.5,2.72,2.28,1)
 // Side wings of the well court, behind the cloth shop.
 for(const z of [-5.4,2.1]){
  house(7.03,z,PI*.5,2.86,1.87,1)
  house(13.04,z,-PI*.5,2.83,1.92,2)
 }
 for(const z of [-7.34,-.57,5.64]){
  const y=floor
  box(10,y+.312,z,4.22,.64,.105,0xe5d4ac)
  box(10,y+.654,z,4.37,.076,.225,0x39414a)
 }
 // Shade is discontinuous. Open courts at the back let the low autumn sun through.
 const trees=[[-.15,0,6.1],[3.22,-7.98,6.1],[-2.25,9.83,5.65],[-11.94,4.06,6.8],
  [-12.18,-4.47,6.55],[-15.16,-1.87,5.6],[-13,11.89,7.81],[8.64,.48,5.63],[11.28,6.81,5.74],
  [6.36,13.88,6.08],[1.23,-17.52,6.91],[4.12,19.43,6.12],[4.33,10.55,5.67],
  [14.88,-8,7.3],[-8.1,-10.04,6.4],[-2.93,-9.64,5.34],[6.26,-9.85,5.83]]
 for(const [x,z,h] of trees)elm(x,z,h,true)
 for(const z of [-22.8,-17.51,-13.92,-7.65,-3.93,0,3.91,7.78,10.18,14.36,18.06,22.64]){
  for(let x=-12;x<25;x+=rand(3.87,7.4)){
   const b=z+rand(-.43,.43)
   if(abs(lane(b)-x)<2.55||x>6&&x<15&&abs(z)<7||trees.some(t=>hypot(x-t[0],z-t[1])<4.3))continue
   if(lots.some(([u,v])=>abs(x-u)<1.77&&abs(b-v)<1.41))continue
   if(abs(z)>16&&x<-8)continue
   elm(x,b,rand(4.2,7.18))
  }
 }
 for(let j=0;j<14;j++){
  const a=rand(-2.7,2.8),x=6+cos(a)*rand(21,25),z=sin(a)*rand(21,25)
  if(x< -10||abs(x-3)<2.8||abs(z-9)<1.4||abs(z+9)<1.4||lots.some(([u,v])=>hypot(x-u,z-v)<2.5))continue
  elm(x,z,rand(4.13,7.9))
 }
 for(const [x,z] of trees)leaves(x,null,z,116,2.45)
 return original
}
