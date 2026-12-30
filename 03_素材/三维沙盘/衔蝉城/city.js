import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {places} from './places.js'
const $=s=>document.querySelector(s), V=T.Vector3
const scene=new T.Scene(), cam=new T.PerspectiveCamera(43,1,.045,1650)
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.BasicShadowMap
renderer.shadowMap.autoUpdate=false
document.body.prepend(renderer.domElement)
const control=new OrbitControls(cam,renderer.domElement)
control.maxPolarAngle=1.534
control.minDistance=.49;control.maxDistance=680
const sun=new T.DirectionalLight(0xffe2ad,2.65),sky=new T.HemisphereLight(0xe0f5ff,0xa48b78,1.58)
scene.add(sky,sun,sun.target)
sun.castShadow=true
sun.shadow.mapSize.setScalar(1536)
sun.shadow.normalBias=.024
sun.shadow.bias=-.00022
const {sin,cos,abs,PI,max,min,hypot}=Math
let seed=365
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const clamp=t=>max(0,min(1,t))
const deck=[2,4,10,18,27,37,48,60,74,91,106,113]
function H(y){
 const j=max(0,min(10,Math.floor(y/22)))
 return deck[j]+clamp((y-j*22-6)/10)*(deck[j+1]-deck[j])
}
function point(x,y,h){return new V(x,h,-y)}
const wood=0x754533,red=0x993d2d,cream=0xf0d5a8,gold=0xe3a049,slate=0x334952,green=0x267572,rock=0x8a8981
// Shear the terraced banks along the contour. Apply the same displacement
// in the depth pass and to labels and cameras. The central flight stays straight.
function bend(x,y){
 const u=max(0,abs(x)-30)
 return (8*sin(u*.058+y*.019)+u*.17*sin(y*.023+Math.sign(x)*1.7)+u*.07)*clamp(u/29)
}
function warp(shader){
 shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>', `
 #include <begin_vertex>
 vec3 q=(instanceMatrix*vec4(position,1.)).xyz;
 float u=max(0.,abs(q.x)-30.);
 float delta=(8.*sin(u*.058-q.z*.019)+u*.17*sin(-q.z*.023+sign(q.x)*1.7)+u*.07)*clamp(u/29.,0.,1.);
 transformed-=inverse(mat3(instanceMatrix))*vec3(0.,0.,delta);
 `)
}
const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
depth.onBeforeCompile=warp
const basic=new T.MeshLambertMaterial({flatShading:true,side:T.DoubleSide})
const lit=new T.MeshBasicMaterial({color:0xffcd73})
lit.onBeforeCompile=basic.onBeforeCompile=warp
const shapes={box:new T.BoxGeometry(),wide:new T.BoxGeometry(1,1,1,80,1,6),round:new T.CylinderGeometry(1,1,1,16),lamp:new T.SphereGeometry(1,7,5),ball:new T.SphereGeometry(1,14,10),leaf:new T.IcosahedronGeometry(1,0),ear:new T.ConeGeometry(1,1,6),ring:new T.TorusGeometry(1,.042,6,28)}
function geo(v){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();return g
}
// A concave tiled roof with rising hips and projecting corners.
const roof=[]
for(let side of [-1,1]){
 function vertex(i,j){
  const t=j/4,u=i/5
  return [u*(.68+t*.32),.86*(1-t)**1.75+.29*t*Math.abs(u)**5,side*t]
 }
 for(let i=-5;i<5;i++)for(let j=0;j<4;j++)
 roof.push(...vertex(i,j),...vertex(i+1,j),...vertex(i+1,j+1),...vertex(i,j),...vertex(i+1,j+1),...vertex(i,j+1))
}
shapes.roof=geo(roof)
const groups=new Map(),dummy=new T.Object3D()
let reservedCourt=false
function put(k,x,y,h,w,b,d,c,ry=0,rx=0,rz=0){
 if(reservedCourt)return
 if(k==="box"&&w>18)k="wide"
 dummy.position.set(x,h,-y);dummy.scale.set(w,b,d);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.updateMatrix()
 if(!groups.has(k))groups.set(k,[])
 groups.get(k).push([dummy.matrix.clone(),new T.Color(c)])
}
const box=(...a)=>put('box',...a), ball=(...a)=>put('ball',...a)
function post(x,y,z,r,h,c=wood){put('round',x,y,z+h/2,r,h,r,c)}
function ring(x,y,z,r,c,rx=PI/2){put('ring',x,y,z,r,r,r,c,0,rx)}
function beam(a,b,w,c,d=w){
 if(reservedCourt)return
 const u=point(...a),v=point(...b),m=u.clone().lerp(v,.5)
 dummy.position.copy(m);dummy.scale.set(w,d,u.distanceTo(v))
 dummy.quaternion.setFromUnitVectors(new V(0,0,1),v.sub(u).normalize());dummy.updateMatrix()
 groups.get('box').push([dummy.matrix.clone(),new T.Color(c)])
}
function lamp(x,y,h,r=.18){
 put('lamp',x,y,h,r,r*1.26,r,0xffffff)
 for(const s of [-1,1])post(x,y,h+s*r*1.18,.64*r,.19*r,red)
}
function tree(x,y,h,r){
 post(x,y,h,.15*r,2.14*r)
 for(let j=0;j<3;j++){
  let a=j*2.4
  put('leaf',x+r*cos(a)*.69,y+r*sin(a)*.69,h+r*(1.75+j*.21),r*1.09,r*.94,r,[0x456b52,0x75904b,0x2d6256,0x95a35b,0x496f49][j],a)
 }
}
function house(x,y,h,w,d,n,pal=false){
 const floor=pal?4.7:2.38, cap=pal?0xb77c36:[slate,0x435862,0x506468,0x394650][Math.floor(rand()*4)]
 const wall=pal?red:[0xe1c59e,0xb98059,0xd5bf9f,0xf1deb6,0xa26248][Math.floor(rand()*5)]
 box(x,y,h-.38,w+.35,.87,d+.35,0x908779)
 for(let j=0;j<n;j++){
  const z=h+j*floor,k=pal?1-j*.12:1,W=w*k,D=d*k
  box(x,y,z+floor*.47,W,floor*.96,D,wall)
  for(let a of [-1,1]){
   const f=y+a*(D/2+.05)
   box(x,f,z+floor*.48,W*.89,floor*.49,.12,0x382f29)
   for(let i=-2;i<=2;i++){
    box(x+i*W*.212,f+a*.09,z+floor*.48,.115*k,floor,.14,pal?0x932e20:wood)
    if(i<2)box(x+(i+.5)*W*.212,f+a*.074,z+floor*.51,W*.133,floor*.34,.047,rand()<.47?0xe0a457:0x70574a)
   }
   box(x,f,z+floor*.91,W+.4,.2,.88,wood)
   if(j===0&&a<0)lamp(x+W*.36,f-.32,z+floor*.69,pal?.43:.19)
  }
  if(j===n-1||pal){
   const wh=W*.63,dh=D*.65,rise=pal?3.9:1.42
   put('roof',x,y,z+floor,wh,rise,dh,cap)
   box(x,y,z+floor+rise*.87,wh*1.47,.18,.22,pal?gold:slate)
   for(let a of [-1,1])for(let b of [-1,1])
    beam([x+a*wh*.65,y,z+floor+rise*.86],[x+a*wh,y+b*dh,z+floor+rise*.29],pal?.16:.08,pal?gold:0x758081)
  }else box(x,y,z+floor,W+.62,.18,D+.79,slate)
 }
}
// Water and two ranks of irregular distant hills.
const waterMat=new T.MeshPhongMaterial({color:0x3c8386,shininess:43})
const water=new T.Mesh(new T.PlaneGeometry(1500,1100),waterMat)
water.rotation.x=-PI/2;water.receiveShadow=true;scene.add(water)
for(let layer=0;layer<2;layer++){
 const v=[]
 function p(i,j){
  const x=i*9,y=246+layer*110+j*22
  const ridge=128+layer*35+33*sin(x*.024+layer)+13*sin(x*.067)+6*cos(i*37)
  return [x,ridge*Math.sin(j*PI/10)-4,-y]
 }
 for(let i=-68;i<68;i++)for(let j=0;j<10;j++)v.push(...p(i,j),...p(i+1,j),...p(i,j+1),...p(i+1,j),...p(i+1,j+1),...p(i,j+1))
 scene.add(new T.Mesh(geo(v),new T.MeshLambertMaterial({color:layer?0x829e9f:0x547679,flatShading:true,side:T.DoubleSide})))
}
for(let i=0;i<470;i++)box(rand()*600-300,-rand()*205-6,.018,rand()*4+.12,.014,rand()*.16+.024,rand()<.68?0x6ba4a3:0xa4bfaa)
for(let i=0;i<11;i++){
 let y=i*22,z=deck[i],width=188-5*i
 box(0,y+5,z/2-.18,width*2,z+.36,22,i%2?0xa69d84:0xaba389)
 box(0,y,z-.09,width*2,.14,12,0xc1b49a)
 if(i<10){
  const dh=deck[i+1]-z
  for(let s of [-1,1]){
   // Terrace cut at the straight stair. The upper deck starts at y+16.
   const left=s===1?3:-width,right=s===1?width:-3
   // Rock faces rise along the sides, leaving openings for each short rail.
   const slot=i===3?-6:i===5?-17:null
   for(let [a,b] of s>0&&i>=1&&i<=5?[[left,5],[76,right]]:slot>left&&slot<right?(i===3?[[left,slot-3]]:[[left,slot-2],[slot+2,right]]):[[left,right]]){
    box((a+b)/2,y+12,z+dh/2-.05,b-a,dh-.1,8,0x817f72)
    box((a+b)/2,y+12,z+dh-.09,b-a,.18,8,0xb0a994)
   }
  }
  for(let side of [-1,1])for(let j=0;j<10;j++){
   const x=side*(85+j*8)
   if(abs(x)>width-4)continue
   if(j%3===i%3)tree(x,y+12,z+dh,1.8)
   else house(x,y+12,z+dh,5.75,4.1,1+Math.floor(rand()*2))
  }
  const steps=Math.ceil(dh/.173)
  for(let j=0;j<steps;j++){
   const dy=10/steps,b=dh*(j+1)/steps
   box(0,y+6+(j+.5)*dy,z+b/2,6,b,dy+.008,j%2?0xafa998:0x9a988c)
  }
 }
 for(let s of [-1,1])for(let j=0;j<15;j++){
  const x=s*(width+9+rand()*52),h=z*(.64+rand()*.36)+2
  put('leaf',x,y+8,h*.36,24+rand()*27,h*.68,15+rand()*19,j%3?0x456955:0x607858,rand())
 }
}
// Switchback traverses the open cut. Each landing meets the east-west street.
for(let i=1;i<=5;i++){
 const z=deck[i],rise=deck[i+1]-z
 const path=t=>[7+67*(i%2?t:1-t),i*22+6+10*t+1.6*sin(2*PI*t),z+t*rise]
 for(let j=0;j<64;j++){
  const a=path(j/64),b=path((j+1)/64)
  const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,h=(a[2]+b[2])/2
  box(x,y,(h+z)/2-.14,1.064,h-z+.22,4.18,0x897d69)
  box(x,y,h,1.075,.127,4.18,j%2?0xbab09c:0xb0a892,0,0,(i%2?1:-1)*Math.atan(rise/67))
  if(j%4===0)for(let s of [-1,1]){
   post(x,y+s*1.92,h,.093,.64)
   const [u,v,k]=path((j+4)/64)
   beam([a[0],a[1]+s*1.92,a[2]+.55],[u,v+s*1.92,k+.55],.1,wood)
  }
 }
}
function wall(y,w,ht,gap){
 const z=H(y)
 for(let s of [-1,1]){
  const x=s*(w+gap)/2
  const spans=y===48&&s===1?[[gap,71],[77,w]]:[[s*gap,s*w]]
  if(spans.length===2)box(74,y,z+ht-1.6,6,3.2,7,0x596367)
  for(const [a,b] of spans)box((a+b)/2,y,z+ht/2,abs(b-a),ht,7,0x596367)
  for(const [a,b] of spans)for(let k=0;k<4;k++)box((a+b)/2,y,z+ht*(k+.4)/4,abs(b-a),.19,7.22,0x758386)
  for(let i=gap+.8;i<w;i+=2.28)box(s*i,y-3.17,z+ht+.44,1.32,.88,.66,0x777e79)
  for(let i=w-10;i>12;i-=39)house(i*s,y,z+ht,8,6,1,true)
  for(let i=gap+2;i<w;i+=4)lamp(s*i,y-3.75,z+ht-.68,.3)
 }
 box(0,y,z+ht-1.6,gap*2,3.2,7,0x596367)
 house(0,y,z+ht,17,8,2,true)
}
wall(48,165,10,3.1)
wall(157,134,13,3.1)
// Short garden courts and workshops occupy the outer side of the lanes.
for(let i=0;i<11;i++){
 const y=22*i,z=deck[i]
 for(let side of [-1,1])for(let j=0;j<16;j++){
  let x=side*(13+10*j+rand()*1.6)
  if((i===1||i===4||i===0)&&side<0&&abs(x)<43||i===2&&abs(x)<14||i>=8&&abs(x)<63)continue
  if(i>0&&i<7&&side>0&&x<78)continue
  if(i===1&&abs(x)>85||abs(x)>180-5*i)continue
  if(i===6&&side<0&&abs(x+78)<11)continue
  // Leave the three forecourts open without shifting the seeded lots downstream.
  reservedCourt=(i===7&&abs(x+15)<10)||(i===5&&(abs(x-82)<10||abs(x+14)<8))
  if(rand()<.32)tree(x,y-3.8,z,1.65+rand()*1.4)
  else house(x,y-3.9,z,5+rand()*2.6,3.27,1+Math.floor(rand()*3))
  reservedCourt=false
 }
}
for(let i=0;i<10;i++){
 const y=22*i,z=deck[i],width=180-6*i
 for(let side of [-1,1]){
  for(let j=0;j<19;j++){
   let x=side*(8+j*9.1+rand()*.65)
   if((i===5||i===6)&&abs(x+17)<6)continue
   if(abs(x)>width||i===2||i===7)continue
   if(i>=1&&i<=6&&side>0&&(j===0||j===7||j===8))continue
   if((i===4&&x<0&&abs(x+26)<8)||(i===5&&x<0&&abs(x+12)<9)||(i===5&&abs(x-82)<8)||(i===6&&abs(x+78)<12)||(i>=8&&abs(x)<66))continue
   if(rand()<.14){tree(x,y+3.8,z,2.4);continue}
   house(x,y+4+rand()*.86,z,6+rand(),4.7,i===0?1:1+Math.floor(rand()*3))
  }
 }
 for(let k=0;k<20;k++){
  let x=(k%2?1:-1)*(93+rand()*(width-92))
  tree(x,y-3,z,1.1+rand()*1.45)
 }
}
// Pockets of woodland at the shoulders and under the walls.
for(let i=0;i<11;i++)for(let j=0;j<12;j++){
 const x=(j%2?1:-1)*(95+rand()*(73-4*i)),y=i*22
 if(i!==0||abs(x+127)>15)tree(x,y-2.56,H(y),1.35+rand()*2)
}
for(let x=-115;x<=120;x+=8){
 if(abs(x)<14)continue
 if(abs(x)>50)house(x,224,106,6,5,2)
 else tree(x,224,106,3)
}
// A second, displaced row near the landing keeps the uphill view oblique.
for(let j=0;j<19;j++)for(let s of [-1,1]){
 const x=s*(9+j*8.9)
 if(s<0&&x>-40||x>160)continue
 if(abs(x)>85)house(x,17,H(22),6,3.7,1+Math.floor(rand()*2))
}
for(let s of [-1,1]){
 for(let j=0;j<18;j++){
  const x=s*(19+j*6.8)
  tree(x,171,H(176),1+rand()*2)
 }
 for(let i=0;i<3;i++)house(s*(35+i*16),197+i*2,H(198),12,10,2,true)
}
for(let i=0;i<3;i++){
 const w=63-i*9
 box(0,200,deck[9]+2.5+i*5,w*2,5,36-i*5,0x667076)
 box(0,200,deck[9]+5+i*5,w*2+.5,.44,37-i*5,0xc5b894)
 for(let j=-w;j<=w;j+=3)lamp(j,181-i*(-2.5),deck[9]+4+i*5,.32)
}
house(0,199,106.3,42,19,6,true)
for(let a of [-1,1])house(a*36,202,106.3,13,13,3,true)
function boat(x,y,s){
 box(x,y,.34,6*s,.56,1.58*s,wood)
 for(let k of [-1,1]){
  box(x,y+k*s*.77,.74,6*s,.47,.12,0x58362b)
  box(x+k*3.42*s,y,.62,s,.38,1.58*s,wood,0,0,k*.3)
 }
 for(let i=0;i<9;i++){
  const a=PI*(i+.5)/9
  box(x-s,y+cos(a)*s,.76+sin(a)*s,2.9*s,.09,.38*s,0xb78048,0,a-PI/2)
 }
 post(x+1.68*s,y,.6,.062,2.2);lamp(x+1.68*s,y,2.35)
}
for(let j=0;j<19;j++){
 const x=-166+j*18
 if(j%2===0){
  box(x,-11,1.8,3.6,.4,11,wood)
  for(let s of [-1,1])for(let k=0;k<3;k++)post(x+s*1.68,-8-k*4,0,.15,2.4)
 }
 boat(x,-19-rand()*8,.68+rand()*.87)
}
for(let j=0;j<7;j++)boat(-123+j*42,-38-rand()*40,.9+rand()*1.35)
function fish(x,y,z,c){
 ball(x,y,z,.151,.043,.048,c)
 for(let a of [-1,1])ball(x-.153,y+a*.026,z,.05,.021,.013,c,a*.55)
 ball(x+.096,y-.032,z+.019,.011,.009,.01,slate)
}
function table(x,y,z,w,d,h){
 box(x,y,z+h-.036,w,.072,d,0xaa7645)
 for(let s of [-1,1])for(let t of [-1,1])box(x+s*w*.41,y+t*d*.39,z+h/2,.066,h,.064,wood)
}
function cat(x,y,h,c,s=1,asleep=false){
 const b=(a,d,z,w,l,r,col=c)=>ball(x+a*s,y+d*s,h+z*s,w*s,l*s,r*s,col)
 b(-.055,0,.12,.22,.119,.13);b(-.155,0,.119,.105,.115,.129)
 const z=asleep?.1:.235
 b(.122,0,z,.105,.098,.095)
 for(let a of [-1,1]){
  put('ear',x+(.122+a*.062)*s,y,h+(z+.084)*s,.043*s,.102*s,.04*s,c,0,0,-a*.19)
  b(.122+a*.043,-.083,z+.01,.012,asleep?.003:.016,.012,0x302520)
  b(.122+a*.02,-.091,z-.016,.026,.022,.019,cream)
  b(.108+a*.05,-.087,.026,.043,.024,.063,cream)
 }
 b(.122,-.112,z-.008,.01,.008,.008,0xc17761)
 for(let i=0;i<20;i++)b(-.117-.153*cos(i*.108),-.144*sin(i*.108),.036,.035,.032,.031)
}
for(let j=0;j<9;j++){
 const x=-36+3.29*j,y=22,h=4
 table(x,y,h,2.77,1.04,.41)
 for(let k of [-1,1]){
  post(x+1.46*k,y,h,.059,2.21)
  lamp(x+1.06*k,y-.53,h+1.77,.164)
 }
 for(let a=0;a<6;a++)box(x+(a-2.5)*.507,y,h+2.2,.509,.066,1.89,j%2?green:0x9e5737,.0,-.13)
 for(let k=-3;k<=3;k++)for(let t of [-1,1])fish(x+k*.36,y+t*.211,h+.46,k%2?0x77999b:0xc9bfa8)
 if(j%2===0)cat(x-.51,y-.92,h,0xd39553)
}
for(let i=0;i<2;i++){
 let x=i?-17:-4,y=i?110:66,z=H(y),rise=H(y+22)-z
 for(let s of [-1,1])beam([x+.47*s,y+5,z+.12],[x+.47*s,y+17,z+rise+.12],.153,wood)
 for(let j=0;j<20;j++)box(x,y+5+j*.62,z+rise*j*.62/12,1.51,.123,.19,0x504338)
 const end=z+rise
 for(let s of [-1,1])post(x+s*.72,y+21,end,.12,1.21)
 put('round',x,y+21,end+.85,.33,1.66,.33,wood,0,0,PI/2)
 for(let j=-6;j<=6;j++)put('ring',x+j*.067,y+21,end+.85,.354,.354,.354,0xdda962,PI/2)
 beam([x,y+10,z+rise*5/12+.68],[x,y+17,end+.49],.048,cream)
 beam([x,y+17,end+.49],[x,y+21,end+.95],.048,cream)
 const a=Math.atan2(rise,12),b=z+rise*5/12
 box(x,y+10,b+.48,1.3,.16,1.48,wood,a)
 box(x,y+10,b+.79,.93,.47,1.15,0x65757a,a)
 for(let s of [-1,1]){
  for(let t of [-1,1])put('round',x+s*.47,y+10+t*.4,b+.335+t*.4*rise/12,.205,.142,.205,0x45342a,0,0,PI/2)
  box(x+s*.32,y+10,b+1.046,.055,.035,1.21,cream,a)
 }
}
// A fish carrying frame and the first cup.
table(-6,44,10,1.31,.75,.24)
for(let i=0;i<3;i++){
 let x=-6.4+i*.4
 post(x,44,10.24,.13,.072,green);ring(x,44,10.32,.135,cream);post(x,44,10.31,.126,.012,0xffedcf)
}
for(let a of [-1,1]){
 post(-7.34+a*.33,44,10,.239,.366,0xb47a40)
 for(let j=0;j<6;j++)ring(-7.34+a*.33,44,10+j*.07,.24,gold)
}
box(-7.34,44,10.391,1.27,.064,.13,wood)
cat(-5.08,44,10,0xd3a37b)
// Blue cloth, patched on the lee side.
for(let i=0;i<9;i++){
 const x=-12-i*5,y=110,h=37
 post(x-1,y+.4,h,.071,2.96);box(x,y+.4,h+2.9,2.3,.076,.078,wood)
 for(let j=0;j<15;j++){
  let t=j/14
  box(x-.83+t*1.68,y+.4+.067*sin(t*6),h+2.22+.055*sin(t*6),.135,1.27,.056,green,-.205*cos(t*6))
 }
 if(i===0){
 ball(x,y+.295,h+2.22,.356,.156,.023,cream)
 for(let a of [-1,1])ball(x-.359,y+.295,h+2.22+a*.085,.14,.054,.02,cream,0,0,a*.54)
 ball(x+.231,y+.27,h+2.255,.019,.021,.014,slate)
 }
}
house(-12,114,37,7,5,2)
for(let j=0;j<8;j++){
 let x=-28.81+j*.81,y=88
 for(let k=0;k<24;k++)box(x,y+(k-11.5)*.046,27.02,.749,.036,.044,k%3?0xd8a956:0xc69e58)
 for(let a of [-1,1])box(x+a*.326,y,27.041,.024,.009,1.095,red)
 cat(x,y,27.05,[0xe7c689,0xb17649,0x44464a,0xf3e7cf][j%4],1,true)
}
house(-26,92,27,8,5,1)
function wheel(x,y,z,r){
 ring(x,y,z,r,gold,0)
 for(let j=0;j<5;j++)box(x,y,z,r*2,.036,.038,wood,0,0,j*PI/5)
 ball(x,y,z,.071,.071,.07,red)
}
table(8.26,88,27,.93,.61,.36)
beam([7.41,88,27.04],[7.82,88,27.385],.241,0xc49458,.04)
post(8.25,88,27.36,.038,.271);wheel(8.25,87.94,27.618,.141)
beam([7.697,88,27.305],[8.25,88,27.71],.012,cream)
post(7.678,88,27.26,.142,.068,wood);fish(7.678,88,27.365,gold)
cat(8.967,88,27,0x46413b,.86)
house(82,114,37,8,5,1)
table(82,110,37,3.98,1,.52)
for(let j=0;j<5;j++){
 let x=80.6+j*.7
 post(x,110,37.52,.056,.64+j*.077);wheel(x,109.937,38.08+j*.087,.23+j*.027)
}
cat(82,109.19,37,0xc2834e)
post(-78,132,48,3.22,.41,rock);post(-78,132,48.41,.88,.95,slate)
for(let a of [0,.75,1.57])ring(-78,132,50.7,1.42,gold,a)
for(let j=0;j<36;j++)box(-78+2.72*cos(j*PI/18),132+2.72*sin(j*PI/18),48.46,.24,.08,.07,wood,j*PI/18)
cat(-76,132,48.41,cream)
for(let j=0;j<3;j++)for(let i=0;i<5-j;i++)box(-17+i*1.42,152.85,60.289+j*.58,1.4,.57,1.12,j===2?0xb6afa2:rock)
table(-15,151.79,60,1.7,.67,.31)
for(let j=0;j<4;j++){
 fish(-15.6+j*.39,151.9,60.354,gold)
 post(-15.6+j*.39,151.63,60.31,.078,.092,green)
}
for(let j=0;j<5;j++)ring(-16.6,151.65,60.04+j*.054,.49,cream)
for(let j=0;j<9;j++)fish(-128+j*.38,0,2.45,0xc88643)
table(-126.45,0,2,3.82,.91,.4)
cat(-127,-.78,2,cream)
// Window lights follow two separate lanes up from the market.
for(let j=0;j<=145;j+=2){
 for(let side of [-1,1]){
  const y=22+j, x=-17+side*(5+17*sin(j*.018))+j*.098
  const h=H(y)
  if(y%22<=6||y%22>=16){post(x,y,h,.058,2.5);lamp(x,y,h+2.7,.193)}
 }
}
const spark=[]
for(const [m] of groups.get('lamp')){
 const [x,h,z]=m.elements.slice(12)
 spark.push(x,h,z-bend(x,-z))
}
const dots=new T.BufferGeometry()
dots.setAttribute('position',new T.Float32BufferAttribute(spark,3))
const halos=new T.Points(dots,new T.ShaderMaterial({
 transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`void main(){
 vec4 loc=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*loc;
 gl_Position.z-=.00008;
 gl_PointSize=clamp(1370./max(1.,-loc.z),5.,94.);
 }`,
 fragmentShader:`void main(){
 float t=length(gl_PointCoord-.5);
 gl_FragColor=vec4(1.,.53,.16,exp(-t*8.)*.86);
 }`
}))
scene.add(halos)
// Partition near-field detail. Occluded districts need no sub-centimetre parts.
const districts=[]
for(const [key,items] of groups){
 const tiles=new Map()
 for(const entry of items){
  const e=entry[0].elements, k=key==='wide'?'all':Math.floor(e[12]/50)+','+Math.floor(e[14]/50)
  if(!tiles.has(k))tiles.set(k,[])
  tiles.get(k).push(entry)
 }
 for(const [k,chunk] of tiles){
  const mesh=new T.InstancedMesh(shapes[key],key==='lamp'?lit:basic,chunk.length)
  chunk.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
  mesh.customDepthMaterial=depth
  mesh.castShadow=!['lamp','ring','ball','ear'].includes(key)
  mesh.receiveShadow=true
  mesh.computeBoundingSphere()
  mesh.boundingSphere.radius+=43
  if(k!=='all')districts.push(mesh)
  scene.add(mesh)
 }
}
const glow=new T.PointLight(0xffa053,0,14)
scene.add(glow)
let current=-1,night=false,pins=true,frame=0
const buttons=[],markers=[]
places.forEach(([name,area,txt,ref,x,y],i)=>{
 let b=document.createElement('button')
 b.innerHTML='<em>'+String(i+1).padStart(2,'0')+'</em>'+name
 b.onclick=()=>look(i);$('#list').append(b);buttons.push(b)
 if([1,2,4,6,8,9,10,12,13,15].includes(i)){
  let pin=document.createElement('button');pin.className='pin';pin.textContent=name;pin.onclick=b.onclick
  $('#markers').append(pin);markers.push([pin,point(x,y+bend(x,y),H(y)+(i===15?36:4))])
 }
})
function draw(){
 if(frame)return
 frame=requestAnimationFrame(()=>{
  frame=0
  const distance=cam.position.distanceTo(control.target)
  const range=distance<13?133:1100
  const nearFog=current>=0?Math.max(0,Math.min(1,(24-distance)/11)):0
  scene.fog.density=T.MathUtils.lerp(night?.0015:.00126,.019,nearFog)
  for(const mesh of districts){
   const b=mesh.boundingSphere
   mesh.visible=cam.position.distanceTo(b.center)<range+b.radius
  }
  renderer.render(scene,cam)
  const used=[]
  for(let [b,p] of markers){
   let v=p.clone().project(cam),x=(1+v.x)*innerWidth/2,y=(1-v.y)*innerHeight/2
   b.hidden=!pins||current>=0||v.z>1||x<48||x>innerWidth-48||y<90||y>innerHeight-108||used.some(([a,c])=>abs(x-a)<96&&abs(y-c)<44)
   if(!b.hidden){used.push([x,y]);b.style.left=x+'px';b.style.top=y+'px'}
  }
 })
}
function time(dark){
 night=dark;halos.visible=dark
 $('#time').textContent=night?'看白昼':'看夜色'
 scene.background=new T.Color(dark?0x142a42:0xd9e3dd)
 scene.fog=new T.FogExp2(dark?0x243953:0xc4d6d5,.00126)
 sky.intensity=dark?.73:1.64;sun.intensity=dark?.65:2.52
 sun.color.set(dark?0x99bcff:0xffdfae)
 waterMat.color.set(dark?0x224760:0x44888d)
 lit.color.set(dark?0xffbe55:0xe68539).multiplyScalar(dark?2.25:1)
 glow.intensity=dark?9:0;glow.position.copy(control.target).add(new V(0,1.65,1.5))
 draw()
}
function look(i,keep=false){
 current=i
 const p=places[i],mobile=innerWidth/innerHeight
 let eye,aim,fov
 if(p){
  const [name,area,txt,ref,x,y,e,a,f]=p
  const pt=([u,v,h])=>point(x+u,y+v+bend(x,y),H(y)+h)
  eye=pt(e);aim=pt(a);fov=f
  $('#name').textContent=name;$('#where').textContent=String(i+1).padStart(2,'0')+'   /   '+area
  $('#text').textContent=txt
  $('#ref').textContent='据 · '+ref+(['再高一点','晒席'].includes(ref)?'（候选）':'')
 }else{
  eye=i===-2?point(0,80,490):point(132,-279,196)
  aim=point(0,93,i===-2?0:43);fov=i===-2?49:42
 }
 $('#info').hidden=!p;$('#panel').hidden=true
 buttons.forEach((b,j)=>b.classList.toggle('on',j===i))
 $('#map').classList.toggle('on',i===-1);$('#top').classList.toggle('on',i===-2)
 $('#pins').hidden=!!p
 cam.position.copy(eye);control.target.copy(aim)
 cam.fov=fov+max(0,1.18-mobile)*(p?29:47)
 cam.updateProjectionMatrix();control.update()
 const close=eye.distanceTo(aim)<24,r=close?10:240
 sun.target.position.copy(aim);sun.position.copy(aim).add(new V(-210,264,120))
 Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:740})
 sun.shadow.camera.updateProjectionMatrix()
 renderer.shadowMap.needsUpdate=true
 time(keep?night:!!p?.[9])
}
function resize(){
 cam.aspect=innerWidth/innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
 renderer.setSize(innerWidth,innerHeight);look(current,true)
}
$('#time').onclick=()=>time(!night)
$('#map').onclick=()=>look(-1);$('#top').onclick=()=>look(-2)
$('#pins').onclick=()=>{pins=!pins;$('#pins').classList.toggle('on',pins);draw()}
$('#menu').onclick=()=>$('#panel').hidden=!$('#panel').hidden
$('#hide').onclick=()=>$('#panel').hidden=true
$('#back').onclick=()=>look((max(0,current)+places.length-1)%places.length)
$('#next').onclick=()=>look((current+1)%places.length)
$('#reset').onclick=()=>look(current,true)
control.addEventListener('change',draw)
window.onresize=resize
window.onkeydown=e=>{if(e.key==='ArrowRight')$('#next').click();if(e.key==='ArrowLeft')$('#back').click();if(e.key==='Escape')$('#panel').hidden=true}
resize()
