import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {createFlight} from './flight.js'
import {height,surface,passable,deck,spans,bank} from './map.js'
import {villages} from './villages.js'
import {summer} from './grove.js'
import {stops} from './stops.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {orbitView,syncView,turnEye,eyeDelta} from '../共同营造/视向.mjs'
function setup(yaw=0,pitch=0,height=55,dist=10){
 const cam=new PerspectiveCamera()
 cam.position.y=height
 cam.rotation.set(pitch,yaw,0,'YXZ')
 const target=cam.position.clone().addScaledVector(cam.getWorldDirection(new Vector3()),dist)
 const pilot=createFlight(cam,{target,update:()=>cam.lookAt(target)},()=>0)
 function step(codes,dt=.05){
  const from=cam.position.clone()
  pilot.move(new Set(codes.split(' ')),dt)
  return cam.position.clone().sub(from)
 }
 return {cam,target,step}
}
for(const [yaw,pitch] of [[0,0],[Math.PI/2,0],[Math.PI,-.65],[-2.1,1.08],[.3,-1.55]]){
 test('camera forward and strafe '+[yaw,pitch],()=>{
  const {cam,step}=setup(yaw,pitch)
  const f=cam.getWorldDirection(new Vector3()),r=new Vector3(1,0,0).applyQuaternion(cam.quaternion)
  for(const [key,d] of [['KeyW',f],['KeyS',f.clone().negate()],['KeyD',r],['KeyA',r.clone().negate()]]){
   assert(step(key).normalize().distanceTo(d)<1e-8)
   assert(cam.getWorldDirection(new Vector3()).distanceTo(f)<1e-8)
  }
 })
}
test('no diagonal boost, shift boost, cancellation, vertical and frame cap',()=>{
 const {step}=setup()
 const d=step('KeyW').length()
 assert(Math.abs(step('KeyD KeyW').length()-d)<1e-8)
 assert.equal(step('KeyW KeyS').length(),0)
 assert.equal(step('KeyA KeyD').length(),0)
 assert(Math.abs(step('KeyA ShiftLeft').length()-3*d)<1e-8)
 assert(step('KeyQ').y<0&&step('KeyE').y>0)
 assert(step('KeyW',100).length()<=2*d+1e-8)
})
test('steep descent slows near ground and preserves aim',()=>{
 const {cam,step}=setup(0,-1.4,9,255),f=cam.getWorldDirection(new Vector3())
 for(let i=0;i<20;i++)step('KeyW ShiftLeft',.1)
 assert(Math.abs(cam.position.y-.247)<.002)
 assert(cam.getWorldDirection(new Vector3()).distanceTo(f)<1e-8)
 assert(step('KeyA').length()<.16)
})


const shape={box(){},ball(){},put(){},beam(){}}
villages(shape,()=>{})
summer(shape,()=>({userData:{}}))

test('莲窗和纸坊都能顺着自己的后门出去，再回到窗下',()=>{
 for(const [x,z,dx,dz] of [[17.68,30,-1,0],[24,-39.77,0,-1]]){
  const cam=new PerspectiveCamera(),target=new Vector3(x+dx,1,z+dz)
  cam.position.set(x,surface(x,z)+.32,z)
  target.y=cam.position.y
  cam.lookAt(target)
  const flight=createFlight(cam,{target,update:()=>cam.lookAt(target)},height,()=>[122,99,204,122],1,surface,passable)
  flight.walk(true)
  for(const key of ['KeyW','KeyS']){
   for(let i=0;i<41;i++)flight.move(new Set([key]),.05)
   const d=key==='KeyW'?41*.05*1.21:0
   assert(Math.hypot(cam.position.x-x-dx*d,cam.position.z-z-dz*d)<.002)
  }
 }
})

