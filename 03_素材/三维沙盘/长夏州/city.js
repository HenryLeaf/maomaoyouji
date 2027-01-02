import {wander} from './wander.js'
import {inside,laneLife} from './riverhomes.js'
import {orbitView,syncView,turnEye} from '../共同营造/视向.mjs'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {metrics} from '../共同营造/世界.js'
import {residents} from '../共同营造/猫.js'
import {travel} from '../共同营造/旅途.js'
import {rendererFor} from '../共同营造/兼容.js'
import {createFlight,bindFlight} from './flight.js'
import {workshop} from './craft.js'
import {passable} from './map.js'
import {plan,buildStreets} from './banks.js'
import {terrain} from './terrain.js'
import {passage} from './passage.js'
import {gangway,quayMemory} from './landing.js'
import {streetLife} from './courtyards.js'
import {floodplain} from './nature.js'
import {lake,mill,origin,zoneAt,districts,centres,terrace,buildCrossings,footing,bounds,floorAt} from './waterways.js'
import {weather,spill} from './weather.js'
import {villages} from './villages.js'
import {summer} from './grove.js'
import {boats} from './boats.js'
import {corners,neighbours} from './lanes.js'
import {household} from './life.js'
import {closeSounds} from '../共同营造/近响.js'
import {summerSound} from './sound.js'
import {stops} from './stops.js'
import css from './style.css'
const town='花狸渡'
metrics[town]=1
const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.026,9500)
const renderer=rendererFor(T,{antialias:true}),canvas=renderer.domElement,soft=renderer.soft
document.body.append(canvas)
const orbit=orbitView(new OrbitControls(camera,canvas))
orbit.maxPolarAngle=Math.PI*.55;orbit.maxDistance=240;orbit.minDistance=.16
const close=closeSounds(),sound=summerSound(),skyLight=weather(scene,camera,renderer)
const survey=plan(),surface=footing(survey),banks=terrain(scene)
const clusters=new Map()
for(const zone of districts){
 const group=new T.Group();group.position.set(zone[0],0,zone[1])
 scene.add(group);clusters.set(zone,group)
}
const w=workshop(scene),{catModel,touchCat}=residents(T,mergeGeometries)
const animals=[],p3=new T.Vector3(),ray=new T.Raycaster()
let reaction=null,reactionAt=0
const quietMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
function cat(x,y,z,coat,pose,size=1,yaw=0,parent=clusters.get(origin(x,z))){
 const o=catModel(parent,animals,{coat,pose,x,y,z,size,yaw,full:.92+.15*(animals.length%7)/6,articulated:pose==="loaf"||pose==="sleep",seed:animals.length})
 o.traverse(m=>{if(m.isMesh)m.castShadow=false})
 return o
}
const core=centres(w),market=new T.Group(),stock=workshop(market)
scene.add(market)
const homes=villages(core,cat)
summer(core,cat,stock,terrace(w,lake))
neighbours(core,homes,cat)
corners(core)
laneLife(core,cat)
const lamps=spill(scene,homes.map(o=>{
 const [a,b]=origin(o.x,o.z)
 return {...o,x:o.x+a,z:o.z+b}
}))
const roofs=buildStreets(scene,survey,w)
floodplain(w,survey)
buildCrossings(w)
gangway(w)
const residentsAt=streetLife(survey,cat,scene)
w.batch();stock.batch()
const distant=scene.children.filter(m=>m.isInstancedMesh)
const sail=boats(scene,cat)
if(soft)scene.userData.paws=animals.map(a=>a.root)
const pier=animals.find(a=>a.root.userData.quay),recall=quayMemory()
const live=household(scene,animals,close.play,clusters.get(mill),clusters.get(lake))
skyLight.shadows()
const flight=createFlight(camera,orbit,(x,z)=>Math.max(0,floorAt(x,z)),()=>bounds,1,surface,passable)
let sky=1,site=0,seconds=0,paused=false,prev=0,frame=0,walking=false
const $=id=>document.getElementById(id)
for(const id of ['clear','book','clock'])$(id).dataset.keepWalk=''
const style=document.createElement('style');style.textContent=css;document.head.append(style)
document.body.insertAdjacentHTML('beforeend','<aside id="list" hidden></aside><div class="guide"><button data-keep-walk id="prev" aria-label="上一处">‹</button><button data-keep-walk id="place"></button><button data-keep-walk id="next" aria-label="下一处">›</button><button data-keep-walk id="light"></button></div>')
document.body.insertAdjacentHTML('beforeend',`
 <nav id="steps" data-keep-walk>
  <button id="mode" aria-keyshortcuts="G"></button>
  <button id="turn" hidden>回身</button>
  <button id="forward" hidden>按住走</button>
  <button id="boat" aria-keyshortcuts="B">坐船 · B</button><span id="nearby"></span>
 </nav>`)
