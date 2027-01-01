// 取自「世界地图」两江城 v08 江盆与 v10 统一尺度版的建模记录。
// 东 +x，南 +z，以米为单位。岸线的采样序号也是地形参数，不能按岛的现名重排。
const {PI,sin,cos,sqrt,exp,hypot,atan2,min,max,abs}=Math
const portScale=sqrt(.4*822611.1392180064/410043.24347033614)
export const islands=[
  {name:'老城',x:515,z:42,w:423,d:617,phase:0,homes:4063},
  {name:'商埠',x:-403,z:-5,w:295*portScale,d:441*portScale,phase:1,homes:1862},
  {name:'西北小岛',x:-934,z:-802,w:88,d:64,h:7,phase:8,homes:20,rows:'21121211111112211122'},
  {name:'东南小岛',x:1120,z:652,w:77,d:51,h:6,phase:10,homes:20,rows:'21111211111212211211'},
  {name:'街岛',x:-386,z:834,w:172,d:19,h:4,phase:11,homes:43,rows:'231132122123111031201211200302321023023013220012022331'},
  {name:'一人岛',x:1625,z:-339,w:25,d:16,h:4.5,phase:15,homes:1,rows:'1'}
]
export const tau=2*PI
export const grade=Math.tan(PI/12)
const hill=(a,b=0)=>exp(-a*a-b*b)
function relief(i,u,v,r){
  const rim=max(0,1-r*r)
  if(i===1)return 2.1+rim*(2.8+9*hill((u+74)/116,(v-82)/158)+6.8*hill((u-95)/111,(v+154)/145))
  const q=u-42*sin(v/125)-20*sin(v/71)
  const high=154*hill((q-97)/106,(v+55)/356)
  const west=104*hill((q+153)/82,(v+86)/265)
  const spur=82*hill((u+112)/115,(v-228)/139)
  const shoulder=82*hill((q-12)/140,(v+307)/120)
  const rough=4*sin(.035*v+.016*u)+2.4*sin(.021*v-.041*u)
  return 2.1+rim*(12+rim*(high+west+spur+shoulder+rough))
}
function wob(i,a){
  const k=islands[i].phase
  if(i<2)a-=PI
  return 1+.066*sin(3*a+k*2)+.039*sin(5*a+3*k)+.025*cos(8*a-k)+.013*sin(14*a+1)
}
// 错开山城两端的岩岬。冬桥这一段不动，平面面积不变。
function bend(z){
  const t=max(0,-z-78),u=max(0,z-460)
  return -103*sin(t/144)**2+30*sin(t/80)**2+60*sin(u/130)**2
}
export function coast(i,a,r=1){
  const {x,z,w,d,h}=islands[i],f=r*(1+r*(wob(i,a)-1))
  const u=cos(a)*w*f,v=sin(a)*d*f
  const y=i<2?relief(i,u,v,r):2.1+(h-2.1)*(1-r*r)*(.84+.16*cos(a*3)*r)
  return [x+u+(i===0?bend(z+v):0),y,z+v]
}
export function polar(i,x,z){
  const island=islands[i],u=(x-island.x-(i===0?bend(z):0))/island.w,v=(z-island.z)/island.d
  return [atan2(v,u),hypot(u,v)]
}
export function radius(i,x,z){
  const [a,q]=polar(i,x,z)
  return q/wob(i,a)
}
export function ground(i,x,z){
  const [a,q]=polar(i,x,z)
  return coast(i,a,2*q/(1+sqrt(1+4*(wob(i,a)-1)*q)))[1]
}
export function resolution(i){
  return [i<2?360:92,i===0?106:i===1?50:12]
}
export function terrainPoint(i,j,m){
  const [n,steps]=resolution(i)
  const r=min(1,j/steps)+max(0,j-steps)*min(.12,4/islands[i].w)
  const p=coast(i,m*tau/n,r)
  if(j>steps)p[1]=j===steps+1?1.43:-4
  return p
}
// 散岛沿用 v10 的地块顺序，0 是留出的树院。两座小岛的巷道各通向朝内的埠。
export function settlement(i){
  const {x,z,rows}=islands[i],side=i===2?1:-1
  const sites=[],paths=[]
  const add=(u,y,v,angle,bays)=>sites.push({x:x+u,y,z:z+v,angle,w:3*bays,n:Number(rows[sites.length])})
  if(i===5)add(5,4.3,0,0,2)
  if(i===4)for(let j=-13;j<=13;j++)for(const k of [-1,1]){
    add(j*10.7,4.1-.26,k*(4.2/2+.8+5/2),k>0?PI:0,3)
  }
  const lane=u=>side*(i===2?11:6)+3*sin(u/21),bank=coast(i,side*PI/2)[2]-z
  if(i===2||i===3){
    for(let j=0;j<10;j++)for(const sign of [-1,1]){
      const u=(j-4.5)*11.6,v=lane(u)+sign*8
      add(u,ground(i,x+u,z+v),v,.14*cos(u/21)+(sign>0?PI:0),2)
    }
    function pave(point,n,width){
      const rows=[]
      for(let j=0;j<=n;j++)rows.push([-1,1].map(sign=>{
        const [u,v]=point(j/n,sign*width/2)
        return [x+u,ground(i,x+u,z+v)+.15,z+v]
      }))
      paths.push(rows)
    }
    pave((t,k)=>[110*t-55,lane(110*t-55)+k],85,3.5)
    pave((t,k)=>[k+5*sin(PI*t)*t,lane(0)*(1-t)+bank*t],48,2.2)
  }
  return {sites,paths,bank,side}
}
// 两座小岛的岸线朝向相反。猫、板面和步行共用埠根的坡面。
export function pierRamp(i){
  const {x,z}=islands[i],{side,bank}=settlement(i)
  const pier=z+bank,length=8.35,start=pier+side*6.37,end=start-side*length
  const base=1.22,climb=ground(i,x,end)+.159-base
  return {x,pier,side,base,start,end,length,climb,slope:-side*climb/length}
}
// 两江交汇。v 是长须江纵向中线以南的距离，u=x+z 跨越清水江。
export function edge(x,side){
  return 1100+286/(1+exp(-x/510))+466*hill((x-140)/1420)
    +62*sin(x*.004+side)+27*sin(x*.009+side*2)+13*sin(x*.015)
    +side*(67*sin(x*.002)-95*hill((x-540)/510))
}
const gap=v=>930+36*sin(v*.005)+14*sin(v*.013)-142/(1+exp((2570-v)/225))
export function bankPoint(side,a,t){
  const round=.5*(a+hypot(a,260))
  let x=a,v=0
  if(side){
    x=(side*(930+round)-1500-round+a)/(1+grade)
    for(let n=0;n<12;n++){
      v=edge(x,1)+t+round-a
      x=(side*(gap(v)+t+round)-v)/(1+grade)
    }
  }else v=-edge(x,-1)-t
  const z=x*grade+v
  const sand=side&&x>-950&&x<1800
  const h=.89+.32*cos(x*.006+z*.004)+.17*sin(x*.021-z*.009)
  const y=t===0?-4:t===17?(sand?.45:3.7):t===42?(sand?2.2:9):4+t**.69*h
  return [x,y,z]
}
export function nearLand(x,z){
  const v=z-grade*x,u=x+z
  return v< -edge(x,-1)+80||v>edge(x,1)-80&&abs(u)>gap(v)-110||
    islands.some(({w,d},i)=>radius(i,x,z)<1+32/min(w,d))
}
function shore(side){
  let x=0
  while(radius(side<0?1:0,x,0)>1)x+=side*.25
  return x
}
export const west=shore(-1),east=shore(1),mid=(west+east)/2
export function section(x){
  const t=min(1,abs(x-mid)*2/(east-west))
  return {w:15+30*t*t,crest:-1.23+.83*t**5}
}
