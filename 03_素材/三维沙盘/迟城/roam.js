import {syncView} from '../共同营造/视向.mjs'
// 沿用两江城的视线漫游。贴地时用迟城的门、街面、石阶和猫眼高度。
// 只在第一次用到近处碰撞时建立墙体索引。廊柱与树干按实际横截面近似。
import {floorAt,benchAt} from './rooms.js'
import {Matrix4,Vector3} from 'three'
import {ground,tread,eye,pier,stairTop,stairEnd} from './atlas.js'

function obstacles(scene){
 const bins=new Map(),mat=new Matrix4(),index=x=>Math.floor(x/16)
 for(const m of scene.children){
  const trunk=m.name==='wood'
  if(!['block','post','hut','hamlet','wood'].includes(m.name))continue
  for(let i=0;i<m.count;i++){
   m.getMatrixAt(i,mat)
   const a=mat.elements
   const w=Math.hypot(a[0],a[2]),d=Math.hypot(a[8],a[10]),h=a[5]
   if(h<.31||w<.01||d<.01||a[13]-h*.5>15)continue
   const k=trunk||m.name==='post'?1:.5
   const x=a[12],z=a[14],base=a[13]-h*.5,top=base+h
   const t={x,z,base,top,c:a[0]/w,s:a[2]/w,w:k*w+.065,d:k*d+.065}
   const r=Math.hypot(t.w,t.d)
   for(let u=index(x-r);u<=index(x+r);u++)for(let v=index(z-r);v<=index(z+r);v++){
    const key=u+','+v
    if(!bins.has(key))bins.set(key,[])
    bins.get(key).push(t)
   }
  }
 }
 return (old,x,y,z)=>{
  const near=bins.get(index(x)+','+index(z))
  return near?.some(t=>{
   if(y<t.base||y>t.top+.08)return false
   const inside=(a,b)=>Math.abs(a*t.c+b*t.s)<t.w&&Math.abs(b*t.c-a*t.s)<t.d
   return inside(x-t.x,z-t.z)&&(old.y>t.top+.08||!inside(old.x-t.x,old.z-t.z))
  })
 }
}
export function surface(x,z){
 if(x>=stairEnd&&x<=stairTop&&Math.abs(z-2)<.51)return tread(x,z)+eye
 if(Math.abs(x-4)<2.85&&z>pier-1.41&&z<pier+.43)return .431+eye
 const floor=floorAt(x,z)
 if(floor!==undefined)return floor+eye
 const paving=Math.abs(x-385.5)<2.11&&z< -133.8&&z> -163.4?.058:.026
 return Math.max(0,ground(x,z))+paving+eye
}
export function createMover(scene){
 let blocked
 const offset=new Vector3(),d=new Vector3()
 return (cam,ctrl,forward,right,seconds,fast,walk=false)=>{
  const p=cam.position
  if(!forward&&!right)return
  offset.subVectors(ctrl.target,p)
  const distance=offset.length()
  const height=p.y-surface(p.x,p.z)
  const close=height<12
  if(close)blocked??=obstacles(scene)
  const travel=Math.max(1.6,Math.min(440,distance*.47,(height+1)*1.32))*(fast?3:1)*Math.min(seconds,.1)
  const steps=close?Math.ceil(travel/.11):1
  d.set(right,0,-forward).normalize().applyQuaternion(cam.quaternion).multiplyScalar(travel/steps)
  if(walk){d.y=0;d.clampLength(0,1.35*seconds/steps)}
  const follow=walk||height<.14&&Math.abs(d.y)<travel/steps*.24
  function tryStep(x,y,z){
   if(x< -640||x>1070||z< -970||z>635||y>1420)return false
   y=follow?surface(x,z):Math.max(y,surface(x,z))
   if(close&&benchAt(x,y,z)&&!benchAt(p.x,p.y,p.z))return false
   if(close&&blocked(p,x,y,z))return false
   p.set(x,y,z)
   return true
  }
  for(let i=0;i<steps;i++){
   if(tryStep(p.x+d.x,p.y+d.y,p.z+d.z))continue
   tryStep(p.x,p.y+d.y,p.z)
   if(d.x)tryStep(p.x+d.x,p.y,p.z)
   if(d.z)tryStep(p.x,p.y,p.z+d.z)
  }
  const clearance=p.y-surface(p.x,p.z)
  offset.setLength(Math.min(distance,Math.max(3.8,clearance*3)))
  ctrl.target.copy(p).add(offset)
  syncView(ctrl)
 }
}
