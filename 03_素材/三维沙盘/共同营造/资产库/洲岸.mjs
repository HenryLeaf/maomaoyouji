import {grow,place,contains,overlaps,distance,landing} from './依院成村.mjs'
import {sample,types,passable} from '../河岸.js'
import {footings,entrySteps} from '../坡基.js'
import {meshHeight} from './坡地采高.mjs'
import {skiffLoad} from './舟尺.mjs'
import {flotation,berthDepth} from '../引擎/物理.mjs'
const {max,min,abs,sin,cos,hypot}=Math
export function island({seed,plots,yards=landing,load,kind}){
 if(kind!=='江洲'||!Number.isInteger(seed))throw Error('江洲地貌缺参数')
 const rand=(i,k)=>sample(k+'-'+i+'-'+seed+'~')
 const bank=z=>-7+1.2*sin(z*.18)+.9*sin(z*.36)
 const shore=(x,z)=>max(bank(z)-x,14*(1-hypot((x-21-1.25*sin(z*.23))/14,z/39)))
 // 以渲染三角网为唯一地面，两端向远岸过渡。
 const n=400,size=200,grid=new Float32Array((n+1)**2)
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  const x=(i-n/2)*size/n,z=(j-n/2)*size/n,r=shore(x,z)
  const base=min(.55+.065*sin(x*.51)*cos(z*.42),max(-2,r*.37))
  grid[j*(n+1)+i]=base+max(0,-x-22)*(.27+.12*cos(z*.14)+.06*sin(x*.42))
 }
 const coord=i=>i*size/n-size/2
 const height=meshHeight({getX:coord,getZ:i=>coord(i/(n+1)),getY:i=>grid[i]},n,n)
 const houses=[],trees=[]
 const {homes,lanes,clearings}=plots?{homes:plots.map(([x,z],i)=>{
  const k=x>0?1:-1
  return {x,z,k,w:3.3+rand(i,'width')*.8,d:2.6+rand(i,'depth')*.58,yaw:-k*Math.PI/2,eave:.62}
 }),lanes:[],clearings:[]}:grow(yards,height,shore,rand,([x])=>[Math.sign(x)*11.48,0])
 const road=(x,z,pad=0)=>lanes.some(l=>distance([x,z],l)<l[2]+pad)||clearings.some(([[X,Z],r])=>hypot(x-X,z-Z)<r+pad)
 for(const [i,h] of homes.entries()){
  const {x,z,k,w,d,use,id=i}=h,parts=[]
  const ground=(u,v)=>height(...place(h,u,v))
  let high=-Infinity,low=Infinity
  for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){
   const y=ground(a*w/8,b*d/8)
   high=max(high,y);low=min(low,y)
  }
  if(!(low>.28&&high-low<.22)||houses.some(b=>overlaps(b,h)))throw Error('宅地重叠、临水或过陡 '+i)
  const floor=high+.054
  footings(w,d,1,(u,v)=>ground(u,v)-floor,(...args)=>parts.push(args))
  const steps=entrySteps(1,(v,u)=>ground(u,v+d/2)-floor,.65,(u,y,v,...a)=>parts.push([u,y,v+d/2,...a]))
  if(steps.review)throw Error('门阶过陡')
  const palette=use==='舟户'?[0xc49364,0x474643]:use==='晒席'?[0xf5dcad,0x84613c]:rand(id,'lime')>.52?[0xe8d9bd,0x424f5a]:[0xd8bf96,0x5e5047]
  houses.push({...h,floor,parts,steps,storey:(use==='舟户'?1.18:1.34)+.29*rand(id,'beam'),
   pitch:(use==='晒席'?.37:.48)+.21*rand(id,'pitch'),wall:palette[0],roof:palette[1],
   side:use==='铺面'?1:rand(id,'porch')>.5?-1:1,lit:rand(id,'light')>.32})
 }
 const docks=[{x:-8,z:0,k:-1},{x:8,z:0,k:1}]
 const onPier=(x,z)=>abs(z)<=.65&&abs(x)>=4.5&&abs(x)<=11.5
 const boats=docks.map(({k})=>{
  const point={x:5.6*k,z:k*1.03}
  return {...point,...flotation(skiffLoad,load,berthDepth(height,point,skiffLoad))}
 })
 const inside=(x,z,pad)=>houses.some(h=>contains(h,x,z,pad))
 for(let i=0;i<1150;i++){
  const x=rand(i,'tree')*75-35,z=rand(i,'woods')*96-48,y=height(x,z)
  if(y<.43||road(x,z,.95)||inside(x,z,1.35)||abs(z)<2||x>-13&&x<13)continue
  trees.push({x,y,z,size:.65+rand(i,'crown')*1.85})
 }
 function surface(x,z){
  if(onPier(x,z))return .64
  const y=height(x,z)
  if(y<.09||inside(x,z,.13)||trees.some(t=>hypot(t.x-x,t.z-z)<.22))return NaN
  for(const h of houses){
   const a=x-h.x,b=z-h.z,s=sin(h.yaw),c=cos(h.yaw)
   const u=a*c-b*s,v=a*s+b*c-h.d/2
   if(v<=0||v>.88)continue
   if(abs(u)<.325&&v<h.steps.n*.168)return h.floor-Math.floor(v/.168)*h.steps.rise
   if(h.use==='晒席'&&abs(v-.65)<.12&&abs(abs(u)-h.w*.32)<.66)return NaN
   if(h.seat&&abs(u-h.side*h.w*.307)<.36&&v<.59)return h.floor
  }
  return y
 }
 // 在植树、门阶与晒架落地之后逐段验路。每院沿 via 必至本岸渡口。
 if(!plots){
  for(const h of houses){
   const step=place(h,0,h.d/2+.14)
   if(!passable(surface,...step,...yards[h.yard].at))throw Error('门前断路 '+h.id)
  }
  for(const [from,to] of lanes.slice(0,yards.length))
   if(!passable(surface,...from,...to))throw Error('去渡口的路不通 '+from)
 }
 return {kind,lanes,clearings,road,s:types.水湾,n,size,grid,height,shore,houses,docks,boats,trees,surface,inside}
}
