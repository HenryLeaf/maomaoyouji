import {buildIncline,sections} from './incline.js'
import {orbitView,syncView,stopOrbit,eyeDelta} from '../共同营造/视向.mjs'
import {tiledRoof,roofwright} from './roofscape.js'
import {mountLane} from './雨巷/mount.js'
import {risers} from './雨巷/anchor.js'
import {metrics} from '../共同营造/世界.js'
import {footings} from '../共同营造/坡基.js'
import {travel as southTravel} from '../共同营造/旅途.js'
import {teaWindow} from './repair.js'
import {foley} from './foley.js'
import {homeward} from './homeward.js'
import {buildHouse,indoors,inTea,windowX,tea} from './rooms.js'
import {softwareRenderer} from './software.js'
import {neighbours} from './day.js'
import {quarters} from './neighbourhood.js'
import {ways,buildLedges,jumpArc,nearestStep} from './catways.js'
import {walkable,walker,clearsCats} from './roam.js'
import {promenade} from './promenade.js'
import {still} from './still.js'
import {resident} from './residents.js'
import {smallWinch,windStreet} from './market.js'
import {Reflector} from 'three/addons/objects/Reflector.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {places} from './places.js'
const $=s=>document.querySelector(s), V=T.Vector3
const scene=new T.Scene(), cam=new T.PerspectiveCamera(43,1,.045,2350)
const screenSurface=document.createElement('canvas')
let renderer
try{
 const context=screenSurface.getContext('webgl2',{antialias:true})
 if(context)renderer=new T.WebGLRenderer({canvas:screenSurface,context,antialias:true})
}catch(err){console.warn('三维加速不可用',err)}
const software=!renderer
if(software){
 renderer=softwareRenderer()
 $('header small').textContent='蝉州　兼容模式'
}else{
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.BasicShadowMap
 renderer.shadowMap.autoUpdate=false
}
document.body.prepend(renderer.domElement)
const control=orbitView(new OrbitControls(cam,renderer.domElement))
control.maxPolarAngle=Math.PI-.06
control.minDistance=.49;control.maxDistance=1570
const sun=new T.DirectionalLight(0xffe2ad,2.65),sky=new T.HemisphereLight(0x9fbffc,0x877e80,1.58)
scene.add(sky,sun,sun.target)
sun.castShadow=true
sun.shadow.mapSize.setScalar(1536)
sun.shadow.normalBias=.21
sun.shadow.bias=-.00088
const {sin,cos,abs,PI,max,min,hypot}=Math
let seed=365
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const clamp=t=>max(0,min(1,t))
const bank=-134, tide=-6, apron=y=>{
 const t=clamp((y-bank)/128)
 return -3.76+5.76*t*t*(3-2*t)
}
const pitch=(y,span)=>Math.atan((apron(y+span/2)-apron(y-span/2))/span)
const deck=[2,4,10,18,27,37,43,49,56,65,73,75]
function H(y){
 if(y<=bank)return tide
 if(y<0)return apron(y)
 const j=max(0,min(10,Math.floor(y/22)))
 return deck[j]+clamp((y-j*22-6)/10)*(deck[j+1]-deck[j])
}
function point(x,y,h){return new V(x,h,-y)}
const wood=0x754533,red=0x98372b,cream=0xf0d5a8,gold=0xf3b54e,slate=0x334952,green=0x267572,rock=0x8a8981
// Place the individual lots on a bent street, keeping small structures rigid.
// Wide retaining walls are split into short sections. Leave the stairs straight.
function bend(x,y){
 if(y<0)return 0
 const u=max(0,abs(x)-34)
 return (5*sin(u*.035+y*.019)+u*.097*sin(y*.018+Math.sign(x)*1.7)+u*.095)*clamp(u/29)
}
const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
const basic=new T.MeshLambertMaterial({side:T.DoubleSide})
const lit=new T.MeshBasicMaterial({color:0xffcd73})

const shapes={box:new T.BoxGeometry(),round:new T.CylinderGeometry(1,1,1,9),lamp:new T.SphereGeometry(1,6,4),ball:new T.SphereGeometry(1,9,6),leaf:new T.IcosahedronGeometry(1,0),ear:new T.ConeGeometry(1,1,6),ring:new T.TorusGeometry(1,.042,6,28)}
function geo(v){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();return g
}
// Roof surfaces and the walkable triangles share the same bends.
shapes.roof=tiledRoof()
shapes.hip=tiledRoof(false)
shapes.silkLamp=new T.SphereGeometry(1,12,9)
const lamplight=new T.MeshBasicMaterial({color:0xffce99})
// Only the large residential facades share this paper-window material.
shapes.home=shapes.box
const tilesMaterial=basic.clone()
tilesMaterial.defines={...tilesMaterial.defines,WET_TILE:1}
const home=basic.clone()
home.defines={...home.defines,PAPER_WINDOWS:1}
const residents=[]
const groups=new Map(),dummy=new T.Object3D()
let reservedCourt=false, straight=false
function put(k,x,y,h,w,b,d,c,ry=0,rx=0,rz=0){
 if(reservedCourt)return
 if(!straight && k==="box"&&w>18 && abs(ry)+abs(rz)+abs(rx)<.001){
  const n=Math.ceil(w/5)
  for(let j=0;j<n;j++)put(k,x+w*((j+.5)/n-.5),y,h,w/n+.04,b,d,c,Math.atan((bend(x+w*((j+1)/n-.5),y)-bend(x+w*(j/n-.5),y))/(w/n)))
  return
 }
 if(!straight)y+=bend(x,y)
 dummy.position.set(x,h,-y);dummy.scale.set(w,b,d);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.updateMatrix()
 if(!groups.has(k))groups.set(k,[])
 groups.get(k).push([dummy.matrix.clone(),new T.Color(c)])
}
const box=(...a)=>put('box',...a), ball=(...a)=>put('ball',...a)
function post(x,y,z,r,h,c=wood){put('round',x,y,z+h/2,r,h,r,c)}
function ring(x,y,z,r,c,rx=PI/2){put('ring',x,y,z,r,r,r,c,0,rx)}
function beam(a,b,w,c,d=w){
 if(reservedCourt)return
 if(!straight){a=[a[0],a[1]+bend(a[0],a[1]),a[2]];b=[b[0],b[1]+bend(b[0],b[1]),b[2]]}
 const u=point(...a),v=point(...b),m=u.clone().lerp(v,.5)
 dummy.position.copy(m);dummy.scale.set(w,d,u.distanceTo(v))
 dummy.quaternion.setFromUnitVectors(new V(0,0,1),v.sub(u).normalize());dummy.updateMatrix()
 groups.get('box').push([dummy.matrix.clone(),new T.Color(c)])
}
function lamp(x,y,h,r=.18){
 put('lamp',x,y,h,r,r*1.26,r,0xffffff)
 for(const s of [-1,1])post(x,y,h+s*r*1.18,.64*r,.19*r,red)
}
// Forks taper from the trunk out. Their flat, walkable crowns are separate.
shapes.bough=new T.CylinderGeometry(.57,1,1,10)
const axis=new V(0,1,0)
function bough(a,b,r,c){
 const from=point(...a),to=point(...b)
 dummy.position.lerpVectors(from,to,.5)
 dummy.scale.set(r,from.distanceTo(to)+r*.31,r)
 dummy.quaternion.setFromUnitVectors(axis,to.sub(from).normalize())
 dummy.updateMatrix()
 if(!groups.has('bough'))groups.set('bough',[])
 groups.get('bough').push([dummy.matrix.clone(),new T.Color(c)])
}
const sound=foley($("#listen"),()=>{
 const {x,y,z}=cam.position
 return {
  rain:weather.value*rainLane.hearing(cam.position),
  distance:Math.hypot(x-windowX,y-11.18,z+25.78),
  opening:indoors(x,-z,y)&&y>9.94?shutters.state.fraction:1
 }
})
const kit={put,box,beam,post,ring,lamp,ball,bough}
const district=quarters(kit)
const {dress,rooflet,silk}=roofwright(kit)
function tree(x,y,h,r){
 if(abs(x)<110&&cos(3*x+y)>.42)return district.mottled(x,y,h,r)
 post(x,y,h,.15*r,2.14*r)
 for(let j=0;j<3;j++){
  let a=j*2.4
  put('leaf',x+r*cos(a)*.69,y+r*sin(a)*.69,h+r*(1.75+j*.21),r*1.09,r*.94,r,[0x456b52,0x75904b,0x2d6256,0x95a35b,0x496f49][j],a)
 }
}
function house(x,y,h,w,d,n,pal=false){
 const floor=pal?4.7:2.38, cap=pal?0x324354:[slate,0x435862,0x506468,0x394650][Math.floor(rand()*4)]
 const wall=pal?red:[0xe1c59e,0xb98059,0xd5bf9f,0xf1deb6,0xa26248][Math.floor(rand()*5)]
 if(!pal&&!reservedCourt&&abs(x+12)>.01&&abs(x+26)>.01){
  district.front(x,y,h,w,d,n)
 }
 box(x,y,h-.38,w+.35,.87,d+.35,0x908779)
 for(let j=0;j<n;j++){
  const z=h+j*floor,k=pal?1-j*.088:1,W=w*k,D=d*k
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
   const old=sin(x*4.67+y*.97)
   const wh=W*(pal?.72:.642+.049*old),dh=D*(pal?.71:.72-.054*old),rise=pal?4.6:1.54+.54*old
   put('roof',x,y,z+floor,wh,rise,dh,cap)
   if(pal){
    for(let a of [-1,1]){
     for(let j=-4;j<4;j++){
      const end=t=>[x+wh*t,y+a*dh,z+floor+.29*rise*abs(t)**5]
      beam(end(j/4),end((j+1)/4),.164,gold)
     }
     post(x+a*wh*.7,y,z+floor+.83*rise,.137,1.3,gold)
    }
   }
   box(x,y,z+floor+rise*.87,wh*1.47,.18,.22,pal?gold:slate)
   for(let a of [-1,1])for(let b of [-1,1])
    beam([x+a*wh*.65,y,z+floor+rise*.86],[x+a*wh,y+b*dh,z+floor+rise*.29],pal?.16:.08,pal?gold:0x758081)
  }else{
   box(x,y,z+floor,W+.62,.18,D+.79,slate)
   if(j>0&&cos(x+y*2+j)>.08)put('hip',x,y,z+floor+.03,W*.614,1.03,D*.72,cap)
  }
 }
 if(!pal&&!reservedCourt){
  const front=y>500?(y<554?1:-1):y>0&&y<153&&y%22>11?1:-1
  dress(x,y,h,w,d,n*floor,0,'house',front)
 }
}
// Longwhisker River, below the downstream edge of the apron.
// The river mirrors the actual skyline. Small transverse ripples break its
// reflection. Render the second camera only for views that can see the river.
const ripples={value:0}
const shader=Reflector.ReflectorShader
const water=new Reflector(new T.PlaneGeometry(2600,2600),{
 textureWidth:864,textureHeight:512,multisample:0,
 shader:{...shader,uniforms:{...shader.uniforms,ripples,nightMix:{value:0},plan:{value:0}},
 vertexShader:'varying vec2 surface;\n'+shader.vertexShader.replace('vUv =','surface=position.xy;vUv ='),
 fragmentShader:`
 varying vec2 surface;varying vec4 vUv;uniform sampler2D tDiffuse;uniform float nightMix,plan,ripples;
 float rough(vec2 p){
 return sin(p.y*4.+sin(p.x*.54+p.y*1.7)+sin(p.y*2.46+p.x*.18))*.54
       +sin(p.y*9.-p.x*.72+sin(p.y*3.+p.x*.28))*.25+.21*sin(p.y*1.4+p.x*.38);
 }
 void main(){
 vec2 uv=vUv.xy/vUv.w;
 float wave=rough(surface+vec2(.096,.19)*ripples);
 uv+=vec2(wave*.0025,wave*.010+rough(surface*2.73)*.003);
 vec3 reflection=texture2D(tDiffuse,uv).rgb;
 vec3 river=mix(vec3(.105,.396,.395),vec3(.01,.065,.13),nightMix);
 float incline=abs(normalize(cameraPosition-vec3(surface.x,-6.,-surface.y)).y);
 float fresnel=pow(1.-incline,2.);
 float shine=smoothstep(.68,.94,wave)*smoothstep(.15,.96,cos(surface.x*.037+2.+surface.y*.013));
 vec3 light=mix(vec3(.98,.94,.76),vec3(.21,.32,.56),nightMix);
 vec3 col=mix(river,pow(max(reflection,vec3(0.)),vec3(.73)),.27+.38*fresnel)+light*shine*.36+wave*.027;
 float haze=(1.-.88*plan)*smoothstep(460.,1320.,length(cameraPosition-vec3(surface.x,-6.,-surface.y)));
 gl_FragColor=vec4(mix(col,mix(vec3(.80,.88,.9),vec3(.13,.22,.33),nightMix),haze),1.);
 }`}})
water.position.y=tide;water.rotation.x=-PI/2;water.renderOrder=3
const reflect=water.onBeforeRender
water.onBeforeRender=function(r,sc,c,...rest){
 if(dragging||walkingKeys||c.position.y<tide)return
 reflect.call(this,r,sc,c,...rest)
}
scene.add(water)

