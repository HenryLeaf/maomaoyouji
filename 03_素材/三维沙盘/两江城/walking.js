// 只对从上面接近的镜头托底，保留篷下和廊下的视线。
import {ground} from './basin.js'
import {inlets} from './streets.js'
import {waters,dockEast,dockWest} from './map.js'
import {berths,pierHeight} from './vessels.js'
const {floor,abs,min,max,hypot}=Math
const roofs=new Map()
const key=(x,z)=>[floor(x/16),floor(z/16)].join(',')
const decks=new Map()
export function platform(x,y,z,w,d){
  const rect={x,y,z,w:w/2,d:d/2}
  for(let i=floor((x-w/2)/16);i<=floor((x+w/2)/16);i++){
    for(let j=floor((z-d/2)/16);j<=floor((z+d/2)/16);j++){
      const k=i+','+j
      if(!decks.has(k))decks.set(k,[])
      decks.get(k).push(rect)
    }
  }
}
export function roofSupport(a,b){
  const dx=b[0]-a[0],dz=b[2]-a[2],length=hypot(dx,dz)
  const segment={a,b,dx,dz,length}
  for(let x=floor((min(a[0],b[0])-1)/16);x<=floor((max(a[0],b[0])+1)/16);x++){
    for(let z=floor((min(a[2],b[2])-1)/16);z<=floor((max(a[2],b[2])+1)/16);z++){
      const k=[x,z].join(',')
      if(!roofs.has(k))roofs.set(k,[])
      roofs.get(k).push(segment)
    }
  }
}
export function support(x,z,eye,water){
  let top=-Infinity
  const add=h=>{if(eye>=h-.015)top=max(top,h+.36)}
  for(const r of decks.get(key(x,z))??[]){
    if(abs(x-r.x)<=r.w&&abs(z-r.z)<=r.d)top=max(top,r.y+.41)
  }
  if(x>0){
    for(const {a,b,dx,dz,length} of roofs.get(key(x,z))??[]){
      const u=x-a[0],v=z-a[2],t=(u*dx+v*dz)/(length*length)
      if(t>-.08&&t<1.08&&abs(u*dz-v*dx)<length*.36)add(a[1]+(b[1]-a[1])*t+.049)
    }
  }
  for(const p of inlets){
    const {start}=p,d=abs(z-p.z)
    if(x<start||x>p.end||d>p.half)continue
    if(d>p.half-1.71)add(waters[water].y+.305)
    if(p.basin&&d>p.half-7.9&&[-642,-604,-582].some(u=>abs(x-u)<.89))add(waters[water].y+.305)
    if(!p.basin&&abs(x-start-16.5)<1.08)add(ground(1,start+16.5,p.z)+.82)
    const m=(p.end-.36-x)/.226
    if(d>p.half-1.58&&d<p.half-.28&&m>=-.5&&m<62.5)add(ground(1,p.end,p.z)+.15-Math.round(m)*.139)
  }
  if(water===0&&abs(z-1.6)<.78){
    const d=x>0?dockEast-x:x-dockWest
    if(d>=0&&d<12.8)add(d<6.8?2.996-.0204*floor(d/.4):2.656+(pierHeight-2.656)*min(1,(1+floor((d-6.8)/.3))/16))
  }
  if(water===2&&abs(z+63)<1.5){
    const d=17-abs(x-berths[2].x[x>0?0:1])
    if(d>=0)add(2.26+min(1,Math.round(d)/16)*(waters[2].y+pierHeight-2.26))
  }
  return top
}
