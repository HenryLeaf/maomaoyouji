import * as T from 'three'
import {metrics,body} from '../共同营造/世界.js'
const m=metrics.衔蝉城,pi=Math.PI
// x along the track, y up, z downhill across the street. All machinery in metres.
export const sections=[[-52,-18,74.68,18,27],[-43,-19,118.68,37,43]]
export function alignment([from,to,north,base,top]){
 const L=(to-from)*m,H=(top-base)*m,e=.65,g=.02,s=(H-g*e)/(L-e)
 // Level loading aprons flank rails with a small fall for empty return.
 const ease=x=>g*x+(s-g)*x*x/(2*e)
 const h=x=>x<=0?g*x:x<e?ease(x):x<L-e?s*x-(s-g)*e/2:x<L?H-ease(L-x):H+g*(x-L)
 const pose=x=>{
  const a=h(x-.205),b=h(x+.205),angle=Math.atan2(b-a,.41)
  return {x,y:(a+b)/2+.105/Math.cos(angle),angle}
 }
 return {L,H,s,h,pose,from,to,north,base,top}
}
const wood=0x814327,edge=0xcb8747,iron=0x323639,rope=0xf6cd81,stone=0x827c73
const v=(...p)=>new T.Vector3(...p)
export function buildIncline(scene,site,box,resident){
 const {L,H,h,pose,from,north,base}=alignment(site)
 const root=new T.Group()
 root.scale.setScalar(1/m);root.position.set(from,base,-north);scene.add(root)
 const group=(parent,x=0,y=0,z=0)=>{
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
 }
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,32),materials=new Map()
 function part(g,shape,c,x,y,z,w,b,d){
  if(!materials.has(c))materials.set(c,new T.MeshLambertMaterial({color:c}))
  const mesh=new T.Mesh(shape,materials.get(c))
  mesh.position.set(x,y,z);mesh.scale.set(w,b,d);mesh.castShadow=mesh.receiveShadow=true
  g.add(mesh);return mesh
 }
 const block=(g,c,...a)=>part(g,cube,c,...a)
 const drum=(g,c,x,y,z,r,b)=>part(g,cyl,c,x,y,z,r,b,r)
 function rod(g,c,a,b,r){
  const p=part(g,cyl,c,0,0,0,r,1,r)
  p.place=(u,w)=>{
   p.position.lerpVectors(u,w,.5);p.scale.y=u.distanceTo(w)
   p.quaternion.setFromUnitVectors(v(0,1,0),w.clone().sub(u).normalize())
  }
  p.place(a,b);return p
 }
 // Platforms and masonry also enter the city's walkable mesh index.
 const civil=(x,y,z,w,b,d,c)=>box(from+x/m,north-z/m,base+y/m,w/m,b/m,d/m,c)
 const track=.126
 for(const [a,b,y] of [[-2.5,0,0],[L,L+2.5,H],[L+2.5,L+4.45,H]]){
  civil((a+b)/2,(y-.33)/2,0,b-a,y+.27,1.88,stone)
  if(a>=L)civil((a+b)/2,y-.09,-1.04,b-a,.38,.24,stone)
  for(let i=0;i<10;i++){
   const x=a+(i+.5)*(b-a)/10,w=(b-a)/10-.004,c=i%2?0xa19682:0x968c7c
   if(x<=L+1.75){
    for(const sign of [-1,1])civil(x,y+.048,.57*sign,w,.156,.74,c)
    civil(x,h(x)-.052,0,w,.112,.4,wood)
   }else civil(x,y+.048,0,w,.156,1.88,c)
  }
 }
 const count=Math.ceil(L/.28)
 for(let j=0;j<count;j++){
  const x=L*(j+.5)/count,y=h(x)
  civil(x,(y-.201)/2,0,L/count+.003,y+.199,.74,j%2?0x726d64:stone)
  civil(x,(y-.1)/2,.624,L/count+.002,y+.30,.52,j%2?0xad9c80:0xa09278)
 }
 const path=group(root,0,track,0)
 // Short beams are spliced over sleepers. Ease both changes of grade.
 const n=Math.ceil((L+3.7)/.29)
 for(let j=0;j<=n;j++){
  const x=-2+(L+3.7)*j/n,y=h(x)
  const angle=Math.atan2(h(x+.02)-h(x-.02),.04)
  block(path,wood,x,y-.095,0,.08,.05,.36).rotation.z=angle
  if(x>0&&x<L)block(path,stone,x,y-.146,0,.31,.074,.42).rotation.z=angle
  if(j===n)break
  const u=x+(L+3.7)/n,b=h(u)
  for(const side of [-1,1]){
   const z=.147*side
   block(path,j%17?0x92532d:wood,(x+u)/2,(b+y)/2-.035,z,Math.hypot(u-x,b-y)+.002,.07,.06).rotation.z=Math.atan2(b-y,u-x)
   if(j%17===0)block(path,iron,x,y-.035,z+side*.031,.14,.045,.005).rotation.z=angle
  }
 }
 for(const x of [-2,L+1.68]){
  const y=h(x)
  for(const side of [-1,1])block(path,wood,x,y+.075,side*.147,.12,.15,.1)
  for(const side of [-1,1])block(path,edge,x,y+.138,side*.15,.12,.04,.2)
  const z=x<0?-.57:.62
  drum(path,wood,x,h(x<0?0:L)+.26,z,.033,.55)
  rod(path,edge,v(x-.14,y+.45,z),v(x+.14,y+.45,z),.045)
  block(path,iron,x,y+.45,z+.044,.17,.009,.006)
 }
 // A fixed sheave between the rails stays below the passing axle.
 const crest=L-.15
 rod(path,iron,v(crest,.021+H,-.047),v(crest,.021+H,.047),.034)
 for(const z of [-.051,.051])block(path,wood,crest,H-.019,z,.09,.107,.012)
 const upper=group(path,L,H,0),cx=2.22,cz=-.225,px=cx+.98
 // Drum and push shaft share an anchored overhead gear frame.
 for(const x of [1.31,4.14])for(const z of [-.82,.66]){
  block(upper,iron,x,.012,z,.19,.05,.19)
  block(upper,wood,x,.46,z,.085,.92,.085)
  for(const a of [-1,1])drum(upper,iron,x+.067*a,.043,z,.012,.048)
  rod(upper,wood,v(x,.62,z),v(x+(x<2?.16:-.16),.91,z),.032)
 }
 for(const z of [-.82,.66])block(upper,wood,2.725,.94,z,2.94,.09,.09)
 for(const x of [cx,px])block(upper,wood,x,.94,-.08,.085,.09,1.62)
 const spindle=group(upper,cx,0,cz),drive=group(upper,px,0,cz)
 for(const [g,r,N] of [[spindle,.84,72],[drive,.14,12]]){
  drum(g,wood,0,.49,0,.045,.98)
  drum(g,iron,0,.025,0,.093,.054)
  drum(g,wood,0,.804,0,r-.023,.069)
  for(let j=0;j<N;j++){
   const a=(j+(N===12?.5:0))*2*pi/N
   block(g,edge,r*Math.cos(a),.804,r*Math.sin(a),.048,.062,.031).rotation.y=-a
  }
 }
 drum(spindle,wood,0,.39,0,.225,.5)
 for(const y of [.14,.64])drum(spindle,iron,0,y,0,.24,.024)
 const capstan=group(upper,px,0,cz)
 for(let i=0;i<4;i++){
  const arm=group(capstan);arm.rotation.y=i*pi/2
  block(arm,wood,.32,.55*body.shoulder,0,.64,.04,.042)
  block(arm,edge,.57,.55*body.shoulder,0,.137,.054,.057)
 }
 // Brake hoop and spring-loaded shoe. The release pedal is outside the sweep.
 drum(spindle,iron,0,.44,0,.239,.085)
 drum(spindle,wood,0,.55,0,.248,.05)
 for(let j=0;j<12;j++){
  const a=j*pi/6
  block(spindle,iron,.259*Math.cos(a),.55,.259*Math.sin(a),.05,.052,.061).rotation.y=-a+.32
 }
 const pawl=group(upper,cx+.32,.55,.09)
 block(pawl,edge,-.154,0,-.025,.33,.036,.044).rotation.y=-.16
 drum(upper,iron,cx+.32,.285,.09,.024,.57)
 const hinge=v(.075,-.24,.225)
 const brake=group(upper,cx+hinge.x,.2,.25)
 const lever=group(brake,-hinge.x,-hinge.y,-hinge.z)
 rod(upper,iron,v(cx+.018,.2,.25),v(cx+.13,.2,.25),.024)
 block(lever,wood,0,0,0,.23,.08,.034)
 rod(lever,iron,v(0,0,0),v(.14,-.36,.45),.019)
 block(lever,edge,.14,-.36,.45,.21,.04,.14)
 block(upper,iron,cx+.075,.2,.25,.053,.4,.046)
 // The working line has 2½ turns. The tail exits on the opposite tangent.
 const wrap=[]
 for(let i=0;i<=120;i++){
  const a=i*pi/24
  wrap.push(v(cx+.225*Math.sin(a),.173+.047*i/120,cz+.225*Math.cos(a)))
 }
 part(upper,new T.TubeGeometry(new T.CatmullRomCurve3(wrap),120,.007,6),rope,0,0,0,1,1,1)
 rod(upper,rope,wrap.at(-1),v(1.62,.22,-.56),.007)
 drum(upper,wood,1.62,.075,-.56,.155,.15)
 for(let i=0;i<5;i++)drum(upper,edge,1.62,.032*i,-.56,.161,.012)
 const coil=drum(upper,rope,1.62,.15,-.56,.14,.04)
 const wagon=group(path),load=group(wagon),wheels=[]
 block(wagon,wood,0,.125,0,.6,.036,.30)
 for(const s of [-1,1]){
  rod(wagon,iron,v(.205*s,0,-.18),v(.205*s,0,.18),.019)
  for(const t of [-1,1]){
   const wheel=group(wagon,.205*s,0,.147*t)
   for(const [z,r,d,c] of [[0,.105,.03,iron],[0,.098,.033,wood],[.023*t,.03,.017,edge],[-.036*t,.115,.006,iron]]){
    drum(wheel,c,0,0,z,r,d).rotation.x=pi/2
   }
   block(wheel,edge,0,0,.017*t,.156,.012,.004)
   wheels.push(wheel)
   block(wagon,wood,s*.235,.124,t*.09,.038,.25,.04)
  }
  for(let i=0;i<4;i++){
   block(wagon,edge,0,.165+i*.051,s*.144,.6,.034,.012)
   block(wagon,wood,s*.294,.165+i*.051,0,.012,.034,.28)
  }
  rod(wagon,iron,v(.20,0,s*.09),v(.354,.038,0),.012)
  // Two 0.20 × 0.14 × 0.07 m flags on a hollow slatted cradle.
  block(load,wood,.10*s,.216,0,.037,.146,.2)
  block(load,0x80949c,.101*s,.324,0,.20,.07,.14)
  for(const t of [-1,1])rod(load,rope,v(.135*s,.11,.162*t),v(.135*s,.368,.07*t),.008)
  rod(load,rope,v(.135*s,.368,-.07),v(.135*s,.368,.07),.008)
 }
 part(wagon,new T.TorusGeometry(.023,.006,6,20),iron,.365,.038,0,1,1,1)
 const line=()=>rod(path,rope,v(),v(1,0,0),.007)
 const first=line(),last=line()
 const hookRing=group(wagon,.375,.038,0)
 part(hookRing,new T.TorusGeometry(.016,.004,6,16,1.65*pi),iron,.012,0,0,1,1,1).rotation.y=pi/2
 // A parked wheel bears on the wedge on its downhill side.
 const wedgeShape=new T.Shape()
 wedgeShape.moveTo(-.04,0);wedgeShape.lineTo(.04,0);wedgeShape.lineTo(-.04,.055)
 const wedgeMesh=new T.ExtrudeGeometry(wedgeShape,{depth:.044,bevelEnabled:false})
 const chocks=[-1,1].map(s=>part(path,wedgeMesh,0xc77330,0,0,s*.147-.022,1,1,1))
 const worker=resident(capstan,v(.54,0,-.18),{coat:'ginger',cloth:0x386870,pose:'stand',walking:true})
 worker.root.scale.multiplyScalar(m)
 worker.root.traverse(o=>o.layers.set(0))
 // A sliding dog disengages the push bars for a braked descent.
 const clutch=drum(drive,edge,0,.21,0,.07,.076)
 const keeper=resident(upper,v(cx+.14,0,.73),{coat:'smoke',cloth:0x84422d,pose:'sit',yaw:pi})
 keeper.root.scale.multiplyScalar(m)
 const start=-1.38,end=L+1.1
 function putCart(x){
  const {y,angle}=pose(x)
  wagon.position.set(x,y,0);wagon.rotation.z=angle
  const hook=v(.38,.038,0).applyAxisAngle(v(0,0,1),angle).add(wagon.position)
  const guide=v(crest,H+.063,0),take=v(L+cx,H+.173,0)
  const over=hook.x<crest&&hook.y+(take.y-hook.y)*(crest-hook.x)/(take.x-hook.x)<guide.y
  first.place(hook,over?guide:take)
  last.visible=over
  if(over)last.place(guide,take)
  return first.scale.y+(over?last.scale.y:0)
 }
 const finish=putCart(end),slack=putCart(start)
 function set(t,empty,held){
  const x=start+(end-start)*t,travel=slack-putCart(x)
  const angle=travel/.225
  spindle.rotation.y=angle;drive.rotation.y=-6*angle
  capstan.rotation.y=empty?-6*(slack-finish)/.225:drive.rotation.y
  clutch.position.y=empty?.29:.19
  worker.root.visible=!empty
  worker.stride(3.24*angle,held?0:1)
  load.visible=!empty
  coil.scale.y=.035+.12*t
  for(const wheel of wheels)wheel.rotation.z=-travel/.105
  pawl.rotation.y=empty&&!held?.52:held?0:.11*(1-(angle*6/pi)%1)
  brake.rotation.x=held?0:empty?.056:.085
  for(const wedge of chocks){
   wedge.visible=held&&(t===0||t===1)
   wedge.position.set(x-.278,h(x-.278),wedge.position.z)
  }
 }
 // Batch fixed pieces by material, keeping all translating assemblies separate.
 for(const frame of [path,upper,drive,spindle,capstan,...capstan.children.filter(o=>o.isGroup&&o!==worker.root)]){
  const groups=new Map()
  for(const mesh of frame.children){
   if(!mesh.isMesh||[clutch,first,last,coil,...chocks].includes(mesh))continue
   const key=mesh.geometry.uuid+mesh.material.uuid
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(mesh)
  }
  for(const list of groups.values()){
   if(list.length<2)continue
   const g=new T.InstancedMesh(list[0].geometry,list[0].material,list.length)
   list.forEach((mesh,i)=>{mesh.updateMatrix();g.setMatrixAt(i,mesh.matrix);frame.remove(mesh)})
   g.castShadow=g.receiveShadow=true
   frame.add(g)
  }
 }
 set(0,false,true)
 return {set,length:end-start}
}