for(let i=0;i<8;i++){
 let y=i*22,z=deck[i],width=i<7?188-5*i:[130,101,86,73][i-7]
 box(0,y+5,z/2-.18,width*2,z+.36,22.1,i%2?0x7d8177:0x888479)
 box(0,y,z-.09,width*2,.14,12,0xc1b49a)
 if(i<7){
  const dh=deck[i+1]-z
  for(let s of [-1,1]){
   // Terrace cut at the straight stair. The upper deck starts at y+16.
   const left=s===1?3:-width,right=s===1?width:-3
   // Rock faces rise along the sides, leaving openings for each short rail.
   const slot=i===3||i===5
   for(let [a,b] of s>0&&i>=1&&i<=5?[[left,5],[76,right]]:slot&&s<0?[[left,i===3?-61:-51],[i===3?-8:-9,right]]:[[left,right]]){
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
  const steps=risers(z,deck[i+1])
  for(let j=0;j<steps;j++){
   const dy=10/steps,b=dh*(j+1)/steps
   box(0,y+6+(j+.5)*dy,z+b/2,6,b,dy+.008,j%2?0xafa998:0x9a988c)
  }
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
wall(157,110,17,3.1)
// Short garden courts and workshops occupy the outer side of the lanes.
for(let i=0;i<11;i++){
 const y=22*i,z=deck[i]
 for(let side of [-1,1])for(let j=0;j<16;j++){
  let x=side*(13+10*j+rand()*1.6)
  if((i===1||i===4||i===0)&&side<0&&abs(x)<43||i===2&&abs(x)<14||i>=8&&abs(x)<63)continue
  if(i>=7)continue
  if(i>0&&i<7&&side>0&&x<78)continue
  if(i===1&&abs(x)>85||abs(x)>180-5*i)continue
  if(i===6&&side<0&&abs(x+78)<11)continue
  // Leave the three forecourts open without shifting the seeded lots downstream.
  reservedCourt=((i===4||i===6)&&x<0&&x>-29)||(i===7&&abs(x+15)<10)||(i===5&&(abs(x-82)<10||abs(x+14)<8))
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
   if(i>=8||abs(x)>width||i===2||i===7)continue
   if(i>=1&&i<=6&&side>0&&(j===0||j===7||j===8))continue
   if((i===4&&x<0&&abs(x+26)<8)||(i===5&&x<0&&abs(x+12)<9)||(i===5&&abs(x-82)<8)||(i===6&&abs(x+78)<12)||(i>=8&&abs(x)<66))continue
   reservedCourt=i===1&&x<0&&x> -31||(i===3||i===5)&&x<0&&x>-56
   if(rand()<.14)tree(x,y+3.8,z,2.4)
   else house(x,y+4+rand()*.86,z,6+rand(),4.7,i===0?1:1+Math.floor(rand()*3))
   reservedCourt=false
  }
 }
 for(let k=0;i<7&&k<20;k++){
  let x=(k%2?1:-1)*(93+rand()*(width-92))
  tree(x,y-3,z,1.1+rand()*1.45)
 }
}
// Pockets of woodland at the shoulders and under the walls.
for(let i=0;i<7;i++)for(let j=0;j<12;j++){
 const x=(j%2?1:-1)*(95+rand()*(73-4*i)),y=i*22
 if(i!==0||abs(x+127)>15)tree(x,y-2.56,H(y),1.35+rand()*2)
}
straight=true
// One hill. The old stepped core is cut into the north end. Its southern
// apron runs almost level to the river, then stops at a low stone quay.

const roll=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const ridge={x:239.5,y:151.5,z:16.2,lift:.18,width:2.32}
function hillside(x,y){
 const u=abs(x), foot=apron(y)
 if(y<0)return foot
 const rise=roll(0,245,y)
 const span=159+24*sin(y*.028)-30*rise
 const flank=Math.exp(-Math.pow(u/(span+39),2.02))
 // North of the crest, a long convex shoulder eases into the inhabited plain.
 const rear=1-roll(236,570,y)
 const plain=roll(275,525,y)*(5+3.8*sin(.012*x+.006*y)+2.9*cos(.018*y-.003*x))
 const uneven=sin(x*.057+y*.048)*cos(x*.014-y*.025)+.35*cos(y*.061+x*.103)
 const swell=rise*rear*((61+uneven*4)*flank+10)
 // Do not cover the stone stair or bury any of the old street fronts.
 const inside=1-roll(225,276,y),edge=roll(109,187,u)
 const cap=max(0,H(y-bend(x,y)-6)-3)
 // Shallow, separate ridges across the inland plain. Long gaps keep the horizon open.
 const fold=(cx,cy,rx,ry,a)=>Math.exp(-(((x-cx)/rx)**2+((y-cy+(x-cx)*a)/ry)**2))
 const hills=.66*roll(655,865,y)*(42*fold(-508,892,328,113,.19)+
  32*fold(402,864,243,119,-.22)+66*fold(128,1113,353,115,.17)+
  38*fold(-978,1000,283,170,-.18)+54*fold(934,1193,382,158,-.24))*
  (1+.066*sin(x*.023+y*.014)+.041*sin(x*.044-y*.011))
 // The harder beds crop out on the east. On the opposite bank of the
 // hollow the same rise is spread over a much longer, inhabited slope.
 const meander=15*sin(y*.036)+11*cos(y*.016)
 const bluff=roll(243,257,x+meander)*(1-roll(278,398,x+meander))
 const ledges=bluff*(28+5*sin(.046*y))*roll(36,153,y)*(1-roll(275,388,y))
 const terraces=22*fold(-309,153,85,130,-.49)+16*fold(-432,330,154,83,.68)
   +24*fold(480,336,164,62,-.68)+16*fold(-186,468,136,48,.42)
   +18*fold(227,465,155,66,-.33)+12*fold(-548,105,101,66,-.11)
 const rough=roll(165,285,u)*roll(0,115,y)*(1-roll(540,730,y))
 const high=2+plain+hills+swell-(1-edge)*inside*max(0,swell-cap)
 const ground=max(1.35,high+ledges+terraces*roll(0,70,y)+rough*(2.7*uneven+2.2*sin(x*.033-y*.018)))
 return ground
}
const strata=[],hues=[]
const opposite=x=>shore(x)-171-13*sin(.015*x)-11*cos(.035*x+.7)
const south=(x,t)=>tide+.97+min(8,t*.213)+roll(17,328,t)*(19+10*sin(x*.017+t*.025)+5*cos(x*.04-t*.051))

const stones=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
function shore(x){
 const d=min(390,max(0,abs(x)-250))
 return bank+.15*d+.056*d*sin(x*.019)
}
function station(x,y){
 const n=y+(1-roll(0,75,y))*(shore(x)-bank)
 return [x,hillside(x,n),-n]
}
function triangle(a,b,c,tint){
 strata.push(...a,...b,...c)
 for(let k=0;k<3;k++)hues.push(tint.r,tint.g,tint.b)
}
const clay=new T.Color(0xb89f7e),forest=new T.Color(0x386655)
// The second shore closes the river in plan and in the reflected view.
for(let i=-215;i<215;i++){
 const pos=(x,t)=>[x,t<0?tide-1:south(x,t),t-opposite(x)]
 const cuts=[-1,0,4,12,22,35,46,65,88,127,179,248,340,470,710,1300]
 for(let j=1;j<cuts.length;j++){
  const a=i*6,b=a+6,u=cuts[j-1],v=cuts[j]
  let c=new T.Color(j<=2?0x998773:j<=4?0xa79978:0x4d7350)
  c.multiplyScalar(.87+.11*cos(i*.21+j))
  triangle(pos(a,u),pos(a,v),pos(b,u),c)
  triangle(pos(b,u),pos(a,v),pos(b,v),c)
 }
}
// East face. The outermost row matches the surrounding coarse triangles.
// The underlying ridge and the small excavations use separate height fields.
const east={west:234,south:122,east:284,north:182,scale:4}
const across=(east.east-east.west)*east.scale+1,rows=(east.north-east.south)*east.scale+1
const bare=new Float32Array(across*rows),settled=new Float32Array(bare.length)
const mix=(a,b,t)=>a+(b-a)*t
function spur(x,y){
 const d=y-151, u=x-258
 const ridgeLine=u+1.1*sin(.34*d+.7)+.53*cos(d*.61+.16*u)
 const toe=roll(-23,-11,ridgeLine),summit=roll(10,21,ridgeLine)
 const face=30+.96*ridgeLine
 const broad=mix(mix(14.7+.08*(u+16),face,toe),45+.045*u,summit)
 // Two uneven buttresses, a diagonal drainage crease and oblique bedding.
 const bulge=(a,b,w,l)=>Math.exp(-((a*a)/(w*w)+(b*b)/(l*l)))
 const knuckles=3.2*bulge(u+6,d-9+.32*u,9,4)+3.65*bulge(u-2,d+9-.18*u,11,4.9)
 const channel=d+4-.35*u+1.2*sin(.41*u)
 const joint=.75*ridgeLine+.21*d+.49*sin(.6*d+.31*u)
 const ribs=.48*Math.tanh(2.4*sin(joint+.44*cos(.21*u)))-.73*bulge(u-8,d-5,4,3)+.27*sin(.74*d+joint*1.7)
 const seams=.09*cos(x*2.57+y*.86)*sin(1.7*y)+.06*sin(1.61*x-.61*y)
 return broad+knuckles-2.9*bulge(u,channel,16,1.94)+(ribs+seams)*(.28+.72*toe*(1-summit))
}
function rim(x,y){
 return roll(0,7,min(x-east.west,east.east-x,y-east.south,east.north-y))
}
function sampleSlope(x,y,field){
 const u=(x-east.west)*east.scale,v=(y-east.south)*east.scale
 const i=min(across-2,Math.floor(u)),j=min(rows-2,Math.floor(v))
 const k=j*across+i,s=u-i,t=v-j
 const a=field[k],b=field[k+1],c=field[k+across],d=field[k+across+1]
 return s+t<=1?a+(b-a)*s+(c-a)*t:d+(c-d)*(1-s)+(b-d)*(1-t)
}
function insideSlope(x,y){
 return x>=east.west&&x<=east.east&&y>=east.south&&y<=east.north
}
function roadBed(x,y){
 return insideSlope(x,y)?sampleSlope(x,y,settled):coarseBed(x,y)
}
for(let j=0;j<rows;j++)for(let i=0;i<across;i++){
 const x=east.west+i/east.scale,y=east.south+j/east.scale,k=j*across+i
 const w=rim(x,y)
 bare[k]=w===1?spur(x,y):mix(coarseBed(x,y),spur(x,y),w)
}
function slopeMesh(field){
 const pos=[],colors=[],index=[]
 const moss=new T.Color(0x576e43),soil=new T.Color(0x797451),stone=new T.Color(0x666865)
 for(let j=0;j<rows;j++)for(let i=0;i<across;i++){
  const k=j*across+i,x=east.west+i/east.scale,y=east.south+j/east.scale,h=field[k]
  pos.push(x,h,-y)
  const sx=(field[k+(i<across-1?1:0)]-field[k-(i?1:0)])*east.scale*.5
  const sy=(field[k+(j<rows-1?across:0)]-field[k-(j?across:0)])*east.scale*.5
  const slope=hypot(sx,sy)
  const ledge=sin(h*4.6+.52*x-.6*y+sin(.56*y))
  const col=moss.clone().lerp(soil,roll(.52,1.06,slope)).lerp(stone,roll(.76,1.41,slope))
  col.multiplyScalar(.91+.068*ledge*min(1,slope)+.09*sin(.63*y+.25*x)+.08*sin(13*x+23*y))
  colors.push(col.r,col.g,col.b)
  if(i<across-1&&j<rows-1)index.push(k,k+1,k+across,k+across,k+1,k+across+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(index);g.computeVertexNormals()
 const mesh=new T.Mesh(g,stones)
 mesh.castShadow=mesh.receiveShadow=true
 scene.add(mesh)
 return mesh
}
const rawSlope=slopeMesh(bare)
// Site the lane and its doorways once. The mesh, porch sills and bridge
// ends use these same coordinates. Only the immediate footprints get cut.
// Switchbacks follow the hillside in plan. Each knot gives east, north,
// tangent and cumulative riser count. A straight landing sits at each apex.
const knots=[
 [239.5,151.5,4.5,0,0],[242.85,155.1,-.36,5,12],[241.22,161.1,.5,7,16],
 [247.55,167.4,8,0,36],[249.65,167.4,8,0,36],
 [254.1,161,-.45,-8,55],[253.25,151.8,0,-9,58],[253.68,141.6,.86,-8,61],
 [258,135.6,7,0,80],[260.1,135.6,7,0,80],
 [264.5,141.45,-.48,8,100],[263.77,151.2,.24,9,104],[263.7,159.6,.25,7,107],
 [269.23,165.45,7,0,128],[271.33,165.45,7,0,128],
 [275.68,160.16,-.7,-7,146],[275.13,155.4,.14,-6,149],[278.8,151.5,5,0,160]
]
const trail=[]
function trace(k,l){
 const [x,y,u,v,n]=k,[X,Y,U,V,N]=l
 const flat=N===n,du=flat?X-x:u,dv=flat?Y-y:v,eu=flat?X-x:U,ev=flat?Y-y:V
 function at(t){
  const s=1-t,f=t*t*(3-2*t)
  return [mix(x,X,f)+s*t*(du*s-eu*t),mix(y,Y,f)+s*t*(dv*s-ev*t)]
 }
 // Use arc length so the turns retain a usable inside tread.
 const path=[{p:at(0),len:0}]
 for(let j=1;j<=100;j++){
  const p=at(j/100),a=path[j-1]
  path.push({p,len:a.len+hypot(p[0]-a.p[0],p[1]-a.p[1])})
 }
 const length=path[100].len,count=N-n
 const cuts=[0]
 for(let j=1;j<=count;j++){
  const t=j/count
  cuts.push(length*(t-(count>8?.051:0)*sin(2*PI*t)))
 }
 if(flat)cuts.push(length)
 let p=1
 for(let i=0;i<cuts.length-1;i++){
  const seg=cuts[i+1]-cuts[i],pieces=Math.ceil(seg/.54)
  for(let j=0;j<pieces;j++){
   const s=cuts[i]+seg*j/pieces
   while(path[p].len<s)p++
   const a=path[p-1],b=path[p],t=(p-1+(s-a.len)/(b.len-a.len))/100
   const [x,y]=at(t),A=at(t-.001),B=at(t+.001)
   const dx=B[0]-A[0],dy=B[1]-A[1],d=hypot(dx,dy)
   const step=flat?n:n+i+1
   trail.push({x,y,nx:-dy/d,ny:dx/d,h:ridge.z+step*ridge.lift,step})
  }
 }
}
for(let i=1;i<knots.length;i++)trace(knots[i-1],knots[i])
const summit=ridge.z+160*ridge.lift
trail.push({x:278.8,y:151.5,nx:0,ny:1,h:summit,step:160})
// Bucket by position, since a single north-south line may meet this
// street more than once. The returns are separated by whole courtyards.
const trackGrid=new Map()
for(let i=0;i<trail.length-1;i++){
 const a=trail[i],b=trail[i+1],dx=b.x-a.x,dy=b.y-a.y
 const seg={a,dx,dy,len2:dx*dx+dy*dy}
 for(let u=Math.floor(a.x/4)-1;u<=Math.floor(a.x/4)+1;u++)
  for(let v=Math.floor(a.y/4)-1;v<=Math.floor(a.y/4)+1;v++){
   const k=u*100+v
   if(!trackGrid.has(k))trackGrid.set(k,[])
   trackGrid.get(k).push(seg)
  }
}
function nearestStreet(x,y){
 let dist=Infinity,h=0
 for(const {a,dx,dy,len2} of trackGrid.get(Math.floor(x/4)*100+Math.floor(y/4))||[]){
  const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/len2)
  const d=(x-a.x-t*dx)**2+(y-a.y-t*dy)**2
  if(d<dist){dist=d;h=a.h}
 }
 return {dist:Math.sqrt(dist)-ridge.width/2,h}
}
// In each return, the houses between the two arms face small side lanes.
// The tea room opens north, directly onto the lowest southern turn.
const plots=[[248.6,167.4,36,1,1],[259.05,135.6,80,2,-1],
 [270.28,165.45,128,3,1],[279,151.5,160,4,-1]].map(([b,q,n,i,side])=>{
 const edge=q+side*ridge.width/2,reach=.58
 return {b,v:edge+side*(reach+3.04),h:ridge.z+n*ridge.lift,i,side,reach,edge,w:6.04,d:6.08}
})
const courts=[
 [238.9,145.8,1],[239,171.2,2],[243.6,139.6,2],
 [248.15,146,1],[248.22,153.18,2],[247.36,161.1,1],
 [258.85,142.22,1],[258.81,150.25,2],[258.83,157.48,1],[257.69,168.52,2],
 [269.57,143.2,2],[269.23,150.6,1],[270.23,158.5,1],
 [280.46,157.6,1],[279.5,166.2,2]
].map(([b,v,n])=>({b,v,n,w:v===157.48?4.92:5.62,d:5.18,h:sampleSlope(b,v,bare)+.26}))
// The landings of three narrow cross lanes also form the thresholds of
// pairs of neighbours. Intersect the actual inside curb at each end.
function crossing(v,near,sign){
 for(let i=0;i<trail.length-1;i++){
  const a=trail[i],b=trail[i+1]
  if(abs(a.x-near)>3)continue
  const d=ridge.width/2*sign
  const ya=a.y+d*a.ny,yb=b.y+d*b.ny
  if((v-ya)*(v-yb)>0||ya===yb)continue
  return {x:mix(a.x+d*a.nx,b.x+d*b.nx,(v-ya)/(yb-ya)),step:a.step}
 }
 throw Error('Missing stair junction '+v)
}
const alleys=[[157.1,242,254,-1,4,5],[146.22,253,264,1,6,7],[154.55,264,275,-1,11,12]]
 .map(([v,u,w,sign,left,right])=>{
  const a=crossing(v,u,sign),b=crossing(v,w,sign)
  const mid=(a.x+b.x)/2,c=Math.round((a.step+b.step)/2)
  const h=ridge.z+c*ridge.lift
  courts[left].h=h;courts[right].h=h
  const steps=[]
  function run(x0,x1,n0,n1){
   for(let k=0;k<n1-n0;k++)steps.push({
    x:mix(x0,x1,k/(n1-n0)),end:mix(x0,x1,(k+1)/(n1-n0)),h:ridge.z+(n0+k+1)*ridge.lift
   })
  }
  const start=a.x+.24,end=b.x-.24
  steps.push({x:a.x-.22,end:start,h:ridge.z+a.step*ridge.lift})
  run(start,mid-.65,a.step,c)
  steps.push({x:mid-.65,end:mid+.65,h,landing:true})
  run(mid+.65,end,c,b.step)
  steps.push({x:end,end:b.x+.22,h:ridge.z+b.step*ridge.lift})
  const halfWidth=.63
  const south=courts[left],north=courts[right]
  return {v,a,b,steps,mid,h,halfWidth,y0:south.v+south.d/2,y1:north.v-north.d/2}
 })
function alleyBed(x,y,z){
 for(const l of alleys){
  if(abs(y-l.v)>2.15||x<l.a.x||x>l.b.x)continue
  if(abs(x-l.mid)<.91&&y>=l.y0&&y<=l.y1)z=l.h-.33
  const t=l.steps.find(p=>p.end>=x)
  z=mix(z,t.h-.36,1-roll(l.halfWidth+.21,1.19,abs(y-l.v)))
 }
 return z
}
function gapToPlot(x,y,p){
 return hypot(max(0,abs(x-p.b)-p.w/2),max(0,abs(y-p.v)-p.d/2))
}
const occupied=plots.concat(courts)
function cutFace(x,y,h){
 let weight=0,sum=0
 for(const p of occupied){
  if(abs(x-p.b)>7||abs(y-p.v)>7)continue
  const r=gapToPlot(x,y,p)
  const influence=1-roll(.12,3.23+.39*sin(x+.61*y),r)
  const w=influence/(.003+r*r)
  // A thin sill sits on the uphill side. A little more of the local
  // footing shows on the valley side; weathered rock continues below.
  const top=p.h-.34+.061*(x-p.b)+.035*sin(x*1.84+y*1.14)
  sum+=w*top
  weight+=w
 }
 let z=(sum+h*.17)/(.17+weight)
 const near=nearestStreet(x,y)
 const verge=1-roll(.22,1.58,near.dist)
 if(verge>0)z=mix(z,near.h-.37,verge)
 z=alleyBed(x,y,z)
 // Keep the ground beneath every outer sill within the footing depth.
 for(const p of occupied){
  const r=gapToPlot(x,y,p)
  if(r<.63){
   const bed=p.h-.31+.048*(x-p.b)+.04*sin(1.84*x+1.14*y)
   z=mix(bed,z,roll(.26,.63,r))
  }
 }
 for(const p of plots){
  if(abs(x-p.b)>.99||abs(y-p.edge)>p.reach+.38)continue
  const along=(y-p.edge)*p.side
  if(along>=-.25&&along<=p.reach+.3)
   z=min(z,p.h-.24+.045*cos(y*2))
 }
 return mix(h,z,roll(0,.54,min(x-east.west,east.east-x,y-east.south,east.north-y)))
}
for(let j=0;j<rows;j++)for(let i=0;i<across;i++){
 const k=j*across+i
 settled[k]=cutFace(east.west+i/east.scale,east.south+j/east.scale,bare[k])
}
const builtSlope=slopeMesh(settled)
// Fail visibly if a future change puts bare earth through a sill or
// brings back a tall plinth under a house. Check the stair edges too.
for(const {b,v,w,d,h} of occupied){
 for(let i=0;i<=20;i++)for(let j=0;j<=20;j++){
  const u=b+w*(i/20-.5),q=v+d*(j/20-.5),depth=h-roadBed(u,q)
  if(!(depth>.06&&depth<.8))throw Error('East slope footing '+[u,q,depth])
 }
}

for(let i=-129;i<129;i++){
 const at=k=>Math.sign(k)*(4*min(abs(k),56)+10*max(0,abs(k)-56)+max(0,abs(k)-118)**2*6)
 const x=at(i),u=at(i+1)
 for(let j=0;j<209;j++){
  const north=k=>bank+min(k,92)*4+10*max(0,k-92)+max(0,k-197)**2*6
  const y=north(j),v=north(j+1)
  const a=station(x,y),b=station(u,y),c=station(x,v),d=station(u,v)
  const col=clay.clone().lerp(forest,clamp(.21+roll(115,385,abs(x))+.23*cos(x*.031+y*.063)+.29*roll(12,95,y))).multiplyScalar(.89+rand()*.11)
  if(abs(a[1]-b[1])>6||abs(a[1]-c[1])>6)col.lerp(new T.Color(0x776e60),.81)
  if(y>650)col.lerp(new T.Color(0x577454),roll(650,904,y)*(.55+.27*cos(.015*x-.022*y)))
  if(x>=east.west&&u<=east.east&&y>=east.south&&v<=east.north)continue
  triangle(a,b,c,col);triangle(c,b,d,col)
  if(!j){
   const l=[x,tide-1,a[2]],r=[u,tide-1,b[2]]
   const grey=new T.Color(0x686961)
   triangle(l,r,a,grey);triangle(a,r,b,grey)
  }
 }
}

function pine(x,y,z,r){
 const a=rand()*PI*2
 if(x>226&&x<350&&abs(y-ridge.y)<6+r)return
 beam([x,y,z-.5],[x+r*.32*cos(a),y+r*.32*sin(a),z+r*1.68],r*.115,0x45372d)
 for(let k=0;k<4;k++){
  let u=r*(.28*cos(a)+.48*cos(k*2.4)),v=r*(.28*sin(a)+.48*sin(k*2.4))
  put('leaf',x+u,y+v,z+(1+k*.23)*r,r*(.96-k*.09),r*.39,r*.73,[0x143c3c,0x215553,0x48734e,0x8e9644][k],a)
 }
}

const landShape=geo(strata)
landShape.setAttribute('color',new T.Float32BufferAttribute(hues,3))
const land=new T.Mesh(landShape,stones)
land.receiveShadow=land.castShadow=true
scene.add(land)

// Uneven clumps of shade, especially along the lower retaining walls.
straight=false
for(let i=0;i<7;i++)for(let k=0;k<35;k++){
 const x=(k%2?-1:1)*(24+rand()*(145-5*i))
 if(x>0&&x<92||i===3&&x>-48||i===6&&abs(x+78)<14)continue
 const height=1+rand()*3.5
 pine(x,(i===3||i===5)&&x> -62&&x<0?i*22+12:i*22+8.5,deck[i+1],height)
}
for(let x of [-109,-86,-68,-40,38,62,105]){
 const t=x<0?2:1
 house(x,22*t+3.4,deck[t],7,5,5,true)
}

function boat(x,y,s){
 box(x,y,tide+.34,6*s,.56,1.58*s,wood)
 for(let k of [-1,1]){
  box(x,y+k*s*.77,tide+.74,6*s,.47,.12,0x58362b)
  box(x+k*3.42*s,y,tide+.62,s,.38,1.58*s,wood,0,0,k*.3)
 }
 for(let i=0;i<9;i++){
  const a=PI*(i+.5)/9
  box(x-s,y+cos(a)*s,tide+.76+sin(a)*s,2.9*s,.09,.38*s,0xb78048,0,a-PI/2)
 }
 post(x+1.68*s,y,tide+.6,.062,2.2);lamp(x+1.68*s,y,tide+2.35)
}
const westRoad=y=>-422+42*sin(y*.011)-.124*y
const eastRoad=y=>431+32*sin(y*.015+.4)-.15*y
const northStreet=x=>554+36*(1-cos(x*.009))+13*(1-cos(x*.016))
const lane=y=>-127+29*sin((y-550)*.017)
// Each street owns a corridor. Independently sampled lots must yield to it.
// Coordinates follow the wet valley and rock spurs, not the house grid.
const lanes=[],cells=new Map()
const cellKey=(x,y)=>Math.floor(x/24)*1000+Math.floor(y/24)
function streetGap(x,y,ignore=null){
 let gap=1e3
 for(const p of cells.get(cellKey(x,y))||[]){
  if(p.line===ignore)continue
  gap=min(gap,hypot(x-p.x,y-p.y)-p.w*.5)
 }
 return gap
}
function steep(x,y,r){
 const a=[hillside(x-r,y),hillside(x+r,y),hillside(x,y+r),hillside(x,y-r),hillside(x,y)]
 return max(...a)-min(...a)
}
function street(w,coords){
 const path=new T.CatmullRomCurve3(coords.map(([x,y])=>new V(x,y,0)))
 path.arcLengthDivisions=600
 const n=Math.ceil(path.getLength()/1.3),line=[]
 lanes.push(line)
 for(let i=0;i<=n;i++){
  const {x,y}=path.getPointAt(i/n),t=path.getTangentAt(i/n)
  const p={x,y,w:w*(1+.063*sin(i*.124)),u:t.x,v:t.y,line}
  line.push(p)
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   const k=cellKey(x+24*a,y+24*b)
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push(p)
  }
 }
}
street(5.8,[[116,-115],[113,-79],[138,-54],[135,-27],[170,-17],[195,1],[210,49],[200,88],[220,122],[218,157],[241,196],[251,244],[246,277],[259,322],[230,366],[164,390],[145,426],[127,498],[158,northStreet(158)]])
street(4.4,[[-210,-114],[-196,-90],[-157,-64],[-184,-25],[-211,-12],[-217,20],[-199,58],[-218,101],[-201,139],[-237,163],[-260,209],[-249,265],[-273,298],[-231,350],[-166,393],[-153,443],[-97,506],[-80,northStreet(-80)]])
street(4.5,[[220,122],[252,103],[292,83],[298,50],[326,24],[376,47],[eastRoad(85),85]])
street(4.8,[[303,-75],[332,-25],[326,24],[347,81],[339,124],[369,169],[354,217],[381,263],[eastRoad(280),280]])
street(5.5,[[259,322],[292,288],[349,309],[379,348],[443,365],[485,392],[540,391],[598,439]])
street(4.1,[[145,426],[212,430],[265,403],[330,442],[356,496],[389,513],[429,northStreet(429)]])
street(4.7,[[-237,163],[-301,184],[-336,176],[-377,214],[westRoad(200),200]])
street(4.8,[[-303,-75],[-296,-20],[-331,31],[-315,77],[-355,123],[-336,176],[-301,243],[-344,277],[-360,330],[-342,371],[-394,435],[-371,520],[-422,northStreet(-422)]])
street(4.2,[[-153,443],[-184,453],[-242,439],[-277,478],[-322,468],[-394,435],[westRoad(389),389]])
street(4.6,[[-273,298],[-305,305],[-344,277],[-401,284],[westRoad(316),316]])
street(4.4,[[-231,350],[-195,378],[-140,368],[-65,398],[-16,386],[52,417],[85,386],[164,390]])
street(4.3,[[-16,386],[-28,421],[4,457],[-12,491],[12,518],[0,534]])
street(3.7,[[-217,20],[-259,36],[-285,29],[-331,31],[westRoad(55),55]])
street(3.9,[[195,1],[231,-14],[274,5],[326,24]])
street(3.9,[[135,-27],[92,-14],[54,-40],[14,-50]])
street(4.1,[[-157,-64],[-99,-38],[-76,-50],[-46,-48],[-13,-79]])

// Fill the lateral districts with low eaves. The far roofs use a
// single timber course so the silhouette remains affordable to render.
straight=true
function rowHouse(x,y,z,w,d,n,turn=0){
 const h=2.65*n+.48*sin(x*.92+y*.47)
 dress(x,y,z,w,d,h,turn,'row',y< -240?1:-1)
 if(y>shore(x)+9)district.outbuildings(x,y,z,w,d,h,turn,'row')
 put('home',x,y,z+h*.5-.74,w,h+1.55,d,[0xbd7950,0xe2c59c,0xf1debc,0x9d5340,0xe9c68a][Math.floor(rand()*5)],turn)
 box(x,y,z+h-.16,w+.21,.35,d+.22,0x533631,turn)
 put('roof',x,y,z+h,w*.666,2.05,d*.73,rand()<.36?0x435267:0x294655,turn)
 box(x,y,z+h+1.75,w*.945,.125,.22,0x867458,turn)
 if(rand()<.63)lamp(x-.5*d*sin(turn),y-.5*d*cos(turn),z+h-.85,.24)
}
function arc(x){return 5.8*sin(x*.031)+.00022*x*x}
for(let side of [-1,1]){
 for(let j=0;j<10;j++)for(let i=0;i<33;i++){
  const x=side*(22+9.65*i+rand()*1.12)
  const y=-108+j*10.46+arc(x)*.43+rand()*.93
  const t=.075*cos(x*.031)+x*.00019+.058*sin(i*1.9+j*3.7)
  if(y<shore(x)+17||x>65&&x<89&&y> -68&&y< -49||y>-6||abs(x)<36&&j<2||i%12===8||abs(x+127)<12&&j===0)continue
  const z=hillside(x,y)
  if(streetGap(x,y)<5.1)continue
  if(rand()<.077){pine(x,y,z,1.45+rand()*1.8);continue}
  rowHouse(x,y,z,5.7+rand()*1.45,4.8+rand(),1+Math.floor(rand()*(j<2?2:4)),t)
 }

 // A gradual climb from the quay, edged by long roofed galleries.
 for(let j=0;j<21;j++){
  const y=bank+4+j*6.09,z=apron(y)
  box(side*4.2,y,z+.056,8.46,.138,6.13,0xc6af8d,0,pitch(y,6.09))
  for(let edge of [9.3,13])post(edge*side,y,z-.28,.19,4.13,red)
  box(11.15*side,y,z+3.7,4.5,.57,6.27,wood)
  const bay=sin(j*2.19+side*1.51)
  rooflet(11.15*side,y,z+4.03,3.75+.34*bay,3.36+.45*bay,1.76+.47*bay,PI/2,slate,true)
  if(bay>.28&&abs(y+102)>9){
   box(side*11.6,y,z+5.19,3.23,2.43,4.29,red)
   box(side*9.96,y,z+5.73,.088,.81,3.78,0x332b29)
   for(let k=-2;k<=2;k++)box(side*9.89,y+k*.741,z+5.72,.067,.66,.58,k===1?wood:0xdf9554)
   rooflet(11.6*side,y,z+6.41,3.4,2.84,1.76,PI/2,0x334252,true)
  }
  if(bay<-.19)silk(side*8.81,y,z+3.57,.243,3,0xff482d)
  else lamp(side*9.03,y,z+3.02,.285)
  if(j%3===0)crown(16.7*side,y,z,2+rand()*1.6,j===3||j===15)
 }
 for(let i=0;i<13;i++){
  const x=side*(24+i*17),y=-119
  if(abs(x+127)<12)continue
  if(i===2||i===9)house(x,y,apron(y),12,8,i===2?3:2,true)
  else rowHouse(x,y,apron(y),12.7,6.9,1)
  post(x+6,-131,apron(-131),.115,3.25)
  lamp(x+6,-131,apron(-131)+3.25,.32)
 }
}
// The landing has a continuous clear opening under the upper floor.
for(let s of [-1,1]){
 box(s*10,-102,apron(-102)+2.4,10,5.55,8.8,0x786e61)
 house(s*15.8,-102,apron(-102),6,7,2,true)
}
box(0,-102,apron(-102)+5.8,29,1.5,9,0x654844)
house(0,-102,apron(-102)+6.5,25,9,2,true)
for(let j=0;j<22;j++){
 const x=j*20-210,y=bank-6
 box(x,y,tide+1.69,4.7,.61,13,wood)
 for(let s of [-1,1])for(let k=0;k<3;k++)post(x+s*2.27,bank-1-k*5.6,tide,.185,2.53)
 for(let k=0;k<5;k++)box(x,bank-.38-k*.34,tide+2.18-.05*k,4.53,.105,.4,0xb59974)
 boat(x+5,bank-17-rand()*5,.72+rand()*.68)
}
// Boat steps down the west side of the landing. The last board stays
// above the waterline, shaded by the pier until the sun comes round.
{
 const x=10,y=bank-12.5
 const timber=0x72503a,salt=0xb08b61
 for(let k=0;k<9;k++){
  const q=y+5.97-.413*k,h=tide+1.995-.18*(k+1)
  box(x-3.01,q,h-.11,1.32,.22,.412,k%2?timber:salt)
  if(k%4===0)post(x-3.49,q,tide-.25,.116,h-tide+.25,timber)
 }
 for(const s of [-1,1]){
  const a=x-3.02+s*.53
  beam([a,y+6.02,tide+1.63],[a,y+2.24,tide-.01],.143,timber,.16)
  box(a,y+.63,tide+.168,.16,.21,3.36,timber)
  for(const q of [-.84,1.92])post(a,y+q,tide-.54,.108,.81,timber)
 }
 for(let k=0;k<10;k++)box(x-3.02,y-1+.341*k,tide+.32,1.45,.116,.332,[timber,0x846042,0x906f50][k%3])
 for(let k=0;k<9;k++)ring(x-2.27,y+.3,tide+.67+.045*k,.192,salt)
 for(let k=0;k<3;k++)post(x-2.8-k*.23,y-.45,tide+.378,.028,.009,0x49382c)
 for(let k=0;k<9;k++)ring(x-2.97,y+1.58,tide+.389+k*.043,.26-.033*sin(k*.39),salt)
}
cat(8.51,-143.71,tide+1.995,'tabby',0xba7342,'watch',1.06,-.64)
cat(11.38,-145.65,tide+1.995,'snow',0x36615e,'sit',.89,.74)
cat(-10.31,-139.32,tide+1.995,'tux',red,'stand',.96,-1.76)
// Sail battens follow the same billow as the linen.
const canvas=[]
for(let j=0;j<8;j++)for(let i=0;i<6;i++){
 function knot(i,j){
  const t=j/8,q=i/6
  return [(q-.48)*(1-t*.55),t,-.19*sin(PI*q)*sin(PI*(t*.72+.2))]
 }
 canvas.push(...knot(i,j),...knot(i+1,j),...knot(i,j+1),...knot(i,j+1),...knot(i+1,j),...knot(i+1,j+1))
}
shapes.sail=geo(canvas)
function junk(x,y,s,warm){
 boat(x,y,s)
 const z=tide+1.1
 for(let k=0;k<2;k++){
  const a=x+(k?-1.9:.76)*s,w=(k?1.83:2.76)*s,h=(k?2.8:4.28)*s,b=z+1.25*s
  post(a,y,z-.58,.058*s,h+s*2.21,wood)
  put('sail',a,y-.23,b,w,h,w,warm?0xb3532c:0xffdf9c)
  for(let i=0;i<=8;i++){
   const t=i/8,r=w*(1-t*.55)
   for(let q=0;q<4;q++){
    const p=u=>[a+(u-.48)*r,y-.23+w*.19*sin(PI*u)*sin(PI*(t*.72+.2)),b+t*h]
    beam(p(q/4),p((q+1)/4),s*.031,wood)
   }
  }
 }
}
for(const [x,y,s,redSail] of [[-91,-173,3.9,1],[78,-200,4.15,0],[147,-244,3.3,1],[-177,-215,3,0],[12,-166,2.4,0],[-53,-258,2.25,0],[212,-166,3,1]])junk(x,y,s,redSail)
for(let i=0;i<14;i++)boat(i*33-220,opposite(i*33-220)+19+rand()*21,.84+rand()*1.65)
straight=false

function fish(x,y,z,c){
 ball(x,y,z,.151,.043,.048,c)
 for(let a of [-1,1])ball(x-.153,y+a*.026,z,.05,.021,.013,c,a*.55)
 ball(x+.096,y-.032,z+.019,.011,.009,.01,slate)
}
function table(x,y,z,w,d,h){
 box(x,y,z+h-.036,w,.072,d,0xaa7645)
 for(let s of [-1,1])for(let t of [-1,1])box(x+s*w*.41,y+t*d*.39,z+h/2,.066,h,.064,wood)
}
function cat(x,y,h,coat,cloth,pose,size,yaw,turn=0,tail=1,moving=false,role){
 const pos=point(x,straight?y:y+bend(x,y),h)
 const c=resident(scene,pos,{coat,cloth,pose,size,yaw,turn,tail,moving,walking:role==='young',elder:role==='old'||role==='sleeper'})
 c.role=role
 c.east=insideSlope(pos.x,-pos.z)
 residents.push(c)
 return c
}
const paths=ways(hillside(63,588)+.895)
district.lanes()
const shutters=buildHouse(scene,kit,district)
buildLedges(kit,paths[0],0)
const market={point,box,post,beam,ring,lamp,ball,cat}
const stalls=['tabby','snow','tux','marmalade','calico','seal','ginger','smoke']
for(let j=0;j<9;j++){
 const x=-36+3.29*j,y=22,h=4
 table(x,y,h,2.77,1.04,.41)
 district.marketStall(j,x,y,h)
 // Crosswise tiled shelters mark the two ends of the wet market.
 if(j===0||j===3||j===5||j===7){
  const e=h+2.51+.19*cos(j)
  for(const s of [-1,1])post(x+s*1.46,y,h+2.15,.069,e-h-2.08)
  rooflet(x,y,e,1.99,1.55,.96+.17*sin(j),0,j===3?0x47585b:0x283749,true)
  silk(x-1.36,y-1.18,e,.147,j===3?3:2,j===7?0xffae50:0xff4a32)
 }
 for(let k of [-1,1]){
  post(x+1.46*k,y,h,.059,2.21)
  lamp(x+1.06*k,y-.53,h+1.77,.164)
 }
 for(let a=0;a<6;a++)box(x+(a-2.5)*.507,y,h+2.2,.509,.066,1.89,j%2?green:0x9e5737,.0,-.13)
 for(let k=-3;k<=3;k++)for(let t of [-1,1]){
  if(j===8&&k===3||j%2&&k<0||j===6&&k>=2||j===3&&k>1||(k*k+3*j+t)%7===0)continue
  fish(x+k*.36+.054*sin(j+k),y+t*.211+.079*cos(j*k+t),h+.46,[0x77999b,0xc9bfa8,0x7288a2][(j+k+3)%3])
 }
 if(j!==1&&j!==6)cat(x+(j%2?.77:-.59),y+1,h,stalls[j%8],[green,red,slate,gold][j%4],j%3?'sit':'watch',.93+.06*(j%4),j*.4-1.3,.19,1,false,j===0?'old':j===4?'stall':null).dayOnly=j===3||j===8
 if([0,2,3,5,7].includes(j))cat(x+.13,y-1.26,h,stalls[(j+3)%8],[0xb6442d,0xb9a967,0x39696a][j%3],j===3?'watch':j%2?'sit':'stand',.8+j*.027,PI+.21*sin(j),-.19).dayOnly=j===5
 if(j===2)cat(x+.85,y-1.3,h,'ginger',0xedc275,'stand',.64,-2.7,0,1,false,'young')
}
straight=true
const inclines=sections.map(section=>buildIncline(scene,section,box,resident))
// Retaining masonry, clear of the stair, and a return from the upper wharf.
for(const [west,east,north,low,high] of sections){
 for(let row=0;row<Math.ceil((high-low)/.6);row++){
  const step=(high-low)/Math.ceil((high-low)/.6)
  for(let j=0;j<Math.floor((east-west+14)/2.24);j++){
   const x=west-6+2.24*j+1.12*(row%2)
   box(x,north+2.34,low+(row+.5)*step,2.22,step-.023,.19+.045*Math.cos(j*65+row),[0x777164,0x686655,0x8d8471,0x76766b][(j+row*7)%4])
  }
 }
}
straight=false
const freight={t:0,empty:false,running:false}
function railView(){return current===6||current===7}
function holdRail(){
 freight.running=false
 inclines[0].set(freight.t,freight.empty,true)
}
function railStep(dt){
 const r=freight
 r.t=clamp(r.t+(r.empty?-1:1)*dt*.05*6/inclines[0].length)
 if(r.empty?r.t===0:r.t===1)r.running=false
 inclines[0].set(r.t,r.empty,!r.running)
 renderer.shadowMap.needsUpdate=true
 dirty=true
 describe()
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
cat(-5.02,44,10,'marmalade',green,'sit',.86,-1.16,-.25,-1)
const wind=windStreet(scene,market)
house(-12,114,37,7,5,2)
const mats=[
 ['ginger',0x438e8a,'curl',.83,-.23],['snow',0x933934,'nap',.87,2.78],
 ['tux',0x966535,'curl',.68,.63],['seal',0x698c59,'nap',.88,-.28],
 ['calico',0xbb5241,'curl',.74,3.64],['smoke',0xc48840,'nap',.93,.13],
 ['tabby',0x186865,'belly',.89,-.16],['marmalade',0x396476,'curl',.77,.36]]
for(let j=0;j<8;j++){
 let x=-28.81+j*.81,y=88
 for(let k=0;k<24;k++)box(x,y+(k-11.5)*.046,27.02,.749,.036,.044,k%3?0xd8a956:0xc69e58)
 for(let a of [-1,1])box(x+a*.326,y,27.041,.024,.009,1.095,red)
 const [coat,cloth,pose,size,yaw]=mats[j]
 cat(x+(j%2?.052:-.052),y,27.04,coat,cloth,pose,size,yaw,cos(j)*.35,j%2?-1:1)
}
house(-26,92,27,8,5,1)
function wheel(x,y,z,r){
 ring(x,y,z,r,gold,0)
 for(let j=0;j<5;j++)box(x,y,z,r*2,.036,.038,wood,0,0,j*PI/5)
 ball(x,y,z,.071,.071,.07,red)
}
const winch=smallWinch(scene,market)
house(82,114,37,8,5,1)
table(82,110,37,3.98,1,.52)
for(let j=0;j<5;j++){
 let x=80.6+j*.7
 post(x,110,37.52,.056,.64+j*.077);wheel(x,109.937,38.08+j*.087,.23+j*.027)
}
cat(82,108.94,37,'ginger',green,'sit',1.04,-2.77)
post(-78,132,43,3.22,.41,rock);post(-78,132,43.41,.88,.95,slate)
for(let a of [0,.75,1.57])ring(-78,132,45.7,1.42,gold,a)
for(let j=0;j<36;j++)box(-78+2.72*cos(j*PI/18),132+2.72*sin(j*PI/18),43.46,.24,.08,.07,wood,j*PI/18)
cat(-76,132,43.41,'seal',red,'sit',1.06,-1.19)
for(let j=0;j<3;j++)for(let i=0;i<5-j;i++)box(-17+i*1.42,152.85,49.289+j*.58,1.4,.57,1.12,j===2?0xb6afa2:rock)
table(-15,151.79,49,1.7,.67,.31)
for(let j=0;j<4;j++){
 fish(-15.6+j*.39,151.9,49.354,gold)
 post(-15.6+j*.39,151.63,49.31,.078,.092,green)
}
for(let j=0;j<5;j++)ring(-16.6,151.65,49.04+j*.054,.49,cream)
cat(-1.88,46.62,10,'smoke',0x985237,'sit',.94,-.35,.41)
cat(2.09,49.18,10,'calico',0x486d6c,'stand',1.03,-2.74)
cat(-6.25,88.11,27,'ginger',0x6a7048,'sit',1.05,1.79)
cat(-6.87,87.54,27,'seal',0x8b5040,'watch',.91,1.28)
const rack=apron(-124)
for(let j=0;j<9;j++)fish(-128+j*.38,-124,rack+.45,0xc88643)
table(-126.45,-124,rack,3.82,.91,.4)
cat(-127,-124.94,rack-.026,'snow',slate,'watch',.91,2.59)
house(-127,-117,apron(-117),7.5,5,1)
// Window lights follow two separate lanes up from the market.
for(let j=0;j<=145;j+=2){
 for(let side of [-1,1]){
  const y=22+j, x=-17+side*(5+17*sin(j*.018))+j*.098
  const h=H(y)
  if(j<9&&x> -17)continue
  if(y%22<=6||y%22>=16){post(x,y,h,.058,2.5);lamp(x,y,h+2.7,.193)}
 }
}
// On the bends, the paths cut across planted banks. Local daylight comes
// through the leaves before reaching the street.
function crown(x,y,z,r,warm){
 const a=warm?[0xb24d1d,0xdda039,0xf4ca55]:[0x1d5546,0x547c3d,0xa6ac4b]
 post(x,y,z,.096*r,r*1.5)
 for(let k=0;k<8;k++){
  const t=k*2.4, u=x+r*cos(t)*.63,v=y+r*sin(t)*.6,h=z+r*(1.14+k*.14)
  if(k%2===0)beam([x,y,z+r*.66],[u,v,h],r*.065,wood)
  put('leaf',u,v,h,r*(.88+rand()*.38),r*.66,r,a[Math.floor(k/3)],t)
 }
}
for(let i=1;i<=5;i++){
 const z=deck[i],dh=deck[i+1]-z
 for(let j=0;j<32;j++){
  const x=8+2.06*j,t=i%2?j/32:1-j/32
  const lane=22*i+6+10*t+1.6*sin(2*PI*t)
  for(const side of [-1,1]){
   const edge=i*22+(side>0?16:6),w=abs(edge-lane)-2.16
   if(w<1.2)continue
   const y=edge-side*w/2,level=z+dh*(t*.64+(side>0?.34:0))
   box(x,y,(z+level)/2-.14,2.12,level-z+.16,w,0x616356)
   put('leaf',x,y,level-.4,1.82,.68,w*.56,j%4?0x405c46:0x747943)
   if(w>2.8&&j%3===0&&i>1)crown(x,y,level,(1.1+rand()*1.72),i===4&&j>20)
  }
 }
}
for(let s of [-1,1])for(let i=0;i<12;i++){
 const x=s*(9+i*7.2),y=165
 if(i<9){
  box(x,y,85,7.27,6,7.8,0x6e7476)
  if(i%3===1)house(x,y,88,7,6,2,true)
  else pine(x,y,88,3.5)
 }
 if(s>0||i>2||i===0)crown(s*(5+i*7.3),149,49,1.95+rand()*2.35,s===-1&&i>5)
}
for(const [x,y,h,r] of [[-47,21,4,4],[23,22,4,4],[30,19,4,3],[-84,68,18,5],[83,68,18,3.5],[-36,85,27,3],[-22,108,37,2.1],[-146,1,2,2.8]])crown(x,y,h,r,true)
// A flag above the stair at the end of the narrow lane.
post(-5,110.6,37,.054,3.64)
box(-5.86,110.6,40.61,1.92,.062,.06,wood)
// Each strip shares vertices with its neighbour, including the turned hem.
const clothShape=new T.PlaneGeometry(1,1,38,12)
const vs=clothShape.attributes.position
for(let j=0;j<vs.count;j++){
 const t=vs.getX(j)+.5,v=.5-vs.getY(j)
 vs.setXYZ(j, -1.54*t-.21*v*v, -v*(1.12+.07*sin(t*6.5)+.03*sin(15*t)),v*(.24+.13*sin(t*7)+.04*sin(t*16)))
}
clothShape.computeVertexNormals()
shapes.cloth=clothShape
put('cloth',-5.09,110.6,40.59,1,1,1,0x218383)
for(let side of [-1,1]){
 const x=side<0?-7.42:3.88
 post(x,115.64,37,.135,5.3,red)
 post(x,111.69,37,.135,5.3,red)
 box(x,113.6,42.3,.55,.38,5.82,wood)
 box(x+side*.27,113.6,42.72,1.96,.19,6.4,slate)
 rooflet(x+side*.42,113.6,42.83,3.99,2.02,1.39,PI/2,0x344652,true)
 silk(x-side*.63,111.24,42.48,.195,side<0?2:3,0xff653c)
 for(let j=0;j<12;j++)box(x,110.74+j*.52,42.53,2.14,.141,.135,wood)
 lamp(x,111.06,41.8,.29)
 box(x,111.06,42.16,.048,.26,.048,red)
}
crown(-6.9,115.9,37,1.61,false)
// Narrow lots either side of the east traverse. Keep the turnouts free.
for(let i=2;i<=6;i++)for(let j=0;j<6;j++){
 const x=15+j*9,y=22*i+(j%2?3.45:-3.45)
 if(i===2||i===4&&j===0||i===5&&j===0)continue
 if((i+j)%4===1)crown(x,y,deck[i],1.83,false)
 else house(x,y,deck[i],5.6+rand()*1.15,3.7,2+Math.floor(rand()*3))
}
// Trees follow the broad foot of the hill beyond the last houses.
straight=true
for(let s of [-1,1]){
 for(let k=0;k<240;k++){
  const x=s*(715+rand()*195),y=-68+rand()*870
  if(y<shore(x)+8)continue
  const z=hillside(x,y)
  if(abs(x)>410||y<0&&abs(x)>330||y>240){
   put('leaf',x,y,z+1,6+rand()*12,2+rand()*6,6+rand()*14,k%4===0?0x65814d:0x23554a)
  }
 }
 for(let k=0;k<75;k++){
  const x=s*(154+rand()*42),y=35+rand()*169
  pine(x,y,hillside(x,y)-1,2.6+rand()*4)
 }
 for(let i=0;i<12;i++){
  const x=s*(12+17*i),y=-110+arc(x)
  if(abs(x+127)>15)crown(x,y,hillside(x,y),2.5+rand()*2.6,i===3||i===8)
 }
}
straight=false
straight=true
for(let side of [-1,1]){
 for(let k=0;k<28;k++){
  const y=-132+k*4.46
  box(side*7.9,y,apron(y)+.14,.45,.15,4.47,0x796b58,0,pitch(y,4.46))
  if(k%3===0){
   post(side*7.9,y,apron(y)+.14,.28,1.18,rock)
   box(side*7.9,y,apron(y)+1.34,.67,.19,.67,0xd2b486)
   if(k!==6)lamp(side*7.9,y,apron(y)+1.69,.23)
  }
 }
 for(let j=0;j<4;j++){
  const x=side*(3.3+j*.93), y=-128.7
  box(x,y,apron(y)+.18,.86,.16,1.24,j%2?0x77664e:0x9f9285,0,pitch(y,1.24))
 }
}
// The long streets go round the palace hill, then meet again inland.
const lotColours=[0xe7d1aa,0xc58b60,0x914e36,0xdaba88,0xe6cd95]
const tileColours=[0x223944,0x425b63,0x47505a,0x30455b,0x28423f]
function slopeBase(x,y,z,w,d,a){
 const c=cos(a),s=sin(a),north=y+(straight?0:bend(x,y))
 const point=(u,v)=>{
  const east=x+c*u+s*v
  return [east,north+s*u-c*v-(straight?0:bend(east,y))]
 }
 footings(w,d,metrics.衔蝉城,(u,v)=>hillside(...point(u,v))-z,
  (u,t,v,W,H,D,color)=>box(...point(u,v),z+t,W,H,D,color,a),0x696660)
}
function block(x,y,z,w,d,h,a){
 district.outbuildings(x,y,z,w,d,h,a,'outer')
 dress(x,y,z,w,d,h,a,'outer')
 slopeBase(x,y,z,w+.25,d+.25,a)
 put('home',x,y,z+h/2,w,h,d,lotColours[Math.floor(rand()*5)],a)
 box(x,y,z+h-.23,w+.33,.46,d+.31,0x5b382a,a)
 if(h>6&&sin(x+.9*y)>.02){
  put('hip',x,y,z+h*.48,w*.56,1.21,d*.616,0x293e44,a)
  box(x,y,z+h*.49-.65,w+.2,.95,d+.22,0x633a2f,a)
 }
 put('hip',x,y,z+h,w*.619,2.2+rand()*1.67,d*.69,tileColours[Math.floor(rand()*5)],a)
 if(rand()<.49){
  const f=rand()<.5?-1:1
  put('lamp',x-f*(d*.5+.34)*sin(a),y+f*(d*.5+.34)*cos(a),z+h-1.07,.62,.37,.62,0xffffff)
 }
}
function park(x,y,z,r){
 const green=rand(),angle=rand()
 if(hypot(x-63,y-588)<18||hypot(x-68,y-570)<18)return
 put('leaf',x,y,z+r*.68,r,r*.95,r*1.19,green<.5?0x375c49:0x537047,angle*PI)
}
// Different trades gather at street bends. Leave terraces, courtyards
// and winding corridors between groups of two- and three-storey roofs.
for(let j=0;j<58;j++)for(let i=-41;i<=41;i++){
 const x=i*18+11*sin(j*.38+i*.14)+rand()*3
 const y=-103+j*16+10*cos(x*.023+j*.082)+rand()*3
 const a=abs(x),z=hillside(x,y),r=hypot(x/782,(y-204)/583)
 const rim=.975+.069*sin(x*.021+y*.016)+.039*cos(y*.043)
 if(y<shore(x)+21||r>rim+.10)continue
 if(y<0&&a<335||y>=0&&y<170&&a<189||y>=170&&y<333&&a<247||y>=330&&y<355&&a<110)continue
 if(streetGap(x,y)<11||steep(x,y,8)>6)continue
 if(x>237&&x<351&&abs(y-ridge.y)<17)continue
 const gap=min(abs(x-westRoad(y)),abs(x-eastRoad(y)),abs(y-northStreet(x)),y>420?abs(x-lane(y)):1e3)
 if(gap<15||abs(x)<55&&abs(y-554)<24||hypot(x-68,y-570)<17)continue
 if(hypot(x-63,y-588)<17)continue
 if(r>rim||rand()<.119){
  park(x,y,z,4+rand()*6);continue
 }
 const near=gap<39
 const turn=.36*sin(j*.31+i*.07)+.25*cos(i*.38+j*.15)+.17*sin(i*7.7+j)
 // The river lots are narrow. Beyond the northern wall whole yards share
 // a roofline, broken by a cross gable or a lower room facing the lane.
 if(near&&rand()<.08&&steep(x,y,8)<3.5){
  slopeBase(x,y,z+.35,10.25,7.25,0)
  house(x,y,z+.35,10,7,rand()<.75?3:5,true)
 }else{
  const n=(near?2:1)+Math.floor(rand()*(r<.78?4:3))
  const w=8+rand()*5.8,d=6+rand()*3
  const style=sin(7*i-1.3*j)
  block(x,y,z,w*(.92+.127*style),d,(2.59+.33*cos(x))*n,turn)
  if(style>.81&&steep(x,y,6)<2.8){
   const u=x-.41*w*cos(turn)-d*.41*sin(turn),v=y-.41*w*sin(turn)+d*.41*cos(turn)
   put('home',u,v,z+.92,4.21,3.57,d*.96,0xb48362,turn)
   put('hip',u,v,z+2.71,d*.62,1.61,2.72,0x546769,turn+PI/2)
  }
 }
}
// A lit ribbon follows the crossfall of the land. North and south approaches
// have separate gradients. Lamp pairs are spaced more closely near the markets.
function avenue(f,from,to,width,across=false){
 const loc=(t,k=0)=>across?[t,f(t)+k]:[f(t)+k,t]
 const sample=(t,k)=>{const [x,y]=loc(t,k);return [x,y,hillside(x,y)+.31]}
 for(let t=from;t<to;t+=6){
  const a=sample(t,0),b=sample(t+6,0)
  beam(a,b,width,0xb19a78,.46)
  for(const sign of [-1,1]){
   const [x,y,z]=sample(t,sign*(width*.5+.33))
   if(abs(x)<53&&abs(y-554)<24)continue
   if((t-from)%12===0){
    post(x,y,z-.59,.21,4.1,red)
    put('lamp',x,y,z+3.64,.46,.63,.46,0xffffff)
   }
   if(rand()<.28)park(...sample(t,sign*(width*.5+5)),2+rand()*3.3)
  }
 }
}
avenue(westRoad,-60,696,9)
avenue(eastRoad,-60,722,10)
avenue(northStreet,-554,502,11,true)
avenue(lane,432,780,8)
// A road is meshed across its width. Trace the actual two ground triangles
// below each sample, particularly where a lane wraps a steep outcrop.
function coarseBed(x,y){
 const bracket=(u,c,s)=>{const a=u<=c?4:s;return u<=c?4*Math.floor(u/4):c+s*Math.floor((u-c)/s)}
 const sign=x<0?-1:1
 const l=sign*bracket(abs(x),224,10),r=l+sign*(abs(l)<224?4:10)
 const m=bracket(y-bank,368,10)+bank,n=m+(m<234?4:10)
 const u=(x-l)/(r-l),v=(y-m)/(n-m)
 const heights=(a,b,c,t,h)=>a+(b-a)*t+(c-a)*h
 const a=hillside(l,m),b=hillside(r,m),c=hillside(l,n),d=hillside(r,n)
 if(sign<0)return v<u?heights(b,a,d,1-u,v):heights(c,a,d,1-v,u)
 return u+v<1?heights(a,b,c,u,v):heights(d,b,c,1-v,1-u)
}
const paving=[],stoneTone=[],seams=[]
// Blue stone stair streets. The path samples also locate shop entrances.
// Centre a tread on each sample and insert the risers between, not at doors.
const rise=.15
const edges=[-.5,-.422,-.211,0,.211,.422,.5]
const treadStone=new T.Color(0x798f9b),edgeStone=new T.Color(0x627578)
const faceStone=new T.Color(0x465765),baseStone=new T.Color(0x5b6162)
function stoneFace(a,b,c,d,tint,shade,across,along,end){
 const corners=[a,b,c,d]
 for(const n of [0,1,2,2,1,3]){
  paving.push(...corners[n])
  stoneTone.push(tint.r*shade,tint.g*shade,tint.b*shade)
  seams.push(across+(n%2),n<2?along:end)
 }
}
function stepSection({x,y,u,v,w}){
 return edges.map(f=>{
  const a=x-w*v*f,b=y+w*u*f
  return [a,roadBed(a,b),-b]
 })
}
function interpolateRow(a,b,f){
 return a.map((p,j)=>p.map((t,k)=>t+(b[j][k]-t)*f))
}
const atLevel=(row,z)=>row.map(([x,,y])=>[x,z,y])
function tread(start,end,z,k,t0,t1){
 const a=atLevel(start,z),b=atLevel(end,z)
 for(let j=0;j<6;j++){
  const tone=j===0||j===5?edgeStone:treadStone
  stoneFace(a[j],a[j+1],b[j],b[j+1],tone,.95+.086*cos(.8*k+7*j),j,t0,t1)
 }
 // Close the exposed downhill cheek as far as the underlying rock.
 for(const j of [0,6]){
  const foot=([x,h,y])=>[x,h-.45,y]
  stoneFace(a[j],b[j],foot(start[j]),foot(end[j]),baseStone,1,k,0,1)
 }
}
function riser(row,z,h,k){
 const low=atLevel(row,min(z,h)),high=atLevel(row,max(z,h))
 for(let j=0;j<6;j++){
  stoneFace(low[j],low[j+1],high[j],high[j+1],faceStone,1,j,k+.18,k+.32)
 }
}
for(const [i,line] of lanes.entries()){
 const rows=line.map(stepSection)
 // Use the uphill edge, so a cross slope cannot bury half the stair.
 const levels=rows.map(row=>Math.ceil((max(...row.map(p=>p[1]))+.096)/rise))
 for(let k=0;k<line.length;k++){
  const p=line[k]
  p.level=levels[k]*rise+.001*i
  if(k===0)continue
  const delta=levels[k]-levels[k-1],n=abs(delta)
  let a=rows[k-1],start=0,z=line[k-1].level
  for(let j=0;j<n;j++){
   const end=(j+.5)/n
   const b=interpolateRow(rows[k-1],rows[k],end)
   const h=z+Math.sign(delta)*rise
   tread(a,b,z,k,k-1+start,k-1+end)
   riser(b,z,h,k)
   a=b;start=end;z=h
  }
  tread(a,rows[k],p.level,k,k-1+start,k)
 }
}
// Seat small objects on the same tread as their projected position.
function stepHeight(line,x,y){
 let nearest=Infinity,z
 for(let k=1;k<line.length;k++){
  const a=line[k-1],b=line[k],dx=b.x-a.x,dy=b.y-a.y
  const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy))
  const d=hypot(x-a.x-t*dx,y-a.y-t*dy)
  if(d>=nearest)continue
  nearest=d
  z=a.level+rise*Math.round(t*(b.level-a.level)/rise)
 }
 return z
}
const roadGeo=geo(paving)
roadGeo.setAttribute('color',new T.Float32BufferAttribute(stoneTone,3))
roadGeo.setAttribute('uv',new T.Float32BufferAttribute(seams,2))
const flags=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
const stonesRoad=new T.Mesh(roadGeo,flags)
stonesRoad.receiveShadow=true
scene.add(stonesRoad)
// Split blue limestone. Stagger the joints; stop drawing them below a pixel.
flags.onBeforeCompile=shader=>{
 sunlight(shader)
 shader.vertexShader='varying vec2 courseUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n courseUV=uv;')
 shader.fragmentShader='varying vec2 courseUV;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 slab=vec2(courseUV.x,courseUV.y*1.7);
 vec2 footprint=fwidth(slab);
 slab.y+=.5*mod(floor(slab.x),2.);
 slab.x+=.035*sin(courseUV.y*.79+floor(slab.x+.5)*3.);
 float worn=fract(sin(dot(floor(slab),vec2(18.97,13.71)))*1201.2);
 float mortar=smoothstep(.468,.499,max(abs(fract(slab.x)-.5),abs(fract(slab.y)-.5)));
 outgoingLight*=1.+(.23*worn-.12-.58*mortar)*(1.-smoothstep(.025,.65,max(footprint.x,footprint.y)));
 #include <opaque_fragment>`)
}
// Lots turn with the road. A stepped stone foot reaches the lower side of
// each plot, keeping the timber sills above the wet ground.
const lots=[]
function shop(x,y,t,z,w,d,h,fine,landing,reach){
 const u=cos(t),v=sin(t)
 const local=(a,b)=>[x+a*u-b*v,y+a*v+b*u]
 const piece=(a,b,e,W,H,D,c)=>box(...local(a,b),z+e,W,H,D,c,t)
 const p=d*.5
 const bottom=min(...[-1,1].flatMap(i=>[-1,1].map(j=>roadBed(...local(i*w*.52,j*d*.52)))))-.67
 piece(0,0,(bottom-z)/2,w+.34,z-bottom+.09,d+.33,0x73726d)
 put('home',x,y,z+h/2,w,h,d,lotColours[Math.floor(rand()*5)],t)
 piece(0,0,h-.14,w+.16,.32,d+.22,0x452c26)
 put('roof',x,y,z+h,w*.627,2.1,d*.68,tileColours[Math.floor(rand()*5)],t)
 piece(0,0,h+1.81,w*.9,.14,.2,0x79766a)
 piece(0,-p-.02,1.16,w*.39,2.32,.11,0x462d26)
 if(h>4.7)piece(0,-p-.23,2.61,w+.24,.19,1.18,wood)
 lamp(...local(w*.33,-p-.4),z+2.09,.25)
 dress(x,y,z,w,d,h,t,'shop')
 const lip=landing
 const count=max(1,min(7,Math.ceil((z-lip)/.23)))
 for(let k=0;k<count;k++){
  const height=z-.03-k*max(0,(z-lip)/count)
  piece(0,-p-.05-(k+.5)*reach/count,(height+bottom)/2-z,w*.45,height-bottom,reach/count+.04,0x869094)
 }
 if(!fine){
  district.outbuildings(x,y,z,w,d,h,t,'shop')
  return
 }
 for(let k=-2;k<=2;k++)piece(k*w*.224,-p-.1,h*.5,.133,h,.18,wood)
 for(let k of [-1,1]){
  piece(k*w*.32,-p-.19,1.1,w*.212,.99,.06,0x352622)
  piece(k*w*.32,-p-.27,.6,w*.24,.14,.43,wood)
  for(let i=-2;i<=2;i++)piece(k*w*.32+i*w*.04,-p-.22,1.13,.049,.94,.06,0x916c4b)
 }
 for(let j=1;j<h/2.64-.1;j++){
  const a=j*2.64
  piece(0,-p-.12,a+1.12,w*.92,1.49,.18,0x352927)
  piece(0,-p-.24,a+.34,w*.944,.19,.42,wood)
  for(let i=-4;i<=4;i++){
   piece(w*i*.099,-p-.228,a+1.13,w*.085,1.19,.067,i%3===0?0x76624d:0xb6936e)
   piece(w*i*.099,-p-.27,a+1.13,w*.086,.068,.05,wood)
  }
 }
 for(let i=-3;i<=3;i++)piece(w*i*.141,-p-.34,h-.35,.18,.22,1.14,wood)
 piece(0,-p-.27,.03,w*.47,.18,.5,0xa29581)
 const sign=rand()<.5?1:-1
 piece(sign*w*.41,-p-.73,2.66,.085,.099,1.7,wood)
 piece(sign*w*.41,-p-1.04,2.12,.048,1.06,.78,rand()<.67?0x286162:0x92462d)
}
for(const [i,line] of lanes.entries()){
 for(const side of [-1,1])for(let k=3;k<line.length-3;k+=7+Math.floor(rand()*3)){
  const {x,y,w,u,v}=line[k],d=5.4+rand()*1.63,length=6.28+rand()*1.64
  const off=side*(w/2+d/2+1.42+rand()*.85),a=x-off*v,b=y+off*u
  if(min(abs(a-westRoad(b)),abs(a-eastRoad(b)),abs(b-northStreet(a)),b>420?abs(a-lane(b)):1e3)<14)continue
  if(abs(a)<188&&b>=-7&&b<160||abs(a)<236&&b>=160&&b<332||b<shore(a)+21||b<0&&abs(a)<33||hypot(a-77,b+58)<11)continue
  if(streetGap(a,b,line)<5||lots.some(([X,Y])=>hypot(X-a,Y-b)<9.75))continue
  const z=roadBed(a,b),q=steep(a,b,4)
  if(q>4.3||rand()<.16){
   if(q>4.3)put('leaf',a,b,z-1.3,5.2,4.3,4.8,0x666457,k)
   else pine(a,b,z-.29,2.15+rand()*2.8)
   continue
  }
  lots.push([a,b])
  const theta=Math.atan2(v,u)+(side<0?PI:0)
  const landing=line[k].level
  const threshold=max(landing+.08,z+.18+.26*q)
  shop(a,b,theta,threshold,length,d,2.64*(1+Math.floor(rand()*3)),i<2||i===6,
    landing,abs(off)-d/2-w/2)
 }
}
// The foot of the eastern outcrop has patches of exposed bedrock.
for(let j=0;j<72;j++){
 const y=95+3.13*j,x=248-15*sin(y*.036)-11*cos(y*.016)
 if(streetGap(x,y)<5||abs(y-ridge.y)<10)continue
 // Preserve the random sequence for the rest of the city when cutting the terraces.
 const h=hillside(x,y),w=5+rand()*4,size=7+rand()*8
 if(abs(y-ridge.y)<22){
  if(j%3===0)rand()
  continue
 }
 put('leaf',x,y,h-2,w,size,5.72,j%3?0x69685c:0x87806f,j)
 if(j%3===0)pine(x+9,y,hillside(x+9,y)-.92,3.1)
}
{

 const foot=roadBed(213.7,48.8), height=foot+.66
 box(214,48.8,foot-.36,2.06,2.04,4.12,0x697478)
 box(214,48.8,height,2.24,.12,4.25,0x97a19b)
 for(let k=0;k<4;k++)box(213.95,46.54-k*.32,height-.66-k*.12,1.89,1.04,.36,0x8b928b)
 table(214,49.21,height+.06,1.5,1.58,.75)
 for(let j=-5;j<=5;j++)box(214+j*.136,49.21,height+.83,.123,.035,1.59,0xdaa565)
 for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++)fish(214+.423*k,49.21+.265*j,height+.894,(k+j)%2?0x8e8470:0xc7b799)
 cat(213.59,47.56,height+.062,'ginger',green,'nap',1.21,.36)
 for(let i=0;i<3;i++)post(214.87,47.17+1.54*i,foot+.51,.06,1.02)
 beam([214.87,47.1,height+.76],[214.87,50.91,height+.76],.09,wood)
 // A fork in the crown casts small, broken shadows down the flags.
 const x=204.1,y=54.3,z=roadBed(x,y)
 beam([x,y,z-.79],[x+.45,y+.21,z+4.6],.7,0x463327)
 for(let k=0;k<8;k++){
  const a=k*2.4,u=x+.38+2.68*cos(a),v=y+2.65*sin(a)
  const tip=[u,v,z+4.7+.34*k]
  beam([x+.33,y,z+2.5+.16*k],tip,.31,wood)
  for(let j=0;j<5;j++){
   const t=a+.73*j
   put('leaf',u+1.39*cos(t),v+1.38*sin(t),tip[2]+.8+.29*sin(j),1.32,.67,1.62,[0x2c6546,0x779440,0x41774c,0x8fa743,0x406836][j],t)
  }
 }
 for(let i=0;i<22;i++){
  const a=205.3+.39*sin(i),b=51.7+i*.36
  put('leaf',a,b,roadBed(a,b),.45,.19+.36*abs(sin(i)),.52,i%3?0x425732:0x7e953f,i)
 }
 for(let i=0;i<40;i++){
  const a=207.1+3.6*rand(),b=45+rand()*12
  put('leaf',a,b,stepHeight(lanes[0],a,b)+.014,.085,.026,.047,i%3?0x938436:0x8d693a,i)
 }
}

