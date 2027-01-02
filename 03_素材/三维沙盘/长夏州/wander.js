import {destinations,footpaths} from './footpath.js'
import {syncView} from '../共同营造/视向.mjs'
import {passable} from './map.js'

// 只替第一次到埠头的猫带路，沿脚下的路走。转头、手动移动、换景随时交还方向。
export function wander(eye,orbit,floor,changed){
 const route=footpaths(floor)
 const row=document.createElement('div')
 row.id='trail';row.hidden=true;row.dataset.keepWalk=''
 const goal=document.createElement('select'),button=document.createElement('button'),tip=document.getElementById('nearby')
 goal.ariaLabel='步行目的地'
 destinations.forEach(([name],i)=>goal.add(new Option(name,i)))
 row.append(goal,button,tip);document.body.append(row)
 let points=[],walking=false,frame,last,dir,arrived=false,home
 const dest=()=>destinations[goal.selectedIndex]
 const dist=([x,z])=>Math.hypot(eye.x-x,eye.z-z)
 function refresh(){
  if(row.hidden||frame)return
  home=dest()
  points=route(eye.x,eye.z,home)
  while(points.length>1&&dist(points[0])<.08&&passable(floor,eye.x,eye.z,...points[1]))points.shift()
  arrived=!!points.length&&dist(home.slice(1,3))<.105
  button.disabled=!points.length
  button.textContent=arrived?'看一眼':'跟着走'
 }
 function cancel(){
  cancelAnimationFrame(frame);frame=null;last=null
  refresh()
  if(walking&&!row.hidden)changed(false)
 }
 function tick(now){
  if(!walking||document.hidden)return cancel()
  const aim=points[0],d=dist(aim),dt=Math.min(.37,(now-(last??now))*.001),stride=Math.min(.42,dt*1.22,d)
  last=now
  const end=arrived||d<.001&&points.length===1
  const dx=(end?home[3]:aim[0])-eye.x,dz=(end?home[5]:aim[1])-eye.z
  const theta=Math.atan2(dx,dz),angle=Math.atan2(Math.sin(theta-dir),Math.cos(theta-dir))
  const turn=Math.min(.66,3.4*dt)
  dir+=Math.min(turn,Math.max(-turn,angle))
  if(!end&&(d<=.001||Math.abs(angle)<.55)){
   if(d<=.001)points.shift()
   else{
    const x=eye.x+stride*dx/d,z=eye.z+stride*dz/d
    if(!passable(floor,eye.x,eye.z,x,z))return cancel()
    eye.set(x,floor(x,z)+.32,z)
   }
  }
  const slope=end?(home[4]-eye.y)/Math.max(.2,Math.hypot(dx,dz)):-.105
  orbit.target.set(eye.x+Math.sin(dir),eye.y+slope,eye.z+Math.cos(dir))
  syncView(orbit);changed()
  if(end&&Math.abs(angle)<.02)return cancel()
  frame=requestAnimationFrame(tick)
 }
 button.onclick=()=>{
  if(frame)return cancel()
  refresh()
  if(!points.length)return
  dir=Math.atan2(orbit.target.x-eye.x,orbit.target.z-eye.z)
  button.textContent='停步'
  frame=requestAnimationFrame(tick)
 }
 goal.onchange=()=>{cancel();changed(false)}
 document.getElementById('turn').addEventListener('click',cancel,true)
 window.addEventListener('keydown',e=>{if(frame&&/^(Key[WASDQEG]|Escape|Space)$/.test(e.code))cancel()},true)
 window.addEventListener('pointerdown',e=>{if(frame&&e.target!==button)cancel()},true)
 window.addEventListener('blur',cancel)
 return {mode(on){walking=on;row.hidden=true;cancel();home=null},locate(axis){
  const {x,z}=eye
  row.hidden=!walking||x< -51||x> -23||z< -18||z>4
  if(row.hidden){
   if(tip.parentElement===row)document.getElementById("steps").append(tip)
   return false
  }
  if(tip.parentElement!==row)row.append(tip)
  if(!frame&&(!home||x!==row.x||z!==row.z)){refresh();row.x=x;row.z=z}
  const p=points[0]
  if(!p){tip.classList.remove('bearing');tip.textContent='往石路靠';return true}
  const dx=p[0]-x,dz=p[1]-z
  const b=Math.atan2(dx*axis[0]+dz*axis[2],-dx*axis[8]-dz*axis[10])
  const remaining=points.reduce((sum,[u,v],j)=>j?sum+Math.hypot(u-points[j-1][0],v-points[j-1][1]):sum,dist(p))
  tip.classList.toggle('bearing',remaining>=.105)
  tip.style.setProperty('--dir',b+'rad')
  tip.textContent=remaining<.105?(frame?'转身中':'到了'):remaining.toFixed(1)+' m'
  return true
 }}
}
