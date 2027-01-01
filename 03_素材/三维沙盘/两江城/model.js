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
const paper=new T.MeshLambertMaterial({emissive:0xff842b})
const timber=new T.MeshLambertMaterial()
export const lanterns=[]
const snow=new T.MeshLambertMaterial({side:T.DoubleSide})
function texture(draw,w=256,h=128) {
  const c=document.createElement('canvas')
  c.width=w;c.height=h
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
      c.fillStyle=lit?'black':color;c.fillRect(x,y,w,h)
    }
    for(let row=0;row<6;row++){
      c.save();c.translate(0,row*256)
      const wood=['#773d29','#6d3722','#5b3228','#764730','#674135','#703523'][row]
      const bays=[4,5,3,6,4,5][row],size=768/bays
      paint(row===1?'#d8bc91':'#fff2d2',0,0,768,256)
      paint(wood,0,0,768,23);paint(wood,0,231,768,25)
      for(let i=0;i<bays;i++){
        const x=i*size
        paint(wood,x-6,0,12,256)
        if((i+row*2)%5===3){
          if(row%2)for(let j=0;j<7;j++)paint(wood,x+8+j*(size-16)/7,22,(size-16)/7-2,208)
          continue
        }
        const y=row%2?47:38,h=row%2?93:118
        const open=(i*row+row)%4===2
        paint(wood,x+16,y-8,size-32,h+16)
        if(lit&&(row+3*i)%5<3){
          const u=x+size*(.37+.26*((row+i)%2)),v=y+.87*h
          const light=c.createRadialGradient(u,v,0,u,v,h*1.29)
          light.addColorStop(0,open?'#ffb856':'#fff4d5')
          light.addColorStop(.42,open?'#ec7e32':'#ffc982')
          light.addColorStop(1,'#57271c')
          c.fillStyle=light
        }else c.fillStyle=lit?'black':open?'#322f29':row%2?'#f3d7a5':'#f0deb8'
        c.fillRect(x+23,y,size-46,h)
        const panes=row%3===0?5:3
        for(let k=1;k<panes;k++){
          if(open&&k>1)continue
          paint(wood,x+21+(size-46)*k/panes,y,4,h)
        }
        paint(wood,x+20,y+15,size-40,4)
        if(!open)paint(wood,x+20,y+h-18,size-40,4)
        paint(wood,x+6,y+h+7,size-12,7)
        if(row%3===1)for(let j=1;j<=5;j++)paint('#ab6c49',x+7,152+j*13,size-14,11)
      }
      if(!lit){
        const g=c.createLinearGradient(0,0,0,224)
        g.addColorStop(0,'#251922bf');g.addColorStop(.6,'#4330240a');g.addColorStop(1,'#69462722')
        c.fillStyle=g;c.fillRect(0,0,768,256)
      }
      c.restore()
    }
  },768,1536)
}
// 同一栋楼的几层单独熄灯。商埠的铺子收得晚。
export function litHouse(x,y,z){
  return (Math.floor(x*1.7+z*2.1+y*3.3)%11+11)%11<(x<0?6:3)
}
export function prepareMaterials(){
  sash.map=facade(false);sash.emissiveMap=facade(true)
  sash.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      float row=mod(floor(instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.1),6.);
      vMapUv.y=(row+.014+.972*uv.y) / 6.;
      float oil=mod(floor(instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.1+instanceMatrix[3].y*3.3),11.);
      vEmissiveMapUv=oil < (instanceMatrix[3].x<0.?6.:3.) ? vMapUv : vec2(.001);
    `)
  }
  timber.map=texture(c=>{
    c.fillStyle='#fff8ef';c.fillRect(0,0,384,128)
    for(let j=0;j<92;j++){
      c.beginPath()
      for(let i=0;i<=384;i+=3){
        const h=j*1.4+sin(i*.02+j*.12)+4*sin(j*.23)*Math.exp(-(((i-143)/42)**2))
        c.lineTo(i,h)
      }
      c.strokeStyle=j%8?'#72382125':'#581e0b51';c.lineWidth=.73+.51*cos(j);c.stroke()
    }
  },384,128)
  snow.map=texture(c=>{
    for(let j=0;j<14;j++)for(let i=0;i<32;i++){
      const x=i*24,y=j*24
      const g=c.createLinearGradient(x,y,x+24,y)
      g.addColorStop(0,'#9eabab');g.addColorStop(.14,'#f9fafa')
      g.addColorStop(.35,'#c4ced1');g.addColorStop(.65,'#acb7bf');g.addColorStop(1,'#849295')
      c.fillStyle=g;c.fillRect(x,y,24,24)
      c.fillStyle='rgba(28,40,53,'+(.08+.08*sin(i*3.4+j*14))+')';c.fillRect(x,y,24,24)
      c.fillStyle='#eff1e888';c.fillRect(x,y+20,24,2)
      c.fillStyle='#3a4549';c.fillRect(x,y+22,24,2)
    }
  },768,336)
}
export function illumination(night,frost) {
  sash.emissiveIntensity=night?1.7:0
  paper.emissiveIntensity=night?1.37:0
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
  flame:new T.ConeGeometry(1,1,7),box:cube,board:cube, wall:cube, light:cube, roof:roof(),ridge:roof(2,1), ball:new T.SphereGeometry(1,12,8),
  crown:new T.IcosahedronGeometry(1,0), post:new T.CylinderGeometry(1,1,1,8),
  limb:new T.CylinderGeometry(.52,1,1,8),
  dot:new T.SphereGeometry(1,7,5), tip:new T.ConeGeometry(1,1,6),
  rim:new T.TorusGeometry(1,.11,6,16), window:new T.SphereGeometry(1,8,5)
}
shapes.pebble=shapes.crown
const materials={flame:glow,light:glow,roof:snow,ridge:snow,wall:sash,window:paper,board:timber}
let parent=world, frame=new T.Matrix4()
let fine=null
const blocks=new Map()
// 近处才画窗板、摊面和门阶。合批前按街坊分组，远望仍保留房屋、树冠与篷面。
export function detail(fn){
  const was=fine
  fine={}
  fn()
  fine=was
}
export function visibility(eye){
  for(const block of blocks.values()){
    const {x,z}=block.userData
    block.visible=eye.y<220&&Math.hypot(x-eye.x,z-eye.z)<132
  }
}
const batches=new Map(), tmp=new T.Object3D()
// 骨骼保存合批后对应的实例编号。每次都从初始姿态求值，避免长时间运行后漂移。
export const anchor=()=>({parent,frame:frame.clone()})
let binding
export function bind(parts,build){
  const previous=binding
  binding=parts
  build()
  binding=previous
}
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
  let container=parent
  if(fine&&parent===world){
    // 同一只猫或同一座摊子共用一个可见范围，跨街坊边界也一起出现。
    if(!fine.block){
      const i=Math.floor(e[12]/64),j=Math.floor(e[14]/64),id=i+','+j
      if(!blocks.has(id)){
        const block=new T.Group()
        block.userData={x:i*64+32,z:j*64+32}
        world.add(block)
        blocks.set(id,block)
      }
      fine.block=blocks.get(id)
    }
    container=fine.block
  }
  const tile = container===world ? Math.floor(e[12]/240)+','+Math.floor(e[14]/240) : ''
  const key=[container.id,tile,type].join('/')
  if(!batches.has(key)) batches.set(key,{parent:container,type,items:[]})
  const items=batches.get(key).items
  if(binding){
    const batch=batches.get(key)
    batch.movable=true
    binding.push({batch,index:items.length,base:matrix.clone()})
  }
  items.push([matrix,new T.Color(c)])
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
export function bough(a,b,r,c) {
  const u=new T.Vector3(...a),v=new T.Vector3(...b)
  tmp.position.lerpVectors(u,v,.5)
  tmp.scale.set(r,u.distanceTo(v),r)
  tmp.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize())
  emit('limb',c)
}
export function finish() {
  for(const batch of batches.values()){
    const {parent,type,items}=batch
    const m=new T.InstancedMesh(shapes[type],materials[type]||lambert,items.length)
    items.forEach(([mat,color],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,color)})
    m.name=type
    m.castShadow=m.receiveShadow=m.material!==glow
    if([parent.name,parent.parent?.name].some(n=>['strolling-cat','neighbour','leaving-tea'].includes(n)))m.castShadow=false
    m.computeBoundingSphere()
    batch.mesh=m
    if(batch.movable)m.boundingSphere.radius+=.48
    batch.items=null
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
  lanterns.push({parent,point:new T.Vector3(x,y,z).applyMatrix4(frame),radius:r*frame.getMaxScaleOnAxis()})
  part('window',x,y,z,r,r*1.3,r,0xff842b)
  post(x,y-1.48*r,z,.58*r,r*.32,dark)
  post(x,y+r*1.15,z,.58*r,r*.32,dark)
  post(x,y-2.2*r,z,.18*r,.8*r,red)
}
export function register(name,shape,material=lambert) {
  shapes[name]=shape
  materials[name]=material
}