const ride=passage(camera,orbit,draw)
$('boat').onclick=()=>{
 leaveSill()
 if(walking)$('mode').click()
 $('list').hidden=true
 ride.enter(site)
}
document.body.insertAdjacentHTML('beforeend','<output id="listening" aria-live="polite"></output>')
let audible=false
function indicate(on){
 guide.mode(on)
 $('mode').textContent=on?'步行中 · G':'落地走 · G'
 $('mode').setAttribute('aria-pressed',String(on))
 $('turn').hidden=$('forward').hidden=!on
 $('nearby').classList.remove('bearing');$('nearby').textContent=''
}
$('mode').onclick=()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyG'}))
$('turn').onclick=()=>{
 const a=orbit.target,b=camera.position
 a.x=2*b.x-a.x;a.z=2*b.z-a.z
 // 门槛与对窗有高差。只在原地正对这两面时重取视线，沿巷自由回望不吸附。
 const span=Math.hypot(a.x-b.x,a.z-b.z)
 if(site===39&&Math.hypot(b.x-stops[39][2][0],b.z-stops[39][2][2])<.12&&Math.abs(a.x-b.x)>.98*span)
  a.y=b.y+(a.x<b.x?.24:-.18)*span
 syncView(orbit)
}
const held=$('forward')
held.onpointerdown=e=>{
 held.setPointerCapture(e.pointerId)
 window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))
}
held.onlostpointercapture=()=>window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))
const landmarks=[
 [0,994,1863],[6,-31,1],[11,2184,-47]
].map(([id,x,z])=>{
 const b=document.createElement('button')
 b.className='label';b.hidden=true;b.textContent=id===11?'纸坊镇':id===13?'田间独树':stops[id][0]
 b.onclick=()=>visit(id);document.body.append(b)
 return {b,p:new T.Vector3(x,2,z)}
})
function locate(){
 for(const {b,p} of landmarks){
  if(site!==-1||walking||ride.on||document.body.classList.contains('clean')){b.hidden=true;continue}
  const q=p3.copy(p).project(camera)
  b.hidden=Math.abs(q.x)>1||Math.abs(q.y)>.92||q.z>1
  b.style.left=T.MathUtils.clamp((q.x+1)*innerWidth/2,47,innerWidth-47)+'px'
  b.style.top=T.MathUtils.clamp((1-q.y)*innerHeight/2,72,innerHeight-79)+'px'
 }
}
setInterval(()=>{
 if(!paused&&!document.hidden)sound.update(camera.position.x,camera.position.z,sky,performance.now()*.001,camera,seconds)
},78)
function paint(now){
 frame=0
 if(document.hidden)return
 const dt=!paused&&prev?Math.min(1.2,(now-prev)/1000):0
 seconds+=dt
 prev=now
 const aboard=ride.advance(dt)
 const near=Math.max(.024,(camera.position.y-3)*.016)
 if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
 $('listening').textContent=paused?'已暂停 · P':audible?'已开声 · M':'静音 · M'
 market.visible=sky===0
 banks(camera);roofs(camera,sky)
 const extent=Math.min(4050,138+camera.position.y*4.6)
 for(const m of distant){
  const d=m.boundingSphere.distanceToPoint(camera.position)
  m.visible=d<extent&&(camera.position.y<560||m.userData.big)
 }
 skyLight.update(seconds);lamps(camera.position,sky)
 sail(seconds,sky,aboard)
 residentsAt.locate(camera.position,seconds,sky)
 for(const [i,a] of animals.entries()){
  if(a.root.userData.morning)a.root.visible=market.visible
  if(a===pier){
   if(sky===3)a.root.position.set(-45.59,.65,-12.14)
   else a.root.position.set(-40.35,.565,-17.07)
  }
  if(a.root.userData.verge||a.root.userData.neighbour){
   const dx=camera.position.x-a.root.position.x,dz=camera.position.z-a.root.position.z
   const angle=Math.atan2(dx,dz)-a.root.rotation.y
   a.root.userData.glance=a.asleep?0:.58*Math.sin(angle)*T.MathUtils.smoothstep(2-Math.hypot(dx,dz),0,1.3)
  }
  if(!a.head.userData.travel)a.head.rotation.y=a.look+Math.sin(.69*seconds+i)*.115
  const range=a.root.getWorldPosition(p3).distanceTo(camera.position)
  if(!a.root.visible)continue
  for(const o of a.root.children)o.visible=range<(o.visible?15:13)
  a.tail.rotation.y=(a.asleep?.018:.125)*Math.sin(seconds*.8+i)
 }
 live(seconds,camera)
 const atPier=recall(camera.position,seconds,sky,walking)
 if(sky===3){
  pier.lids(0);pier.head.rotation.x=.38
 }else if(atPier.glance){
  pier.head.rotation.y+=.36*atPier.glance
  pier.lids(1-atPier.blink)
 }
 if(reaction&&!reaction(seconds-reactionAt))reaction=null
 for(const m of w.parts)m.visible=m.boundingSphere.distanceToPoint(camera.position)<(m.visible?33:28)

 renderer.render(scene,camera,sky);locate()
 if(walking&&!guide.locate(camera.matrixWorld.elements)){
  const {x,z}=camera.position
  const [a,b,name]=zoneAt(x,z)===lake?[956.35,1850,'青帘']:zoneAt(x,z)===mill?[2184,-41.7,'赭帘']:[-36.4,-7.2,'柳窝']
  const dist=Math.hypot(a-x,b-z)
  const axis=camera.matrixWorld.elements
  const bearing=Math.atan2((a-x)*axis[0]+(b-z)*axis[2],-(a-x)*axis[8]-(b-z)*axis[10])
  const show=dist<=28&&name!=='柳窝'
  $('nearby').classList.toggle('bearing',show&&dist>=.5)
  $('nearby').style.setProperty('--dir',bearing+'rad')
  $('nearby').textContent=!show?'':dist<.5?name:name+' '+Math.round(dist)+'m'
 }
}
function draw(){if(!frame)frame=requestAnimationFrame(paint)}
setInterval(()=>{if(!paused&&!document.hidden)draw()},soft?285:quietMotion?250:64)
function light(i){
 sky=(i+4)%4;skyLight.clock(sky)
 $('light').textContent=['清晨','午后','傍晚','入夜'][sky]+'  ◷'
 w.windows.emissive.set([0x452508,0x000000,0x9c4812,0xff9235][sky])
 draw()
}
// 临汊窗内，旋转半径比窗台到屋梁的净空更大。只给这个窗台的观察弧留出墙、梁的余量。
// 平移离开原目标、切景、落地或上船时释放，不能限制转头和城外飞行。
let atSill=false
function leaveSill(){
 if(!atSill)return
 atSill=false
 orbit.minPolarAngle=0
 orbit.minAzimuthAngle=-Infinity;orbit.maxAzimuthAngle=Infinity
 orbit.maxDistance=1200
}
function go(i){
 leaveSill()
 drag=null;orbit.maxPolarAngle=Math.PI*.55
 ride.leave(false)
 site=i;walking=false;indicate(false);flight.walk(false);orbit.enabled=true
 const overview=i===-1
 const [name,,eye,target]=overview?['花狸渡一带','',[960,3050,1020],[960,0,852]]:stops[i]
 $('boat').textContent=[6,9,26,28,31].includes(i)?'往莲溪 · B':'穿莲 · B'
 $('boat').title=[6,9,26,28,31].includes(i)?'从清水江一路走到荷塘':'坐一条穿过莲溪的家用小舟'
 $('boat').hidden=overview
 $('place').textContent=name+'  ▾'
 $('list').hidden=true
 Array.from($('list').children).forEach((el,j)=>el.setAttribute('aria-current',String(j===i)))
 camera.position.fromArray(eye);orbit.target.fromArray(target)
 if(camera.aspect<1&&overview)camera.position.set(960,3530,1280)
 orbit.maxDistance=overview?6200:1200
 if(i===42){
  atSill=true
  orbit.minAzimuthAngle=-2.46;orbit.maxAzimuthAngle=-.69
  orbit.minPolarAngle=1.29;orbit.maxDistance=1.2
 }
 camera.fov=overview&&camera.aspect<1?Math.min(137,2*Math.atan(.45/camera.aspect)*180/Math.PI):camera.aspect<1?73:54
 camera.updateProjectionMatrix();syncView(orbit);draw()
}
function visit(i){
 // 高处俯瞰不能沿用地面眼高，同步旅途工具的步行状态。
 if(walking&&(stops[i][2][1]>=4||i===36||i===38||i===41||i===42))$('mode').click()
 const carry=walking
 go(i)
 if(carry)walk(true)
}
for(const [i,[name,note]] of stops.entries()){
 const b=document.createElement('button')
 b.dataset.keepWalk=''
 b.innerHTML=name+'<small>'+note+'</small>';b.onclick=()=>visit(i)
 $('list').append(b)
}
$('book').onclick=$('place').onclick=()=>{$('list').hidden=!$('list').hidden}
$('map').onclick=()=>go(-1)
$('reset').onclick=()=>go(6)
$('prev').onclick=()=>visit((site-1+stops.length)%stops.length)
$('next').onclick=()=>visit((site+1)%stops.length)
$('light').onclick=$('clock').onclick=()=>light(sky+1)
$('clear').onclick=()=>document.body.classList.toggle('clean')
canvas.onclick=e=>{
 const hidden=document.body.classList.contains('clean')
 document.body.classList.remove('clean');$('list').hidden=true
 if(hidden||paused||ride.on)return
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
 const respond=touchCat(animals.filter(a=>a.root.visible&&!a.head.userData.travel&&a.root.getWorldPosition(p3).distanceTo(camera.position)<8),ray)
 if(respond){reaction?.(3);reaction=respond;reactionAt=seconds;draw()}
}
window.addEventListener('keydown',e=>{
 if(e.target?.matches?.('select'))return
 if(e.code==='Escape'&&ride.on)ride.leave()
 if(site!==-1&&e.code==='KeyB'&&!e.repeat&&!e.ctrlKey&&!e.metaKey)ride.on?ride.leave():$('boat').click()
 if(e.code==='KeyH')$('clear').click()
 if(e.code==='Escape')$('list').hidden=true
 if(e.code==='ArrowRight')$('next').click()
 if(e.code==='ArrowLeft')$('prev').click()
})
// Keep the view where the traveller stood. A boat view lands on the nearest dry footing.
function walk(on){
 leaveSill()
 drag=null
 if(ride.on)ride.leave()
 if(on){
  const p=camera.position,old=p.clone()
  if(site===-1)return false
  if(site===36&&Math.hypot(p.x+26.859,p.z+7.112)<.025)p.x=-26.56
  if(site===17&&Math.hypot(p.x+26.778,p.z+6.464)<.025)p.x=-26.562
  if(Math.hypot(p.x-2184.34,p.z+38.94)<.025)p.x=2184.66
  if(!Number.isFinite(surface(p.x,p.z))){
   outer:for(let r=.12;r<=28;r+=.12)for(let j=0;j<44;j++){
    const x=p.x+r*Math.cos(j*.143),z=p.z+r*Math.sin(j*.143)
    if(Number.isFinite(surface(x,z))){p.set(x,p.y,z);break outer}
   }
  }
  if(!Number.isFinite(surface(p.x,p.z)))return false
  const offset=orbit.target.clone().sub(old)
  if(Math.hypot(p.x-957.68,p.z-1850.09)<.025)offset.set(1,-.114,.198)
  p.y=surface(p.x,p.z)+.32
  if([4,7,12,17,18].includes(site)&&old.distanceTo(new T.Vector3(...stops[site][2]))<.03){
   // 视点抬高后仍望向原先的爪尖。遇到落点在水中或猫身上，要从新落点重新瞄准。
   offset.copy(orbit.target).sub(p)
  }else offset.y=Math.max(-.36*offset.length(),offset.y)
  orbit.maxPolarAngle=Math.PI-.02
  orbit.target.copy(p).add(offset.setLength(1.2));syncView(orbit)
 }
 orbit.enabled=!on
 flight.walk(on);walking=on;indicate(on);draw()
}
let drag=null
canvas.addEventListener('pointerdown',e=>{
 if(walking&&e.isPrimary&&!e.button){drag=e;canvas.setPointerCapture(e.pointerId)}
})
canvas.addEventListener('pointermove',e=>{
 if(!walking||!drag||e.pointerId!==drag.pointerId)return
 turnEye(orbit,e.clientX-drag.clientX,e.clientY-drag.clientY)
 drag=e
})
for(const type of ['lostpointercapture','pointercancel','pointerup'])
 canvas.addEventListener(type,e=>{if(drag?.pointerId===e.pointerId)drag=null})
