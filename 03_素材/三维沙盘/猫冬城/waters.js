// North is -Z. The historic survey follows a boat's path, not an axis of
// symmetry. Keep the city-side edge, widen into the unbuilt floodplain.
const {sin,cos,sqrt,hypot,abs,max,min}=Math
export const half=25.4
const step=(a,b,x)=>{const u=max(0,min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
export function extra(x,z){
 return (44+8*cos(x*.019+z*.008)+6*sin(z*.033-x*.011)+5*cos(.042*x+.024*z))*
  (1-step(620,861,abs(z)))
}
// A connected low lake. The two ends of the channel can exchange
// water, so there is no assumed direction of flow or invented waterfall.
export const channel=[[-343,-166,10],[-327,-253,9],[-294,-284,7],
 [-301,-352,8],[-276,-379,8],[-273,-413,7],[-214,-446,10],[-178,-497,9],
 [-189,-552,8],[-148,-571,10],[-131,-634,12],[-105,-712,14],[-63,-780,14]]
const reach=channel.slice(1).map(([x,z,r],i)=>{
 const [a,b,w]=channel[i],dx=x-a,dz=z-b
 return {a,b,w,dx,dz,dr:r-w,l:dx*dx+dz*dz}
})
export function lakes(x,z){
 if(x< -432||x>730||z> -110||z< -1190)return 90
 let d=96
 if(z< -525){
  const u=x-108,v=z+853+.15*u
  const theta=Math.atan2(v/194,u/435)
  const ripple=sin(.126*x+.023*z)*1.7+cos(.102*z-.034*x)*2.1
  const shore=1+.081*cos(3*theta+.32)+.14*sin(4*theta+.29)+.083*sin(7*theta-.8)+.035*cos(11*theta)
  const island=(1-hypot((x-96)/58,(z+853+.36*(x-96))/21))*21
  d=max((hypot(u/435,v/194)-shore)*194+ripple,island+ripple*.34)
 }
 if(x< -38&&z> -811)for(const p of reach){
  const a=x-p.a,b=z-p.b,t=min(1,max(0,(a*p.dx+b*p.dz)/p.l))
  d=min(d,hypot(a-t*p.dx,b-t*p.dz)-p.w-t*p.dr)
 }
 return d
}
// Sampled distance to the extended bank. A sweep of overlapping circles
// is well-defined even where normals converge at a tight turn. Group by
// tile so there is no full river scan per terrain vertex.
export function waterField(spine){
 const cells=new Map()
 for(let i=0;i<spine.length;i+=2){
  const [x,z]=spine[i],r=extra(x,z)/2
  const a=spine[max(0,i-5)],b=spine[min(spine.length-1,i+5)]
  const dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz)
  const p=[x-r*dz/l,z+r*dx/l,r+half]
  const radius=p[2]+42
  for(let j=Math.floor((p[0]-radius)/32);j<=Math.floor((p[0]+radius)/32);j++)
   for(let k=Math.floor((p[1]-radius)/32);k<=Math.floor((p[1]+radius)/32);k++){
    const id=j*1024+k
    if(!cells.has(id))cells.set(id,[])
    cells.get(id).push(p)
   }
 }
 function shore(x,z){
  const list=cells.get(Math.floor(x/32)*1024+Math.floor(z/32))
  let d=min(42,lakes(x,z))
  if(list)for(const p of list){
   const dx=x-p[0],dz=z-p[1],r=p[2]
   const q=dx*dx+dz*dz
   if(q<(d+r)*(d+r))d=min(d,sqrt(q)-r)
  }
  return d
 }
 // Preserve the original inner bank exactly, including the launch rails.
 // Outside the river a low, uneven ridge separates two shorelines.
 function height(x,z,h,oldDistance){
  const d=shore(x,z)
  const ripple=.43*sin(.38*x+.23*z)+.34*cos(.31*z-.22*x)
  const e=d+ripple
  if(oldDistance<79&&d>oldDistance-half-1.1)return h
  if(e<0)return max(-3,e*.34)
  const bell=(v,w)=>Math.exp(-((v/w)**2))
  const north=step(155,228,-z)*step(-484,-280,x)*(1-step(654,865,x))
  const south=step(422,654,z)*step(647,887,-x)
  if(d>40&&north+south===0)return h
  // The high ground behind the ferry faces south. Beyond it the creek
  // cuts through a much higher, forested divide below the lake.
  const terrace=step(190,345,-z)
  const crest=terrace*(19+2.8*sin(.038*x))+2*bell(z+268+.08*x-7*sin(.036*x),36)
  const ridge=bell(z+455+28*cos(.012*x)+21*sin(.024*x),93)
  const fold=sin(.043*x+.052*z)+.72*cos(.063*x-.017*z)
  const roll=7.3+crest+1.97*fold+ridge*step(311,414,-z)*(74+11*sin(x*.035)+6*fold)+
    step(1030,1280,-z)*56+step(340,600,-z)*(10+6*sin(.027*x-.018*z)+4*fold)
  const inner=max(2,h)*(1-north)+north*roll
  const far=inner+south*(86+13*fold)*bell(z-618-.19*(x+969),115)
  return min(1,e/6)*(2+step(5,42,e)*(far-2))
 }
 return {shore,height}
}
