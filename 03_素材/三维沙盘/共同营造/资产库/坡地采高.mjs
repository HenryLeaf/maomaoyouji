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
