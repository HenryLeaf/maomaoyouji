import * as T from 'three'
import {contact} from './residents.js'
const {sin,cos,PI}=Math

// The same frame, drum, cord and sled can be seen from either side of the stall.
export function smallWinch(scene,{point,box,post,beam,ring,lamp,ball,cat}){
 const oak=0x84482b,edge=0xe7b365,cord=0xffdc8b
 const floor=27,top=floor+.57,y=87.63
 for(let i=0;i<8;i++)box(8.28,87.58+.12*i,top-.04,1.12,.08,.118,i%3?0xaf6c38:0xbd7944)
 for(const x of [7.8,8.76])for(const v of [87.64,88.36]){
  box(x,v,27.245,.079,.49,.082,oak)
  box(x,v,27.041,.095,.082,.097,0x603b27)
 }
 box(8.28,87.582,top-.086,1.08,.042,.053,oak)
 contact(scene,8.28,floor,-88,1.93,1.5)
 // The cat under the table has a clear view between the apron and the near leg.
 const watcher=cat(8.24,87.76,floor,'tux',0x397a7a,'watch',.85,-.94,0,1,true)
 const tabby=cat(8.494,88.038,top,'ginger',0x386171,'sit',.79,-1.12,-.12,-1,true)
 cat(6.9,88.29,floor,'calico',0x9f4440,'sit',.86,.45,.24)
 const run=1.12,rise=.53,angle=Math.atan2(rise,run),length=Math.hypot(run,rise)
 const origin=point(6.6,y,top-rise)
 const along=new T.Vector3(cos(angle),sin(angle),0),normal=new T.Vector3(-sin(angle),cos(angle),0)
 box(7.169,y,27.286,length,.044,.367,0xb07240,0,0,angle)
 for(const sign of [-1,1])box(7.16,y+.174*sign,27.315,length,.054,.029,edge,0,0,angle)
 for(const f of [.26,.72]){
  const h=.022+rise*f
  box(6.6+run*f,y,floor+h/2,.04,h,.24,oak)
 }
 const drum=origin.clone().addScaledVector(along,length+.25).addScaledVector(normal,.051)
 for(const v of [y+.092,y-.092])post(drum.x,v,top,.021,drum.y-top,oak)
 const moving=new T.Group()
 scene.add(moving)
 function piece(parent,g,c,x=0,y=0,z=0){
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({color:c}))
  mesh.position.set(x,y,z);mesh.layers.set(1);mesh.receiveShadow=true
  parent.add(mesh)
  return mesh
 }
 const wheel=new T.Group(),sled=new T.Group()
 moving.add(wheel,sled);wheel.position.copy(drum)
 const rim=(obj,r,d,c,h)=>piece(obj,new T.TorusGeometry(r,d,7,36),c,0,0,h)
 piece(wheel,new T.CylinderGeometry(.06,.06,.248,24),oak).rotation.x=PI/2
 for(let i=-4;i<=4;i++)rim(wheel,.061,.008,cord,i*.016)
 for(let i=0;i<4;i++)piece(wheel,new T.BoxGeometry(.36,.014,.025),edge,0,0,.15).rotation.z=i*PI/4
 rim(wheel,.18,.019,oak,.15);rim(wheel,.18,.007,edge,.169)
 piece(wheel,new T.CylinderGeometry(.036,.036,.058,14),0x9d3526,0,0,.16).rotation.x=PI/2
 piece(wheel,new T.SphereGeometry(.024,12,8),0xa34728,.157,0,.18)
 sled.rotation.z=angle
 piece(sled,new T.BoxGeometry(.35,.021,.3),oak,0,.012)
 for(let i=0;i<5;i++){
  const hoop=rim(sled,.119+i*.006,.012,i%2?0xb9773c:edge,0)
  hoop.rotation.x=PI/2;hoop.position.y=.025+i*.019;hoop.scale.x=1.19
 }
 for(let i=0;i<12;i++){
  const a=i*PI/6
  piece(sled,new T.BoxGeometry(.011,.099,.011),cord,.156*cos(a),.062,.131*sin(a))
 }
 // One dried fish lies in the wicker tray, with the tail toward the foot of the groove.
 const oval=(x,h,z,w,b,d,c)=>{
  const m=piece(sled,new T.SphereGeometry(1,20,12),c,x,h,z)
  m.scale.set(w,b,d);return m
 }
 oval(.021,.117,0,.142,.052,.047,0xe69836)
 for(const s of [-1,1]){
  oval(-.126,.122+s*.022,0,.057,.019,.014,0xb55c22).rotation.z=-s*.51
  oval(.102,.126,s*.038,.009,.009,.006,0x352a24)
 }
 const thread=piece(moving,new T.CylinderGeometry(.006,.006,1,8),cord)
 thread.rotation.z=angle-PI/2
 const shadow=contact(moving,0,0,0,.59,.42)
 shadow.layers.set(1)
 function set(t){
  const d=.187+t*(length-.187)
  sled.position.copy(origin).addScaledVector(along,d)
  shadow.position.set(sled.position.x,27.006,-y)
  shadow.scale.x=.68+.27*t
  wheel.rotation.z=-d/.068
  const start=d+.142,end=length+.25
  thread.scale.y=end-start
  thread.position.copy(origin).addScaledVector(along,(start+end)/2).addScaledVector(normal,.119)
  watcher.head.rotation.y=-.42+.31*t
  watcher.head.rotation.x=.08-.62*t
  tabby.head.rotation.y=-.23+.44*t
  tabby.head.rotation.x=.43+.11*t
 }
 set(0)
 // A jointed counter, slatted shutters and spools at the back of the court.
 for(let i=-3;i<=3;i++){
  const x=7.9+i*.74
  box(x,89.91,27.36,.73,.72,.6,i%2?oak:0x714530)
  box(x,89.89,27.73,.74,.068,.76,0xca8d51)
  for(let j=0;j<6;j++)box(x-.29+.116*j,90.09,28.55,.055,1.61,.057,0x673c28)
  const h=.14+(i*i%5)*.054
  post(x,89.84,27.76,.122,h,oak)
  for(let j=0;j<6;j++)ring(x,89.84,27.8+j*.023,.143,j%2?edge:0xbc8046)
  box(x,89.77,29.374,.731,.48,.048,i%2?0x39706c:0x28585c)
  box(x,89.74,29.19,.731,.024,.042,edge)
 }
 for(const x of [5.4,10.4]){
  post(x,89.56,floor,.085,2.6,oak)
  lamp(x,89.35,28.89,.178)
  beam([x,89.35,29.09],[x,89.35,29.59],.017,oak)
 }
 box(7.9,89.8,29.6,5.44,.115,1.55,0x324750,0,.12)
 for(let j=0;j<3;j++){
  const x=8.88+j*.25
  post(x,88.51,27,.104,.19,oak)
  for(let k=0;k<=4;k++)ring(x,88.51,27.03+k*.036,.106,edge)
  ball(x,88.51,27.2,.055,.032,.055,0xb38a5a)
 }
 // Tapping between the spokes should also turn the winch on a small screen.
 const dial=new T.Mesh(new T.CircleGeometry(.209,28),new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}))
 dial.position.z=.15;dial.layers.set(1)
 wheel.add(dial)
 return {set,targets:[wheel,sled]}
}

