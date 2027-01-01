// Residents travel between actual surfaces. A change of hour also changes
// which part of the same street is sunny. The cloth stays with its owner.
// 南窗席上看窗格投下的亮带。与室内着色器共用斜射方向、开扇行程和西雨衰减。
// 雨在西边，席子没有淋湿。放晴先眯眼，过一会儿目光才从西边落回前爪。
function sillPose(cat,hour,opening,wet,sinceClear){
 const slant=hour===0?-1:hour===2?1:0
 const {x,z}=cat.root.position
 const stripe=Math.abs(x+23.06+slant*(z+25.78)*.41)
 const aperture=Math.min(1,Math.max(0,(1.67*opening-stripe+.15)/.3))
 const light=hour===3?0:(wet?.35:1)*aperture
 const lingering=wet?1:1-Math.min(1,Math.max(0,sinceClear-1.5)/5)
 const west=lingering*opening
 cat.head.rotation.y=-.48*west+(.31*slant+.16*opening)*(1-west)
 cat.head.rotation.x=-.19*west+(.11+.28*light)*(1-west)
 cat.lids.scale.y=1-light*(.38+.38*lingering)
}

export function neighbours(residents,paths,shutter={fraction:0}){
 const {stall,sleeper,young,old,sill}=Object.fromEntries(residents.filter(c=>c.role).map(c=>[c.role,c]))
 const treeLevel=paths[2][0][2]
 const positions=[
  [stall,[[-23.43,23,4,.15],[-23.43,23,4,-.37],[-17.84,32,10,1.94],[-18.34,31.77,10,1.91]]],
  [sleeper,[[60,583,treeLevel,-.4],[60,583,treeLevel,-.4],[62.16,582.84,treeLevel,.58],[64.9,586.9,treeLevel,1.7]]],
  [old,[[-36.59,23,4,-1.3],[-36.59,23,4,-1.3],[-34.26,23.52,4,-.2],[-34.26,23.52,4,.49]]]
 ]
 let home=false
 let raining=false,cleared=-Infinity
 function settle(hour,wet,seconds=performance.now()/1000){
  if(raining&&!wet)cleared=seconds
  raining=!!wet
  if(sill)sillPose(sill,hour,shutter.fraction,raining,Infinity)
  for(const [cat,stops] of positions){
   const [x,y,h,angle]=stops[hour]
   cat.root.position.set(x,h,-y)
   cat.root.rotation.y=angle
  }
  if(wet){
   sleeper.root.position.set(63.53,treeLevel,-584.29)
   old.root.position.set(-35.57,4,-22.21)
  }
  if(home)return
  if(hour===3)young.root.position.set(-18.57,10,-32.15)
  else young.root.position.set(-9.02,4,-20.45)
  young.root.rotation.y=hour===3?1.84:1.45
  young.head.rotation.y=young.head.rotation.x=0
  young.lids.scale.y=1
  young.stride(0,0)
 }
 const still=residents.filter(c=>!c.moving&&c!==young&&c!==sill).map((c,i)=>({
  ...c,i,yaw:c.head.rotation.y,pitch:c.head.rotation.x
 }))
 // A slow blink is an answer to lingering in front of an awake cat.
 // Do not turn a sleeping cat or swivel a head to follow someone behind.
 function notice(c,camera,time){
  const p=c.root.position,dx=camera.x-p.x,dz=camera.z-p.z
  const range=Math.hypot(dx,dz),dy=camera.y-p.y-c.head.position.y*c.root.scale.y
  const bearing=Math.atan2(dx,dz)-c.root.rotation.y
  const yaw=Math.atan2(Math.sin(bearing),Math.cos(bearing))
  const face=Math.min(1,Math.max(0,(1.72-Math.abs(yaw))*1.73))
  const interest=face*Math.min(1,Math.max(0,(3.68-Math.hypot(range,dy))*.68))
  c.head.rotation.y+=(Math.max(-.83,Math.min(.83,yaw))-c.head.rotation.y)*interest
  c.head.rotation.x+=(Math.max(-.43,Math.min(.39,-Math.atan2(dy,range)))-c.head.rotation.x)*interest
  const duration=interest*.68+.19
  const cycle=time%5.7
  c.lids.scale.y=1-.906*Math.max(0,1-Math.abs(cycle-1.75)/duration)**1.38
 }
 function watch(camera,seconds,hour,reduced,arrival){
  if(sill)sillPose(sill,hour,shutter.fraction,raining,reduced?Infinity:seconds-cleared)
  if(reduced)return false
  const close=cat=>camera.distanceToSquared(cat.root.position)<18*18
  let alive=false
  if(sill&&close(sill)){
   const lightLids=sill.lids.scale.y
   notice(sill,camera,seconds+2.7)
   sill.lids.scale.y*=lightLids
   alive=true
  }
  // Twice each trip the kitten waits by the tables. Feet advance by the
  // distance travelled, with the opposite paw in the air on each side.
  if(!home&&hour!==3){
   // On arrival from the quay the kitten is at this end of the stalls.
   // It pauses to look, then goes on along the tables.
   const phase=(arrival===undefined?seconds:16+Math.max(0,seconds-arrival))%40
   const t=phase%20,sign=phase<20?1:-1
   const dist=Math.min(16,t)*1.325
   const x=sign>0?-30.16+dist:-8.96-dist
   young.root.position.set(x,4,-19.5-Math.max(0,x+12)*.27)
   young.root.rotation.y=sign*Math.PI/2+Math.PI*Math.max(0,Math.min(1,(t-19)*1.25))
   young.stride(dist,t<16?1:0)
   young.head.rotation.y=t>16?-.57*sign*Math.sin(Math.PI*(t-16)/4):.08*Math.sin(dist)
  }else if(!home)young.head.rotation.y=.14*Math.sin(seconds)
  if(close(young)){
   if(!home)young.head.rotation.x=0
   notice(young,camera,seconds)
   alive=true
  }
  for(const c of still){
   if(!close(c))continue
   const t=seconds+c.i*1.23
   if(c.sleep){
    c.head.rotation.x=c.pitch+.026*Math.sin(t*1.53)
   }else{
    const delta=Math.max(0,Math.cos(t*.59))**4
    c.head.rotation.y=c.yaw+.38*delta*Math.sin(t*.8)
    c.head.rotation.x=c.pitch+.085*Math.sin(t*.98)
    notice(c,camera,t)
   }
   alive=true
  }
  return alive
 }
 return {settle,watch,young,atHome(value){home=value}}
}
