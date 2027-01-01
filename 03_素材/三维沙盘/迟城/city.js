import {travel as southTravel} from '../共同营造/旅途.js'
import {softwareRenderer} from './software.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {V,scene,finish,season,zoom} from './parts.js'
import {land} from './land.js'
import {buildWards} from './wards.js'
import {createMover} from './roam.js'
import {district} from './districts.js'
import {register,homes,prepare,roomsAt,doorstep,pickHouse} from './rooms.js'
import {buildTown,shopfronts} from './town.js'
import {life,animals} from './life.js'
import {spring,still,action} from './passing.js'
import {touchCat,neighbourhood} from './cats.js'
import {lighting,reflect,develop} from './atmosphere.js'
import {listen,sweep,resetEaves,quietEaves} from './eaves.js'
import {views} from './guide.js'
import {courtyards,lightLane,reflectPool} from './courts.js'
import {path,ground,H,passage,length,through,shortWalk} from './atlas.js'
const $=id=>document.getElementById(id)
const target=document.createElement('canvas')
const options={antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'}
const gl=target.getContext('webgl2',options)
const renderer=gl?new T.WebGLRenderer({...options,canvas:target,context:gl}):softwareRenderer()
document.body.prepend(renderer.domElement)
const expose=gl?develop(renderer):camera=>renderer.render(scene,camera,[1,2,3,0][time])
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
const lens=new T.PerspectiveCamera(48,1,.04,4200),plan=new T.OrthographicCamera(-50,50,50,-50,.1,4200)
let wasPlaying=false,followGround=false
let camera=lens,orbit,place=0,leaf=1,time=0,busy=0,markers=true,track=false,clean=false,moving=false
const pins=[]
let visiting=null,spot=1,returnMap=null
let onFoot=false,playing=false,distance=0,previousFrame=0,frame=0
const walkLength=()=>place===21?shortWalk:length
function pause(){
 playing=false;cancelAnimationFrame(frame)
 $('play').textContent=onFoot?(distance>=walkLength()?'再走一回':'接着走'):'猫眼出发'
}
function step(s){
 if(!onFoot){
  camera=lens;onFoot=true;markers=false;moving=false
  projection();controls()
  lighting(time,leaf,new V(3,2,56),true,renderer,89)
  update()
 }
 distance=Math.min(walkLength(),Math.max(0,s))
 const {from,to,section}=place===21?through(distance):passage(distance)
 camera.position.fromArray(from);orbit.target.fromArray(to);orbit.update()
 $('position').value=Math.round(1000*distance/walkLength())
 $('stage').textContent=section
 request()
}
function advance(stamp){
 if(!playing)return
 const dt=Math.min(.15,Math.max(0,(stamp-previousFrame)/1000))
 previousFrame=stamp;step(distance+dt*1.56)
 if(distance>=walkLength()){pause();relight();return}
 frame=requestAnimationFrame(advance)
}
function finishWalk(){
 pause();track=false;onFoot=false;distance=0
 $('stage').textContent='旧渡';$('position').value=0;pause()
}
const wide=()=>camera===plan||camera.position.distanceTo(orbit.target)>18
function controls(){
 orbit?.dispose()
 orbit=new OrbitControls(camera,renderer.domElement)
 orbit.minDistance=.25;orbit.maxDistance=1970;orbit.maxPolarAngle=Math.PI*.64
 orbit.minZoom=.6;orbit.maxZoom=220;orbit.zoomToCursor=true
 if(camera===plan){orbit.enableRotate=false;orbit.mouseButtons.LEFT=T.MOUSE.PAN;orbit.touches.ONE=T.TOUCH.PAN}
 orbit.addEventListener('change',request)
 orbit.addEventListener('start',()=>{moving=true;pause()})
 orbit.addEventListener('end',()=>{moving=false;relight()})
}
const held=new Set(),move=createMover(scene)
let running=0,then=0,fast=false,roaming=false,turn
function halt(){
 cancelAnimationFrame(running);running=0;held.clear();fast=false
 if(roaming){moving=false;relight()}
}
function travel(now){
 if(!held.size)return
 const forward=Number(held.has('KeyW'))-Number(held.has('KeyS'))
 const right=Number(held.has('KeyD'))-Number(held.has('KeyA'))
 move(lens,orbit,forward,right,Math.max((now-then)/1000,1/120),fast,followGround)
 then=now
 running=requestAnimationFrame(travel)
}
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing||camera===plan)return
 if(e.key==='Shift')fast=true
 if(!/^Key[WASD]$/.test(e.code)||held.has(e.code))return
 e.preventDefault()
 if(onFoot)finishWalk()
 roaming=true;moving=true;markers=false;fast=e.shiftKey
 $('card').hidden=$('panel').hidden=true
 update();held.add(e.code)
 if(!running){then=performance.now()-16;travel(then+16)}
})
window.addEventListener('keyup',e=>{
 if(e.key==='Shift')fast=false
 if(held.delete(e.code)&&!held.size)halt()
})
window.addEventListener('blur',halt)
const canvas=renderer.domElement
canvas.addEventListener('pointerdown',e=>{
 if(!roaming||camera!==lens||span()>18||e.button||e.pointerType!=='mouse')return
 e.stopImmediatePropagation()
 canvas.setPointerCapture(e.pointerId)
 down=null
 turn={x:e.clientX,y:e.clientY,id:e.pointerId}
},true)
canvas.addEventListener('pointermove',e=>{
 if(e.pointerId!==turn?.id)return
 const scale=lens.fov*Math.PI/180/innerHeight
 const yaw=orbit.getAzimuthalAngle()-(e.clientX-turn.x)*scale
 const pitch=T.MathUtils.clamp(orbit.getPolarAngle()-(e.clientY-turn.y)*scale,.025,orbit.maxPolarAngle)
 turn.x=e.clientX;turn.y=e.clientY
 orbit.target.setFromSphericalCoords(span(),pitch,yaw).negate().add(lens.position)
 orbit.update()
})
canvas.addEventListener('lostpointercapture',()=>{if(turn){turn=null;relight()}})
function draw(){
 busy=0
 if(camera===lens){
  const near=T.MathUtils.clamp((camera.position.y-8)*.003,.012,1)
  if(near!==lens.near){lens.near=near;lens.updateProjectionMatrix()}
  scene.fog.density=Math.min(1,76/Math.max(1,span(),camera.position.y))*[.0042,.0051,.0043,.0071][time]
 }
 zoom(camera.position,high())
 spring(leaf===3)
 for(const a of animals)if(!a.neighbour)a.root.visible=(!a.spring||leaf===3)&&camera.position.distanceToSquared(a.root.position)<12**2
 roomsAt(camera.position,time)
 neighbours.draw(camera.position,time,leaf,!!animate)
 reflectPool(camera.position,!high())
 reflect(camera.position.y<102&&!actionFrame&&!moving&&!animate&&(!playing||distance>walkLength()-7)&&(wide()||camera.position.x < -2 || camera.position.x>30||camera.position.z>20))
 expose(camera,playing||moving||high()||!!actionFrame)
 overlay()
 $('status').hidden=true
}
function request(){if(!busy)busy=requestAnimationFrame(draw)}
function span(){
 return camera===plan?(plan.top-plan.bottom)/plan.zoom:camera.position.distanceTo(orbit.target)
}
function high(){return camera===plan||span()>230||camera.position.y>100}
function relight(){
 lighting(time,leaf,playing?(place===21?new V(-9,2,2):new V(3,2,56)):orbit.target,playing&&place!==21||wide(),renderer,playing&&place!==21?130:span())
 if(camera===plan)scene.fog.density=.00004
 request()
}
function pressed(b,q){b.setAttribute('aria-pressed',q?'true':'false')}
function update(){
 for(let [i,b] of [...$('time').children].entries())pressed(b,i===time)
 for(let [i,b] of [...$('seasons').children].entries())pressed(b,i===leaf)
 for(let [i,b] of [...$('list').children].entries())b.setAttribute('aria-current',String(!visiting&&i===place))
 for(const [k,q] of [['stone',place===3&&!track],['pins',markers],['walk',track],['visit',!!visiting],['all',!visiting&&place===0&&camera===lens&&!onFoot],['top',camera===plan],['scale',!$('card').hidden]])pressed($(k),q)
 $('doors').hidden=!visiting
 for(let [i,b] of [...$('doors').children].entries())pressed(b,i===spot&&!!visiting)
 const verb={4:'喊一声「鱼好了」',9:'等树上落雨',21:'从铺里穿过去',24:'铺上最后一张',25:'等树上落雨',28:'把灯送到巷口',35:'听叶子下瓦　♪'}[place]
 if(place===24&&!track)$('desc').textContent=leaf===3?views[24][2]:'这块草地到暮春才铺席。'
 $('act').hidden=!verb||track
 $('act').textContent=verb||''
 $('dwindle').hidden=place!==3||leaf===0||leaf===3
 $('trip').hidden=!track||!$('panel').hidden||!$('card').hidden
 $('caption').hidden=track||!$('panel').hidden||(!$('card').hidden&&innerWidth<790)
 $('labels').hidden=!markers||!$('panel').hidden
 $('route').style.display=track&&!onFoot?'block':'none'
 $('menu').setAttribute('aria-expanded',String(!$('panel').hidden))
 $('ruler').hidden=$('card').hidden
 $('help').textContent=camera===plan?'点屋顶串门　拖动平移　滚轮缩放':visiting?'轻点小猫　WASD 漫游　俯瞰回街上':roaming?'WASD 漫游　Shift 加速　复位归位':stops.includes(place)?'轻点小猫　拖动旋转　滚轮缩放':'WASD 漫游　拖动旋转　滚轮缩放'
}
function overlay(){
 const w=innerWidth,h=innerHeight
 const a=orbit.getAzimuthalAngle()
 $('rose').style.transform='rotate('+(a*180/Math.PI)+'deg)'
 const screen=(x,y,z)=>{
  const p=new V(x,y,z).project(camera)
  return [(p.x+1)*w/2,(1-p.y)*h/2,p.z]
 }
 const seen=[]
 const pad=innerWidth<790?85:105
 for(const [button,pos] of pins){
  const [x,y,z]=screen(...pos)
  if(button.textContent==='旧渡街坊'&&span()<175||place>=17&&button.textContent===$('title').textContent){button.hidden=true;continue}
  const show=markers&&wide()&&abs(z)<1&&x>51&&x<w-51&&y>73&&y<h-(track?(w<790?162:128):(w<790?104:70))
    &&!(x<200&&y<157||x>w-335&&y<123||x<330&&y>h-157&&!track)
    &&!seen.some(([i,j])=>abs(x-i)<pad&&abs(y-j)<51)
  button.hidden=!show
  if(show){button.style.left=x+'px';button.style.top=y+'px';seen.push([x,y])}
 }
 if(track&&!onFoot){
  let d='',previous=false
  for(const [x,z] of path){
   const [sx,sy,depth]=screen(x,Math.max(0,ground(x,z))+.1,z)
   if(abs(depth)>1){previous=false;continue}
   d+=(previous?' L':' M')+sx.toFixed(1)+','+sy.toFixed(1)
   previous=true
  }
  $('route').firstChild.setAttribute('d',d)
 }
 if(!$('ruler').hidden){
  const px=camera===plan?h*plan.zoom/(plan.top-plan.bottom):h/(2*Math.tan(camera.fov*Math.PI/360)*camera.position.distanceTo(orbit.target))
  const step=[.1,.2,.5,1,2,5,10,20,50,100,200,500,1000,2000,5000].filter(n=>n*px*H<Math.min(210,w*.38)).pop()||.05
  $('bar').style.width=px*step*H+'px'
  $('ruler').firstChild.textContent=step+' H　≈ '+(step*H>=1?+(step*H).toFixed(2)+' 米':+(step*H*100).toFixed(2)+' 厘米')
 }
}
const {abs}=Math
function projection(){
 const ratio=innerWidth/innerHeight
 lens.aspect=ratio
 const opt=visiting?doorstep(visiting,spot)[2]:onFoot?62:views[place][5]
 // On a portrait screen back off the field of view rather than moving across a wall.
 lens.fov=Math.min(92,opt*(1+(place===5?1.37:!visiting&&place===0&&!onFoot?1.14:.59)*Math.max(0,1.1-ratio)))
 if(!visiting&&!place&&!onFoot)lens.fov=Math.min(118,Math.max(opt,360/Math.PI*Math.atan(.568/ratio)))
 lens.near=onFoot?.012:lens.near
 lens.updateProjectionMatrix()
 const span=track?Math.max(113,41/ratio):Math.max(429,472/ratio)
 plan.left=-span*ratio;plan.right=-plan.left;plan.top=span;plan.bottom=-span;plan.updateProjectionMatrix()
}
function go(i,top=false,reset=false,route=false){
 endAction()
 visiting=returnMap=null
 if(running)halt()
 const wasRoaming=roaming
 roaming=false;turn=null;finishWalk();place=i;track=route
 if(reset&&wasRoaming)markers=!i||i===16
 const [title,area,body,eye,target,,,clock=0]=views[i]
 if(!reset&&views[i][8]!==undefined){leaf=views[i][8];$('drop').value=0;season(leaf)}
 if(!reset){time=clock;markers=!i||i===16}
 moving=false
 camera=top?plan:lens
 projection()
 const center=track?[2,0,56]:[district.cx,0,district.cz]
 if(top){camera.position.set(center[0],track?220:1100,center[2]+.08);camera.zoom=1;camera.updateProjectionMatrix()}
 else {camera.position.set(...eye);lens.near=i===0?1:i>=17?.15:.012;lens.updateProjectionMatrix()}
 controls()
 orbit.target.set(...(top?center:target))
 orbit.update()
 $('title').textContent=top?'全城俯瞰':!i?'榆荫与秋水':title
 $('where').textContent=(top?'北 ↑':String(i+1).padStart(2,'0'))+'　/　'+area
 $('desc').textContent=top?'放大，点一片屋顶串门。城里有 1,862 处房址，城外另有 63 户。':body
 $('panel').hidden=$('card').hidden=true
 update();relight()
}
function visit(p,i=1){
 if(camera===plan&&!track)returnMap={eye:plan.position.clone(),focus:orbit.target.clone(),zoom:plan.zoom,pins:markers}
 if(running)halt()
 endAction();finishWalk()
 visiting=p;spot=i;place=0;camera=lens
 moving=markers=roaming=false;turn=null
 const [from,to]=doorstep(p,i)
 projection();controls()
 lens.position.fromArray(from);orbit.target.fromArray(to);orbit.update()
 const stages=p.through?['门前','进屋','穿堂','里间','后门']:['门前','进屋','案边','窗下','后门']
 stages.forEach((label,j)=>$('doors').children[j].textContent=label)
 $('title').textContent=p.name
 $('where').textContent=p.district+'　/　串门 · '+String(p.id+1).padStart(4,'0')
 $('desc').textContent=p.desc
 $('panel').hidden=$('card').hidden=true
 update();relight()
}
function another(){
 const next=((visiting?.kind??6)+1)%8
 const choices=homes.filter(p=>!p.through&&p.kind===next&&p.w>3&&p.d>2.4)
 visit(choices[visiting?(visiting.seed+59)%choices.length:0]||homes[next])
}
$('visit').onclick=another
for(const [i,b] of [...$('doors').children].entries())b.onclick=()=>i===5?another():visit(visiting,i)
function resize(){
 const ratio=Math.min(1.75,devicePixelRatio,Math.sqrt(3000000/(innerWidth*innerHeight)))
 renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight);projection();request()
}
function showPanel(id,force){
 if(playing){pause();relight()}
 const show=force??$(id).hidden
 $('card').hidden=$('panel').hidden=true
 $(id).hidden=!show;update();overlay()
}
function clearUI(){
 clean=!clean;document.body.classList.toggle('clean',clean);$('open').hidden=!clean
}
function change(dir){go((place+dir+views.length)%views.length)}
for(let [i,[title,area]] of views.entries()){
 const b=document.createElement('button')
 b.innerHTML='<em>'+String(i+1).padStart(2,'0')+'</em>'+title+'<span>'+area+'</span>'
 b.onclick=()=>go(i);$('list').append(b)
}
for(let [i,label,pos] of [[28,'灯棚'],[29,'晒场'],[30,'石院'],[31,'席院'],[32,'木作'],[33,'陶院'],[34,'树下'],[20,'长棚'],[16,'旧渡街坊'],[17,'东街'],[18,'北边的树'],[19,'千家灯火'],[1,'旧渡'],[4,'榆下'],[11,'浅泽'],[12,'空亭'],[8,'葛布院'],[13,'黑瓦河'],[6,'砚铺'],[3,'望城石'],[10,'临水石阶'],[7,'井边'],[1,'长须江',[-15,.2,148]]]){
 const b=document.createElement('button')
 b.textContent=label;b.onclick=()=>go(i);$('labels').append(b)
 pins.push([b,pos||views[i][6]])
}
for(const [i,b] of [...$('time').children].entries())b.onclick=()=>{if(place===28)endAction();time=i;update();relight()}
function turnSeason(i,drop=i===2?1:0){
 endAction()
 leaf=i;$('drop').value=Math.round(drop*100)
 season(i,drop);update();relight()
}
for(const [i,b] of [...$('seasons').children].entries())b.onclick=()=>turnSeason(i)
$('drop').oninput=()=>turnSeason(+$('drop').value===0?1:2,+$('drop').value/100)
$('drop').value=0
$('compass').onclick=()=>{
 const offset=camera.position.clone().sub(orbit.target)
 camera.position.set(0,offset.y,Math.hypot(offset.x,offset.z)).add(orbit.target);orbit.update();relight()
}
$('next').onclick=()=>change(1);$('prev').onclick=()=>change(-1)
$('reset').onclick=()=>{if(visiting)visit(visiting,spot);else if(onFoot){pause();step(distance);relight()}else go(place,camera===plan,true,track)}
$('clear').onclick=$('open').onclick=clearUI
$('all').onclick=()=>go(0)
$('stone').onclick=()=>go(3)
$('top').onclick=()=>{
 const map=returnMap
 if(!map)return go(0,true)
 go(0,true,true)
 plan.zoom=map.zoom;plan.updateProjectionMatrix()
 plan.position.copy(map.eye);orbit.target.copy(map.focus);orbit.update()
 markers=map.pins;update();relight()
}
$('scale').onclick=()=>showPanel('card')
$('menu').onclick=()=>showPanel('panel')
$('yards').onclick=()=>go(28)
$('pins').onclick=()=>{markers=!markers;if(markers&&onFoot)go(0,true,true);else if(markers&&!wide())go(0);update();overlay()}
function toggleWalk(){
 if(track&&place===21){go(21,false,true);return}
 if(track){go(0,true,true);markers=true;update();return}
 go(0,true,true,true);markers=true;update();overlay()
}
$('walk').onclick=$('return').onclick=toggleWalk
$('play').onclick=()=>{
 if(playing){pause();relight();return}
 playing=true
 step(distance>=walkLength()?0:distance)
 $('play').textContent='停一停'
 previousFrame=performance.now();relight()
 frame=requestAnimationFrame(advance)
}
$('position').oninput=e=>{
 step(Number(e.target.value)*walkLength()/1000);pause();relight()
}
let actionFrame=0
function endAction(){
 lightLane(0);resetEaves()
 cancelAnimationFrame(actionFrame);actionFrame=0;still()
}
$('act').onclick=()=>{
 if(place===21){go(21,false,true,true);$('play').click();return}
 if(place===28&&time!==2){time=2;update();relight()}
 if(place===24&&leaf!==3)turnSeason(3)
 if(place===25&&leaf!==0)turnSeason(0)
 endAction()
 if(place===35){if(leaf!==2)turnSeason(2);listen()}
 const at=place
 if(at===28)neighbours.lit()
 let last=0,t=0
 function play(now){
  if(place!==at)return
  if(last)t+=Math.min(.16,(now-last)/1000)
  last=now
  actionFrame=(at===28?lightLane(t):at===35?sweep(t):action(at,t))?requestAnimationFrame(play):0
  if(!actionFrame)relight()
  request()
 }
 actionFrame=requestAnimationFrame(play)
}
const stops=[5,4,6,7,8,9,10,1,12,17,20,21,22,24,28,29,30,31,32,33,34,35]
$('cats').onclick=()=>go(stops[(stops.indexOf(place)+1)%stops.length])
const ray=new T.Raycaster()
let down,animate
renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]})
renderer.domElement.addEventListener('pointerup',e=>{
 if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return
 down=null
 if(clean&&camera===plan){clearUI();return}
 ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera)
 if(!track&&high()&&!clean){
  const p=pickHouse(ray.ray)
  if(p)visit(p)
  return
 }
 const play=touchCat(animals,ray)
 if(!play){if(clean)clearUI();return}
 animate?.(3)
 animate=play
 const start=performance.now()
 function wag(now){
  if(animate!==play)return
  if(play((now-start)/1000))requestAnimationFrame(wag)
  else animate=null
  request()
 }
 requestAnimationFrame(wag)
})
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>showPanel(b.parentNode.id,false))
window.addEventListener('keydown',e=>{
 if(e.target.type==='range'&&e.key.startsWith('Arrow'))return
 if(e.altKey||e.metaKey||e.ctrlKey)return
 if(e.key==='Escape'){if(clean)clearUI();else if(visiting&&returnMap&&$('card').hidden&&$('panel').hidden)$('top').click();else if(track&&$('card').hidden&&$('panel').hidden)toggleWalk();else showPanel('card',false)}
 if(e.key==='ArrowRight')change(1)
 if(e.key==='ArrowLeft')change(-1)
 if(e.key.toLowerCase()==='h')clearUI()
})
window.addEventListener('resize',resize)
land();const original=buildTown();life();const lots=buildWards(original);register(shopfronts,lots);courtyards(lots.yards,animals);finish();prepare(animals);season(leaf)
const neighbours=neighbourhood(animals,request)
// 离线风物录可以直达一景。没有指定景号时，从望城石开始。
function enter(){
 const link=/^#home-(\d+)(?:-([0-4]))?$/.exec(location.hash)
 if(link&&homes[link[1]-1])return visit(homes[link[1]-1],Number(link[2]??1))
 const index=Number(location.hash.slice(1))-1
 go(Number.isInteger(index)&&views[index]?index:3)
}
window.addEventListener('hashchange',enter)
resize();enter()

southTravel({quiet:on=>{quietEaves(on);neighbours.quiet(on)},town:'迟城',header:'header,#corner',map:'top',book:'menu',soft:!gl,groundWalk:on=>{followGround=on},sun:i=>$('time').children[[3,0,1,2][i%4]].click(),pause:on=>{if(on){wasPlaying=playing;if(playing)pause()}else if(wasPlaying&&track&&!playing)document.getElementById("play").click()},restore:n=>{
  const door=/^home-(\d+)-([0-4])$/.exec(n)
  if(door&&homes[door[1]-1])return visit(homes[door[1]-1],Number(door[2]))
  if(Number.isInteger(n)&&views[n-1])go(n-1,false,true)
 },
 read:()=>({camera,orbit,site:visiting?`home-${homes.indexOf(visiting)+1}-${spot}`:place+1,sky:{time,leaf}}),refresh:request})
