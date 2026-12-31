// Local coordinates in the cat's frame. +z is the nose, y=0 is the floor.
// Keep each body in one mesh. Only cats following something need a neck joint.
import * as T from 'three'
const {PI,sin,cos,abs}=Math
const black=0x29242a,milk=0xffeed6
const coats={
 ginger:[0xe6994e,0xa45229,0xffda98,0xb4bf66],
 tabby:[0x918477,0x403630,0xd1b490,0x9dc899],
 tux:[0x373443,0x201e2a,milk,0xeabc5b],
 calico:[milk,0x443637,0xcf7937,0xc4b466],
 smoke:[0x7a8699,0x505667,0xbfcbd1,0x99c8ae],
 snow:[0xf9edd9,0xe7cfae,milk,0x87bfc8],
 marmalade:[0xd67a32,0x924124,milk,0xc8b658],
 seal:[0xe1c295,0x5e4540,0xba906e,0x8fbad1]
}
const sphere=new T.SphereGeometry(1,16,12),fine=new T.SphereGeometry(1,40,26)
const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
const colors=new Map()
function color(c){
 if(!colors.has(c))colors.set(c,new T.Color(c))
 return colors.get(c)
}
function model(parent,moving){
 const positions=[],colors=[],indices=[],p=new T.Vector3()
 function part(g,c,m){
  const a=g.attributes.position,offset=positions.length/3
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i)
   const tint=color(typeof c==='function'?c(p.x,p.y,p.z,i):c)
   if(m)p.applyMatrix4(m)
   positions.push(p.x,p.y,p.z)
   colors.push(tint.r,tint.g,tint.b)
  }
  for(let i of g.index.array)indices.push(offset+i)
 }
 function oval(x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz))
  m.scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
  part(typeof c==='function'?fine:sphere,c,m)
 }
 function tube(path,r,c,n=14){
  const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
  const g=new T.TubeGeometry(curve,n,r,8,false)
  part(g,c)
 }
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals()
  const mesh=new T.Mesh(g,material)
  mesh.castShadow=!moving;mesh.receiveShadow=true
  if(moving)mesh.layers.set(1)
  parent.add(mesh)
 }
 return {oval,part,tube,finish}
}

