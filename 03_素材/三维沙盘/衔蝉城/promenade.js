// Sample the centre of the laid tread, including the flat stretches at each bend.
// x is east, y north, h up. The displayed step is taken from the tread underfoot.
export function promenade(trail){
 const length=[0]
 for(let i=1;i<trail.length;i++){
  const a=trail[i-1],b=trail[i]
  length.push(length[i-1]+Math.hypot(b.x-a.x,b.y-a.y))
 }
 const end=length.at(-1)
 function sample(d){
  if(d>=end)return trail.at(-1)
  if(d<=0)return trail[0]
  let i=0,j=trail.length-1
  while(i+1<j){
   const mid=(i+j)>>1
   if(length[mid]>d)j=mid
   else i=mid
  }
  const t=(d-length[i])/(length[j]-length[i]),a=trail[i],b=trail[j]
  return {x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y),h:a.h,step:a.step}
 }
 // Average over a short span of the ascent so the eye doesn't jump by one
 // entire riser. Look just ahead through corners without leaving the paving.
 function height(d){
  let total=0
  for(let j=-6;j<=6;j++)total+=sample(d+j*.089).h
  return total/13
 }
 function view(d,direction,yaw=0,pitch=0){
  const from=d-.42*direction,to=d+4.3*direction
  const p=sample(d),a=sample(from),b=sample(to)
  const angle=Math.atan2(b.y-a.y,b.x-a.x)+yaw
  const rise=height(to)-height(from)
  const slope=Math.atan2(rise,Math.hypot(b.y-a.y,b.x-a.x))
  const gaze=Math.min(1.37,Math.max(-1.37,slope+pitch-.02))
  const h=height(d)+.64
  return {...p,h,aim:[p.x+2*Math.cos(angle),p.y+2*Math.sin(angle),h+2*Math.tan(gaze)]}
 }
 const path=trail.map(p=>p.x.toFixed(2)+' '+(-p.y).toFixed(2)).join('L')
 return {sample,end,view,path:'M'+path,at:step=>step===160?end:length[trail.findIndex(p=>p.step>=step)]}
}
