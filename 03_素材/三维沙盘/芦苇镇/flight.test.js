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

test('The western markets and the province overview are inside the expanded flight box',()=>{
 const cam=new PerspectiveCamera(),target=new Vector3(-937,110,528)
 cam.position.set(-937,110,522)
 cam.lookAt(target)
 const flight=createFlight(cam,{target,update(){}},()=>0,()=>[1080,689,1910])
 flight.move(new Set(['KeyW']),.1)
 assert.equal(cam.position.x,-937)
 assert(cam.position.z>522)
 cam.position.set(-342,1280,372)
 flight.reset()
 flight.move(new Set(['KeyE']),.1)
 assert(cam.position.y>1280)
})
