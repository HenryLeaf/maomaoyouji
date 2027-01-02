import {clearing} from './snowline.js'
// Trial extension. These names identify places in the model only.
// Each seed is a street junction, with a preferred bearing for the lanes
// that grow out from it. The river and the ridge take precedence.
import {lot,intersects,inside} from './lots.js'
const {cos,sin,hypot,abs,PI}=Math
export const wards=[
 ['松背',-343,29,-.18,'wood'],
 ['南坳',-411,171,.41,'porch'],
 ['上街',-486,-30,.22,'loft'],
 ['北窄街',-507,-141,-.67,'shutter'],
 ['斑石坡',-568,106,-.38,'stone'],
 ['半晴里',-547,260,.73,'porch'],
 ['河头',-638,381,.85,'quay'],
 ['瓦背',-651,-51,-.31,'stone'],
 ['北埠',-634,-289,-.88,'quay'],
 ['横木巷',-751,-176,-.14,'shutter'],
 ['老松根',-770,53,.46,'wood'],
 ['廊前',-716,226,.28,'porch'],
 ['南堆',-790,434,1.05,'quay'],
 ['下雪街',-862,-438,-.68,'quay'],
 ['风口',-901,-261,.33,'shutter'],
 ['西坡市',-875,-62,-.2,'loft'],
 ['近山',-912,133,.16,'wood'],
 ['长檐下',-872,311,-.55,'porch']
]
export const markets=[[-486,-30],[-716,226],[-634,-289],[-875,-62]]
// Placed by the channel normal at the two working banks.
export const yards=[[-488,344],[-665,520],[-550,-286],[-743,-516]]
export const rise=[-419,35]
export const meadows=[[-602,193,34,23],[-823,-344,39,27]]
export const open=(x,z)=>meadows.some(([a,b,u,v])=>((x-a)/u)**2+((z-b)/v)**2<1)
export function seedFrom(n){
 let s=n
 return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
}
const smooth=(a,b,x)=>{const f=Math.max(0,Math.min(1,(x-a)/(b-a)));return f*f*(3-2*f)}
const hill=(v,w)=>Math.exp(-((v/w)**2))
export function upland(x,z,h,d){
 if(x>=-251)return h
 // Descend from the old wood, climb a spur, then follow the slope down
 // to the two arms. The through road bends around the crest.
 const axis=24+32*sin(.017*x+.29)+8*cos(.044*x)
 const fold=hill(z-axis,152)
 const notch=hill(x+414,65)*hill(z-28,108)
 const back=hill(x+814,145)*hill(z+83,272)
 const edge=smooth(21,103,d)
 const high=7+fold*(25+6*cos(x*.031))+20*notch+25*back+
   5*cos(x*.033+z*.016)+4*sin(z*.039-x*.009)+2*sin(.068*x+.02*z)*cos(.072*z)
 // A low saddle in the pines keeps the west window's view to White Ridge.
 const saddle=hill(z+23+.179*(x+222),96)*hill(x+325,69)
 const spurs=24*smooth(504,803,abs(z))*(.91+.67*cos(.035*x+.012*z)+.3*sin(.037*z))
 return h+(high*(1-.62*saddle)+spurs-h)*edge*smooth(251,376,-x)
}
// Centreline and outward direction face the water. The centre lies on land.
export function slips(spine){
 return yards.map(([x,z],i)=>{
  const p=spine.reduce((a,b)=>hypot(b[0]-x,b[1]-z)<hypot(a[0]-x,a[1]-z)?b:a)
  const a=Math.atan2(p[2],p[3])+(p[3]*z<0?PI:0)
  return lot(p[0]-sin(a)*36,p[1]-cos(a)*36,39,18,a)
 })
}
function buckets(step=18){
 const cells=new Map(),key=(x,z)=>Math.floor(x/step)*8192+Math.floor(z/step)
 return {at:(x,z)=>cells.get(key(x,z))||[],add(p,size){
  const n=Math.ceil(size/step),id=key(p.x,p.z)
  for(let u=-n;u<=n;u++)for(let v=-n;v<=n;v++){
   const k=id+8192*u+v
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push(p)
  }
 }}
}
function district(x,z){
 let best=Infinity,id
 for(const [i,[,a,b]] of wards.entries()){
  const q=(x-a)**2+(z-b)**2
  if(q<best){best=q;id=i}
 }
 return id
}
function site(x,z,distance){
 const boundary=hill(x+700,181)
 const rim=sin(z*.048)*12+cos(x*.034+z*.051)*8+sin(.082*x+.032*z)*5
 return x<-290&&x>-936+rim*2.1+Math.max(0,abs(z)-287)*.49&&
   z<451+rim*2.4+boundary*63&&z>-446+rim*2&&
   z>1.35*(x+391)-117&&z<-(x+318)*1.58+208&&distance(x,z)>32
}
export function layout(ground,distance,spine){
 // Index the first river contact on either side of each meridian.
 // Distance alone cannot distinguish a clear bank from the opposite one.
 const limits=new Map()
 for(const [x,z] of spine){
  if(x> -251)continue
  const key=Math.floor(x/4)
  if(!limits.has(key))limits.set(key,[-Infinity,Infinity])
  const b=limits.get(key)
  if(z<0)b[0]=Math.max(z,b[0])
  else b[1]=Math.min(z,b[1])
 }
 const buildable=(x,z)=>{
  const b=limits.get(Math.floor(x/4))
  return b&&z>b[0]&&z<b[1]&&site(x,z,distance)
 }
 const rnd=seedFrom(67331),blocks=[],roads=[],occupied=buckets(),lanes=buckets(10),docks=slips(spine)
 const keep=h=>occupied.add(h,h.r+10)
 const near=(x,z,pad)=>occupied.at(x,z).some(h=>inside(h,x,z,pad))
 for(const h of docks)keep(h)
 for(const [x,z] of markets)keep(lot(x,z,40,30))
 keep(lot(...rise,27,27))
 const way=(x,z,d)=>lanes.at(x,z).some(p=>(x-p.x)**2+(z-p.z)**2<(d+p.w)**2)
 function road(points,w){
  if(points.length<2)return
  const samples=[]
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[u,v]=points[i],n=Math.ceil(hypot(u-x,v-z)/1.16)
   for(let j=0;j<n;j++){
    const p={x:x+(u-x)*j/n,z:z+(v-z)*j/n,w:w*.5}
    lanes.add(p,9);samples.push(p)
   }
  }
  roads.push({points,w,samples})
 }
 // Roads link the actual centres of neighbouring markets. A second way
 // down to each slip lets the middle of a market empty out in spring.
 const node=i=>typeof i==='number'?wards[i].slice(1,3):i
 for(const line of [
   [[-280,-3],[-313,1],0,[-389,28],rise,2,7,15,[-991,-74]],
   [0,[-373,96],1,5,6,12,17,16,15,14,13],
   [0,[-398,-64],3,8,13],[3,2,4,5,11,17],
   [1,4,7,[-619,-181],8],[8,9,7,10,11,6],
   [14,9,15,10,16],[2,[-495,83],1],[9,13],
   ...docks.map((h,i)=>[[1,6,3,8][i],[h.x-sin(h.a)*9,h.z-cos(h.a)*9]])
 ]){
  const nodes=line.map(node),curve=[]
  for(let i=1;i<nodes.length;i++){
   const [x,z]=nodes[i-1],[u,v]=nodes[i],l=hypot(u-x,v-z)
   for(let j=0;j<l;j+=5){
    const t=j/l,b=sin(PI*t)*(cos(x)*.058+.019*sin(t*PI*2))
    curve.push([x+t*(u-x)+b*(v-z),z+t*(v-z)-b*(u-x)])
   }
  }
  road([...curve,nodes.at(-1)],3.2+rnd()*1.7)
 }
 // Parallel curves branch off a gently crooked uphill lane in each ward.
 // End each lane at a party boundary or the river. Retain the entrance end.
 for(const [i,[,x,z,a,type]] of wards.entries()){
  const step=type==='wood'?19:type==='loft'?15:16
  const c=cos(a),s=sin(a)
  function point(f,t){
   const u=f+8*sin(t*.033+i)+4*sin(t*.066+f*.01+i)
   const v=t+7*sin(f*.039+i)+2.1*cos(f*.079-t*.01)
   return [x+c*u+s*v,z-s*u+c*v]
  }
  for(const cross of [true,false]){
   for(let j=-12;j<=12;j++){
    if(cross&&j%4)continue
    const t=j*step+(rnd()-.5)*1.7
    let points=[]
    const end=()=>{if(points.length>=5)road(points,cross?2.14:1.49);points=[]}
    for(let r=-200;r<=200;r+=4){
     const q=cross?point(t,r):point(r,t)
     if(district(...q)===i&&buildable(...q)&&!open(...q))points.push(q)
     else end()
    }
    end()
   }
  }
 }
 function place(x,z,w,d,a){
  if(clearing(x,z)||!buildable(x,z)||distance(x,z)<37||open(x,z))return false
  // Leave tongues of forest between neighbourhoods and ragged edges
  // where the outer lanes thin out towards the west.
  const gap=cos(.026*x+.033*z)+.55*sin(.076*x+.038*z)+.5*cos(.031*x-.062*z)
  if(gap>1.54||x< -830&&gap>1.13||x> -362&&gap>.7)return false
  const h=lot(x,z,w,d,a)
  if(occupied.at(x,z).some(p=>intersects(h,p,.46)))return false
  if(lanes.at(x,z).some(p=>inside(h,p.x,p.z,p.w+.09)))return false
  const hits=[]
  for(const u of [-.44,.44])for(const v of [-.41,.41])hits.push(ground(x+u*w*h.c+v*d*h.s,z-u*w*h.s+v*d*h.c))
  const top=Math.max(...hits),bottom=Math.min(...hits)
  if(top-bottom>3.05)return false
  const ward=district(x,z),type=wards[ward][4]
  const r=rnd(),tall=type==='loft'||type==='stone'
  const levels=r<(tall?.17:type==='wood'?.02:.05)?2:1
  const doorX=-.194*w
  const apron=v=>ground(x+doorX*h.c+v*h.s,z-doorX*h.s+v*h.c)
  const floor=Math.max(top-.56,ground(x,z)+.11,apron(d*.404)+.16,apron(d*.404+.49)+.09)
  Object.assign(h,{ward,type,levels,floor,base:bottom-.4,variant:Math.floor(rnd()*6),tone:rnd(),lit:rnd()})
  keep(h);blocks.push(h)
  return true
 }
 for(const pass of [0,1])for(const {w,samples} of roads){
  for(const side of [1,-1]){
   for(let j=Math.floor(4+rnd()*4);j<samples.length-2;){
    const p=samples[j],q=samples[j+2]
    const a=Math.atan2(p.z-q.z,q.x-p.x)+(side<0?PI:0)
    const depth=pass?4.17+rnd()*.91:4.94+rnd()*2
    const width=pass?4.55+rnd():5.66+rnd()*3.66
    // 松林边往后退，给檐下积雪与柴垛留地。码头留出搬货的缓坡。
    const type=wards[district(p.x,p.z)][4]
    const apron=type==='wood'?1.12:type==='quay'?.83:type==='porch'?.58:.12
    const offset=depth*.5+w*.5+.74+rnd()*.67+apron*(1+.45*cos(.09*p.x+.07*p.z))
    const ok=place(p.x-sin(a)*offset,p.z-cos(a)*offset,width,depth,a+(rnd()-.5)*.13)
    j+=ok?Math.ceil(width+.55):2
   }
  }
 }
 // On the busier through streets a short frontage sometimes fits a
 // single narrow house. Leave the inner courts and the sloping wood alone.
 for(const {w,samples} of roads){
  if(w<3)continue
  for(let i=0;i<samples.length-2;i+=3){
   const p=samples[i],q=samples[i+2]
   if(p.x> -514||p.x< -910)continue
   for(const sign of [-1,1]){
    const a=Math.atan2(p.z-q.z,q.x-p.x)+(sign<0?PI:0),off=2.68+w/2
    place(p.x-sin(a)*off,p.z-cos(a)*off,4.37,4.11,a)
   }
  }
 }
 return {blocks,docks,roads:roads.map(({points,w})=>({points,w})),way,near}
}
