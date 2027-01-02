import {PerspectiveCamera,Vector3} from 'three'

// World coordinates, as in Three.js: X east, Y up, Z south. Build the
// lookup once, on the first walk. No raycasts over the city per frame.
const {abs,min,max,floor,hypot,sin,cos}=Math
const tile=4,radius=.13,step=.25
const key=(x,z)=>floor(x/tile)*4096+floor(z/tile)

// Keep the triangles of each roof type once. Every roof instance has
// its own transform, and a small list of nearby triangles per local cell.
// Use the actual curved eaves, including the raised tips at the corners.
function roofSurface(geometry){
 const v=geometry.attributes.position.array
 const n=8,bins=Array.from({length:n*n},()=>[])
 const cell=x=>min(n-1,max(0,floor((x+1)*n/2)))
 for(let i=0;i<v.length;i+=9){
  const x=v[i],z=v[i+2],a=v[i+3],b=v[i+5],c=v[i+6],d=v[i+8]
  const det=(a-x)*(d-z)-(c-x)*(b-z)
  if(abs(det)<1e-9)continue
  const face={i,det}
  for(let j=cell(min(x,a,c));j<=cell(max(x,a,c));j++)
   for(let k=cell(min(z,b,d));k<=cell(max(z,b,d));k++)bins[j*n+k].push(face)
 }
 return function(x,z){
  if(abs(x)>1||abs(z)>1)return null
  for(const {i,det} of bins[cell(x)*n+cell(z)]){
   const a=x-v[i],b=z-v[i+2]
   const s=(a*(v[i+8]-v[i+2])-b*(v[i+6]-v[i]))/det
   const t=(b*(v[i+3]-v[i])-a*(v[i+5]-v[i+2]))/det
   if(s>=-1e-6&&t>=-1e-6&&s+t<=1.000001)return v[i+1]+s*(v[i+4]-v[i+1])+t*(v[i+7]-v[i+1])
  }
  return null
 }
}

