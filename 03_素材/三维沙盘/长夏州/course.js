// 两条路过同一扇窗。横过江面的路在莲溪的上游分出，船不会从塘里翻上岸。
import {bend,other,lake,clearRiver,approach} from './waterways.js'
export function course(points){
 const samples=[],index=[]
 let length=0
 for(const [x,z] of points){
  if(samples.length){
   const [a,b]=samples.at(-1),step=Math.hypot(x-a,z-b)
   if(step<.00001)continue
   length+=step
  }
  samples.push([x,z]);index.push(length)
 }
 function point(d){
  let lo=0,hi=index.length-1
  while(lo+1<hi){
   const k=(lo+hi)>>1
   if(d<index[k])hi=k;else lo=k
  }
  const p=samples[lo],q=samples[hi],s=Math.max(0,Math.min(1,(d-index[lo])/(index[hi]-index[lo])))
  return [p[0]+(q[0]-p[0])*s,p[1]+(q[1]-p[1])*s]
 }
 function at(d){
  const [x,z]=point(d),[a,b]=point(d-.32),[u,v]=point(d+.32)
  return {x,z,yaw:Math.atan2(u-a,v-b)}
 }
 return {length,at,point,index}
}
export function lotusCourse(branch=false){
 const points=[]
 for(let n=-390;n<=707;n++){
  const z=n/10
  points.push([lake[0]+(branch?other(z):bend(z)),lake[1]+z])
 }
 return course(points)
}
export function trunk(){
 // 从梅爪埠前经过大桥，到莲溪口，过溪口时转弯留出外舷。
 const p=[]
 for(let x=-40;x<=980;x++)p.push([x,clearRiver(x)])
 const end=clearRiver(980)
 for(let n=1;n<=40;n++){
  const a=n*Math.PI/80
  p.push([980+14*Math.sin(a),end+14*(1-Math.cos(a))])
 }
 for(let z=Math.ceil(end+14);z<=lake[1]-68;z++)p.push([approach(z),z])
 for(let n=-670;n<=-390;n++)p.push([lake[0]+bend(n/10),lake[1]+n/10])
 return course(p)
}
