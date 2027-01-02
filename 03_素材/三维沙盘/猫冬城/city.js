import {passView,weatherAt,X,Y,Z} from './snowline.js'
import {snowWeather} from './weather.js'
import {orbitView,syncView} from '../共同营造/视向.mjs'
import {forestView,walker,trunk,flurries,lakeTurn} from './cedar.js'
import {restingAt} from './船棚.js'
import {closeSounds} from '../共同营造/近响.js'
import {travel as southTravel} from '../共同营造/旅途.js'
import {meshHeight,plinth} from './hillside.js'
import {catFrame,metrics} from '../共同营造/世界.js'
const [catX,catY,catZ]=catFrame('猫冬城',.448,.90,.55)
import {rendererFor} from '../共同营造/兼容.js'
import {mistGLSL} from './cloud.js'
import {streetPlan} from './map.js'
import {coat,surface,headFrame} from './finishes.js'
import {hull,mirrorRiver,afloat,isBoatView,arrivalSeason} from './river.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {views as closeViews,riverViews} from './views.js'
import {createFlight,bindFlight} from './flight.js'
import {buildBend} from './bend.js'
const {sin,cos,PI,abs,exp,max,min,hypot}=Math
const V=T.Vector3, color=c=>new T.Color(c), $=id=>document.getElementById(id)
let seed=19
function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
const range=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(a.length*rnd())]
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.034,4600)
const renderer=rendererFor(T,{antialias:false,preserveDrawingBuffer:true})
document.body.prepend(renderer.domElement)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
const orbit=orbitView(new OrbitControls(cam,renderer.domElement))
orbit.minDistance=.35; orbit.maxDistance=2400;orbit.maxPolarAngle=PI*.84
const sun=new T.DirectionalLight(),sky=new T.HemisphereLight()
sun.castShadow=true;sun.shadow.mapSize.setScalar(1536)
sun.shadow.radius=2.1
scene.add(sun,sun.target,sky)
const lights=[]
function fire(x,y,z,intensity,d,c=0xff993d){
 const l=new T.PointLight(c,intensity,d,1.65)
 l.position.set(x,y,z);lights.push([l,intensity]);scene.add(l)
}
const oak=0x884c33,bark=0x4b3029,jet=0x332329,ginger=0xc36d3d,pale=0xffe5b2,
 teal=0x2a7276,slate=0x384458,stone=0x736668,clay=0xa0472d,powder=0xf4f8ff
const shape={
 hull:hull(),coat:coat(),
 block:new T.BoxGeometry(),bank:new T.SphereGeometry(1,7,4),ball:new T.SphereGeometry(1,12,8),lump:new T.IcosahedronGeometry(1,0),
 post:new T.CylinderGeometry(1,1,1,9),fir:new T.ConeGeometry(1,1,8),
 lip:new T.TorusGeometry(1,.046,6,24),glow:new T.SphereGeometry(1,10,8),
 paper:new T.BoxGeometry(),shade:new T.PlaneGeometry()
}
// A single solid infill meets both slopes of the gable without stepped gaps.
const gable=new T.Shape()
gable.moveTo(-.5,0);gable.lineTo(.5,0);gable.lineTo(0,1);gable.closePath()
shape.gable=new T.ExtrudeGeometry(gable,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateY(Math.PI/2)
shape.hip=new T.ConeGeometry(Math.SQRT1_2,1,4).rotateY(Math.PI/4).translate(0,.5,0).toNonIndexed()
shape.hip.computeVertexNormals()
const windows={}
for(const key of ['shut','lit','evening']){
 shape[key]=shape.paper
 windows[key]=new T.MeshBasicMaterial()
}
const lightPaper=new T.MeshBasicMaterial(),lampLight=new T.MeshBasicMaterial()
const material=new T.MeshLambertMaterial()
const furMat=material.clone(),hullMat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
const canvas=document.createElement('canvas');canvas.width=canvas.height=64
const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(32,32,1,32,32,32)
grad.addColorStop(0,'rgba(23,13,25,.69)');grad.addColorStop(1,'rgba(24,13,25,0)')
ctx.fillStyle=grad;ctx.fillRect(0,0,64,64)
const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false})
const batch=new Map(),parts=[],dummy=new T.Object3D()
let frame=new T.Matrix4(),season='both',close=false
function detail(fn){const previous=close;close=true;fn();close=previous}
function local(x,y,z,angle,fn){
 const save=frame
 frame=save.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(x,y,z))
 fn();frame=save
}
function only(which,fn){const prev=season;season=which;fn();season=prev}
function emit(type,c){
 dummy.updateMatrix()
 const m=frame.clone().multiply(dummy.matrix),e=m.elements
 if(!e.every(Number.isFinite)||m.determinant()<=0)throw Error('模型尺寸不合法 '+type)
 const key=[type,season,Math.floor(e[12]/48),Math.floor(e[14]/48),Number(close)].join(':')
 if(!batch.has(key))batch.set(key,[])
 batch.get(key).push([m,color(c)])
}
function put(k,x,y,z,w,h,d,c,yaw=0,rx=0,rz=0){
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,yaw,rz,'YXZ');emit(k,c)
}
const box=(...p)=>put('block',...p),ball=(...p)=>put('ball',...p),post=(x,y,z,r,h,c=bark)=>put('post',x,y+h/2,z,r,h,r,c)
const shadow=(x,h,z,w,d)=>put('shade',x,h+.008,z,w,d,1,0xffffff,0,-PI/2)
const ring=(x,y,z,r,c)=>put('lip',x,y,z,r,r,r,c,0,PI/2)
function beam(a,b,w,c,d=w){
 const u=new V(...a),v=new V(...b)
 dummy.position.lerpVectors(u,v,.5);dummy.scale.set(w,d,u.distanceTo(v))
 dummy.quaternion.setFromUnitVectors(new V(0,0,1),v.sub(u).normalize());emit('block',c)
}
function finish(){
 for(const [k,data] of batch){
  const [type,s,,,short]=k.split(':')
  const m=new T.InstancedMesh(shape[type],({coat:furMat,sitting:furMat,hull:hullMat,coil:banded,sweep:banded,bough:needled,glow:lampLight,paper:lightPaper,shade})[type]||windows[type]||material,data.length)
  data.forEach(([mat,c],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,c)})
  m.castShadow=m.receiveShadow=m.material===material||m.material===furMat||m.material===hullMat||m.material===banded||type==="bough"
  m.computeBoundingSphere();m.userData.season=s;m.userData.detail=short==="1"
  m.userData.small=['lip','ball','coat','fir','sweep','coil','sitting','shade','lump'].includes(type)
  parts.push(m);scene.add(m)
 }
 batch.clear()
}
// Light reaching the path is baked once in world space, sampled on the
// terrain and snow banks only. Its source is the actual outward window.
const glassSpill=document.createElement('canvas')
glassSpill.width=glassSpill.height=1024
const room=glassSpill.getContext('2d')
room.setTransform(4,0,0,4,512,512)
room.fillStyle='black';room.fillRect(-128,-128,256,256)
room.globalCompositeOperation='lighter'
function spill(x,y,z,w){
 const p=new V(x,y,z).applyMatrix4(frame)
 const front=new V(0,0,1).transformDirection(frame)
 room.save()
 room.translate(p.x,p.z)
 room.rotate(Math.atan2(-front.x,front.z))
 room.scale(w*.63+.82,1.+p.y*.244)
 const g=room.createRadialGradient(0,0,0,0,0,2.18)
 g.addColorStop(0,'#fff');g.addColorStop(.48,'#434343');g.addColorStop(1,'#000')
 room.fillStyle=g;room.fillRect(-2.2,-.12,4.4,2.34)
 room.restore()
}
const radiance=new T.CanvasTexture(glassSpill)
const lanterns=[]
function lanternMist(){
 const c=document.createElement('canvas');c.width=c.height=128
 const ink=c.getContext('2d'),g=ink.createRadialGradient(64,64,0,64,64,64)
 for(const [r,a] of [[0,.65],[.15,.42],[.4,.112],[.7,.032],[1,0]])g.addColorStop(r,'rgba(255,172,92,'+a+')')
 ink.fillStyle=g;ink.fillRect(0,0,128,128)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 const lampMist=new T.SpriteMaterial({map:tex,depthWrite:false,blending:T.AdditiveBlending})
 for(const [p,r] of lanterns){
  const effect=new T.Sprite(lampMist)
  effect.position.copy(p);effect.scale.setScalar(r*11)
  scene.add(effect)
 }
 return lampMist
}


function lamp(x,y,z,r=.19){
 lanterns.push([new V(x,y,z).applyMatrix4(frame),r])
 put('glow',x,y,z,r,r*1.29,r,0xffc062)
 for(const s of [-1,1])post(x,y+s*1.16*r-.09*r,z,r*.64,.18*r,jet)
 post(x,y+1.22*r,z,.018,.28,bark)
}
function bowl(x,y,z,r=.18,c=teal){
 post(x,y,z,.56*r,.26*r,c)
 for(let i=0;i<9;i++)ring(x,y+r*(.25+.062*i),z,r*(.58+.42*Math.sqrt(i/8)),i===8?pale:c)
 post(x,y+.61*r,z,r*.934,.048*r,0xffdfaa)
}

// One continuous contour from haunches to nape, with an offset spine.
const profileCat=new T.CatmullRomCurve3([
 new V(.03,.013,-.11),new V(.209,.04,-.144),new V(.256,.176,-.128),
 new V(.23,.361,-.073),new V(.186,.542,.056),new V(.142,.644,.117),new V(.08,.701,.128)])
