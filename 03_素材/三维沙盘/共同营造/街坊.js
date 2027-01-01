// Local axes u along the ridge, v towards the river. One batch per material and primitive.
import {body} from './世界.js'
import {sample} from './河岸.js'
export function street(T,scene,p){
 const {s,bridge:b,height,road}=p
 const {PI,atan,hypot,abs,max}=Math
 const material=new T.MeshStandardMaterial({roughness:.9})
 const buckets=new Map(),unit=new T.Object3D()
 function add(type,c,x,y,z,w,h,d,yaw=0,tilt=0){
  if(!buckets.has(type))buckets.set(type,[])
  unit.position.set(x,y,z);unit.scale.set(w,h,d);unit.rotation.set(tilt,yaw,0,'YXZ')
  unit.updateMatrix()
  buckets.get(type).push([unit.matrix.clone(),new T.Color(c)])
 }
 const box=(...v)=>add('box',...v)
 const wood=s.wood,dark=0x352d2a
 for(const h of p.houses){
  const {w,d,k,storey,pitch}=h,H=storey+(h.upper?1.06:0)
  const put=(u,y,v,a,l,b,c,tilt=0,type='box')=>add(type,c,h.x-k*v,h.floor+y,h.z+k*u,a,l,b,-k*PI/2,tilt)
  for(const part of h.parts)put(...part)
  put(0,H/2,0,w,H,d,s.wall)
  const f=d/2,door=body.door
  put(0,door.h2/2,f+.01,door.w2,door.h2,.044,dark)
  for(const sign of [-1,1]){
   put(sign*(w/2-.045),H/2,f,.1,H,.11,wood)
   put(sign*(door.w2+.044)/2,door.h2/2,f+.024,.044,door.h2,.065,wood)
   const u=sign*w*.307
   put(u,.71,f+.026,.67,.49,.06,dark)
   put(u,.71,f+.059,.57,.4,.02,h.lit?0xf8dc9c:0x96a09a,0,h.lit?'glass':'box')
   put(u,.71,f+.08,.032,.43,.04,wood)
   put(u,.415,f+.12,.77,.085,.32,wood)
   put(u,.72,-f-.015,.58,.4,.04,wood)
   put(0,H*.86,sign*f,w+.1,.083,.095,wood)
  }
  // A dry raised seat beside the entry, resting on two stones.
  const seat=h.side*w*.307
  for(const side of [-1,1]){
   const u=seat+side*.25
   const foot=height(h.front-k*.4,h.z+k*u)-h.floor-.12
   put(u,foot/2,.4+f,.13,-foot,.18,0x796556)
  }
  put(seat,-.035,f+.285,.72,.07,.59,wood)
  put(seat,1.025,f+.32,.92,.053,.74,s.roof,.18)
  for(const i of [-1,1])put(seat+i*.34,.97,f+.2,.046,.074,.4,wood)
  if(h.upper){
   put(0,storey,f+.09,w+.21,.11,.32,wood)
   for(const i of [-1,0,1]){
    put(i*w*.29,storey+.5,f+.05,.52,.57,.12,dark)
    put(i*w*.29,storey+.5,f+.123,.44,.48,.036,0xd9c499,0,'glass')
    put(i*w*.29,storey+.5,f+.15,.035,.5,.043,wood)
   }
  }
  put(0,door.h2+.035,f+.04,door.w2+.16,.07,.08,wood)
  const run=f+s.eave,rise=f*pitch
  // Close both gables with a triangular prism.
  put(0,H,0,w,rise,d,s.wall,0,'gable')
  for(const a of [-1,1]){
   const angle=a*atan(pitch)
   put(0,H+rise-run*pitch/2+.048,a*run/2,w+.38,.094,hypot(run,run*pitch),s.roof,angle,'roof')
   put(0,H-s.eave*pitch,a*run,w+.42,.1,.09,wood)
  }
  put(0,H+rise+.104,0,w+.51,.103,.129,dark)
  if(p.kind==='坡岸')put(w*.28,H+rise,.46,.26,1.05,.31,0x77635c)
  if(p.kind==='水湾'){
   put(0,1.09,f+.48,w+.22,.069,1.15,s.roof,.116)
   for(const a of [-1,1]){
    const u=a*w*.438,foot=height(h.front-k*.86,h.z+k*u)-h.floor-.12
    put(u,(1.06+foot)/2,f+.86,.075,1.06-foot,.075,wood)
   }
  }
 }
 for(const k of [-1,1]){
  for(let j=-99;j<=99;j++){
   const z=j*.3,x=road(k,z),dx=road(k,z+.15)-road(k,z-.15)
   box(j%3?0xb2a08b:0xa69889,x,height(x,z)-.028,z,1.04,.096,hypot(.3,dx)+abs(dx)*.18,atan(dx/.3))
  }
 }
 // Along the water the bank breaks into shingle and reeds.
 for(let j=0;j<370;j++){
  const z=sample('z'+j)*66-33,k=j%2?-1:1
  if(abs(z)<.9)continue
  const x=p.shore(k,z)+(sample('x'+j)-.42)*.59,t=.12+.43*sample('r'+j)
  add('rock',j%3?0x877c69:0xa99783,x,height(x,z),z,t,t*.54,t*.82,j)
 }
 const span=b.right-b.left,mid=(b.right+b.left)/2
 for(const a of [-1,1]){
  box(wood,mid,b.y-.14,a*.47,span,.15,.12)
  const bays=Math.ceil(span/2.6)
  for(let i=0;i<=bays;i++){
   const x=b.left+span*i/bays,y=height(x,a*.47)-.15
   box(wood,x,(b.y+y)/2,a*.47,.154,b.y-y,.154)
   box(wood,x,b.y+.17,a*.57,.065,.38,.075)
  }
  box(wood,mid,b.y+.36,a*.57,span+.1,.055,.064)
 }
 const count=Math.ceil(span/.19)
 for(let j=0;j<count;j++)box(j%4?0xab8056:0x99714e,b.left+(j+.5)*span/count,b.y-.035,0,span/count-.004,.07,b.width)
 for(const {x,y,z,size:t,reed,conifer} of p.trees){
  if(reed){add('reed',0x9e9e51,x,y+.18,z,.18,.74*t,.18);continue}
  box(wood,x,y+.51*t-.16,z,.16,1.45*t,.16)
  for(let j=0;j<3;j++){
   const a=sample(x+'/'+j)*6
   if(conifer)add('pine',[0x274b41,0x396552,0x4a7257][j],x,y+t*(1.1+j*.51),z,(1.35-j*.26)*t,1.72*t,(1.35-j*.26)*t)
   else add('leaf',[0x57733d,0x76934f,0x90a454][j],x+Math.cos(a)*.35*t,y+(1.24+j*.26)*t,z+Math.sin(a)*.35*t,1.34*t,1.31*t,1.41*t)
  }
 }
 const g=new T.Shape()
 g.moveTo(-.5,0);g.lineTo(.5,0);g.lineTo(0,1);g.closePath()
 const prism=new T.ExtrudeGeometry(g,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateY(PI/2)
 const seasons={}
 for(const [key,list] of buckets){
  const geom=key==='gable'?prism:(key==='leaf'||key==='rock')?new T.DodecahedronGeometry(.5):['pine','reed'].includes(key)?new T.ConeGeometry(.5,1,8):new T.BoxGeometry()
  const mat=material.clone(),batch=new T.InstancedMesh(geom,mat,list.length)
  list.forEach(([m,c],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,c)})
  batch.castShadow=batch.receiveShadow=true;scene.add(batch)
  seasons[key]=(color,glow)=>{list.forEach(([,c],i)=>batch.setColorAt(i,color?new T.Color(color):c));batch.instanceColor.needsUpdate=true;mat.emissive.set(glow||0)}
 }
 return (season,night)=>{
  seasons.leaf?.([0x97b958,0,0xcb793d,0x908879][season])
  seasons.roof?.(season===3?0xd6e1ec:0)
  seasons.glass?.(night?0xffb961:0,night?0xe27627:0)
 }
}
