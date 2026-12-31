import * as T from 'three'

export const scene = new T.Scene()
export const world = new T.Group()
scene.add(world)
export const river = new T.Group(), winter = new T.Group(), summer = new T.Group(), feast = new T.Group()
world.add(river, winter, summer)
winter.add(feast)
let seed=2817
export function rnd() {
  seed=seed*16807%2147483647
  return seed/2147483647
}
export const range=(a,b)=>a+rnd()*(b-a)
export const pick=colors=>colors[Math.floor(rnd()*colors.length)]
export const wood=0x8e492d, dark=0x492f28, red=0xbe3922, gold=0xf7b542, cream=0xffedc3
export const slate=0x345667, stone=0xbca47d
export const leaf=[0x507a49,0x77a352,0x8aa943,0x447960,0x529461,0xb5b849]
export const blossom=[0xffbd9e,0xff9379,0xffc594,0xffdbb9]
const {cos,sin,PI,abs}=Math
const lambert = new T.MeshLambertMaterial()
export const glow = new T.MeshBasicMaterial()
const sash=new T.MeshLambertMaterial({emissive:0xff9d36})
const snow=new T.MeshLambertMaterial()
function texture(draw) {
  const c=document.createElement('canvas')
  c.width=256;c.height=128
  const ctx=c.getContext('2d')
  draw(ctx)
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  return t
}
// 同一组窗格既在日光里受檐影，也在入夜后透出灯光。
function facade(lit) {
  return texture(c=>{
    const paint=(color,x,y,w,h)=>{
      c.fillStyle=color;c.fillRect(x,y,w,h)
    }
    const timber=lit?'black':'#773d29'
    paint(lit?'black':'#fff2ce',0,0,256,128)
    for(let i=0;i<4;i++){
      let x=i*64
      paint(timber,x+6,23,52,68)
      paint(lit?'#fff1b8':'#663e32',x+10,28,44,58)
      for(let k=0;k<5;k++) paint(timber,x+15+k*8,28,2,58)
      paint(timber,x+9,47,48,4)
      paint(timber,x+9,68,48,3)
      paint(timber,x-4,0,8,128)
    }
    paint(timber,0,0,256,16)
    paint(timber,0,94,256,6)
    paint(lit?'black':'#51352b',0,115,256,13)
    if(!lit){
      const g=c.createLinearGradient(0,0,0,108)
      g.addColorStop(0,'#2e231dd9');g.addColorStop(1,'#43302400')
      paint(g,0,0,256,128)
    }
  })
}
export function prepareMaterials(){
  sash.map=facade(false);sash.emissiveMap=facade(true)
  snow.map=texture(c=>{
  c.fillStyle='#d8e1e0';c.fillRect(0,0,256,128)
  for(let i=0;i<256;i+=8){
    c.fillStyle='#94a7aa';c.fillRect(i,0,2,128)
    c.fillStyle='#ffffff';c.fillRect(i+2,0,2,128)
  }
  c.fillStyle='#252c36';c.fillRect(0,121,256,7)
  })
}
export function illumination(night,frost) {
  sash.emissiveIntensity=night?1.7:0
  snow.color.setScalar(1)
  snow.emissive.set(frost?0xb1c8d0:0).multiplyScalar(night?.053:.26)
}
export function surface(positions,indices,uv,colors) {
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
export function terrain(positions,indices,colors,parent=world) {
  const m=new T.Mesh(surface(positions,indices,null,colors),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  m.receiveShadow=m.castShadow=true
  parent.add(m)
  return m
}
// 四坡瓦顶，长脊两端收山，四角翘起。
function roof(steps=4,tiers=2) {
  const p=[],uv=[],idx=[]
  const corners=[[-1,-1],[-1,1],[1,1],[1,-1]]
  for(let side=0;side<4;side++) {
    const [a,b]=corners[side],[c,d]=corners[(side+1)%4]
    const start=p.length/3
    for(let v=0;v<=tiers;v++){
      const t=v/tiers
      for(let j=0;j<=steps;j++){
        const f=j/steps,x=a+(c-a)*f,z=b+(d-b)*f
        const y=(1-t)**1.45+(abs(f-.5)*2)**4*(.08+.16*t)
        p.push(.5*x*(.55+.45*t),y,.5*z*t)
        uv.push(f,1-t)
        if(v&&j){
          const k=start+(steps+1)*v+j
          idx.push(k-steps-2,k,k-steps-1,k-steps-2,k-1,k)
        }
      }
    }
  }
  return surface(p,idx,uv)
}
const cube=new T.BoxGeometry()
const shapes={
  flame:new T.ConeGeometry(1,1,7),box:cube, wall:cube, light:cube, roof:roof(),ridge:roof(2,1), ball:new T.SphereGeometry(1,12,8),
  crown:new T.IcosahedronGeometry(1,0), post:new T.CylinderGeometry(1,1,1,8),
  dot:new T.SphereGeometry(1,7,5), tip:new T.ConeGeometry(1,1,6),
  rim:new T.TorusGeometry(1,.11,6,16), window:new T.SphereGeometry(1,8,5)
}
shapes.pebble=shapes.crown
const materials={flame:glow,light:glow,roof:snow,ridge:snow,wall:sash,window:glow}
let parent=world, frame=new T.Matrix4()
const batches=new Map(), tmp=new T.Object3D()
export function local(x,y,z,angle,fn,scale=1) {
  const saved=frame
  frame=saved.clone().multiply(new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(scale,scale,scale)).setPosition(x,y,z))
  fn()
  frame=saved
}
export function group(target,fn) {
  const saved=parent
  parent=target
  fn()
  parent=saved
}
function emit(type,c) {
  tmp.updateMatrix()
  const matrix=frame.clone().multiply(tmp.matrix),e=matrix.elements
  if(!e.every(Number.isFinite)||matrix.determinant()<=0) throw Error('模型坐标有误 '+type)
  // 按街区合批。近景时，镜后和两侧的大多数屋舍都无需绘制。
  const tile = parent===world ? Math.floor(e[12]/320)+','+Math.floor(e[14]/320) : ''
  const key=[parent.id,tile,type].join('/')
  if(!batches.has(key)) batches.set(key,{parent,type,items:[]})
  batches.get(key).items.push([matrix,new T.Color(c)])
}
export function part(type,x,y,z,w,h,d,c,yaw=0,rx=0,rz=0) {
  tmp.position.set(x,y,z)
  tmp.scale.set(w,h,d)
  tmp.rotation.set(rx,yaw,rz,'YXZ')
  emit(type,c)
}
export const box=(...args)=>part('box',...args)
export const ball=(...args)=>part('ball',...args)
export const post=(x,y,z,r,h,c=wood)=>part('post',x,y+h/2,z,r,h,r,c)
export function beam(a,b,w,c,d=w) {
  const u=new T.Vector3(...a),v=new T.Vector3(...b)
  tmp.position.lerpVectors(u,v,.5)
  tmp.scale.set(w,d,u.distanceTo(v))
  tmp.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),v.sub(u).normalize())
  emit('box',c)
}
export function finish() {
  for(const {parent,type,items} of batches.values()){
    const m=new T.InstancedMesh(shapes[type],materials[type]||lambert,items.length)
    items.forEach(([mat,color],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,color)})
    m.name=type
    m.castShadow=m.receiveShadow=m.material!==glow
    m.computeBoundingSphere()
    parent.add(m)
  }
  batches.clear()
}
export function tile(x,y,z,w,d,h,c=slate,trim=dark) {
  part('roof',x,y,z,w,h,d,c)
  box(x,y+.035*h,z,w*.94,h*.091,d*.91,trim)
  box(x,y+h*1.07,z,w*.61,h*.094,d*.065,trim)
}
export function house(x,y,z,yaw,w,d,n=1,base=cream,colour=slate,foundation=1) {
  local(x,y,z,yaw,()=>{
    const height=2.95
    box(0,-foundation/2,0,w,foundation+.2,d,0x89755e)
    for(let i=0;i<n;i++) {
      part('wall',0,(i+.5)*height,0,w,height,d,base)
      if(i<n-1)box(0,height*(i+1),0,w+1.1,.38,d+1,colour)
    }
    tile(0,height*n,0,w+2.1,d+2.1,Math.min(d*.32,3.2),colour)
  })
}
export function tree(x,y,z,h,palette=leaf,big=false) {
  const scale=big?1.85:1
  local(x,y,z,0,()=>{
    post(0,-h*.17,0,h*.045,h*.86,dark)
    const n=big?27:5
    const tint=pick(palette)
    for(let i=0;i<n;i++){
      const a=2*PI*i/n+range(-.3,.3),l=h*range(.11,.28)*scale
      const u=l*sin(a),v=l*cos(a),b=h*(range(.59,.87)-l/h*.22)
      if(big||i%3===0) beam([0,.31*h,0],[u,b,v],h*(big?.043:.065),dark)
      part('crown',u,b,v,h*.28,h*range(.18,.29),h*.26,i%2?tint:pick(palette),a)
      if(big) part('crown',u*1.23,b+h*.12,v*1.23,h*.15,h*.14,h*.19,pick(palette),a)
    }
    part('crown',0,h*.8,0,h*.29,h*.25,h*.29,tint)
  })
}
export function lantern(x,y,z,r=.25) {
  part('window',x,y,z,r,r*1.3,r,0xff842b)
  post(x,y-1.48*r,z,.58*r,r*.32,dark)
  post(x,y+r*1.15,z,.58*r,r*.32,dark)
  post(x,y-2.2*r,z,.18*r,.8*r,red)
}
export function register(name,shape,material=lambert) {
  shapes[name]=shape
  materials[name]=material
}