// A curved piece of cotton. Top runs along the spine, sides clear the paws.
function wrap(body,x,y,z,w,h,d,tilt,cloth,cut){
 const g=new T.PlaneGeometry(1,1,18,18),v=g.attributes.position
 for(let i=0;i<v.count;i++){
  const u=v.getX(i)*2,t=-v.getY(i)*2,a=u*(1.61+.09*t+.11*cut)
  const r=1-.082*t*t+.016*cos(13*u+2*t)
  const b=h*r*cos(a),q=d*(t-.12*u+cut*.3*abs(u)*Math.min(0,t))
  v.setXYZ(i,x+w*r*sin(a),y+b*cos(tilt)-q*sin(tilt),z+b*sin(tilt)+q*cos(tilt))
 }
 body.part(g,(x,y,z,i)=>i%19===1||i%19===17||Math.floor(i/19)===17?0xe4c28a:cloth)
}
const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false})
const pad=document.createElement('canvas')
pad.width=pad.height=64
const ctx=pad.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32)
gradient.addColorStop(0,'rgba(25,11,8,.64)');gradient.addColorStop(.6,'rgba(29,15,14,.4)')
gradient.addColorStop(1,'rgba(30,22,19,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64)
shade.map=new T.CanvasTexture(pad)
const floor=new T.PlaneGeometry(1,1).rotateX(-PI/2)
export function contact(root,x,y,z,w,d){
 const m=new T.Mesh(floor,shade)
 m.position.set(x,y+.003,z);m.scale.set(w,1,d);root.add(m)
 return m
}

export function resident(scene,position,{coat,cloth,pose='sit',size=1,yaw=0,turn=0,tilt=0,tail=1,moving=false}){
 const [fur,ink,light,iris]=coats[coat]
 const root=new T.Group(),head=new T.Group()
 root.position.copy(position);root.rotation.y=yaw;root.scale.setScalar(size)
 scene.add(root);root.add(head)
 const sitting=pose==='sit',sleep=['curl','nap','belly'].includes(pose)
 const belly=pose==='belly',up=pose==='stand',low=pose==='watch',curl=pose==='curl'
 const white=['marmalade','calico','tux','snow'].includes(coat),patch=coat==='calico'
 const stripe=['ginger','tabby','marmalade'].includes(coat),mask=coat==='seal'
 const toe=white?milk:mask?ink:light
 const height=sitting?.673:up?.52:low?.295:belly?.152:.162
 const body=model(root,false),o=body.oval
 const w=pose==='curl'?.259:sitting?.208:.196
 const b=up?.37:sitting?.246:.192
 const h=up?.179:sitting?.24:.19
 const back=sitting?-.094:-.082
 const patterned=(x,y,z)=>{
  if(patch){
   if((x+.34)**2+(z+.51)**2<.31||x>.47&&z<-.22)return ink
   return z>-.1&&x<.28||x>.18&&z>-.46?light:fur
  }
  if(white&&y<-.35+z*.19)return milk
  if(stripe&&cos(20*z+3*y+1.7*sin(4*y))>.45&&y>-.22)return ink
  return fur
 }
 o(0,b,back,w,h,sitting?.253:.362,patterned)
 if(!belly){
  o(0,(b+height)*.5,.106,.174,sitting?.274:.156,.18,fur,sitting?.32:0)
  o(0,height*.73,sitting?.195:.21,.116,sitting?.135:.107,.083,white?milk:light)
 }
 for(const s of [-1,1]){
  if(belly){
   // Exposed belly, bent forepaws and relaxed hind feet.
   o(s*.083,.313,-.02,.083,.074,.26,light)
   o(s*.126,.326,.129,.05,.106,.055,fur,.35,0,.22*s)
   o(s*.098,.412,.144,.051,.041,.062,toe)
   o(s*.133,.223,-.299,.089,.104,.146,fur,.18,-s*.4)
   o(s*.191,.314,-.396,.055,.05,.084,toe,-.3)
   o(s*.191,.36,-.387,.028,.012,.029,0xc68172)
  }else{
   const q=up?.24:sitting?.232:.31
   o(s*.142,up?.266:sitting?.173:.113,-.086,.094,up?.165:sitting?.173:.111,.17,patch&&s<0?ink:fur,.26)
   if(up)o(s*.132,.166,-.236,.06,.149,.061,fur,-.18)
   o(s*.134,.043,up?-.226:.018,.067,.045,.101,toe)
   o(s*.086,(up?.205:sitting?.219:.077),q-.056,.057,up?.193:sitting?.207:.069,up||sitting?.074:.169,fur,sitting?-.11:0)
   o(s*.088,.043,q+.037+(s<0&&low?.066:0),.061,.044,.089,toe)
  }
 }
 // Let a ring cross the whole tail, even where it curves out of sight.
 const path=up?[[0,b,-.382],[0,.401,-.55],[.066,.628,-.657],[.151,.767,-.68],[.212,.731,-.702]]:
  [[0,b*.76,sitting?-.303:-.392],[.162,.083,sitting?-.35:-.496],[.301,.051,-.248],
   [.306,.052,.005],[curl?.261:.394,.051,curl?.254:.127],[curl?.171:.493,.054,curl?.362:.104]]
 for(const a of path)a[0]*=tail
 const end=path.at(-1),tailColor=mask||patch?ink:fur
 body.tube(path,.047,(x,y,z,i)=>i>=34*9&&white?milk:stripe&&Math.floor(i/27)%2?ink:tailColor,36)
 o(...end,.046,.046,.046,white?milk:tailColor)
 if(belly)wrap(body,0,.166,-.087,.222,.16,.142,PI,cloth,1)
 else if(sitting)wrap(body,0,.375,.031,.227,.207,.183,-.95,cloth,tail)
 else wrap(body,0,b,-.04,w+.022,h+.021,.16,0,cloth,tail)
 body.finish()
 contact(root,0,.001,-.02,w*3.1,sitting?.84:1.11)
 head.position.set(curl?.071:0,height,belly?.343:sitting?.213:.287)
 head.rotation.set(-tilt,turn,belly?1.31:curl?.22:0,'YXZ')
 const face=model(head,moving),f=face.oval
 f(0,0,0,.193,.158,.163,(x,y,z)=>{
  if(patch){
   if(x<-.23+.24*y&&y>-.36)return ink
   if(x>.12+.19*y&&y>-.15)return light
  }
  if(mask&&y<.33&&z>.5)return ink
  if(white&&(y<-.31||abs(x)<.145-.19*y&&z>.65))return milk
  if(stripe&&((y>.33&&z>.2&&cos(23*x-1.4*abs(y))>.37)||(y<.02&&abs(x)>.64&&cos(y*25+z*4)>.4)))return ink
  return fur
 })
 for(const s of [-1,1]){
  const ear=mask||patch&&s<0?ink:patch?light:fur
  for(const inner of [false,true]){
   const g=new T.ConeGeometry(1,1,10),v=g.attributes.position
   for(let i=0;i<v.count;i++){
    const t=v.getY(i)+.5
    v.setXYZ(i,s*(.105+.055*t)+v.getX(i)*(inner?.05:.081),.077+t*(inner?.119:.161),
     (inner?.052:.004)+v.getZ(i)*(inner?.019:.064)-.027*t)
   }
   face.part(g,inner?0xc57968:ear)
  }
  if(sleep)face.tube([[.044*s,-.001,.158],[.083*s,-.012,.148],[.119*s,.005,.124]],.0054,black,8)
  else{
   f(.079*s,.013,.139,.038,.031,.014,black,0,s*.38)
   f(.079*s,.013,.142,.034,.027,.014,iris,0,s*.38)
   f(.082*s,.013,.15,.018,.026,.009,0x172026,0,s*.38)
   f(.085*s-.009,.025,.157,.007,.007,.006,0xffffea)
  }
  f(.034*s,-.049,.148,.053,.041,.042,mask?0x896c61:white?milk:light)
  for(let j=-1;j<=1;j++)face.tube([[s*.062,-.048,.183],[s*.137,-.043+j*.012,.187],[s*.235,-.05+j*.034,.164]],.0016,0xf0dfbc,7)
 }
 f(0,-.078,.136,.048,.028,.037,white?milk:light)
 f(0,-.03,.186,.023,.014,.013,mask?black:0xa65b50)
 face.finish()
 return {root,head}
}