// A discontinuous strip of homes, willows and small steps on the south bank.
for(let j=-62;j<=62;j++){
 const x=j*12.6,y=opposite(x),theta=Math.atan((opposite(x+5)-opposite(x-5))/10)
 if(abs(x)<23||abs(x-57)<14)continue
 if(j%13===2||j%17===0){
  box(x,y+6,tide+1.05,4.35,.47,17,wood)
  for(const t of [-1,1])for(let n=0;n<4;n++)post(x+2*t,y+n*4,tide,.17,1.7)
  boat(x+5.5,y+12,1.16)
 }else if(rand()<.43){
  const h=south(x,10)
  box(x,y-10,h-2,9.7,4.12,7.6,0x7f7564,theta)
  rowHouse(x,y-10,h+.12,9,7,1+Math.floor(rand()*2),theta)
 }else pine(x,y-5,south(x,5)-1,2.83+rand()*3.42)
 for(let i=0;i<4;i++){
  const u=x+rand()*11,t=31+i*17+rand()*6
  if(abs(u-55)<24||abs(u)<15)continue
  if(i===1&&rand()<.4)rowHouse(u,opposite(u)-t,south(u,t),8,6,2)
  else park(u,opposite(u)-t,south(u,t)-.54,5+rand()*7)
 }
}