// Sew the repair on the reverse. The patch and border use the fabric's UVs
// and turn with every fold. No independent floating ornament.
function fabric(back){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=384
 const g=canvas.getContext('2d')
 g.fillStyle=back?'#267573':'#197778';g.fillRect(0,0,512,384)
 g.strokeStyle='#dbbd85';g.lineWidth=4
 g.strokeRect(11,10,490,364)
 g.lineWidth=1;g.strokeRect(19,18,474,348)
 g.fillStyle='#ffeac3'
 function dot(x,y,w,h,a=0){
  g.beginPath();g.ellipse(x,y,w,h,a,0,2*PI);g.fill()
 }
 if(back){
  dot(282,228,106,48,-.04)
  dot(165,207,48,15,.53);dot(165,254,48,15,-.58)
  g.fillStyle='#243e41';dot(350,219,6,6)
  g.setLineDash([6,6]);g.beginPath();g.ellipse(282,228,100,42,-.04,0,2*PI);g.strokeStyle='#996e44';g.lineWidth=2;g.stroke()
 }else{
  dot(256,221,47,35)
  for(let i=-1.5;i<=1.5;i++)dot(256+i*31,156+i*i*11,13,20,i*.36)
 }
 g.fillStyle='#eddab520'
 for(let i=0;i<512;i+=5)g.fillRect(i,0,1,384)
 for(let i=0;i<384;i+=3)g.fillRect(0,i,512,1)
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace
 return tex
}

