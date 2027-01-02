// 原点取每户地面中心。留给屋檐和后来者的净距用米；实际阻挡按墙面旋转。
// 水岸、先后次序、街宽与房型由地方传入，聚落不共享轮廓。
export function neighbourhood({dry,seed,existing=[],avoid=()=>false,frontage=()=>0}){
 const {sin,cos,hypot,floor}=Math,homes=[],paths=[],grid=new Map()
 const cell=(x,z)=>floor(x/8)*100000+floor(z/8)
 function reserve(p){
  const id=cell(p.x,p.z)
  if(!grid.has(id))grid.set(id,[])
  grid.get(id).push(p)
 }
 for(const b of existing)reserve(b)
 function touches(x,z,predicate){
  const id=cell(x,z)
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   const here=grid.get(id+100000*a+b)
   if(here?.some(predicate))return true
  }
  return false
 }
 const near=(x,z,r)=>touches(x,z,p=>(p.x-x)**2+(p.z-z)**2<(p.r+r)**2)
 function path(name,kind,epoch,points,width,side=0){
  const road={name,kind,epoch,points,width,side}
  paths.push(road)
  for(const [x,z] of points)reserve({x,z,r:width/2,lane:true})
 }
 function settle(road,limit){
  let next=seed()*3
  const {name,kind,epoch,points,width,side}=road
  for(let i=1;i<points.length-1&&homes.length<limit;i++){
   const [a,b]=points[i-1],[p,q]=points[i],[e,f]=points[i+1]
   next-=hypot(p-a,q-b)
   if(next>0)continue
   next=3.65+seed()*2.1+(seed()<.1?seed()*8:0)
   for(const sign of side?[side]:[1,-1]){
    if(homes.length>=limit||seed()<(epoch===2?.19:.06))continue
    const yaw=Math.atan2(f-b,a-e)+(sign<0?Math.PI:0)
    const w=2.23+seed()*(kind===1?1.5:1.14),d=1.94+seed()*1.05
    const radius=hypot(w+.52,d+.48)*.5
    const gap=radius+width*.5+.15+seed()**2*1.24+frontage(road,p,q,sign)
    const x=p-gap*sin(yaw),z=q-gap*cos(yaw)
    if(avoid(x,z,radius)||near(x,z,radius)||!dry(x,z,radius))continue
    // 深门坪也属于这一户。先验旧屋，再给后来落脚的邻居留出路界。
    const route=[]
    for(let t=width/2;t<gap-d/2;t+=.24){
     const u=p-t*sin(yaw),v=q-t*cos(yaw)
     if(blocked(u,v)||!dry(u,v,0)){route.length=0;break}
     route.push({x:u,z:v,r:.22,lane:true})
    }
    if(!route.length)continue
    const h={x,z,w,d,r:radius,yaw,kind,epoch,street:name,lane:[p,q],gap,
     form:Math.floor(seed()*5),shade:seed(),high:seed()<(kind===0?.49:kind===1?.24:.13)}
    homes.push(h);reserve(h);route.forEach(reserve)
   }
  }
 }
 function blocked(x,z){
  return touches(x,z,p=>{
   if(p.lane||!p.d||!p.w)return false
   const s=sin(p.yaw),c=cos(p.yaw),a=x-p.x,b=z-p.z
   return Math.abs(a*c-b*s)<p.w/2+.115&&Math.abs(a*s+b*c)<p.d/2+.115
  })
 }
 return {path,paths,settle,homes,blocked,near,reserve}
}
