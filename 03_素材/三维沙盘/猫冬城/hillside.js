import {metrics} from '../共同营造/世界.js'
const metres=metrics.猫冬城
// Use the same diagonal and vertices as grid() in city.js. Survey heights can
// differ by metres from the rendered triangles near a cut in the slope.
export function meshHeight(p,nx,nz){
 const stride=nx+1
 function cell(value,limit,get){
  let a=0,b=limit
  while(b-a>1){
   const mid=(a+b)>>1
   if(get(mid)<=value)a=mid
   else b=mid
  }
  return [a,Math.max(0,Math.min(1,(value-get(a))/(get(b)-get(a))))]
 }
 const X=i=>p.getX(i),Z=j=>p.getZ(j*stride)
 return (x,z)=>{
  const [i,u]=cell(x,nx,X),[j,v]=cell(z,nz,Z)
  const a=i+j*stride,b=a+stride
  return u+v<=1?p.getY(a)*(1-u-v)+p.getY(a+1)*u+p.getY(b)*v:
   p.getY(b+1)*(u+v-1)+p.getY(a+1)*(1-v)+p.getY(b)*(1-u)
 }
}

// Continuous stone courses. Neighbouring courses overlap beneath the sill.
export function plinth(w,d,metre,level,emit,stone=0x756a5e){
 const nx=Math.ceil(w*metre/.45),nz=Math.ceil(d*metre/.45)
 const heights=Array.from({length:nx+1},(_,i)=>Array.from({length:nz+1},(_,j)=>level(w*(i/nx-.5),d*(j/nz-.5))))
 const low=Math.min(...heights.flat()),high=Math.max(...heights.flat())
 if(!Number.isFinite(low+high))throw Error('宅基缺高程')
 const depth=.22/metre
 const count=high-low>.6/metre?2:1
 for(let i=0;i<count;i++)for(let j=0;j<count;j++){
  const rows=heights.slice(Math.floor(i*nx/count),Math.ceil((i+1)*nx/count)+1)
  const base=Math.min(0,...rows.flatMap(row=>row.slice(Math.floor(j*nz/count),Math.ceil((j+1)*nz/count)+1)))-depth
  emit(w*((i+.5)/count-.5),base/2,d*((j+.5)/count-.5),w/count,-base,d/count,stone)
 }
}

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