const spine=[],faces=[]
for(let j=0;j<=20;j++){
 const {x:r,y,z}=profileCat.getPoint(j/20)
 for(let k=0;k<32;k++){
  const a=PI*k/16
  spine.push(r*cos(a),y,z+r*sin(a)*(1.13+.28*(1-j/20)))
  const l=j*32+k,m=j*32+(k+1)%32
  if(j<20)faces.push(l,l+32,m,m,l+32,m+32)
 }
}
shape.sitting=new T.BufferGeometry()
shape.sitting.setAttribute('position',new T.Float32BufferAttribute(spine,3))
shape.sitting.setIndex(faces);shape.sitting.computeVertexNormals()
// A bent tapered tail. Follow the curve after the body turns, rather than
// leaving a string of beads on the sill. Guard hairs catch the sun along it.
function curled(nap){
 const nodes=[]
 for(let i=0;i<44;i++){
  const t=i/43,q=t*3.28
  nodes.push(new V(nap?-.443*cos(q)-.06:-.048-.69*t,.074,nap?.381*sin(q)-.016:-.31-.254*sin(q)))
 }
 const g=new T.TubeGeometry(new T.CatmullRomCurve3(nodes),60,.072,12,false)
 const cols=[]
 for(let i=0;i<=60;i++){
  const c=color(i>54?0xfff6de:i%13<4?0xa27063:0xffffff)
  for(let j=0;j<=12;j++)cols.push(c.r,c.g,c.b)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
 return g
}
shape.coil=curled(true);shape.sweep=curled(false)
const banded=material.clone();banded.vertexColors=true


let moveSleeper=()=>{}
function setNap(centre,head){
 // Rotate about the neck in world space, keeping the head round at all angles.
 const q=new V()
 moveSleeper=t=>{
  const turn=t%26,phase=turn%13
  const f=smooth(5,7,phase),lift=smooth(4,5,phase)*(1-smooth(7,8,phase))
  const a=.96*(turn<13?f:1-f)
  for(const m of head){
   m.rotation.set(-.26*lift,a,0)
   q.copy(centre).applyEuler(m.rotation)
   m.position.subVectors(centre,q);m.position.y+=.126*lift
  }
 }
}
function cat(x,y,z,angle,fur=0xe49a53,pose='sit',scale=1){
 local(x,y,z,angle,()=>{
 const root=frame.clone()
 frame.scale(new V(scale*catX,scale*catY,scale*catZ))
 const white=0xffeddb
 const furball=(...p)=>put('coat',...p)
 const atStove=pose==='hearth',nap=pose==='sleep'||atStove,tall=pose==='sit'
 shadow(0,0,.03,.97,1.21)
 if(nap){
  furball(-.055,.211,-.087,.397,.216,.341,fur)
  furball(.068,.26,-.021,.24,.185,.22,fur)
  for(const i of [-1,1])furball(.235+i*.084,.084,.248,.115,.073,.126,white)
  furball(-.26,.195,.025,.234,.195,.274,fur)
 }else{
  if(tall)put('sitting',0,0,0,1,1,1,fur)
  else furball(0,.201,-.12,.244,.197,.335,fur)
  if(!tall)furball(0,.226,.085,.188,.193,.231,fur)
  ball(0,tall?.417:.187,.20,.148,tall?.241:.14,.119,white)
  for(const s of [-1,1]){
   ball(.135*s,.162,-.096,.133,.167,.199,fur)
   if(tall)ball(.104*s,.179,.19,.063,.17,.069,fur)
   ball(.11*s,.048,tall?.218:.339,.064,.048,tall?.105:.17,white)
  }
 }
 const a=nap?.229:0,b=nap?.236:tall?.19:.34,h=nap?.276:tall?.703:.388
 const bodyFrame=frame
 if(atStove)finish()
 const headStart=parts.length
 frame=root.multiply(headFrame(a,h,b,nap?-.32:.13,scale,[catX,catY,catZ]))
 {
  furball(0,0,0,.224,.195,.198,fur)
  for(const s of [-1,1]){
   put('fir',s*.132,.164,0,.104,.207,.078,fur,0,-.11,-s*.32)
   put('fir',s*.130,.165,.031,.058,.147,.047,0xbc7771,0,-.11,-s*.24)
   ball(.047*s,-.059,.158,.074,.057,.052,white)
   if(nap){
    beam([.047*s,.005,.197],[.091*s,.001,.184],.009,jet)
    beam([.091*s,.001,.184],[.149*s,.024,.148],.009,jet)
   }
   else{
    ball(.086*s,.013,.171,.039,.043,.023,0xb29a4f)
    ball(.086*s,.014,.186,.021,.036,.014,jet)
    ball(.086*s-.012,.032,.202,.008,.008,.006,white)
   }
   for(let i=0;i<3;i++)beam([s*.085,-.061,.197],[s*.299,-.088+.031*i,.233],.003,white)
  }
  ball(0,-.035,.207,.025,.017,.014,0xa45d55)
 }
 if(atStove){
  finish()
  const centre=new V().setFromMatrixPosition(frame),head=parts.slice(headStart)
  setNap(centre,head)
 }
 frame=bodyFrame
 put(nap?'coil':'sweep',0,0,0,1,1,1,fur)
 ball(nap?.379:-.738,.074,nap?-.068:-.275,.072,.072,.072,fur)

 })
}
// A terrace under the western windows, a gently tilted basin beyond it.
const ground=(x,z)=>{
 const r=hypot(x,z)
 const west=1-smooth(8,39,hypot(x+53,z+35))
 return 13*west+smooth(27,100,r)*(3+2*sin(.044*x+.018*z)+3*cos(z*.062))*(1-west)
  +smooth(93,231,r)*(4+6*cos(.034*x)*sin(.035*z)+3*sin(.04*x+.012*z))+smooth(260,470,r)*(-4)
}
const groundMat=new T.MeshLambertMaterial({side:T.DoubleSide})
function grid(nx,nz,pos,mat,facets=false){
 const p=[],idx=[]
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  p.push(...pos(i/nx,j/nz))
  if(i<nx&&j<nz){
   let a=j*(nx+1)+i,b=a+nx+1
   idx.push(a,b,a+1,b,b+1,a+1)
  }
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx)
 if(facets)g=g.toNonIndexed()
 g.computeVertexNormals()
 const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;scene.add(mesh)
 return mesh
}
const groundMesh=grid(230,230,(a,b)=>{
 const f=t=>t*(97+148*t*t+305*t**6)
 const x=f(2*a-1),z=f(2*b-1)
 return [x,ground(x,z)-.021,z]
},groundMat)
// Draw compacted snow, thresholds and the exposed spring tracks in world
// coordinates. One map follows the actual uneven surface (no floating decals).
const trace=document.createElement('canvas')
trace.width=trace.height=2048
const pen=trace.getContext('2d')
pen.setTransform(8,0,0,8,1024,1024)
pen.fillStyle='white';pen.fillRect(-128,-128,256,256)
pen.lineCap=pen.lineJoin='round'
function track(pts,width=2.46){
 pen.beginPath();pen.moveTo(...pts[0])
 for(const p of pts.slice(1))pen.lineTo(...p)
 for(const [scale,c] of [[1.23,'#51648926'],[1,'#90a6bf9c'],[.77,'#dee3eb73']]){
  pen.lineWidth=width*scale;pen.strokeStyle=c;pen.stroke()
 }
}
const roads=[
 [[-125,2],[-84,3],[-58,1],[-40,3],[-25,1],[-12,2],[0,1],[19,1],[33,2],[51,-5],[76,-3],[110,10],[128,9]],
 [[-1,-128],[3,-91],[4,-54],[-2,-27],[2,-22],[-8.77,-18],[-9,-7],[-6,-3],[0,-1],[0,23],[2,30],[12,34],[12,53],[7,73],[-5,96],[7,128]],
 [[-115,-21],[-63,-32],[-45,-34],[-41,-28],[-34,-24],[-9,-25],[10,-24],[42,-24],[82,-34],[113,-39]],
 [[-84,43],[-58,38],[-43,32],[-30,29],[-11,25],[0,23],[17,26],[42,24],[60,29],[95,48]],
 [[-31,73],[-35,47],[-30,29],[-29,13],[-30,-13],[-34,-24],[-32,-54],[-36,-71]],
 [[29,74],[30,49],[30,32],[31,14],[31,1],[30,-14],[30,-24],[30,-54],[24,-71]]
]
for(const road of roads)track(road,3.13)
track([[0,-1],[.3,-6]],2.9)
function joinRoad(x,z){
 let nearest=Infinity,end
 for(const line of roads)for(let j=1;j<line.length;j++){
  const [a,b]=line[j-1],dx=line[j][0]-a,dz=line[j][1]-b
  const t=T.MathUtils.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1)
  const u=a+t*dx,v=b+t*dz,d=hypot(u-x,v-z)
  if(d<nearest){nearest=d;end=[u,v]}
 }
 track([[x,z],end],1.66)
}
pen.strokeStyle="#ffffff";pen.lineWidth=3;pen.strokeRect(-128,-128,256,256)
const footprints=new T.CanvasTexture(trace)
const profile=groundMesh.geometry.attributes.position,uv=[]
for(let i=0;i<profile.count;i++)uv.push(.5+profile.getX(i)/256,.5-profile.getZ(i)/256)
groundMesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
footprints.colorSpace=T.SRGBColorSpace
groundMat.map=footprints
const bareTracks=new T.CanvasTexture(document.createElement('canvas'))
function prepareThaw(){
 const c=bareTracks.image;c.width=c.height=2048
 const ctx=c.getContext('2d')
 ctx.drawImage(trace,0,0)
 const pixels=ctx.getImageData(0,0,2048,2048),q=pixels.data
 for(let i=0;i<q.length;i+=4){
  const dirt=min(1,(255-q[i])/58)
  q[i]=255-9*dirt;q[i+1]=255-99*dirt;q[i+2]=255-89*dirt
 }
 ctx.putImageData(pixels,0,0)
}

