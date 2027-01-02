import {blinkAt} from '../../../../../共同营造/资产库/猫颜.mjs'
import {orbitView,syncView,stopOrbit} from '../../../../../共同营造/视向.mjs'
import {closeSounds} from '../../../../../共同营造/近响.js'
const near=closeSounds()
import {body as measures} from '../../../../../共同营造/世界.js'
import {footings} from '../../../../../共同营造/坡基.js'
import {travel as southTravel} from '../../../../../共同营造/旅途.js'
import {rendererFor} from '../../../../../共同营造/兼容.js'
import {viewMotion} from './movement.js'
import {valleyLight,wetStone} from './light.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {workshop,lowerStreet} from './architecture.js'
import {scenicMap} from './scenic-map.js'
import {quays} from './quays.js'
import {frames,number,frameFar} from './frames.js'
import {street as makeStreet,centerline,inset,stair,tread,spacing} from './street.js'
import {populate,touchCat,watch} from './cats.js'
import {grain} from './detail.js'
import {town} from './town.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import world from './data.json'
const scene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,1,30000)
const pov=new T.PerspectiveCamera(58,1,.075,9500);let camera=ortho
const renderer=rendererFor(T,{antialias:true,alpha:true})
const canvas=renderer.domElement
document.body.append(canvas)
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
const controls=orbitView(new OrbitControls(camera,renderer.domElement))
controls.maxPolarAngle=1.52;controls.minZoom=.48;controls.zoomToCursor=true
const V=T.Vector3,grid=new Float32Array(Uint8Array.from(atob(dem),c=>c.charCodeAt(0)).buffer)
function raster(x,y){
 let u=(2400+x)/8,v=(4100-y)/8,i=Math.floor(u),j=Math.floor(v),k=i+j*600
 u-=i;v-=j
 return u+v<=1?grid[k]*(1-u-v)+grid[k+1]*u+grid[k+600]*v:grid[k+601]*(u+v-1)+grid[k+1]*(1-v)+grid[k+600]*(1-u)
}
const {sin,cos,min,max,abs,PI,floor,atan2,hypot}=Math
const clamp=t=>max(0,min(1,t)), mix=(a,b,t)=>a+(b-a)*clamp(t)
const cx=centerline(world.roads[0][0])
function bay(x,y){return hypot((x+13+2*sin(y/10))/10.6,(y-8)/34)-1}
// Keep the lane mesh below the shop sills on the uphill side of each porch.
const aprons=world.homes.filter(([x,y])=>y>=18&&y<120&&abs(x-cx(y))<11)
function height(x,y){
 const z=raster(x,y)
 if(abs(x)<120&&y>-12&&y<204){
 if(y>=186)return mix(z,43.5+.05162*(y-186),min((120-abs(x))/26,(204-y)/6))
 let level=stair(y)
 if(x<-18&&y<56)level=mix(1.15+y*.045,level,(y-34)/22)
 if(x>18&&y<84)level=mix(level,1.18+.144*y,min((x-18)/25,(84-y)/18))
 // Cut the channel after blending the quay levels, including the west steps.
 if(abs(x-cx(y))>2 && abs(x)<14)for(const [u,v,w,d] of aprons){
  if(abs(x-u)<d/2+1.72&&abs(y-v)<w/2+.35)level=min(level,stair(v))
 }
 if(y<.05||bay(x,y)<0)level=-.35
 return mix(z,level,min((120-abs(x))/26,(y+12)/9))
 }
 return z
}
const terrain=new T.PlaneGeometry(4792,4792,599,599).rotateX(-Math.PI/2).translate(-4,0,-1704)
const pos=terrain.attributes.position
// Match the town's UVs where the 8 m outer grid meets the detailed quay.
for(let i=0;i<pos.count;i++){
 pos.setY(i,grid[i])
 terrain.attributes.uv.setXY(i,(pos.getX(i)+2400)/4800,(700-pos.getZ(i))/4800)
}
// Preserve the summit between raster rows.
pos.setXYZ(102*600+300,0,2500,-3280)
const texMap=new T.TextureLoader().load('data:image/jpeg;base64,'+tex,()=>redraw())
texMap.colorSpace=T.SRGBColorSpace;texMap.anisotropy=8
const plains=new T.MeshBasicMaterial({color:renderer.soft?0x929368:0xffffff,map:texMap,side:T.DoubleSide})
const crags=new T.MeshLambertMaterial({color:0x414957,flatShading:true,side:T.DoubleSide})
const local=new T.MeshLambertMaterial({color:0x797466,flatShading:true,side:T.DoubleSide})
const patches=[]
const ranges=[[-120,120,-12,204,.75,local],[-400,400,204,2852,0,crags]]
let indices=[]
for(let i=0;i<terrain.index.count;i+=3){
 let k=terrain.index.array[i],x=pos.getX(k),y=-pos.getZ(k)
 let ids=[k,terrain.index.array[i+1],terrain.index.array[i+2]]
 x=ids.reduce((s,n)=>s+pos.getX(n)/3,0);y=ids.reduce((s,n)=>s-pos.getZ(n)/3,0)
 if(!ranges.some(([a,b,c,d])=>x>a&&x<b&&y>c&&y<d))indices.push(...ids)
}
terrain.setIndex(indices);terrain.computeVertexNormals()
function tile(g,m){
 let o=new T.Mesh(g,plains);scene.add(o);patches.push([o,m])
}
tile(terrain,crags)
for(const [a,b,c,d,res,m] of ranges){
 if(!res)continue
 let g=new T.PlaneGeometry(b-a,d-c,(b-a)/res,(d-c)/res).rotateX(-PI/2)
 let p=g.attributes.position
 for(let k=0;k<p.count;k++){
 let x=p.getX(k)+(a+b)/2,y=-p.getZ(k)+(c+d)/2
 p.setXYZ(k,x,height(x,y),-y)
 g.attributes.uv.setXY(k,(x+2400)/4800,(y+700)/4800)
 }
 g.computeVertexNormals()
 // Share the vertex buffers. Independently cull 24 m blocks at street height.
 const blocks=new Map(),idx=g.index.array
 for(let j=0;j<idx.length;j+=3){
  const key=floor(p.getX(idx[j])/24)+floor(p.getZ(idx[j])/24)*32
  if(!blocks.has(key))blocks.set(key,[])
  blocks.get(key).push(idx[j],idx[j+1],idx[j+2])
 }
 for(const block of blocks.values()){
  const patch=new T.BufferGeometry()
  for(const key in g.attributes)patch.setAttribute(key,g.attributes[key])
  patch.setIndex(block)
  patch.boundingBox=new T.Box3()
  const v=new V()
  for(const i of block)patch.boundingBox.expandByPoint(v.fromBufferAttribute(p,i))
  patch.boundingSphere=patch.boundingBox.getBoundingSphere(new T.Sphere())
  tile(patch,m)
 }
}
const sides=[],colors=[]
function cut(i,j){
 for(let k of [i,j,j,i,j,i]){
 let floor=[2,4,5].includes((sides.length/3)%6)
 sides.push(pos.getX(k),floor?-125:grid[k],pos.getZ(k))
 let c=new T.Color(floor?0x1e3434:0x857957)
 colors.push(c.r,c.g,c.b)
 }
}
for(let j=0;j<599;j++)for(let [a,b] of [[j,j+1],[359400+j,359401+j],[j*600,j*600+600],[j*600+599,j*600+1199]])cut(a,b)
function geometry(vertices){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));return g
}
const edges=geometry(sides);edges.setAttribute('color',new T.Float32BufferAttribute(colors,3))
scene.add(new T.Mesh(edges,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
const lanes=[]
const pavement=new T.MeshLambertMaterial({color:0x999183,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
function band(path,width,color,offset,step=2){
 let a=[]
 for(let i=1;i<path.length;i++){
 let [x,y]=path[i-1],[X,Y]=path[i],dx=X-x,dy=Y-y,l=Math.hypot(dx,dy),n=Math.ceil(l/step)
 let point=(t,s)=>{if(width<9&&width>2)t+=(t===0?-.14:t===1?.14:0)/l;let u=x+dx*t+s*dy/l*width/2,v=y+dy*t-s*dx/l*width/2;return [u,height(u,v)+offset,-v]}
 for(let j=0;j<n;j++){
 let p=point(j/n,1),q=point(j/n,-1),r=point((j+1)/n,1),s=point((j+1)/n,-1)
 a.push(...p,...q,...r,...q,...s,...r)
 }
 }
 let o=new T.Mesh(geometry(a),new T.MeshBasicMaterial({color,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
 o.geometry.computeVertexNormals()
 o.receiveShadow=true
 lanes.push([o,o.material])
 scene.add(o);return o
}
// The ground and the path share the same survey sections, including the bends.
const raw=Uint8Array.from(atob(bench),c=>c.charCodeAt(0)).buffer
const count=new Uint32Array(raw,0,1)[0],survey=new Float32Array(raw,4,3*count)
const groundPatch=new T.BufferGeometry(),positions=new Float32Array(3*count),uvs=new Float32Array(2*count)
for(let j=0;j<count;j++){
 let x=survey[3*j],y=survey[3*j+1]
 positions.set([x,survey[3*j+2],-y],3*j)
 uvs.set([(x+2400)/4800,(700+y)/4800],2*j)
}
groundPatch.setAttribute('position',new T.BufferAttribute(positions,3))
groundPatch.setAttribute('uv',new T.BufferAttribute(uvs,2))
groundPatch.setIndex(new T.BufferAttribute(new Uint32Array(raw,4+count*12),1))
groundPatch.computeVertexNormals()
tile(groundPatch,crags)
const {route,levels,breaks}=world
const [,,begin,end]=breaks
function normalAt(i){
 const [x,y]=route[max(0,i-1)],[X,Y]=route[min(route.length-1,i+1)]
 const l=hypot(X-x,Y-y)
 return [(Y-y)/l,(x-X)/l]
}
function ribbon(first,last,rise,wide,clr){
 const vertices=[],idx=[]
 for(let j=first;j<=last;j++){
 const [x,y]=route[j],[u,v]=normalAt(j),i=(j-first)*2
 for(let a of [-wide/2,wide/2])vertices.push(x+u*a,levels[j]+rise,-y-v*a)
 if(i)idx.push(i-2,i-1,i,i-1,i,i+1)
 }
 const g=geometry(vertices);g.setIndex(idx)
 const o=new T.Mesh(g,new T.MeshBasicMaterial({color:clr,side:T.DoubleSide}))
 scene.add(o);return o
}
const overlay=ribbon(0,route.length-1,5.4,9,0xffbc61)
const paths=[ribbon(0,breaks[1],.048,1.78,0xb6a589),ribbon(breaks[1],begin,.048,1.78,0xb6a589),ribbon(end,route.length-1,.048,1.78,0xb6a589)]
for(let [p,w,k] of world.roads)if(k!=='main')band(p,w,0xb1a890,.13,.65)
const dummy=new T.Object3D(),batches=new Map()
function box(x,y,z,w,h,d,c,r=0,az=0,type='body',tilt=0){
 dummy.position.set(x,z,-y);dummy.scale.set(w,h,d);dummy.rotation.set(r,az,tilt,'YXZ');dummy.updateMatrix()
 if(!batches.has(type))batches.set(type,[])
 batches.get(type).push([dummy.matrix.clone(),new T.Color(c)])
}
let seed=8021
const rand=()=> (seed=seed*16807%2147483647)/2147483647
const wood=0x473027,slate=0x353b43
// Divide each survey interval into stone treads of at most 10 cm rise.
for(let j=begin;j<end;j++){
 const [x,y]=route[j],[X,Y]=route[j+1],l=hypot(X-x,Y-y)
 const rise=levels[j+1]-levels[j],n=max(1,Math.ceil(rise/.1))
 for(let k=0;k<n;k++){
 const t=(k+.5)/n
 box(mix(x,X,t),mix(y,Y,t),levels[j]+rise*(k+1)/n-.098,1.75,.25,l/n+.075,k%3?0xb9b5ae:0x999998,0,-atan2(X-x,Y-y),'stone')
 }
 const [u,v]=normalAt(j)
 for(let s of [-1,1]){
 const a=s*(1.68+.45*sin(j*2.7+s))
 box(x+a*u,y+a*v,levels[j]-.61,.92,1.1+.7*sin(j*.9),1.64,0x47505b,.17,0,'rock',s*.28)
 }
}
// Retain the original town's random sequence after changing the stair count.
for(let j=35;j<6100;j+=7){rand();rand()}
for(let j=0;j<641;j++){
 let y=j*spacing,x=cx(y)
 let a=-Math.atan((cx(y+.15)-cx(y-.15))/.3)
 let top=tread(y)-.175
 if(y<99){
  box(x,y,top-.092,4.21,.45,.37,0x39383b,0,a,'stone')
  let u=-2.12
  for(let k=0;k<6;k++){
   const v=k===5?2.12:u+.7+.113*sin(j*6.58+k*79)
   const t=(v+u)*.5
   box(x+t*cos(a),y+t*sin(a),top+.143,.997*(v-u),.064,.308,
    [0x888783,0x6f6b69,0x747476,0x7a7874][(k+13*j)%4],0,a,'flagstone')
   u=v
  }
 }else box(x,y,top-.05,4.21,.45,.37,0x908d85,0,a,'stone')
 if(y>1&&y<44){
 if(j%3===0)for(let row=0;row<top/.34;row++)box(x-2.23,y+row%2*.16,.34*row+.12,.52,.326,.891,0x595956,0,a)
 box(x-2.22,y,top+.22,.58,.455,.33,0x746e65,0,a)
 if(j%9===0)box(x-2.22,y,top+.57,.24,.85,.24,0x5c5955)
 }
}
for(let j=0;j<88;j++){
 let a=j*PI/87,x=-13-2*sin((8+34*sin(a))/10)+10.8*cos(a),y=8+34*sin(a)
 let z=height(x+Math.sign(cos(a))*.6,y)
 for(let j=0;j<max(1,z/.46);j++)box(x+.065*cos(j*7+a),y+.17*(j%2),j*.46+.19,.97,.435,1.41,0x626560,0,a*.22)
}
const lightpoints=[]
function lamp(x,y,z,s=.18){
 box(x,y,z,s*1.35,s*1.87,s*1.35,0xffb654,0,0,'lamp')
 for(let a of [-1,1])box(x,y,z+s*a,s*1.48,.036,s*1.48,wood)
 box(x,y,z+s+.17,.025,.36,.025,wood)
 lightpoints.push([x,z,-y,s])
}
for(let [x,y,w,d,n,e,r,k] of world.homes){
 // The procedural west row duplicated the inn at the street bend.
 if(k==='民居'&&y===52&&x<0)continue
 let h=height(x,y)+.16,special=k!=='民居',close=abs(x)<36&&y<120
 let az=abs(x-cx(y))<11&&y>=18?(x<cx(y)?PI/2:-PI/2):0
 if(x<-20&&y<40)az=.12
 function part(u,v,z,W,H,D,c,rx=0,type='body',tilt=0){
 box(x+u*cos(az)+v*sin(az),y+u*sin(az)-v*cos(az),z+h,W,H,D,c,rx,az,type,tilt)
 }
 footings(w+.19,d+.19,1,(u,v)=>height(x+u*cos(az)+v*sin(az),y+u*sin(az)-v*cos(az))-h,
  (u,t,v,W,H,D,c)=>part(u,v,t,W,H,D,c,0,'stone'),0x605c55)
 part(0,0,e/2,w,e,d,[0xc0ac91,0xb1a58e,0x918779,0xd1c3aa][floor(rand()*4)])
 for(let s of [-1,1]){
 let reach=d/2+.66
 for(let j=0;j<2;j++){
 let dh=r*(j?.32:.68),dl=reach/2
 part(0,s*dl*(j+.5),e+(j?.16:.66)*r,w+1.24,.122,hypot(dh,dl)+.06,slate,s*atan2(dh,dl),'tile')
 }
 part(0,s*reach,e-.03,w+1.38,.12,.14,wood)
 if(close)for(let a of [-1,1])part(a*(w/2+.41),s*reach,e+.07,.78,.118,.14,slate,0,'body',a*.29)
 for(let a of [-1,1])part(s*w/2,a*d/2,e*.5,.16,e,.16,wood)
 }
 for(let j=0;j<5;j++)part(0,0,e+r*(j+.45)/5,w,.21*r,(d+1)*(1-j/5)**1.38,wood)
 part(0,0,e+r,w+1.43,.15,.21,slate)
 for(let j=0;j<n;j++){
 let top=e-(n-1-j)*(k==='香盏肆'?1.9:1.6),base=j?top-(k==='香盏肆'?1.9:1.6):0
 part(0,0,top-.1,w+.28,.19,d+.32,wood)
 for(let u of [-1,0,1]){
 let door=!j&&!u
 const dh=measures.door.h2,dw=measures.door.w2
 part(u*w*.315,d/2+.053,base+.76,w*.265,1.31,.13,wood)
 part(u*w*.315,d/2+.13,base+(door?dh/2+.02:.8),door?dw:w*.215,door?dh:.88,.046,door?0x251d1b:rand()<.29?0xce9b64:0x514843)
 if(close&&!door)for(let a=-2;a<=2;a++)part(u*w*.315+a*w*.036,d/2+.16,base+.79,.04,.93,.05,wood)
 }
 if(j&&(close||special)){
 part(0,d/2+.43,base,w+.23,.13,1,wood)
 part(0,d/2+.91,base+.54,w,.09,.09,wood)
 for(let m=-9;m<=9;m++)part(m*w/18,d/2+.91,base+.29,.064,.52,.071,wood)
 }
 }
 if(close){
 for(let a of [-1,1]){
 part(a*w*.46,d/2+.71,.76,.115,1.58,.115,wood)
 let u=a*w*.34,v=d/2+1.05
 lamp(x+u*cos(az)+v*sin(az),y+u*sin(az)-v*cos(az),h+1.25,.145)
 }
 part(0,d/2+.64,1.57,w+.44,.084,1.51,slate,.16,'tile')
 part(0,d/2+.5,.025,w+.25,.17,1.38,0x898379,0,'stone')
 part(0,d/2+.43,-.81,w+.16,1.5,1.32,0x6d6961,0,'stone')
 if(special)part(0,d/2+1.26,1.18,1.46,.39,.074,0x592f1a)
 }
}
for(let y of [53,66,79,92]){
 let z=stair(y)+3.72
 for(let i=-12;i<=12;i++){
 let v=i/12,x=cx(y)+4.65*v,h=z+.66*v*v
 box(x,y,h,.425,.027,.024,wood,0,0,'body',.28*v)
 if(i%5===0)lamp(x,y,h-.39,.136)
 }
}
// Planks descend from the stone landing. Distances here are at cat scale.
for(let j=0;j<8;j++)box(0,.25+j*.28,.33+j*.10,2.35,.27,.3,0x6e7273,0,0,'stone')
for(let i=0;i<24;i++)box(0,-.22-i*.185,.36,1.14,.098,.178,i%2?0x855c40:0x785338)
for(let s of [-1,1])for(let j=0;j<4;j++)box(s*.55,-j*1.32-.18,.24,.104,.92,.104,wood)
box(.57,-3.55,.98,.064,2,.066,wood)
box(.32,-3.55,1.91,.84,.055,.055,wood)
lamp(.1,-3.55,1.58,.095)

function tube(points,r,c){
 const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new V(x,z,-y)))
 scene.add(new T.Mesh(new T.TubeGeometry(curve,16,r,5,false),new T.MeshLambertMaterial({color:c})))
}
function hull(x,y,l,roof=true){
 let s=l/5
 for(let i=0;i<40;i++){
 let u=(i-19.5)/20,v=1-u*u*.9,h=.33+.24*u**4
 box(x+u*2.5*s,y,.09*s,l/39,.18*s,v*1.32*s,wood)
 for(let a of [-1,1]){
 box(x+u*2.5*s,y+a*.64*s*v,h*s*.5,l/38,h*s,.085*s,0x422a23,0,-a*u*.42)
 box(x+u*2.5*s,y+a*.64*s*v,h*s,l/38,.049*s,.09*s,0x92694f,0,-a*u*.42)
 }
 }
 if(roof)for(let j=0;j<16;j++){
 let a=(j+.5)*PI/16
 box(x-.68*s,y+.531*cos(a)*s,(.30+.531*sin(a))*s,1.46*s,.055*s,.115*s,0x795941,PI/2-a)
 }
}
hull(-3.52,-5.56,5.18,false)
hull(-6.55,7.81,3.3,false)
tube([[-4.52,3.76,1.11],[-4.69,5.19,.36],[-5.08,7.81,.28]],.017,0x957f60)
hull(4.81,-2.75,3.21,false)
hull(-13,10,5.7,false);hull(-16,25,4.7,false)
tube([[.55,-4,.63],[-.35,-4.83,.16],[-1.07,-5.54,.54]],.018,0x382e24)
tube([[-5.29,-5.49,.25],[-4.63,-5.22,1.08],[-4.5,-5.14,1.88]],.033,wood)
box(-4.64,-5.14,1.83,.81,.043,.044,wood)
const lantern=new T.MeshBasicMaterial({color:0xffcb72})
function oval(x,y,z,w,h,d,m){
 let o=new T.Mesh(new T.SphereGeometry(1,18,12),m)
 o.scale.set(w,h,d);o.position.set(x,z,-y);scene.add(o)
}
const fx=-4.51,fy=-5.15
oval(fx,fy,1.48,.264,.144,.124,lantern)
const tail=new T.Mesh(new T.ConeGeometry(.144,.22,4),lantern);tail.rotation.z=-PI/2;tail.position.set(fx-.29,1.47,-fy);scene.add(tail)
for(let s of [-1,1]){
 oval(fx+.165,fy+s*.088,1.5,.023,.021,.016,new T.MeshBasicMaterial({color:0x271c16}))
 tube([[fx+.11*s,fy,1.59],[fx,fy,1.82]],.006,wood)
}
for(let j=-2;j<=2;j++){
 let a=j*.067
 let q=Array.from({length:13},(_,i)=>[fx+a+.022*cos(i*PI/6),fy+.124*sin(i*PI/6)*Math.sqrt(1-(a/.26)**2),1.48+.144*cos(i*PI/6)*Math.sqrt(1-(a/.26)**2)])
 tube(q,.005,wood)
}
lightpoints.push([fx,1.48,-fy,.205])
for(let s of [-1,1])for(let j=0;j<58;j++){
 let x=s*(3.23+rand()*3),y=-rand()*.89,h=.46+rand()*.96
 box(x,y,h*.24,.015,h*.48,.016,0x555137,0,0,'body',s*.14)
 box(x-s*.044*h,y,h*.48,.033,.11,.035,0xaa9772,0,0,'body',s*.22)
 for(let a of [-1,1])box(x+a*h*.066,y,.19*h,.025,.27*h,.042,0x525937,0,0,'body',-a*.52)
}
for(let i=0;i<16;i++){
 let x=-138-i*5,y=-249-7*sin(i*.5),h=height(x,y)
 box(x,y,h+1.65,4.6,3.3,4.5,0x736c60)
 box(x,y,h+3.46,5.1,.7,5.1,slate)
 box(x,y+2.28,h+2,.85,.71,.05,0xffbe70,0,0,'lamp')
}
for(let [a,b,l,w] of world.piers){
 if(a===0)continue
 if(a===-28){
  for(let j=0;j<12;j++)box(a,b-j*.5,1.15-j*.1,w,.19,.51,0x79786e)
  continue
 }
 box(a,b-l/2,1,w,.32,l+1,0x946444)
 for(let j=0;j<=l;j+=3)for(let s of [-1,1])box(a+s*w*.46,b-j,.6,.25,2,.25,0x694934)
}
for(let [x,y,w] of [[49,-30,16],[71,-19,12]]){
 box(x,y,.36,w,.72,w*.2,0x694230)
 box(x,y,1.17,w*.49,1.15,w*.16,0xe2c18a)
 box(x,y,1.78,w*.55,.11,w*.185,0x6a5037)
}
for(let s of [-1,1])for(let j=0;j<24;j++){
 let x=s*(2.26+.3*rand()),y=1533+rand()*5,z=839.35+rand()*.42
 box(x,y,z,1.03+rand(),1.04,1.2,0x34393c,rand(),rand(),'rock')
}
for(let y=47;y<118;y+=7)for(let s of [-1,1]){
 let x=cx(y)+s*2.4,h=stair(y)
 box(x,y,h-.22,.3,.8,2.1,0x636361,0,0,'stone')
 box(x,y+.81,h+.38,.16,.89,.16,wood)
 box(x,y-.8,h+.38,.16,.89,.16,wood)
 box(x,y,h+.72,.12,.105,1.75,wood)
 if(y%2===1){
 box(x+s*.44,y,h+.19,.65,.44,.83,0x7f5332)
 box(x+s*.4,y,h+.46,.26,.15,.23,0xd4c9a4)
 }
}
// Low branches and reed beds at the mouth of the sheltered inlet.
for(let j=0;j<28;j++){
 let x=-23+rand()*2.6,y=8+rand()*8,z=4+rand()*3
 box(x,y,z*.5,.11,z,.12,0x302e29,0,0,'body',.19)
 for(let i=0;i<3;i++)box(x+rand()*3,y+i*.49,z-.28*i,1+rand(),1+rand(),2,0x394e37,rand(),rand(),'rock')
 box(x+rand()*3,y,z-2,.07,3.75,.16,0x435b33,.18)
}
for(let j=0;j<85;j++){
 let x=-93-j*.84,y=-195-rand()*11,h=height(x,y)
 if(h<.1)continue
 box(x,y,h+2,1.7,5,1.7,0x37423b,0,0,'rock')
 box(x,y,h+4,2,3.9,2.4,0x414a3a,.3,rand(),'rock')
}
for(let j=0;j<42;j++){
 let x=5.8+rand()*.72,y=-2.4-rand()*.83,h=.36+rand()*1.4
 box(x,y,h/2,.021,h,.018,0x6e653c,0,0,'body',-.14)
 box(x+.09*h,y,h,.032,.29,.042,0xb8ab8c,0,0,'body',-.34)
}
// All town scenes use the same residents, buildings and moorings.
const animals=[],fairCats=new T.Group()
scene.add(fairCats)
populate(scene,fairCats,animals,cx,tread)
const {zone,objects}=workshop(scene,lightpoints)
lowerStreet(zone,cx,tread)
const ferry=quays(scene,zone,animals,cx,tread,height)
for(let j=0;j<55;j++){
 let x=4.8+rand()*.66,y=-2.76-rand()*.78,h=.48+rand()*1.35
 if(j>27){x=-.63-rand()*.28;y=-.78-rand()*.44;h*=.63}
 let t=(rand()-.5)*.62
 box(x,y,h/2,.015,h,.012,0x4f5235,.04,0,'body',t)
 box(x-sin(t)*h/2,y,h*.985,.037,.265,.035,0x847454,.04,0,'body',t)
}
for(let i=0;i<97;i++){
 let t=rand()*2.95+.11,y=7+34*sin(t),x=-13-2*sin(y/10)+10.1*cos(t)
 let h=max(.43,height(x+Math.sign(cos(t))*1.68,y))
 box(x,y,rand()*.65+.09,.75+rand(),.3+rand(),1.06+rand(),0x51534c,rand(),rand(),'rock')
 if(i%3===0)box(x,y,h*.56,.83,h*.68,1.53,0x515446,.1,rand(),'rock')
}
for(let [x,y] of [[-22,22],[-13,43],[-20,38],[-23,31],[-27,34],[-7,43]]){
 let base=height(x,y)
 for(let j=0;j<12;j++){
 let a=x+rand()*4-2,b=y+rand()*3-1.5,k=3.4+rand()*1.8
 box(a,b,base+k*.5,.13,k,.12,0x443e34,.16,0,'body',.22)
 box(a-.28,b+.41,base+k,2.46,1.86,2.4,0x354f37,rand(),rand(),'rock')
 for(let m=0;m<3;m++)box(a+rand(),b-rand()*1.77,base+k-1.05,.13,3,.1,0x455938,rand()*.24)
 }
}
// Plant below the exposed crossing, leaving both the trail and the outlook clear.
const woods=[]
let forestSeed=901
function nextTree(){forestSeed=forestSeed*16807%2147483647;return forestSeed/2147483647}
for(let i=20;i<begin-90;i+=2){
 if(abs(route[i][1]-1980)<70)continue
 const [u,v]=normalAt(i)
 for(let s of [-1,1]){
 if(nextTree()<.31)continue
 const a=s*(4.8+nextTree()*14)
 const x=route[i][0]+u*a,y=route[i][1]+v*a,z=raster(x,y),h=4.6+nextTree()*7
 if(abs(x+16)<38&&y>1150)continue
 woods.push([x,y,z,h])
 }
}
const forest=new T.InstancedMesh(new T.ConeGeometry(1,1,7),new T.MeshLambertMaterial({flatShading:true}),woods.length*2)
woods.forEach(([x,y,z,h],i)=>{
 for(let j=0;j<2;j++){
 dummy.position.set(x,z+h*(.24+.31*j),-y)
 dummy.rotation.set(0,i,0);dummy.scale.set(h*(.31-j*.08),h*.9,h*(.31-j*.08));dummy.updateMatrix()
 forest.setMatrixAt(i*2+j,dummy.matrix)
 forest.setColorAt(i*2+j,new T.Color(i%3?0x34584a:0x587455).multiplyScalar(.76+nextTree()*.48))
 }
})
scene.add(forest)
const trees=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial({flatShading:true}),world.groves.length*3)
world.groves.forEach(([a,b],i)=>{
 for(let j=0;j<3;j++){
 let x=a+j*1.14,y=b+Math.cos(i+j)*1.25,z=height(x,y),h=2.2+.65*Math.sin(x)
 box(x,y,z+h*.46,.22,h,.22,0x4e412e)
 dummy.position.set(x,z+h,-y);dummy.scale.set(1.33,h*.74,1.31);dummy.rotation.set(0,i,0)
 dummy.updateMatrix();trees.setMatrixAt(i*3+j,dummy.matrix);trees.setColorAt(i*3+j,new T.Color([0x45674c,0x698550,0x7d8852][(i+j)%3]))
 }
})
scene.add(trees)
function canvasTex(size,fn){
 let c=document.createElement('canvas');c.width=c.height=size
 fn(c.getContext('2d'),size)
 let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
function tiled(nx,ny){
 return canvasTex(256,(c,w)=>{
 c.fillStyle='#525358';c.fillRect(0,0,w,w)
 for(let j=0;j<ny;j++)for(let i=-1;i<nx;i++){
 let a=168+rand()*83
 c.fillStyle='rgb('+a+','+a+','+a+')'
 c.fillRect((i+(j%2)*.5)*w/nx,j*w/ny,w/nx-1,w/ny-2)
 }
 const data=c.getImageData(0,0,w,w)
 for(let i=0;i<data.data.length;i+=4){
 let l=rand()*50-25
 for(let j=0;j<3;j++)data.data[i+j]+=l
 }
 c.putImageData(data,0,0)
 })
}
// Resume the bamboo on both sides of the spring without covering the trail.
for(let j=0;j<90;j++){
 const x=(j%2?1:-1)*(2.2+(j*37%31)*.26)
 const y=188.3+(j*29%43)*.42
 const h=height(x,y),length=3.6+1.4*sin(j*2.2)
 box(x,y,h+length*.5,.065,length,.062,0x566d3d,0,0,'body',.07*sin(j))
 for(let k=0;k<4;k++){
  const l=length*(1-.13*k)
  const a=j*3.6+k*1.5, dx=.27*cos(a),dy=.27*sin(a)
  box(x+dx*.5,y+dy*.5,h+l-.14,.035,.37,.028,0x566e30,0,a,'body',-.78)
  for(let r=-2;r<=2;r++)box(x+dx+r*.057,y+dy,h+l,.082,.035,.39,k%2?0x657f3a:0x839748,.7+r*.3,a+r*.4,'leaf')
 }
}
// Keep distant roof, forest and ridge batches out of the street's draw calls.
const timber=grain()
const districts=[]
for(let [name,all] of batches){
 const chunks=new Map()
 for(const item of all){
  const p=item[0].elements
  const key=abs(p[12])<120 && abs(p[14])<205 ? floor(-p[14]/32) : 'far'
  if(!chunks.has(key))chunks.set(key,[])
  chunks.get(key).push(item)
 }
 const mat=name==='lamp'?new T.MeshBasicMaterial():new T.MeshLambertMaterial({map:name==='tile'?tiled(32,6):name==='stone'?tiled(6,1):name==='body'?timber:null})
 const shape=name==='flagstone'?new RoundedBoxGeometry(1,1,1,1,.034):name==='leaf'?new T.IcosahedronGeometry(.63,0):name==='rock'?new T.IcosahedronGeometry(.72,0):name==='lamp'?new T.SphereGeometry(.55,12,8):new T.BoxGeometry()
 for(const [key,items] of chunks){
 const parts=new T.InstancedMesh(shape,mat,items.length)
 parts.castShadow=parts.receiveShadow=name!=='lamp' && key!=='far'
 parts.name=name
 districts.push([parts,key])

 items.forEach(([m,c],i)=>{parts.setMatrixAt(i,m);parts.setColorAt(i,c)})
 scene.add(parts)
 }
}
const hemi=new T.HemisphereLight(0xd5e6ff,0x998477,1.7)
const light=new T.DirectionalLight(0xffecd3,2.4);light.position.set(-6,5,1);scene.add(light,light.target,hemi)
light.castShadow=true
light.shadow.mapSize.set(1024,1024)
light.shadow.bias=-.00016
light.shadow.normalBias=.002
light.shadow.camera.near=.1
light.shadow.camera.far=63
const atmosphere=new T.Group();scene.add(atmosphere)
const glow=canvasTex(128,(c,w)=>{
 let g=c.createRadialGradient(64,64,0,64,64,64)
 for(let [r,a] of [[0,1],[.1,.7],[.27,.27],[.6,.055],[1,0]])g.addColorStop(r,'rgba(255,189,94,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,w,w)
})
const warm=new T.SpriteMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
for(let [x,y,z,r] of lightpoints){
 let s=new T.Sprite(warm);s.position.set(x,y,z);s.scale.setScalar(8*r);atmosphere.add(s)
}
for(let [x,y,z] of [[.1,1.58,3.55],[fx,1.48,-fy],[12.18,height(14,37)+1.57,-32.03],[3.1,4,-22],[-3.35,11.4,-53],[2,14,-64]]){
 let l=new T.PointLight(0xff9948,2.1,4);l.position.set(x,y,z);atmosphere.add(l)
}
const field=canvasTex(256,(c,w)=>{
 const img=c.createImageData(w,w)
 for(let i=0;i<w*w;i++){
 let value=floor(rand()*255)
 img.data.set([value,value,value,255],i*4)
 }
 c.putImageData(img,0,0)
})
const night={value:0},cloudTop={value:0}
const moon={value:new V(-.56,.408,.83)}
const wet=wetStone(field,night)
for(const [mesh] of districts)if(mesh.name==='flagstone')mesh.material=wet
const paint=valleyLight(renderer,field)
const noiseGL=`
uniform sampler2D field;
uniform float night;
float n(vec2 p){return texture2D(field,p/256.).r;}
float fb(vec2 p){return n(p)*.48+n(p*2.1)*.255+n(p*4.3)*.14+n(p*8.7)*.075+n(p*17.9)*.05;}
`
// The street skyline fades into the same haze as the distant terrain.
const streetHaze={value:false}
const sky=new T.Mesh(new T.SphereGeometry(6100,40,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{night,streetHaze,moon,field:{value:field}},
 vertexShader:`varying vec3 D;void main(){D=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
 fragmentShader:noiseGL+`
 varying vec3 D; uniform bool streetHaze; uniform vec3 moon;
 void main(){
 vec3 v=normalize(D);vec2 p=v.xz/max(.04,v.y+.157);
 float r=distance(v,normalize(moon));
 float a=fb(p*3.7);
 vec3 c=mix(vec3(.54,.62,.66),vec3(.032,.055,.082),smoothstep(-.06,.52,v.y+(a-.48)*.53));
 float l=distance(vec3(-v.x,v.y,abs(v.z)),normalize(vec3(.30,.38,.88)));
 c+=vec3(1.,.976,.88)*exp(-l*5.)*(1.43-a);
 vec3 dark=mix(vec3(.065,.129,.19),vec3(.002,.009,.024),smoothstep(-.11,.48,v.y+(a-.55)*.49));
 dark+=vec3(.34,.54,.7)*exp(-r*21.);
 float cut=distance(v,normalize(moon+vec3(.021,.012,.002)));
 dark+=vec3(.95,1.,1.)*(1.-smoothstep(.034,.036,r))*smoothstep(.031,.034,cut);
 if(streetHaze){
  c=mix(vec3(.8,.79,.66),vec3(.13,.37,.55),smoothstep(-.11,.48,v.y));
  c+=vec3(.33,.29,.22)*smoothstep(.48,.68,a);
 }
 gl_FragColor=vec4(mix(c,dark,night),1.);
 #include <colorspace_fragment>
 }`
}))
sky.frustumCulled=false;sky.renderOrder=-10;atmosphere.add(sky)
const cloud=canvasTex(256,(c,w)=>{
 let d=c.createImageData(w,w),val=new Float32Array(w*w)
 for(let k=2;k<=64;k*=2){
 let g=Array.from({length:k*k},rand)
 for(let j=0;j<w;j++)for(let i=0;i<w;i++){
 let x=i*k/w,y=j*k/w,p=floor(x),q=floor(y),f=(a,b)=>g[(p+a)%k+((q+b)%k)*k]
 val[j*w+i]+=(mix(mix(f(0,0),f(1,0),x-p),mix(f(0,1),f(1,1),x-p),y-q)-.47)*2/k**.6
 }
 }
 val.forEach((v,i)=>{
 let r=hypot(i%w-128,floor(i/w)-128)/128,b=214+34*v
 d.data.set([b,b+6,b+11,255*clamp((1-r)*1.38)**1.3*clamp(.54+v-r*.4)],4*i)
 })
 c.putImageData(d,0,0)
})
const vapors=[]
function mist(x,z,y,w,h,alpha){
 let o=new T.Sprite(new T.SpriteMaterial({map:cloud,color:0xd9e6ec,opacity:alpha,transparent:true,depthWrite:false}))
 o.position.set(x,z,-y);o.scale.set(w,h,1);atmosphere.add(o);vapors.push(o)
}
for(let i=0;i<110;i++)mist(rand()*2800-1400,536+rand()*154,-410+rand()*1760,340+rand()*610,124+rand()*155,.7)
for(let i=0;i<75;i++)mist(rand()*1180-590,658+rand()*82,rand()*860+465,446,132,.52)
for(let i=0;i<78;i++)mist((rand()<.5?-1:1)*(141+rand()*645),953+rand()*783,1550+rand()*1550,610,226,.47)
for(let i=0;i<42;i++)mist(rand()*620-360,1.1+rand()*2,-25-rand()*155,85,5+rand()*10,.22)
// Orthographic basemap: fill only the inlet cut into the local terrain.
const inlet=new T.Mesh(new T.PlaneGeometry(50,68),new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 p;void main(){
 float edge=smoothstep(0.,.26,min(p.x,1.-p.x));
 gl_FragColor=vec4(.056,.27,.312,smoothstep(.0,.43,p.y)*edge);
 #include <colorspace_fragment>
 }`
}))
inlet.rotation.x=-PI/2;inlet.position.set(-13,.055,-8);scene.add(inlet)
const ripple={value:new T.Vector3(0,0,3)},flow={value:0}
const water=new T.Mesh(new T.PlaneGeometry(870,426),new T.ShaderMaterial({
 uniforms:{field:{value:field},night,ripple,flow,moon},
 vertexShader:`varying vec3 P;void main(){vec4 p=modelMatrix*vec4(position,1.);P=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:noiseGL+`
 varying vec3 P;
 uniform vec3 ripple,moon;
 uniform float flow;
 void main(){
 vec3 v=normalize(P-cameraPosition);
 float f=fb(vec2(P.x*.78+P.z*.63,P.z*.78-P.x*.63)*vec2(4.,24.)-vec2(flow*.8,flow*1.3));
 vec3 c=mix(vec3(.018,.06,.069),vec3(.13,.24,.28),pow(1.-abs(v.y),5.))*(.4+f);
 float a=abs(v.x-normalize(moon).x+(f-.5)*.48);
 vec3 ncol=vec3(.006,.022,.04)+vec3(.06,.137,.19)*pow(1.-abs(v.y),7.)*f;
 ncol+=vec3(.62,.81,1.)*exp(-a*24.)*smoothstep(.43,.68,f);
 vec3 col=mix(c,ncol,night);
 for(int i=0;i<2;i++){
 vec3 pos=i==0?vec3(.1,1.58,3.55):vec3(-4.68,1.48,5.15);
 vec3 l=normalize(pos-P);float glint=distance(v.xz,l.xz);
 col+=vec3(.97,.46,.095)*exp(-glint*12.)*smoothstep(.3,.7,f);
 }
 float radius=length(P.xz-ripple.xy);
 float delta=radius-ripple.z*.56;
 float rings=exp(-abs(delta)*12.)+.55*exp(-abs(delta+.11)*18.);
 float crest=cos(delta*60.);
 col+=vec3(.42,.68,.63)*rings*(crest*.62+.38)*(1.-smoothstep(.18,1.95,ripple.z));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`
}))
water.rotation.x=-PI/2;water.position.set(0,.055,151);atmosphere.add(water)
// World-space stone, shadow and shafts of light follow the relief as the camera orbits.
const mountainMode={value:0},cragMode={value:0}
for(const mat of [crags,local]){
 mat.onBeforeCompile=s=>{
 s.uniforms.field={value:field};s.uniforms.mode=mat===crags?cragMode:mountainMode
 s.vertexShader='varying vec3 loc;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nloc=position;')
 s.fragmentShader='varying vec3 loc; uniform float mode; uniform sampler2D field;\n'+s.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec2 uvRock=vec2(loc.x+loc.z*.438+loc.y*.20,loc.y*.41+loc.z*.38);
 vec2 uvFlat=loc.xz+loc.y*vec2(.37,.28);
 vec2 uvR=mode<7.5?uvRock:uvFlat*6.;
 float micro=texture2D(field,uvR*.047).r;
 float streak=texture2D(field,uvR*.0013).r;
 float facet=texture2D(field,uvR*.00031).r;
 float grain=texture2D(field,uvR*.48).r;
 float value=(.56+micro*.42+grain*.32)*(.18+streak*.66+facet*.88);
 diffuseColor.rgb*=value;
 if(mode>7.5){
 vec2 s=vec2(loc.x+loc.z,loc.y);
 float k=floor(s.y*3.);
 s.x+=.43*mod(k,2.);
 if(abs(normalize(cross(dFdx(loc),dFdy(loc))).y)<.82)diffuseColor.rgb*=.58+.28*smoothstep(.0,.055,min(fract(s.x*1.33),fract(s.y*3.)));
 }
 `).replace('#include <opaque_fragment>',`
 if(mode<7.5){
 float k=loc.x+.43*loc.y;
 float light=exp(-pow(abs(k-535.)/120.,2.));
 if(mode==7.)light=exp(-pow(abs(k+124.)/169.,2.));
 outgoingLight*=.65+light*2.9;
 }
 #include <opaque_fragment>`)
 }
}
const veil=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 transparent:true,depthTest:false,depthWrite:false,uniforms:{mode:mountainMode},
 vertexShader:`varying vec2 coords;void main(){coords=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 coords;uniform float mode;
 void main(){
 vec2 p=coords;
 float u=p.x-.38*p.y;
 float k=u-(mode==6.?.315:.30);
 float a=exp(-k*k*62.)*(.106+.046*cos(k*111.)+.038*sin(k*81.));
 a+=.064*exp(-pow(abs(k-.123)*118.,2.));
 a*=smoothstep(.11,.81,p.y);
 if(mode>7.5)a=0.;
 float edge=smoothstep(.27,.8,length((p-.5)*vec2(1.,.92)));
 gl_FragColor=vec4(mix(vec3(1.,.97,.86),vec3(.015,.032,.052),edge),max(edge*.62,a));
 }`
}))
veil.frustumCulled=false;veil.renderOrder=100;atmosphere.add(veil)
// Keep the valley visible through an irregular break in the cloud bank.
const seaOfClouds=new T.Mesh(new T.PlaneGeometry(4200,3560,180,160),new T.ShaderMaterial({
 uniforms:{field:{value:field}},side:T.DoubleSide,
 vertexShader:`varying vec3 p;void main(){
 p=(modelMatrix*vec4(position,1.)).xyz;
 p.y+=17.*sin(p.x*.016+p.z*.012)+8.*sin(p.z*.065+p.x*.023);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
 fragmentShader:noiseGL+`
 varying vec3 p;void main(){
 vec2 u=p.xz*.029;
 float q=fb(u)+.12*fb(u*4.);
 float bank=smoothstep(145.,530.,abs(p.x)+(q-.5)*245.);
 float v=smoothstep(.27,.8,q);
 vec3 col=mix(vec3(.13,.18,.23),vec3(.9,.93,.97),v);
 col=mix(col,vec3(.61,.69,.76),smoothstep(340.,1950.,distance(p,cameraPosition)));
 gl_FragColor=vec4(col,bank*(.14+.42*v));
 #include <colorspace_fragment>
 }`,transparent:true,depthWrite:false
}))
seaOfClouds.rotation.x=-PI/2;seaOfClouds.position.set(0,623,-459);atmosphere.add(seaOfClouds)
// A market day is a layer on the same street, not a second set of buildings.
const market=new T.Group();scene.add(market)
const stallWood=0x89502e
const queue=new Map()
function wares(shape,x,y,z,w,h,d,color,r=0,tilt=0){
 dummy.position.set(x,z,-y);dummy.scale.set(w,h,d);dummy.rotation.set(r,0,tilt);dummy.updateMatrix()
 if(!queue.has(shape))queue.set(shape,[])
 queue.get(shape).push([dummy.matrix.clone(),new T.Color(color)])
}
const plank=(...args)=>wares('plank',...args)
function basket(x,y,z,r){
 wares('tub',x,y,z+r*.49,r,r*.97,r,0xc58e4a)
 for(let j=0;j<5;j++)wares('rim',x,y,z+r*(.18+.2*j),r*(.83+j*.05),.017,r*(.83+j*.05),0x764222)
 for(let j=0;j<11;j++){
 let a=j*2.4,q=r*.73*Math.sqrt(j/11)
 let u=x+q*cos(a),v=y+q*sin(a),h=z+r*(1.17+rand()*.19)
 wares('rim',u,v,h-.045,.022,.115,.022,0xffedbe)
 wares('cap',u,v,h,r*.28,.053,r*.28,[0xe6b367,0xffe5b0,0xa76131][j%3])
 }
}
const rotors=[]
function wheel(x,y,z,r,root){
 plank(x,y,z*.5,.021,z,.021,stallWood)
 const rotor=new T.Group()
 rotor.position.set(x,z,-y+.03)
 for(let j=0;j<5;j++){
  const form=new T.BufferGeometry()
  form.setAttribute('position',new T.Float32BufferAttribute([0,0,0, r,-.34*r,.03, .77*r,.36*r,0, .38*r,.075*r,.047],3))
  form.setIndex([0,1,3,3,1,2,2,0,3])
  form.computeVertexNormals()
  const fin=new T.Mesh(form,new T.MeshLambertMaterial({color:[0xe55b32,0xf2bb4b,0x419982,0xffe6ac,0xc52f22][j],flatShading:true,side:T.DoubleSide}))
  fin.rotation.z=j*PI*.4+.35
  rotor.add(fin)
 }
 root.add(rotor)
 rotors.push(rotor)
 wares('cap',x,y-.058,z,.032,.032,.027,0xcf8d38)
}
function stall(side,y,goods,col){
 let x=cx(y)+side*1.78,z=stair(y)+.18
 let root=new T.Group();root.position.set(0,z,0);root.userData.north=y;market.add(root)
 for(let a of [-1,1]){
 plank(x+side*.29,y+a*1.07,.81,.055,1.66,.055,stallWood)
 plank(x,y+a*1.07,1.54,.94,.044,.045,stallWood,0,side*.18)
 }
 for(let j=0;j<6;j++){
 let v=y-1+j*.4
 plank(x,v,1.58,1.15,.043,.41,j%2?col:new T.Color(col).multiplyScalar(.8),0,side*.19)
 plank(x-side*.55,v,1.38,.034,.217,.407,col)
 }
 plank(x,y-1.18,1.35,.052,.54,.052,wood)
 plank(x,y,.225,.8,.085,2.15,0xae6b3f)
 for(let a of [-1,1])plank(x,y+a*.79,.1,.68,.2,.1,wood)
 if(goods===0){
 for(let a=0;a<4;a++)basket(x,y-.79+a*.53,.268,.226)
 basket(x-.11*side,y-1.39,0,.27)
 }else if(goods===1){
 for(let i=0;i<6;i++)if(y!==51.52||i<2||i>3)wheel(x+(i%2)*.19-.1,y-.85+i*.33,.74+.22*sin(i*4),.2,root)
 for(let i=0;i<7;i++){
 if(y===51.52&&i>=2&&i<=4)continue
 let v=y-.89+i*.29
 wares('cap',x-.24*side,v,.34,.092,.079,.097,i%2?0xc47645:0xb5ba92)
 }
 }else{
 for(let i=0;i<4;i++)for(let j=0;j<=i;j++){
 let u=x+(j-i*.5)*.155,h=.812-i*.153
 wares('rim',u,y,h,.075,1.91,.075,0x9b9e52,PI/2)
 for(let t of [-.68,0,.68])wares('rim',u,y+t,h,.08,.043,.08,0x64693b,PI/2)
 }
 }
 for(let [shape,batch] of queue){
 let g=shape==='plank'?new T.BoxGeometry():shape==='cap'?new T.SphereGeometry(1,10,7):new T.CylinderGeometry(1,shape==='tub'?.8:1,1,14)
 let o=new T.InstancedMesh(g,new T.MeshLambertMaterial({map:shape==='plank'?timber:null}),batch.length)
 batch.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c)})
 root.add(o)
 }
 queue.clear()
}
for(let j=0;j<4;j++){
 stall(-1,51.32+j*14,j%3,[0xa35436,0x40695f,0xc38842,0x744d3a][j])
 stall(1,51.52+j*14,(j+1)%3,[0x397574,0x99502f,0x8c7539,0x397574][j])
}

const stops=town(scene,world,height,stair,cx,animals)
for(const group of [market,...stops.map(s=>s.root)]) group.traverse(o=>{
 if(o.isMesh && !o.material.isMeshBasicMaterial)o.castShadow=o.receiveShadow=true
})
const first=document.querySelectorAll("nav button").length
const picker=document.querySelector('#walks')
// Existing atlas views 0–12 and close-ups in town.js joint walking order.
const routeIds=[6,7,11,13,9,27,14,12,25,15,16,26,17,19,20,21,22,23,8,24,10,18]
for(const i of routeIds){
 const old=['','','','','','','脊路','观云台 · 望镇','回水湾','青石坡街','雾月渡 · 月夜','林间坡道','出山集']
 picker.add(new Option(old[i]||stops[i-first].name,i))
}
picker.onchange=()=>goto(+picker.value)
const frameStart=first+stops.length
let frame=null,frameId=0
const chapter=document.createElement('optgroup')
chapter.label='山下镇八景'
frames.forEach(({name},i)=>chapter.append(new Option(number(i)+' · '+name,frameStart+i)))
picker.append(chapter)
const shotButtons=frames.map(({name},i)=>{
 const b=document.createElement('button')
 b.innerHTML='<b>'+number(i)+'</b><span>'+name+'</span>'
 b.title=number(i)+' · '+name
 b.setAttribute('aria-label',b.title)
 b.onclick=()=>goto(frameStart+i)
 document.querySelector('#shots').insertBefore(b,document.querySelector('#roam'))
 return b
})
function step(direction){
 if(frame)return goto(frameStart+(frameId+direction+frames.length)%frames.length)
 const at=routeIds.indexOf(current)
 goto(routeIds[at<0?(direction<0?routeIds.length-1:3):(at+direction+routeIds.length)%routeIds.length])
}
document.querySelector('#prev').onclick=()=>step(-1)
document.querySelector('#next').onclick=()=>step(1)
const visits=new Map([['山下镇',3],['竹泉',13],['山货',27],['借晒',14],['木作铺',26],['滚篓',20],['脊路',6],['观云台',7],['林间坡道',11],['雾月渡',10],['香盏肆',21],['后街客栈',18],['竹器铺',15],['蓝记',16],['低水阶',24],['客货船埠',23],['鱼市',19],['出山集 · 青石坡街',12]])
const tags=[
 ['出山集 · 青石坡街',-1,52,[3,4],92,-14],['脊路',-3,2140,[0,1],88,-15],['林间坡道',-185,1135,[0,1],-90,-10],
 ['云猫峰 · 2,500 m',0,3280,[0,1,5],0,-25],['山门',-56,2760,[0,1,5],-78,-18],['观云台',-16,1980,[0,1],70,-15],
 ['山下镇',-42,90,[0,1,2],-76,-20],['雾月渡',0,-5,[0,1,2,3,4],55,21],['清水江',1020,163,[0,1],84,11],['清水江',294,-62,[2],50,23],
 ['香盏肆',10,13,[3,4],-7,-29],['后街客栈',-9,52,[3,4],-86,6],['蓝记',6,65,[3],82,-18],['竹器铺',-8,65,[3],-86,-36],['客货船埠',46,-24,[3,4],52,-20],['低水阶',-28,-5,[3,4],-86,-20],['鱼市',14,37,[3,4],88,2],
 ['竹泉',-2.1,186,[3],-58,8],['山货',cx(93),93,[3],-90,-42],['借晒',cx(79),79,[3],86,-50],['木作铺',-7.29,58,[3],-83,-19],['滚篓',39,24,[3,4],97,-35]
].map(([t,x,y,views,dx,dy])=>{
 let tag=document.createElement('label');tag.textContent=t;document.body.append(tag)
 if(visits.has(t)){
  tag.className='visit';tag.tabIndex=0;tag.setAttribute('role','button')
  tag.onclick=()=>goto(visits.get(t))
  tag.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tag.click()}}
 }
 return {tag,p:new V(x,height(x,y)+2,-y),views,dx,dy}
})
const presets=[
 [0,750,-1680,6140,.28,.69],[0,0,-1704,5950,0,1.569],[0,15,-8,700,.16,.87],[-4,21,-78,261,.21,1.03],[9,3,-7,112,.26,.73],[0,1980,-3100,1650,-.6,.47]]
// On the scenic layer, fit the subjects from the upper lanterns to the boat.
// Switch back to the original survey framing with the place-name layer.
const mapPresets={3:[2,6,-23,105,.23,.96],4:[0,1,-4,39,.26,.82]}
const scenes=[
 [route[begin+21][0]+2,levels[begin+21]+5,route[begin+21][1],route[begin+54][0],levels[begin+54]+1,route[begin+54][1],61],
 [-16,height(-16,1980)+.32,1980,0,245,250,37],
 [-9,1.94,-3,3.1,9.5,38,48],
 [cx(49),tread(49)+.32,49,cx(65),stair(65)+.7,65,64],
 [1.65,1.15,-1.04,-2.25,1.27,-5.87,61],
 [73,1138,1580,120,1064,1756,56]
]
const $=id=>document.getElementById(id)
const nav=[...document.querySelectorAll('nav button')],pin=$('pin'),trail=$('trail'),reset=$('reset'),svg=$('leaders')
let current=frameStart,labels=true,pending=false,dark=false,returnTrip=false,shadowY
const isTownMap=i=>i===3||i===4
const mapPins=scenicMap($('scenePins'),svg,ferry.subjects,id=>goto(frameStart+id))
let scenic=true,savedMap=null,visited=-1
function showTown(i=3,restore=null){
 scenic=true
 goto(i,false,false,restore)
}
function backToMap(){
 const saved=savedMap
 showTown(saved?.view??3,saved)
}
const mark=inset(world,bay)
const runner=makeStreet(pov,canvas,cx,redraw,streetInfo)
const place=i=>frames[i-frameStart]?.name || picker.querySelector('option[value="'+i+'"]')?.text || nav[i].textContent
const title=document.querySelector('h1')
const action=$('act')
let animate=null
function prompt(text,fn){
 action.hidden=!text
 action.textContent=text||''
 action.onclick=fn
}
function atStop(){
 const stop=stops[current-first]
 const start=current===9||current===12
 const startY=start?49:stop?.y??(current===10||current===8?3:49)
 const dir=startY>=80?-1:1
 $('run').querySelector('span').textContent=returnTrip?'回到坡街':dir>0?'跑上坡':'跑下坡'
 $('run').onclick=()=>returnTrip?enterStreet(runner.state.y,runner.state.direction,false):enterStreet(startY,dir,true)
 const special={
  12:['玩木鱼',()=>goto(25)],9:['赶集',()=>goto(12)],
  25:['放木鱼',()=>activate()],26:['拨刨花',()=>activate()],
  24:['碰一下水',()=>activate()],13:['碰一下水',()=>activate()],17:['碰一下水',()=>activate()],
  10:['去试水',()=>goto(24)],8:['去试水',()=>goto(24)],15:['去看刨花',()=>goto(26)]
 }
 prompt(...(special[current]||[]))
}
const streets=[
 [3,8],[8,24],[13,21],[19,22],[24,20],[30,23],[37,19],[46,17],[52,25],
 [58,26],[63,15],[67,16],[79,14],[93,27],[186,13]
]
let nearby
function streetInfo({y,direction}){
 mark(cx(y),y)
 const [at,i]=streets.reduce((a,b)=>abs(b[0]-y)<abs(a[0]-y)?b:a)
 const next=abs(at-y)<(i===13?10:5)?i:null
 if(next!==nearby){
  nearby=next
  if(next)prompt('看'+place(i).split(' · ')[0],()=>goto(i,true))
  else prompt()
 }
 const text=direction===1?'青石坡街 · 往山上':'青石坡街 · 往江边'
 if(title.textContent!==text)title.textContent=text
}
function enterStreet(y,dir,moving){
 goto(12,false,true)
 stopOrbit(controls);controls.enabled=false
 document.body.classList.add('running')
 nearby=undefined
 pov.fov=70+max(0,1-pov.aspect)*25
 pov.updateProjectionMatrix()
 runner.start(y,dir,moving)
}
function menu(open){
 $('views').hidden=!open
 $('maps').setAttribute('aria-expanded',String(open))
}
function clean(value){
 menu(false)
 document.body.classList.toggle('clean',value)
 $('ui').inert=value
 if(!value&&current<6)redraw()
}
$('series').onclick=()=>{
 if(frame)return backToMap()
 if(isTownMap(current)&&scenic){
  scenic=false
  labels=true
  return goto(current)
 }
 showTown(isTownMap(current)?current:3)
}
$('roam').onclick=()=>enterStreet(max(3,min(185,-pov.position.z)),1,false)
$('maps').onclick=()=>menu($('views').hidden)
$('mini').onclick=()=>showTown()
$('leave').onclick=()=>goto(12)
$('clear').onclick=()=>clean(true)
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('#maps,nav'))menu(false)
})
let followGround=false,wasRunning=false
const movement=viewMotion(controls,runner,()=>{
 if(camera===pov){
  mark(pov.position.x,-pov.position.z)
  if(renderer.shadowMap.enabled&&light.target.position.distanceTo(pov.position)>2)shadows()
 }
 redraw()
},(x,z)=>followGround?height(x,-z):undefined)
window.addEventListener('blur',movement.clear)
document.addEventListener('visibilitychange',movement.clear)
document.addEventListener('keyup',e=>movement.up(e,performance.now()))
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(document.body.classList.contains('clean'))clean(false)
  else if(!$('views').hidden)menu(false)
  else if(frame)backToMap()
  else if(runner.state.active)goto(12)
  return
 }
 if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing||e.target.isContentEditable)return
 if(e.target.matches('textarea,input:not([type=range]),select:not(#walks)'))return
 if(movement.down(e,performance.now())){
  e.preventDefault()
  redraw()
  return
 }
 if(e.target.matches('select,input'))return
 if(/^[1-8]$/.test(e.key))return goto(frameStart+Number(e.key)-1)
 if(e.key.toLowerCase()==='h')clean(!document.body.classList.contains('clean'))
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  if(runner.state.active)runner.turn()
  else step(e.key==='ArrowLeft'?-1:1)
  e.preventDefault()
 }
 if(e.key===' ' && runner.state.active && !e.target.matches('button')){
  e.preventDefault()
  runner.toggle()
 }
})

// Only a click/tap acts on the model. Orbit drags and two-finger gestures don't.
let press
canvas.addEventListener('pointerdown',e=>{
 press=e.isPrimary&&e.button===0?{x:e.clientX,y:e.clientY}:null
})
canvas.addEventListener('pointermove',e=>{
 if(press && hypot(e.clientX-press.x,e.clientY-press.y)>6)press=null
})
canvas.addEventListener('pointerup',e=>{
 if(!press)return
 press=null
 if(document.body.classList.contains('clean'))return clean(false)
 if(runner.state.active)return runner.toggle()
 if(isTownMap(current)&&scenic&&mapPins.pick(e.clientX,e.clientY))return
 const ray=new T.Raycaster()
 const rect=canvas.getBoundingClientRect()
 ray.setFromCamera({x:(e.clientX-rect.left)/rect.width*2-1,y:1-(e.clientY-rect.top)/rect.height*2},camera)
 if(animate)animate(10)
 animate=null;since=null;redraw()
 const response=touchCat(animals.filter(a=>a.root.parent.visible),ray)
 if(response){
  animate=response
  redraw()
  return
 }
 if(frame || current===24 || current===10 || current===8 || current===23){
  const hit=ray.intersectObject(water)[0]
  if(hit && hit.distance<32 && (hit.point.z>=5.75 || current!==24))return disturb(hit.point)
 }
 const pinwheel=market.visible && ray.intersectObjects(rotors)[0]
 if(pinwheel){
  const watching=animals.filter(a=>a.root.visible && !a.asleep && a.root.parent.visible &&
   a.head.getWorldPosition(tempPosition).distanceTo(pinwheel.point)<2.4)
   .map(a=>watch(a,pinwheel.point))
  since=null
  animate=t=>{
   const u=min(1,t/2.5)
   watching.forEach((react,j)=>react(t-.07*j))
   rotors.forEach((o,j)=>o.rotation.z=2*PI*(3+j%3)*(1-(1-u)**3))
   return u<1
  }
  redraw()
  return
 }
 if(current===12 && ray.ray.distanceToPoint(stops[25-first].root.position)<.82)return goto(25)
 if(stops[current-first]?.interact)activate(ray)
})
function disturb(point){
 near.play('water',point,camera)
 since=null
 ripple.value.set(point.x,point.z,0)
 animate=t=>{
  ripple.value.z=t
  flow.value=t
  return t<2
 }
 redraw()
}
function activate(ray){
 if(animate)animate(10)
 animate=null;since=null
 const stop=stops[current-first]
 if(current===24)return disturb(stop.root.localToWorld(new V(.155,-.09,.31)))
 const fn=stop?.interact?.(ray,workshopSeconds(),(kind,point)=>near.play(kind,point,camera))
 if(fn){since=null;animate=fn;redraw()}
}
let since,lastRunFrame=0,motionRatio=1.5
const curlStop=stops.find(s=>s.idle)
let started=performance.now(),held=null,workshopFrame
const workshopSeconds=()=>((held??performance.now())-started)*.001
function quietWorkshop(on){
 const now=performance.now()
 if(on&&held===null)held=now
 if(!on&&held!==null){started+=now-held;held=null;redraw()}
}
const tempPosition=new V()
function cullTown(){
 const pos=camera.position
 const close=streetHaze.value
 // Most geometry in a basket, iris or shaving is already subpixel at 20 m.
 for(const {x,n,r,group} of objects)group.visible=camera===pov ? hypot(x-pos.x,n+pos.z)<r : (current===3||current===4)
 for(const stop of stops){
  stop.root.visible=stop.enabled && pos.distanceToSquared(stop.root.position)<10**2
 }
 const now=workshopSeconds()
 for(const a of animals){
  if(camera===pov)a.root.visible=a.root.getWorldPosition(tempPosition).distanceToSquared(pos)<(frame?13:10)**2
  else if(isTownMap(current)&&innerHeight*ortho.zoom/(ortho.top-ortho.bottom)>9){
   const p=a.root.getWorldPosition(tempPosition).project(ortho)
   a.root.visible=abs(p.x)<1.06&&abs(p.y)<1.06
  }else a.root.visible=false
  if(a.root.visible&&!a.asleep)a.lids(blinkAt(now,a.root.position.x+a.root.position.z))
 }
 for(const [o,material] of patches){
  // The ridge view needs all three sections: the town, the surveyed south
  // trail and the outer grid containing the summit, 3.28 km to the north.
  if(frame?.mountain)o.visible=true
  else if(frame)o.visible=material===local?o.geometry.boundingBox.distanceToPoint(pos)<(dark?50:132):dark&&o.geometry===terrain
  else if(!close)o.visible=true
  else if(material===local)o.visible=o.geometry.boundingBox.distanceToPoint(pos)<(current===12||current===9?88:43)
  else o.visible=o.geometry===groundPatch && pos.z<-118
 }
 if(close){
  for(const [o,key] of districts)o.visible=key!=='far' && abs(key*32+16+pos.z)<(current===12||current===9?104:58)
 }
 if(frame)for(const [o,key] of districts)o.visible=key!=='far' && abs(key*32+16+pos.z)<(dark?54:132)
 for(const stall of market.children){
  stall.visible=abs(stall.userData.north+pos.z)<35
 }
 for(const o of vapors)o.visible=frame?dark&&o.position.y<3:!close || (current===24 && o.position.y<4)
 trees.visible=!close&&!frame
}
function redraw(){
 if(pending)return
 pending=true
 requestAnimationFrame(now=>{
  movement.tick(now)
  if(runner.state.active)runner.tick(now)
  if(animate){
   if(since==null)since=now
   if(!animate((now-since)*.001)){animate=null;since=null}
   if(renderer.shadowMap.enabled)renderer.shadowMap.needsUpdate=true
  }
  // Retain full resolution while resting. Reduce fill only during slow runs.
  const ratio=min(devicePixelRatio,1.5)
  if(!runner.state.playing&&!movement.active)lastRunFrame=0
  else{
   if(lastRunFrame && now-lastRunFrame>64)motionRatio=max(.58,motionRatio*.78)
   lastRunFrame=now
  }
  const targetRatio=lastRunFrame?min(motionRatio,ratio):ratio
  if(renderer.getPixelRatio()!==targetRatio)renderer.setPixelRatio(targetRatio)
  const y=-camera.position.z
  if(renderer.shadowMap.enabled && runner.state.active && abs(shadowY-y)>6)shadows()
  cullTown()
  clearTimeout(workshopFrame)
  if(curlStop.root.visible&&!animate&&camera.position.distanceToSquared(curlStop.root.position)<16){
   curlStop.idle(workshopSeconds(),dark)
   if(held===null)workshopFrame=setTimeout(redraw,dark?240:75)
  }
  if(renderer.soft)renderer.render(scene,camera,dark?3:1)
  else if(frame)paint(scene,camera,dark,frameId,frame.mountain)
  else renderer.render(scene,camera)
  $('loading').hidden=true
  if(current<6)drawLabels()
  pending=false
  if(animate || runner.state.playing || movement.active)redraw()
 })
}
function drawLabels(){
 if(isTownMap(current)&&scenic){
  if(!document.body.classList.contains('clean'))mapPins.draw(camera)
  return
 }
 let markup='',used=[]
 const bottom=innerHeight-(innerWidth<=680?122:86)
 for(let {p,tag,views,dx,dy} of tags){
  let v=p.clone().project(camera),x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2
  tag.hidden=!labels||!views.includes(current)||abs(v.x)>.97||abs(v.y)>.96
  if(tag.hidden)continue
  const w=tag.offsetWidth/2+4
  let a=max(w,min(innerWidth-w,x+dx)),b=max(105,min(bottom,y+dy+(dy>0?34:0)))
  let placed=false
  for(let k=0;k<18;k++){
   const h=b+Math.ceil(k/2)*(k%2?36:-36)
   if(h<100||h>bottom||used.some(([u,v,r])=>abs(u-a)<r+w&&abs(v-h)<35))continue
   placed=true;b=h;break
  }
  if(!placed){tag.hidden=true;continue}
  used.push([a,b,w])
  tag.style.left=a+'px';tag.style.top=b+'px'
  markup+='<path d="M'+x+' '+y+' L'+a+' '+(b-13)+'" stroke="#fff4d6" stroke-width="2"/><circle cx="'+x+'" cy="'+y+'" r="4" fill="#b74c2f" stroke="#fff4d6"/>'
 }
 svg.innerHTML=markup
}
function shadows(){
 if(!renderer.shadowMap.enabled)return
 const stop=stops[current-first]
 const center=stop?stop.root.position.clone():pov.position.clone()
 shadowY=-center.z
 const r=stop?2.6:frame?(frameId===6?4:18):runner.state.active?16:10
 light.target.position.copy(center)
 let sun=new V(-.65,1,.52)
 if(stop)sun.applyQuaternion(stop.root.quaternion)
 else if(frame)sun.set(-.39,1,-.85)
 else sun.set(.36,1,.8)
 light.position.copy(center).addScaledVector(sun.normalize(),32)
 Object.assign(light.shadow.camera,{left:-r,right:r,top:r,bottom:-r})
 light.shadow.camera.updateProjectionMatrix()
 renderer.shadowMap.needsUpdate=true
}
function lighting(){
 const i=current,stop=stops[i-first],townView=i>=8 && i!==11
 const fair=i===12||i===25
 $('time').hidden=!townView
 const swap=dark?'白昼':'夜色'
 $('time').querySelector('span').textContent=swap
 $('time').setAttribute('aria-label','切换到'+swap)
 $('time').setAttribute('aria-pressed',String(dark))
 stops.forEach((s,j)=>{
  s.enabled=townView && (j===12?fair:fair&&(j===1||j===14)?false:!s.night||dark||s===stop)
 })
 night.value=dark?1:0
 if(frame)moon.value.set(frameId===7?.27:.11,.317,.94)
 else moon.value.set(-.56,.408,.83)
 ferry.morning.visible=!(frame&&frameId===7 || isTownMap(i)&&visited===7)
 ferry.evening.visible=!ferry.morning.visible
 const density=frame?.fog??[.00082,.00025,.005,.021,.0048,.0016,.021][i-6]??(dark?.082:.048)
 scene.fog=i<6?null:new T.FogExp2(dark?0x24374e:townView?0xb8c6c4:0xbac9d2,density)
 hemi.intensity=i<6?1.85:dark?.53:townView?1.48:.97
 hemi.color.set(dark?0xb1cfff:0xd5e6ff)
 light.intensity=i<6?2.3:dark?.49:townView?2.48:1.65
 light.color.set(dark?0xaed5ff:townView?0xffdeb0:0xffecd3)
 light.target.position.set(0,0,0)
 light.position.set(i===7?6:-6,6,i===7?-1:1)
 if(frame&&!dark){
  scene.fog.color.set(frameId===6?0x9b928a:0x83919b)
  hemi.intensity=.91
  hemi.color.set(0xb1c3d3)
  light.intensity=3.25
 }
 renderer.shadowMap.enabled=townView&&!dark
 shadows()
 redraw()
}
$('time').onclick=()=>{dark=!dark;lighting()}
function goto(i,back=false,keepTime=false,restore=null){
 movement.clear()
 if(frames[i-frameStart]&&!frame){
  savedMap=isTownMap(current)&&scenic?{
   view:current,position:ortho.position.clone(),target:controls.target.clone(),zoom:ortho.zoom
  }:null
 }
 menu(false)
 if(animate)animate(10)
 animate=null;since=null
 runner.stop()
 controls.enabled=true
 document.body.classList.remove('running')
 returnTrip=back
 current=i
 frame=frames[i-frameStart]
 if(frame)visited=frameId=i-frameStart
 const onMap=isTownMap(i)&&scenic
 document.body.classList.toggle('scenic',onMap)
 document.body.classList.toggle('framed',!!frame)
 $('scenePins').hidden=!onMap
 if(onMap){
  mapPins.select(visited)
  for(const {tag} of tags)tag.hidden=true
 }
 const series=$('series')
 series.querySelector('span').textContent=frame?savedMap?.view===4?'渡口图':'镇图':'八景'
 series.title=frame?'返回'+(savedMap?.view===4?'雾月渡':'山下镇')+'地图':'山下镇八景'
 series.setAttribute('aria-label',series.title)
 series.setAttribute('aria-pressed',String(onMap))
 pin.classList.toggle('on',!onMap&&labels)
 pin.setAttribute('aria-pressed',String(!onMap&&labels))
 shotButtons.forEach((b,k)=>k===frameId?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))
 sizeCanvas()
 const stop=stops[i-first],fair=i===12||i===25
 if(!keepTime)dark=i===10||!!stop?.night||!!frame?.night
 picker.value=i<6||frame?'':String(i)
 streetHaze.value=!!stop||i===9||i===12
 camera=i<6?ortho:pov;controls.object=camera
 controls.maxPolarAngle=i<6?1.52:2.93
 controls.zoomToCursor=i<6
 veil.visible=!frame
 inlet.visible=i<6;atmosphere.visible=i>=6;overlay.visible=i<6&&trail.classList.contains('on')
 seaOfClouds.visible=i===7;water.visible=!!frame||!!stop||(i>=7&&i<=10)||i===12
 water.material.polygonOffset=i===7;water.material.polygonOffsetUnits=-3
 for(let o of vapors){
  if(!o.userData.alpha)o.userData.alpha=o.material.opacity
  o.material.opacity=o.userData.alpha*(i===7?.34*T.MathUtils.smoothstep(abs(o.position.x),180,510):1)
 }
 market.visible=fair;fairCats.visible=fair
 const showTerrain=!frame||!!frame.mountain
 for(let o of paths)o.visible=i!==7&&showTerrain
 mountainMode.value=frame?9:i===12?9:i===11?6:i
 // Keep the original rocky ridge material above the town's masonry.
 cragMode.value=frame?.mountain?6:mountainMode.value
 // Local street views are fully obscured by haze long before the ridge.
 const close=!!stop || i===9 || i===12
 for(let [o,material] of patches){
  o.material=i<6?plains:material
 }
 for(let [o,key] of districts)o.visible=!close || key!=='far'
 for(const [o,mat] of lanes)o.material=i>=6?pavement:mat
 forest.visible=!close&&showTerrain
 nav.forEach((b,j)=>b.classList.toggle('on',j===i))
 document.body.classList.toggle('walk',i>=6)
 document.querySelector('header small').textContent=frame?'山下镇　/　'+frame.place:'猫猫游记　/　云山州'
 title.textContent=frame?number(frameId)+' · '+frame.name:i<6?['雾霭山与清水江','雾霭山与清水江','清水江沿岸','山下镇','雾月渡','云猫峰'][i]:i===12?'山下镇 · 出山集':place(i)
 $('mini').hidden=i<8||i===11
 $('hint').textContent=onMap?'点景名进入　WASD 平移':i<6?'WASD 平移　滚轮缩放':i===12?'WASD 移动　轻点猫咪或风轮':'拖动旋转　WASD 移动'
 if(!frame)atStop()
 if(i>=6){
  for(const {tag} of tags)tag.hidden=true
  svg.innerHTML=''
  const [a,h,b,u,t,v,fov]=frame?.shot??stop?.shot??scenes[i===12?3:i-6]
  mark(a,b)
  pov.near=i===7?6:stop ? .024:.075
  pov.far=frame?frameFar(frame,dark):close?(stop?55:111):9500
  pov.aspect=frame?16/9:innerWidth/innerHeight
  // Preserve the horizontal span of the toy track and the three cats in portrait.
  const aspectFloor=({12:1.08,25:1.16,26:1.38,13:1.23,15:1.04,16:1.11,17:1.08,19:1.17,22:1.14})[i]??.82
  pov.fov=min(107,max(fov,2*Math.atan(Math.tan(fov*PI/360)*aspectFloor/pov.aspect)*180/PI))
  pov.updateProjectionMatrix()
  controls.target.set(u,t,-v);pov.position.set(a,h,-b)
 }else{
  const [x,y,z,span,az,el]=onMap?mapPresets[i]:presets[i],r=innerWidth/innerHeight
  const v=span*max(1,(onMap?.68:i===2?1.7:1)/r)
  Object.assign(camera,{left:-v*r/2,right:v*r/2,top:v/2,bottom:-v/2,zoom:1})
  controls.maxZoom=v/32;camera.updateProjectionMatrix()
  controls.target.set(x,y,z)
  camera.position.setFromSphericalCoords(10000,PI/2-el,az).add(controls.target)
  if(restore){
   controls.target.copy(restore.target)
   camera.position.copy(restore.position)
   camera.zoom=min(restore.zoom,controls.maxZoom)
   camera.updateProjectionMatrix()
  }
 }
 syncView(controls)
 lighting()
}
function sizeCanvas(){
 const width=frame?min(innerWidth,innerHeight*16/9):innerWidth
 const ratio=min(devicePixelRatio,1.5),height=frame?width*9/16:innerHeight
 if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
 const size=renderer.getSize(new T.Vector2())
 if(size.x!==width||size.y!==height)renderer.setSize(width,height)
}
function resize(){
 if(frame){sizeCanvas();redraw();return}
 if(runner.state.active)sizeCanvas()
 if(!runner.state.active)return goto(current,returnTrip,true)
 pov.aspect=innerWidth/innerHeight;pov.fov=70+max(0,1-pov.aspect)*25
 pov.updateProjectionMatrix()
 runner.pose()
}
controls.addEventListener('change',redraw);window.onresize=resize
nav.forEach((b,i)=>b.onclick=()=>isTownMap(i)?showTown(i):goto(i))
pin.onclick=()=>{
 if(isTownMap(current)&&scenic)return $('series').click()
 pin.classList.toggle('on',labels=!labels)
 pin.setAttribute('aria-pressed',String(labels))
 redraw()
}
trail.onclick=()=>{overlay.visible=trail.classList.toggle('on');redraw()}
reset.onclick=()=>goto(current,returnTrip,true)
goto(/^#([1-8])$/.test(location.hash)?frameStart+Number(location.hash.slice(1))-1:3)

southTravel({windProfile:(_freq,_level,audio)=>near.attach(audio),quiet:quietWorkshop,town:'山下镇',header:'header,section[aria-label="地图工具"]',map:'maps',book:'series',soft:renderer.soft,groundWalk:on=>{followGround=on},sun:()=>document.getElementById("time").click(),pause:on=>{if(on)wasRunning=runner.state.playing;if(wasRunning&&runner.state.active&&runner.state.playing===on)runner.toggle()},restore:n=>{if(Number.isInteger(n)&&n>=1&&n<=frameStart+frames.length)goto(n-1,false,true)},
 read:()=>({camera,orbit:controls,site:current+1,sky:{dark}}),refresh:redraw})