// A low landing opposite the old quay. Looking through the last pair of
// mooring posts, the upper gates clear the roofline across the river.
{
 const x=-3,y=-305,h=tide+1.46
 for(let i=0;i<25;i++){
  const q=y+.47-i*.315
  box(x,q,h-.064,4.55,.128,.308,[0x936547,0x80543c,0x895c3e][i%3])
  for(const s of [-1,1])post(x+s*1.84,q,h,.026,.004,0x453829)
 }
 for(const s of [-1,1]){
  box(x+s*1.84,y-3.22,h-.22,.19,.206,7.81,0x513026)
  for(let j=0;j<4;j++)post(x+s*2.12,y+.31-j*2.41,tide-.34,.138,2.21,0x613d27)
  for(let j=0;j<4;j++)ring(x+s*2.12,y+.31,h+.11+j*.047,.146,0xe1ab67)
 }
 // Thin slats round the paper shade and a bent hanger.
 const pole=x+1.59,q=y-.06
 post(pole,q,h,.051,1.99,0x623322)
 beam([pole+.1,q,h+1.96],[pole-.47,q,h+1.96],.06,0x623322)
 beam([pole,q,h+1.64],[pole-.29,q,h+1.96],.035,0x623322)
 post(pole-.39,q,h+1.42,.014,.54,0x603123)
 const a=pole-.39,l=h+1.21
 put('lamp',a,q,l,.154,.231,.154,0xffcd8c)
 for(const s of [-1,1])post(a,q,l+s*.21-.017,.101,.039,0x772e20)
 for(let j=-3;j<=3;j++)ring(a,q,l+j*.053,.157*Math.sqrt(1-(j*.229)**2),0xc86231)
 for(let j=0;j<8;j++){
  const t=j*PI/4
  for(let k=-3;k<3;k++){
   const p=i=>[a+.157*cos(t)*cos(i*.36),q+.157*sin(t)*cos(i*.36),l+.235*sin(i*.36)]
   beam(p(k),p(k+1),.006,0xb95628)
  }
 }
 for(let i=0;i<7;i++)ring(x+1.41,y-.63,h+.016+i*.031,.304-.023*i,0xc29359)
 cat(x-.94,y,h,'marmalade',0x337272,'sit',1.01,2.62,.26,-1).head.rotation.x=-.24
 cat(x+.66,y+.116,h,'calico',0xc06536,'sit',.73,-2.9,-.51,1).head.rotation.x=-.24
}

// Inland covered market. The paving spans a small level shelf in the north street.
const floorZ=hillside(0,554)+1.74
box(0,554,floorZ-2.05,105,4.1,36,0x9b876e)
for(let s of [-1,1]){
 const a=s*52.5,b=s*75
 // The covered market stands above the crossing street. Trestles carry
 // the landing out from the shelf, towards the old tree.
 district.ramp(a,b,554,northStreet(b),floorZ,hillside(b,northStreet(b))+.54,hillside)
 for(let i=-4;i<=4;i++){
  const x=i*11,y=554+s*12
  house(x,y,floorZ,8,6,i%3===0?3:2)
  for(let j=0;j<3;j++){
   const a=x+3.33*(j-1),b=554+s*5.5
   if((i+j+s)%6===0)continue
   for(const k of [-1,1])post(a+k*1.54,b,floorZ,.07,2.3)
   box(a,b,floorZ+2.34,3.35,.14,3.9,[green,0x9f3d25,0xe8b765,0x32495f][(i+j+6+s)%4],0,.16*s)
   if(j===1||j===0&&i%2===0){
    for(const sign of [-1,1])post(a+sign*1.54,b,floorZ+2.24,.069,.57)
    rooflet(a,b,floorZ+2.78,1.96,2.36,1.12+.34*cos(i),0,0x394951,true)
    silk(a+1.25,b-s*1.73,floorZ+2.73,.173,2,0xffb458)
   }
   lamp(a-1.16,b-s*1.4,floorZ+1.77,.222)
   table(a,b,floorZ,2.82,1.31,.46)
   for(let k=-2;k<=2;k++){
    if(j===1)fish(a+k*.43,b,floorZ+.523,k%2?0x628392:0xc4c2ae)
    else{
     post(a+k*.49,b,floorZ+.46,.173,.165,k%2?0x2e6a78:cream)
     post(a+k*.49,b,floorZ+.625,.146,.017,0xdca249)
    }
   }
   if(abs(i)<2&&(i+j+s)%3!==0){
    const k=(i+1)*3+j+(s>0?2:0)
    cat(a+sin(k),b-s*1.31,floorZ,stalls[k%8],[0x547253,0xb64d27,0xb48943,slate][k%4],
     ['sit','stand','watch'][j],.86+.097*(k%4),(s>0?PI:0)+sin(k)*.48)
   }
  }
 }
 for(let i=-44;i<48;i+=11){
  post(i,554+s*3.13,floorZ,.11,3.87)
  if(i<44){
   for(let j=0;j<6;j++){
    const p=t=>[i+t*11,554+s*3.13,floorZ+3.76-.64*sin(PI*t)]
    beam(p(j/6),p((j+1)/6),.037,wood)
    if(j%2)lamp(...p(j/6),.18)
   }
  }
 }
}
// The river bank continues beyond the original landing.
for(const side of [-1,1])for(let j=0;j<20;j++){
 const x=side*(244+19*j),y=shore(x),z=apron(y)
 const t=Math.atan((shore(x+10)-shore(x-10))/20)
 box(x,y+4,z-1.4,20,3.38,7.65,0x8e8176,t)
 if(j%5!==0)rowHouse(x,y+11,apron(y+11)+.25,13,6,j%4===0?3:1,t)
 if(j%2===0){
  box(x,y-9,tide+1.97,5.8,.58,19,wood)
  boat(x+5.3,y-15,1.32)
  lamp(x,y+1,z+2.75,.47)
  post(x,y+1,z,.14,2.43)
 }
 if(j%4===1)junk(x+7,y-35-rand()*52,2.5+rand()*1.57,j%3===0)
}

// Along the quay a row of narrow shops alternates with cats' landing steps.
for(let side of [-1,1]){
 for(let j=0;j<68;j++){
  const x=side*(21+8.14*j),y=shore(x)+4,z=apron(y)
  if(j%7===1||abs(x+127)<10)continue
  const t=Math.atan((shore(x+5)-shore(x-5))/10)
  const n=1+(j%4===0||j%7===3?1:0)
  rowHouse(x,y,z+.28,5.92,3.76,n,t)
  const f=y-2.39
  box(x,f,z+1.62,5.83,.86,.27,0x482d28,t)
  box(x,f-.24,z+2.22,6.25,.108,1.25,j%3===1?green:0x954632,t,.26)
  put('lamp',x+1.84,f-.36,z+1.56,.22,.34,.22,0xffdf8b)
  if(j%3===0){
   post(x-1.81,f-.64,z+.11,.072,1.9)
   for(let q=0;q<4;q++)box(x-1.82+.36*q,f-.51,z+1,.08,.62,.1,0xead39e)
  }
 }
}

for(let k=0;k<800;k++){
 const x=rand()*1850-925,y=750+rand()*440
 const h=hillside(x,y)
 if(h>15||k%5===0)park(x,y,h-.6,3.7+rand()*7.14)
}
// An open window above the river quarter, with an inward bench and a glazed bowl.
{
 const x=77,y=-58,z=apron(y)+11.7
 box(x,y,z-6.3,8.2,12.6,6.8,0xb0805b)
 box(x,y,z-.04,8.55,.17,7.05,wood)
 for(const side of [-1,1]){
  for(const b of [-3.2,-.1,3.2])post(x+side*3.82,y+b,z,.17,3.61,wood)
  box(x+side*3.88,y,z+1.81,.24,3.7,6.76,wood)
  box(x+1.61*side,y,z+1.64,.205,3.54,.24,0x663522)
  box(x+2.79*side,y,z+1.68,2.09,3.4,.22,wood)
 }
 box(x,y,z+3.38,8.15,.29,.45,wood)
 box(x,y+1.87,z+3.4,8,.38,3.32,wood)
 put('roof',x,y,3.72+z,5.13,2.42,4.5,slate)
 for(let j=0;j<7;j++)box(x,y+.27-.21*j,z+.12,3.26,.15,.207,j%2?0xbd8657:0xb37d4d)
 box(x,y-.99,z+.115,3.36,.20,.087,0x613c27)
 const bx=x+.52,by=y-.54
 post(bx,by,z+.19,.18,.06,0x2d4a50)
 for(let j=0;j<9;j++)ring(bx,by,z+.255+j*.016,.17+.107*Math.sqrt(j/8),j===8?0xe1cb9e:0x368081)
 post(bx,by,z+.35,.253,.012,0xc19b72)
 put('cloth',x+1.62,y+.36,z+3.23,.57,1.3,.52,0x237575)
 cat(x-.67,y-.47,z+.196,'ginger',0x426a72,'curl',.98,1.15,-.22)
 // Cool sky reflected from the open north window, warm light from the floor.
 const bounce=new T.PointLight(0xc9e4ff,0,5)
 bounce.position.copy(point(x-.06,y+.46,z+1.45))
 scene.add(bounce)
 scene.userData.windowLight=bounce
}