// Three watersheds at different depths. From the west sill the pass is left of the peak.
const climate={value:0},summer={value:0},afterglow={value:0},keyLight={value:new V()}
const passage={value:0}
const ridges=new T.ShaderMaterial({
 side:T.DoubleSide,uniforms:{clockLight:climate,thaw:summer,afterglow,keyLight,passage},
 vertexShader:`varying vec3 point;void main(){point=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:mistGLSL+`varying vec3 point;uniform float clockLight,thaw,afterglow;uniform vec3 keyLight;
 void main(){
  vec3 n=normalize(cross(dFdx(point),dFdy(point)));
  if(n.y<0.)n=-n;
  float gain=1.+1.37*smoothstep(860.,1350.,-point.x);
  float d=length(cameraPosition-point)/gain,y=point.y/gain;
  float snow=smoothstep(.31,.73,n.y+.07*sin(point.x*.53)+.04*cos(point.z*.49))*smoothstep(9.+thaw*86.,50.+thaw*50.,y);
  float frost=smoothstep(15.,145.,y);
  vec3 sunDir=keyLight;
  float diffuse=pow(max(0.,dot(n,sunDir)),.85);
  float hill=smoothstep(60.,190.,y);
  float shaft=smoothstep(44.,130.,y+sin(point.x*.02)*22.+point.x*.03);
  vec3 stone=mix(vec3(.058,.106,.169),vec3(.20,.31,.48),frost);
  vec3 tint=mix(vec3(.30,.43,.60),vec3(.66,.75,.91),frost);
  vec3 c=mix(stone,tint,snow);
  vec3 lit=mix(vec3(.78,.65,.54),vec3(1.,.94,.85),snow);
  if(clockLight>.5){c*=vec3(.86,.69,.81);lit*=vec3(1.14,.72,.51);shaft=smoothstep(85.,180.,y+sin(point.z*.021)*21.);}
  // Late western light catches windward outcrops through a break in cloud.
  // A shoulder in the high valley keeps the town below in cold skylight.
  if(afterglow>.5){
   float fold=sin(.128*point.x+.14*point.y+sin(.12*point.z))*.019+.021*cos(.084*point.z);
   float altitude=y+.059*point.z+4.*cos(point.z*.049)+8.*sin(point.x*.035);
   float cut=smoothstep(121.,167.,altitude);
   float edge=clamp(.61+.45*n.y-.32*n.x+fold+.23*n.z,.0,1.);
   vec3 blue=mix(vec3(.16,.18,.30),vec3(.44,.52,.72),snow);
   vec3 gold=mix(vec3(.78,.327,.175),vec3(1.,.928,.692),edge);
   c=mix(blue,gold,cut*edge*(.51+.49*snow));
  }else c=mix(c,lit,diffuse*shaft);
  float base=smoothstep(-2.,40.,y);
  if(thaw>.5){
   vec3 field=vec3(.465,.517,.331)*(.85+.19*n.y+.085*sin(point.z*.062+sin(point.x*.076)));
   c=mix(field,c,smoothstep(23.,84.,y));
  }
  c=mix(mix(vec3(.648,.735,.857),vec3(.412,.497,.315),thaw),c,base);
  float haze=(1.-exp(-.00124*d))*(1.-.59*hill);
  float cloud=sin(point.x*.012+sin(point.z*.037))+cos(point.z*.029);
  haze+=.35*smoothstep(460.,790.,d)*exp(-pow(abs(y-72.-cloud*7.)/16.,2.));
  haze=min(haze,.98);
  haze+=.08*exp(-abs(y-29.)*.051);
  vec3 air=clockLight<.5?vec3(.86,.90,.98):vec3(.99,.70,.565);
  if(afterglow>.5)air=mix(vec3(.37,.44,.643),vec3(.963,.639,.525),smoothstep(32.,135.,y));
  if(clockLight>1.5){c=c*vec3(.36,.45,.64);air=vec3(.18,.288,.49);}
  vec3 peak=passCloud(mix(c,air,haze),cameraPosition/2.37,point/2.37,clockLight,afterglow);
  gl_FragColor=vec4(pow(max(peak,vec3(.001)),vec3(2.2)),1.);
  #include <colorspace_fragment>
 }`
})
const bell=(x,c,r)=>exp(-(((x-c)/r)**2))
function ridge(a,k,t){
 const u=sin(a),v=cos(a)
 const m=(c,r)=>exp((cos(a-c)-1)/(r*r))
 const relief=k===0?(.24+m(1.45,.57)+m(-1.98,.42)*.66+m(.6,.28)*.46)*41:
 k===1?29+m(.86,.38)*93+m(2.67,.76)*73+m(-1.03,.29)*70+m(-.35,.21)*49:
 63+m(-.242,.166)*116+m(-.54,.275)*91+m(-1.95,.36)*161+m(1.55,.47)*156+m(2.21,.24)*131
 const q=a+.027*sin(t*6+u*6)+.008*cos(u*23+t*6)+k
 let tooth=0
 for(let j=0;j<6;j++){
  const f=13*2**j
  tooth+=(.60-abs(sin(q*f+sin(f*.348*q)+1.2*sin(3*t+j*2))))*(.253/1.74**j)
 }
 const slope=max(0,1-abs(t-.693+.058*cos(a*23))*1.58)
 const h=relief*(1+tooth)*slope**1.39-6
 const r=[181,322,513][k]+[171,254,494][k]*t+sin(a*11+2*t)*17+sin(a*4)*27
 return [u*r,h+4.,v*r]
}
for(let k=0;k<3;k++){
 const rangeMesh=grid([352,524,1056][k],[19,32,60][k],(a,t)=>ridge(a*2*PI,k,t),ridges)
 rangeMesh.receiveShadow=false
}


// Roof faces rise to a ridge along the east-west beam. Timber snow
// guards leave the entrances on the gable ends clear of the drip line.
function roof(w,d,h,rise,cap=.24,detail=true){
 const a=Math.atan2(rise,d/2),len=hypot(d/2,rise)
 for(const s of [-1,1]){
  const tilt=s*a
  box(0,h+rise/2,s*d/4,w,.19,len+.05,slate,0,tilt)
  box(0,h-.085,s*(d/2-.13),w,.19,.19,bark)
  only('snow',()=>{
   box(0,h+rise/2+cap*.57+.075,s*(d/4+.057),w+.09,cap,len+.08,powder,0,tilt)
   if(detail)for(let j=0;j<9;j++){
    const x=w*(j/9-.446)
    if(cos(j*7.85+w*2.65)<-.119){
     const ic=.12+.383*(cos(x*37)**2)
     put('fir',x,h-ic/2,s*(d/2-.013),.036,ic,.045,0xaecce7,0,PI)
    }
    put("bank",w*(j/9-.446),h+.19,s*(d/2-.014),w*.076,.121+.024*sin(j*6.4),.173,powder,0,tilt)
   }
  })
  if(detail)for(let j=-5;j<=5;j++)box(w*j*.091,h+rise/2+.105,s*d/4,.05,.062,len+.02,0x526070,0,tilt)
  for(const t of [-1,1])beam([t*w/2,h,s*d/2],[t*w/2,h+rise,0],.139,oak)
 }
 box(0,h+rise+.08,0,w+.24,.169,.246,bark)
 only('snow',()=>box(0,h+rise+cap+.078,0,w+.18,.125,.32,powder))
}
const smoke=[]
function flue(x,y,z,h,r=.34){
 box(x,y+h/2,z,r,h,r,stone)
 box(x,y+h,z,r+.16,.153,r+.16,jet)
 const p=new V(x,y+h,z).applyMatrix4(frame)
 smoke.push(p)
}
function windowFrame(x,h,z,w=1.22,d=1.13){
 spill(x,h,z,w)
 box(x,h,z,w+.19,d+.23,.122,bark)
 put('paper',x,h,z+.068,w,d,.033,pick([0xffbe72,0xf4ac63,0xffdd96]))
 for(let i=-1;i<=1;i++)box(x+i*w*.27,h,z+.095,.035,d,.04,oak)
 box(x,h+d*.21,z+.084,w,.039,.05,oak)
 box(x,h-d*.5-.085,z+.097,w+.34,.094,.33,oak)
 only('snow',()=>box(x,h-d*.5-.001,z+.17,w+.26,.082,.154,powder))
}
// An open aperture in an opaque paper lattice. The pane swings out, never transparent.
let frostEye
function bay(w,d,fur){
 const x=w*.263,y=1.31,z=d*.5
 local(x,y,z,0,()=>{
  box(0,0,.033,1.55,1.15,.12,bark)
  put('paper',0,0,.11,1.38,.94,.042,0xffd492)
  for(const s of [-1,1]){
   box(.723*s,0,.46,.093,1.09,.84,oak)
   box(0,.512*s,.48,1.54,.114,.92,oak)
   box(.389*s,0,.923,.043,.962,.04,bark)
  }
  only('snow',()=>{

   cat(0,-.589,.473,-.13,fur,'sit')

   box(0,.62,.46,1.6,.11,1.04,powder)
   box(0,-.515,.978,1.64,.097,.133,powder)
  })
  for(const side of [-1,1]){
   box(.539*side,0,.89,.29,.915,.037,oak)
   put('paper',.539*side,0,.919,.242,.86,.032,0xd09c5d)
   box(.539*side,.087,.938,.279,.041,.041,bark)
  }
  const tilt=1.12
  box(0,.455-.45*cos(tilt),.92+.45*sin(tilt),.76,.905,.067,oak,0,-tilt)
  put('paper',0,.455-.45*cos(tilt)-.038,.92+.45*sin(tilt)+.02,.695,.81,.035,0xe3c493,0,-tilt)
  for(const side of [-1,1])beam([.387*side,-.37,.92],[.375*side,.09,1.69],.031,bark)
  if(!frostEye)frostEye=new V(0,0,.94).applyMatrix4(frame)
 })
}

const lots=[]
// Extra rooms over the coals, a lean-to cut into the north side, deep timber
// sills on the south, and an old gable showing above a covered passage.
function additions(x,z,w,d,y,r,close){
 const a=sin(x*5.135+z*2.519),b=cos(x*3.7+z*.416)
 const edge=d*.5
 for(const s of [-1,1]){
  const h=y+.08,tx=s*w*.5
  box(tx,h+.07,0,.204,.145,d+.36,bark)
  for(const j of [-1,1])beam([tx,h,j*edge],[tx,h+r,0],.158,jet)
  box(tx,h+r*.445,0,.226,r*.88,.151,bark)
  if(close){
   for(let j=-2;j<=2;j++)box(tx,h+.1+j*j*.003,j*.34,.22,r*.6,.056,bark)
   for(const j of [-1,1])beam([tx,h+.16,0],[tx,h+r*.46,j*edge*.411],.073,bark)
  }
 }
 if(a>.04){
  const tx=b*w*.237,level=y+.59
  local(tx,level,d*.331,-PI*.5,()=>{
   box(0,.381,0,1.91,1.12,1.83,oak)
   roof(2.31,2.36,.91,.73,.164,false)
   box(1.006,.512,0,.12,.83,1.546,bark)
   put('paper',1.08,.53,0,.056,.61,1.253,0xffc675)
   for(let i=-1;i<=1;i++)box(1.12,.531,i*.281,.05,.62,.045,bark)
   box(1.13,.152,0,.218,.091,1.61,oak)
  })
 }
 if(!close)return
 if(y>4&&a<.34){
  box(0,2.515,edge+.409,w+.08,.22,1.046,bark)
  for(let i=-6;i<=6;i++)box(i*w/12,2.91,edge+.836,.07,.715,.07,oak)
  box(0,3.28,edge+.83,w+.19,.105,.111,bark)
  for(const j of [-1,1]){
   post(j*(w/2-.11),2.61,edge+.788,.084,y-2.612)
   beam([w*.445*j,1.9,edge],[w*.445*j,2.42,edge+.72],.145,oak)
  }
  only('snow',()=>box(0,3.376,edge+.83,w+.22,.086,.16,powder))
 }
 if(b<.28){
  const wide=w*(.56+.1*a),cx=w*.157*a
  box(cx,1,-edge-.72,wide,1.94,1.58,0x674639)
  box(cx,2.02,-edge-.77,wide+.54,.188,2.26,slate,0,-.32)
  only('snow',()=>box(cx,2.222,-edge-.78,wide+.56,.257,2.32,powder,0,-.32))
  local(cx,0,-edge-1.536,PI,()=>windowFrame(0,1,0,1.5,.71))
 }
 for(let j=-2;j<=2;j++){
  const t=w*.215*j
  beam([t,y-.48,edge],[t,y+.062,edge+.61],.089,oak)
 }
 for(let j=0;j<3;j++){
  box(-.68,.84+j*.31,edge+.597,.082,.086,.433,oak)
  box(.68,.84+j*.31,edge+.597,.082,.086,.433,oak)
 }
}
// Long linked hoods give the doorways a common dry strip. Leave the middle
// of each court free. Only the bays at the two ends touch the old door hoods.
function veranda(x,z,angle,span,braces=true){
 local(x,ground(x,z),z,angle,()=>{
  const bays=Math.ceil(span/2.45)
  for(const j of [-1,1]){
   box(0,1.932,j*.48,span+.67,.125,1.17,slate,0,.355*j)
   only('snow',()=>box(0,2.104,j*.49,span+.75,.235,1.19,powder,0,.355*j))
   box(0,1.68,j*.733,span+.34,.156,.138,bark)
   for(let i=0;i<=bays;i++){
    const u=(i/bays-.5)*span
    post(u,-.37,j*.75,.083,2.1,oak)
    if(braces)for(const a of [-1,1])beam([u,1.26,j*.75],[u+.349*a,1.67,j*.75],.087,bark)
   }
  }
  for(let j=0;j<32;j++){
   const pitch=(span+.18)/32
   box((j-15.5)*pitch,.076,0,pitch-.005,.213,1.72,j%3===0?0x9a5330:oak)
  }
  for(let i=0;i<bays;i++)if(i%2===0)lamp((i/bays-.5)*span+.59,1.26,.712,.128)
  only('snow',()=>box(0,2.298,0,span+.77,.12,.39,powder))
 })
}


const oldSurface=meshHeight(profile,230,230)
function cottage(x,z,yaw,w,d,n=1){
 lots.push([x,z])
 pen.fillStyle="#59688140";pen.fillRect(x-w*.59,z-d*.63,w*1.18,d*1.26)
 const h=ground(x,z),close=hypot(x,z)<49
 local(x,h,z,yaw,()=>{
  const y=n*2.43,r=d*(.331+.066*sin(x+z*.36))
  const c=pick([0x794533,0x9c5d40,0x684134,0x956447,0x956344,0x754330])
  const low=min(-.33,...[-1,1].flatMap(a=>[-1,1].map(b=>ground(x+a*w*.61,z+b*d*.68)-h-.25)))
  plinth(w+.19,d+.14,metrics.猫冬城,(u,v)=>oldSurface(x+u*cos(yaw)+v*sin(yaw),z-u*sin(yaw)+v*cos(yaw))-h-.38,
   (u,t,v,...args)=>box(u,t+.38,v,...args),stone)
  box(0,(y+.32)/2,0,w,y-.32,d,c)
  for(let j=0;j<7;j++)box(0,y+r*(j+.5)/7,0,w,r/7+.013,d*(1-j/7),c)
  roof(w+1.24,d+1.66,y+.1,r+.43,.29+.081*cos(x*8),close)
  for(const s of [-1,1]){
   local(0,0,0,s===1?0:PI,()=>{
    for(let j=0;j<n;j++){
     const q=1.31+2.43*j
     for(const a of [-1,1]){
      const yard=abs(x-14.86)<.01&&abs(abs(z+14)-5.34)<.01
      if(yard&&s===1&&j===0&&a===(z< -14?1:-1)){
       if(a===1)bay(w,d,0xdd934f)
       else local(-2*w*.263,0,0,0,()=>bay(w,d,0x969799))
       rnd() // match the window glass variation in the other cottages
      }else windowFrame(a*w*.263,q,d/2+.01,w*.233,1.03)
     }
     box(0,q+1.02,d*.5,w+.28,.164,.23,bark)
     box(w*.479,q-.06,0,.217,2.48,d+.25,c)
     box(w*.51,q,0,.09,1.24,1.35,bark)
     put('paper',w*.52,q,0,.081,1.02,1.12,0xffb76c)
     box(w*.533,q,0,.08,1.03,.065,oak)
    }
    for(const t of [-1,1])box(t*w*.472,y/2,d/2,.14,y,.153,bark)
    if(close)for(let j=1;j<8;j++)box(0,y*j/8,d*.5,w,.024,.047,0x4e3027)
   })
  }
  const door=d*.5+.46
  box(0,.817,door,1.32,1.67,1.03,bark)
  box(.21,.656,door+.52,.714,1.32,.048,oak)
  if(close){
   box(.21,1.02,door+.55,.465,.436,.039,bark)
   put('paper',.21,1.024,door+.577,.34,.352,.025,0xffaf56)
   box(.21,1.024,door+.598,.034,.374,.022,bark)
   box(.21,1.024,door+.598,.37,.037,.024,bark)
   box(.14,.08,door+.78,1.27,.16,.56,stone)
  }
  box(-.11,.54,door+.58,.08,.099,.12,jet)
  box(0,1.71,door,1.66,.109,1.35,slate,0,.17)
  only('snow',()=>box(0,1.843,door,1.69,.18,1.37,powder,0,.17))
  if(close)lamp(-.44,1.15,door+.57,.114)
  const record=seed
  additions(x,z,w,d,y,r,close)
  seed=record
  if(rnd()<.72){
   const tx=sin(x+z)>0?-.287*w:.277*w
   flue(tx,y,-.59,r+1.69,.418)
   only('snow',()=>ball(tx,y+r+.49,-.59,.514,.048,.45,slate,0,-.54))
  }
 })
}
// Pockets of homes share a yard; gaps between groups leave lanes.
for(const [x,z] of [[-19,-13],[19,-14],[-20,13],[21,14],[2,31],[-39,32],[39,32],
 [-38,-13],[39,-12],[16,-36],[-13,-35],[40,-38],[59,3],[-62,8],[10,53],[-18,52]]){
 joinRoad(x,z);track([[x-5,z],[x+5,z]],1.65)
 for(const s of [-1,1]){
  for(const j of [-1,1])cottage(x+j*4.14,z+s*5.34,s>0?PI:0,range(5.8,6.76),range(4,5),rnd()<.09?2:1)
 }
}
for(let j=0;j<4;j++)for(let i=0;i<36;i++){
 const a=2*PI*(i+.391*j)/36,r=79+j*12+range(-1,1)
 const x=sin(a)*r,z=cos(a)*r
 if((x< -36&&z< -12)||abs(x)<6||rnd()<.32||z>81)continue
 joinRoad(x,z)
 cottage(x,z,a+PI,range(4.96,7.6),range(4.2,5.7),rnd()<.035?2:1)
}
// Branchlets taper towards the leader. Needles and their snow caps share a seed.
function needles(winter){
 const c=document.createElement('canvas')
 c.width=384;c.height=768
 const g=c.getContext('2d'),old=seed
 seed=192
 const stroke=(x,y,a,b,width,ink)=>{
  g.beginPath();g.strokeStyle=ink;g.lineWidth=width;g.moveTo(x,y);g.lineTo(a,b);g.stroke()
 }
 g.lineCap='round'
 stroke(192,24,192,768,11,'#4b3934')
 stroke(192,1,192,651,5,'#233543')
 for(let j=0;j<94;j++){
  const y=582-j*6.22,side=j%2?1:-1,l=(10+y*.268)*range(.52,1)*side
  const h=abs(l)*range(.26,.75)+8
  const light=range(.31,.96)
  const green=pick(['#152a34','#1a3c40','#385656','#294145'])
  stroke(192,y,192+l,y+h,4,green)
  for(let k=0;k<28;k++){
   const u=k/28,a=192+l*u,b=y+h*Math.sqrt(u)+range(-6,6)
   const r=range(.36,1.18)*(1-u*.56)*(.3+abs(l)/122)
   const dx=22*r*side,dy=range(11,68)*r
   stroke(a,b,a+dx,b+dy,7*r,green)
   for(let z=1;z<=7;z++)stroke(a+dx*z/8,b+dy*z/8,a+dx*z/8+range(-12,12)*r,b+dy*z/8+range(5,17)*r,2.4,green)
   if(winter&&rnd()<light){
    stroke(a,b-4,a+dx*.88,b+dy*.29,10*r,'#849bb4')
    stroke(a,b-6,a+dx*.72,b+dy*.17-6,8*r,'#dce7ed')
   }
  }
 }
 seed=old
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 return map
}
const needled=new T.MeshLambertMaterial({map:needles(true),side:T.DoubleSide,alphaTest:.38})
const dry=needles(false)
const snowy=needled.map
shape.cedar=trunk()
shape.bough=new T.PlaneGeometry(1,1)
function pine(x,z,h,near=false,terrain=ground){
 const y=terrain(x,z)-.14,turn=x+z
 const spread=h*(.404+.115*sin(x*13)+.026*cos(z*1.7))
 const crossed=near?4:2
 for(let j=0;j<crossed;j++)
  put('bough',x,y+h*.5,z,spread,h,1,j%2?0xe6eaf3:0xffffff,turn+PI*j/crossed)
 if(near){
  post(x,y,z,h*.014,h*.67,bark)
  for(let j=0;j<42;j++){
   const t=j/42,u=turn+j*2.4,r=(1-t)*spread*(.28+.135*sin(j*18)**2),level=y+h*(.32+.66*t)
   const a=x+r*cos(u),b=z+r*sin(u)
   beam([x,level,z],[a,level-r*.39,b],.041,0x253938)
   put('lump',a,level-r*.42,b,r*.426,r*.316,r*.391,0x1c393e,-u)
   only('snow',()=>put('lump',a,level-r*.26,b,r*.455,r*.192,r*.374,powder,-u))
  }
 }
}
for(let i=0;i<2150;i++){
 const a=rnd()*PI*2,r=range(125,285)
 const x=sin(a)*r,z=cos(a)*r
 const density=sin(x*.069+z*.027)+.59*cos(z*.141)
 if(z>74&&x<39&&x> -113&&density<1.23)continue
 if(density<-.77)continue
 pine(x,z,range(4,16)*(1+.24*density))
}
for(let i=0;i<215;i++){
 const x=range(-121,-66),z=range(-76,12)
 if(z< -32&&z> -44&&x> -101)continue
 pine(x,z,range(5,16))
}


for(const [x,z,h] of [[-61.8,-28,10],[-46.2,-37,9],[-63,-41,13],[-46,-28,8.1],[8,-6,10],
 [-9,-5,8.5],[-3,8,6.1],[9,19,9],[-9,-27,12],[32,3,13],[-30,4,10],[12,31,9],[-7,52,11],[-28,-24,12]])pine(x,z,h,true)
// The great kitchen: old hearths inside a timber hall, daylight under a raised ridge.
local(0,0,-12,0,()=>{
 box(0,.014,0,13.9,.23,10.25,stone)
 for(const s of [-1,1]){
  box(0,3.01,5*s,13.74,5.8,.23,oak)
  box(6.74*s,2.91,0,.27,5.73,9.98,bark)
  for(let j=-2;j<=2;j++)post(j*3.16,.1,s*4.61,.191,6.85,bark)
  local(0,0,0,s>0?0:PI,()=>{for(const i of [-2,-1,1,2])windowFrame(i*2.52,3.36,5.11,1.62,1.97)})
  flue(s*3.2,4.2,-2.1,7.14,.87)
  flue(s*4.7,4.2,.26,5.24,.52)
  for(let i=-3;i<=3;i++)beam([i*2.09,5.65,s*5.44],[i*2.09,8.86,0],.245,bark)
 }
 for(let j=-3;j<=3;j++)box(j*2.08,5.48,0,.22,.36,11.38,oak)
 roof(15.9,12.65,5.8,3.48,.39)
 box(0,9,0,8.67,2.43,2.61,bark)
 for(let j=-3;j<=3;j++)windowFrame(j*1.13,9.63,1.33,.86,.69)
 roof(10.23,3.93,10.24,1.29,.22)
 box(0,1,5.67,3.56,2.13,1.34,bark)
 box(.57,.929,6.36,1.39,1.84,.023,jet)
 box(0,2.16,5.89,4.71,.19,2.43,slate,0,.19)
 only('snow',()=>box(0,2.34,5.89,4.82,.24,2.46,powder,0,.19))
 for(const s of [-1,1])lamp(s*1.57,1.55,6.62,.3)
 // The uninterrupted warm lower courses of the wall.
 for(let j=0;j<10;j++)for(let k=0;k<16;k++)
  box((k-7.5)*.635+.26*(j%2),.256+j*.249,-4.54,.624,.237,.56,pick([0x884732,0x9a5233,0x72372b,0xb36a45]))
 box(0,2.64,-4.54,10.6,.137,.76,stone)
 for(let j=0;j<21;j++)box(0,.16,-3.86+.34*j,12,.071,.336,pick([0x865840,0x926047,0x945534]))
 for(let i=0;i<6;i++)cat(-2.95+i*1.06,.196,-3.69,range(-.46,.4),[0xbe6a36,0xeac898,0x766865,0xefe2cd,0x383541,0xd6833d][i],i===3?'loaf':'sleep')
 for(const s of [-1,1]){
  const x=s*4.52
  box(x,.833,-1.43,2.34,1.33,3.78,0x874935)
  box(x,1.526,-1.43,2.63,.18,3.92,stone)
  box(x,.66,.472,1.08,.631,.037,jet)
  for(let j=-2;j<=2;j++)put('glow',x+.178*j,.56,.515,.101,.135+.061*cos(j*3),.059,0xff752a)
  ball(x,1.64,-.95,1.124,.56,1.11,jet)
  post(x,2.04,-.95,.936,.114,jet)
  ring(x,2.172,-.95,.85,bark)
  post(x,2.19,-.95,.178,.139,bark)
  lamp(s*2.7,3.65,-2.83,.24)
 }
})
fire(-2.42,2.63,-14,12,8);fire(2.54,2.92,-14.4,16,9)
fire(0,3.85,-9.12,28,11,0xffcd87)
for(const s of [-1,1])fire(s*4.52,.71,-10.94,3.18,2.63,0xff6220)


// My room on the western bench. Both views share the same sill and cat.
local(-53,13,-35,0,()=>{
 box(0,-.56,0,7.2,1.12,6.4,stone)
 for(let i=0;i<20;i++)box(0,.046,-2.945+.31*i,7,.095,.306,i%2?oak:0x72412f)
 box(0,1.75,-3.1,7,3.5,.22,oak);box(3.4,1.75,0,.24,3.5,6.25,oak)
 box(0,.423,3,7,.85,.25,bark);box(-3.41,.41,0,.22,.83,6.25,bark)
 for(const s of [-1,1]){
  box(3.01*s,2.01,3,.98,2.55,.27,oak)
  box(-3.39,2,2.25*s,.29,2.65,1.72,oak)
  for(let j=0;j<2;j++){
   const x=s*(2.51-.17*j)
   box(x,1.99,2.5,.085,2.15,1.04,0xb58c61)
   for(let k=-3;k<=3;k++)box(x-s*.056,2,2.49+k*.157,.045,2.24,.033,bark)
   for(let k=-4;k<=4;k++)box(x-s*.056,2+.27*k,2.5,.047,.046,1.05,bark)
  }
 }
 for(let j=0;j<6;j++){
  box(0,.83,1.69+.245*j,6.62,.144,.243,j%2?0xa56039:0x965939)
  box(-3.12+.183*j,.83,-.62,.18,.144,3.79,oak)
 }
 for(const u of [-2.6,0,2.6])beam([u,.15,2.87],[u,.73,1.73],.129,bark)
 box(0,3.29,0,7,.22,6.41,jet)
 box(0,3.063,2.94,6.95,.33,.28,oak)
 box(-3.36,3.04,0,.27,.37,6.18,oak)
 for(let j=-4;j<=4;j++)box(j*.78,3.1,0,.131,.21,6.71,bark)
 roof(8.38,7.33,3.5,2.29,.32)
 flue(2.2,3,-.42,3.38,.52)
 box(3.46,.86,-1.45,1.02,1.73,1.75,bark)
 box(3.52,1.81,-1.45,1.49,.17,2.12,slate)
 only('snow',()=>{
  box(0,.893,3.12,5.06,.167,.294,powder)
  box(-3.51,.879,0,.36,.113,2.91,powder)
  for(let j=0;j<22;j++){
   const h=range(.15,.61)
   put('fir',range(-2.59,2.59),3.42-h/2,3.63,.043,h,.041,0xd4e9f3,0,PI)
  }
 })
 for(let j=0;j<4;j++)box(1.81,.916+.023*j,1.96,.78,.022,.55,pale,.11*j)
 box(2.07,.961,2.61,.31,.119,.27,slate)
 beam([2.11,1.034,2.62],[1.33,1.017,2.22],.035,jet)
 ball(1.28,1.02,2.19,.092,.026,.027,0xbd936e,-.48)
 shadow(-1.37,.905,2.21,.67,.65)
 bowl(-1.37,.905,2.21,.211)
 cat(.40,.904,2.27,.26,0xcb814c)
 lamp(-3.04,2.49,1.11,.19)
 fire(-55.87,15.33,-33.75,1.41,5)
})
// Winter market. An open south-facing arcade and portable stalls.
local(0,0,4,0,()=>{
 for(const s of [-1,1]){
  local(6.1*s,0,0,0,()=>{
   box(0,.095,0,7.63,.216,3.57,oak)
   box(0,1.45,-1.71,7.6,2.91,.175,0x734331)
   for(let i=-1;i<=1;i++){
    post(i*3.59,.2,1.45,.108,2.69)
    lamp(i*3.59+.411,2.27,1.46,.186)
   }
   box(0,2.71,1.43,7.78,.264,.2,bark)
   roof(8.38,4.4,2.93,1.12)
   only('snow',()=>{
    for(let j=-3;j<=3;j++){
     const x=j*.795
     box(x,2.28,1.68,.77,j%2?.77:.92,.04,s===1?teal:clay)
     box(x,j%2?1.97:1.89,1.71,.77,.047,.02,pale)
    }
    box(0,.575,.58,5.78,.762,.81,bark)
    box(0,.976,.58,5.95,.114,.89,0xb47551)
    for(let j=0;j<7;j++)bowl(-2.37+j*.344,1.034,.64,.145,pick([teal,clay,slate]))
    for(let j=-2;j<=2;j++){
     post(1.63+j*.401,1.035,.64,.177,.31,0xb8774c)
     for(let k=0;k<4;k++)ring(1.63+j*.401,1.07+k*.078,.64,.176,pale)
    }
    cat(.46,1.031,.623,-.73,0xeee2c8,'loaf')
    cat(-.74,.212,1.54,2.87,0x986b51)
   })
   only('thaw',()=>cat(1.52,.203,.78,-.84,0xdba36a,'sleep'))
  })
 }
})
fire(6,1.67,5.37,1.12,3.4);fire(-6,1.67,5.37,1.12,3.4)
// A footpath kept open, two banks and the lower wall between yards.
// In winter the banks meet over the wall. In spring the gap at its end
// becomes the route out, with green shoots in the damp verge.
local(0,0,15,0,()=>{
 for(const s of [-1,1]){
  box(3.02*s,.492,0,.31,1.02,13.1,stone)
  box(3.02*s,1.041,0,.436,.14,13.12,slate)
  only('snow',()=>box(3.02*s,1.17,0,.42,.157,13.06,powder))
  only('thaw',()=>{
   for(let j=0;j<66;j++){
    const x=range(1.73,2.78)*s,z=range(-6.4,6.4)
    for(let k=-1;k<=1;k++)put('fir',x+k*.062,.112,z,.044,range(.246,.45),.047,pick([0x92b54b,0x557646,0xb7bf59]),0,0,-.41*k)
   }
  })
 }
 only('snow',()=>{
  for(let j=-9;j<=9;j++){
   const x=sin(j*.76)*.17+.089*(j%2)
   ball(x,-.007,j*.68,.1,.012,.124,0x9cbbd4)
   for(let k=-1;k<=1;k++)ball(x+.071*k,-.004,j*.68-.136+.018*abs(k),.033,.012,.051,0x9cbbd4)
  }
 })
})
// Upper lookout above the winter roofs, open on the sunny side.
local(21,ground(21,0),0,0,()=>{
 for(let i=0;i<3;i++){
  const z=4.26*i,w=8.76-i*1.23
  if(i<2)box(0,z+2,0,w-1.72,4,w-2.67,oak)
  box(0,z+.13,0,w,.26,w-.83,bark)
  for(const s of [-1,1]){
   for(let j=-1;j<=1;j++){
    post(j*(w/2-.31),z,s*(w*.5-.65),.128,3.24,clay)
    if(i<2)local(0,0,0,s>0?0:PI,()=>windowFrame(j*1.79,z+1.52,(w-2.67)/2,1.18,1.57))
   }
  }
  roof(w+1.55,w-.33,z+3.21,i===2?2.43:1.36,.213)
 }
 cat(.57,8.78,1.42,.91,0xe3b276,'loaf')
})
// Chopped logs, low plank yards and dwarf pines gather around the shared paths.
for(const [x,z] of [[-19,-13],[19,-14],[-20,13],[21,14],[2,31],[-39,32],[39,32],[-38,-13],[39,-12],[40,-38],[16,-36],[-13,-35]]){
 const a=x+8.16,b=z-3.42,h=ground(a,b)
 for(let j=-2;j<=2;j++)post(a,h-.49,b+j*.837,.086,1.93)
 for(const y of [.44,1.11])box(a,h+y,b,.129,.203,3.77,oak)
 only('snow',()=>box(a,h+1.26,b,.186,.121,3.77,powder))
 for(let j=0;j<4;j++)for(let k=0;k<5-j;k++)
  put('post',a+.39,h+.16+.27*j,b+(k+.5*j)*.316,.145,1.18,.145,k%2?oak:ginger,0,0,PI/2)
 pine(x-8.28,z+4.88,range(4.6,8.3))
}
for(const [x,z] of [[-34,-4],[-12,5],[14,5],[31,8],[-52,20],[0,-21],[23,-24],[-45,-29],[52,34],[-62,44],[16,25],[42,-3],[-28,25],[9,-15],[-5,41],[-17,33]])pine(x,z,range(6,13))
for(let j=0;j<190;j++){
 const x=range(-82,79),z=range(-69,75)
 if(hypot(x,z)<40||abs(x)<10||abs(z)<5||abs(x+53)<15)continue
 if(lots.some(([a,b])=>hypot(a-x,b-z)<6.55))continue
 pine(x,z,range(3,11))
}
// Low snow mounds accumulate under the eaves.
for(const [x,z] of lots){
 if(hypot(x,z)>66)continue
 only('snow',()=>{
  const q=x-3.1,v=z+1.78
  ball(q,ground(q,v)-.103,v,.91,.65,1.68,powder)
 })
}
// Across the fan of old roofs, separate neighbourhoods have separate fires.
for(const [x,z,j] of [[-19,-13,1],[-19,-13,-1],[19,-14,1],[-20,13,1],[21,14,-1],[2,31,1],[39,-12,1],[16,-36,-1],[-13,-35,1],[40,-38,-1]]){
 veranda(x,z+1.66*j,j>0?PI:0,8.57)
}
// Gaps in the timberline follow the shallow gullies. The southern trail
// crosses the snowfield and ends at a handful of roofs beyond the last bend.
for(const [x,z] of [[-56,92],[-46,93],[-65,97],[49,84],[57,91],[-78,31],[-77,42],[-81,37],[-84,45]]){
 if(lots.every(([u,v])=>hypot(x-u,z-v)>8.46)){
  joinRoad(x,z)
  cottage(x,z,.24,6.67,4.5,1)
 }
}
for(let j=0;j<291;j++){
 const u=range(-169,129),v=160+.36*u+sin(u*.065)*19+range(-6,6)
 if(u> -53&&u< -17)continue
 pine(u,v,range(3.4,8.6))
}
for(let i=0;i<80;i++){
 const a=range(-73,71),b=range(-65,73)
 if(hypot(a,b)<28||abs(a+53)<11||abs(b)<5||abs(a)<6)continue
 if(lots.every(([x,z])=>hypot(a-x,b-z)>6.86))pine(a,b,range(6,14))
}

prepareThaw()

// Each bank shares one continuous surface with its ramp into the next yard.
function bankHeight(x,z){
 const side=Math.sign(x),u=abs(x)
 const bank=bell(u,2.26+.15*sin(1.54*z),.963)*(1.32+.12*sin(z*2.1)+.065*cos(z*3.2))
 const drift=side>0?bell(z,1.58+.21*cos(x*2.),1.49)*1.81*bell(x,3.64,2.46):0
 const crest=side>0?bell(z,1.64,2.02)*1.63*bell(x,3.06,1.13):0
 return (Math.pow(bank**6+drift**6+crest**6,1/6)+.026*sin(5*x+2*z)*cos(4*z))*smooth(.235,1.14,u)*(1-smooth(5.37,7.01,abs(z)))-.057
}
const banks=[-1,1].map(side=>grid(72,130,(u,v)=>{
 const x=side*(.21+7.3*u),z=14*(v-.5)
 return [x,bankHeight(x,z),15+z]
},new T.MeshLambertMaterial({side:T.DoubleSide,color:powder})))
for(const bank of banks){bank.castShadow=true;bank.material.onBeforeCompile=daylight}
only('snow',()=>{
 for(let i=0;i<14;i++){
  const x=.36+i*.49,z=1.68+.091*cos(i*3)
  const y=max(-.021,bankHeight(x,z))
  const slope=Math.atan((bankHeight(x+.06,z)-bankHeight(x-.06,z))/.12)
  ball(x,y+.004,z+15,.083,.025,.076,0x95a9c2,0,0,slope)
  for(let k=-1;k<=1;k++){
   const tx=x+.103*cos(slope),tz=z+.054*k,ty=max(-.021,bankHeight(tx,tz))
   ball(tx,ty+.005,tz+15,.041,.021,.024,0x95a9c2,0,0,slope)
  }
 }
})


const halos=lanternMist()
finish()

// Chimney plumes face the camera. Same wind shear for the whole valley.
const vapour=new T.Group()
for(const p of smoke){
 const m=new T.Mesh(new T.PlaneGeometry(4,9),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{offset:{value:p.x},ink:{value:color(0xeaf3ff)}},
  vertexShader:`varying vec2 v;
  void main(){ v=uv;vec4 base=modelViewMatrix*vec4(0.,0.,0.,1.);
  base.xy+=position.xy;gl_Position=projectionMatrix*base;}`,
  fragmentShader:`uniform float offset;uniform vec3 ink; varying vec2 v;
  void main(){ float h=v.y;float u=v.x-.5-.34*h*h+.058*h*sin(h*11.+offset);
  float f=u/(.029+h*.157);float a=exp(-f*f*1.55)*(1.-h)*(.337+.094*sin(h*18.+offset));
  gl_FragColor=vec4(ink,a);
  #include <colorspace_fragment>
  }`
 }))
 m.position.copy(p);m.position.y+=4.48;vapour.add(m)
}
scene.add(vapour)
const skyShader=new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{direction:keyLight,mode:{value:0},afterglow},
 vertexShader:`varying vec3 d;
 void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:`varying vec3 d;uniform vec3 direction;uniform float mode,afterglow;
 float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float clouds(vec2 p){float a=0.,w=.53;for(int i=0;i<6;i++){a+=noise(p)*w;w*=.49;p=mat2(1.6,-1.2,1.2,1.6)*p+7.9;}return a;}
 void main(){
 vec3 v=normalize(d);float t=max(0.,v.y),r=length(v-direction);
 vec2 p=3.*v.xz/(t+.18);
 float s=clouds(p),edge=clouds(p+direction.xz*.09)-s;
 float amount=smoothstep(.395,.65,s)*smoothstep(.05,.28,t);
 vec3 c=mix(vec3(1.,.885,.733),vec3(.08,.278,.538),smoothstep(-.12,.62,t));
 vec3 bank=mix(vec3(.388,.485,.625),vec3(1.,.974,.905),smoothstep(-.108,.047,edge));
 if(mode>0.5){c=mix(vec3(1.,.649,.395),vec3(.113,.193,.373),smoothstep(.015,.43,t));
 bank*=vec3(1.,.78,.69);}
 c=mix(c,bank,amount);
 c+=vec3(1.,.75,.34)*(.69*exp(-r*5.)+1.1*exp(-r*30.)+.69*(1.-smoothstep(.02,.021,r)));
 if(afterglow>.5){
  float west=max(0.,dot(v.xz,normalize(direction.xz)));
  float slit=smoothstep(.08,.185,t+.105*(s-.52)+.023*sin(v.z*12.));
  vec3 band=mix(vec3(.74,.49,.51),vec3(1.,.824,.552),west);
  vec3 upper=mix(vec3(.562,.406,.486),vec3(.122,.218,.391),smoothstep(.06,.51,t));
  upper=mix(upper,vec3(.11,.169,.29)+vec3(.398,.31,.312)*smoothstep(-.12,.103,edge),smoothstep(.205,.584,s));
  c=mix(band,upper,slit)+vec3(1.,.44,.12)*exp(-r*8.)*.48;
  c+=vec3(.59,.284,.11)*west*west*(1.-slit)*exp(-35.*abs(t-.112));
 }
 if(mode>1.5){
 c=mix(vec3(.219,.335,.517),vec3(.016,.031,.105),smoothstep(.01,.77,t));
 c+=.098*amount+smoothstep(.9982,1.,hash(floor(v.xy*573.+v.z*131.)))*(1.-amount)*.72;
 c+=vec3(.61,.71,1.)*(exp(-r*12.)*.37+1.-smoothstep(.027,.029,r));}
 gl_FragColor=vec4(pow(max(c,vec3(.001)),vec3(2.2)),1.);
 #include <colorspace_fragment>
 }`
})
const dome=new T.Mesh(new T.SphereGeometry(3900,40,20),skyShader)
dome.frustumCulled=false;dome.renderOrder=4;scene.add(dome)
const winterSky=[new V(-.63,.416,1),new V(-1,.197,.298),new V(-.12,.278,.96)].map(v=>v.normalize())
// The former street studies and the surveyed valley share one renderer and
// resource library, but deliberately keep separate terrain and viewpoints.
const study=new T.Group(),valley=new T.Group()
const shared=[sun,sun.target,sky,dome]
const dir=winterSky.map(d=>d.clone())
const widePlan={value:1}
study.add(...scene.children.filter(o=>!shared.includes(o)))
const sources=lanterns.length
const reflection=mirrorRiver()
const bend=buildBend({reflection,scene,box,put,post,beam,ball,ring,local,only,roof,cat,bowl,lamp,grid,
 daylight,detail,afterglow,thaw:summer,time:climate,pine,ridges,world:(x,y,z)=>new V(x,y,z).applyMatrix4(frame)})
