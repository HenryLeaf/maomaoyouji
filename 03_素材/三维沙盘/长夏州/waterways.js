// 世界坐标东 +x、南 +z。三个旧街心只平移，不缩放。相对里程是这次踏勘假设。
import {onBoard} from './landing.js'
import {creek,ponds,bank,river,deck,blocks,surface,landings} from './map.js'
const {abs,sin,cos,hypot,min,max,PI}=Math
export const city=[0,0],mill=[2160,0],lake=[940,1820]
export const districts=[city,mill,lake]
export const bounds=[660,2230,4200,2570]
export function place([a,b],x,z){return [a+x,b+z]}
export const toWorld=(zone,[x,y,z])=>[x+zone[0],y,z+zone[1]]
// 仅供旧街心的手工构件归位。地形、航线和新街坊直接在米制坐标中生长。
export const origin=(x,z)=>z<-31&&x>3?mill:z>22||x>41?lake:city
export const zoneAt=(x,z)=>z>1000?lake:x>1350?mill:city
export function terrace(work,zone){
 const shift=([x,y,z])=>[x+zone[0],y,z+zone[1]]
 const wrap=fn=>(x,y,z,...args)=>fn(x+zone[0],y,z+zone[1],...args)
 return {box:wrap(work.box),ball:wrap(work.ball),put:(k,...args)=>work.put(k,...shift(args),...args.slice(3)),
  beam:(a,b,...args)=>work.beam(shift(a),shift(b),...args)}
}
export function centres(w){
 const pieces=districts.map(zone=>terrace(w,zone)),at=(x,z)=>pieces[districts.indexOf(origin(x,z))]
 return {put:(k,x,y,z,...p)=>at(x,z).put(k,x,y,z,...p),box:(x,y,z,...p)=>at(x,z).box(x,y,z,...p),
  ball:(x,y,z,...p)=>at(x,z).ball(x,y,z,...p),beam:(a,b,...p)=>at(a[0],a[2]).beam(a,b,...p)}
}
const clamp=u=>min(1,max(0,u))
const smooth=u=>clamp(u)**2*(3-2*clamp(u))
function blend(x){
 const u=x>1200?x-mill[0]:x
 return smooth((abs(u)-82)/225)
}
export function clearRiver(x){
 const u=x>1200?x-mill[0]:x
 return (1-blend(x))*river(u)+blend(x)*(-27+24*sin(x/172)-13*cos(x/91))
}
export const halfWidth=x=>14+blend(x)*(18+7*sin(x/142))
export const approach=z=>lake[0]+54+(17*sin(z/63)+5*sin(z/32))*smooth((-z+lake[1]-20)/92)
// 分汊在老柳上游汇入莲溪。给老窗的船留一条弯，离开窗口后才没进花里。
export const turns=[[-67,54],[-59,46],[-51,31],[-42,23],[-30,18],[-14,23],[0,18],[12,24],[22,23],[30,22.92],[36,24],[44,34],[50,36],[56,30],[62,32],[67,33.5],[74,37],[81,40],[89,48],[98,57]]
export function spline(keys,z){
 let i=1
 while(i<keys.length-1&&keys[i][0]<z)i++
 const a=keys[max(0,i-2)],b=keys[i-1],c=keys[i],d=keys[min(i+1,keys.length-1)]
 const h=c[0]-b[0],t=clamp((z-b[0])/h)
 return b[1]+(c[1]-b[1])*t*t*(3-2*t)+t*(1-t)*h*((1-t)*(c[1]-a[1])/(c[0]-a[0])-t*(d[1]-b[1])/(d[0]-b[0]))
}
export const bend=z=>spline(turns,z)
export const other=z=>bend(z)-6.45*Math.sin(Math.PI*clamp((z-46)/16))**2
const foot=(x,z,a,b,w,d)=> (hypot((x-a)/w,(z-b)/d)-1)*min(w,d)
export function pool(x,z){
 let v=z<2?Infinity:abs(x-(z<=82?creek(z):57))-2.45
 if(z>82)v=max(v,z-100)
 if(z>=-72&&z<103){
  const w=2.31+.41*cos(z*.17)
  v=min(v,max(abs(x-bend(z))-w,-z-67,z-98))
 }
 for(const p of ponds)v=min(v,foot(x,z,...p))
 return v
}
// 河边的老街各沿一条支汊延伸。支汊与清水江交接，尽头留回水湾。
export const arms=[-394,-264,-132,113,248,392].map((x,i)=>({x,n:i%2?126:161,s:i%2?191:140,w:3.9+i%3,phase:5*i}))
export const armX=(a,z)=>a.x+11*sin(z*.043+a.phase)+.074*z
export function shoreAt(x,z){
 let d=abs(z-clearRiver(x))-halfWidth(x)
 if(x>-470&&x<470&&z>-185&&z<211){
  d=min(d,hypot(x+32,max(0,z-9.2,-z-22))-2.8)
  for(const a of arms){
   if(abs(a.x-x)>56)continue
   let t=min(a.s,max(-a.n,z))
   d=min(d,hypot(x-armX(a,t),z-t)-a.w)
  }
 }
 if(x>lake[0]-200&&x<lake[0]+270&&z>-34){
  const a=x-lake[0],b=z-lake[1]
  if(b<2)d=min(d,abs(x-approach(z))-min(8,2.45+max(0,-b)*.053))
  if(b>=-74&&b<119)d=min(d,pool(a,b))
 }
 return d
}
export const floorAt=(x,z)=>max(-2.6,min(bank,shoreAt(x,z)*.69))
export function localBlocks(){
 return blocks.map(o=>{const zone=origin(o.x,o.z);return {...o,x:o.x+zone[0],z:o.z+zone[1]}})
}
export function footing(plots){
 return function stand(x,z){
  const [a,b]=zoneAt(x,z),u=x-a,v=z-b
  if(a===lake[0]&&u>48&&u<60&&v>15&&v<68){
   const y=deck(u,v);if(y!==undefined)return y
  }
  if(a===0){
   // 柳根处两只小猫所有睡姿的外沿。退回青石路即可绕行。
   if(((x+36.045)/.275)**2+((z+7.255)/.345)**2<1)return NaN
   const onboard=onBoard(x,z)
   if(onboard!==undefined)return onboard
   if(abs(z+78)<.608||abs(z-49)<.608)for(const bridge of crossings){
    if(abs(z-bridge.z)<.608&&abs(x-bridge.x)<=bridge.half)return bridgeFloor(bridge,x)
   }
   if(abs(x)<.91&&abs(z+24)<=17||abs(x+32)<=4.5&&(abs(z+4)<.7||abs(z-6)<.7))return deck(x,z)
   for(const [p,q,len,sign] of landings)if(sign<0&&abs(x-p)<.82&&(z-q)*sign>=-.1&&(z-q)*sign<len-.08)return .565
  }
  if(a===mill[0]&&abs(u-24)<.82&&v>=-36.66&&v<-31.34)return .565
  if(shoreAt(x,z)<.84)return NaN
  if(plots?.blocked(x,z))return NaN
  if(origin(u,v)===zoneAt(x,z)&&(
   a===0&&u>-64&&u<4&&v>-13.5&&v<15||
   a===mill[0]&&abs(u-24)<18&&abs(v+44)<14||
   a===lake[0]&&u>6&&u<87&&v>12&&v<85)){
   return surface(u,v)
  }
  return bank
 }
}

export const crossings=arms.flatMap(a=>[-78,49].map(z=>({x:armX(a,z),z,half:a.w+2.2})))
export function bridgeFloor(b,x){
 return .56+1.15*(1-((x-b.x)/b.half)**2)
}
export function buildCrossings(w){
 for(const b of crossings){
  const n=Math.ceil(b.half*5),dx=2*b.half/n
  for(let i=0;i<n;i++){
   const x=b.x-b.half+(i+.5)*dx,y=bridgeFloor(b,x)
   const roll=Math.atan2(bridgeFloor(b,x+dx/2)-bridgeFloor(b,x-dx/2),dx)
   w.box(x,y-.061,b.z,dx/Math.cos(roll)+.006,.119,1.41,0x97988b,0,0,roll)
   for(const k of [-1,1]){
    w.box(x,y+.156,b.z+.666*k,dx/Math.cos(roll)+.008,.055,.057,0x704731,0,0,roll)
    if(i%3===0)w.box(x,y+.09,b.z+.666*k,.076,.235,.076,0x734b32)
   }
   if(abs(x-b.x)>b.half-2.79)w.box(x,(y-1.56)/2,b.z,dx,y+1.46,1.3,0x757b6e)
  }
 }
}
