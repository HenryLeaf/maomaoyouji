// World coordinates, as in Three.js: X east, Y up, Z south. Build the
// lookup once, on the first walk. No raycasts over the city per frame.
const {abs,min,max,floor,hypot,sin,cos}=Math
const tile=4,radius=.13,step=.25
const key=(x,z)=>floor(x/tile)*4096+floor(z/tile)

export function walkable(surfaces,districts,shapes,slope,tide){
 const cells=new Map()
 function index(x0,z0,x1,z1,kind,item){
  for(let x=floor(max(-900,x0)/tile);x<=floor(min(900,x1)/tile);x++)
   for(let z=floor(max(-1000,z0)/tile);z<=floor(min(640,z1)/tile);z++){
    const k=x*4096+z
    if(!cells.has(k))cells.set(k,{faces:[],blocks:[]})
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
  if(mesh.userData.raw||(!post&&mesh.geometry!==shapes.box))continue
  const m=mesh.instanceMatrix.array
  for(let i=0;i<m.length;i+=16){
   const x=m[i+12],y=m[i+13],z=m[i+14]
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
 function ground(x,z,feet){
  if(abs(x)>900||z< -1000||z>640)return null
  const cell=cells.get(key(x,z))
  if(!cell)return null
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
  for(const block of cell.blocks){
   const {u,v,w,d,base,post}=block
   if(base>feet+1.04)continue
   const a=x-block.x,b=z-block.z
   const dx=abs(a*u+b*v)-w,dz=abs(b*u-a*v)-d
   if(dx>radius||dz>radius)continue
   if(post&&a*a+b*b>(w+radius)**2)continue
   const top=block.top+a*block.sx+b*block.sz
   if(top<=feet+step){
    if(dx<.012&&dz<.012&&!post)level=max(level,top)
   }else ceiling=min(ceiling,base)
  }
  if(level<tide+.08||level>feet+step||level<feet-.42||ceiling<level+.78)return null
  return level
 }
 return ground
}

export function walker(ground){
 const keys=new Set()
 const p={x:0,z:0,feet:0,yaw:0,pitch:0}
 function place(x,z,feet,yaw,pitch=0){
  // Look for a clear spot by the viewpoint when a tripod is above
  // the ground, right up against a wall, or between two steps.
  for(const r of [0,.32,.72,1.24,2.1]){
   for(let i=0;i<(r?12:1);i++){
    const a=x+r*cos(i*Math.PI/6),b=z+r*sin(i*Math.PI/6)
    for(const dh of [0,-.4,.4,-.8,-1.2,-1.6,-2,-2.4]){
     const y=ground(a,b,feet+dh)
     if(y===null)continue
     Object.assign(p,{x:a,z:b,feet:y,yaw,pitch})
     return true
    }
   }
  }
  return false
 }
 function move(dx,dz){
  const y=ground(p.x+dx,p.z+dz,p.feet)
  if(y===null)return false
  p.x+=dx;p.z+=dz;p.feet=y
  return true
 }
 function turn(yaw,pitch){
  p.yaw=yaw;p.pitch=max(-1.36,min(1.36,pitch))
 }
 function advance(seconds){
  const down=code=>Number(keys.has(code))
  const forward=down('KeyW')-down('KeyS'),side=down('KeyD')-down('KeyA')
  const yaw=down('ArrowRight')-down('ArrowLeft'),pitch=down('ArrowUp')-down('ArrowDown')
  if(yaw||pitch)turn(p.yaw+yaw*seconds*1.9,p.pitch+pitch*seconds*1.25)
  const n=hypot(forward,side)
  if(!n)return !!(yaw||pitch)
  const length=seconds*(down('ShiftLeft')||down('ShiftRight')?6:2.35)
  const count=max(1,Math.ceil(length/.03)),stride=length/(count*n)
  const dx=(sin(p.yaw)*forward+cos(p.yaw)*side)*stride
  const dz=(sin(p.yaw)*side-cos(p.yaw)*forward)*stride
  for(let i=0;i<count;i++){
   if(move(dx,dz))continue
   if(abs(dx)>1e-7&&move(dx,0))continue
   if(abs(dz)>1e-7&&move(0,dz))continue
   break
  }
  return true
 }
 return {p,keys,place,turn,advance}
}