export function walkable(surfaces,districts,shapes,slope,tide){
 const cells=new Map(),roofs=new Map()
 function index(x0,z0,x1,z1,kind,item){
  for(let x=floor(max(-900,x0)/tile);x<=floor(min(900,x1)/tile);x++)
   for(let z=floor(max(-1000,z0)/tile);z<=floor(min(640,z1)/tile);z++){
    const k=x*4096+z
    if(!cells.has(k))cells.set(k,{faces:[],blocks:[],tiles:[]})
    cells.get(k)[kind].push(item)
   }
 }
 // The riverbank, paved streets and east stair treads use non-indexed
 // triangles. Retain offsets into the original buffers, skipping risers.
 for(const surface of surfaces){
  const v=surface.geometry.attributes.position.array
  for(let i=0;i<v.length;i+=9){
   const x=v[i],z=v[i+2],a=v[i+3],b=v[i+5],c=v[i+6],d=v[i+8]
   const det=(a-x)*(d-z)-(c-x)*(b-z)
   if(abs(det)<1e-8)continue
   index(min(x,a,c),min(z,b,d),max(x,a,c),max(z,b,d),'faces',{v,i,det})
  }
 }
 for(const mesh of districts){
  const post=mesh.geometry===shapes.round
  const roof=mesh.geometry===shapes.hip||mesh.geometry===shapes.roof
  if(mesh.userData.raw||(!post&&!roof&&mesh.geometry!==shapes.box))continue
  if(roof&&!roofs.has(mesh.geometry))roofs.set(mesh.geometry,roofSurface(mesh.geometry))
  const m=mesh.instanceMatrix.array
  for(let i=0;i<m.length;i+=16){
   const x=m[i+12],y=m[i+13],z=m[i+14]
   if(roof){
    const a=m[i],b=m[i+2],c=m[i+8],d=m[i+10],det=a*d-b*c
    if(abs(det)<1e-8)continue
    const w=abs(a)+abs(c),r=abs(b)+abs(d)
    index(x-w,z-r,x+w,z+r,'tiles',{x,y,z,sample:roofs.get(mesh.geometry),
     xx:d/det,xz:-c/det,zx:-b/det,zz:a/det,height:m[i+5]})
    continue
   }
   // Project each instance onto its own horizontal axes. Home walls
   // share the box geometry. Omit small trim, including the pin heads.
   const length=hypot(m[i],m[i+2])
   const u=length?m[i]/length:1,v=length?m[i+2]/length:0
   const w=post?length:(length+abs(u*m[i+4]+v*m[i+6])+abs(u*m[i+8]+v*m[i+10]))/2
   const d=post?w:(abs(u*m[i+6]-v*m[i+4])+abs(u*m[i+10]-v*m[i+8]))/2
   const h=(abs(m[i+1])+abs(m[i+5])+abs(m[i+9]))/2
   if(max(w,d,h)<.15||min(w,d)<.018)continue
   const dx=abs(u)*w+abs(v)*d+radius,dz=abs(v)*w+abs(u)*d+radius
   // The long approach from the quay is made of tilted slabs.
   const tilt=hypot(m[i+4],m[i+6])<.34*abs(m[i+5])
   const sx=tilt?-m[i+4]/m[i+5]:0,sz=tilt?-m[i+6]/m[i+5]:0
   const top=y+(tilt?.5*abs(m[i+5])*(1+sx*sx+sz*sz):h)
   index(x-dx,z-dz,x+dx,z+dz,'blocks',{x,z,u,v,w,d,base:y-h,top,sx,sz,post})
  }
 }
 function ground(x,z,feet,air=false){
  if(abs(x)>900||z< -1000||z>640)return air?tide:null
  const cell=cells.get(key(x,z))
  if(!cell)return air?tide:null
  let level=slope(x,-z)
  for(const {v,i,det} of cell.faces){
   const a=x-v[i],b=z-v[i+2]
   const s=(a*(v[i+8]-v[i+2])-b*(v[i+6]-v[i]))/det
   if(s< -1e-6||s>1.000001)continue
   const t=(b*(v[i+3]-v[i])-a*(v[i+5]-v[i+2]))/det
   if(t< -1e-6||s+t>1.000001)continue
   level=max(level,v[i+1]+s*(v[i+4]-v[i+1])+t*(v[i+7]-v[i+1]))
  }
  // Allow small seams between boards. Test the footprint separately
  // from the clearance so that the next riser doesn't stop the walker.
  let ceiling=Infinity
  for(const roof of cell.tiles){
   if(roof.y>feet+1.04)continue
   const a=x-roof.x,b=z-roof.z
   const y=roof.sample(a*roof.xx+b*roof.xz,a*roof.zx+b*roof.zz)
   if(y===null)continue
   const surface=roof.y+roof.height*y
   if(surface<=feet+step)level=max(level,surface)
   else ceiling=min(ceiling,surface-.072)
  }
  for(const block of cell.blocks){
   const {u,v,w,d,base,post}=block
   if(base>feet+1.04)continue
   const a=x-block.x,b=z-block.z
   const dx=abs(a*u+b*v)-w,dz=abs(b*u-a*v)-d
   if(dx>radius||dz>radius)continue
   if(post&&a*a+b*b>(w+radius)**2)continue
   const top=block.top+a*block.sx+b*block.sz
   if(top<=feet+step){
    if(post?w>1&&a*a+b*b<w*w:dx<.012&&dz<.012)level=max(level,top)
   }else ceiling=min(ceiling,base)
  }
  if(level>feet+step||ceiling<level+.78)return null
  // In flight check headroom at the eye, not just over the street below.
  if(air)return ceiling<feet+.78?null:max(level,tide)
  if(level<tide+.08||level<feet-.42)return null
  return level
 }
 return ground
}

// Leave room around the bodies, including a cat asleep at street level.
// A cat may move next to the walker between frames. Always allow retreat.
export function clearsCats(residents,night,x,z,h,from){
 for(const {root,torso,dayOnly,sleep} of residents){
  if(dayOnly&&night)continue
  const q=root.position,s=root.scale
  if(q.y>h+.78||q.y+(sleep?.41:.74)*s.y<h||abs(x-q.x)>1||abs(z-q.z)>1)continue
  const r=radius+(sleep?.31:.235)*s.x*(torso?.scale.x??1)
  const dist=(x-q.x)**2+(z-q.z)**2
  if(dist>=r*r)continue
  if(dist<(from.x-q.x)**2+(from.z-q.z)**2-1e-9||h<from.feet&&h>q.y)return false
 }
 return true
}

