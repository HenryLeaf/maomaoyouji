import boats from './资产/舟行.json' with {type:'json'}
import {scene,T,body,box,oval,cup,plate,block,cat,lamp,season,moving,PI,abs,cos,sin,mesh,wood,tree,fish} from './craft.js'
import {ground,south} from './land.js'
export function boat(type,x,z,speed){
 const {length:L,width:W,depth:D,draft}=body[type],top=D-draft
 const g=new T.Group();scene.add(g)
 const B=(x,y,z,w,h,d,c,rx=0,rz=0)=>box(x,y,z,w,h,d,c,0,rx,rz,g)
 const p=[],col=[],ix=[]
 for(let i=0;i<=16;i++){
  const u=i/8-1,v=u**4,w=W*.5*(1-.84*v),y=.28*D*v
  for(const [edge,h] of [[-1,D],[-.6,0],[.6,0],[1,D]]){
   const j=p.length/3
   p.push(u*L/2,h+y-draft,w*edge)
   col.push(.256,.104,.052)
   if(i&&edge!==-1)ix.push(j,j-1,j-5,j,j-5,j-4)
  }
  B(u*(L/2-L/34),top-.055+y,0,L/17,.069,2*w,0xb5804a)
  for(const s of [-1,1])B(u*(L/2-L/34),top+y,s*w,L/16,.047,.046,0x673925)
 }
 mesh(p,col,ix,g)
 if(type==='cargo'||type==='passenger'){
  B(-.13*L,top+.44,0,L*.36,.95,W*.77,0x966544)
  B(-.13*L,top+.53,0,L*.32,.42,W*.78,0x392d2b)
  for(let i=-2;i<=2;i++)B((-.13+i*.07)*L,top+.51,0,.053,.72,W*.8,wood)
  for(const s of [-1,1])B(-.13*L,top+1.02,s*W*.23,L*.43,.09,W*.51,0x3e5452,.36*s)
  B(.14*L,top+1.95,0,.078,4,.078,wood)
  for(let i=0;i<5;i++)B(.14*L-.11*i,top+3.82-.024*i,0,.12,.162,.026,0xbf5432)
  cat(L*.26,top-.01,W*.24,type==='cargo'?'snow':'ginger','sit',.3,1,.98,g)
 }
 g.position.set(x,0,z)
 if(speed)moving.push(t=>{g.position.x=x+((t*speed+86)%172)-86;g.position.y=.007*sin(1.7*t)})
}
export function life(){
 for(const a of boats)boat(a.type,...a.start,a.mps)
 const y=ground(0,113.5)
 plate(0,y+.078,113.5,1.6,1.25,0xbba481,.21)
 cat(-.35,y+.08,113.5,'patches','loaf',3.04,1,.24)
 box(.067,y+.085,113.26,.47,.012,.51,0xffebbe)
 for(let i=0;i<5;i++)box(-.04+i*.055,y+.093,113.24,.049,.002,.18,0x876a4c)
 cat(.5,y+.08,113.68,'ginger','sit',-2.9,.74,-.37)
 // Market and tea ledge, sharing the south-facing bench.
 for(let j=0;j<4;j++){
  const x=-9+3*j,z=-36,y=ground(x,z)+.13
  plate(x,y,z,2.32,1.55,0xb69976,.22)
  for(let s of [-1,1])for(let v of [-1,1])box(x+s*.98,y+.58,z+v*.59,.057,1.19,.057,wood)
  box(x,y+1.18,z,2.5,.066,1.87,[0xa34e34,0xd9ad60,0x4a7b75,0xe3c99c][j],0,.067)
  for(let i=0;i<5;i++){
   const u=x-.68+i*.17
   if(!j)fish(u,y+.012,z+.28)
   if(j===1)box(u,y+.05,z,.085,.09,1.15,0x81944a)
   if(j===2)cup(u,y+.07,z,.135,.133,.135,0x865239)
   if(j===3)box(u,y+.074,z,.146,.15,.42,0x7d827f)
  }
  cat(x+.57,y,z-.22,['tux','chestnut','socks','peach'][j],'loaf',.25,1,-.11)
  block(x,z,2.32,1.55);shelter(x,z,1.25,.93,y+1.15)
 }
 const x=10,z=-36,h=ground(x,z)+.082
 plate(x,h,z,5,3,0xa5794e,.26)
 for(let a of [-2.24,0,2.24])for(let b of [-1.34,1.34])box(x+a,h+.72,z+b,.112,1.5,.112,wood)
 for(let b of [-1,1])box(x,h+1.68,z+.88*b,5.68,.13,1.94,0x374c54,0,.35*b)
 shelter(x,z,2.84,1.79,h+1.39)
 for(let i=0;i<3;i++){
  const u=x+1.43*i-1.42
  plate(u,h+.085,z,.86,.36,wood)
  for(let s of [-1,1])cup(u+s*.18,h+.114,z,.132,.056,.132,0x9ac5b8)
  cat(u,h,z-.42,['honey','blue','snow'][i],i===2?'loaf':'sit',.65,1,-.36)
 }
 const a=x+1.56
 box(a,h+1.26,z+1.59,.61,.041,.047,wood)
 box(a,h+.866,z+1.59,.51,.772,.024,0x216585)
 oval(a,h+.767,z+1.611,.213,.164,.015,0xffe0a2)
 for(let i=-1.5;i<=1.5;i++)oval(a+.068*i,h+.941-.036*i*i,z+1.61,.058,.087,.017,0xffe0a2)
 lamp(x-1.7,h+1.21,z+1.42)
 cat(2,ground(2,-102),-102,'chestnut','sleep')
}
import {shelters} from './craft.js'
function shelter(...a){shelters.push(a)}