finish()
const firstVisitorPart=parts.length
cat(0,0,0,0,0xbd612a,'sit')
finish()
const visitor=parts.slice(firstVisitorPart)
const flakes=flurries()
if(!renderer.soft)scene.add(flakes)
lanterns.splice(0,sources)
const bankGlow=lanternMist(),plumes=new T.Group()
for(const pos of bend.chimneys){
 const m=vapour.children[0].clone()
 m.position.copy(pos);m.position.y+=4.48
 plumes.add(m)
}
scene.add(plumes)
valley.add(...scene.children.filter(o=>!shared.includes(o)))
scene.add(study,valley)
const weather=snowWeather(valley,render,moveSleeper,renderer.soft)
let snowfall='clear'
const hearth=new T.PointLight(0xff963f,5,6,1.7)
hearth.position.set(X-1.56,Y+.8,Z-5.56)
valley.add(hearth)
const mainViews=riverViews(bend.sites,bend.ground,bend.blocks,bend.room,bend.westTown.docks)
let views=mainViews,overview=true,seasonIndex=0,dragging=false
const baseHeight=(x,z)=>overview?max(0,bend.ground(x,z)):ground(x,z)
const flight=createFlight(cam,orbit,baseHeight,()=>overview?[1260,1190,1910,650]:[445,330,655])
const movement=bindFlight(flight,render,light)
let station=0,index=0,mode=0,spring=false,request=0
// The low sun reaches the upper streets first. Wind scours the open ground;
// the same broad shadow crosses the roofs, branches and marks in the lane.
function daylight(shader){
 shader.uniforms.tide=climate
 shader.uniforms.stove={value:new V(...bend.sites[3].slice(1)).add(new V(0,1.9,-1.65))}
 shader.uniforms.litSnow={value:radiance}
 shader.uniforms.widePlan=widePlan
 shader.vertexShader='varying vec3 place;\n'+shader.vertexShader.replace('#include <project_vertex>',`
  #include <project_vertex>
  vec4 loc=vec4(transformed,1.);
  #ifdef USE_INSTANCING
   loc=instanceMatrix*loc;
  #endif
  place=(modelMatrix*loc).xyz;
 `)
 shader.fragmentShader='varying vec3 place;uniform vec3 stove;uniform sampler2D litSnow;uniform float tide,widePlan;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec2 v=place.xz+place.y*vec2(.4,-1.8);
  float u=v.x-.51*v.y+7.*sin(.084*v.y)+3.*cos(.126*v.x);
  float breaks=smoothstep(-.32,.37,cos(u*.062+.57)+.25*sin(u*.125));
  float soft=.5+.5*cos(.78*v.x+sin(.35*v.y))*cos(.39*v.y+.35*place.y);
  float wind=sin(place.z*4.+place.y*9.+sin(place.x*1.8))*sin(place.z*1.57+place.x*.216);
  float snow=smoothstep(.40,.74,diffuseColor.b)*smoothstep(.34,.68,diffuseColor.r);
  float distanceFade=smoothstep(6.,68.,length(cameraPosition-place));
  float distanceSoft=smoothstep(160.,900.,length(cameraPosition-place));
  float scattered=sin(u*.016+.91*sin(.061*v.y)+1.62*sin(.025*v.x))+.65*cos(v.y*.027-1.13*sin(.041*v.x));
  float amount=mix(.18,.044,smoothstep(250.,920.,cameraPosition.y));
  breaks=mix(breaks,.58+amount*scattered,distanceSoft);
  float openSky=mix(1.,.36+.64*breaks,distanceFade*(1.-step(1.5,tide)));
  vec3 tint=vec3(.82,.907,1.);
  outgoingLight=reflectedLight.directDiffuse*openSky+reflectedLight.indirectDiffuse*mix(tint,vec3(1.),.7*breaks);
  outgoingLight*=.963+.077*soft+.023*wind*snow;
  // surface response
  if(widePlan>.5){

   vec3 halo=place-stove;
   float glow=exp(-max(0.,abs(halo.x)-6.5)-.73*abs(halo.z)-.51*abs(halo.y));
   outgoingLight+=vec3(.74,.36,.12)*glow*(.05+.29*step(1.5,tide))*sqrt(diffuseColor.rgb);
  }
  float spill = texture2D(litSnow,.5+vec2(place.x,-place.z)/256.).r;
  outgoingLight+=(1.-widePlan)*vec3(.49,.185,.045)*spill*snow*clamp(tide*.63,0.,1.)*(1.-smoothstep(.0,1.8,place.y));
  vec3 lightPole=place-vec3(19.,1.26,-13.05);
  lightPole.x=mod(lightPole.x,2.14)-1.07;
  float dl=dot(lightPole,lightPole);
  outgoingLight+=(1.-widePlan)*vec3(1.,.43,.108)*(1.-smoothstep(4.,6.,abs(place.x-19.)))*exp(-2.3*dl)*diffuseColor.rgb*1.45;
  float rim=pow(max(0.,1.-abs(dot(normalize(vViewPosition),normal))),3.);
  outgoingLight+=rim*reflectedLight.directDiffuse*.67;
  outgoingLight+=rim*reflectedLight.indirectDiffuse*.20;
  // Keep the blue half-tones across sunlit banks and roof snow.
  float high=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
  if(widePlan>.5&&high>.52)outgoingLight*=(.52+.425*(1.-exp(-2.35*(high-.52))))/high;
  #include <opaque_fragment>`)
}
for(const m of [groundMat,needled])m.onBeforeCompile=daylight
for(const m of [material,hullMat])m.onBeforeCompile=s=>{daylight(s);surface(s,false)}
for(const m of [furMat,banded])m.onBeforeCompile=s=>{daylight(s);surface(s,true)}

