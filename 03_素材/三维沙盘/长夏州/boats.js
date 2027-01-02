import * as T from 'three'
import {body} from '../共同营造/世界.js'
import {creek,river,farewell} from './map.js'
import {berth} from './landing.js'
import {lake} from './waterways.js'
import {lotusCourse} from './course.js'
import {oak,timber,PI,sin,cos} from './craft.js'
export function boats(scene,cat){
 const pond=new T.Group()
 pond.position.set(lake[0],0,lake[1]);scene.add(pond)
 const hull=new T.BoxGeometry(),paint=new Map()
 function boat(kind,pattern,parent=scene){
  const {length:L,width:W,depth:D,draft}=body[kind]
  const g=new T.Group()
  parent.add(g);g.name=kind
  function part(x,y,z,w,h,d,color,rx=0,rz=0){
   if(!paint.has(color))paint.set(color,new T.MeshLambertMaterial({color}))
   const o=new T.Mesh(hull,paint.get(color))
   o.position.set(x,y-draft,z);o.rotation.set(rx,0,rz);o.scale.set(w,h,d)
   o.receiveShadow=true;g.add(o)
   return o
  }

  for(let i=0;i<13;i++){
   const u=(i-6)/6,w=W*(1-.69*u**4),z=u*L*6/13
   part(0,D*.42,z,w*.91,D*.84,L/13,oak)
   for(let k of [-1,1])part(k*w*.4625,D*.63,z,.075*w,D*.74,L/13,timber)
  }
  const top=.84*D-draft
  const covered=kind==='ferry'
  const post=D*.84,clear=.71
  if(covered){
   for(const side of [-1,1])for(const end of [-1,1]){
    part(side*W*.38,post+clear/2,end*.18*L,.037,clear,.037,timber)
   }
   for(let i=-4;i<=4;i++){
    const a=i*.285
    part(sin(a)*W*.439,post+clear+.439*W*(cos(a)-.46),0,.145*W,.023,.41*L,i%2?pattern:0xffdea4,0,-a)
   }
  }else part(0,post+.006,.17*L,.38,.012,.6,0xe1c58a)
  const mark=[]
  if(covered){
   mark.push(part(0,D+.11,L*.407,.026,.27,.026,timber))
   for(let k=-1;k<=1;k++)mark.push(part(.069*k,D+.25-.04*Math.abs(k),L*.408,.082,.154,.029,k?0xff89a3:0xffede0,0,-k*.74))
  }
  g.userData.mark=mark
  // 尾部低支点，橹柄向内。桨叶入水时向后，出水时向前。桥下收回。
  const oars=[]
  for(const side of covered?[-1,1]:[1]){
   const pin=new T.Group(),edge=side*.33*W
   const reach=covered?.77:.57
   part(edge,D-.016,-.276*L,.052,.123,.052,0x543220)
   pin.position.set(edge,D-draft+.049,-.276*L);g.add(pin)
   function blade(at,length,width){
    const piece=new T.Mesh(hull,paint.get(timber))
    piece.scale.set(length,.028,width)
    piece.position.x=side*at;pin.add(piece)
   }
   blade((reach-.21)/2,reach+.21,.031);blade(reach-.088,.18,.106)
   oars.push({pin,side})
  }
  g.userData.stroke=(t,fold=0,speed=1)=>{
   for(const {pin,side} of oars){
    const phase=t*3.42
    pin.rotation.order='YXZ'
    pin.rotation.y=side*(.62*sin(phase)*speed*(1-fold)+fold*1.4)
    pin.rotation.z=-side*((.29+.49*cos(phase))*speed*(1-fold)-fold*.09)
   }
  }
  g.userData.rower=cat(0,top,-.184*L,'ginger','sit',.95,-PI/3,g)
  if(pattern)g.userData.guest=cat(0,top+(covered?0:.012),.095*L,'socks',covered?'sleep':'loaf',.88,0,g)
  return g
 }
 const moored=boat('family',null)
 moored.position.set(berth.x,0,berth.z)
 moored.userData.stroke(0,1)
 const friend=boat('family',null,pond)
 // 一圈的两股船流在老埠两头回转，远客走的大船不塞在这条水巷里。
 const barges=[0,1,2,3].map(i=>boat('ferry',[0xc95540,0x348779,0xbd563e,0x427a96][i]))
 const lotus=boat('family',0xb97253)
 const waiting=cat(0,0,0,'patches','sit',.68,PI/2,pond)
 const runner=cat(0,0,0,'patches','stand',.68,0,pond)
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
 const canal=lotusCourse()
 function update(t,sky,aboard){
  const z=42+31*sin(t*.036-1)
  const dz=cos(t*.036-1),sign=dz<0?-1:1
  friend.position.set(creek(z),0,z)
  // 双头小舟在两端收橹、倒行，船体不瞬间掉头。
  friend.rotation.y=Math.atan2(creek(z+.05)-creek(z-.05),.1)
  const fromArch=Math.min(...[18,34,50,66].map(k=>Math.abs(z-k)))
  friend.userData.stroke(t*sign,Math.max(0,Math.min(1,(2.5-fromArch)/1.4)),Math.min(1,Math.abs(dz)*3))
  escort(z,sign)
  const state=aboard||canal.at(canal.length*(.5+.5*sin(t*.014+.35)))
  lotus.position.set(state.x,0,state.z);lotus.rotation.y=state.yaw
  lotus.userData.stroke(aboard?t:t*Math.sign(cos(t*.014+.35)),0,aboard?state.speed:Math.min(1,Math.abs(cos(t*.014+.35))*4))
  lotus.userData.guest.visible=!aboard
  barges.forEach((b,i)=>{
   const at=harbour(t*.026+i*PI/2)
   b.position.set(at.x,0,at.z);b.rotation.y=at.yaw
   b.userData.stroke(t+i)
   b.userData.mark.forEach(p=>p.visible=sky===2&&i%2===0)
  })
 }
 return Object.assign(update,{lotus,friend,barges,moored})
}
export function harbour(a){
 // 两头留出整段半圆，弯内半径大过整条船。
 const d=((a/(2*PI))%1+1)%1*(80+2*PI*4.05),arc=PI*4.05
 let X,Z,angle
 if(d<40){X=d-55;Z=4.05;angle=0}
 else if(d<40+arc){angle=(d-40)/4.05;X=-15+4.05*sin(angle);Z=4.05*cos(angle)}
 else if(d<80+arc){angle=PI;X=-15-(d-40-arc);Z=-4.05}
 else{angle=PI+(d-80-arc)/4.05;X=-55+4.05*sin(angle);Z=4.05*cos(angle)}
 const x=X,z=river(x)+Z
 return {x,z,yaw:Math.atan2(cos(angle),cos(angle)*5*cos(x/27)/27-sin(angle))}
}