export function walker(ground,camera=new PerspectiveCamera(),clear){
 const keys=new Set(),view=new Vector3()
 // Read the rendered camera after each turn, including turns made by
 // OrbitControls before the first keypress. At the pole use screen right
 // to recover screen up without normalizing a vanishing forward vector.
 function forward(){
  camera.getWorldDirection(view)
  if(hypot(view.x,view.z)<1e-5){
   view.setFromMatrixColumn(camera.matrixWorld,0)
   view.set(view.z,0,-view.x)
  }
  view.y=0
  return view.normalize()
 }
 const p={
  x:0,z:0,feet:0,flying:false,clearance:0,
  get yaw(){
   const v=forward()
   return Math.atan2(v.x,-v.z)
  },
  get pitch(){
   camera.getWorldDirection(view)
   return Math.atan2(view.y,hypot(view.x,view.z))
  }
 }
 function fly(){
  const {x,y,z}=camera.position
  let floor=ground(x,z,y-.64,true)
  if(floor===null&&place(x,z,y-.64)){
   p.flying=true
   return
  }
  floor??=y-.64
  const feet=max(y-.64,floor)
  Object.assign(p,{x,z,feet,flying:true,clearance:feet-floor})
 }
 function place(x,z,feet,yaw,pitch=0){
  // Look for a clear spot by the viewpoint when a tripod is above
  // the ground, right up against a wall, or between two steps.
  for(const r of [0,.32,.72,1.24,2.1]){
   for(let i=0;i<(r?12:1);i++){
    const a=x+r*cos(i*Math.PI/6),b=z+r*sin(i*Math.PI/6)
    for(const dh of [0,-.4,.4,-.8,-1.2,-1.6,-2,-2.4]){
     const y=ground(a,b,feet+dh)
     if(y===null)continue
     Object.assign(p,{x:a,z:b,feet:y,flying:false,clearance:0})
     if(yaw!==undefined)turn(yaw,pitch)
     return true
    }
   }
  }
  return false
 }
 function move(dx,dz,dy=0){
  const x=p.x+dx,z=p.z+dz
  const feet=p.feet+dy
  // Stay within the model. A zoomed-out orbit can already be outside
  // these limits, so let it move back in without snapping the camera.
  if(p.flying&&(abs(x)>max(900,abs(p.x))||z<min(-1000,p.z)||z>max(640,p.z)||feet>max(1400,p.feet)))return false
  // Don't descend through a thin floor or climb through a low ceiling.
  const floor=ground(x,z,max(feet,p.feet),p.flying)
  if(floor===null)return false
  const h=p.flying?max(floor,feet):floor
  if(clear&&!clear(x,z,h,p))return false
  p.x=x;p.z=z
  p.feet=h
  p.clearance=p.feet-floor
  return true
 }
 function turn(yaw,pitch){
  const limit=Math.PI/2-1e-6
  camera.rotation.set(max(-limit,min(limit,pitch)),-yaw,0,'YXZ')
 }
 function advance(seconds){
  const down=code=>Number(keys.has(code))
  const ahead=down('KeyW')-down('KeyS'),side=down('KeyD')-down('KeyA')
  const yaw=down('ArrowRight')-down('ArrowLeft'),pitch=down('ArrowUp')-down('ArrowDown')
  if(yaw||pitch)turn(p.yaw+yaw*seconds*1.9,p.pitch+pitch*seconds*1.25)
  const n=hypot(ahead,side)
  if(!n)return !!(yaw||pitch)
  const speed=min(380,2.35+.85*p.clearance)
  const length=seconds*speed*(down('ShiftLeft')||down('ShiftRight')?6/2.35:1)
  const count=max(1,Math.ceil(length/(p.clearance>100?1:.03)))
  const stride=length/(count*n)
  if(p.flying){
   // Local -Z passes through the image centre. Use all three components
   // after rotation, so even a vertical view can travel along that ray.
   view.set(side,0,-ahead).applyQuaternion(camera.quaternion)
  }else{
   const f=forward()
   view.set(f.x*ahead-f.z*side,0,f.z*ahead+f.x*side)
  }
  const {x:dx,y:dy,z:dz}=view.multiplyScalar(stride)
  for(let i=0;i<count;i++){
   if(move(dx,dz,dy))continue
   // Slide along a wall without counting the vertical displacement twice.
   if(abs(dx)>1e-7&&move(dx,0,dy))continue
   if(abs(dz)>1e-7&&move(0,dz,dy))continue
   if(abs(dy)>1e-7&&move(0,0,dy))continue
   break
  }
  return true
 }
 return {p,keys,place,fly,turn,advance}
}
