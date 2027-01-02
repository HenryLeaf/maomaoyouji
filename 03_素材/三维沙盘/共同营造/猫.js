import {body} from './世界.js'
// 一个身体工坊。由所在城市传入自己的 Three，实现离线构建与 Node 实测共用。
export function residents(T,mergeGeometries){
const H=body.shoulder
// Soft contact under the paws and the woven bases, also in diffuse night light.
const size=64, pixels=new Uint8Array(size*size*4)
for(let i=0;i<size*size;i++){
 const r=Math.hypot(i%size-31.5,Math.floor(i/size)-31.5)/32
 pixels.set([255,255,255,Math.round(203*Math.max(0,1-r*r)**2)],4*i)
}
const shadow=new T.DataTexture(pixels,size,size)
shadow.magFilter=T.LinearFilter
shadow.needsUpdate=true
const shadeMaterial=new T.MeshBasicMaterial({map:shadow,color:0x241711,transparent:true,depthWrite:false})
const plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
function contact(parent,x,y,z,w,d){
 const o=new T.Mesh(plane,shadeMaterial)
 o.position.set(x,y+.002,z)
 o.scale.set(w*2.5,1,d*2.5)
 parent.add(o)
}

// Coats in the scale model. Each recipe supplies ground, markings, eyes and
// white distribution. A single coordinate field spans hip, back and shoulder.
const cream=0xfff1d8, ink=0x20232b
const coats={
 grey:[0x938b83,0x393638,0xb6bf52,'stripe','bib'],
 ginger:[0xf09e46,0xb75422,0x9dba65,'stripe','chin'],
 honey:[0xf4b657,0xcf742c,0xb29b44,'stripe','chin'],
 peach:[0xe8a763,0xb25427,0x92ad6e,'stripe','bib'],
 socks:[0x424247,0x28272a,0xedbb54,'plain','feet'],
 tux:[0x353237,ink,0xd7b550,'plain','bib'],
 blue:[0x79838f,0x495462,0xe8ac4b,'plain','none'],
 snow:[0xfff6dd,0xd0aa87,0x66a6a2,'plain','none'],
 chestnut:[0x895036,0x57301f,0xe2bc61,'plain','chin'],
 brown:[0xab8963,0x493126,0xb7c37c,'stripe','feet'],
 patches:[cream,0x3b3834,0xb4c274,'calico','bib'],
 saddle:[cream,0x5e5553,0xb9c35f,'pinto','bib'],
 tortie:[0x473631,0xcb7836,0xd8b157,'tortie','chin']
}
const matte=new T.MeshLambertMaterial({vertexColors:true})
const bead=new T.MeshBasicMaterial({color:0xfff9df})
const sphere=new T.SphereGeometry(1,16,10)
const smooth=new T.SphereGeometry(1,36,24)
const mask=new T.SphereGeometry(1,48,32)
const {sin,cos,abs,max}=Math
const step=T.MathUtils.smoothstep
const V=T.Vector3
function catModel(parent,animals,{coat,pose='loaf',size=1,yaw=0,look=0,tilt=0,x,y,z,full=1,seed=0,overhang=false,coatlet,hat=false,articulated=false}){
 const [base,accent,iris,pattern,white]=coats[coat]
 const fur=new T.Color(base),dark=new T.Color(accent),milk=new T.Color(cream)
 const russet=new T.Color(0xd97731)
 const root=new T.Group()
 root.position.set(x,y,z);root.rotation.y=yaw;root.scale.set(.75*size,H/.345*size,.68*size)
 parent.add(root)
 const asleep=pose==='sleep',sitting=pose==='sit',up=pose==='stand',dip=pose==='dip'
 const bib=white==='bib',paws=bib||white==='feet'
 const shade=fur.clone().lerp(milk,.32)
 function colour(area,x,y,z){
  const face=area==='face',tail=area==='tail'
  const u=face?x/.108:x/.24, v=face?y/.096:(y-(up?.207:sitting?.14:.1))/.115
  let c=fur.clone()
  if(pattern==='stripe'){
   let wave=u*19+sin(v*4+seed)*.95+z*11+seed
   let strength=step(v,-.65,.44)
   if(face){
    // Twin peaks on the forehead, two short bars on each cheek.
    wave=abs(u)*22+2.4*sin(v*4)
    strength=step(v,.18+.22*abs(sin(u*8)),.57)
    if(v<.12&&abs(u)>.48){
     strength=step(abs(u),.48,.88)*step(v,-.56,-.18)
     wave=26*(v-.22*abs(u))
    }
   }
   if(tail){wave=64*x+14*z+seed;strength=1}
   c.lerp(dark,Math.min(1,strength*(.12+1.07*max(0,cos(wave))**1.7)))
   if(tail)c.lerp(dark,step(-x,.235,.285))
  }else if(pattern!=='plain'){
   const noise=sin(37*z+6*u)+cos(8*v+3*u)+sin(4*u+seed)
   const edge=face?v+.43*abs(u):v+.25
   const patch=step(edge+.24*noise,-.02,.14)
   const burn=sin(4*u+seed+17*z)+.37*sin(6*v+5*u)
   if(pattern==='tortie')c.lerp(dark,step(noise+.35*burn,.55,.87))
   else c.lerp(pattern==='calico'?dark.clone().lerp(russet,step(burn,-.1,.05)):dark,patch)
   if(tail)c.copy(dark).lerp(fur,step(-x,.23,.28))
  }
  if(face && bib){
   const stripe=.075-.43*v+.025*sin(8*v)
   c.lerp(milk,1-step(abs(u),stripe,stripe+.07))
  }else if(area==='body'&&bib){
   c.lerp(milk,step(x,.02,.078)*(1-step(v,-.13,.41)))
  }
  return c
 }
 // Bake static components together per moving part, not a draw call per toe.
 const parts=[]
 function add(g,x,y,z,w,h,d,col,rx=0,ry=0,rz=0){
  const part=g.clone().scale(w,h,d).rotateZ(rz).rotateX(rx).rotateY(ry).translate(x,y,z)
  const p=part.attributes.position,colors=new Float32Array(p.count*3)
  const solid=typeof col==='string'?null:new T.Color(col)
  for(let i=0;i<p.count;i++){
   const color=solid||colour(col,p.getX(i),p.getY(i),p.getZ(i))
   color.toArray(colors,3*i)
  }
  part.setAttribute('color',new T.BufferAttribute(colors,3))
  parts.push(part)
 }
 function finish(){
  const mesh=new T.Mesh(mergeGeometries(parts),matte)
  mesh.castShadow=mesh.receiveShadow=true
  root.add(mesh)
  parts.length=0
  return mesh
 }
 const ball=(x,y,z,w,h,d,col,tilt=0)=>add(sphere,x,y,z,w,h,d,col,0,0,tilt)
 function cord(points,r,col,segments=16){
  const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
  add(new T.TubeGeometry(path,segments,r,8,false),0,0,0,1,1,1,col)
 }
 const sock=paws?cream:base
 const paw=(a,b,d)=>{
  ball(a,b,d,.035,.024,.041,sock)
  for(let j=-1;j<2;j++)ball(a+j*.016,b-.005,d+.024,.013,.016,.018,sock)
 }
 contact(root,-.02,.001,0,up?.274:.257,.146*full)
 const wrists=[]
 if(up||sitting){
  if(up){
   add(smooth,-.019,.213,0,.217,.099,.094*full,'body')
   add(smooth,-.14,.192,0,.095,.115,.094*full,'body')
  }else{
   add(smooth,-.04,.156,0,.159,.158,.111*full,'body',0,0,.53)
   add(smooth,-.098,.096,.008,.124,.101,.128*full,'body')
  }
  const front=up?.135:.079
  add(smooth,front,up?.211:.197,0,.091,.134,.091,'body')
  for(const s of [-1,1]){
   if(up){
    ball(-.138,.143,s*.051,.056,.084,.042,base,-.32)
    ball(-.141,.074,s*.051,.028,.068,.028,base,.15)
    ball(-.127,.024,s*.051,.044,.024,.03,sock)
   }
   const a=front+s*.029
   ball(a,.119,s*.048,.034,.111,.03,base,-.07)
   ball(a+.005,.046,s*.048,.029,.044,.028,sock)
   ball(a+.02,.023,s*.048,.043,.024,.032,sock)
  }
 }else{
  add(smooth,-.057,.105,0,.191,.109,.123*full,'body')
  add(smooth,-.151,.095,.014,.099,.098,.113*full,'body')
  add(smooth,.078,.094,.02,.088,.097,.097,'body')
  ball(.106,asleep?.058:.087,.075,.061,asleep?.048:.074,.058,bib?milk:shade)
  for(const a of [-1,1]){
   if(dip&&a===1){
    ball(.135,.093,.083,.04,.053,.045,base)
    cord([[.135,.085,.082],[.147,.043,.124],[.153,.024,.18],[.155,-.078,.231]],.026,sock)
    ball(.155,-.083,.232,.031,.027,.037,sock)
   }else{
    if(!articulated){
     ball(.094+a*.047,.041,.091,.039,.035,.064,sock)
     paw(.104+a*.048,.024,.133)
    }else{
     // 一条连贯的前臂。沿肘到掌骨渐收，趾尖只在末端露出。
     const trunk=parts.splice(0)
     const arm=new T.SphereGeometry(1,24,20)
     const p=arm.attributes.position
     for(let i=0;i<p.count;i++){
      const t=(1-p.getY(i))*.5,x=p.getX(i),z=p.getZ(i)
      p.setXYZ(i,.096+a*.044+x*(.045-.016*t)+a*.005*t,
       .027+.058*(1-t)**1.8+z*(.023+.028*(1-t)**2),
       .008+.161*t)
     }
     arm.computeVertexNormals()
     add(arm,0,0,0,1,1,1,sock)
     for(let j=-1;j<=1;j++)ball(.096+a*.048+j*.013,.021,.149-.003*Math.abs(j),.012,.014,.019,sock)
     const wrist=finish()
     wrist.position.set(.094+a*.047,.06,.065)
     wrist.geometry.translate(-wrist.position.x,-wrist.position.y,-wrist.position.z)
     wrists.push(wrist)
     parts.push(...trunk)
    }
   }
  }
 }
 if(coatlet){
  // Drape the cloth over the back; leave the paws, belly and tail free.
  const rows=16,cols=18,points=[],indices=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const t=i/cols,v=j/rows*2-1,a=v*1.94
   const span=(up?.109:.128)*(1.02+.026*sin(t*21))
   let x=up?.099-.271*t:.075-.29*t
   let y=up?.218:.216-.102*t
   x-=.035*abs(v)*t
   y+=(up?.112:.135)*cos(a)+.026*(1-t)**4-.027*t*abs(v)
   if(sitting)y+=.012*(1-t)
   points.push(x,y,span*sin(a)+.006*sin(v*16)*t)
   const k=points.length/3-1
   if(i&&j)indices.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1)
  }
  const cloth=new T.BufferGeometry()
  cloth.setAttribute('position',new T.Float32BufferAttribute(points,3))
  cloth.setIndex(indices);cloth.computeVertexNormals()
  const cape=new T.Mesh(cloth,new T.MeshLambertMaterial({color:coatlet,side:T.DoubleSide}))
  cape.castShadow=cape.receiveShadow=true
  root.add(cape)
  for(const i of [0,2,cols]){
   const line=[]
   for(let j=0;j<=rows;j++){
    const k=(j*(cols+1)+i)*3
    line.push(points.slice(k,k+3))
   }
   cord(line,i===2?.004:.0024,i===2?0x41261d:0xb49363)
  }
 }
 const body=finish()
 const path=overhang?[[0,0,0],[-.084,-.018,0],[-.118,-.146,.009],[-.151,-.281,.014],[-.196,-.32+.035*sin(seed*7),.023]]:
  up?[[0,0,0],[-.107,-.028,.011],[-.218,-.109,.054],[-.321,-.096,.077],[-.351,-.035,.086]]:
  [[0,0,0],[-.091,-.024,.073],[-.013,-.043,.186],[.126,-.044,.196]]
 cord(path,up?.025:.028,'tail',40)
 ball(...path.at(-1),.027,.027,.027,pattern==='stripe'||pattern==='calico'?dark:fur)
 const tail=finish()
 if(overhang){
  // 尾根守在檐口。用同一条管线的截面，分别做出挑起和沿身体收拢的两段姿态。
  const poses=[
   [[0,0,0],[-.093,.04,0],[-.194,.103,.04],[-.277,.091,.087],[-.317,.044,.17]],
   [[0,0,0],[-.06,.041,.073],[-.042,.029,.168],[.056,.001,.212],[.164,-.012,.194]]
  ]
  const g=tail.geometry
  for(const k of ['position','normal'])g.morphAttributes[k]=[]
  for(const points of poses){
   cord(points,.028,'tail',40)
   ball(...points.at(-1),.027,.027,.027,fur)
   const pose=mergeGeometries(parts)
   for(const k of ['position','normal'])g.morphAttributes[k].push(pose.attributes[k])
   parts.length=0
  }
  tail.updateMorphTargets()
 }
 if(up)tail.position.set(-.158,.238,0)
 else tail.position.set(-.165,.072,-.049)
 add(mask,0,0,0,.108,.095,.094,'face')
 const muzzle=white==='none'?shade:milk
 ball(0,-.041,.052,.072,.043,.045,muzzle)
 for(const a of [-1,1]){
  const ear=pattern==='calico'||pattern==='pinto'?a===1&&pattern==='calico'?russet:dark:fur
  add(new T.ConeGeometry(1,1,5),.068*a,.077,-.006,.048,.107,.043,ear,0,0,-a*.31)
  add(new T.ConeGeometry(1,1,5),.068*a,.078,.009,.033,.082,.034,0xd78f78,0,0,-a*.31)
  if(articulated){
   // 眼睑另做，随同一颗头转动。
  }else if(asleep){
   cord([[a*.023,.005,.094],[a*.041,.001,.089],[a*.061,.006,.078]],.0026,ink,6)
  }else{
   ball(.044*a,.007,.083,.019,.018,.012,0x49382a)
   ball(.044*a,.006,.087,.017,.017,.011,iris)
   ball(.043*a,.008,.09,.011,.016,.009,0x142028)
  }
  ball(a*.02,-.027,.09,.031,.022,.021,muzzle)
  for(let i=0;i<3;i++)cord([[a*.032,-.028,.104],[a*.071,-.017-i*.011,.11],[a*(.127-i*.005),-.017-i*.022,.107]],.00077,cream,6)
 }
 ball(0,-.016,.11,.011,.007,.006,0xbf695f)
 if(hat){
  add(new T.ConeGeometry(1,1,36),0,.124,0,.183,.085,.183,0xaa8151)
  add(new T.TorusGeometry(.18,.005,5,36),0,.082,0,1,1,1,0x745232,Math.PI/2)
  for(let i=0;i<21;i++)cord([[0,.166,0],[.09*sin(i*.3),.126,.09*cos(i*.3)],[.18*sin(i*.3),.083,.18*cos(i*.3)]],.0019,0x735737,3)
 }
 const head=finish()
 let lids
 if(articulated){
  const eyes=new T.Group();head.add(eyes)
  const line=new T.Group();head.add(line)
  for(const a of [-1,1]){
   ball(.044*a,.007,.083,.019,.018,.012,0x49382a)
   ball(.044*a,.006,.087,.017,.017,.011,iris)
   ball(.043*a,.008,.09,.011,.016,.009,0x142028)
   const open=finish();eyes.add(open)
   const glint=new T.Mesh(sphere,bead)
   glint.scale.setScalar(.004);glint.position.set(.043*a-.005,.015,.099);eyes.add(glint)
   cord([[a*.023,.005,.094],[a*.041,.001,.089],[a*.061,.006,.078]],.0026,ink,6)
   line.add(finish())
  }
  lids=value=>{
   eyes.scale.y=Math.max(.01,value)
   eyes.visible=value>.13
   line.visible=!eyes.visible
  }
  lids(asleep?0:1)
 }else if(!asleep)for(const a of [-1,1]){
  const glint=new T.Mesh(sphere,bead)
  glint.scale.setScalar(.004)
  glint.position.set(.043*a-.005,.015,.099)
  head.add(glint)
 }
 head.position.set(up?.182:.111,up?.341:sitting?.301:asleep?.117:dip?.178:.207,dip?.067:up||sitting?0:.028)
 head.scale.set(.74,.91,.9)
 head.rotation.set(tilt,look,0,'YXZ')
 animals.push({root,body,head,tail,wrists,lids,up,asleep,look,tilt,coat,overhang})
 return root
}

