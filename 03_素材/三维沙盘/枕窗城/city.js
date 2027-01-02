import {blinkAt} from '../共同营造/资产库/猫颜.mjs'
import {T,scene,cat,flush,box,plate,block,cats,homes,shelters,lights,season,moving,touchCat,surface,canWalk,abs,sin} from './craft.js'
import {orbitView,syncView} from '../共同营造/视向.mjs'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {metrics} from '../共同营造/世界.js'
import {travel} from '../共同营造/旅途.js'
import {rendererFor} from '../共同营造/兼容.js'
import {townFlight} from './crossing.js'
import {hearing} from './sound.js'
import {bindFlight} from './flight.js'
import {ground,creek} from './land.js'
import {quay,houses} from './houses.js'
import {paths} from './paths.js'
import {life} from './water.js'
import {hills} from './hills.js'
import {weather} from './weather.js'
import skies from './资产/天候.json'
import sites from './资产/行程.json'
import css from './style.css'
const town='枕窗城',el=id=>document.getElementById(id)
metrics[town]=1
const camera=new T.PerspectiveCamera(48,1,.018,1500)
const renderer=rendererFor(T,{antialias:true,powerPreference:"high-performance"})
const canvas=renderer.domElement
// Avoid queuing a full animation behind a CPU-emulated WebGL frame.
const gl=renderer.getContext?.(),info=gl?.getExtension('WEBGL_debug_renderer_info')
const softwareGL=matchMedia("(prefers-reduced-motion: reduce)").matches||info&&/swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
document.body.append(canvas)
const orbit=orbitView(new OrbitControls(camera,canvas))
orbit.minDistance=.08;orbit.maxDistance=570;orbit.maxPolarAngle=Math.PI*.56
houses();hills();quay();life();paths()
for(let s of [-1,1]){
 box(s*.901,3.158,-4,1.4,.078,.27,0x654834)
 box(s*1.54,3.154,-4,.11,.16,.43,0x654731)
}
flush()
const skybox=weather(scene,camera,renderer)
skybox.shadows()
let site=0,sky=1,visit=0,paused=false,t=0,prev=performance.now(),pending=false,react
const flight=townFlight(camera,orbit)
const sound=hearing(camera,()=>sky,skybox.weatherAt)
bindFlight(flight,()=>{sound.step();draw()},draw)
function draw(){
 if(pending)return
 pending=true;requestAnimationFrame(frame)
}
function frame(now){
 pending=false
 if(!paused)t+=Math.min(.15,(now-prev)*.001)
 prev=now
 for(const act of moving)act(t)
 if(react&&!react(t))react=null
 scene.userData.windowShade=camera.position.y<3.2&&Math.abs(camera.position.x)<15&&camera.position.z<0&&camera.position.z> -11
 skybox.update(t)
 for(const c of cats){
  const close=c.root.getWorldPosition(c.head.userData.world??=new T.Vector3()).distanceToSquared(camera.position)<(renderer.soft?480:1340)
  if(close&&!c.asleep)c.lids(blinkAt(t,c.root.position.x+c.root.position.z))
  for(const child of c.root.children)child.visible=close
 }
 renderer.render(scene,camera,skies[sky].tone)
 skybox.after()
 if(!renderer.soft&&!paused&&!softwareGL&&!document.hidden)draw()
}
const style=document.createElement('style');style.textContent=css;document.head.append(style)
document.body.insertAdjacentHTML('beforeend','<div class="localbar"><button id="before" aria-label="上一景">‹</button><button id="label"></button><button id="after" aria-label="下一景">›</button></div><div id="season"><button id="weather"></button></div><aside id="sheet" hidden></aside>')
const sheet=el('sheet')
function display(){
 sheet.hidden=true
 const s=sites[site],w=skies[sky]
 el('label').innerHTML='<small>'+String(site+1).padStart(2,'0')+' / '+sites.length+'</small>'+s[0]
 el('weather').textContent='◌  '+w.name
 for(const o of lights)o.visible=sky===3||sky===4||sky===8
 for(const f of season)f(sky,visit)
 draw()
}
document.addEventListener('visibilitychange',draw)
function light(i){sky=i%skies.length;skybox.clock(sky);display()}
function go(i){
 flight.reset()
 site=(i+sites.length)%sites.length
 document.body.classList.toggle("landing",site===0)
 if(site===18||site===19)visit=1
 if(site===3||site===0)visit=0
 const s=sites[site]
 camera.position.fromArray(s[3]);orbit.target.fromArray(s[4]);camera.zoom=1
 camera.fov=s[5];camera.updateProjectionMatrix();syncView(orbit);display()
}
function menu(weather){
 if(!sheet.hidden&&sheet.classList.contains('weather')===weather){sheet.hidden=true;return}
 sheet.className=weather?'weather':''
 sheet.hidden=false
 const rows=weather?skies.map(w=>w.name):sites.map(s=>s[0])
 sheet.innerHTML='<b>'+(weather?'一窗四时':sites[site][1])+'</b><p>'+(weather?skies[sky].note:sites[site][2])+'</p><section>'+rows.map((name,i)=>'<button aria-current="'+(i===(weather?sky:site))+'">'+(weather?'':String(i+1).padStart(2,'0')+'　')+name+'</button>').join('')+'</section>'
 ;[...sheet.querySelectorAll('button')].forEach((b,i)=>b.onclick=()=>weather?light(i):go(i))
}
el('book').onclick=el('label').onclick=()=>menu(false)
el('weather').onclick=()=>menu(true)
el('before').onclick=()=>go(site-1)
el('after').onclick=()=>go(site+1)
el('clock').onclick=()=>light(sky+1)
el('clear').onclick=()=>document.body.classList.toggle('clean')
el('reset').onclick=()=>go(site)
el('map').onclick=()=>go(sites.length-1)
canvas.onpointerdown=()=>{sheet.hidden=true}
canvas.onclick=e=>{
 document.body.classList.remove('clean')
 const ray=new T.Raycaster();ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
 const action=touchCat(cats,ray),start=t
 if(action)react=now=>action(now-start)
 draw()
}
window.addEventListener('keydown',e=>{
 if(e.code==='KeyH')el('clear').click()
 if(e.code==='Escape')sheet.hidden=true
 if(e.code==='ArrowRight')go(site+1)
 if(e.code==='ArrowLeft')go(site-1)
})
orbit.addEventListener('change',draw)
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);draw()}
window.addEventListener('resize',resize)
function groundWalk(on){
 if(!flight.walk(on))return false
 sound.walking(on);syncView(orbit);draw()
}
travel({town,map:'map',book:'book',header:'#clock',soft:renderer.soft,read:()=>({camera,orbit,site,sky}),refresh:draw,sun:light,groundWalk,restore:go,pause:v=>{paused=v;draw()},windProfile:sound.windProfile})
resize();light(8);go(0)