district.banks()
district.roots(63,588,paths[2][0][2])
for(let i=0;i<27;i++){
 const x=46+i*1.19,y=573.9+1.35*cos(i*.57),z=hillside(x,y)
 if(i%6===0)district.mottled(x,y,z,1.2+.35*cos(i))
 for(let j=0;j<14;j++){
  const h=.34+.26*sin(i*1.23+j*2.4)
  put('leaf',x+.79*cos(j*2.4),y+.57*sin(j*2.4),z+h,.37,h+.12,.32,[0x526c34,0x657b35,0x758e41,0x96a447][j%4],j,.41)
 }
}
buildLedges(kit,paths[2],2)
// Around the old tree a step follows the roots. The street bends on past it.
{
 const x=63,y=588,z=hillside(x,y)
 const bark=0x544233
 put('round',x,y,z-1,9.6,2.62,9.6,0x938778)
 put('round',x,y,z+.27,8.2,1.25,8.2,0xbdb196)
 for(let j=0;j<10;j++){
  const a=j===6?4.27:j*.6283,u=cos(a),v=sin(a)
  const knuckle=[x+u*1.91+.31*v,y+v*1.98,z+1.34+.26*sin(j)]
  bough([x+u*.84,y+v*.84,z+4.96+.44*cos(j)],knuckle,1.03,bark)
  bough(knuckle,[x+u*4,y+v*4,z+.82],.56,0x675038)
 }
 for(let j=0;j<14;j++){
  const a=j*2.399,u=cos(a),v=sin(a),h=4+j*.61,r=6+rand()*6
  const limb=[x+u*r*.43,y+v*r*.43,z+h+2.4+(u<0?2.6:0)]
  bough([x+u*.7,y+v*.7,z+h-1.3+(u<0?3.2:0)],limb,.74,bark)
  for(let k=-1;k<=1;k++){
   const end=[x+u*r-v*k*2.7,y+v*r+u*k*2.7,z+h+4+rand()*2]
   bough(limb,end,.44,bark)
   const [ex,ey,ez]=end
   for(let i=0;i<4;i++)put('leaf',ex+sin(i*2)*2,ey+cos(i*2)*2,ez+i*.6,4,2.1,3.5,[0x193e32,0x32563e,0x577b3f,0x9eaa47][i],a)
  }
 }
 post(x,y,z+.84,1.64,12,bark)
 cat(x-3,y-5,z+.9,'tabby',green,'curl',1.12,-.4,0,1,false,'sleeper')
 cat(x-1,y-5.8,z+.9,'marmalade',red,'nap',.99,1.73)
}
straight=false
straight=true
// Granite walls are stepped back at every terrace, interrupted by stair runs.
{
const chalk=0xc6bca2, ink=0x203543, bronze=0xbc853e, vermilion=0x913529
// Each plinth must bear on a terrace or on a gate lintel. Check corners and centre.
const supports=[]
function checkFooting(x,y,z,w,d){
 for(const a of [-.5,0,.5])for(const b of [-.5,0,.5]){
  if(!supports.some(([u,v,h,l,t])=>abs(z-h)<.04&&abs(x+a*w-u)<=l/2&&abs(y+b*d-v)<=t/2))
   throw Error('Unsupported court '+[x,y,z,w,d])
 }
}
const ash=[0x626773,0x757878,0x555c63,0x847f72]
function rampart(x,y,w,d,h,shade=1,floor=28){
 // Check the full clear width, including the lowest projecting course.
 for(const line of lanes)for(const p of line){
  if(hypot(max(abs(x-p.x)-w/2,0),max(abs(y-p.y)-d/2,0))<p.w/2+1.2)
   throw Error('Stonework obstructs lane '+[x,y])
 }
 const h0=min(floor,h-3)
 const c=ash[shade]
 supports.push([x,y,h+.25,w+1.92,d+1.92])
 // Carry the masonry down to bedrock even on the exposed downslope side.
 box(x,y,(h0-4)/2,w+2.37,h0+4,d+2.37,c)
 box(x,y,(h+h0)/2,w,h-h0,d,c)
 for(let k=1;k<=3;k++){
  const height=(h-h0)*(1-k*.22)
  box(x,y,h0+height/2,w+k*.79,height,d+k*.79,c)
 }
 box(x,y,h-.43,w+1.38,.86,d+1.38,0x4a5257)
 box(x,y,h+.03,w+1.92,.44,d+1.92,chalk)
 const n=Math.max(2,Math.floor(w/6.8))
 for(let j=0;j<n;j++){
  const a=x+w*((j+.5)/n-.5)
  const k=abs(a)
  if(x===0&&((h===73&&abs(k-41)<10)||(h===90&&abs(k-63)<11)||(h===107&&abs(k-31)<9)||(h===120&&abs(k-20)<9)))continue
  if(j%3===1){
   const span=h-h0
   box(a,y-d/2-1.14,h-span*.51,1.13,span*.94,1.02,0x656463)
   box(a,y-d/2-1.57,h-1.26,1.43,1.41,1.55,0xb09a75)
   box(a,y-d/2-2.41,h-1.24,.75,.47,.03,0x302820)
  }
  box(a,y-d/2-.09,h+.95,w/n-.55,1.42,.8,0x938b78)
  box(a,y-d/2-.1,h+1.72,w/n-.36,.18,1,0xd3baa1)
  if(j%4===0)lamp(a,y-d/2-.93,h-1.36,.32)
 }
}
// Long dark soffits show the separation of the eaves in backlight.
function wing(x,y,z,w,d,r,cap=ink){
 put('roof',x,y,z-.68,w,.98*r,d,0x48291f)
 put('roof',x,y,z,w,r,d,cap)
 box(x,y,z+r*.86,w*1.42,.55,.77,bronze)
 for(const a of [-1,1]){
  const edge=t=>[x+t*w,y+a*d,z+.29*r*abs(t)**5]
  for(let j=-10;j<10;j++)beam(edge(j/10),edge((j+1)/10),.31,0xd8a650)
  for(const b of [-1,1]){
   const hip=t=>[x+a*w*(.68+.32*t),y+b*d*t,z+r*(.86*(1-t)**1.75+.29*t)]
   for(let j=0;j<6;j++)beam(hip(j/6),hip((j+1)/6),.41,bronze)
   const corner=hip(1)
   beam(corner,[corner[0]+a*.91,corner[1]+b*.74,corner[2]+1.9],.34,bronze)
  }
  beam([x+a*.674*w,y,z+.86*r],[x+a*.733*w,y,z+1.09*r],.81,gold)
 }
}
function hall(x,y,z,w,d,h,bays,twin=false,old=false){
 checkFooting(x,y,z,w+1.5,d+1.5)
 const pillar=old?0x603725:vermilion
 box(x,y,z+.78,w+1.5,1.59,d+1.5,chalk)
 for(let side of [-1,1]){
  box(x,y+side*d*.5,z+1.78,w+1.4,.33,.87,0x7c6f58)
  for(let k=-2;k<=2;k++){
   box(x+side*w*.42,y+k*d*.144,z+.43*h,.22,.44*h,d*.126,0x8b3d26)
   box(x+side*w*.425,y+k*d*.144,z+.54*h,.27,.107*h,d*.12,0xe6bb7f)
  }
 }
 box(x,y,z+h*.5,w*.83,h,d*.74,0x40272a)
 for(const a of [-1,1]){
  const f=y+a*d*.44,step=w*.91/bays
  for(let i=0;i<=bays;i++){
   const xx=x+step*(i-bays*.5)
   post(xx,f,z+1,.51,h-1,pillar)
   post(xx,f,z+1,.7,.84,0xe3c593)
   box(xx,f,z+h-1.2,1.4,1.08,2.05,0x5c3927)
   box(xx,f,z+h-.49,2.68,.55,3.83,0x976c45)
   if(i===bays)continue
   const xx2=xx+.5*step
   box(xx2,f-a*d*.052,z+.42*h,step*.81,h*.47,.27,(i===(bays>>1))?0x211e1e:0x6d3028)
   if(w>22){
    const face=f-a*d*.052+a*.2
    box(xx2,face,z+.52*h,step*.7,.14*h,.19,0xb47a44)
    for(let b=-2;b<=2;b++)box(xx2+b*step*.14,face+a*.1,z+.52*h,.112,.153*h,.21,0x592d25)
    box(xx2,f,z+.18*h,step,.23,.42,bronze)
   }
   if(i%2===0||twin)lamp(xx2,f+.98*a,z+h*.7,.4)
  }
  for(let k=0;k<3;k++)box(x,f,z+h-k*.45,w+1,.34,2.86,k===1?bronze:0x632e1e)
  for(let j=0;j<5;j++)post(x+a*w*.446,y+(.17*j-.34)*d,z+1,.49,h-1,pillar)
 }
 const rise=min(d*.42,22)
 if(twin){
  wing(x,y,z+h,w*.65,d*.75,rise*.65,0x304450)
  box(x,y,z+h+rise*.36,w*.874,rise*.72,d*.81,pillar)
  for(const a of [-1,1]){
   box(x,y+a*d*.409,z+h+rise*.39,w*.85,rise*.32,.36,0x261f20)
   for(let i=-6;i<=6;i++)post(x+w*.069*i,y+a*d*.425,z+h,.46,rise*.72,pillar)
  }
  wing(x,y,z+h+rise*.72,w*.566,d*.626,rise,old?0x364751:0x223c48)
 }else wing(x,y,z+h,w*.634,d*.744,rise,old?0x4a5359:0x253c4c)
}
function gallery(x,y,z,w,rot=0){
 const u=cos(rot),v=sin(rot)
 checkFooting(x,y,z,rot?5.7:w,rot?w:5.7)
 const span=Math.ceil(w/4)
 box(x,y,z+.4,w,.83,5.7,chalk,rot)
 for(let i=0;i<=span;i++){
  const a=w*(i/span-.5)
  for(const side of [-1,1])post(x+a*u-side*1.98*v,y+a*v+side*1.98*u,z+.58,.25,4.75,vermilion)
  if(i%2)lamp(x+a*u+v*2,y+a*v-u*2,z+3.8,.29)
 }
 box(x,y,z+5.25,w,.52,5.7,wood,rot)
 for(let j=0;j<w;j+=12){
  const l=min(12,w-j),a=j+l/2-w/2
  put('roof',x+a*u,y+a*v,z+5.51,l*.71,2.2,4.11,ink,rot)
 }
}
function steps(x,y,z,h,d,w){
 const n=Math.ceil((h-z)*1.8)
 for(let i=0;i<n;i++){
  const t=(i+1)/n
  box(x,y+(i+.5)*d/n,z+(h-z)*t*.5,w,(h-z)*t,d/n+.08,i%3?0xb1a798:0xd4c1a5)
 }
 for(let s of [-1,1])beam([x+s*w*.5,y,z+.7],[x+s*w*.5,y+d,h+.7],.96,chalk,1.54)
}
// Three courts on the north-south climb. The former high gate stays low.
rampart(0,194,295,41,73,2)
rampart(0,260,270,88,90,1)
rampart(0,264,188,70,107,2,79)
rampart(0,268,148,48,120,1,103)
hall(0,268,120.26,124,44,24,15,true)
hall(0,195,73.25,53,19,12,9,false,true)
 // Two flights lead out of the old gate. They turn along the wall,
 // then land at two open breaks in the parapet.
 for(const a of [-1,1]){
  for(let i=0;i<64;i++){
   const l=4+i*.56, z=49+(i+1)*24.26/64
   box(a*l,168,z/2,.59,z,7.8,0xbcb098)
  }
  for(const f of [164.2,171.8])beam([a*4,f,49.65],[a*39.84,f,74],.55,chalk)
  box(a*41,169,36.61,8,73.22,11,0x797369)
  box(a*41,169,73.22,8.44,.12,11.1,chalk)
 }
 // Timber foregate. The underside is open between the two supports.
 for(const side of [-1,1])box(side*7.5,224,96,5,12,9.5,0x736d69)
 supports.push([0,224,102,20,10])
 box(0,224,101,20,2,10,0x8e8176)
 hall(0,224,102,18,8,7,5,false,true)
 gallery(0,233.5,107.23,21)

for(const a of [-1,1]){
 const x=a*63
 steps(x,182,73.25,90.25,34,15)
 steps(a*31,217,90.25,107.25,12,12)
 steps(a*20,230,107.25,120.26,14,11)
 gallery(a*108,179,73.22,59)
 gallery(a*131,198,73.22,28,PI/2)
 hall(a*105,200,73.24,27,13.5,9,5,false,true)
 for(let j=0;j<4;j++)pine(a*(47+2.1*j),181+rand()*7,73.22,2.55+rand()*1.45)
 // Alternate a long portico, open paving and a high corner pavilion.
 gallery(a*80,224,90.26,19)
 gallery(a*48,222,90.26,12)
 gallery(a*61,236,107.25,31)
 hall(a*85,249,107.25,15,14,12,3,true)
 gallery(a*85,278,107.25,31,PI/2)
 for(let k=0;k<3;k++)pine(a*(42+5*k),237+rand()*1.86,107.25,2.7+rand()*.93)
 for(let k=0;k<4;k++)pine(a*(112+5*k),222+rand()*1.86,90.25,2.7+rand()*.75)
 for(let k=0;k<5;k++)pine(a*(78+4*k),181+rand()*4,73.23,2.4+rand()*.76)
 for(let k=0;k<5;k++){
  box(a*(49+5*k),244.4,121.16,.76,2.21,.76,chalk)
  box(a*(49+5*k),244.4,122.37,1,.33,1,bronze)
 }

}
// West: long older wings with a low, sheltered court. East: a high pair of gates.
for(let a of [-1,1]){
 const east=a>0, dx=east?0:14
 rampart(a*130,258,54,63,104,0,61)
 rampart(a*158,226,49,62,86,1,27)
 rampart(a*196,221+dx,34,53,66,2,17)
 rampart(a*222,218+dx,22,37,49,1,7)
 hall(a*130,249+dx,104.25,36,21,east?20:14,5,true,!east)
 gallery(a*129,230.8,104.25,42)

 if(!east)gallery(-131,242,104.25,28)
 for(let j=0;j<4;j++)pine(a*(106+rand()*19),280+rand()*4,104.25,3.45+rand())

 hall(a*159,211,86.25,27,15,east?15:11,5,true,true)
 hall(a*196,215+dx,66.25,22,15,10,5,false,true)
 hall(a*222,218+dx,49.26,15,11,8,3,false,true)
 gallery(163*a,243,86.25,24,PI/2)
 gallery(a*109,268,104.25,16,PI/2)
 for(let i=0;i<7;i++)pine(a*(181+rand()*27),235+dx+rand()*6,66,2.55+rand()*2.46)
 for(let i=0;i<4;i++){
  if(east&&i===3)break
  const x=a*(a>0?153+i*22:154+i*24),y=180+dx*.5+i*1.7,z=60-5.8*i
  rampart(x,y,a>0?21.9:24,19,z,2,15)
  if(i===1||i===3||east&&i===2)hall(x,y,z+.22,16.8,10,8,3,false,true)
  else gallery(x,y,z+.22,21)
 }
}
// Deep back courts and loggias with a lower unbroken skyline.
rampart(0,318,154,29,86,1,36)
hall(-17,317,86.25,47,15,10,7,false,true)
for(let a of [-1,1]){
 gallery(59*a,316,86.25,29)
 rampart(a*108,315,57,45,77,2,32)
 hall(a*113,312,77.24,29,15,11,5)
 for(let i=0;i<5;i++)pine(a*(88+rand()*30),330,77,3+rand()*2)
 rampart(a*174,290,35,65,68,1,23)
 hall(a*171,272,68.25,17,12,11,3,true)
 gallery(a*169,295,68.24,21,PI/2)
}
for(const a of [-1,1]){
 gallery(49*a,296.9,107.25,64)
 gallery(119*a,298,90.25,26)
 for(let j=0;j<8;j++){
  const x=a*(6+9*j)
  box(x,292.74,112.2,.95,12.4,1.1,0x7b766d)
  box(x,292.94,118.42,1.37,.58,1.79,chalk)
 }
 for(let i=0;i<7;i++)pine(a*(42+5*i),323,86.25,2.1+rand()*1.48)
 for(let j=0;j<7;j++){
  const x=a*(87+j*7.5)
  box(x,338,65,1.21,23,1.6,0x686867)
  box(x,338,76.3,2.1,1.14,2.46,chalk)
 }
}
// Behind the great roof the wall descends by unequal courts. Each retains
// its own stair landing and the trees share its upper surface.
for(const [x,y,w,d,h] of [[-70,347,79,24,71],[3,344,63,21,76],[63,348,56,27,68],
 [122,350,52,24,55],[-144,344,60,25,57],[-189,323,26,29,52],
 [161,337,25,25,48],[201,287,28,43,47],[-203,287,28,38,49]]){
 rampart(x,y,w,d,h,h%3,14)
 if(w>55){
  hall(x-9,y,h+.25,24,11,8,5,false,true)
  for(const t of [10,16,21])pine(x+t,y,h+.25,3+rand()*1.55)
 }else gallery(x,y,h+.25,w-5)
}
// Broken buttresses and wooded berms along the two outer returns.
for(const side of [-1,1])for(let i=0;i<15;i++){
 const x=side*(233+3.5*sin(i*.5)),y=192+i*8.3
 if(streetGap(x,y)<7)continue
 const z=hillside(x,y)
 if(z<45)put('leaf',x,y,z-3,7+rand()*4,8+rand()*6,8,0x716d63,i)
}
}

// Forest skirts below the masonry, pockets of shade between streets.
for(const side of [-1,1])for(let j=0;j<190;j++){
 const x=side*(172+rand()*194),y=77+rand()*314
 if(streetGap(x,y)<2.7||lots.some(([a,b])=>hypot(x-a,y-b)<6.3))continue
 if(y>164&&y<330&&abs(x)<233||y>330&&y<366&&abs(x)<201)continue
 const z=roadBed(x,y)
 pine(x,y,z-.7,2.3+rand()*3)
}
straight=false
const slopeObjects=new Set()
const beforeSlope=new Map([...groups].map(([k,list])=>[k,list.length]))
straight=true
let stairSurface
{
 const {x,y,z,width}=ridge
 const cornice=0xa2aca7,granite=0x647379
 const tread=[0x8198a2,0x7c949b,0x7d909a,0x879fa4,0x74878e]
 const half=width/2
 function bed(a,b,h,tint){
  const foot=min(h,...[a,b].flatMap(u=>[-half,0,half].map(d=>roadBed(u,y+d))))-1.1
  box((a+b)/2,y,(foot+h)/2-.045,b-a+.003,h-foot-.09,width,granite)
  box((a+b)/2,y,h-.046,b-a+.004,.092,width+.046,tint)
 }
 function lampPost(a,h,side,edge){
  const v=edge+side*.17
  box(a,v,h-.37,.36,1.46,.44,granite)
  post(a,v,h+.22,.064,1.68,wood)
  beam([a,v,h+1.83],[a,v-side*.58,h+1.83],.076,wood)
  lamp(a,v-side*.46,h+1.57,.21)
 }
 // The two ends run into existing streets. Broad steps at the foot
 // give way to four winding flights.
 function approach(x0,x1,z0,z1){
  const n=Math.ceil((x1-x0)/.225),dx=(x1-x0)/n
  const levels=[z0]
  for(let i=1;i<n-1;i++){
   const high=max(...[x0+i*dx,x0+(i+1)*dx].flatMap(u=>[-half,0,half].map(v=>roadBed(u,y+v))))
   levels.push(Math.ceil((high+.055)/rise)*rise)
  }
  levels.push(z1)
  // Carry high points into the next stones in both directions, keeping
  // the joints at the existing streets within one step of the approach.
  for(let i=1;i<n-1;i++)levels[i]=max(levels[i],levels[i-1]-rise)
  for(let i=n-2;i>0;i--)levels[i]=max(levels[i],levels[i+1]-rise)
  for(let i=0;i<n;){
   let j=i+1
   while(j<n&&j-i<6&&abs(levels[j]-levels[i])<1e-6)j++
   bed(x0+dx*i,x0+dx*j,levels[i],tread[i%5])
   i=j
  }
 }
 approach(219.2,x-1.7,stepHeight(lanes[0],219.2,y)+.008,z)
 bed(x-1.7,x,z,tread[1])
 // Shallow courses of local stone, embedded in the prepared ground.
 function lot(b,v,h,w,d){
  box(b,v,h-.433,w,.74,d,0x696a5d)
  box(b,v,h-.068,w+.1,.136,d+.1,0x959681)
  for(const sign of [-1,1]){
   box(b,v+sign*d/2,h-.29,w+.016,.045,.02,0x474c46)
   box(b+sign*w/2,v,h-.29,.02,.045,d+.016,0x474c46)
  }
 }
 function fence(u,v,z,l){
  for(let i=0;i<=4;i++)post(u+l*i/4,v,z,.064,.68,red)
  for(const t of [.24,.62])box(u+l/2,v,z+t,l+.12,.086,.088,wood)
 }
 function tiles(u,v,h,w,d,r){
  put('roof',u,v,h-.13,w,r,d,0x643b29)
  put('roof',u,v,h,w,r,d,0x284655)
  box(u,v,h+.86*r,w*1.41,.125,.16,0x667c7b)
  for(const s of [-1,1]){
   const e=t=>[u+t*w,v+s*d,h+.29*r*abs(t)**5]
   for(let j=-6;j<6;j++)beam(e(j/6),e((j+1)/6),.087,0x8e9885)
   for(const t of [-1,1]){
    const tip=e(t)
    beam(tip,[tip[0]+t*.22,tip[1]+s*.19,tip[2]+.37],.085,0x867452)
   }
  }
 }
 function pavilion(b,v,h,storeys){
  if(storeys===1)cat(b+.68,v-1.66,h+.085,'calico',0x427364,'sit',1,-.77,.26)
  for(let i=0;i<storeys;i++){
   const z=h+3.34*i,r=2.02-i*.25
   box(b,v,z+.024,2*r+.74,.12,2*r+.64,0x90583b)
   for(const s of [-1,1]){
    for(const t of [-1,1]){
     const u=b+s*r,q=v+t*r
     post(u,q,z+.07,.127,2.94,0x993829)
     post(u,q,z+.07,.177,.29,0x545356)
     box(u,q,z+2.63,.38,.19,.78,wood)
     box(u,q,z+2.84,.89,.18,.51,red)
    }
    box(b,v+s*r,z+2.92,2*r+.75,.31,.27,wood)
    box(b+s*r,v,z+2.92,.27,.31,2*r+.75,wood)
    lamp(b+s*(r-.38),v-r,z+2.33,.235)
    if(i||s===(storeys===1?1:-1))fence(b-r,v+s*r,z+.09,2*r)
    for(const dz of [.29,.68])box(b+s*r,v,z+dz,.11,.096,r*2,wood)
   }
   if(i<storeys-1){
    box(b,v,z+1.49,2*r-1.1,2.94,2*r-1.1,0x673026)
    for(const s of [-1,1])for(let j=-2;j<=2;j++){
     box(b+j*.47,v+s*(r-.54),z+1.6,.36,1.08,.1,0xdba76b)
     box(b+s*(r-.54),v+j*.47,z+1.6,.1,1.08,.36,0xdba76b)
    }
    tiles(b,v,z+3.05,r+1.16,r+1.05,.71)
   }else tiles(b,v,z+3.07,r+1.16,r+1.05,2.42)
  }
 }
 function cup(u,v,z){
  post(u,v,z,.119,.052,0x244646)
  for(let j=0;j<10;j++)ring(u,v,z+.053+j*.013,.119+.113*Math.sqrt(j/9),j===9?cream:0x48847d)
  post(u,v,z+.143,.207,.013,0xab6933)
 }
 // A room reached from inside the shop. The shade over the lower window
 // doubles as the patch of grey tile just below the upstairs sill.
 function loft(b,v,z){
  const f=v-2.71,oak=0x73422e,rim=0xaa6641,ink=0x42271f
  const sill=z+.64
  for(let j=0;j<20;j++){
   // Leave an opening above the east stair.
   const cut=j>=8&&j<=12
   box(b-(cut?.54:0),v-2.85+.30*j,z-.083,cut?4.91:5.99,.164,.297,j%3?oak:0x804c38)
  }
  for(let j=0;j<15;j++){
   const t=(j+.5)/15
   box(b+2.34,v+2.4-3.01*t,z-3.04+3.04*(j+1)/15-.102,.77,.204,.202,j%2?oak:rim)
  }
  box(b,v+2.71,z+1.61,5.5,3.22,.16,oak)
  for(const s of [-1,1]){
   const x=b+2.68*s
   for(const q of [f,v,v+2.7])post(x,q,z,.125,3.31,ink)
   box(x,v+1.28,z+1.62,.14,3.25,2.74,0xb28051)
   box(x,v-1.34,z+.29,.16,.58,2.76,oak)
   for(const q of [sill,z+3.11]){
    box(x,v,q,.24,.17,5.78,oak)
    box(b,v+2.7*s,q,5.76,.16,.235,oak)
   }
   // Folded lattice screens leave the corner open.
   for(let j=0;j<2;j++){
    const u=b+s*(2.53-.144*j),q=f+.45
    box(u,q,z+1.88,.052,2.22,.88,j?0xd7b484:ink)
    for(let k=-3;k<=3;k++)box(u-s*.046,q+k*.14,z+1.88,.053,2.29,.026,oak)
    for(let k=-4;k<=4;k++)box(u-s*.046,q,z+1.88+k*.28,.054,.036,.88,oak)
   }
   for(const q of [f,v+2.71])box(x,q,z+3.18,.38,.26,.78,ink)
  }
  box(b,f,z+.29,5.36,.58,.16,oak)
  for(let j=0;j<6;j++)box(b,f+.025+.244*j,sill,5.35,.137,.242,[0xb57448,0xb67d50,0xaa7048][j%3])
  for(const dx of [-2.2,0,2.2])beam([b+dx,f+.11,z+.04],[b+dx,f+1.18,sill-.07],.12,ink)
  box(b,f+1.39,sill-.045,5.42,.197,.11,oak)
  for(let j=-7;j<=7;j++)box(b+j*.43,v,z+3.25,.106,.13,6.39,oak)
  tiles(b,v,z+3.32,3.93,3.25,1.86)
  // Half-round ridge caps with overlapping ends and a rising lip.
  for(let j=-17;j<=17;j++){
   const x=b+j*.177,rise=.105*(j/17)**6
   for(let k=0;k<4;k++){
    const q=f-.22-.37*k,h=z+.314+rise-.092*k
    box(x,q,h,.179,.048,.404,[0x536675,0x415e68,0x4e646d][(j+18+k*5)%3],0,.24)
    beam([x+.078,q+.20,h+.092],[x+.078,q-.20,h+.003],.069,0x78868a)
   }
   put('round',x,f-1.544,z+.024+rise,.077,.079,.077,0x475765,0,PI/2)
  }
  // The shaded channel between two tiles holds a few blades of grass.
  for(let j=0;j<7;j++){
   const a=j*2.4,u=b-.89,q=f-.884
   const end=[u+.092*cos(a),q+.088*sin(a),z+.384+.087*sin(4*a)]
   beam([u,q,z+.157],end,.013,j%2?0x7b992e:0x5d8238)
   beam(end,[end[0]+.087*cos(a),end[1]+.10*sin(a),end[2]-.024],.011,0xb1bd4d)
  }
  const floor=sill+.069
  cup(b-1.62,f+.79,floor)
  // A rolled bamboo blind with two hanging cords.
  put('round',b,f,z+2.99,.106,5.14,.126,0xb48550,0,0,PI/2)
  for(const s of [-1,1]){
   for(const dx of [0,.034,.068])put("ring",b+s*(1.73+dx),f,z+2.99,.11,.11,.11,ink,PI/2)
   const u=b+s*1.77
   post(u,f+.107,z+2.14,.012,.85,ink)
   ball(u,f+.107,z+2.12,.04,.069,.04,rim)
  }
  // An ink stone, a brush and a little stack of loose studies at the dry end.
  for(let j=0;j<4;j++)box(b+1.71,f+1.005,floor+.009+.016*j,.82,.016,.55,0xd4bd91,.02*j*j)
  box(b+2.22,f+.52,floor+.039,.28,.078,.37,0x323435)
  beam([b+1.73,f+.49,floor+.03],[b+2.35,f+.61,floor+.105],.029,0x8c542a)
  ball(b+1.68,f+.48,floor+.026,.079,.024,.024,ink,.19)
  // A local cat resting on its haunches, looking out of the south opening.
  cat(b+.37,f+.43,floor,'tabby',0x527772,'sit',1.06,-.16,-.42,1)
 }
 function teaHouse(b,v,h){
  // A low table and shallow cups sit under the open eaves.
  for(let j=0;j<21;j++)box(b,v-2.88+j*.287,h+.032,5.99,.066,.283,j%2?0x966444:0x8b593d)
  box(b,v-2.92,h+1.49,6,3,.16,0x67422c)
  for(const s of [-1,1]){
   for(let j=0;j<3;j++)post(b+s*2.73,v-2.63+2.56*j,h,.137,3.02,wood)
   box(b+s*2.8,v-.27,h+.45,.18,.83,5.23,0x623c27)
   box(b+s*2.8,v-1.94,h+1.61,.15,2.79,2,0x885635)
   for(let j=0;j<10;j++)box(b+s*2.81,v-.9+.19*j,h+1.73,.096,1.92,.044,wood)
   box(b+s*2.72,v-.15,h+2.87,.31,.31,6.03,wood)
   lamp(b+s*2.32,v+2.38,h+2.27,.287)
  }
  box(b,v+2.47,h+2.85,6.37,.32,.25,wood)
  loft(b,v,h+3.04)
  for(let j=-2;j<=2;j++){
   const u=b+j*.89
   box(u,v+2.51,h+2.33,.84,.8,.044,0x1d666a)
   box(u,v+2.51,h+2.012,.85,.044,.048,0xd5bb86)
   box(u,v-2.74,h+1.65,.74,1.7,.12,0xc08c55)
   for(const s of [-1,1])box(u+s*.18,v-2.64,h+1.65,.034,1.73,.05,wood)
  }
  // A pale cup on the projecting blue cloth, visible coming up the steps.
  const u=b-2.72,q=v+3.13
  beam([u,v+2.36,h+2.67],[u,q+.64,h+2.67],.086,wood)
  box(u,q,h+1.97,.045,1.31,.97,0x225862)
  for(const s of [-1,1])box(u,q+s*.421,h+1.98,.053,1.28,.024,cream)
  for(let j=0;j<6;j++)box(u,q,h+1.72+j*.045,.054,.047,.25+.057*j,cream)
  for(const s of [-1,1])for(let j=0;j<5;j++)box(u,q+s*.097+.04*sin(j),h+2.06+j*.049,.057,.061,.046,cream)
  table(b-.365,v-1.96,h+.07,4.21,.77,.58)
  for(let j=-2;j<=2;j++)cup(b-.365+j*.78,v-1.96,h+.65)
  table(b-.92,v+1.65,h+.07,1.78,.83,.31)
  cup(b-1.32,v+1.65,h+.38)
  cup(b-.53,v+1.65,h+.38)
  cat(b+1.18,v+1.45,h+.067,'ginger',0x376a74,'nap',1.18,-2.62)
 }
 function terrace({b,v,h:level,side,reach,edge,i,w,d}){
  lot(b,v,level,w,d)
  const depth=reach+.25,mid=edge+side*(reach-.13)/2
  lotBridge(b,mid,level,depth)
  if(i===2&&side<0)teaHouse(b,v,level)
  else if((i===1&&side>0)||(i===4&&side<0))pavilion(b,v,level,i===1?1:3)
  else{
   house(b,v+side*.51,level,5.22,4.2,i===3?3:side<0?1:2)
   const row=v-side*2.53
   for(let j=0;j<4;j++)box(b,row+side*(j-1.5)*.34,level+.033,5.69,.062,.33,j%2?0x987351:0x855f43)
   for(const s of [-1,1])post(b+s*2.34,row-side*.29,level,.09,2.23)
   box(b,row,level+2.21,5.94,.143,1.83,slate,0,side*.18)
   lamp(b+1.91,row,level+1.83,.227)
   if(i===3&&side>0)cat(b-.86,row,level+.065,'smoke',0xb46848,'curl',.95,.81)
   else for(let j=0;j<3;j++){
    const q=b-1.9+.38*j
    post(q,row,level+.06,.158,.205,0x864c31)
    for(let k=0;k<5;k++)put('leaf',q+.105*cos(k*2.4),row+.105*sin(k*2.4),level+.33+.05*k,.098,.169,.091,k%2?0x54754b:0x758642,k)
   }
  }
 }
 function lotBridge(b,mid,h,d){
  box(b,mid,h-.087,1.48,.168,d,0x898e84)
  for(const s of [-1,1]){
   const u=b+s*.69
   box(u,mid,h-.235,.11,.18,d,wood)
   if(d<.9)continue
   for(const t of [-1,1])post(u,mid+t*(d/2-.12),h-.06,.068,.77,wood)
   box(u,mid,h+.64,.074,.084,d,wood)
  }
 }
 // Build horizontal trapezoids between consecutive road normals.
 // The same cross-section terminates a tread and starts the next riser.
 const pts=[],tones=[]
 function pane(a,b,c,d,tint){
  const col=new T.Color(tint)
  for(const v of [a,b,c,a,c,d]){
   pts.push(v[0],v[2],-v[1]);tones.push(col.r,col.g,col.b)
  }
 }
 const xyz=(a,q,z)=>[a.x+a.nx*q,a.y+a.ny*q,z]
 function curb(a,b,l,r,z,base,cap,side){
  const A=xyz(a,l,z),B=xyz(b,l,z),C=xyz(b,r,z),D=xyz(a,r,z)
  const E=xyz(a,l,base),F=xyz(b,l,base),G=xyz(b,r,base),H=xyz(a,r,base)
  pane(A,B,C,D,cap)
  pane(E,F,B,A,side);pane(F,G,C,B,side);pane(G,H,D,C,side);pane(H,E,A,D,side)
 }
 let lastPost=-3,distance=0
 for(let j=0;j<trail.length-1;j++){
  const a=trail[j],b=trail[j+1],z=a.h,len=hypot(a.x-b.x,a.y-b.y)
  const step=j===0||a.step!==trail[j-1].step
  for(const d of [-half,0,half]){
   const A=xyz(a,d,z),B=xyz(b,d,z)
   if((B[0]-A[0])*(b.x-a.x)+(B[1]-A[1])*(b.y-a.y)<=0)throw Error('Folded tread '+j)
   for(const t of [0,.5,1]){
    const gap=z-roadBed(mix(A[0],B[0],t),mix(A[1],B[1],t))
    if(!(gap>.01&&gap<.85))throw Error('Turn clearance '+[j,d,t,gap])
   }
  }
  const split=((a.step%3)-1)*.32
  curb(a,b,-half,split,z,z-.88,tread[(a.step*3)%5],granite)
  curb(a,b,split,half,z,z-.88,tread[(a.step*3+1)%5],granite)
  const postHere=distance-lastPost>1.38||j===0
  for(const s of [-1,1]){
   const q=s*(half-.085),mid=(a.x+b.x)/2
   const door=plots.some(p=>p.side===s&&abs(mid-p.b)<1.02&&abs(a.y-p.edge)<1.65)
   const sideX=a.x+q*a.nx,sideY=a.y+q*a.ny
   const junction=alleys.some(l=>abs(sideY-l.v)<l.halfWidth+.28&&min(abs(sideX-l.a.x),abs(sideX-l.b.x))<.52)
   if(door||junction||sideX>251.7&&sideX<252.89&&abs(sideY-154.42)<1.25)continue
   curb(a,b,q-.093,q+.093,z+.145,z-.07,cornice,granite)
   const rail=(p,k)=>xyz(p,q,k+.696)
   const base=step&&j?trail[j-1].h:z
   beam(rail(a,base),rail(b,z),.084,0x70472c)
   if(postHere||j===trail.length-2){
    const [u,v]=xyz(a,q,z)
    box(u,v,(z+base)/2+.374,.119,.67,.119,wood)
   }
  }
  if(postHere)lastPost=distance
  distance+=len
 }
 const g=geo(pts)
 g.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 stairSurface=new T.Mesh(g,stones)
 stairSurface.castShadow=stairSurface.receiveShadow=true
 scene.add(stairSurface)
 for(const p of plots){
  terrace(p)
  if(p.i!==2)lampPost(p.b-1.36,p.h,p.side,p.edge)
 }
 for(const l of alleys){
  for(const t of l.steps){
   const w=t.end-t.x,u=(t.x+t.end)/2
   for(const x of [t.x,u,t.end]){
    for(const y of t.landing?[l.y0,l.v,l.y1]:[l.v-l.halfWidth,l.v,l.v+l.halfWidth]){
     const gap=t.h-roadBed(x,y)
     if(!(gap>.01&&gap<.85))throw Error('Side stair clearance '+[x,y,gap])
    }
   }
   const v=t.landing?(l.y0+l.y1)/2:l.v,d=t.landing?l.y1-l.y0:2*l.halfWidth
   box(u,v,t.h-.46,w+.003,.78,d,granite)
   box(u,v,t.h-.054,w+.005,.108,d,tread[2])
   if(!t.landing)for(const sign of [-1,1])
    box(u,l.v+sign*(l.halfWidth-.045),t.h+.05,w+.001,.11,.095,cornice)
  }
 }
 bed(278.8,280.4,summit,tread[0])
 approach(280.4,357.6,summit,stepHeight(lanes[3],357.6,y)+.008)
 for(let j=0;j<6;j++){
  const b=289+j*11.2,v=y+(j%3===1?-1:1)*5.62
  const level=roadBed(b,v)+.59
  const base=min(level,roadBed(b-4,v),roadBed(b+4,v))-2
  box(b,v,(level+base)/2,8.18,level-base,8.44,0x696658)
  house(b,v,level,7.68,5.95,1+j%2)
 }
 buildLedges(kit,paths[1],1)
 // Behind the first row of eaves, smaller courts step across the shoulder.
 for(const {b,v,h,w,d,n} of courts){
  lot(b,v,h,w,d)
  const salt=sin(b*3+v)
  // Doorsteps and old yard walls stop short of the shared stairs.
  if(salt<.41){
   box(b-w*.46,v,h+.32,.153,.64,d,0x957e68)
   box(b-w*.46,v,h+.67,.26,.098,d+.19,0x4b6258)
  }
  if(salt>.21){
   district.rope([b-1.94,v-2.39,h+1.72],[b+1.94,v-2.39,h+2.04],.19)
   for(let i=0;i<3;i++)box(b-.94+i*.47,v-2.39,h+1.39+i*.03,.438,.57,.038,[0xbd683c,0x357373,0xe3be81][i])
  }
  house(b+salt*.24,v,h,w-.97+.38*salt,d-.95+.22*salt,n)
  if(salt<-.18){
   const u=b+1.94
   box(u,v-.64,h+.88,1.22,1.76,3.12,0xc3935b)
   put('hip',u,v-.64,h+1.76,1.86,.78,.83,0x436167,PI/2)
  }else if(salt>.55){
   const u=b-1.67
   box(u,v,h+2.38*n+.57,1.76,2.48,2.76,0xb88354)
   put('hip',u,v,h+2.38*n+1.81,1.64,.93,1.33,0x435659,PI/2)
  }
 }

}

