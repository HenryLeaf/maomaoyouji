import {syncView} from '../../../../../共同营造/视向.mjs'
import {Vector3} from 'three'

const floor=.12

// OrbitControls must translate both ends of the sight line. On the walking
// route the camera is independent, and its yaw and pitch come from dragging.
export function viewMotion(controls,runner,changed,walkFloor){
 // An orbit around a distant target can otherwise dip below the river,
 // leaving the next keypress to correct the entire height difference.
 controls.addEventListener('change',()=>{
  const cam=controls.object
  if(cam.isPerspectiveCamera&&cam.position.y<floor){
   cam.position.y=floor
   cam.lookAt(controls.target)
  }
 })
 const held=new Set(),delta=new Vector3()
 let last=0,elapsed=0,fast=false
 const key=e=>/^Key[WASDQE]$/.test(e.code)?e.code[3].toLowerCase():e.key.toLowerCase()
 const axis=(plus,minus)=>Number(held.has(plus))-Number(held.has(minus))
 function clear(){
  held.clear()
  fast=false
 }
 function tick(now,release=false){
  if(!held.size)return
  if(runner.state.active&&!runner.state.free)return clear()
  const cam=controls.object
  const right=axis('d','a'),forward=axis('w','s')
  let dt=Math.min(.12,Math.max(0,(now-last)*.001))
  last=Math.max(now,last)
  // Give taps shorter than one frame a small, consistent step.
  if(release)dt=Math.max(dt,.035-elapsed)
  elapsed+=dt
  if(!dt)return
  let speed=3.6
  if(cam.isOrthographicCamera){
   // Use the screen's right axis even in a vertical overhead view.
   delta.set(1,0,0).applyQuaternion(cam.quaternion)
   delta.set(delta.x*right+delta.z*forward,0,delta.z*right-delta.x*forward)
   speed=(cam.top-cam.bottom)*.32/cam.zoom
  }else{
   delta.set(right,0,-forward).applyQuaternion(cam.quaternion)
   delta.y+=axis('e','q')
  }
  delta.clampLength(0,1).multiplyScalar(dt*speed*(fast?4:1))
  if(cam.isPerspectiveCamera)delta.y=Math.max(Math.min(0,floor-cam.position.y),delta.y)
  const y=walkFloor?.(cam.position.x+delta.x,cam.position.z+delta.z)
  if(cam.isPerspectiveCamera&&Number.isFinite(y))delta.y=y+.32-cam.position.y
  if(!delta.lengthSq())return
  cam.position.add(delta)
  if(!runner.state.active){
   controls.target.add(delta)
   syncView(controls)
  }
  changed()
 }
 function down(e,now){
  const k=key(e)
  if(e.key==='Shift'){fast=true;return false}
  if(!/^[wasdqe]$/.test(k)||controls.object.isOrthographicCamera&&'qe'.includes(k))return false
  if(e.repeat||held.has(k))return true
  if(runner.state.active)runner.manual()
  if(!held.size){last=now;elapsed=0}
  held.add(k)
  fast=e.shiftKey
  return true
 }
 function up(e,now){
  if(e.key==='Shift')fast=false
  const k=key(e)
  if(!held.has(k))return
  tick(now,true)
  held.delete(k)
 }
 return {down,up,clear,tick,get active(){return held.size>0}}
}