// A single depth-aware contact pass. Static views redraw on demand.
const plate=new T.WebGLRenderTarget(8,8,{samples:renderer.capabilities.maxSamples>=4?4:0,colorSpace:T.SRGBColorSpace})
plate.depthTexture=new T.DepthTexture(8,8)
const screen=new T.Scene(), lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
const grading=new T.ShaderMaterial({
 depthTest:false,depthWrite:false,
 uniforms:{photo:{value:plate.texture},depths:{value:plate.depthTexture},size:{value:new T.Vector2()},time:climate},
 vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 st;uniform sampler2D photo,depths;uniform vec2 size;uniform float time;
 float z(vec2 p){return .034/max(.0000073913,1.-texture2D(depths,p).x*.9999926087);}
 float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
 void main(){
  float noise=grain(gl_FragCoord.xy),angle=noise*6.28318,depth=z(st);
  vec2 axis=vec2(cos(angle),sin(angle));
  float occ=0.;vec3 glow=vec3(0.);
  for(int i=0;i<10;i++){
   float j=(float(i)+.7)/10.;
   axis=mat2(-.737,.676,-.676,-.737)*axis;
   vec2 offset=axis*(1.+j*j*min(20.,125./depth))/size;
   float f=z(st+offset)/depth,b=z(st-offset)/depth;
   float delta=clamp(1.-min(f,b)-.002,0.,1.);
   occ+=smoothstep(.001,.022,delta)*(1.-smoothstep(.051,.24,delta))*smoothstep(.001,.021,2.-b-f);
   vec3 light=texture2D(photo,st+axis*j*j*.024).rgb;
   glow+=max(light-.58,vec3(0.));
  }
  vec3 col=texture2D(photo,st).rgb;
  col*=1.-.062*occ*(1.-smoothstep(84.,285.,depth));
  col+=glow*.026;
  col=pow(max(col,vec3(0.)),vec3(.461));
  col=col*1.058-.031+.009*vec3(.5,.55,1.);
  col*=1.-.35*dot(st-.5,st-.5);
  col+=.018*(noise-.5);
  gl_FragColor=vec4(col,1.);
 }`
})
screen.add(new T.Mesh(new T.PlaneGeometry(2,2),grading))
// Reduce fill cost during continuous motion. On the first frame at rest,
// redraw the full-size buffer, lighting, water and occlusion together.
function pixelRatio(moving){
 const limit=moving?840:1900
 return min(devicePixelRatio,moving?1:1.65,limit/max(innerWidth,innerHeight))
}
function expose(){
 if(overview)bend.westTown.adjust(cam.position)
 for(const m of parts){
  const u=m.userData
  if(u.detail||u.small)m.visible=u.active&&m.boundingSphere.distanceToPoint(cam.position)<(u.detail?53:198)
 }
 const moving=dragging||movement.active(),ratio=pixelRatio(moving)
 if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
 if(renderer.soft){
  renderer.render(scene,cam,[1,2,3,2][mode])
  document.getElementById('loading')?.remove()
  return
 }
 if(moving){
  reflection.u.wet.value=0
  renderer.render(scene,cam)
  return
 }
 const dim=grading.uniforms.size.value
 renderer.getDrawingBufferSize(dim)
 plate.setSize(dim.x,dim.y)
 reflection.refresh(renderer,scene,cam,bend.water,overview&&(spring||seasonIndex>=3||index===2||index===3))
 renderer.setRenderTarget(plate)
 renderer.render(scene,cam)
 renderer.setRenderTarget(null)
 renderer.render(screen,lens)
 document.getElementById('loading')?.remove()
}


function render(){
 if(request)return
 request=requestAnimationFrame(()=>{
  request=0
  expose()
 })
}
function light(){
 const dusk=mode===3,night=mode===2,gold=mode===1||dusk
 const hour=dusk?1:mode
 afterglow.value=Number(dusk)
 spring=afloat(seasonIndex)
 const unlit=night?0x28416a:gold?0x78677a:0x768291
 windows.shut.color.set(unlit)
 windows.evening.color.set(gold?0xf1ce9a:unlit)
 windows.lit.color.set(night?0xffe3bf:gold?0xfaddbc:0x9c9790)
 bankGlow.opacity=halos.opacity=night?.76:gold?.4:0
 climate.value=hour;summer.value=Number(spring)
 needled.map=spring?dry:snowy
 sky.color.set([0xa2c2ff,0x819aef,0x87acff][hour])
 sky.groundColor.set(spring?0xad987f:0xc2d0fb)
 sky.intensity=[1.49,1.13,.49][hour]
 sun.color.set([spring?0xffebcd:0xffdfb2,0xffb673,0x98c7ff][hour])
 sun.intensity=[6.4,6.85,1.25][hour]
 lightPaper.color.set(night?0xffdfb7:gold?0xebcfa7:0xb4926e)
 lampLight.color.set(night?0xffeece:gold?0xffdbb2:0x984026)
 for(const [l,i] of lights)l.intensity=i*(night?1.41:1)
 dir[2].set(overview&&index===70?-.03:-.12,.278,overview&&index===70?-.96:.96).normalize()
 dir[0].set(-.63,overview?[.416,1.08,1.8,.764,.58][seasonIndex]:.416,1).normalize()
 dir[1].set(-1,dusk?.064:.197,dusk?.495:.298).normalize()
 if(dusk){
  sky.color.set(0xa6bffa);sky.groundColor.set(0x909cd1);sky.intensity=.82
  sun.intensity=.26
  lampLight.color.set(0xffe6c1)
 }
 skyShader.uniforms.mode.value=hour;skyShader.uniforms.direction.value.copy(dir[hour])
 scene.fog=new T.FogExp2(dusk?0x8390b4:[0xa9c4ef,0xc1989f,0x364e78][hour],(night?.0038:.0031)*(overview?(index===34?.074:index===1?.22:index>=35?.37:.54):1))
 const woods=overview&&index>=60&&index<63
 const winter=overview&&seasonIndex===0
 const kind=winter&&index>=63?snowfall:'clear'
 $('weather').hidden=!winter||index<63
 for(const b of $('weather').children)b.setAttribute('aria-pressed',b.dataset.sky===kind)
 weather.set(overview?index:-1,kind,winter)
 hearth.intensity=winter?4:0
 $('steps').hidden=!woods&&!(overview&&index===63)
 dome.visible=!woods||spring
 flakes.visible=woods&&!spring
 scene.background=null
 if(woods&&!spring){
  const density=index===60 ? .026-.0215*lakeTurn(+$('foot').value/180) : .023
  scene.fog=new T.FogExp2(night?0x344766:dusk?0x929fc2:0xc4d3e4,density)
  scene.background=scene.fog.color
 }
 if(kind!=='clear'){
  const thick=kind==='wind'?.073:kind==='rime'?.024:.034
  scene.fog=new T.FogExp2(night?0x344766:dusk?0x899ac0:0xc0d2e4,thick)
  scene.background=scene.fog.color;dome.visible=false
  sun.intensity*=kind==='wind'?.24:kind==='rime'?.84:.5
 }
 for(const bank of banks)bank.visible=!spring
 vapour.visible=!spring
 for(const puff of vapour.children)puff.material.uniforms.ink.value.set(night?0x5d71a3:gold?0xffddcd:0xe9edff)
 for(let i=0;i<parts.length;i++){
  const m=parts[i],s=m.userData.season
  if(s==='sail'){
   const {x,z,yaw}=bend.stops[station]
   m.position.set(x,0,z);m.rotation.y=yaw
  }
  m.visible=s==='rime'&&kind==='rime'||s==='longWinter'&&winter||s===restingAt(seasonIndex,mode)||s==='first'&&seasonIndex===4||s==='both'||s==='market'&&seasonIndex===0||s==='sail'&&spring||s===(spring?'thaw':'snow')||s==='bloom'&&seasonIndex===2
  m.userData.active=m.visible
 }
 for(const m of visitor){
  m.userData.active=m.visible=woods&&index===62
  if(m.visible){
   const p=walker(+$('foot').value/180,bend.ground)
   m.position.set(...p)
   m.rotation.y=Math.atan(.6*sin((p[2]+24)*.12))
   m.userData.small=m.userData.detail=false
  }
 }
 plumes.visible=!spring
 bend.season(seasonIndex,spring,station)
 groundMat.map=spring?bareTracks:footprints
 groundMat.color.set(spring?0x9e9d5d:0xeaf3ff)
 const v=orbit.target,d=cam.position.distanceTo(v),r=d>660?694:d>125?290:d>65?124:d>15?64:d>8?39:d>5?21:11
 sun.target.position.copy(v);sun.position.copy(v).addScaledVector(dir[hour],r>300?1080:350)
 Object.assign(sun.shadow.camera,{left:-r,right:r,bottom:-r,top:r,near:1,far:r>300?2180:765})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-r*.0000018
 sun.shadow.normalBias=r*.00115;renderer.shadowMap.needsUpdate=true
 for(const [i,b] of [...$('seasons').children].entries()){
  b.hidden=(!overview&&i>=2)||(i===4&&(index<51||index>=54))
  b.setAttribute('aria-pressed',i===seasonIndex)
 }
 $('cloud').hidden=!overview||![0,2,3,13,23,24,36,37,38,45,48,49,50].includes(index)
 $('study').textContent=overview?'旧城近景':'返回江弯'
 $('menu').textContent=overview?'风物录 · 七十一景':'近景 · 十八景'
 $('region').textContent=overview?'猫猫游记　／　江弯试景':'猫猫游记　／　原街区习作'
 $('all').textContent=overview?'全城':'街区'
 $('desc').textContent=overview&&index===57&&seasonIndex===3?'摊子收了，屋檐下还留着一只猫。':overview&&index>=51&&index<54&&seasonIndex!==4?(spring?'江上空着。':'江面浮着冰。'):
  overview&&seasonIndex===3&&index===31?'从岸上挑一块冰，看看它能走多远。':
  overview&&seasonIndex===3&&isBoatView(index)?'浮冰还在，船留在棚里。':
  overview&&seasonIndex===3&&index===33?'岸冰还没散。':
  overview&&seasonIndex===3&&index===16?'摊子已经撤了。':spring&&views[index][6]||views[index][2]
 document.querySelectorAll('#light button').forEach((b,i)=>b.setAttribute('aria-pressed',i===mode))
 render()
}
// Portrait frames are composed in the same world. Do not snap a free
// camera back to a preset when the browser hides its address bar.
const seatedEye=new V(),seatedAim=new V()
function lensAngle(){
 const fov=views[index][5]
 if(overview&&index===1&&cam.aspect<1.25){
  return min(103,2*Math.atan(.585/cam.aspect)*180/PI)
 }
 if(overview&&index===29){
  const halfWidth=.373+.15*smooth(.54,1.04,cam.aspect)
  return min(102,max(fov,2*Math.atan(halfWidth/cam.aspect)*180/PI))
 }
 if(overview&&index===2)return min(106,max(fov+max(0,1.3-cam.aspect)*34,2*Math.atan(.585/cam.aspect)*180/PI))
 return min(100,fov+max(0,1.3-cam.aspect)*34)
}
function frameView(){
 const [,,,eye,aim]=views[index]
 cam.position.set(...eye);orbit.target.set(...aim)
 if(overview&&index===64&&seasonIndex!==0&&seasonIndex!==3)cam.position.y=Y+.67
 if(overview&&index===63){
  const [p,q]=passView(+$('foot').value/180,bend.foundation)
  cam.position.set(...p);orbit.target.set(...q)
 }
 if(overview&&index>=60&&index<63){
  const [p,q]=forestView(index,+$('foot').value/180,bend.ground,bend.room)
  cam.position.set(...p);orbit.target.set(...q)
 }
 if(views[index][1]==='东街 · 隔巷'){cam.position.add(frostEye);orbit.target.add(frostEye)}
 const narrow=1-smooth(.54,1.04,cam.aspect)
 if(overview&&index===24){
  // Back away from the sleeper without raising the ridge into the awning.
  cam.position.x+=.35*narrow
  cam.position.y-=.17*narrow
  cam.position.z-=.75*narrow
  orbit.target.z-=.595*narrow
 }else if(overview&&index===25){
  orbit.target.z-=.42*narrow
 }else if(overview&&index===26){
  orbit.target.x+=.225*narrow
  orbit.target.z+=.155*narrow
 }else if(overview&&index===27){
  cam.position.z+=.24*narrow
  cam.position.x-=.14*narrow
 }else if(overview&&index===32){
  cam.position.x+=.29*narrow
  cam.position.z-=.32*narrow
  cam.position.y+=.19*narrow
 }else if(overview&&index===33){
  cam.position.x+=.25*narrow
  cam.position.z+=.255*narrow
 }else if(overview&&index===30){
  cam.position.z+=.23*narrow
  cam.position.y+=.087*narrow
  cam.position.x-=.137*narrow
 }else if(overview&&index===29){
  // Step inland along the crest. The tower and the skiff both need to fit.
  cam.position.x-=47*narrow
  cam.position.y+=13*narrow
  cam.position.z+=5*narrow
  orbit.target.y+=.91*narrow
  orbit.target.z+=6*narrow
 }
 if(overview&&index===34){
  cam.position.y+=490*narrow;cam.position.z-=278*narrow
  cam.position.x-=20*narrow
 }else if(overview&&index===36){
  // At phone width the tail disappears beyond the right edge of the frame.
  orbit.target.z-=9.8*narrow
  cam.position.x+=.56*narrow
 }else if(overview&&index===1){
  cam.position.y+=128*narrow
  cam.position.z-=182*narrow
 }else if(overview&&index===2){
  // Move along the lip of the gallery until the cat and the ridge fit together.
  cam.position.x-=.96*narrow
  cam.position.z-=2.02*narrow
  orbit.target.z-=2.17*narrow
  orbit.target.y-=.29*narrow
 }else if(overview&&index===14){
  cam.position.x+=.78*narrow
  cam.position.z+=1.09*narrow
  cam.position.y+=.1*narrow
 }else if(!overview&&(index===0||index===13))orbit.target.x+=.625*narrow
 cam.fov=lensAngle()
 cam.updateProjectionMatrix();syncView(orbit)
 seatedEye.copy(cam.position);seatedAim.copy(orbit.target)
}
function look(i,reset=true){
 const previous=index
 movement.reset()
 index=(i+views.length)%views.length
 if(overview&&(index===60||index===63))$('foot').value=0
 if(overview&&(index===61||index===62)&&(previous<61||previous>62))$('foot').value=90
 const [title,area,,,,,,preferred]=views[index]
 if(reset){
  snowfall=weatherAt(index)
  mode=preferred||0
  if(overview)seasonIndex=arrivalSeason(index,seasonIndex,views[index][8])
  if(overview&&isBoatView(index))station=index-28
 }
 frameView()
 $('title').textContent=title;$('where').textContent=String(index+1).padStart(2,'0')+'　／　'+area
 $('list').hidden=true
 ;[...$('list').children].forEach((b,j)=>b.classList.toggle('on',j===index))
 light()
}
function resize(){
 cam.aspect=innerWidth/innerHeight
 renderer.setPixelRatio(pixelRatio(false))
 renderer.setSize(innerWidth,innerHeight)
 if(cam.position.distanceToSquared(seatedEye)<1e-8&&orbit.target.distanceToSquared(seatedAim)<1e-8){
  frameView();light()
 }else{
  cam.fov=lensAngle()
  cam.updateProjectionMatrix();render()
 }
}
function showMap(isMap){
 $('openPlan').hidden=!isMap
 passage.value=isMap?Number($('wind').value)*.01:0
 overview=isMap;widePlan.value=Number(isMap)
 study.visible=!isMap;valley.visible=isMap
 views=isMap?mainViews:closeViews
 if(!isMap&&seasonIndex>=2)seasonIndex=seasonIndex===2?1:0
 $('list').replaceChildren()
 views.forEach(([name],i)=>{
  const b=document.createElement('button');b.textContent=String(i+1).padStart(2,'0')+'　'+name
  b.onclick=()=>look(i);$('list').append(b)
 })
 look(isMap?36:0)
}
document.querySelectorAll('#light button').forEach((b,i)=>b.onclick=()=>{mode=i;light()})
document.querySelectorAll('#seasons button').forEach((b,i)=>b.onclick=()=>{
 seasonIndex=i
 if(overview&&index===64&&cam.position.distanceToSquared(seatedEye)<1e-8)frameView()
 light()
})
for(const b of $('weather').children)b.onclick=()=>{snowfall=b.dataset.sky;light()}
$('wind').oninput=()=>{
 passage.value=Number($('wind').value)*.01
 render()
}
$('foot').oninput=()=>{movement.reset();frameView();light()}
$('foot').onkeydown=$('wind').onkeydown=e=>{if(e.key.startsWith('Arrow'))e.stopPropagation()}
let unfold
$('openPlan').onclick=()=>{
 movement.reset()
 $('list').hidden=true
 unfold??=streetPlan(bend,mainViews,n=>look(n))
 unfold(index,cam.position,orbit.target,seasonIndex,station)
}
$('study').onclick=()=>showMap(!overview)
$('reset').onclick=()=>look(index,false)
$('all').onclick=()=>look(overview?34:1)
$('menu').onclick=()=>{
 $('list').hidden=!$('list').hidden
 if(!$('list').hidden)$('list').children[index]?.scrollIntoView({block:'nearest'})
}
$('next').onclick=()=>look(index+1)
$('back').onclick=()=>look(index-1)
$('clear').onclick=()=>document.body.classList.toggle('clean')
window.onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(e.key==='ArrowLeft')$('back').click()
 if(e.key==='ArrowRight')$('next').click()
 if(e.key.toLowerCase()==='h')$('clear').click()
 if(e.key==='Escape'){$('list').hidden=true;document.body.classList.remove('clean')}
}
orbit.addEventListener('change',()=>{
 if(dragging){
  const p=cam.position,lift=baseHeight(p.x,p.z)+.47-p.y
  if(lift>0){p.y+=lift;orbit.target.y+=lift}
 }
 render()
})
orbit.addEventListener('start',()=>{dragging=true})
orbit.addEventListener('end',()=>{dragging=false;light()})
let down
renderer.domElement.onpointerdown=e=>{down=[e.clientX,e.clientY]}
renderer.domElement.onpointerup=e=>{
 if(down&&hypot(e.clientX-down[0],e.clientY-down[1])<4){
  document.body.classList.remove('clean');$('list').hidden=true
 }
}
window.addEventListener('resize',resize)
resize();showMap(true)
if(location.hash==='#cedar')look(60)
if(/^#winter(6[4-9]|7[01])?$/.test(location.hash))look(Number(location.hash.slice(7)||64)-1)

// 同冬市模型 only('market') 的季节一致。退摊后，檐下只剩风。
function marketWind(freq,level,audio){
 const dishes=closeSounds(),gate=dishes.attach(audio)
 const stalls=[]
 for(const k of [-2,-1,1,2])stalls.push(new V(-134+k*4.18,bend.ground(-134,-239)+.56,-238.66))
 const [,x,,z]=bend.sites[4]
 for(const j of [2,5,8,11]){
  const u=x+sin(.32)*(j*3.15+1.52)+cos(.32)*1.26
  const v=z-cos(.32)*(j*3.15+1.52)+sin(.32)*1.26
  stalls.push(new V(u,bend.ground(u,v)+1.01,v))
 }
 const old=[new V(5.99,1.24,4.54)]
 let timer,next=0
 function listen(){
  const here=cam.position
  let nearest,dist=22
  for(const spot of overview?stalls:old){
   const d=spot.distanceTo(here)
   if(d<dist){nearest=spot;dist=d}
  }
  const occupied=!!nearest&&seasonIndex===0
  const cover=max(0,1-dist/15)
  freq.setTargetAtTime(380-cover*(occupied?172:87),audio.currentTime,.14)
  level.setTargetAtTime(.038-cover*(occupied?.025:.014),audio.currentTime,.14)
  if(!occupied)next=0
  else if(audio.currentTime>=next){
   dishes.play('bowl',nearest,cam)
   next=audio.currentTime+4+Math.random()*6
  }
  timer=setTimeout(listen,320)
 }
 return on=>{
  clearTimeout(timer)
  gate(on)
  if(on){next=0;listen()}
 }
}
southTravel({pause:weather.pause,windProfile:marketWind,town:'猫冬城',header:'header,nav,#extra',map:'openPlan',book:'menu',soft:renderer.soft,sun:i=>$('light').children[[0,1,3,2][i%4]].click(),
 groundWalk:on=>flight.walk(on),restore:n=>{if(typeof n!=='string'||!n.startsWith(overview?'州城':'旧城'))return;const i=Number(n.slice(2))-1;if(!views[i])return;if(overview&&isBoatView(i))station=i-28;look(i,false)},
 read:()=>({camera:cam,orbit,site:(overview?'州城':'旧城')+(index+1),sky:{mode,seasonIndex}}),refresh:light})
