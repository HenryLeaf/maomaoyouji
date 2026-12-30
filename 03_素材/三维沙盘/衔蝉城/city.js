import {Reflector} from 'three/addons/objects/Reflector.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {places} from './places.js'
const $=s=>document.querySelector(s), V=T.Vector3
const scene=new T.Scene(), cam=new T.PerspectiveCamera(43,1,.045,1650)
const renderer=new T.WebGLRenderer({antialias:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.BasicShadowMap
renderer.shadowMap.autoUpdate=false
document.body.prepend(renderer.domElement)
const control=new OrbitControls(cam,renderer.domElement)
control.maxPolarAngle=Math.PI-.06
control.minDistance=.49;control.maxDistance=965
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
const bank=-134, tide=-6, apron=y=>2+min(0,y+6)*.045
const deck=[2,4,10,18,27,37,48,60,82,114,145,150]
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
for(let s of [-1,1]){
 for(let j=0;j<4;j++){
  function side(t,b){return [s*(.68+.32*t),.86*(1-t)**1.75+.29*t,t*b]}
  const t=j/4,u=t+.25
  roof.push(...side(t,1),...side(t,-1),...side(u,1),...side(u,1),...side(t,-1),...side(u,-1))
 }
}
shapes.roof=geo(roof)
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
function tree(x,y,h,r){
 post(x,y,h,.15*r,2.14*r)
 for(let j=0;j<3;j++){
  let a=j*2.4
  put('leaf',x+r*cos(a)*.69,y+r*sin(a)*.69,h+r*(1.75+j*.21),r*1.09,r*.94,r,[0x456b52,0x75904b,0x2d6256,0x95a35b,0x496f49][j],a)
 }
}
function house(x,y,h,w,d,n,pal=false){
 const floor=pal?4.7:2.38, cap=pal?0x324354:[slate,0x435862,0x506468,0x394650][Math.floor(rand()*4)]
 const wall=pal?red:[0xe1c59e,0xb98059,0xd5bf9f,0xf1deb6,0xa26248][Math.floor(rand()*5)]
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
   const wh=W*(pal?.72:.64),dh=D*.71,rise=pal?4.6:1.55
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
  }else box(x,y,z+floor,W+.62,.18,D+.79,slate)
 }
}
// Longwhisker River, below the downstream edge of the apron.
// The river mirrors the actual skyline. Small transverse ripples break its
// reflection. Render the second camera only for views that can see the river.
const shader=Reflector.ReflectorShader
const water=new Reflector(new T.PlaneGeometry(2600,2600),{
 textureWidth:512,textureHeight:300,multisample:0,
 shader:{...shader,uniforms:{...shader.uniforms,nightMix:{value:0}},
 vertexShader:'varying vec2 surface;\n'+shader.vertexShader.replace('vUv =','surface=position.xy;vUv ='),
 fragmentShader:`
 varying vec2 surface;varying vec4 vUv;uniform sampler2D tDiffuse;uniform float nightMix;
 float rough(vec2 p){
 return sin(p.y*4.+sin(p.x*.54+p.y*1.7)+sin(p.y*2.46+p.x*.18))*.54
       +sin(p.y*9.-p.x*.72+sin(p.y*3.+p.x*.28))*.25+.21*sin(p.y*1.4+p.x*.38);
 }
 void main(){
 vec2 uv=vUv.xy/vUv.w;
 float wave=rough(surface);
 uv+=vec2(wave*.005,wave*.027+rough(surface*2.73)*.007);
 vec3 reflection=texture2D(tDiffuse,uv).rgb;
 vec3 river=mix(vec3(.095,.346,.38),vec3(.01,.065,.13),nightMix);
 float incline=abs(normalize(cameraPosition-vec3(surface.x,-6.,-surface.y)).y);
 float fresnel=pow(1.-incline,2.);
 float shine=smoothstep(.68,.94,wave)*smoothstep(.15,.96,cos(surface.x*.037+2.+surface.y*.013));
 vec3 light=mix(vec3(.98,.94,.76),vec3(.21,.32,.56),nightMix);
 vec3 col=mix(river,pow(max(reflection,vec3(0.)),vec3(.73)),.22+.54*fresnel)+light*shine*.53+wave*.048;
 gl_FragColor=vec4(col,1.);
 }`}})
