// 屋脊为 u，门前为 v。宅基、遮雨、通行和陈设共用这个坐标系。
const {sin,cos,hypot,min,max,abs,atan2,PI}=Math
export function place(h,u,v){
 const s=sin(h.yaw),c=cos(h.yaw)
 return [h.x+c*u+s*v,h.z-s*u+c*v]
}
export function contains(h,x,z,pad=0){
 const s=sin(h.yaw),c=cos(h.yaw),a=x-h.x,b=z-h.z
 return abs(a*c-b*s)<h.w/2+pad&&abs(a*s+b*c)<h.d/2+pad
}
// 在双方的四条法线上检验屋檐净距。
export function overlaps(a,b){
 const span=(h,t)=>abs(cos(h.yaw-t))*(h.w/2+.37)+abs(sin(h.yaw-t))*(h.d/2+h.eave+.12)
 return [a.yaw,b.yaw,a.yaw+PI/2,b.yaw+PI/2].every(t=>
  abs((a.x-b.x)*cos(t)-(a.z-b.z)*sin(t))<span(a,t)+span(b,t))
}
export function distance([x,z],[[a,b],[u,v]]){
 const dx=u-a,dz=v-b,t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
 return hypot(x-a-t*dx,z-b-t*dz)
}
function along([a,b],[x,z],fn){
 const steps=Math.ceil(hypot(x-a,z-b)/.22)
 for(let i=0;i<=steps;i++){
  const t=i/(steps||1)
  if(!fn(a+t*(x-a),b+t*(z-b)))return false
 }
 return true
}
export const landing=[
 {at:[-11.65,0],uses:['铺面']},{at:[11.65,0],uses:['舟户']}
]
// 由渡口沿先后形成的岔路安家。院中留给晒席和运篓的地方不植树。
export function grow(yards,height,shore,rnd,exit){
 const homes=[],lanes=[],clearings=[]
 for(const [i,{at,via,uses}] of yards.entries()){
  const visited=new Set([i])
  for(let v=via;v!=null;v=yards[v].via){
   if(visited.has(v)||!yards[v])throw Error('院路无出口 '+i)
   visited.add(v)
  }
  const to=via==null?exit(at):yards[via].at
  if(!to||!along(at,to,(x,z)=>height(x,z)>.32))throw Error('院路断开 '+i)
  lanes.push([at,to,.43])
  clearings.push([at,uses.includes('晒席')?2.12:1.08])
 }
 const open=(h,gap)=>lanes.every(([a,b,r])=>along(a,b,(x,z)=>!contains(h,x,z,gap+r)))
 for(const [i,{at:[X,Z],uses}] of yards.entries()){
  for(const [j,use] of uses.entries()){
   const k=Math.sign(X),id=X+','+Z+'/'+j,r=t=>rnd(id,t)
   const shop=use==='铺面',dry=use==='晒席',boat=use==='舟户'
   const w=shop?3.48:dry?4.25+r('w'):2.65+1.21*r('w')
   const d=shop?3:boat?2.24:2.46+r('d')*.76
   const eave=dry?.79:boat?.38:.54
   let best,score=Infinity
   // 同一块地先找平实、近路的朝向，舟户靠水，晒席户要更宽的朝阳面。
   for(let m=0;m<(shop?1:112);m++){
    const yaw=shop?atan2(lanes[i][1][0]-X,lanes[i][1][1]-Z):m*2.39996323+r('origin')*6.28
    const gap=shop?.85:(dry?2.8:1.67)+(m%7)*.34
    const x=X-sin(yaw)*(gap+d/2),z=Z-cos(yaw)*(gap+d/2)
    const h={id,x,z,w,d,k,yaw,eave,use,yard:i,seat:!dry}
    if(shore(x,z)<1.7||homes.some(b=>overlaps(h,b)))continue
    if(clearings.some(([a,radius],q)=>q!==i&&contains(h,...a,radius)))continue
    let lo=Infinity,hi=-Infinity
    for(const u of [-w/2,0,w/2])for(const v of [-d/2,0,d/2,d/2+.8]){
     const y=height(...place(h,u,v));lo=min(lo,y);hi=max(hi,y)
    }
    const door=place(h,0,d/2)
    if(lo<.39||hi-lo>.17||!along(door,[X,Z],(a,b)=>height(a,b)>.38&&!homes.some(t=>contains(t,a,b,.83))))continue
    const cost=(hi-lo)*12+gap*.15+(boat?shore(x,z)*.29:dry?-cos(yaw)*.86:0)+r('tie'+m)*.21
    if(cost>=score||!open(h,shop?.25:eave+.09))continue
    best=h;score=cost
   }
   if(!best)throw Error('院落无合适宅地 '+id+' '+use)
   homes.push(best);lanes.push([place(best,0,d/2),[X,Z],.29])
  }
 }
 return {homes,lanes,clearings}
}

// 按当地的安家次序试址。先来者留下屋基、门径和遮挡，地方函数自定取舍。
export function settleInOrder({requests,existing=[],permit,compare}){
 const settled=[],occupied=[...existing],rejected={}
 for(const request of [...requests].sort((a,b)=>a.phase-b.phase)){
  let winner,score=-Infinity,tried=0
  for(const plot of request.options){
   const why=permit(plot,occupied,request)
   if(why){rejected[why]=(rejected[why]||0)+1;continue}
   const choice=compare(plot,occupied,request)
   if(!Number.isFinite(choice.value))throw Error('缺少可比较的宅地依据')
   tried++
   if(choice.value>score){score=choice.value;winner={...plot,...choice.facts}}
  }
  if(winner){
   const home={...winner,phase:request.phase,preference:request.preference,tried}
   occupied.push(home);settled.push(home)
  }
 }
 return {settled,rejected}
}

// 取旋转后屋底的格点，不让失效采样漏过硬限制。
export function bed(h,height,allowed){
 let low=Infinity,high=-Infinity
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  const [x,z]=place(h,h.w*i/4,h.depth*j/4),y=height(x,z)
  if(!Number.isFinite(y)||!allowed(x,z,y))return null
  low=min(low,y);high=max(high,y)
 }
 return {low,high,rise:high-low}
}

// 沿视线按实距采地面。屋顶用保守外廓与线段求交，窄屋也不会被步距跳过。
export function outlook([x,y,z],[u,v,w],height,roofs,step,skip){
 const dx=u-x,dz=w-z,dy=v-y,n=Math.ceil(hypot(dx,dz)/step)
 if(!(step>0&&Number.isFinite(n)))throw Error('视线采样无效')
 for(let i=1;i<n;i++){
  const t=i/n
  if(!(height(x+dx*t,z+dz*t)<y+t*dy))return '地形'
 }
 for(const h of roofs){
  if(h===skip)continue
  let lo=0,hi=1
  for(const [a,b,r] of [[h.x-x,dx,h.half[0]],[h.z-z,dz,h.half[1]]]){
   if(!b){if(abs(a)>r)hi=-1;continue}
   const m=a/b,k=r/abs(b)
   lo=max(lo,m-k);hi=min(hi,m+k)
  }
  if(lo<=hi&&y+dy*(dy>0?lo:hi)<=h.top)return '屋顶'
 }
 return '可见'
}
