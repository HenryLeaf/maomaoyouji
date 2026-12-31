// 三段小事各用这一处的猫、席子和枝叶。停下来后不需要继续重画。
import * as T from 'three'
import {PI,sin,cos,ground,floor as F,smooth} from './atlas.js'
import {box,post,ball,seasonal,scene,rand,pick,tint,reseed} from './parts.js'
import {catModel} from './cats.js'
let little,roll,cloth,drops,rings,waiting
const yellow=-14.19, gap=8.17
function mat(z,d,w,c){
 box(yellow,F+.009,z,w,.018,d,c)
 for(let s of [-1,1]){
  box(yellow+s*(w/2-.033),F+.019,z,.034,.006,d,0x866042)
  box(yellow,F+.019,z+s*(d/2-.029),w,.005,.024,0x8b6141)
 }
 for(let j=0;j<d-.045;j+=.024)
  box(yellow,F+.019,z-d/2+j+.025,w-.096,.004,.01,tint(c,.76,1.14))
}
function supper(animals){
 seasonal(6,()=>{
  for(const [z,d,c] of [[6.94,.746,0xc59754],[7.647,.658,0xd7ae77],[8.718,.714,0xdbac5f],[9.49,.814,0xb48249],[10.215,.608,0xe5c080]]){
   mat(z,d,rand(.68,.96),c)
   const u=yellow+.226
   post(u,F+.024,z,.102,.018,0x655642)
   post(u,F+.042,z,.111,.014,0x99b4a5)
   for(let i=-1;i<=1;i++)ball(u+.005*i,F+.066,z+.038*i,.059,.013,.022,i?0xd18c4d:0xf5d599)
  }
  for(let j=0;j<235;j++){
   const x=rand(-16,-12.9),z=rand(5.95,11.28)
   if(Math.abs(x-yellow)<.53)continue
   ball(x,ground(x,z)+.014,z,.018,.003,.016,pick([0xbbc56d,0xe3db8e,0xb0bd52]))
  }
 })
 for(const [x,z,c,pose,yaw,s=1] of [[-.15,7.01,'tux','loaf',1.33],[.53,7.4,'snow','sit',-1.38],
  [-.114,7.69,'grey','loaf',.97],[-.534,8.26,'honey','sit',1.51,.72],
  [-.151,8.65,'patches','sit',1.74],[.526,9.56,'blue','loaf',-1.11],[-.13,9.71,'socks','loaf',1.34],
  [-.19,10.236,'snow','loaf',.94]]){
  catModel(scene,animals,{x:yellow+x,y:F+(Math.abs(x)<.32?.024:.006),z,coat:c,pose,size:s,yaw:yaw-.49,look:.49,seed:z})
  animals.at(-1).spring=true
 }
 little=new T.Group()
 cloth=new T.Mesh(new T.BoxGeometry(.51,.012,1),new T.MeshLambertMaterial({color:0xedbf71}))
 roll=new T.Mesh(new T.CylinderGeometry(.033,.033,.51,14),new T.MeshLambertMaterial({color:0xd29147}))
 roll.rotation.z=PI*.5
 for(const m of [cloth,roll]){m.castShadow=true;m.receiveShadow=true;little.add(m)}
 little.position.set(yellow,F+.015,gap);scene.add(little)
 lay(0)
}
function lay(f){
 const d=.366*f
 cloth.scale.z=Math.max(.001,d)
 cloth.position.z=.183-d*.5
 roll.position.set(0,.027,.183-d)
 roll.scale.x=roll.scale.z=1-.68*f
 roll.rotation.x=-d/.027
}
function rain(){
 // 风从水边过来。三丛树冠之间留一小段停顿。
 const pts=[],m=new T.Object3D()
 for(const [x,z] of [[-17.42,-3.34],[-15.07,-1.7],[-12.95,3.47]]){
  for(let j=0;j<78;j++){
   const u=x+rand(-1.58,1.58),v=z+rand(-1.65,1.65),y=Math.max(.01,ground(u,v))
   pts.push({u,v,y,t:pts.length-pts.length%78,h:rand(2.7,4.6),delay:rand(0,1.73)})
  }
 }
 drops=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0xfff9cf}),pts.length)
 rings=new T.InstancedMesh(new T.RingGeometry(.87,1,21),new T.MeshBasicMaterial({color:0xffedbe,transparent:true,opacity:.66,side:T.DoubleSide}),pts.length)
 for(const mesh of [drops,rings]){mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh)}
 return function(t){
  let a=0,b=0
  for(const {u,v,y,h,delay,t:index} of pts){
   const age=t-delay-index*.011
   if(age<0)continue
   const left=Math.sqrt(h/4.9)-age
   if(left>0){
    m.rotation.set(0,0,.041)
    m.position.set(u-.147*left,y+h-4.9*age*age,v)
    m.scale.set(.009,.019+.048*age,.009);m.updateMatrix();drops.setMatrixAt(a++,m.matrix)
   }else if(left>-.29){
    m.rotation.set(-PI/2,0,0);m.scale.setScalar(.015-.28*left)
    m.position.set(u,y+.015,v);m.updateMatrix();rings.setMatrixAt(b++,m.matrix)
   }
  }
  drops.count=a;rings.count=b
  for(const mesh of [drops,rings]){mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true}
 }
}
let shower
export function setPassing(animals){
 reseed(1236)
 waiting=animals.filter(a=>a.overhang)
 supper(animals)
 shower=rain()
}
export function spring(enabled){little.visible=enabled}
export function still(){
 lay(0);shower(9)
 for(const {tail,head,tilt,look} of waiting){tail.morphTargetInfluences.fill(0);head.rotation.set(tilt,look,0,'YXZ')}
}
export function action(place,t){
 if(place===4){
  waiting.forEach(({tail,head,tilt,look},i)=>{
   const f=smooth((t-i*.037)/.38)-smooth((t-(i===1?2.12:4.75))/.52)
   const lift=smooth(f*1.93),curl=smooth((f-.46)/.54)
   tail.morphTargetInfluences[0]=lift*(1-curl)
   tail.morphTargetInfluences[1]=curl
   head.rotation.set(tilt+.32*f,look+.19*f*sin(t*3+i),0,'YXZ')
  })
  return t<3.15
 }
 if(place===24){lay(smooth((t-.15)/1.46));return t<1.75}
 if(place===25||place===9){shower(t);return t<4.9}
 return false
}