water.position.y=tide;water.rotation.x=-PI/2;water.renderOrder=3
const reflect=water.onBeforeRender
water.onBeforeRender=function(r,sc,c,...rest){
 if(dragging||c.position.y<tide)return
 reflect.call(this,r,sc,c,...rest)
}
scene.add(water)

for(let i=0;i<11;i++){
 let y=i*22,z=deck[i],width=i<7?188-5*i:[130,101,86,73][i-7]
 box(0,y+5,z/2-.18,width*2,z+.36,22.1,i%2?0x7d8177:0x888479)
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
   if(i>=8||abs(x)>width||i===2||i===7)continue
   if(i>=1&&i<=6&&side>0&&(j===0||j===7||j===8))continue
   if((i===4&&x<0&&abs(x+26)<8)||(i===5&&x<0&&abs(x+12)<9)||(i===5&&abs(x-82)<8)||(i===6&&abs(x+78)<12)||(i>=8&&abs(x)<66))continue
   if(rand()<.14){tree(x,y+3.8,z,2.4);continue}
   house(x,y+4+rand()*.86,z,6+rand(),4.7,i===0?1:1+Math.floor(rand()*3))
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
function hillside(x,y){
 const u=abs(x), foot=apron(y)
 if(y<0)return foot
 const rise=roll(0,245,y)
 const span=159+24*sin(y*.028)-30*rise
 const flank=Math.exp(-Math.pow(u/(span+39),2.02))
 const rear=Math.exp(-Math.pow(max(0,y-235)/122,2))
 const uneven=sin(x*.057+y*.048)*cos(x*.014-y*.025)+.35*cos(y*.061+x*.103)
 const swell=rise*rear*((123+uneven*7)*flank+10)
 // Do not cover the stone stair or bury any of the old street fronts.
 const inside=1-roll(225,276,y),edge=roll(109,187,u)
 const cap=max(0,H(y-bend(x,y)-6)-3)
 return 2+swell-(1-edge)*inside*max(0,swell-cap)
}
const strata=[],hues=[]
const stones=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
function shore(x){
 const d=min(390,max(0,abs(x)-250))
 return bank+.18*d+.10*d*sin(x*.019)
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
for(let i=-90;i<90;i++){
 const at=k=>k*4+Math.sign(k)*Math.pow(max(0,abs(k)-56),2)*1.4
 const x=at(i),u=at(i+1)
 for(let j=0;j<109;j++){
  const north=k=>bank+k*4+max(0,k-92)**2*5
  const y=north(j),v=north(j+1)
  const a=station(x,y),b=station(u,y),c=station(x,v),d=station(u,v)
  const col=clay.clone().lerp(forest,clamp(.21+roll(115,385,abs(x))+.23*cos(x*.031+y*.063)+.29*roll(12,95,y))).multiplyScalar(.89+rand()*.11)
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
// The old wall, a smaller forecourt and the newer upper dais use different stones.
function dais(x,y,z,w,d,h){
 box(x,y,z+h/2,w,h,d,0x444654)
 for(let j=0;j<4;j++)box(x,y,z+h-.45-j*.43,w+.48-j*.14,.31,d+.5-j*.13,j?0x6f7370:0xccac73)
 for(let i=-w/2+1.8;i<w/2;i+=4.2){
  box(x+i,y-d/2,z+h*.5,.74,h,1,0x716e64)
  lamp(x+i,y-d/2-.7,z+h-2,.32)
 }
}
for(let s of [-1,1]){
 for(let i=0;i<4;i++){
  const x=s*(28+i*14),y=176+3*i
  dais(x,y,80,14,14,10+i*6)
  house(x,y,90+i*6,12,9,i%2+2,true)
 }
 for(let i=0;i<3;i++){
  const x=s*(21+i*13),y=201
  dais(x,y,112,14,20,19-i*6)
  house(x,y,131-i*6,13,11,3,true)
 }
 for(let i=0;i<16;i++)pine(s*(14+rand()*64),165+rand()*3,82,1.9+rand()*3)
}
dais(0,183,81,38,15,18)
house(0,180,99,24,11,3,true)
dais(0,204,113,36,26,22)
dais(0,222,144,103,23,10)
dais(0,221,154,67,24,14)
// Three heavy rooflines, with galleries deep enough to throw shadows
// across the vermilion columns. The highest ridge stands over the river.
function greatHall(x,y,z,w,d,h){
 box(x,y,z+h*.47,w*.89,h*.94,d*.82,0x64322c)
 for(const side of [-1,1]){
  const front=y+side*d*.43
  for(let k=-6;k<=6;k++){
   const px=x+k*w*.072
   post(px,front,z,.45,h,0xaf3921)
   post(px,front,z,.61,.8,0xf9ba63)
   if(k<6){
    box(px+w*.036,front-side*.18,z+h*.49,w*.052,h*.6,.18,0x372937)
    lamp(px+w*.036,front+side*.87,z+h*.71,.39)
   }
  }
  for(let j=0;j<3;j++)box(x,front,z+h-.4-j*.59,w*(1.05-j*.045),.43,3,j===1?gold:red)
 }
 const W=w*.65,D=d*.72,r=h*.8
 put('roof',x,y,z+h,W,r,D,0x27415b)
 box(x,y,z+h+r*.86,W*1.43,.62,.74,gold)
 for(let a of [-1,1]){
  const e=t=>[x+t*W,y+a*D,z+h+.29*r*abs(t)**5]
  for(let k=-12;k<12;k++)beam(e(k/12),e((k+1)/12),.39,gold)
  post(x+a*W*.697,y,z+h+r*.86,.32,2.6,gold)
  beam([x+a*.69*W,y,z+h+r*.86],[x+a*.76*W,y,z+h+r*1.23],.58,gold)
 }
}
greatHall(0,221,168,60,21,10)
greatHall(0,221,182,47,18,9)
greatHall(0,221,195,40,16,10.6)
for(const s of [-1,1]){
 // The lower wings turn at different streets.
 const west=s<0
 for(const [a,b,z,n,w] of [
  [65,223,149,west?4:6,11],[84,209,127,3,17],
  [103,200,west?115:104,west?6:2,12],[119,185,85,west?3:5,14],
  [139,172,70,3,12],[157,166,61,west?2:3,12]]){
  const x=s*a, foot=max(0,min(z-6,hillside(x,b)-13))
  dais(x,b,foot,20,24,z-foot)
  house(x,b,z,w,11,n,true)
 }
 for(let j=0;j<7;j++){
  const x=s*(66+j*16),y=158+sin(j*.8)*6,h=70-3.75*j
  dais(x,y,29,16.1,11,h-29)
  house(x,y,h,13,7,1+(j%3===0),true)
 }
}
for(let s of [-1,1]){
 house(40*s,222,154,14,12,4,true)

 for(let k=0;k<4;k++)pine((18+k*8)*s,212,154,2.1+k*.21)
}
// Uneven clumps of shade, especially along the lower retaining walls.
straight=false
for(let i=0;i<7;i++)for(let k=0;k<35;k++){
 const x=(k%2?-1:1)*(24+rand()*(145-5*i))
 if(x>0&&x<92||i===3&&x>-48||i===6&&abs(x+78)<14)continue
 pine(x,i*22+8.5,deck[i+1],1+rand()*3.5)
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
// Fill the lateral districts with low eaves. The far roofs use a
// single timber course so the silhouette remains affordable to render.
straight=true
function rowHouse(x,y,z,w,d,n,turn=0){
 const h=2.65*n
 box(x,y,z+h*.5-.74,w,h+1.55,d,[0xbd7950,0xe2c59c,0xf1debc,0x9d5340,0xe9c68a][Math.floor(rand()*5)],turn)
 box(x,y,z+h-.88,w+.21,1.36,d+.22,0x533631,turn)
 put('roof',x,y,z+h,w*.666,2.05,d*.73,rand()<.36?0x435267:0x294655,turn)
 box(x,y,z+h+1.75,w*.945,.125,.22,0x867458,turn)
 if(rand()<.63)lamp(x-.5*d*sin(turn),y-.5*d*cos(turn),z+h-.85,.24)
}
function arc(x){return 5.8*sin(x*.031)+.00022*x*x}
for(let side of [-1,1]){
 for(let j=0;j<7;j++)for(let i=0;i<24;i++){
  const x=side*(14+13.6*i+rand()*2.4),y=-108+j*14.7+arc(x)+rand()*2
  if(y>-7&&abs(x)<185||abs(x)<44&&j===0||i%8===3||abs(x+127)<12&&j===0)continue
  const z=hillside(x,y)
  if(rand()<.21){pine(x,y,z,1.45+rand()*2.9);continue}
  rowHouse(x,y,z,7+rand()*5,5+rand()*3,1+Math.floor(rand()*(j<2?2:3)),.11*cos(x*.031)+x*.00044)
 }
 for(let j=0;j<19;j++)for(let i=0;i<15;i++){
  const x=side*(185+14*i+rand()*4-32*roll(52,192,j*14)),y=j*14+rand()*6+sin(i*.44)*8
  const z=hillside(x,y)
  if(abs(x)>375+37*sin(.03*y+side)||y>207+41*cos(.037*x)){pine(x,y,z,2.9);continue}
  if(rand()<.25||i<2){pine(x,y,z-1,1.8+rand()*3.7);continue}
  rowHouse(x,y,z,8+rand()*4,7,2+Math.floor(rand()*4),.24*sin(y*.053)+side*.13)
 }
 // Extended stone galleries meet the old outer wall.
 for(let i=0;i<15;i++){
  const x=side*(171+i*10),y=48+bend(side*165,48)+i*.91
  const h=hillside(x,y)+5.8
  box(x,y,(h-1)*.5,10.25,h+1,5.7,0x656164,.09*side)
  box(x,y,h,10.45,.56,6.25,0xa29b83,.09*side)
  if(i%5===2)house(x,y,h+.22,10,7,2,true)
  else lamp(x,y-3,h-.88,.27)
 }
 // A gradual climb from the quay, edged by long roofed galleries.
 for(let j=0;j<21;j++){
  const y=bank+4+j*6.09,z=apron(y)
  box(side*4.2,y,z+.056,8.46,.138,6.13,0xc6af8d,0,.045)
  for(let edge of [9.3,13])post(edge*side,y,z-.28,.19,4.13,red)
  box(11.15*side,y,z+3.7,4.5,.57,6.27,wood)
  put('roof',11.15*side,y,z+4.03,4.73,1.6,2.98,slate,PI/2)
  lamp(side*9.03,y,z+3.02,.285)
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
for(let i=0;i<14;i++)boat(i*33-220,-294+rand()*30,.84+rand()*1.65)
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
const rack=apron(-124)
for(let j=0;j<9;j++)fish(-128+j*.38,-124,rack+.45,0xc88643)
table(-126.45,-124,rack,3.82,.91,.4)
cat(-127,-124.78,rack-.035,cream)
house(-127,-117,apron(-117),7.5,5,1)
// Window lights follow two separate lanes up from the market.
for(let j=0;j<=145;j+=2){
 for(let side of [-1,1]){
  const y=22+j, x=-17+side*(5+17*sin(j*.018))+j*.098
  const h=H(y)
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
 if(s>0||i>2||i===0)crown(s*(5+i*7.3),149,60,1.95+rand()*2.35,s===-1&&i>5)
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
  const x=s*(289+rand()*255),y=-68+rand()*370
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
  box(side*7.9,y,apron(y)+.14,.45,.15,4.47,0x796b58,0,.045)
  if(k%3===0){
   post(side*7.9,y,apron(y)+.14,.28,1.18,rock)
   box(side*7.9,y,apron(y)+1.34,.67,.19,.67,0xd2b486)
   if(k!==6)lamp(side*7.9,y,apron(y)+1.69,.23)
  }
 }
 for(let j=0;j<4;j++){
  const x=side*(3.3+j*.93), y=-128.7
  box(x,y,apron(y)+.18,.86,.16,1.24,j%2?0x77664e:0x9f9285,0,.045)
 }
}
straight=false
const spark=[]
for(const [m] of groups.get('lamp')){
 const [x,h,z]=m.elements.slice(12)
 spark.push(x,h,z)
}
const dots=new T.BufferGeometry()
dots.setAttribute('position',new T.Float32BufferAttribute(spark,3))
const halos=new T.Points(dots,new T.ShaderMaterial({
 transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`void main(){
 vec4 loc=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*loc;
 gl_Position.z-=.00008;
 gl_PointSize=clamp(1850./max(1.,-loc.z),9.,94.);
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
  const small=thin||['ball','ear','ring','round'].includes(key)||key==='box'&&scale<1.52
  const k=(small?'fine':'main')+Math.floor(e[12]/70)+','+Math.floor(e[14]/70)
  if(!tiles.has(k))tiles.set(k,[])
  tiles.get(k).push(entry)
 }
 for(const [k,chunk] of tiles){
  const mesh=new T.InstancedMesh(shapes[key],key==='lamp'?lit:basic,chunk.length)
  chunk.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
  mesh.customDepthMaterial=depth
  mesh.castShadow=!k.startsWith('fine')&&!['lamp','ring','ball','ear'].includes(key)
  mesh.receiveShadow=true
  mesh.computeBoundingSphere()
  mesh.boundingSphere.radius+=1
  mesh.userData.fine=k.startsWith('fine');districts.push(mesh)
  scene.add(mesh)
 }
}
// An angular field for the sky plus low, independent banks of mist over the slope.
const dusk={value:0}
const noiseGL=`
float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float val(vec2 p){vec2 f=fract(p),q=f*f*(3.-2.*f),i=floor(p);
 return mix(mix(hash(i),hash(i+vec2(1,0)),q.x),mix(hash(i+vec2(0,1)),hash(i+1.),q.x),q.y);}
float fb(vec2 p){float c=0.,w=.54;for(int i=0;i<6;i++){c+=w*val(p); p=mat2(1.6,1.2,-1.2,1.6)*p+9.1;w*=.5;}return c;}
`
const dome=new T.Mesh(new T.SphereGeometry(1200,36,18),new T.ShaderMaterial({
 uniforms:{dusk},side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:noiseGL+`
 varying vec3 d;uniform float dusk;void main(){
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
 gl_FragColor=vec4(mix(vec3(.88,.952,1.),vec3(.24,.39,.60),dusk),smoothstep(16.,120.,dist)*v*.66);
 }`})
for(let [x,y,h,w,d] of [[0,286,142,690,64],[-164,174,88,320,44],[151,135,66,251,38],[-104,93,49,185,23],[80,177,139,168,44],[-244,1,24,254,21],[0,290,202,335,70],[249,35,36,235,26],[0,151,106,262,40]]){
 const m=new T.Mesh(new T.PlaneGeometry(w,d),veil)
 m.position.copy(point(x,y,h));m.rotation.z=.07;scene.add(m)
}
// Project cloud light onto the same world coordinates for stone, trees and roofs.
function sunlight(shader){
 shader.uniforms.dusk=dusk
 shader.vertexShader='varying vec3 wp;\n'+shader.vertexShader.replace('#include <project_vertex>',`
 vec4 loc=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 loc=instanceMatrix*loc;
 #endif
 wp=(modelMatrix*loc).xyz;
 #include <project_vertex>`)
 shader.fragmentShader='varying vec3 wp;uniform float dusk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 float u=wp.x+.556*wp.y+wp.z*.10;
 float field=.04+cos(u*.042-1.92)+.44*cos((wp.z-.64*wp.y)*.079)+.24*sin(u*.113);
 float openGround=length((wp.xz+vec2(0.,72.))*vec2(.00225,.0032));
 field=mix(field,.035+.32*sin(dot(wp.xz,vec2(.013,.017))),smoothstep(.68,1.18,openGround));
 float ray=smoothstep(-.32,.58,field);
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
 float falloff=smoothstep(720.,1150.,distance(cameraPosition,wp));
 outgoingLight=mix(outgoingLight,mix(vec3(.53,.74,.82),vec3(.034,.075,.153),dusk),falloff);
 #include <opaque_fragment>`)
}
basic.onBeforeCompile=stones.onBeforeCompile=sunlight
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
 gl_FragColor=vec4(1.,.91,.71,fall*density*smoothstep(14.,160.,dist)*(1.-dusk)*.49);
 }`,blending:T.AdditiveBlending})
for(const [x,y,h,r] of [[-16,101,100,156],[110,31,62,47],[-26,195,163,103],[-100,-34,34,116]]){
 const g=new T.PlaneGeometry(r,300)
 g.applyMatrix4(new T.Matrix4().makeShear(0,0,-.62,.64,0,0))
 const beamMesh=new T.Mesh(g,shafts)
 beamMesh.position.copy(point(x,y,h))
 beamMesh.renderOrder=5;scene.add(beamMesh)
}

const glow=new T.PointLight(0xffa053,0,14)
scene.add(glow)
let dragging=false,current=-1,night=false,pins=false,frame=0
const buttons=[],markers=[]
places.forEach(([name,area,txt,ref,x,y],i)=>{
 let b=document.createElement('button')
 b.innerHTML='<em>'+String(i+1).padStart(2,'0')+'</em>'+name
 b.onclick=()=>look(i);$('#list').append(b);buttons.push(b)
 if([1,2,4,6,8,9,10,12,13,15,19,20].includes(i)){
  let pin=document.createElement('button');pin.className='pin';pin.textContent=name;pin.onclick=b.onclick
  $('#markers').append(pin);markers.push([pin,point(x,y+bend(x,y),H(y)+(i===15?80:4))])
 }
})
function draw(){
 if(frame)return
 frame=requestAnimationFrame(()=>{
  frame=0
  const distance=cam.position.distanceTo(control.target)
  const range=distance<13?133:1100
  const nearFog=current>=0?Math.max(0,Math.min(1,(24-distance)/11)):0
  scene.fog.density=T.MathUtils.lerp(night?.00116:.00084,.019,nearFog)
  for(const mesh of districts){
   const b=mesh.boundingSphere
   mesh.visible=cam.position.distanceTo(b.center)<(mesh.userData.fine?94:range)+b.radius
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
 atmosphere(dark)
 scene.fog=new T.FogExp2(dark?0x183361:0x94c6df,.00126)
 sky.intensity=dark?.69:1.06;sun.intensity=dark?1.22:5.3
 sun.color.set(dark?0x98beff:0xffdfaa)
 water.material.uniforms.nightMix.value=dusk.value
 lit.color.set(dark?0xffbe55:0xe68539).multiplyScalar(dark?3.5:.4)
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
  eye=i===-2?point(0,39,624):point(147,-454,86)
  aim=point(0,i===-2?48:58,i===-2?0:67);fov=i===-2?65:36
 }
 $('#info').hidden=!p;$('#panel').hidden=true
 buttons.forEach((b,j)=>b.classList.toggle('on',j===i))
 $('#map').classList.toggle('on',i===-1);$('#top').classList.toggle('on',i===-2)
 $('#pins').hidden=!!p
 cam.position.copy(eye);control.target.copy(aim)
 cam.fov=fov+max(0,1.18-mobile)*(p?29:47)
 cam.updateProjectionMatrix();control.update()
 const close=eye.distanceTo(aim)<24,r=close?10:324
 sun.shadow.bias=close?-.000036:-.00088;sun.shadow.normalBias=close?.014:.21
 sun.target.position.copy(aim);sun.position.copy(aim).add(new V(-155,250,160))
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
// Prevent the orbit from slipping underneath the river, while still allowing
// a cat-height eye to look up. Postpone the reflection pass during a drag.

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
 $('#clear').textContent=clean?'返回地图':'净览'
}
$('#clear').onclick=clearView
let startTap
renderer.domElement.addEventListener('pointerdown',e=>startTap=[e.clientX,e.clientY])
renderer.domElement.addEventListener('pointerup',e=>{
 if(startTap&&document.body.classList.contains('clean')&&hypot(e.clientX-startTap[0],e.clientY-startTap[1])<4)clearView()
})
window.onkeydown=e=>{
 if(e.key==='Escape'&&document.body.classList.contains('clean'))clearView()
 if(e.key.toLowerCase()==='h')clearView()
 if(e.key==='ArrowRight')$('#next').click();if(e.key==='ArrowLeft')$('#back').click();if(e.key==='Escape')$('#panel').hidden=true}
resize()