for(const [k,items] of groups)for(let j=beforeSlope.get(k)||0;j<items.length;j++){
 const u=items[j][0].elements[12]
 if(u<284.4)slopeObjects.add(items[j])
}
// Outcrops and vegetation have their own seed. Re-use their roots in the
// unbuilt view; re-sample the height after the shallow cuts are made.
const rawObjects=new Set()
function growSlope(field,wild){
 const offset=new Map([...groups].map(([k,list])=>[k,list.length]))
 let seed=36187
 const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function room(x,y){
  let r=nearestStreet(x,y).dist
  for(const p of occupied)r=min(r,gapToPlot(x,y,p))
  for(const p of plots)if((y-p.edge)*p.side>0&&(y-p.edge)*p.side<p.reach)r=min(r,abs(x-p.b)-.84)
  for(const l of alleys)if(x>l.a.x-1&&x<l.b.x+1)r=min(r,abs(y-l.v)-(abs(x-l.mid)<1.24?2:l.halfWidth))
  return wild?3:r
 }
 const at=(x,y)=>sampleSlope(x,y,field)
 // Expose the bedding in irregular groups where thin soil breaks away.
 for(let j=0;j<540;j++){
  const x=235+48*noise(),y=128+48*noise()
  const z=at(x,y),space=room(x,y)
  const gradient=hypot(at(x+.48,y)-at(x-.48,y),at(x,y+.48)-at(x,y-.48))
  const size=min(1.75,.46+.49*gradient,space*.75)
  if(size<.19||gradient<.83||cos(y*.72+.17*x)+sin(1.3*x-.3*y)<-.4)continue
  for(let i=0;i<3;i++){
   const r=size*(1-.21*i)
   put('leaf',x-.12*i*r,y+.08*i*r,z+(.2-.39*i)*size,.84*r,r*(.51+.26*noise()),1.03*r,
    [0x626964,0x737568,0x525957][(i+j)%3],.24*noise(),-.17,.34+.42*noise())
  }
 }
 // Broken moss, clumps of grass and low bushes at fissures.
 for(let i=0;i<1200;i++){
  const x=235+48*noise(),y=127+50*noise()
  if(cos(y*1.13-x*.32)+sin(.71*x+.85*y)<-.3)continue
  const r=min(.19+noise()**2*.69,room(x,y)*.63)
  if(r<.12)continue
  const z=at(x,y),a=2*PI*noise()
  for(let j=0;j<3;j++){
   const d=a+j*2.12
   put('leaf',x+.34*r*cos(d),y+.37*r*sin(d),z+(.19+j*.16)*r,
    r*.68,r*.58,r*.59,[0x295444,0x507039,i%3?0x73903d:0xb1ac50][j],a)
  }
 }
 for(const [x,y,r] of [[236.68,155.9,1.35],[243,171,1.38],[252.76,172,1.72],
  [248,136,1.86],[243,132.5,2.54],[265,131.5,1.86],[268,136.2,1.92],
  [265,169,2.1],[279,139.2,2.28],[274.6,174.3,2.62]]){
  const z=at(x,y)-.33
  beam([x,y,z],[x-r*.46,y,z+2.49*r],.16*r,0x504135)
  for(let j=0;j<6;j++){
   const t=j*2.4,u=x+r*(.64*cos(t)-.42),v=y+r*.71*sin(t),h=z+r*(1.53+.23*j)
   beam([x-.23*r,y,z+r*1.18],[u,v,h],r*.079,0x44332a)
   put('leaf',u,v,h,r*(.81+.15*noise()),r*.58,r*.85,
    [0x183d38,0x275449,0x37634a,0x487544,0x678840,0x9ca553][j],t)
  }
 }
 const items=wild?rawObjects:slopeObjects
 for(const [k,list] of groups)for(let j=offset.get(k)||0;j<list.length;j++)items.add(list[j])
}
growSlope(bare,true)
growSlope(settled,false)

const repair=teaWindow(scene,kit)
straight=false
// 小橘从席西边上来，东边的白爪猫留在原位。席面高出楼板 .039。
cat(-22.38,26.98,10.039,'tux',0xb86b37,'sit',.87,-.58,0,1,false,'sill')
const daily=neighbours(residents,paths,shutters.state)
const spark=[]
for(const [m] of groups.get('lamp')){
 const [x,h,z]=m.elements.slice(12)
 spark.push(x,h,z)
}
const dots=new T.BufferGeometry()
dots.setAttribute('position',new T.Float32BufferAttribute(spark,3))
const haloRange={value:2400}
const halos=new T.Points(dots,new T.ShaderMaterial({
 uniforms:{haloRange},
 transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`uniform float haloRange;
 void main(){
 vec4 loc=modelViewMatrix*vec4(position,1.);
 if(length(loc.xyz)>haloRange){gl_Position=vec4(2.,2.,2.,1.);return;}
 gl_Position=projectionMatrix*loc;
 gl_Position.z-=.00008;
 gl_PointSize=clamp(1850./max(1.,-loc.z),5.,94.);
 }`,
 fragmentShader:`void main(){
 float t=length(gl_PointCoord-.5);
 gl_FragColor=vec4(1.,.53,.16,exp(-t*7.4)*1.38);
 }`
}))
scene.add(halos)
// Partition near-field detail. Occluded districts need no sub-centimetre parts.
const districts=[]
for(const [key,items] of groups){
 const tiles=new Map()
 for(const entry of items){
  const e=entry[0].elements
  const scale=entry[0].getMaxScaleOnAxis()
  const thin=key==='box'&&Math.abs(entry[0].determinant())<.22&&scale<5
  const loftPart=abs(e[12]-259.05)<4&&abs(e[14]+130.82)<4.55&&e[13]>33.49
  const small=thin||['ball','ear','ring','round','silkLamp'].includes(key)||key==='box'&&scale<1.52
  const size=abs(e[12])<300&&abs(e[14])<216?32:116
  const k=(loftPart?'loft':small?'fine':'main')+size+':'+Math.floor(e[12]/size)+','+Math.floor(e[14]/size)+(slopeObjects.has(entry)?'/slope':rawObjects.has(entry)?'/raw':'')
  if(!tiles.has(k))tiles.set(k,[])
  tiles.get(k).push(entry)
 }
 for(const [k,chunk] of tiles){
  const mesh=new T.InstancedMesh(shapes[key],key==='lamp'?lit:key==='silkLamp'?lamplight:key==='home'?home:key==='roof'||key==='hip'?tilesMaterial:basic,chunk.length)
  chunk.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
  mesh.customDepthMaterial=depth
  mesh.castShadow=k.startsWith('loft')||!k.startsWith('fine')&&!['lamp','ring','ball','ear'].includes(key)
  mesh.receiveShadow=true
  mesh.computeBoundingSphere()
  mesh.boundingSphere.radius+=1
  mesh.userData.east=k.endsWith('/slope');mesh.userData.raw=k.endsWith('/raw')
  mesh.userData.fine=k.startsWith('fine');districts.push(mesh)
  scene.add(mesh)
 }
}
// An angular field for the sky plus low, independent banks of mist over the slope.
const slant={value:0},weather={value:0},dusk={value:0},fallRange={value:790}
const noiseGL=`
float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float val(vec2 p){vec2 f=fract(p),q=f*f*(3.-2.*f),i=floor(p);
 return mix(mix(hash(i),hash(i+vec2(1,0)),q.x),mix(hash(i+vec2(0,1)),hash(i+1.),q.x),q.y);}
float fb(vec2 p){float c=0.,w=.54;for(int i=0;i<6;i++){c+=w*val(p); p=mat2(1.6,1.2,-1.2,1.6)*p+9.1;w*=.5;}return c;}
`
const dome=new T.Mesh(new T.SphereGeometry(2200,36,18),new T.ShaderMaterial({
 uniforms:{dusk,weather,slant},side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:noiseGL+`
 varying vec3 d;uniform float dusk,weather,slant;void main(){
 vec3 v=normalize(d);float t=max(0.,v.y);
 vec2 p=v.xz/(t+.17)*2.3;
 p+=vec2(.72,-.81);
 float g=fb(p),b=fb(p+vec2(-.13,.04));
 float c=smoothstep(.33,.58,g);
 vec3 color=mix(vec3(1.,.957,.84),vec3(.09,.34,.59),smoothstep(.0,.54,t));
 color=mix(color,mix(vec3(1.,.988,.9),vec3(.28,.43,.62),smoothstep(.41,.75,b)),c);
 color+=.23*smoothstep(.025,.12,g-b);
 float gap=length(v-normalize(vec3(-.51,.31,-1.)));
 color=mix(color,vec3(.21,.33,.495),smoothstep(.43,.81,g)*.49);
 color+=vec3(1.,.78,.49)*(.99*exp(-gap*7.)+.167*exp(-gap*2.));
 color=mix(vec3(.84,.905,.92),color,smoothstep(.0,.085,t));
 vec3 midnight=mix(vec3(.195,.30,.46),vec3(.013,.039,.126),t*1.8)-c*.036;
 midnight+=smoothstep(.9982,1.,hash(floor(v.xy*482.)))*.68*(1.-c);
 // A single moon, fixed in the sky for every eye and for the river mirror.
 float moon=length(v-normalize(vec3(.245,.30,-1.)));
 midnight+=vec3(.38,.55,.74)*(.39*exp(-8.*moon)+.63*exp(-44.*moon));
 midnight+=vec3(1.,.94,.79)*(1.-smoothstep(.022,.0238,moon))*(1.-.25*c);
 // A sunlit bank swelling above the far shore. Model the scalloped edge
 // in angular coordinates so that it stays put in the river reflection.
 if(v.z>.0&&t<.68){
  vec2 q=vec2(atan(v.x,v.z),t);
  float crag=fb(q*18.+4.);
  float lobes=fb(q*6.8+2.);
  float cloud=length((q-vec2(-.45,.194))*vec2(.81,1.))-.21;
  cloud=min(cloud,length(q-vec2(-.24,.138))-.127);
  cloud=min(cloud,length(q-vec2(-.71,.119))-.13);
  cloud=min(cloud,length((q-vec2(.14,.066))*vec2(.39,1.))-.104);
  cloud+=.119*(lobes-.5)+.047*(crag-.51);
  float rim=1.-smoothstep(.0,.012,-cloud);
  float roll=smoothstep(.15,.87,.53+.72*cloud+1.1*(t-.18)+.74*(crag-.5)+.51*(lobes-.45));
  vec3 bank=mix(vec3(.37,.52,.71),vec3(1.,.987,.92),roll);
  bank+=vec3(.26,.22,.18)*rim;
  color=mix(color,bank,(1.-smoothstep(-.004,.006,cloud))*smoothstep(.0,.07,t));
 }
 float west=weather*smoothstep(.42,.94,-v.x);
 float rain=west*(1.-smoothstep(.05,.44,t));
 color=mix(color,mix(vec3(.39,.52,.64),vec3(.19,.26,.38),c),rain*.89*smoothstep(.0,.1,t));
 float edge=pow(1.-clamp(t,0.,1.),3.);
 vec3 glow=mix(vec3(1.,.79,.51),vec3(1.,.42,.185),step(0.,slant));
 color=mix(color,color*vec3(.91,.67,.71)+glow*edge*.34,abs(slant)*.75);
 color+=glow*pow(max(0.,dot(v,normalize(vec3(-slant,.28,.42)))),18.)*abs(slant)*.79;
 gl_FragColor=vec4(mix(color,midnight,dusk),1.);
 }`
}))
dome.renderOrder=4;dome.frustumCulled=false;scene.add(dome)
const veil=new T.ShaderMaterial({uniforms:{dusk},transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`varying vec2 st;varying float dist;void main(){st=uv;vec4 v=modelViewMatrix*vec4(position,1.);dist=-v.z;gl_Position=projectionMatrix*v;}`,
 fragmentShader:noiseGL+`
 varying vec2 st;varying float dist;uniform float dusk;
 void main(){
 float a=clamp(1.-length((st-.5)*2.),0.,1.);
 float v=smoothstep(.17,.71,fb(st*vec2(7.,2.4)))*pow(a,1.35);
 gl_FragColor=vec4(mix(vec3(.88,.952,1.),vec3(.24,.39,.60),dusk),smoothstep(16.,120.,dist)*v*.45);
 }`})
