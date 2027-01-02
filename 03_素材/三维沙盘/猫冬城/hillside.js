import {metrics} from '../共同营造/世界.js'
const metres=metrics.猫冬城
// Use the same diagonal and vertices as grid() in city.js. Survey heights can
// differ by metres from the rendered triangles near a cut in the slope.
import {plinth,meshHeight} from '../共同营造/资产库/坡地采高.mjs'
export * from '../共同营造/资产库/坡地采高.mjs'
export const cabinLevel=9.4
export function lakeSlope(x,z,original,shore){
 const dx=Math.abs(x-218),dz=z+664
 if(dx>=49||dz<=-59||dz>=63)return original
 const distance=shore(x,z)
 if(distance<=1)return original
 const blend=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
 const weight=(1-blend((dx-9)/40))*(1-blend((dz-8)/55))*blend((dz+59)/21)*blend((distance-1)/5)
 // A dry shoulder above the water. The porch drains out, the rear joins
 // the hillside. Follow the real cove, keeping the first metre untouched.
 const front=Math.min(blend((distance-1)/18),blend((dz+29)/21))
 const bench=1.1+(cabinLevel-1.1)*front+.32*Math.max(0,dz-7)+.028*Math.max(0,dx-6)
 return original+(bench-original)*weight
}

export function pad(kit,x,z,yaw,floor,w,d,stone){
 const c=Math.cos(yaw),s=Math.sin(yaw)
 const level=(u,v)=>kit.foundation(x+c*u+s*v,z-s*u+c*v)-floor
 plinth(w,d,metres,level,kit.box,stone)
}
