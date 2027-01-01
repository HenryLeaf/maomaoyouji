// 一条水面作为本地零高程。x 横穿两岸，z 沿水，房门朝向水边的路。
import {body} from './世界.js'
import {footings,entrySteps} from './坡基.js'
const {sin,cos,abs,max,min,hypot}=Math
export const types={
 河谷:{radius:3,bend:3.3,rise:.34,bank:2.2,pitch:.47,eave:.42,spacing:5.1,wood:0x684132,wall:0xe6d5ac,roof:0x44555e},
 坡岸:{radius:1.85,bend:1.9,rise:.83,bank:1.55,pitch:.89,eave:.26,spacing:4.6,wood:0x55342d,wall:0xa9633c,roof:0x4c3b36},
 水湾:{radius:6,bend:2.3,rise:.12,bank:3,pitch:.32,eave:.62,spacing:6.6,wood:0x825437,wall:0xf1e1c5,roof:0x546976}
}
// 按对象取随机数，修一户不会改变另一户的灯、毛色和屋顶。
export function sample(key){
 let n=2166136261
 for(const c of key)n=Math.imul(n^c.charCodeAt(0),16777619)
 return (n>>>0)/4294967296
}
export function river({kind,seed=1,omit=[],style={},years=3}){
 if(!Object.hasOwn(types,kind)||!Number.isInteger(years)||years<1||years>3)throw Error('地貌或生长阶段无效')
 const s={...types[kind],...style}
 if(Object.keys(style).some(k=>!Object.hasOwn(types[kind],k)))throw Error('未知的地方参数')
 if(!Object.values(s).every(Number.isFinite)||s.spacing<4.4||s.bank<1.4||s.radius<1||s.rise<=0||s.pitch<=0||s.eave<0)throw Error('地块参数无效')
 const phase=sample(String(seed))*6
 const center=z=>s.bend*sin(z*.092+phase)+.6*sin(.21*z)
 const radius=z=>s.radius*(1+.14*cos(z*.21))+(kind==='水湾'?5*Math.exp(-((z-9)**2)/70):0)
 const shore=(k,z)=>center(z)+k*radius(z)
 const road=(k,z)=>shore(k,z)+k*s.bank
 const cross=(x,z)=>abs(x-center(z))-radius(z)
 const height=(x,z)=>{
  const q=cross(x,z)
  if(q<0)return max(-1.35,q*.86)
  const t=max(0,q-s.bank-1.6)
  return min(1,q/.95)*(.46+.05*sin(z*.42))+
   s.rise*(.16*t+max(0,t-4)*(.66+.22*sin(z*.14+phase+x*.12)+.19*sin(x*.37)))+
   max(0,abs(z)-30)*s.rise*(.47+.31*cos(x*.21))
 }
 const bridge={left:road(-1,0),right:road(1,0),width:1.24,y:.54}
 const houses=[],rejected=[],trees=[]
 const stairWidth=body.door.w2*1.8
 for(const k of [-1,1])for(let i=-5;i<=5;i++){
  const id=k+'/'+i,epoch=1+Math.floor(abs(i)/2)
  if(epoch>years||omit.includes(id))continue
  const r=t=>sample(seed+':'+id+':'+t)
  // Grow outwards from the crossing. Keep deliberate garden gaps.
  if(abs(i)>1&&r('garden')<(kind==='水湾'?.32:.18))continue
  const z=i*s.spacing+(r('along')-.5)*1.28
  if(abs(z)>29)continue
  const w=2.27+r('w')*(kind==='水湾'?1.8:.91),d=1.91+r('d')*.66
  const front=road(k,z)+k*(1.1+r('front')*(kind==='坡岸'?.63:1.48))
  const x=front+k*d/2
  const local=(u,v)=>height(x-k*v,z+k*u)
  const floor=max(...Array.from({length:5},(_,a)=>max(...Array.from({length:5},(_,b)=>local(w*(a/4-.5),d*(b/4-.5))))))+.079
  const parts=[],emit=(...args)=>parts.push(args)
  const base=footings(w,d,1,(u,v)=>local(u,v)-floor,emit)
  const stairs=entrySteps(1,(v,u)=>local(u,d/2+v)-floor,stairWidth,
   (u,y,v,...rest)=>emit(u,y,v+d/2,...rest))
  const gap=min(...[-.5,0,.5].map(t=>k*(front-road(k,z+w*t))))
  if(stairs.review||stairs.n*.168>abs(front-road(k,z))-.45||gap<.59||base.high>0||
     houses.some(h=>abs(h.z-z)<(h.w+w)/2+.5&&h.k===k)){
   rejected.push(id);continue
  }
  houses.push({id,x,z,k,w,d,front,floor,base,parts,stairs,epoch,storey:1.21+r('h')*.36,upper:r('loft')<(kind==='河谷'?.57:kind==='坡岸'?.28:.09),pitch:s.pitch*(.84+.29*r('slope')),side:r('side')>.5?1:-1,
   coat:['ginger','grey','honey','tux','socks'][Math.floor(r('coat')*5)],lit:r('lit')>.43})
 }
 for(let i=0;i<540;i++){
  const r=t=>sample(seed+'/tree/'+i+'/'+t)
  const z=r('z')*78-39,k=r('k')<.5?-1:1
  const q=i<75?.48+r('q')*(s.bank-1.1):r('q')*30,x=shore(k,z)+k*q,y=height(x,z)
  if(abs(z)<1.2||q<.34||q>s.bank-.85&&q<s.bank+5.4||y>14||abs(x)>39)continue
  if(trees.some(t=>hypot(t.x-x,t.z-z)<1.1))continue
  trees.push({x,z,y,size:.64+r('size')*1.35,reed:q<.72,conifer:s.rise>.5||y>4})
 }
 const withinBridge=(x,z)=>abs(z)<=bridge.width/2&&x>=bridge.left&&x<=bridge.right
 function surface(x,z){
  if(withinBridge(x,z)){
   if(abs(z)>.47&&x>bridge.left+.55&&x<bridge.right-.55)return null
   return bridge.y
  }
  const y=height(x,z)
  if(abs(x)>39||abs(z)>39||cross(x,z)<body.head)return null
  for(const h of houses){
   const u=abs(z-h.z),v=(h.front-x)*h.k
   if(u<h.w/2+body.head&&v>-h.d-body.head&&v<body.head)return null
   if(abs((z-h.z)*h.k-h.side*h.w*.307)<.36&&v>=0&&v<.59)return h.floor
   if(u<=stairWidth/2&&v>=0&&v<h.stairs.n*.168)return h.floor-Math.floor(v/.168)*h.stairs.rise
  }
  if(trees.some(t=>!t.reed&&abs(t.x-x)<.18&&abs(t.z-z)<.18))return null
  return y
 }
 return {kind,seed,s,center,radius,shore,road,cross,height,bridge,houses,trees,rejected,surface}
}
// Check a swept step, including narrow strips of water and the last riser.
export function passable(surface,x,z,X,Z){
 const n=max(1,Math.ceil(hypot(X-x,Z-z)/.045))
 let previous=surface(x,z)
 if(!Number.isFinite(previous))return false
 for(let i=1;i<=n;i++){
  const y=surface(x+(X-x)*i/n,z+(Z-z)*i/n)
  if(!Number.isFinite(y)||abs(y-previous)>body.shoulder*.49)return false
  previous=y
 }
 return true
}
export function audit(p){
 const {bridge:b,houses,surface,road}=p
 if(!passable(surface,b.left,0,b.right,0))throw Error('断桥')
 for(const k of [-1,1]){
  if(!houses.some(h=>h.k===k))throw Error('单岸无可达住宅')
  for(let i=-290;i<290;i++){
   const z=i/10
   if(!passable(surface,road(k,z),z,road(k,z+.1),z+.1))throw Error('岸路不连通 '+z)
  }
 }
 for(const h of houses){
  if(!passable(surface,road(h.k,h.z),h.z,h.front-h.k*(body.head+.01),h.z))throw Error('门阶不可达 '+h.id)
 }
 return houses.length
}

// Sample points under the eave or on the approach. Each resident keeps its own preference.
export function perch(h,sky,rain,winter){
 const r=sample(h.id+'rest')
 const sheltered=rain||sky===3||r<.22
 const facing=(sky===0?-1:sky===2?1:0)===h.k
 const sun=facing&&(winter||r>.55)
 const distance=sheltered?.27:sun?.98:.74
 return {x:h.front-h.k*distance,z:h.z+h.k*h.side*h.w*.307,sheltered,pose:sheltered?'loaf':sun?'sleep':'sit'}
}