for(let [x,y,h,w,d] of [[0,286,99,690,44],[-164,174,66,320,35],[151,135,54,251,32],[-104,93,49,185,23],[80,177,139,168,44],[-244,1,24,254,21],[0,290,153,335,49],[249,35,36,235,26],[0,151,82,262,31]]){
 const m=new T.Mesh(new T.PlaneGeometry(w,d),veil)
 m.position.copy(point(x,y,h));m.rotation.z=.07;scene.add(m)
}
// Project cloud light onto the same world coordinates for stone, trees and roofs.
function sunlight(shader){
 shader.uniforms.sash={get value(){return shutters.state.fraction}}
 shader.uniforms.slant=slant;shader.uniforms.dusk=dusk;shader.uniforms.fallRange=fallRange;shader.uniforms.weather=weather
 shader.vertexShader='#ifdef WET_TILE\nattribute float band;varying float linework;\n#endif\nvarying vec3 facade;varying vec3 wp;\n'+shader.vertexShader.replace('#include <project_vertex>',`
 vec4 loc=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 loc=instanceMatrix*loc;
 #ifdef WET_TILE
  linework=band;
  facade=vec3(position.x*length(instanceMatrix[0].xyz),position.z*length(instanceMatrix[2].xyz),
   dot(instanceMatrix[3].xz,vec2(.23,.63)));
 #endif
 #ifdef PAPER_WINDOWS
  float along=abs(normal.x)>.5?position.z:position.x;
  facade=vec3(along+.5,(.5-position.y)*length(instanceMatrix[1].xyz),
   dot(instanceMatrix[3].xz,vec2(.5191,.1891))+.15*normal.z);
 #endif
 #endif
 wp=(modelMatrix*loc).xyz;
 #include <project_vertex>`)
 shader.fragmentShader='#ifdef WET_TILE\nvarying float linework;\n#endif\nvarying vec3 facade;varying vec3 wp;uniform float dusk,fallRange,weather,slant,sash;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 float u=wp.x+.556*wp.y+wp.z*.10;
 float field=.04+cos(u*.042-1.92)+.44*cos((wp.z-.64*wp.y)*.079)+.24*sin(u*.113);
 float openGround=length((wp.xz+vec2(0.,72.))*vec2(.00225,.0032));
 field=mix(field,.035+.32*sin(dot(wp.xz,vec2(.013,.017))),smoothstep(.68,1.18,openGround));
 // A break in the clouds reaches the eastern slope. Project it along
 // the same sunlight vector onto walls, trees and the steps below.
 vec2 gap=wp.xz+vec2(.62,-.64)*(wp.y-31.)-vec2(260.,-151.);
 float opening=.52+.16*sin(gap.x*.48+gap.y*.35)-2.*smoothstep(.68,1.3,length(gap*vec2(.032,.037)));
 float ray=smoothstep(-.32,.58,max(field,opening));
 // Broken sunlight under the market roofs and the old tree.
 vec2 market=wp.xz-vec2(-22.,-21.);
 float fishlight=1.-smoothstep(1.,5.,abs(market.y));
 fishlight*=1.-smoothstep(14.,20.,abs(market.x));
 float waterLight=cos(wp.x*1.2+wp.z*.48+slant*1.9)+.28*sin(wp.z*3.+.71*wp.x);
 ray=max(ray,fishlight*(.45+.5*smoothstep(-.85,.43,waterLight)));
 float garden=1.-smoothstep(7.,14.,distance(wp.xz,vec2(63.,-588.)));
 ray=max(ray,garden*(.52+.34*cos(wp.x*1.6+wp.z*.44+slant)));

 vec2 lane=wp.xz+vec2(.62,-.64)*(wp.y-27.);
 float pool=1.-smoothstep(1.35,5.2,length((lane-vec2(7.,-87.))*vec2(.76,1.7)));
 float noon=1.-smoothstep(2.,7.,length((lane-vec2(-24.,-88.))*vec2(.68,1.6)));
 float wall=1.-smoothstep(4.,11.,length((lane-vec2(-8.,-117.))*vec2(.7,1.2)));
 ray=max(ray,max(.89*noon,.77*wall));
 ray=mix(ray,.1+.84*pool,1.-smoothstep(3.,6.,length(lane-vec2(8.,-88.))));
 #ifdef USE_INSTANCING
 // Vary the broad courses of grey masonry, leaving wood and cloth alone.
 vec3 stone=vColor.rgb;
 if(abs(stone.r-stone.b)<.076&&stone.r>.115&&stone.r<.57){
  vec2 uv=vec2(wp.x+wp.z,wp.y)*vec2(.59,1.44);
  uv.x+=.5*mod(floor(uv.y),2.);
  vec2 edge=abs(fract(uv)-.5);
  float fade=1.-smoothstep(.03,.58,max(fwidth(uv.x),fwidth(uv.y)));
  float seam=smoothstep(.435,.5,max(edge.x,edge.y));
  float course=fract(sin(dot(floor(uv),vec2(9.15,16.77)))*179.41);
  outgoingLight*=1.-fade*(seam*.38+.15-.25*course);
 }
 #endif
 float grain=fract(sin(dot(floor(wp*3.),vec3(14.13,43.1,17.))) * 2819.);
 outgoingLight*=mix(mix(vec3(.19,.3,.53),vec3(1.56,1.40,1.20),ray),vec3(.72,.84,1.),dusk)*(.94+.12*grain);
 outgoingLight+=vec3(.004,.013,.028)*(1.-dusk)*(.5+.5*ray);
 // Soft light reaches the trunk through many small openings.
 vec2 fleck=wp.xz+wp.y*vec2(.42,-.38);
 float spots=.39+.23*cos(dot(fleck,vec2(4.,2.3)))+.31*cos(dot(fleck,vec2(2.7,-4.3)))+.13*sin(fleck.x*14.);
 float sunspots=smoothstep(.54,.81,spots);
 outgoingLight+=garden*(1.-dusk)*(.031+sunspots*.133)*vec3(1.,.83,.42);
 #ifdef PAPER_WINDOWS
 // Unequal panels, shutters, aged plaster and rain-darkened timber.
 float age=fract(sin(facade.z)*526.457);
 float count=3.+floor(4.*age);
 vec2 uv=vec2(facade.x*count,facade.y/2.68);
 vec2 grid=abs(fract(uv)-.5);
 float warm=fract(sin(floor(uv.y)*15.+facade.z)*3125.);
 float panel=fract(sin(dot(floor(uv),vec2(.78,17.))+facade.z)*171.47);
 float width=.266+.137*age;
 float mask=(1.-smoothstep(width-.018,width+.018,grid.x))*
  (1.-smoothstep(.177+warm*.063,.199+warm*.063,grid.y))*step(.085,panel);
 float frame=(1.-smoothstep(width+.025,width+.043,grid.x))*(1.-smoothstep(.255,.281,grid.y));
 float trim=max(frame,step(.457,grid.x)*step(.41,age));
 float weathering=sin(wp.x*5.+wp.z*3.1)+.46*cos(wp.z*4.-wp.y*7.);
 outgoingLight*=1.-(.43+.22*age)*trim;
 outgoingLight*=mix(vec3(1.),vec3(.46,.55,.35),smoothstep(.35,1.,age)*(.52+.31*weathering));
 float light=step(.51,warm)*step(.22,fract(sin(facade.z+floor(uv.x)*8.)*177.));
 vec3 paper=mix(vec3(.053,.035,.034),vec3(.62,.36,.128),.19+.11*warm)*(1.-.9*dusk);
 paper+=dusk*light*vec3(1.,.43,.104)*(.46+warm);
 float close=1.-smoothstep(15.,75.,distance(cameraPosition,wp));
 vec3 glint=mix(vec3(.037,.052,.061),vec3(.23,.225,.174),warm);
 paper=mix(paper,glint,(1.-dusk)*(.37+.49*panel));
 paper*=1.-.46*(1.-dusk)*(1.-ray);
 vec2 lattice=abs(fract(uv*vec2(5.,9.))-.5);
 float bars=smoothstep(.409,.489,max(lattice.x,lattice.y));
 paper*=1.-close*.71*bars;
 paper*=mix(.57,1.,smoothstep(.08,.2,panel));
 outgoingLight=mix(outgoingLight,paper,mask);
 outgoingLight*=1.-.57*smoothstep(.435,.476,grid.y);
 #endif
 // The shower darkens the west. Wet tiled roofs catch the sky on the lit edge.
 float laneRain=weather*(1.-smoothstep(4.,17.,abs(cameraPosition.x)))*(1.-smoothstep(49.,60.,abs(cameraPosition.z+66.)));
 float storm=max(laneRain,weather*smoothstep(115.,480.,-wp.x+.16*wp.z));
 outgoingLight=mix(outgoingLight,vec3(.69,.77,1.)*dot(vec3(.29,.57,.14),outgoingLight),.57*laneRain);
 outgoingLight*=1.-storm*.72;
 #ifdef WET_TILE
 // Rows of fired tiles. Some have been relaid in short runs.
 vec2 tileUV=facade.xy*vec2(4.6,3.7);
 float detail=1.-smoothstep(.29,1.,length(fwidth(tileUV)));
 float ridges=.88+.221*cos(6.283*tileUV.x);
 float repair=fract(sin(dot(floor(tileUV*vec2(.21,.4)),vec2(3.65,7.51))+facade.z)*263.);
 float fired=fract(sin(dot(floor(tileUV),vec2(7.14,5.28)))*98.4);
 float old=fract(facade.z*2.);
 outgoingLight*=mix(vec3(.71,.75,.83),vec3(1.19,1.17,1.03),old);
 outgoingLight*=mix(1.,ridges*(.91+.23*fired)*(1.-.31*step(.85,fract(tileUV.y))),detail);
 outgoingLight+=vec3(.029,.025,.016)*step(.875,repair)*detail*(1.-dusk);
 vec3 n=inverseTransformDirection(normal,viewMatrix);
 vec3 viewDir=normalize(cameraPosition-wp);
 vec3 h=normalize(normalize(vec3(-155.,250.,160.))+viewDir);
 float sheen=pow(clamp(dot(n,h),0.,1.),34.);
 outgoingLight+=weather*(1.-dusk)*(1.-storm)*vec3(.81,.89,1.)*(.06+.99*ray*sheen);
 if(linework>.5){
  outgoingLight=mix(outgoingLight,linework>1.5?vec3(.082,.032,.024):vec3(.26,.24,.199),.58-.31*dusk);
 }else if(!gl_FrontFacing){
  float stave=step(.81,fract(facade.x*1.86));
  outgoingLight=mix(outgoingLight,vec3(.115,.047,.022)*(.44+.22*stave),.53*detail);
 }
 #endif
 #ifdef USE_COLOR
 // Warm light reflected off wood in the stairwell. The two leaves
 // project separate moving patches on the woven mat under the window.
 vec3 room=wp-vec3(-21.52,8.2,-28.15);
 if(all(lessThan(abs(room),vec3(4.37,4.31,2.91)))){
  vec3 bulb=wp.y<6.7?vec3(-21.57,5.98,-28.63):wp.y<9.88?vec3(-18.31,8.22,-29.5):vec3(-24.88,11.73,-28.89);
  float nearLamp=1.-smoothstep(.2,4.,distance(wp,bulb));
  outgoingLight+=vColor.rgb*vec3(1.,.67,.38)*(.24+.49*nearLamp)*(.93+grain*.14);
  vec2 uv=vec2(wp.x+23.06+slant*(wp.z+25.78)*.41,wp.y-10.3-(wp.z+25.78)*(.66-.25*abs(slant)));
  float leaf=abs(uv.x)-1.67*sash;
  vec2 bars=abs(fract(vec2((leaf-.913)/.15,(uv.y-.88)/.27))-.5);
  float light=mix(1.,.09+.67*smoothstep(.05,.185,min(bars.x,bars.y)),smoothstep(-.045,.045,leaf));
  light*=smoothstep(.26,.35,-wp.z-25.78)*(1.-smoothstep(1.64,1.9,abs(uv.x)))*(1.-smoothstep(.76,1.,abs(uv.y-.88)));
  outgoingLight+=vColor.rgb*light*mix(vec3(1.5,1.03,.47),vec3(.17,.37,.65),dusk)*(1.-.65*weather);
 }
 if(all(lessThan(abs(wp-vec3(259.05,33.7,-130.82)),vec3(3.08,3.17,3.09)))){
  outgoingLight+=vColor.rgb*vec3(.34,.23,.13)*(1.-.47*dusk);
 }
 #endif
 float falloff=smoothstep(fallRange,fallRange+550.,distance(cameraPosition,wp));
 outgoingLight=mix(outgoingLight,mix(vec3(.68,.8,.84),vec3(.023,.061,.133),dusk),falloff);
 #include <opaque_fragment>`)
}
tilesMaterial.onBeforeCompile=home.onBeforeCompile=basic.onBeforeCompile=stones.onBeforeCompile=sunlight
function atmosphere(dark){dusk.value=dark?1:0}
// Sun through high cloud. Parallel shafts have finite depth and can be
// hidden by both the mountain and the eaves when the observer descends.
const shafts=new T.ShaderMaterial({uniforms:{dusk},transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`varying vec2 st;varying float dist;
 void main(){st=uv;vec4 p=modelViewMatrix*vec4(position,1.);dist=-p.z;gl_Position=projectionMatrix*p;}`,
 fragmentShader:noiseGL+`
 varying vec2 st;varying float dist;uniform float dusk;
 void main(){
 float x=st.x;
 float fall=sin(st.y*3.14159)*sin(3.14159*x)*(.63+.79*val(st*5.));
 float density=pow(fb(vec2(x*6.,.27)),2.)+.04*val(vec2(x*180.,.2));
 gl_FragColor=vec4(1.,.91,.71,fall*density*smoothstep(14.,160.,dist)*(1.-dusk)*.29);
 }`,blending:T.AdditiveBlending})
for(const [x,y,h,r] of [[-16,101,100,156],[110,31,62,47],[-26,195,163,103],[-100,-34,34,116]]){
 const g=new T.PlaneGeometry(r,300)
 g.applyMatrix4(new T.Matrix4().makeShear(0,0,-.62,.64,0,0))
 const beamMesh=new T.Mesh(g,shafts)
 beamMesh.position.copy(point(x,y,h))
 beamMesh.renderOrder=5;scene.add(beamMesh)
}

