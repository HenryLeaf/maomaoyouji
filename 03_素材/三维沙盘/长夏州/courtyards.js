import {sin,cos} from './craft.js'
// 住处决定花纹、位置和小憩时间。只为走到近处的街坊借出骨架。
export function streetLife(plan,cat,scene){
 const coats=['snow','tux','honey','blue','tortie','chestnut','ginger','socks']
 const rests=[]
 for(const [i,o] of plan.homes.entries()){
  if(i%4!==0)continue
  const n=o.d*.5+.74,u=.37*o.w
  const x=o.x+n*sin(o.yaw)+u*cos(o.yaw),z=o.z+n*cos(o.yaw)-u*sin(o.yaw)
  if(plan.blocked(x,z))continue
  rests.push({x,z,i,coat:(i/4+o.form)%coats.length,a:o.yaw+.61-o.shade,watch:0})
 }
 const slots=Array.from({length:2*coats.length},(_,i)=>{
  const root=cat(0,.55,0,coats[i%coats.length],i%2?'loaf':'sit',.81+.048*(i%5),0,scene)
  root.visible=false
  return {coat:i%coats.length,root}
 })
 function locate(p,t,hour){
  const visible=[]
  for(const o of rests){
   if(Math.abs(o.x-p.x)>14||Math.abs(o.z-p.z)>14||p.y>15)continue
   if(hour===3&&o.i%12!==0)continue
   o.distance=Math.hypot(p.x-o.x,p.z-o.z)
   if(o.distance<13)visible.push(o)
  }
  visible.sort((a,b)=>a.distance-b.distance)
  for(const item of slots){
   if(item.lot&&!visible.includes(item.lot)){
    item.root.visible=false;item.lot=null
   }
  }
  for(const o of visible){
   const slot=slots.find(s=>s.lot===o)||slots.find(s=>!s.lot&&s.coat===o.coat)
   if(!slot)continue
   const {root}=slot
   slot.lot=o;root.visible=true
   root.position.set(o.x,.55,o.z);root.rotation.y=o.a
   if(t>o.watch&&o.distance<1.82){
    o.watch=t+6
    o.turn=Math.sin(Math.atan2(p.x-o.x,p.z-o.z)-o.a)*.62
   }
   root.userData.glance=o.watch>t?o.turn*Math.min(1,(o.watch-t)/2,(t+6-o.watch)*2):0
  }
 }
 return {rests,locate}
}
