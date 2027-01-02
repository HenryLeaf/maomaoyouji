// The plank and the room beneath it occupy the very same XZ cells.
// The last support, not the highest surface over a point, selects the next step.
import {canWalk,surface,abs} from './craft.js'
import {createFlight} from './flight.js'
import {ground} from './land.js'
export const onTop=(x,z)=>x>=-5.17&&x<=1.48&&abs(z+4)<=.235
export function stairs(x,z){
 return abs(x+4.921)<.209&&z>=-9.17&&z<=-3.77
}
export function support(x,z,y){
 if(y>2.94&&onTop(x,z))return 3.236
 return surface(x,z)
}
export function next(x,z,a,b,y){
 const h=support(x,z,y)
 if(h>2.94&&onTop(x,z)){
  if(onTop(a,b))return true
  return stairs(a,b)&&abs(h-surface(a,b))<.15
 }
 if(h>3.04&&stairs(x,z)&&onTop(a,b))return true
 return canWalk(surface,x,z,a,b)
}
export function townFlight(camera,orbit){
 let walking=false,foot=0
 const pos=camera.position
 const flight=createFlight(camera,orbit,(x,z)=>Math.max(0,ground(x,z)),()=>[380,256,394,360],1,
  (x,z)=>foot=support(x,z,foot),(_,x,z,a,b)=>next(x,z,a,b,foot))
 return {
  reset:flight.reset,
  walk(on){
   foot=support(pos.x,pos.z,pos.y-.32)
   if(on&&foot<.01)return false
   walking=on;flight.walk(on)
   if(on){const dy=foot+.32-pos.y;pos.y+=dy;orbit.target.y+=dy}
   return true
  },
  move(keys,dt){
   if(walking)return flight.move(keys,dt)
   // Free flight can clear a rooftop, but not slide sideways inside a nearby wall.
   const start=pos.clone(),aim=orbit.target.clone()
   const moved=flight.move(keys,dt)
   if(!moved||start.y>3.44||Math.abs(start.x)>15||start.z>0||start.z< -12)return moved
   const n=Math.ceil(start.distanceTo(pos)/.067)
   for(let i=1;i<=n;i++){
    const mid=start.clone().lerp(pos,i/n)
    if(mid.y<2.54&&!canWalk(()=>1,mid.x,mid.z,mid.x,mid.z)){
     pos.copy(start);orbit.target.copy(aim);orbit.update();return false
    }
   }
   return moved
  }
 }
}
