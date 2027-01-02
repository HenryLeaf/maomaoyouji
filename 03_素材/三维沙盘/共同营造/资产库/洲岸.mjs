import {sample,types} from '../河岸.js'
import {footings,entrySteps} from '../坡基.js'
import {meshHeight} from './坡地采高.mjs'
import {skiffLoad} from './舟尺.mjs'
import {flotation,berthDepth} from '../引擎/物理.mjs'
const {max,min,abs,sin,cos,hypot}=Math
export function island({seed,plots,load,kind}){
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
 for(const [i,[x,z]] of plots.entries()){
  const k=x>0?1:-1,w=3.3+rand(i,'width')*.8,d=2.6+rand(i,'depth')*.58,front=x-k*d/2,parts=[]
  const ground=(u,v)=>height(x-k*v,z+k*u)
  let high=-Infinity,low=Infinity
  for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){
   const y=ground(a*w/8,b*d/8)
   high=max(high,y);low=min(low,y)
  }
  if(!(low>.28&&high-low<.22)||houses.some(h=>abs(x-h.x)<(h.d+d)/2+1.3&&abs(z-h.z)<(h.w+w)/2+.6))throw Error('宅地重叠、临水或过陡 '+i)
  const floor=high+.054
  footings(w,d,1,(u,v)=>ground(u,v)-floor,(...args)=>parts.push(args))
  const steps=entrySteps(1,(v,u)=>ground(u,v+d/2)-floor,.65,(u,y,v,...a)=>parts.push([u,y,v+d/2,...a]))
  if(steps.review)throw Error('门阶过陡')
  houses.push({x,z,k,w,d,front,floor,parts,storey:1.29+.26*rand(i,'beam'),pitch:.49+.16*rand(i,'pitch'),side:i%2?-1:1,lit:i%3!==1})
 }
 const docks=[{x:-8,z:0,k:-1},{x:8,z:0,k:1}]
 const onPier=(x,z)=>abs(z)<=.65&&abs(x)>=4.5&&abs(x)<=11.5
 const boats=docks.map(({k})=>{
  const point={x:5.6*k,z:k*1.03}
  return {...point,...flotation(skiffLoad,load,berthDepth(height,point,skiffLoad))}
 })
 const inside=(x,z,pad)=>houses.some(h=>abs(x-h.x)<h.d/2+pad&&abs(z-h.z)<h.w/2+pad)
 for(let i=0;i<1150;i++){
  const x=rand(i,'tree')*75-35,z=rand(i,'woods')*96-48,y=height(x,z)
  if(y<.43||inside(x,z,1.35)||abs(z)<2||x>-13&&x<13)continue
  trees.push({x,y,z,size:.65+rand(i,'crown')*1.85})
 }
 function surface(x,z){
  if(onPier(x,z))return .64
  const y=height(x,z)
  if(y<.09||inside(x,z,.13)||trees.some(t=>hypot(t.x-x,t.z-z)<.22))return NaN
  return y
 }
 return {kind,s:types.水湾,n,size,grid,height,shore,houses,docks,boats,trees,surface,inside}
}
