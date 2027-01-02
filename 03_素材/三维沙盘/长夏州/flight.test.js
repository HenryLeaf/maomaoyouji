import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {createFlight} from './flight.js'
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

import {height,surface,passable,deck,spans,bank} from './map.js'
import {villages} from './villages.js'
import {summer} from './grove.js'
import {stops} from './stops.js'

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
