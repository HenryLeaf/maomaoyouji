import * as T from 'three'
import {weather} from './weathering.js'
import {PI,sin,cos} from './atlas.js'
export const V=T.Vector3,C=c=>new T.Color(c),scene=new T.Scene()
let seed=239
export function reseed(s){seed=s}
export const rnd=()=>((seed=seed*16807%2147483647)/2147483647), rand=(a,b)=>a+(b-a)*rnd(), pick=a=>a[Math.floor(rnd()*a.length)]
export const tint=(c,a,b)=>C(c).multiplyScalar(rand(a,b))
export const paint=new T.MeshLambertMaterial(), lamp=new T.MeshLambertMaterial({emissive:0xff8c30,emissiveIntensity:0})
export const shape={
 block:new T.BoxGeometry(), post:new T.CylinderGeometry(1,1,1,10),
 limb:new T.CylinderGeometry(.71,1,1,6), pebble:new T.DodecahedronGeometry(1),
 ball:new T.SphereGeometry(1,12,9),
 shade:new T.PlaneGeometry(),light:new T.BoxGeometry(),globe:new T.SphereGeometry(1,9,7),
 crown:new T.DodecahedronGeometry(1,0),leaf:new T.PlaneGeometry(),tuft:new T.PlaneGeometry(),
 rim:new T.TorusGeometry(1,.065,5,24)
}
export function geo(p,idx,colors){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx)
 if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 return g
}
function texture(kind){
 const a=document.createElement('canvas');a.width=a.height=256
 const ctx=a.getContext('2d')
 if(kind==='shade'){
  const r=ctx.createRadialGradient(128,128,0,128,128,127)
  r.addColorStop(0,'#1a1321b5');r.addColorStop(.5,'#201a3244');r.addColorStop(1,'#1c122000')
  ctx.fillStyle=r;ctx.fillRect(0,0,256,256)
 }else{
  const grass=kind==='grass'
  for(let i=0;i<(grass?49:400);i++){
   const a=rnd()*PI*2,r=Math.sqrt(rnd())*118,x=128+cos(a)*r,y=128+sin(a)*r
   ctx.fillStyle='hsl(60,13%,'+rand(74,100)+'%)';ctx.beginPath()
   if(grass){
    const u=rand(28,228),h=rand(52,248)
    ctx.moveTo(u-4,256);ctx.lineTo(u+rand(-35,35),256-h);ctx.lineTo(u+3,256)
   }else ctx.ellipse(x,y,rand(1.8,4.5),rand(4,10),a+rand(-.6,.6),0,PI*2)
   ctx.fill()
  }
 }
 const tex=new T.CanvasTexture(a);return tex
}
const foliage=new T.MeshLambertMaterial({map:texture('leaf'),alphaTest:.35,side:T.DoubleSide})
const tuft=new T.MeshLambertMaterial({emissive:0x2a2613,map:texture('grass'),alphaTest:.27,side:T.DoubleSide})
const contact=new T.MeshBasicMaterial({map:texture('shade'),transparent:true,depthWrite:false})
const crown=new T.MeshLambertMaterial({flatShading:true})
const mats={bough:crown,ridge:new T.MeshLambertMaterial({side:T.DoubleSide,flatShading:true}),tile:new T.MeshPhongMaterial({shininess:18,specular:0x596470,vertexColors:true,side:T.DoubleSide}),shade:contact,light:lamp,globe:lamp,crown,leaf:foliage,tuft}
weather(paint,'WALL')
weather(mats.tile,'TILE')
mats.stock=mats.crook=weather(new T.MeshLambertMaterial({vertexColors:true}),'WOOD')
mats.willow=new T.MeshLambertMaterial({side:T.DoubleSide})
mats.topiary=new T.MeshLambertMaterial()
mats.limb=weather(new T.MeshLambertMaterial(),'WOOD')
const stacks=new Map(),instances=[],obj=new T.Object3D()
let base=new T.Matrix4(),lod=0,fall=0,outer=false
export function outskirts(f){outer=true;f();outer=false}
export function local(x,y,z,yaw,f){
 const prev=base
 base=new T.Matrix4().multiplyMatrices(prev,new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z))
 f();base=prev
}
export function detail(f){const old=lod;lod=1;f();lod=old}
export function seasonal(type,f){const old=fall;fall=type;f();fall=old}
// 远处只留真实的墙、门、窗。近处把这一户的陈设按材质合到同一组里。
let batch=null
export function fittings(id,build){
 const previous=seed,group=new T.Group(),items=new Map()
 batch=items;reseed(5327+id*383)
 try{build()}finally{batch=null;seed=previous}
 for(const [type,rows] of items){
  const mesh=new T.InstancedMesh(shape[type],mats[type]||paint,rows.length)
  rows.forEach(([mt,c],i)=>{mesh.setMatrixAt(i,mt);mesh.setColorAt(i,c)})
  mesh.name=type;mesh.receiveShadow=true;mesh.castShadow=!['light','globe','shade'].includes(type)
  group.add(mesh)
 }
 return group
}
function emit(type,color,twig){
 obj.updateMatrix()
 const m=new T.Matrix4().multiplyMatrices(base,obj.matrix),e=m.elements
 if(!e.every(Number.isFinite)||m.determinant()<=0)throw Error('几何尺寸有误 '+type)
 if(batch){
  if(!batch.has(type))batch.set(type,[])
  batch.get(type).push([m,C(color)])
  return
 }
 const span=outer?(lod?72:220):lod?12:(fall===3?120:32),key=[type,fall,lod,outer,Math.floor(e[12]/span),Math.floor(e[14]/span)].join('/')
 if(!stacks.has(key))stacks.set(key,{type,lod,fall,outer,items:[]})
 stacks.get(key).items.push([m,C(color),twig])
}
export function put(type,x,y,z,w,h,d,c,a=0,b=0,r=0,twig){
 obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(b,a,r,'YXZ');emit(type,c,twig)
}
export const box=(...p)=>put('block',...p),ball=(...p)=>put('ball',...p)
export const post=(x,y,z,r,h,c)=>put('post',x,y+h/2,z,r,h,r,c)
export const shadow=(x,y,z,w,d)=>put('shade',x,y+.002,z,w,d,1,0xffffff,0,-PI/2)
export function beam(a,b,w,c,d=w,branch=false){
 const p=new V(...a),q=new V(...b),l=p.distanceTo(q)
 obj.position.lerpVectors(p,q,.5)
 if(branch)obj.scale.set(w,l,d);else obj.scale.set(w,d,l)
 obj.quaternion.setFromUnitVectors(branch?new V(0,1,0):new V(0,0,1),q.sub(p).normalize())
 emit(typeof branch==='string'?branch:branch?'limb':'block',c)
}
export function finish(){
 for(let batch of stacks.values()){
  const {type,lod,fall,items,outer}=batch
  const m=new T.InstancedMesh(shape[type],mats[type]||paint,items.length)
  items.forEach(([mat,col],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,col)})
  m.name=type
  m.castShadow=!['shade','tuft','light','globe'].includes(type)
  m.receiveShadow=m.castShadow||type==='tuft'
  m.computeBoundingSphere()
  scene.add(m);instances.push({type,lod,fall,outer,m,items:fall?items:null})
 }
 stacks.clear()
}
export function zoom(eye,aerial=false){
 for(const {m,lod,outer} of instances){
  if(lod)m.visible=m.boundingSphere.distanceToPoint(eye)<(outer?65:17)
  else if(outer)m.visible=!!m.count&&(aerial||m.boundingSphere.distanceToPoint(eye)<350)
 }
}
export function season(t,drop=1){
 const mat=new T.Matrix4()
 for(const {type,m,fall,items} of instances){
  if(!fall)continue
  if(fall===6){m.visible=t===3;m.count=t===3?items.length:0;continue}
  if(fall===4){
   m.count=Math.ceil(items.length*(t===2?.18+.82*drop:t===1?.18:0))
   m.visible=!!m.count;continue
  }
  if(fall===5){m.count=t===2?items.length:0;m.visible=!!m.count;continue}
  const swatches=t===3?[0x87ae51,0xa4bf66,0xc3cf81]:t===0?[0x457449,0x789b49,0x98ad59]:t===1?[0x73925d,0xc8bb50,0xf1af4b,0xdd7536,0x9eae4e]:[0xcb8937,0xaf6027,0xf5c765,0x9f713d]
  let n=0
  items.forEach(([mt,c,twig])=>{
   // Consistent autumn colour per tree. Blue channel carries a stable thinning key.
   const k=c.g
   if(t===2 && (c.b < (fall===3?.69:.886)*drop||(type==='crown'||type==='topiary')&&fall===1&&drop>.75))return
   const factor=t===2?.94-drop*(fall===3?.36:.48):t===1?.94:t===3?.77:1.06
   mat.copy(mt).scale(new V(factor,factor,factor))
   // 最后一簇叶子收在枝梢，随叶片缩小，避免脱离细枝。
   if(twig&&t===2)for(let j=0;j<3;j++)mat.elements[12+j]=twig[j]+(mt.elements[12+j]-twig[j])*factor
   const a=t===1?(k<.48?0:k<.73?4:k<.87?1:k<.965?2:3):Math.floor(k*swatches.length)%swatches.length
   const color=C(swatches[a])
   if(t===2)color.lerp(C(k<.48?0x73925d:k<.73?0x9eae4e:k<.87?0xc8bb50:k<.965?0xf1af4b:0xdd7536),(1-drop)**2)
   m.setColorAt(n,color.multiplyScalar(c.r*(type==='leaf'?1.25:1)))
   m.setMatrixAt(n++,mat)
  })
  m.count=n;m.instanceMatrix.needsUpdate=true
  if(m.instanceColor)m.instanceColor.needsUpdate=true
  m.visible=!!n
 }
}