function touchCat(animals,ray){
 const hit=ray.intersectObjects(animals.filter(a=>a.root.visible).map(a=>a.root)).find(h=>h.object.material!==bead&&!h.object.material.transparent)
 if(!hit || hit.distance>8)return
 const a=animals.find(a=>a.root===hit.object.parent || a.head===hit.object.parent)
 if(a)return watch(a,ray.ray.origin)
}

// Look towards a tap or a moving toy. A sleeping cat only flicks its tail.
function watch(a,point,dip=0){
 const {root,head,tail,asleep,look,tilt,up}=a
 const p=root.worldToLocal(point.clone()).sub(head.position)
 const delta=Math.atan2(p.x,p.z)-look
 const angle=T.MathUtils.clamp(Math.atan2(sin(delta),cos(delta)),-1,1)
 const nod=T.MathUtils.clamp(-Math.atan2(p.y,Math.hypot(p.x,p.z))-tilt,-.32,.39)
 const base=head.position.clone()
 return t=>{
  const u=T.MathUtils.clamp(t/2.15,0,1)
  const f=step(u,0,.16)*(1-step(u,.64,1))
  if(!asleep){
   const reach=dip*f*(.55-.45*cos(5*Math.PI*u))
   head.rotation.set(tilt+nod*f,look+angle*f,.16*f*cos(7*u),'YXZ')
   head.position.set(base.x,base.y-reach,base.z+reach*.7)
  }
  tail.rotation.y=(up?.58:.11)*sin(4*Math.PI*u)*sin(Math.PI*u)
  return u<1
 }
}

return {catModel,contact,touchCat,watch}
}