test('风物录各处都能找到近岸，四回家能从桥上接到西埂',()=>{
 for(const [name,,[x,y,z]] of stops){
  const feet=surface(x,z)
  let found=Number.isFinite(feet)
  for(let r=.12;r<=12&&!found;r+=.12)for(let j=0;j<44;j++){
   if(Number.isFinite(surface(x+r*Math.cos(j*.143),z+r*Math.sin(j*.143)))){found=true;break}
  }
  assert(found,name)
 }
 for(const z of spans){
  assert(deck(50.15,z)>bank)
  assert(passable(surface,49.1,z,48.95,z))
 }
})


function cameraRig(y){
 const camera=new PerspectiveCamera(54,1.5,.02,1000)
 const orbit=new OrbitControls(camera)
 orbit.domElement={style:{},clientHeight:720}
 camera.position.set(0,y,4)
 orbitView(orbit)
 syncView(orbit)
 return {orbit,camera}
}

test('OrbitControls · 松手后继续绕原目标，换景立即消除转动和平移余量',t=>{
 const frames=new Map()
 let seq=0
 for(const [key,fn] of Object.entries({
  requestAnimationFrame:fn=>{frames.set(++seq,fn);return seq},
  cancelAnimationFrame:i=>frames.delete(i)
 })){
  const original=globalThis[key]
  globalThis[key]=fn
  t.after(()=>{if(original===undefined)delete globalThis[key];else globalThis[key]=original})
 }
 const {orbit:o,camera:c}=cameraRig(2)
 const radius=o.getDistance(),target=o.target.clone()
 assert.equal(o.rotateSpeed,1)
 assert.equal(o.screenSpacePanning,false)
 assert.equal(o.dampingFactor,.05)
 assert.equal(o.enableDamping,true)
 o.dispatchEvent({type:'start'})
 assert.equal(o.maxPolarAngle,Math.PI/2)
 o._rotateStart.set(0,0)
 o._handleMouseMoveRotate({clientX:48,clientY:42})
 o.dispatchEvent({type:'end'})
 const atRelease=c.position.clone()
 assert.equal(frames.size,1)
 for(const [id,fn] of [...frames]){frames.delete(id);fn(performance.now()+16)}
 assert(c.position.x<atRelease.x&&c.position.y>atRelease.y)
 assert(o.target.distanceTo(target)<1e-8&&Math.abs(o.getDistance()-radius)<1e-8)
 o.dispatchEvent({type:'start'})
 o._panStart.set(0,0)
 o._handleMouseMovePan({clientX:22,clientY:35})
 o.dispatchEvent({type:'end'})
 assert(o.target.distanceTo(target)>.001&&Math.abs(o.target.y)<1e-9)
 const newEye=new Vector3(13,12,-8),newTarget=new Vector3(2,2,2)
 c.position.copy(newEye);o.target.copy(newTarget);syncView(o)
 assert.equal(frames.size,0)
 o.update()
 assert(c.position.distanceTo(newEye)<1e-9&&o.target.distanceTo(newTarget)<1e-9)
})

test('抬头超过旧限位仍守住眼点，触顶后反拖立刻生效',()=>{
 const {orbit:o,camera:c}=cameraRig(.32)
 o.maxPolarAngle=.55*Math.PI
 const eye=c.position.clone()
 turnEye(o,0,-320)
 assert(o.getPolarAngle()>Math.PI*.60)
 turnEye(o,0,-2000)
 const extreme=o.getPolarAngle()
 turnEye(o,10,10)
 assert(o.getPolarAngle()<extreme&&c.position.distanceTo(eye)<1e-8)
 assert(c.getWorldDirection(new Vector3()).x>0)
 assert.deepEqual(eyeDelta(60,-36,c,{clientHeight:720}),eyeDelta(30,-18,c,{clientHeight:360}))
})

test('预设机位本来就在仰望，不能把初始角度当成仰角上限',()=>{
 const {orbit:o}=cameraRig(-1)
 o.dispatchEvent({type:'start'})
 assert(o.maxPolarAngle>o.getPolarAngle())
 o.dispatchEvent({type:'end'})
})
