import {syncView} from './视向.mjs'
// The camera and its orbit pivot translate together. Pitch belongs to W/S;
// Q/E always move along world up, even while looking almost straight down.
export const flightKeys=['KeyW','KeyS','KeyA','KeyD','KeyE','KeyQ']
export function createFlight(camera,orbit,floor,bounds=()=>[445,330,655],metre=1,surface=null,passable=null){
 const vec=camera.position.clone(),offset=camera.position.clone(),eye=camera.position
 let walking=false,reach=0,previous=0
 function reset(){reach=previous=0}
 function move(keys,seconds){
  const pressed=k=>Number(keys.has(k))
  const f=pressed('KeyW')-pressed('KeyS')
  const r=pressed('KeyD')-pressed('KeyA')
  const u=pressed('KeyE')-pressed('KeyQ')
  if(!(f||r||u)||!(seconds>0))return false
  vec.set(r,0,-f).applyQuaternion(camera.quaternion)
  vec.y=walking?0:vec.y+u
  if(vec.lengthSq()<1e-10)return false
  offset.subVectors(orbit.target,eye)
  const distance=offset.length()
  if(!reach||Math.abs(previous-distance)>1e-5)reach=distance
  const speed=walking?(keys.has("ShiftLeft")?3.16:1.21)/metre:Math.max(2.8,Math.min(140,distance*.48))*(keys.has('ShiftLeft')||keys.has('ShiftRight')?3:1)
  const stride=Math.min(seconds,.1)*speed
  const steps=Math.ceil(stride/.45)
  vec.setLength(stride/steps)
  const [west,bank,sky,east=445]=bounds()
  for(let i=0;i<steps;i++){
   if(walking&&surface&&!passable(surface,eye.x,eye.z,eye.x+vec.x,eye.z+vec.z))break
   eye.add(vec)
   eye.x=Math.max(-west,Math.min(east,eye.x))
   eye.z=Math.max(-bank,Math.min(bank,eye.z))
   eye.y=walking?(surface||floor)(eye.x,eye.z)+.32/metre:Math.max(floor(eye.x,eye.z)+.247/metre,Math.min(sky,eye.y))
  }
  // A large aerial orbit must not send the next mouse drag through town.
  const height=eye.y-floor(eye.x,eye.z)
  previous=Math.min(reach,Math.max(5,3.6*height))
  orbit.target.copy(eye).add(offset.setLength(previous))
  syncView(orbit)
  return true
 }
 return {move,reset,walk(on){walking=on;reset()}}
}

export function bindFlight(flight,draw,rest){
 const keys=new Set()
 let raf=0,last=0
 const active=()=>flightKeys.some(k=>keys.has(k))
 function tick(now){
  if(!active())return
  const dt=(now-last)*.001
  last=now
  if(flight.move(keys,dt))draw()
  raf=requestAnimationFrame(tick)
 }
 function stop(){
  if(!raf)return
  cancelAnimationFrame(raf)
  raf=0
  rest()
 }
 function clear(){
  keys.clear()
  stop()
 }
 function reset(){clear();flight.reset()}
 window.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||
     e.target?.matches?.('input,textarea,select,[contenteditable="true"]'))return
  if(e.code==='ShiftLeft'||e.code==='ShiftRight'){keys.add(e.code);return}
  if(!flightKeys.includes(e.code))return
  e.preventDefault()
  if(e.repeat)return
  keys.add(e.code)
  if(!raf){
   last=performance.now()
   raf=requestAnimationFrame(tick)
  }
 })
 window.addEventListener('keyup',e=>{
  if(!keys.delete(e.code))return
  // Very short taps and slower software renderers still get one small step.
  if(raf&&flightKeys.includes(e.code)){
   keys.add(e.code)
   const now=performance.now()
   if(flight.move(keys,(now-last)*.001))draw()
   last=now
   keys.delete(e.code)
  }
  if(!active())stop()
 })
 window.addEventListener('blur',clear)
 window.addEventListener('pagehide',clear)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()})
 return {reset,active}
}