function resize(){
 camera.aspect=innerWidth/innerHeight
 if(site===-1&&!walking&&!ride.on)go(-1)
 else{camera.fov=ride.on?(camera.aspect<1?83:70):camera.aspect<1?73:54;camera.updateProjectionMatrix()}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.45));renderer.setSize(innerWidth,innerHeight)
 draw()
}
let foot=null,length=0,nextStride=.31
function stepSound(moved=true){
 const p=camera.position
 if(walking&&foot&&moved){
  const d=p.distanceTo(foot)
  if(d<.55)length+=d
  if(length>nextStride){
   const wood=inside(p.x,p.z)>0||Math.hypot(p.x-958,p.z-1850)<1.6||Math.hypot(p.x-2184,p.z+40)<1.55||Math.abs(p.x+53)<8&&Math.abs(p.z+12)<.63
   const stone=Math.hypot(p.x+39.36,p.z+11.86)<4.72||Math.abs(p.x-986)<.53||Math.abs(p.x-1008.5)<.62||Math.abs(p.z-1850)<.4&&p.x>955&&p.x<956.6||Math.abs(p.x+40)<.59&&p.z<-4
   const mat=wood?'pad':stone?'stone':'reed'
   close.play(mat,p,camera)
   nextStride=.24+Math.random()*.15
   length=0
  }
 }
 foot=p.clone()
 draw()
}
const guide=wander(camera.position,orbit,surface,stepSound)
// 兼容模式一帧可能超过 100 ms。手走与跟走一样分步验脚下，保留碰撞。
bindFlight({...flight,move:(keys,dt)=>{
 if(ride.on)return false
 if(!walking){leaveSill();return flight.move(keys,dt)}
 const elapsed=Math.min(.37,dt),n=Math.ceil(elapsed/.1)||1
 let moved=false
 for(let i=0;i<n;i++)moved=flight.move(keys,elapsed/n)||moved
 return moved
}},stepSound,()=>{foot=null;length=0;draw()})
orbit.addEventListener('change',()=>{
 if(atSill&&orbit.target.distanceToSquared(new T.Vector3(...stops[42][3]))>.0025)leaveSill()
 draw()
})
window.addEventListener('resize',resize)
travel({town,preserveSteps:true,windProfile:(hz,v,ctx)=>{
 const air=sound.windProfile(hz,v,ctx),local=close.attach(ctx)
 return on=>{audible=on;air(on);local(on);draw()}
},map:'map',book:'book',header:'#clock',soft,
 read:()=>({camera,orbit,site,sky}),refresh:draw,sun:()=>light(sky+1),pause:on=>{paused=on;prev=0;draw()},groundWalk:walk,restore:go})
// 行囊保存的是机位。恢复时先释放船，不让下一帧把眼睛挪走。
$('south').shadowRoot.addEventListener('click',e=>{
 if(e.target.textContent==='回到此处')ride.leave()
},true)
resize();light(1);go(6)
