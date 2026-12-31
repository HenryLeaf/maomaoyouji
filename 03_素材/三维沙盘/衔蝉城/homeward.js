// A short walk behind one of the market cats. Coordinates are in the
// street grid. Both travellers take the same turns, a few paws apart.
import {first,last,stairX} from './rooms.js'
const {hypot,atan2,min,max,sin,cos}=Math
const [a,b]=stairX,front=first-.36,back=last+.416
const route=[
 [-19.47,23.75],[-19.47,front],[a,front],
 [a,back],[b,back],[b,front],[-20.76,front],
 [-20.76,27.44],[-22.27,28.47],[-23.94,26.97]
]
const smooth=t=>t*t*(3-2*t)
const mix=(a,b,t)=>a+(b-a)*t
const rotate=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t

export function homeward(floor,cat,free,aspect=()=>1.6){
 // Sample the actual treads. A skipped board must not leave a saved
 // position in mid-air when the player takes the controls back.
 const points=[],marks=[0]
 let h=4
 for(let j=1;j<route.length;j++){
  const [x,n]=route[j-1],[u,v]=route[j]
  const count=Math.ceil(hypot(u-x,v-n)/.025)
  for(let i=j===1?0:1;i<=count;i++){
   const px=mix(x,u,i/count),pz=-mix(n,v,i/count)
   h=floor(px,pz,h)
   if(h===null)return null
   points.push({x:px,z:pz,h})
  }
  marks.push(points.length-1)
 }
 const end=marks.at(-1),stop=marks.at(-2),arrived=end-50
 function sample(t){
  t=min(end,max(0,t))
  const p=points[Math.floor(t)],q=points[Math.ceil(t)]
  return {x:mix(p.x,q.x,t%1),z:mix(p.z,q.z,t%1),h:p.h}
 }
 // Smooth the eye path only. Feet keep the height of the actual step.
 function eye(t){
  let total=0
  for(let i=-7;i<=7;i++)total+=sample(t+i).h
  return total/15+.64
 }
 // Look ahead into the turn, so the eye can lead the next flight
 // without whipping around when the cat doubles back on the landing.
 function gaze(t,level){
  const p=sample(t),q=sample(t+50)
  const a=atan2(q.x-p.x,p.z-q.z)
  const tilt=atan2(eye(t+50)-level-.37,hypot(q.x-p.x,q.z-p.z))
  const finish=smooth(min(1,max(0,(t-stop+51)/51)))
  const narrow=min(1,max(0,(1.17-aspect())*1.54))
  return [rotate(a,-2.91+.412*narrow,finish),mix(tilt,-.011-.067*narrow,finish)]
 }
 const path={
  following:true,paused:false,finished:false,t:0,wait:.94,
  frame,advance,
  watchWindow(t){
   if(!path.finished)return
   cat.root.rotation.y=rotate(2.29,.52,smooth(t))
   cat.head.rotation.y=.08-.44*t
   cat.head.rotation.x=-.21+.08*t
  }
 }
 function frame(moving){
  const t=min(path.t,stop),p=sample(t),k=min(end,path.t+50),q=sample(k)
  const ahead=sample(k+9),behind=sample(k-9)
  const turn=smooth(max(0,min(1,(k-end+29)/29)))
  const facing=atan2(ahead.x-behind.x,ahead.z-behind.z)
  cat.root.position.set(q.x,q.h,q.z)
  cat.root.rotation.y=rotate(facing,2.29,turn)
  cat.stride(k*.025,moving&&k<end?1:0)
  cat.head.rotation.x=turn*-.14
  cat.head.rotation.y=turn*.13+(1-turn)*.07*sin(k*.09)
  if(path.wait>0){
   cat.root.rotation.y=rotate(facing,1.19,smooth(min(1,path.wait*2)))
   cat.head.rotation.y=.07+.29*min(1,path.wait*2)
  }
  if(!path.following)return
  Object.assign(free.p,{x:p.x,z:p.z,feet:p.h})
  const level=eye(t)
  let yaw=0,pitch=0
  for(let i=-12;i<=12;i+=3){
   const u=min(stop,max(0,path.t+i))
   const [a,r]=gaze(u,eye(u))
   yaw=rotate(yaw,a,3/(15+i))
   pitch+=(r-pitch)*3/(15+i)
  }
  free.turn(yaw,pitch)
  return level
 }
 function advance(dt,skip=false){
  if(skip){
   path.wait=0
   path.t=[marks[2],marks[3],marks[5],marks[7],arrived].find(m=>m>path.t)??arrived
  }else if(path.wait>0)path.wait-=dt
  else{
   const t=path.t
   const stair=(t>marks[2]&&t<marks[3])||(t>marks[4]&&t<marks[5])
   const turn=marks.some(m=>Math.abs(t-m)<18||Math.abs(t+25-m)<19)
   path.t=min(arrived,t+dt*(turn?30:stair?43:59))
  }
  path.finished=path.t===arrived
  const y=frame(!path.finished&&path.wait<=0&&!skip)
  if(path.finished)path.following=false
  return y
 }
 return path
}