export function windStreet(scene,{point,box,post,beam,lamp,cat}){
 const face=fabric(false),fish=fabric(true)
 const front=new T.MeshLambertMaterial({map:face})
 const rear=new T.MeshLambertMaterial({map:face,side:T.BackSide})
 const patch=new T.MeshLambertMaterial({map:fish,side:T.BackSide})
 const flags=[]
 for(let i=0;i<9;i++){
  const x=-12-i*3.04,y=110.4
  post(x-1,y,37,.061,2.96)
  box(x,y,39.9,2.3,.076,.078,0x79462c)
  beam([x-1,y+.047,39.34],[x-.45,y+.162,39.9],.042,0x593a28)
  const g=new T.PlaneGeometry(1,1,32,24)
  const mesh=new T.Mesh(g,front)
  const lining=new T.Mesh(g,i?rear:patch)
  mesh.position.copy(point(x,y,39.88))
  mesh.add(lining)
  for(const m of [mesh,lining]){m.layers.set(1);m.receiveShadow=true}
  scene.add(mesh)
  flags.push(mesh)
 }
 const cats=[]
 // A low stone seat across the lane, out of the path to the stairs.
 for(let i=0;i<4;i++)box(-16.3+i*.89,106.47,37.32,.886,.64,.94,i%2?0x818780:0x92907c)
 for(const [x,fur,c,yaw,s] of [[-15.68,'ginger',0x407978,3.55,.91],[-14.83,'smoke',0xcf8150,2.88,.76]]){
  cats.push(cat(x,106.52,37.64,fur,c,'sit',s,yaw,0,1,true))
 }
 // Bamboo blinds and cups beside the corner flag.
 for(let i=0;i<25;i++)box(-15.18,111.11,37.06+i*.07,1.14,.064,.055,i%3?0xba834c:0x976038)
 for(const x of [-15.58,-14.78])box(x,111.06,37.9,.029,1.77,.022,0x4d3524)
 for(let j=-1;j<=1;j++){
  const x=-12.01+j*1.36
  for(let k=-2;k<=2;k++)box(x+k*.182,111.27,38.18,.034,1.24,.059,0x643c2b)
  for(let k=-2;k<=2;k++)box(x,111.26,38.18+k*.228,.88,.029,.043,0x643c2b)
 }
 box(-12,111,37.44,3.85,.107,.51,0xa7673a)
 for(const s of [-1,1]){
  post(-12+s*1.6,111,37,.084,.43)
  post(-12+s*.26,110.95,37.5,.116,.103,0x316368)
  post(-12+s*.26,110.95,37.6,.109,.012,0xe2ca8b)
 }
 for(const x of [-16.86,-19.8]){
  post(x,111.58,37,.08,2.76)
  box(x,111.1,39.75,.11,.111,1.18,0x643e31)
  lamp(x,110.66,39.34,.24)
 }
 function set(t,reverse=false,choice=0){
  flags.forEach(({geometry:g},i)=>{
   const p=g.attributes.position,uv=g.attributes.uv
   const q=t-.35-(reverse?i:Math.max(0,3-i))*.49
   const breeze=q>0&&q<1.36?sin(PI*q/1.36)**2:0
   const flip=!i&&t>3.28&&t<6.45?Math.min(1,1.65*sin(PI*(t-3.28)/3.17)**2):0
   for(let k=0;k<p.count;k++){
    const u=uv.getX(k),v=1-uv.getY(k)
    const a=7*u+2*i+2*v-(t*6)*breeze
    const theta=.03+.12*sin(a)+breeze*(.97+.21*sin(a))+flip*(2.94-.26*v+.06*sin(a))
    const drop=v*(1.32+.035*cos(11*u))
    p.setXYZ(k,(u-.5)*1.76+v*(.05*sin(a)+.32*breeze*(reverse?-1:1)),-drop*cos(theta),drop*sin(theta))
   }
   g.computeVertexNormals();p.needsUpdate=true;g.boundingSphere=null
  })
  cats.forEach(({head},i)=>{
   const look=Math.min(2,Math.max(0,(t-.5)*1.42))
   const x=t>3?0:t<.55?(i?choice:1):reverse?look:2-look
   head.rotation.y=.25*(i?1:-1)+.58*(x-1)
   head.rotation.x=-.26-(t>3.28&&t<6.45?.39*sin((t-3.28)*PI/3.17)**2:0)
  })
 }
 set(0)
 return {set,targets:flags.slice(0,3)}
}
