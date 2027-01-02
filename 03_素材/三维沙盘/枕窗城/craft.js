import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {residents} from '../共同营造/猫.js'
import {body} from '../共同营造/世界.js'
import {ground,random,clamp} from './land.js'

export const {sin,cos,abs,max,min,PI}=Math,r=random(8911),pick=a=>a[Math.floor(r()*a.length)]
export const scene=new T.Scene(),cats=[],homes=[],walls=[],decks=[],shelters=[],lights=[],season=[],moving=[]
export const {catModel,touchCat}=residents(T,mergeGeometries)
export function cat(x,y,z,coat,pose='sit',yaw=0,size=1,look=0,parent=scene){
 const root=catModel(parent,cats,{x,y,z,coat,pose,yaw,size,look,seed:r()*10,articulated:true})
 root.userData.start=[x,y,z];return root
}
export const tile=0x3b535a,wood=0x693c2b,paper=0xedcf92
const cube=new T.BoxGeometry(),leaves=new T.DodecahedronGeometry(.5),pot=new T.CylinderGeometry(.5,.38,1,12)
const groups=new Map(),temp=new T.Object3D(),color=new T.Color()
export function obj(geom,x,y,z,w,h,d,c,yaw=0,pitch=0,roll=0,parent=null){
 temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(pitch,yaw,roll,'YXZ')
 if(parent){
  const a=new T.Mesh(geom,new T.MeshLambertMaterial({color:c}));a.position.copy(temp.position);a.rotation.copy(temp.rotation);a.scale.copy(temp.scale)
  a.castShadow=a.receiveShadow=true;parent.add(a);return a
 }
 temp.updateMatrix()
 const key=[geom.id,Math.floor(x/58),Math.floor(z/58)].join()
 if(!groups.has(key))groups.set(key,{geom,items:[]})
 groups.get(key).items.push([temp.matrix.clone(),c])
}
export const box=(...a)=>obj(cube,...a),oval=(...a)=>obj(leaves,...a),cup=(...a)=>obj(pot,...a)
export function flush(){
 const mat=new T.MeshLambertMaterial()
 for(const {geom,items} of groups.values()){
  const b=new T.InstancedMesh(geom,mat,items.length)
  items.forEach(([m,c],i)=>{b.setMatrixAt(i,m);b.setColorAt(i,color.set(c))})
  b.castShadow=b.receiveShadow=true;scene.add(b)
 }
 groups.clear()
}
// 每次贴地只查脚下格，保留原始数组供导出和全量对照。
function spatial(items,pad){
 const bins=new Map(),key=(x,z)=>Math.floor(x/3)+','+Math.floor(z/3)
 const at=(x,z)=>bins.get(key(x,z))||[]
 function add(entry){
  items.push(entry)
  const [x,z,w,d]=entry
  for(let i=Math.floor((x-w-pad)/3);i<=Math.floor((x+w+pad)/3);i++)
   for(let j=Math.floor((z-d-pad)/3);j<=Math.floor((z+d+pad)/3);j++){
    const k=i+','+j
    if(!bins.has(k))bins.set(k,[])
    bins.get(k).push(entry)
   }
 }
 return {at,add}
}
const floors=spatial(decks,.002),barriers=spatial(walls,.057)
export function plate(x,y,z,w,d,col,h=.09,walk=true){
 box(x,y-h/2,z,w,h,d,col)
 if(walk)floors.add([x,z,w/2,d/2,y])
}
export function block(x,z,w,d){barriers.add([x,z,w/2,d/2])}
export function surface(x,z){
 let y=ground(x,z)
 for(const [a,b,w,d,h] of floors.at(x,z))if(abs(x-a)<=w+.002&&abs(z-b)<=d+.002)y=max(y,h)
 return y
}
export function canWalk(f,x,z,a,b){
 return f(a,b)>.02&&abs(f(x,z)-f(a,b))<.17&&!barriers.at(a,b).some(([u,v,w,d])=>abs(a-u)<w+.057&&abs(b-v)<d+.057)
}
export function mesh(points,colors,indices,parent=scene){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals()
 const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}))
 m.receiveShadow=true;parent.add(m);return m
}
export function field(x0,x1,z0,z1,n,m,height,paint){
 const p=[],c=[],i=[]
 for(let j=0;j<=m;j++)for(let k=0;k<=n;k++){
  const x=x0+(x1-x0)*k/n,z=z0+(z1-z0)*j/m,y=height(x,z)
  p.push(x,y,z);c.push(...color.set(paint(x,y,z)).multiplyScalar(.91+r()*.15).toArray())
  const a=j*(n+1)+k
  if(j<m&&k<n)i.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2)
 }
 return mesh(p,c,i)
}
export function tree(x,y,z,h,autumn=false){
 const t=h*.056
 box(x,y+.31*h,z,t,.72*h,t,0x544939)
 const palette=autumn?[0xc37332,0xdd9841,0xac582f]:pick([[0x275b4c,0x518552,0x82a94e],[0x27554b,0x406f54,0x65985b],[0x396046,0x708944,0xa6b64d]])
 for(let j=0;j<6;j++){
  const a=j*2.4,s=(.28+r()*.27)*h
  oval(x+cos(a)*h*.166,y+(.53+j*.059)*h,z+sin(a)*h*.166,s*1.25,s*.84,s,palette[j>>1],a,.16)
 }
}
export function fish(x,y,z,yaw=0,parent=null){
 oval(x,y+.012,z,.046,.023,.135,0xa7b3ad,yaw,0,0,parent)
 oval(x+.071*sin(yaw),y+.014,z+.071*cos(yaw),.056,.013,.042,0x677783,yaw,0,0,parent)
 oval(x-.033*sin(yaw),y+.022,z-.033*cos(yaw),.009,.007,.009,0x28211e,0,0,0,parent)
}
export function lamp(x,y,z){
 cup(x,y,z,.16,.23,.16,0xe77636)
 for(let a of [-.115,.115])cup(x,y+a,z,.14,.026,.14,wood)
 const glow=new T.Mesh(new T.CylinderGeometry(.082,.067,.21,12),new T.MeshBasicMaterial({color:0xffc363}))
 glow.position.set(x,y,z);scene.add(glow);lights.push(glow)
}
export {T,body}
