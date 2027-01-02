import * as T from 'three'
import {random} from './map.js'
export const {PI,sin,cos,hypot,abs,max,min}=Math
export const rand=random(4791),pick=a=>a[Math.floor(rand()*a.length)]
export const timber=0x75442c,oak=0xb37644,tile=0x34525c,white=0xfff1cc,stone=0xaaa999
export function workshop(scene){
 const geo={
  box:new T.BoxGeometry(),leaf:new T.IcosahedronGeometry(.5,0),round:new T.IcosahedronGeometry(.5,1),
  post:new T.CylinderGeometry(.5,.5,1,9),bud:new T.CylinderGeometry(.5,.26,1,9),
  cone:new T.ConeGeometry(.5,1,9),disk:new T.CircleGeometry(.5,10).rotateX(-PI/2)
 }
 const items=new Map(),dummy=new T.Object3D(),lambert=new T.MeshLambertMaterial({side:T.DoubleSide})
 const windows=lambert.clone(),beams=lambert.clone()
 beams.name='梁上水光'
 function put(kind,x,y,z,w,h,d,c,yaw=0,slope=0,tilt=0){
  const detail=max(w,d,h)<.36
  const big=kind==='box'&&w>1.8&&d>1.02&&h>.08
  const span=big?96:detail?18:40
  // 细过一条阴影纹素的荷梗不参加硬投影，保留叶盘的整片投影。
  const fineStem=kind==='post'&&w<.036
  const key=kind+'/'+Math.floor(x/span)+'/'+Math.floor(z/span)+'/'+detail+'/'+big+'/'+fineStem
  if(!items.has(key))items.set(key,[])
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d)
  dummy.rotation.set(slope,yaw,tilt,'YXZ');dummy.updateMatrix()
  items.get(key).push([dummy.matrix.clone(),new T.Color(c)])
 }
 const box=(...a)=>put('box',...a),ball=(...a)=>put('round',...a)
 function beam(a,b,w,c=timber){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a))
  const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()),'YXZ')
  put('post',...(a.map((n,i)=>(n+b[i])/2)),w,v.length(),w,c,e.y,e.x,e.z)
 }
 const parts=[]
 function batch(){
  for(const [key,rows] of items){
   const [kind,,,detail,big,fineStem]=key.split('/')
   const m=new T.InstancedMesh(geo[kind]||geo.box,kind==='win'?windows:kind==='beam'?beams:lambert,rows.length)
   rows.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color)})
   m.userData.big=big==='true'
   m.castShadow=fineStem!=='true'&&detail!=='true'
   m.receiveShadow=true
   m.computeBoundingSphere();scene.add(m)
   if(detail==='true')parts.push(m)
  }
  items.clear()
 }
 return {put,box,ball,beam,batch,windows,parts}
}
