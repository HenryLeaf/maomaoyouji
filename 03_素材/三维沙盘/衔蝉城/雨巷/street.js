// Scene coordinates in metres. One sky-lit landing between each flight.
// The east ramp gives a continuous alternative to every riser.
export const runs=[10.1,13.75,17.42,21.68,24.51,27.5]
export const count=8,run=.185,rise=.078,turn=31.42,low=-5.12,rail=.86
export const clamps=(x,a,b)=>Math.min(b,Math.max(a,x))
export function height(n,x=0,soft=false){
 let h=0
 for(const f of runs){
  if(n<f)break
  if(x>rail)h+=rise*clamps((n-f)/(run*1.74),0,count)
  else h+=rise*clamps(soft?(n-f)/run+.5:Math.floor((n-f)/run)+1,0,count)
 }
 return h
}
export function width(n){
 return n<9.62?2.245:n>=30.33?2.36:1.79
}
export const stops=[
 ['鱼市',-.036,-.34,0,.175],['檐下',-1.01,5.58,.21,.171],
 ['廊楼',-.17,8.98,.085,.339],['回看',-.095,21.51,3.049,-.031],
 ['半坡',-.147,30.062,.014,.226]
]
export function controller(blocks){
 const p={x:0,n:0,yaw:0,pitch:0}
 function place(i){const [,x,n,a,b]=stops[i]; Object.assign(p,{x,n,yaw:a,pitch:b})}
 function valid(x,n){
  if(n<low||n>turn||Math.abs(x)>width(n))return false
  if(Math.abs(x-rail)<.073&&runs.some(f=>n>f-.07&&n<f+run*count*1.74+.06))return false
  return !blocks.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(n-b)<d)
 }
 function move(forward,side,meters){
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),d=meters/Math.max(Math.hypot(forward,side),1)
  const steps=Math.max(1,Math.ceil(meters/.026))
  const x=(forward*s+side*c)*d/steps,n=(forward*c-side*s)*d/steps
  for(let i=0;i<steps;i++){
   if(valid(p.x+x,p.n))p.x+=x
   if(valid(p.x,p.n+n))p.n+=n
  }
 }
 place(0)
 return {p,place,move,valid}
}

// Find a way back to the centre line without cutting through a rail or stall.
// Search only for the lateral approach. The long part is obstruction-free.
export function approach({valid,p}){
 const unit=.055,queue=[{x:p.x,n:p.n}],seen=new Set()
 for(let i=0;i<queue.length;i++){
  const t=queue[i]
  if(Math.abs(t.x)<unit&&valid(0,t.n)){
   const path=[{x:0,n:t.n}]
   for(let b=t;b.from;b=b.from)path.unshift(b)
   return path
  }
  for(const [dx,dn] of [[-Math.sign(p.x),0],[0,1],[0,-1],[Math.sign(p.x),0]]){
   const x=t.x+unit*dx,n=t.n+unit*dn
   const key=Math.round(x/unit)*1000+Math.round(n/unit)
   if(!seen.has(key)&&Math.abs(n-p.n)<5&&valid(x,n)&&valid((x+t.x)/2,(n+t.n)/2)){
    seen.add(key);queue.push({x,n,from:t})
   }
  }
 }
 return []
}
