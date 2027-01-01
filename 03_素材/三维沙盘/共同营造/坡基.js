// Sample in the rotated footprint, relative to the finished floor. No assumed compass slope.
// All distances passed to the callback are in the original model's local coordinates.
export function footings(w,d,metre,level,emit,stone=0x756a5e){
 if(!(w>0&&d>0&&metre>0))throw Error('宅基尺寸无效')
 const at=(i,j)=>level(w*(i/4-.5),d*(j/4-.5))
 const grid=Array.from({length:5},(_,i)=>Array.from({length:5},(_,j)=>at(i,j)))
 const low=Math.min(...grid.flat()),high=Math.max(...grid.flat())
 if(!Number.isFinite(high-low))throw Error('宅基缺高程')
 const embed=.16/metre,cap=.092/metre
 const stepped=(high-low)*metre>.35
 const splitX=stepped&&Math.max(...grid[0].map((v,i)=>Math.abs(v-grid[4][i])))>.28/metre
 const splitZ=stepped&&Math.max(...grid.map(a=>Math.abs(a[0]-a[4])))>.28/metre
 const nx=splitX?2:1,nz=splitZ?2:1
 const upper=-cap
 emit(0,-cap/2,0,w,cap,d,stone)
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
  const a=w/nx,b=d/nz,x=a*(i+.5)-w/2,z=b*(j+.5)-d/2
  const bottom=Math.min(upper, ...grid.slice(i*4/nx,(i+1)*4/nx+1).flatMap(row=>row.slice(j*4/nz,(j+1)*4/nz+1)))-embed
  const depth=upper-bottom
  // Stepped buried courses on firm benches, ventilated undercroft on the low side.
  if(depth*metre<.86){
   emit(x,(upper+bottom)/2,z,a-.018/metre,depth,b-.018/metre,stone)
   continue
  }
  const r=Math.min(.16/metre,a*.23,b*.23),rise=.17/metre
  emit(x,upper-rise/2,z,a,rise,b,0x513a30)
  const count=Math.max(1,Math.ceil((a-r)*metre/1.65))
  for(let s=0;s<=count;s++)for(const sign of [-1,1]){
   const u=x+(a-r)*(s/count-.5),v=z+sign*(b-r)/2
   const foot=Math.min(upper-rise-2*embed,level(u,v))-embed
   emit(u,foot+embed,v,r*1.44,embed*2,r*1.44,stone)
   const h=upper-rise-foot-2*embed
   emit(u,upper-rise-h/2,v,r,h,r,0x584034)
  }
 }
 return {low:low*metre,high:high*metre,nx,nz}
}

// Starting at the sill, measure the actual landing, not just the ground at the wall.
// Short, straight approaches only. Flag parcels needing a lateral stair or changed siting.
export function entrySteps(metre,land,width,emit,limit=10){
 if(!(metre>0&&width>0&&Number.isInteger(limit)&&limit>0))throw Error('门阶尺寸无效')
 const run=.168/metre,edge=width*.5
 let n=1,rise
 for(;n<=limit;n++){
  rise=-land(run*n,0)/n
  if(!Number.isFinite(rise))throw Error('门阶缺高程')
  if(rise*metre<=.108||n===limit)break
 }
 const review=rise*metre>.108||rise*n*metre<-.03
 if(rise<=0)return {review,n:0}
 for(let j=0;j<n;j++){
  const v=(j+.5)*run,y=-rise*j
  const foot=Math.min(y,land(v,-edge),land(v,edge),land(v,0),land(v+run/2,0))-.12/metre
  if(!Number.isFinite(foot))throw Error('踏步缺高程')
  emit(0,(y+foot)/2,v,width,y-foot,run,j%2?0x806f65:0x907d71)
 }
 return {review,n,rise:rise*metre}
}