// Several thin curtains, anchored over the same group of streets in every view.
const curtain=new T.ShaderMaterial({uniforms:{dusk,weather},transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`varying vec2 pos;void main(){pos=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:noiseGL+`
 varying vec2 pos;uniform float dusk,weather;
 void main(){
  float v=pos.x+.034*pos.y;
  float column=fb(vec2(v*16.,pos.y*.86));
  float streak=val(vec2(v*130.,pos.y*1.3));
  float taper=smoothstep(0.,.15,pos.x)*smoothstep(0.,.17,1.-pos.x);
  float fade=smoothstep(0.,.1,pos.y)*smoothstep(.0,.58,1.-pos.y);
  gl_FragColor=vec4(mix(vec3(.37,.49,.61),vec3(.06,.11,.2),dusk),weather*taper*fade*(.22+.46*column+.17*streak));
 }`})
const shower=new T.Group()
for(let k=0;k<4;k++){
 const m=new T.Mesh(new T.PlaneGeometry(580-k*73,370+k*14),curtain)
 m.position.copy(point(-282-k*68,164+36*k,158))
 m.rotation.y=1.44-.08*k
 shower.add(m)
}
scene.add(shower)
const glow=new T.PointLight(0xffa053,0,14)
scene.add(glow)
let dragging=false,current=54,night=true,pins=false,frame=0
const buttons=[],markers=[]
// Outer streets follow terrain directly. The older streets use the stepped deck.
function anchor(i,x,y){
 if(i===6||i===7)return [x,y,H(y)]
 if(i===54)return [x,y,tide]
 if(i>=52)return [x,y+bend(x,y),H(y)]
 if(i===49||i===50)return [x,y,tide]
 if(i>=37)return [x,y,ridge.z]
 if(i===35)return [x,y,roadBed(x,y)]
 if(i===0||i===17||i===29)return [x,y,tide]
 return i>=21?[x,y,hillside(x,y)]:[x,y+bend(x,y),H(y)]
}
places.forEach(([name,area,txt,ref,x,y],i)=>{
 let b=document.createElement('button')
 b.innerHTML='<em>'+String(i+1).padStart(2,'0')+'</em>'+name
 b.onclick=()=>look(i);$('#list').append(b);buttons.push(b)
 if([1,2,4,6,8,9,10,12,13,15,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37].includes(i)){
  let pin=document.createElement('button');pin.className='pin';pin.textContent=name;pin.onclick=b.onclick
  $('#markers').append(pin);const [px,py,z]=anchor(i,x,y);markers.push([pin,point(px,py,z+(i===15?105:4))])
 }
})
const rainLane=mountLane(scene,renderer,software,deck)
const backdrop=software?null:still(renderer,scene,cam)
const route=promenade(trail)
const stroll={active:false,running:false,fast:true,direction:1,d:0,yaw:0,pitch:0}
const pick=$('#pick'),action=$('#action')
let choice=0,reverse=false,windTime=0,lift=0,goal=0,previous=0,dirty=true
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
$('#trail').setAttribute('d',route.path)
$('#prints').setAttribute('d',route.path)
$('#prints').setAttribute('stroke-dasharray',route.end)
$('#seek').max=route.end
function faceFlag(i){
 choice=i
 for(const [k,b] of [...pick.children].entries()){
  b.classList.toggle('on',2-k===choice)
  b.setAttribute('aria-pressed',2-k===choice)
 }
 wind.set(0,false,choice)
 draw(false)
}
for(const [k,b] of [...pick.children].entries())b.onclick=()=>faceFlag(2-k)
faceFlag(0)
function run(play){
 stroll.running=play
 $('#run').textContent=play?'停一停':stroll.fast?'跑起来':'走起来'
 $('#speed').textContent=stroll.fast?'慢走':'快跑'
 previous=0
 draw()
}
function routeEye(){
 const {direction,d,yaw,pitch}=stroll
 const p=route.view(d,direction,yaw,pitch)
 cam.position.copy(point(p.x,p.y,p.h));control.target.copy(point(...p.aim));cam.lookAt(control.target)
 $('#here').setAttribute('cx',p.x);$('#here').setAttribute('cy',-p.y)
 $('#prints').setAttribute('stroke-dashoffset',route.end-d)
 $('#step').textContent=p.step+' / 160 级'
 $('#stop').textContent=p.step<30?'入山巷':p.step<48?'歇脚亭':p.step<73?'沿屋石巷':p.step<90?'香盏肆':p.step<120?'屋后窄阶':p.step<143?'第三弯':'阁下'
 $('#seek').value=d
 if(night)nearestLamp()
}
function nearestLamp(){
 const {x,y,z}=cam.position
 if(indoors(x,-z,y)){
  // Bounce from the lanterns at the landing and the upper doorway.
  glow.color.set(0xffd59b)
  if(y<9.92&&x>-20.54){
   glow.position.set(-18.73,y+1.22,-27.74)
   glow.intensity=4.55
  }else{
   glow.position.set(-22.65,y<9.92?6.19:11.62,-28.59)
   glow.intensity=night?4.74:5.81
  }
  return
 }
 glow.color.set(0xffa053)
 let closest=12*12
 for(let i=0;i<spark.length;i+=3){
  const r=(spark[i]-cam.position.x)**2+(spark[i+1]-cam.position.y)**2+(spark[i+2]-cam.position.z)**2
  if(r<closest){closest=r;glow.position.fromArray(spark,i)}
 }
 const room=inTea(x,-z,y)
 glow.intensity=night&&closest<144?6:room&&closest<25?hour===2?4.2:1.95:0
}
// Keep manual travel separate from both the orbit camera and guided walk.
const freeView=-3
let returnView=54,walkingKeys=false,ground
let trip
let airborne,adjacent,localPlay,breath,paceTimer,hour=3,flowing=false,marketArrival
const pad=$('#pad'),near=$('#near'),outlet=$('#outlet')
function outings(open){
 outlet.hidden=!open
 $('#outings').setAttribute('aria-expanded',String(open))
 $('#outings').classList.toggle('on',open)
 if(open){$('#panel').hidden=true;pauseTravel();if(stroll.running)run(false)}
}
$('#outings').onclick=()=>outings(outlet.hidden)
function option(id,label){
 const b=$(id)
 b.hidden=!label
 if(label&&b.textContent!==label)b.textContent=label
}
function nearby(){
 const {x,z,feet}=free.p
 const at=(u,v,h,d)=>hypot(x-u,z+v,feet-h)<d
 adjacent=nearestStep(paths,x,-z,feet)
 localPlay=null
 if(airborne||free.p.clearance>.28){adjacent=null;near.hidden=true;return}
 const next=adjacent?.path[adjacent.index+1],back=adjacent?.path[adjacent.index-1]
 option('#down',back&&'Q · 回到'+back[3])
 option('#hop',next&&'空格 · 跳到'+next[3])
 if(trip?.following){
  adjacent=null
  option('#down',null);option('#hop',null)
  localPlay='follow'
  option('#join',reducedMotion.matches?'E · 跟上小橘':trip.paused?'E · 继续跟随':'E · 停下来')
  near.hidden=false
  return
 }
 if(!adjacent){
  if(at(windowX,26.64,10,2.51)&&feet>=9.95&&-z>=25.96&&indoors(x,-z,feet))localPlay='window'
  if(inTea(x,-z,feet)&&feet>33.52&&at(tea.x-.88,129.56,33.93,2.93))localPlay='repair'
  if(at(8,88,27,4))localPlay=8
  if(at(-12,110,37,5.3))localPlay=10
 }
 if(localPlay==='repair'){
  option('#join','E · '+repair.label)
  near.hidden=false
  return
 }
 option('#join',localPlay==='window'?(shutters.state.open?'E · 合上木窗':'E · 推开木窗'):localPlay===8?(goal?'送下来':'吊上桌'):localPlay===10?(windTime?'风来了…':'等一阵风'):null)
 near.hidden=!adjacent&&localPlay===null
}
function jump(direction){
 if(!adjacent||airborne||current!==freeView)return
 outings(false)
 const {path,index}=adjacent,to=path[index+direction]
 if(!to)return
 pauseTravel()
 const from=[free.p.x,-free.p.z,free.p.feet]
 // Lead the eye towards the next foothold. At an exit, look back
 // across the lived-in street, or down at the cats in the shade.
 const next=path[index+direction*2]
 const [yaw,tilt]=next?[
  Math.atan2(next[0]-from[0],next[1]-from[1]),
  Math.atan2(next[2]-to[2]-(path===paths[1]?.46:.79),hypot(next[0]-to[0],next[1]-to[1]))
 ]:(direction>0?[[-1.995,-.068],[2.73,-.14],[2.54,-.49]]:[[-1.37,.09],[.14,.12],[2.15,-.36]])[paths.indexOf(path)]
 const angle=yaw-free.p.yaw
 airborne={arc:jumpArc(from,to),elapsed:0,yaw:free.p.yaw,pitch:free.p.pitch,
  turn:Math.atan2(sin(angle),cos(angle)),look:tilt}
 $('#foot').disabled=true
 if(reducedMotion.matches)leap(0)
 previous=performance.now()
 draw()
}
function leap(dt){
 const j=airborne
 j.elapsed+=dt
 const t=reducedMotion.matches?1:min(1,j.elapsed/j.arc.duration)
 const [x,north,feet]=j.arc.at(t*j.arc.duration)
 const ease=t*t*(3-2*t)
 free.turn(j.yaw+ease*j.turn,mix(j.pitch,j.look,ease))
 Object.assign(free.p,{x,z:-north,feet,flying:false,clearance:0})
 cam.position.y=feet+.64
 if(t===1){airborne=null;$('#foot').disabled=false;travelMode()}
 else freeEye()
 return true
}
$('#hop').onclick=()=>jump(1)
$('#down').onclick=()=>jump(-1)
$('#join').onclick=()=>{if(localPlay!==null){act();nearby()}}
function startLane(number){
 const [x,y,h,yaw,pitch]=[
  [...paths[0][0].slice(0,3),-1.24,.091],
  [...paths[1][0].slice(0,3),.94,.52],
  [...paths[2][0].slice(0,3),-.66,.12],
  [-16.39,-139.92,-5.312,-1.97,-.053],
  [-19.50,23.58,4,-.095,.13],
  [-22.27,28.732,10,-2.91,.016],
  [tea.x+.28,tea.north+3.47,tea.floor,2.87,.008],
  [tea.x-.95,tea.north-.15,tea.floor+3.44,cam.aspect<1?2.937:3.11,.005]
 ][number]
 const saved=current===freeView?returnView:current
 if(number===0)marketArrival=performance.now()/1000
 look([2,37,28,49,2,2,40,46][number],true)
 returnView=saved
 Object.assign(free.p,{x,z:-y,feet:h,flying:false,clearance:0})
 free.turn(yaw,pitch)
 cam.fov=cam.aspect<1?92:number===1?85:number===7?58:72
 cam.updateProjectionMatrix()
 enterFree(number>=4?8:21)
}
function rainStreet(){
 outings(false)
 const saved=current===freeView?returnView:current
 look(2,true)
 returnView=saved
 rain(true);time(false,2)
 Object.assign(free.p,{x:0,z:-17.96,feet:deck[1],clearance:0,flying:false})
 free.turn(0,.223)
 cam.fov=cam.aspect<1?92:61;cam.updateProjectionMatrix()
 enterFree(32)
}
$('#alley').onclick=rainStreet
$('#arrive').onclick=()=>{
 if(!flowing){rain(false);time(false,0)}
 startLane(0)
}
for(const b of document.querySelectorAll('[data-start]'))b.onclick=()=>startLane(+b.dataset.start)

const slopeFloor=(x,y)=>insideSlope(x,y)?sampleSlope(x,y,settled):-Infinity
function streetFloor(x,z,h,air){
 ground??=walkable([land,stonesRoad,stairSurface],districts,shapes,slopeFloor,tide)
 return ground(x,z,h,air)
}
const free=walker(streetFloor,cam,(x,z,h,from)=>
 rainLane.clear(x,z,h)&&shutters.clear(x,z,h)&&clearsCats(residents,night,x,z,h,from))
$('#home').onclick=$('#again').onclick=()=>{
 if(!flowing)time(false,0)
 shutters.state.open=false
 shutters.advance(0,hour,weather.value,true)
 renderer.shadowMap.needsUpdate=true
 startLane(4)
 trip=homeward(streetFloor,daily.young,free,()=>cam.aspect)
 if(!trip)return
 daily.atHome(true)
 sound('cart')
 cam.position.y=trip.frame(false)
 freeEye();draw()
}
function takeOver(){
 if(!trip?.following)return
 trip.following=false
 trip.paused=false
 if(reducedMotion.matches)trip.frame(false)
 nearby()
}
const surveying=()=>current===freeView&&free.p.clearance>12
const eastLanding=()=>returnView>=37&&returnView<=48
function stopKeys(){
 free.keys.clear()
 if(walkingKeys){walkingKeys=false;draw()}
}
function freeEye(){
 const {x,z,feet,clearance}=free.p
 cam.position.x=x;cam.position.z=z
 cam.getWorldDirection(control.target).multiplyScalar(max(1,clearance)).add(cam.position)
 nearby()
 const high=surveying(),overWater=feet-clearance<tide+.08
 $('#cross').hidden=!high&&!overWater&&z<210
 const landing=high?(eastLanding()?'落到石巷':'落到北岸'):'过江入城'
 if($('#cross').textContent!==landing)$('#cross').textContent=landing
 $('#foot').hidden=high||overWater
 if(high)return
 if(cam.position.distanceToSquared(sun.target.position)>14*14)lightField(cam.position,32)
 nearestLamp()
}
function travelMode(){
 const flying=free.p.flying
 $('#foot').textContent=flying?'贴地走':'随视线飞'
 $('#travel span').textContent=(flying?'沿视线移动':'贴地移动')+'　拖动画面　Shift 加速'
 cam.position.y=free.p.feet+.64
 freeEye()
 draw()
}
$('#foot').onclick=()=>{
 takeOver()
 const {x,z,feet,clearance,flying}=free.p
 if(flying){
  if(!free.place(x,z,feet-clearance))return
 }else free.fly()
 travelMode()
}
function beginFree(landNow=false){
 if(current!==freeView)returnView=current
 if(landNow){
  const flying=free.p.flying&&!surveying()
  if(surveying()&&eastLanding()){
   const p=route.view(0,1)
   if(!free.place(p.x,-p.y,p.h-.64,Math.atan2(p.aim[0]-p.x,p.aim[1]-p.y),.24))return
  }else if(!free.place(.48,130,apron(-130),0,.06))return
  free.p.flying=flying
  cam.fov=cam.aspect<1?88:72
  cam.updateProjectionMatrix()
 }else free.fly()
 enterFree(32)
}
function enterFree(radius){
 current=freeView
 activities(current)
 stopOrbit(control);control.enabled=false
 $('#info').hidden=$('#panel').hidden=$('#pins').hidden=true
 $('#travel').hidden=pad.hidden=false
 $('#roam').setAttribute('aria-pressed','true')
 $('#roam').classList.add('on')
 for(const b of [$('#map'),$('#top'),...buttons])b.classList.remove('on')
 travelMode()
 if(!surveying())lightField(cam.position,radius)
 time(night,hour)
 previous=0
 draw()
}
function advanceFree(dt){
 if(airborne)return leap(dt)
 if(trip&&!trip.finished&&!trip.paused&&!reducedMotion.matches){
  const paw=Math.floor(trip.t/13)
  const y=trip.advance(dt)
  if(Math.floor(trip.t/13)!==paw)sound('paw')
  if(y!==undefined){cam.position.y=y;freeEye();return true}
 }
 const moving=free.advance(dt)
 const goal=free.p.feet+.64
 const offset=goal-cam.position.y
 cam.position.y=free.p.flying||abs(offset)<.002?goal:mix(cam.position.y,goal,1-Math.exp(-dt*24))
 freeEye()
 return moving||cam.position.y!==goal||!!(trip&&!trip.finished&&!trip.paused&&!reducedMotion.matches)
}
function leaveFree(){look(returnView,true)}
$('#roam').onclick=()=>current===freeView?leaveFree():beginFree()
$('#cross').onclick=()=>beginFree(true)
$('#return').onclick=leaveFree
function pauseTravel(){
 if(trip?.following){trip.paused=true;trip.frame(false);nearby()}
 releaseStick();stopKeys()
}
window.addEventListener('blur',pauseTravel)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseTravel();else draw()})
const moveKeys=['KeyW','KeyA','KeyS','KeyD']
const turnKeys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
function handleTravel(e){
 const code=e.code
 if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||!$('#panel').hidden)return false
 if(current===freeView&&(code==='Space'||code==='KeyQ'||code==='KeyE')&&(adjacent||localPlay!==null||airborne)){
  e.preventDefault()
  if(!e.repeat){
   if(adjacent)jump(code==='KeyQ'?-1:1)
   else if(localPlay!==null)$('#join').click()
  }
  return true
 }
 if(e.target.isContentEditable||e.target.matches?.('textarea,select,input:not([type=range])'))return false
 const shift=code==='ShiftLeft'||code==='ShiftRight'
 if(!moveKeys.includes(code)&&!(current===freeView&&(shift||turnKeys.includes(code))))return false
 if(!shift)e.preventDefault()
 if(e.repeat||airborne)return true
 outings(false)
 if(current!==freeView){
  beginFree()
  if(current!==freeView)return false
 }
 if(!shift)takeOver()
 if(e.shiftKey&&!shift&&!free.keys.has('ShiftRight'))free.keys.add('ShiftLeft')
 free.keys.add(code)
 if(!shift&&!walkingKeys){
  walkingKeys=true
  // A short tap must still move even if keyup precedes the next frame.
  previous=performance.now()
  free.advance(.016)
  draw()
 }
 return true
}
window.addEventListener('keyup',e=>{
 if(current!==freeView)return
 free.keys.delete(e.code)
 if(!e.shiftKey){free.keys.delete('ShiftLeft');free.keys.delete('ShiftRight')}
 if(!walkingKeys)return
 // Releasing one of two opposing keys must restart an idle frame loop.
 if(![...moveKeys,...turnKeys].some(code=>free.keys.has(code)))walkingKeys=false
 if(!frame)previous=performance.now()
 draw()
})
let stick
function releaseStick(){
 if(!stick)return
 stick=null
 pad.firstElementChild.style.transform=''
 stopKeys()
}
pad.onpointerdown=e=>{takeOver();stick=e.pointerId;pad.setPointerCapture(stick);pad.onpointermove(e)}
pad.onpointermove=e=>{
 if(e.pointerId!==stick||airborne)return
 const b=pad.getBoundingClientRect()
 let x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
 const limit=max(1,hypot(x,y)/25)
 x/=limit;y/=limit
 pad.firstElementChild.style.transform='translate('+x+'px,'+y+'px)'
 free.keys.clear()
 if(abs(x)>8)free.keys.add(x<0?'KeyA':'KeyD')
 if(abs(y)>8)free.keys.add(y<0?'KeyW':'KeyS')
 if(!walkingKeys)previous=performance.now()
 walkingKeys=!!free.keys.size;draw()
}
pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=releaseStick
function walk(){
 if(!stroll.active){
  stroll.direction=current===38||current===42?-1:1
  stroll.d=route.at(({38:160,40:80,41:36,42:160,43:36})[current]||1)
  stroll.fast=!reducedMotion.matches
 }
 stroll.active=true;stroll.yaw=stroll.pitch=0
 stopOrbit(control);control.enabled=false
 document.body.classList.add('walking')
 $('#walk').hidden=false;action.hidden=true;$('#info').hidden=true
 cam.fov=cam.aspect<1?88:72;cam.updateProjectionMatrix()
 routeEye()
 lightField(point(259,151.5,31),43)
 run(false)
}
$('#seek').oninput=e=>{
 stroll.d=+e.target.value;stroll.yaw=stroll.pitch=0
 run(false);routeEye()
}
$('#run').onclick=()=>{
 const s=stroll
 if(s.d>=route.end&&s.direction>0||s.d<=0&&s.direction<0)s.direction*=-1
 if(!s.running)s.yaw=s.pitch=0
 routeEye();run(!s.running)
}
$('#speed').onclick=()=>{stroll.fast=!stroll.fast;run(stroll.running)}
$('#turn').onclick=()=>{
 stroll.yaw=stroll.pitch=0;stroll.direction*=-1;routeEye();draw()
}
$('#leave').onclick=()=>look(current,true)
const isFlag=()=>current===10||current===52
function describe(){
 if(railView()){
  const r=freight
  action.disabled=!!weather.value
  action.textContent=weather.value?'雨中停运':r.running?'落闸停车 · 6×':r.empty?(r.t===0?'装石挂索':'控闸放空篓'):r.t===1?'塞楔卸石':'推杠上坡'
 }
 if(current===8)action.textContent=goal?'送下来':'吊上桌'
 if(isFlag()){
  action.textContent=windTime?'风来了…':'等一阵风'
  action.disabled=windTime>0
  for(const b of pick.children)b.disabled=!!windTime
 }
}
function act(){
 if(railView()){
  if(weather.value)return
  const r=freight
  if(r.running)holdRail()
  else if(r.empty?r.t===0:r.t===1)r.empty=!r.empty
  else r.running=true
  railStep(reducedMotion.matches&&r.running?100:0)
  previous=0;draw();return
 }
 if(localPlay==='follow'){
  if(reducedMotion.matches){
   cam.position.y=trip.advance(0,true)
   freeEye()
  }else{
   trip.paused=!trip.paused
   if(trip.paused)trip.frame(false)
  }
  previous=0;draw()
  return
 }
 if(localPlay==='repair'){
  repair.start(sound,reducedMotion.matches)
  previous=0;draw()
  return
 }
 if(localPlay==='window'){
  sound(shutters.state.open?'close':'slide')
  shutters.state.open=!shutters.state.open
  draw()
  return
 }
 if(current===8||localPlay===8){
  goal=1-goal
  if(reducedMotion.matches){lift=goal;winch.set(goal)}
 }else if(isFlag()||localPlay===10){
  if(windTime)return
  reverse=!reverse;windTime=.001
 }else if(current>=37&&current<=45)walk()
 else if(current===9)look(46,true)
 else if(current===46||current===51)look(current===46?51:46)
 else if(current===16||current===2)look(current===16?2:16)
 else if(current===54)look(17)
 else if(current===17||current===0)look(current===17?0:17)
 describe();previous=0;draw(false)
}
action.onclick=act
function activities(i){
 if(!railView()&&freight.running)holdRail()
 if(trip){trip=null;daily.atHome(false);daily.settle(hour,weather.value)}
 document.body.classList.toggle('roaming',i===freeView)
 outings(false)
 airborne=adjacent=localPlay=null
 $('#foot').disabled=false
 pad.hidden=near.hidden=true
 releaseStick()
 stopKeys()
 $('#travel').hidden=true
 $('#roam').setAttribute('aria-pressed','false')
 $('#roam').classList.remove('on')
 stroll.active=stroll.running=false
 control.enabled=true
 document.body.classList.remove('walking')
 $('#walk').hidden=true
 if(windTime){windTime=0;wind.set(0,false,choice)}
 lift=goal;winch.set(lift)
 pick.hidden=!isFlag()
 action.disabled=false
 const label=({54:'看万灯上山',0:'到对岸看灯',2:'再逛夜市',9:'去南窗',16:'去早市',17:'看江上白昼',46:'看另一头的夜色',51:'回到南窗'})[i]
 const onPath=i>=37&&i<=45&&i!==44
 action.hidden=!(railView()||label||onPath||isFlag()||i===8)
 action.textContent=label||(onPath?'走进石巷':'')
 describe()
 for(const b of document.querySelectorAll('[data-view]'))
  b.classList.toggle('on',onPath?+b.dataset.view===37:+b.dataset.view===i||i===52&&+b.dataset.view===10||i===51&&+b.dataset.view===46)
}
let worldStill=false
function animate(now){
 if(worldStill){const elapsed=min(.12,(now-previous)/1000);previous=now;return current===freeView&&advanceFree(elapsed)}
 const dt=previous?min(stroll.running?.45:.22,(now-previous)/1000):0
 previous=now
 if(freight.running)railStep(dt)
 const mending=repair.advance(max(0,dt),reducedMotion.matches)
 const opening=shutters.advance(max(0,dt),hour,weather.value,reducedMotion.matches)
 // 兼容模式不跑待机循环，窗扇移动时仍更新猫在这一刻的静态姿势。
 if(software&&opening)daily.watch(cam.position,now/1000,hour,true)
 if(opening||mending){renderer.shadowMap.needsUpdate=true;dirty=true}
 if(trip?.finished)trip.watchWindow(shutters.state.fraction)
 const moving=current===freeView&&advanceFree(max(0,min(.14,dt)))||opening||mending||freight.running
 if(stroll.running){
  const s=stroll
  const speed=s.fast?5.9:1.72
  s.d=max(0,min(route.end,s.d+dt*s.direction*speed))
  routeEye()
  // The first frame starts at rest, including when leaving either landing.
  if(s.direction>0?s.d===route.end:s.d===0)run(false)
  return s.running
 }
 if(windTime){
  windTime+=dt
  if(windTime>=6.5){windTime=0;describe()}
  wind.set(windTime,reverse,choice)
  return windTime>0||moving
 }
 if(lift!==goal){
  lift=goal?min(1,lift+dt/2.1):max(0,lift-dt/2.1)
  winch.set(lift*lift*(3-2*lift))
  return lift!==goal||moving
 }
 return moving
}
function draw(change=true){
 dirty||=change
 if(frame)return
 frame=requestAnimationFrame(now=>{
  frame=0
  const travelling=!!airborne||trip?.following&&!trip.paused&&!reducedMotion.matches||walkingKeys||stroll.running
  const again=animate(now)
  const showerMix=weather.value*rainLane.nearby(cam.position)
  const rainMoving=showerMix>0&&!worldStill&&!reducedMotion.matches&&!software&&!document.hidden
  if(showerMix>0)dirty=true
  dirty||=travelling||current===freeView&&again
  clearTimeout(breath)
  const idleOK=!railView()&&!worldStill&&!software&&current!==8&&!isFlag()&&!stroll.active&&current!==44&&current!==54&&!document.hidden
  const alive=idleOK&&daily.watch(cam.position,now/1000,hour,reducedMotion.matches,marketArrival)
  if(!reducedMotion.matches)ripples.value=now/1000
  const rest=!showerMix&&alive&&!again&&!walkingKeys&&!airborne&&!dragging&&cam.position.z<90
  if(rest)breath=setTimeout(()=>draw(false),85)
  else if(idleOK&&!again&&!reducedMotion.matches&&(current===49||current===50||current===freeView&&cam.position.z>132&&cam.position.z<149))breath=setTimeout(()=>draw(),220)
  if(again||rainMoving)draw(false)
  if(!software&&!dirty&&(current===8||isFlag()||rest)){
   backdrop.render(false)
   return
  }
  dirty=false
  const fullRatio=min(devicePixelRatio,1.6)
  const moving=travelling||dragging&&current!==8&&!isFlag()
  const ratio=moving?min(fullRatio,Math.sqrt(650000/(innerWidth*innerHeight))):fullRatio
  if(!software&&renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
  const distance=cam.position.distanceTo(control.target)
  // Omit the river for inland views facing away from the bank.
  const courtyard=[2,3,4,5,6,7,8,9,10,12,13,14,16,52,53].includes(current)&&distance<14
  land.visible=stonesRoad.visible=!courtyard
  const manual=current===freeView&&!surveying()
  repair.group.visible=manual&&inTea(free.p.x,-free.p.z,free.p.feet)&&free.p.feet>33.4
  const windowView=manual&&indoors(free.p.x,-free.p.z,free.p.feet)&&free.p.feet>9.94&&control.target.z>cam.position.z
  const river=manual&&(cam.position.z>98||windowView)
  water.visible=(!manual||river)&&!courtyard&&!stroll.active&&(control.target.z>cam.position.z||cam.position.y>150||cam.position.z> -310)
  const street=stroll.active||manual&&cam.position.z<=210&&free.p.feet-free.p.clearance>=tide+.08
  const closeView=current!==freeView&&distance<13&&current!==26&&current!==30&&current<37
  const sceneView=surveying()?returnView:current
  const overview=sceneView===-2&&cam.position.y>170
  const range=windowView?445:street?(stroll.running||walkingKeys?68:130):closeView?133:overview?2000:1140
  haloRange.value=manual?range:2400
  const nearFog=windowView?.18:street?.95:current>=0&&current!==26&&current!==30&&current<37?Math.max(0,Math.min(1,(24-distance)/11)):0
  water.material.uniforms.plan.value=overview?1:0
  scene.fog.density=overview?.00026:T.MathUtils.lerp(night?.00108:.00078,.019,nearFog)
  fallRange.value=overview?1700:sceneView===22?970:790
  rawSlope.visible=sceneView===44
  stairSurface.visible=builtSlope.visible=!rawSlope.visible&&!courtyard
  for(const mesh of districts){
   const b=mesh.boundingSphere
   mesh.visible=!(rawSlope.visible?mesh.userData.east:mesh.userData.raw)&&cam.position.distanceTo(b.center)<(courtyard?(mesh.userData.fine?21:94):mesh.userData.fine?(street?37:94):range)+b.radius
  }
  for(const {root,east,dayOnly} of residents)root.visible=!(dayOnly&&night)&&(!east||!rawSlope.visible)&&cam.position.distanceToSquared(root.position)<10000
  cam.layers.enable(1)
  const previousColor=scene.fog.color.clone()
  if(showerMix){
   scene.fog.density=T.MathUtils.lerp(scene.fog.density,night?.028:.034,showerMix)
   scene.fog.color.lerp(new T.Color(night?0x465275:0xc1c0d3),showerMix)
  }
  dome.visible=!showerMix
  rainLane.update(cam,now,showerMix,hour,worldStill||reducedMotion.matches,moving||!rainMoving)
  if(software)renderer.render(scene,cam,hour,tide,weather.value,showerMix,rainLane.hearing(cam.position))
  else if(current===8||isFlag()||rest)backdrop.render(true)
  else {backdrop.clear();renderer.render(scene,cam)}
  scene.fog.color.copy(previousColor)
  $('#boot').hidden=true
  const used=[]
  for(let [b,p] of markers){
   let v=p.clone().project(cam),x=(1+v.x)*innerWidth/2,y=(1-v.y)*innerHeight/2
   b.hidden=!pins||current===freeView||current>=0||v.z>1||x<48||x>innerWidth-48||y<90||y>innerHeight-108||used.some(([a,c])=>abs(x-a)<96&&abs(y-c)<44)
   if(!b.hidden){used.push([x,y]);b.style.left=x+'px';b.style.top=y+'px'}
  }
 })
}
const hours=Array.from($('#hours').children).slice(0,4)
const sunlightVectors=[[246,148,135],[-155,250,160],[-278,115,103],[-155,250,160]]
function time(dark,phase=dark?3:1){
 if(hour!==phase)renderer.shadowMap.needsUpdate=true
 hour=phase
 hours.forEach((b,i)=>{
  b.classList.toggle('on',i===hour)
  b.setAttribute('aria-pressed',String(hour===i))
 })
 daily.settle(hour,weather.value)
 shutters.pose(hour,weather.value)
 sun.position.copy(sun.target.position).add(new V(...sunlightVectors[hour]))
 slant.value=phase===0?-1:phase===2?1:0
 night=dark;halos.visible=dark&&(surveying()?returnView:current)!==44
 const label=night?'看白昼':'看夜色'
 $('#time span').textContent=$('#time').title=label
 $('#time').setAttribute('aria-label',label)
 $('#time use').setAttribute('href',night?'#sun':'#moon')
 atmosphere(dark)
 scene.fog=new T.FogExp2(dark?0x293f68:0xbad8e3,.00126)
 sky.intensity=dark?.69:1.06;sun.intensity=dark?1.22:5.3
 sun.color.set([0xffdf9c,0xffdfaa,0xffac68,0x98beff][hour])
 if(hour===0||hour===2){
  sky.intensity=hour===2?.83:1.24
  scene.fog.color.set(hour===0?0xc7d7db:0xe7a78d)
  sun.intensity=hour===0?4.6:4.2
 }
 lamplight.color.setScalar(dark?2.32:hour===2?1.34:.79)
 lit.color.set(hour===2?0xffb24a:dark?0xffbe55:0xe68539).multiplyScalar(dark?3.5:hour===2?1.45:.4)
 water.material.uniforms.nightMix.value=dusk.value

 scene.userData.windowLight.intensity=dark?.3:22
 glow.intensity=dark?9:0;glow.position.copy(control.target).add(new V(0,1.65,1.5))
 if(stroll.active||current===freeView){
  glow.color.set(0xffa053)
  nearestLamp()
 }else if(current===54){
  glow.position.copy(point(-1.8,-305.06,tide+2.67))
  glow.color.set(0xffa758);glow.intensity=dark?5.2:0
 }else if(current===40){
  glow.color.set(dark?0xffad5e:0xffebc8)
  glow.position.copy(point(258.75,134.13,32.14))
  glow.intensity=dark?11:12
 }else glow.color.set(0xffa053)
 draw()
}
function look(i,keep=false,match=false){
 const compare=$('#compare')
 compare.hidden=i!==39&&i!==44
 compare.textContent=i===39?'看原坡':'看石巷'
 compare.onclick=()=>look(i===39?44:39,true,true)
 current=i
 activities(i)
 $('#note').hidden=true
 $('#story').setAttribute('aria-expanded',false)
 const p=places[i],mobile=innerWidth/innerHeight
 let eye,aim,fov
 if(p){
  const [name,area,txt,ref,x,y,e,a,f]=p
  const [X,Y,Z]=anchor(i,x,y)
  const pt=([u,v,h])=>point(X+u,Y+v,Z+h)
  eye=pt(e);aim=pt(a);fov=f
  if(i===2&&mobile<1.18){
   // Keep both sides of the fish counter in the same narrow field of view.
   const t=clamp((1.18-mobile)/.72)
   eye.lerp(pt([4.5,-3.78,.87]),t)
   aim.lerp(pt([-1.56,-.83,.54]),t)
  }
  // Keep the seated cat and the patch of river together on narrow screens.
  if(i===54&&mobile<1.2){
   const t=clamp((1.2-mobile)/.8)
   eye.lerp(pt([0,-3.92,2.14]),t)
   aim.lerp(pt([0,23,3.17]),t)
  }
  if(i===46&&mobile<1){
   const narrow=clamp((1-mobile)/.5)
   eye.lerp(pt([-.32,1.42,19.87]),narrow)
   aim.lerp(pt([.56,-5,18.43]),narrow)
  }
  $('#name').textContent=name;$('#where').textContent=String(i+1).padStart(2,'0')+'   /   '+area
  $('#text').textContent=txt
  $('#ref').textContent='据 · '+ref+(['再高一点','晒席'].includes(ref)?'（候选）':'')
 }else{
  eye=i===-2?point(0,218,915):point(202,-439,120)
  aim=point(0,i===-2?242:58,i===-2?0:49);fov=i===-2?69:37
 }
 $('#info').hidden=!p;$('#panel').hidden=true
 buttons.forEach((b,j)=>b.classList.toggle('on',j===i))
 $('#map').classList.toggle('on',i===-1);$('#top').classList.toggle('on',i===-2)
 $('#pins').hidden=!!p
 if(match){eye.copy(cam.position);aim.copy(control.target)}
 cam.position.copy(eye);control.target.copy(aim)
 cam.fov=i===-2?min(115,max(69,2*Math.atan(.88/mobile)*180/PI)):fov+max(0,1.18-mobile)*(p?29:47)
 if(i===54)cam.fov=min(94,2*Math.atan(Math.tan(fov*PI/360)*max(1,1.07/mobile))*180/PI)
 if(i===8||isFlag())cam.fov=min(110,2*Math.atan(Math.tan(fov*PI/360)*max(1,1.47/mobile))*180/PI)
 cam.updateProjectionMatrix();syncView(control)
 const close=(eye.distanceTo(aim)<24&&i!==26)||i===39||i===44||i===45,r=close?(i===39||i===44||i===45?52:i>=46?8:i===30||i>=37?29:10):324
 lightField(i===54?point(-3,-305,tide+2):aim,i===54?6:i===8?3:r)
 if(!keep)rain(i===27)
 const phase=keep||flowing?hour:p?.[9]?3:i===2?0:1
 time(phase===3,phase)
}
function lightField(aim,r){
 const close=r<100
 sun.shadow.bias=close?-.000019*r:-.00088
 sun.shadow.normalBias=close?.002*r:.21
 sun.target.position.copy(aim);sun.position.copy(aim).add(new V(...sunlightVectors[hour]))
 Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:740})
 sun.shadow.camera.updateProjectionMatrix()
 renderer.shadowMap.needsUpdate=true
}
function resize(){
 cam.aspect=innerWidth/innerHeight
 if(!software)renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
 renderer.setSize(innerWidth,innerHeight);rainLane.size(innerWidth,innerHeight);backdrop?.clear()
 if(stroll.active||current===freeView){
  if(stroll.active||!free.p.flying)cam.fov=cam.aspect<1?92:adjacent?.path===paths[1]?85:72
  cam.updateProjectionMatrix()
  if(stroll.active)routeEye()
  else freeEye()
  draw()
 }else look(current,true)
}
function rain(show){
 weather.value=show?1:0
 if(show&&freight.running)holdRail()
 if(railView())describe()
 daily.settle(hour,show)
 shutters.pose(hour,show)
 renderer.shadowMap.needsUpdate=true
 shower.visible=show
 $('#rain').classList.toggle('on',show)
 $('#rain').setAttribute('aria-pressed',String(show))
 draw()
}
$('#rain').onclick=()=>rain(!weather.value)
function clock(run){
 flowing=run
 $('#flow').setAttribute('aria-pressed',String(run))
 $('#flow').classList.toggle('on',run)
 $('#flow').textContent=run?'暂停':'随时间'
 clearInterval(paceTimer)
 if(run)paceTimer=setInterval(()=>{
  if(document.hidden)return
  const next=(hour+1)%4
  time(next===3,next)
 },60000)
}
$('#flow').onclick=()=>clock(!flowing)
hours.forEach((b,i)=>b.onclick=()=>{clock(false);time(i===3,i)})
$('#time').onclick=()=>{clock(false);time(!night)}
$('#map').onclick=()=>look(-1,true);$('#top').onclick=()=>look(-2,true)
$('#pins').onclick=()=>{pins=!pins;$('#pins').classList.toggle('on',pins);draw()}
$('#menu').onclick=()=>{
 outings(false)
 $('#panel').hidden=!$('#panel').hidden
 if(!$('#panel').hidden){
  if(stroll.running)run(false)
  pauseTravel()
  buttons[viewIndex()]?.scrollIntoView({block:'center'})
 }
}
$('#hide').onclick=()=>$('#panel').hidden=true
$('#story').onclick=()=>{
 $('#note').hidden=!$('#note').hidden
 $('#story').setAttribute('aria-expanded',!$('#note').hidden)
}
const viewIndex=()=>current===freeView?returnView:current
$('#back').onclick=()=>look((max(0,viewIndex())+places.length-1)%places.length)
$('#next').onclick=()=>look((viewIndex()+1)%places.length)
$('#reset').onclick=()=>look(viewIndex(),true)
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{
 const i=+b.dataset.view
 look(i)
 if(i===37)walk()
}
control.addEventListener('start',()=>{dragging=true})
control.addEventListener('end',()=>{dragging=false;draw()})
control.addEventListener('change',()=>{
 cam.position.y=Math.max(tide+.12,cam.position.y)
 draw()
})
window.onresize=resize
function clearView(){
 const clean=document.body.classList.toggle('clean')
 $('#clear').setAttribute('aria-pressed',String(clean))
}
$('#clear').onclick=clearView
let startTap
const screenCanvas=renderer.domElement
screenCanvas.addEventListener('pointerdown',e=>{
 if(e.button)return
 startTap={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,id:e.pointerId}
 if(stroll.active||current===freeView)screenCanvas.setPointerCapture(e.pointerId)
})
screenCanvas.addEventListener('pointermove',e=>{
 if(startTap?.id!==e.pointerId)return
 const dx=e.clientX-startTap.x,dy=e.clientY-startTap.y
 if(!startTap.moved&&hypot(dx,dy)<4)return
 // A key can take over an ongoing orbit drag. Apply only the movement
 // since the last pointer event, relative to the current camera.
 startTap.moved=true
 const u=e.clientX-startTap.lastX,v=e.clientY-startTap.lastY
 startTap.lastX=e.clientX;startTap.lastY=e.clientY
 if(current===freeView){
  if(airborne)return
  takeOver()
  const {right,up}=eyeDelta(u,v,cam,screenCanvas)
  free.turn(free.p.yaw+right,free.p.pitch+up)
  freeEye();draw();return
 }
 if(!stroll.active)return
 if(stroll.running)run(false)
 const {right,up}=eyeDelta(u,v,cam,screenCanvas)
 stroll.yaw-=right
 stroll.pitch=max(-1.2,min(1.2,stroll.pitch+up))
 routeEye();draw()
})
screenCanvas.addEventListener('pointercancel',()=>startTap=null)
screenCanvas.addEventListener('pointerup',e=>{
 const tap=startTap;startTap=null
 if(tap?.id!==e.pointerId||tap.moved||hypot(e.clientX-tap.x,e.clientY-tap.y)>5)return
 if(document.body.classList.contains('clean'))return clearView()
 if(!outlet.hidden){outings(false);return}
 if(!$('#panel').hidden){$('#panel').hidden=true;return}
 if(stroll.active){$('#run').click();return}
 if(current!==8&&!isFlag())return
 const ray=new T.Raycaster()
 ray.layers.set(1)
 ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},cam)
 if(isFlag()&&!windTime){
  const hit=ray.intersectObjects(wind.targets)[0]
  if(hit){faceFlag(wind.targets.findIndex(m=>m===hit.object||m===hit.object.parent));act()}
 }else if(current===8&&ray.intersectObjects(winch.targets).length)act()
})
window.onkeydown=e=>{
 if(handleTravel(e))return
 if(e.key==='Escape'){
  if(document.body.classList.contains('clean'))clearView()
  else if(!outlet.hidden)outings(false)
  else if(!$('#panel').hidden)$('#panel').hidden=true
  else if(current===freeView)leaveFree()
  else if(stroll.active)$('#leave').click()
  else if(!$('#note').hidden)$('#story').click()
 }
 if(e.key.toLowerCase()==='h')clearView()
 if(e.target.tagName==='INPUT'||current===freeView&&turnKeys.includes(e.code))return
 if(e.key==='ArrowRight')$('#next').click()
 if(e.key==='ArrowLeft')$('#back').click()
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){
  e.preventDefault()
  if(!e.repeat)(stroll.active?$('#run'):action.hidden?null:action)?.click()
 }
}
resize()
if(location.hash==="#rail")look(6)
if(location.hash==="#winch")look(7)

southTravel({quiet:sound.quiet,town:'衔蝉城',header:'header,#modes,#hours',map:'top',book:'menu',foot:'foot',act:'action',sound:'listen',soft:!!software,sun:i=>hours[i%4].click(),pause:on=>{if(on)clock(false);worldStill=on;draw()},restore:n=>{if(Number.isInteger(n)&&n>=-1&&n<=places.length)look(n-1,true)},
 read:()=>({camera:cam,orbit:control,site:current+1,sky:{hour}}),refresh:()=>draw()})
