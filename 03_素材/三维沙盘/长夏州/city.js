import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {metrics} from '../共同营造/世界.js'
import {residents} from '../共同营造/猫.js'
import {travel} from '../共同营造/旅途.js'
import {rendererFor} from '../共同营造/兼容.js'
import {createFlight,bindFlight} from './flight.js'
import {workshop} from './craft.js'
import {surface,height,passable} from './map.js'
import {plains,weather} from './weather.js'
import {villages} from './villages.js'
import {summer} from './grove.js'
import {boats} from './boats.js'
import {summerSound} from './sound.js'
import {stops} from './stops.js'
import css from './style.css'
const town='长夏州'
metrics[town]=1
const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.026,650)
const renderer=rendererFor(T,{antialias:true}),canvas=renderer.domElement,soft=renderer.soft
document.body.append(canvas)
const orbit=new OrbitControls(camera,canvas)
orbit.maxPolarAngle=Math.PI*.55;orbit.maxDistance=240;orbit.minDistance=.16
const sound=summerSound(),skyLight=weather(scene,camera,renderer)
plains(scene,soft)
const w=workshop(scene),{catModel,touchCat}=residents(T,mergeGeometries)
const animals=[],p3=new T.Vector3(),ray=new T.Raycaster()
let reaction=null,reactionAt=0
const quietMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
function cat(x,y,z,coat,pose,size=1,yaw=0,parent=scene){
 const o=catModel(parent,animals,{coat,pose,x,y,z,size,yaw,seed:animals.length})
 o.traverse(m=>{if(m.isMesh)m.castShadow=false})
 return o
}
villages(w,cat)
summer(w,cat)
w.batch()
const sail=boats(scene,cat)
skyLight.shadows()
const flight=createFlight(camera,orbit,(x,z)=>Math.max(0,height(x,z)),()=>[122,99,204,122],1,surface,passable)
let sky=1,site=0,seconds=0,paused=false,prev=0,frame=0,walking=false
const $=id=>document.getElementById(id)
const style=document.createElement('style');style.textContent=css;document.head.append(style)
document.body.insertAdjacentHTML('beforeend','<aside id="list" hidden></aside><div class="guide"><button id="prev" aria-label="上一处">‹</button><button id="place"></button><button id="next" aria-label="下一处">›</button><button id="light"></button></div>')
const landmarks=[
 [0,54,43],[6,-31,1],[10,-90,-24],[11,24,-47],[14,101,42],[13,-40,60]
].map(([id,x,z])=>{
 const b=document.createElement('button')
 b.className='label';b.hidden=true;b.textContent=id===11?'纸坊镇':id===13?'田间独树':stops[id][0]
 b.onclick=()=>visit(id);document.body.append(b)
 return {b,p:new T.Vector3(x,2,z)}
})
function locate(){
 for(const {b,p} of landmarks){
  if(site!==-1){b.hidden=true;continue}
  const q=p3.copy(p).project(camera)
  b.hidden=Math.abs(q.x)>1||Math.abs(q.y)>.92||q.z>1
  b.style.left=T.MathUtils.clamp((q.x+1)*innerWidth/2,35,innerWidth-35)+'px'
  b.style.top=T.MathUtils.clamp((1-q.y)*innerHeight/2,72,innerHeight-79)+'px'
 }
}
setInterval(()=>{
 if(!paused&&!document.hidden)sound.update(camera.position.x,camera.position.z,sky,performance.now()*.001,camera)
},78)
function paint(now){
 frame=0
 if(document.hidden)return
 if(!paused&&prev)seconds+=Math.min(1.2,(now-prev)/1000)
 prev=now
 skyLight.update(seconds)
 sail(seconds,sky)
 for(const [i,a] of animals.entries()){
  if(!a.head.userData.travel)a.head.rotation.y=a.look+Math.sin(.69*seconds+i)*.115
  const range=a.root.getWorldPosition(p3).distanceTo(camera.position)
  if(!a.root.visible)continue
  for(const o of a.root.children)o.visible=range<(o.visible?15:13)
  a.tail.rotation.y=(a.asleep?.018:.125)*Math.sin(seconds*.8+i)
 }
 if(reaction&&!reaction(seconds-reactionAt))reaction=null
 for(const m of w.parts)m.visible=m.boundingSphere.distanceToPoint(camera.position)<(m.visible?33:28)

 renderer.render(scene,camera,sky);locate()
}
function draw(){if(!frame)frame=requestAnimationFrame(paint)}
setInterval(()=>{if(!paused&&!document.hidden)draw()},soft?560:quietMotion?250:64)
function light(i){
 sky=(i+4)%4;skyLight.clock(sky)
 $('light').textContent=['清晨','午后','傍晚','入夜'][sky]+'  ◷'
 w.windows.emissive.set([0x452508,0x000000,0x9c4812,0xff9235][sky])
 draw()
}
function go(i){
 site=i;walking=false;flight.walk(false);orbit.enabled=true
 const overview=i===-1
 const [name,,eye,target]=overview?['长夏州 · 舆图','',[0,179,98],[0,0,2]]:stops[i]
 $('place').textContent=name+'  ▾'
 $('list').hidden=true
 Array.from($('list').children).forEach((el,j)=>el.setAttribute('aria-current',String(j===i)))
 camera.position.fromArray(eye);orbit.target.fromArray(target)
 if(camera.aspect<1&&overview)camera.position.set(0,238,99)
 orbit.maxDistance=overview?290:240
 camera.fov=overview&&camera.aspect<1?Math.min(125,2*Math.atan(.48/camera.aspect)*180/Math.PI):camera.aspect<1?73:54
 camera.updateProjectionMatrix();orbit.update();draw()
}
function visit(i){
 const hour=({2:0,3:2,9:2,16:3,17:0})[i]
 light(hour??1);go(i)
}
for(const [i,[name,note]] of stops.entries()){
 const b=document.createElement('button')
 b.innerHTML=name+'<small>'+note+'</small>';b.onclick=()=>visit(i)
 $('list').append(b)
}
$('book').onclick=$('place').onclick=()=>{$('list').hidden=!$('list').hidden}
$('map').onclick=()=>go(-1)
$('reset').onclick=()=>go(0)
$('prev').onclick=()=>visit((site-1+stops.length)%stops.length)
$('next').onclick=()=>visit((site+1)%stops.length)
$('light').onclick=$('clock').onclick=()=>light(sky+1)
$('clear').onclick=()=>document.body.classList.toggle('clean')
canvas.onclick=e=>{
 const hidden=document.body.classList.contains('clean')
 document.body.classList.remove('clean');$('list').hidden=true
 if(hidden||paused)return
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
 const respond=touchCat(animals.filter(a=>!a.head.userData.travel&&a.root.getWorldPosition(p3).distanceTo(camera.position)<8),ray)
 if(respond){reaction?.(3);reaction=respond;reactionAt=seconds;draw()}
}
window.addEventListener('keydown',e=>{
 if(e.code==='KeyH')$('clear').click()
 if(e.code==='Escape')$('list').hidden=true
 if(e.code==='ArrowRight')$('next').click()
 if(e.code==='ArrowLeft')$('prev').click()
})
// Keep the view where the traveller stood. A boat view lands on the nearest dry footing.
function walk(on){
 if(on){
  const p=camera.position,old=p.clone()
  if(!Number.isFinite(surface(p.x,p.z))){
   outer:for(let r=.12;r<=28;r+=.12)for(let j=0;j<44;j++){
    const x=p.x+r*Math.cos(j*.143),z=p.z+r*Math.sin(j*.143)
    if(Number.isFinite(surface(x,z))){p.set(x,p.y,z);break outer}
   }
  }
  if(!Number.isFinite(surface(p.x,p.z)))return
  const offset=orbit.target.clone().sub(old)
  offset.y=Math.max(-.36*offset.length(),offset.y)
  p.y=surface(p.x,p.z)+.32
  orbit.target.copy(p).add(offset.setLength(1.2));orbit.update()
 }
 orbit.enabled=!on
 flight.walk(on);walking=on;draw()
}
let drag=null
canvas.addEventListener('pointerdown',e=>{
 if(walking){drag=e;canvas.setPointerCapture(e.pointerId)}
})
canvas.addEventListener('pointermove',e=>{
 if(!walking||!drag||e.pointerId!==drag.pointerId)return
 const off=new T.Spherical().setFromVector3(orbit.target.clone().sub(camera.position))
 off.theta-=(e.clientX-drag.clientX)*.005
 off.phi=T.MathUtils.clamp(off.phi+(e.clientY-drag.clientY)*.005,.24,2.88)
 orbit.target.setFromSpherical(off).add(camera.position)
 drag=e;orbit.update()
})
canvas.addEventListener('lostpointercapture',()=>drag=null)
function resize(){
 camera.aspect=innerWidth/innerHeight
 if(site===-1)go(-1)
 else{camera.fov=camera.aspect<1?73:54;camera.updateProjectionMatrix()}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.45));renderer.setSize(innerWidth,innerHeight)
 draw()
}
bindFlight(flight,draw,draw)
orbit.addEventListener('change',draw)
window.addEventListener('resize',resize)
travel({town,windProfile:sound.windProfile,map:'map',book:'book',header:'#clock',soft,
 read:()=>({camera,orbit,site,sky}),refresh:draw,sun:()=>light(sky+1),pause:on=>{paused=on;prev=0;draw()},groundWalk:walk,restore:go})
resize();light(1);go(0)
