import {eyeDelta,stopOrbit,syncView} from '../共同营造/视向.mjs'
import {lotusCourse,trunk} from './course.js'
// 实船按里程行驶。滑杆是勘景跳看，左右支只允许在分流前切换。
export function passage(camera,orbit,draw){
 const main=lotusCourse(),side=lotusCourse(true),start=trunk()
 const $=id=>document.getElementById(id)
 document.body.insertAdjacentHTML('beforeend',`<nav id="aboard" hidden data-keep-walk>
 <button id="hold">收橹</button><button id="fork">改走西汊</button>
 <input id="along" aria-label="沿水路选里程" type="range" step=".1" min="0">
 <output id="riverM"></output><button id="leave">回原处</button></nav>`)
 let on=false,offset=0,run=true,route=main,s=0,drag=null,turn=0,pitch=0,saved
 const bar=$('along'),fork=$('fork')
 bar.title='沿水路跳看，松手停舟'
 function sync(){
  bar.max=offset+route.length
  fork.disabled=s>offset+main.index[850]
  fork.textContent=fork.disabled?'过了岔口':route===main?'改走西汊':'改走东汊'
  $('hold').textContent=run?'收橹':s>=Number(bar.max)?'再走':'行舟'
 }
 function enter(i){
  stopOrbit(orbit)
  saved=[camera.position.clone(),orbit.target.clone(),camera.fov]
  on=run=true
  $('aboard').hidden=false
  $('steps').hidden=true
  turn=pitch=0;route=main
  camera.fov=camera.aspect<1?83:70;camera.updateProjectionMatrix()
  offset=[6,9,26,28,31].includes(i)?start.length:0
  s=i===27||i===5?main.index[610]:i===14||i===2?main.index[820]:0
  orbit.enabled=false;sync();draw()
 }
 function leave(restore=true){
  if(!on)return
  on=false;drag=null;orbit.enabled=true
  $('aboard').hidden=true;$('steps').hidden=false
  if(restore){
   camera.position.copy(saved[0]);orbit.target.copy(saved[1])
   camera.fov=saved[2];camera.updateProjectionMatrix();syncView(orbit)
  }
  draw()
 }
 $('leave').onclick=()=>leave()
 bar.oninput=()=>{s=Number(bar.value);run=false;sync();draw()}
 $('hold').onclick=()=>{if(s>=Number(bar.max))s=0;run=!run;sync();draw()}
 fork.onclick=()=>{route=route===main?side:main;sync();draw()}
 const canvas=orbit.domElement
 canvas.addEventListener('pointerdown',e=>{if(on&&e.isPrimary&&!e.button){drag=e;canvas.setPointerCapture(e.pointerId)}})
 canvas.addEventListener('pointermove',e=>{
  if(!on||drag?.pointerId!==e.pointerId)return
  const {right,up}=eyeDelta(e.clientX-drag.clientX,e.clientY-drag.clientY,camera,canvas)
  turn-=right
  pitch=Math.max(-1,Math.min(1,pitch+up))
  drag=e;draw()
 })
 for(const type of ['lostpointercapture','pointercancel','pointerup'])
  canvas.addEventListener(type,e=>{if(drag?.pointerId===e.pointerId)drag=null})
 function advance(dt){
  if(!on)return
  if(run)s=Math.min(Number(bar.max),s+dt*1.08)
  if(s>=Number(bar.max))run=false
  sync()
  const p=s<offset?start.at(s):route.at(s-offset)
  bar.value=s
  $('riverM').textContent=Math.floor(s)+' m'
  const {x,z,yaw}=p,a=yaw+turn,b=pitch-.115
  camera.position.set(x+.28*Math.sin(yaw),.549,z+.28*Math.cos(yaw))
  orbit.target.set(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)).add(camera.position)
  camera.lookAt(orbit.target)
  return {...p,speed:run?1:0}
 }
 return {enter,leave,advance,get on(){return on}}
}
