import * as T from 'three'
import {body} from '../共同营造/世界.js'
import {creek,river,farewell} from './map.js'
import {oak,timber,PI,sin,cos} from './craft.js'
export function boats(scene,cat){
 const hull=new T.BoxGeometry(),paint=new Map()
 function boat(kind,pattern,flag=false){
  const {length:L,width:W,depth:D,draft}=body[kind]
  const g=new T.Group()
  scene.add(g)
  function part(x,y,z,w,h,d,color,rx=0,rz=0){
   if(!paint.has(color))paint.set(color,new T.MeshLambertMaterial({color}))
   const o=new T.Mesh(hull,paint.get(color))
   o.position.set(x,y-draft,z);o.rotation.set(rx,0,rz);o.scale.set(w,h,d)
   o.receiveShadow=true;g.add(o)
   return o
  }

  for(let i=0;i<13;i++){
   const u=(i-6)/6,w=W*(1-.69*u**4),z=u*L*6/13
   part(0,D*.42,z,w*.91,D*.84,L/13+.001,oak)
   for(let k of [-1,1])part(k*w*.454,D*.63,z,.075*w,D*.74,L/13+.001,timber)
  }
  const top=.84*D-draft
  const roof=W*.66
  if(pattern){
   for(const s of [-1,1])for(const k of [-1,1])part(s*W*.39,D+roof/2-.04,k*.18*L,.037,roof+.07,.037,timber)
   for(let i=-4;i<=4;i++){
    const a=i*.31
    part(sin(a)*W*.45,D+roof+.45*W*(cos(a)-.42),0,.15*W,.023,.41*L,i%2?pattern:0xffdea4,0,-a)
   }
  }
  const mark=[part(0,D+.11,L*.407,.026,.27,.026,timber)]
  for(let k=-1;k<=1;k++)mark.push(part(.069*k,D+.25-.04*Math.abs(k),L*.408,.082,.154,.029,k?0xff89a3:0xffede0,0,-k*.74))
  mark.forEach(p=>p.visible=flag);g.userData.mark=mark
  cat(0,top,L*.281,'ginger','sit',.76,0,g)
  if(pattern)cat(0,top,-.078*L,'socks','sleep',.82,0,g)
  return g
 }
 const friend=boat('family',null)
 const barges=[0,1,2,3].map((_,i)=>boat(i===0?'passenger':'ferry',[0xc95540,0x348779,0xbd563e,0x427a96][i]))
 const lotus=boat('skiff',0xb97253)
 const waiting=cat(0,0,0,'patches','sit',.68,PI/2)
 const runner=cat(0,0,0,'patches','stand',.68,0)
 const head=runner.children.find(o=>o.children.length===2)
 head.rotation.order='YXZ'
 const feet=runner.children.find(o=>o.geometry?.attributes.color&&o.position.lengthSq()===0)
 // The common cat faces across its front paws while sitting, along its back when running.
 const points=feet.geometry.attributes.position,legs=[]
 for(let i=0;i<points.count;i++){
  const x=points.getX(i),y=points.getY(i),z=points.getZ(i)
  if(y<.129&&Math.abs(x)>.055)legs.push([i,x,y,(x*z>0?0:Math.PI)+(x<0?.8:0)])
 }
 function escort(z,sign){
  const f=farewell(z,sign),phase=f.distance*PI*2/.53
  waiting.visible=!f.running;runner.visible=f.running
  const o=f.running?runner:waiting
  o.position.set(f.x,f.y,f.z)
  if(!f.running){
   o.rotation.x=Math.atan(.0672*(54-f.x))
   return
  }
  runner.rotation.y=f.angle
  runner.rotation.z=f.x>=49?Math.atan(.0672*(54-f.x))*cos(f.angle):0
  head.userData.travel=true
  head.rotation.y=1.4
  head.position.y=.336+.013*cos(phase*2)
  for(const [i,x,y,shift] of legs){
   const w=Math.min(1,(.129-y)*9.2)
   points.setX(i,x+.071*w*sin(phase+shift))
   points.setY(i,y+.042*w*Math.max(0,cos(phase+shift)))
  }
  points.needsUpdate=true
 }
 return (t,sky)=>{
  const z=42+31*sin(t*.036-1)
  const dz=cos(t*.036-1),sign=dz<0?-1:1
  friend.position.set(creek(z),0,z)
  friend.rotation.y=Math.atan2(creek(z+.05)-creek(z-.05),.1)+(sign<0?PI:0)
  escort(z,sign)
  lotus.position.set(32+1.7*sin(40*.29),0,40)
  barges.forEach((b,i)=>{
   const x=-32+25*sin(.02*t+i*PI/2)
   b.position.set(x,0,river(x)+6-i*3.8)
   b.rotation.y=Math.atan2(1,5*cos(x/27)/27)+(cos(.02*t+i*PI/2)<0?PI:0)
   b.userData.mark.forEach(p=>p.visible=sky===2)
  })
 }
}
