import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {walker,walkable} from './roam.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b)
const shapes={box:new T.BoxGeometry(),round:new T.CylinderGeometry()}
function boxes(rows){
 const mesh=new T.InstancedMesh(shapes.box,new T.MeshBasicMaterial(),rows.length)
 for(const [i,[x,y,z,w,h,d,tilt=0]] of rows.entries()){
  const m=new T.Matrix4().makeRotationX(tilt)
  m.scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
  mesh.setMatrixAt(i,m)
 }
 return mesh
}

test('WASD relative to view, constant diagonal speed and no drift after release',()=>{
 const {p,place,advance,keys,turn}=walker(()=>0)
 assert.ok(place(0,0,0,Math.PI/2))
 keys.add('KeyW')
 advance(1)
 close(p.x,2.35);close(p.z,0)
 keys.add('KeyS');advance(1);close(p.x,2.35)
 keys.clear();keys.add('KeyA');advance(1);close(p.z,-2.35)
 keys.clear();keys.add('KeyD');advance(1);close(p.z,0)
 keys.clear();keys.add('KeyS');advance(1);close(p.x,0)
 keys.clear();keys.add('KeyD');keys.add('KeyW');keys.add('ShiftRight')
 turn(0,Math.PI)
 for(let i=0;i<50;i++)advance(.02)
 close(Math.hypot(p.x,p.z),6)
 assert.ok(p.x>0&&p.z<0&&p.pitch<Math.PI/2)
 keys.clear()
 assert.equal(advance(.1),false)
 close(Math.hypot(p.x,p.z),6)
})

test('walk up narrow treads and back without hitting the following riser',()=>{
 const steps=Array.from({length:8},(_,i)=>[0,-.41+i*.18,-.18*i,2,.82,.18])
 const ground=walkable([],[boxes(steps)],shapes,()=>-Infinity,-6)
 const {p,place,keys,advance}=walker(ground)
 assert.ok(place(0,0,0,0))
 keys.add('KeyW');advance(1)
 close(p.feet,1.26)
 assert.ok(p.z< -1.25&&p.z> -1.37)
 keys.clear();keys.add('KeyS');advance(1)
 close(p.feet,0)
 assert.ok(Math.abs(p.z)<.11)
})

test('a thin wall stops a sprint and allows sliding, water has no footing',()=>{
 const ground=walkable([],[boxes([[0,1,-1,10,2,.06]])],shapes,(x,z)=>x<3?0:-Infinity,-6)
 const {p,place,advance,keys}=walker(ground)
 place(0,0,0,0)
 keys.add('KeyW');keys.add('KeyD');keys.add('ShiftLeft')
 advance(1)
 assert.ok(p.z> -1&&p.z<-.75&&p.x>2.9&&p.x<3)
 assert.equal(ground(4,0,0),null)
})

test('tilted boards and triangles use local heights, even across a cell boundary',()=>{
 const bridge=boxes([[0,.2,0,2,.1,5,.1]])
 const ground=walkable([],[bridge],shapes,()=>-Infinity,-6)
 close(ground(0,-2,.45),.2+.05/Math.cos(.1)+2*Math.tan(.1))
 const surface=new T.BufferGeometry().setFromPoints([
  new T.Vector3(-6,0,0),new T.Vector3(6,2,0),new T.Vector3(0,1,6)
 ])
 const meshGround=walkable([{geometry:surface}],[],shapes,()=>-Infinity,-6)
 close(meshGround(-4.5,.1,.25),.25)
 close(meshGround(4.5,.1,1.75),1.75)
 assert.equal(meshGround(4.5,3,1.75),null)
})

test('on foot, held keys follow the actual camera after a turn, independent of pitch',()=>{
 const camera=new T.PerspectiveCamera()
 const {p,place,advance,keys}=walker(()=>0,camera)
 place(0,0,0)
 const forward=new T.Vector3(),right=new T.Vector3()
 for(const [code,along,across] of [['KeyW',1,0],['KeyS',-1,0],['KeyA',0,-1],['KeyD',0,1]]){
  keys.clear();keys.add(code)
  for(const [x,y,z] of [[0,0,-1],[1,0,0],[0,1,1],[-2,-3,1],[1,20,-3]]){
   camera.lookAt(x,y,z)
   camera.getWorldDirection(forward).setY(0).normalize()
   right.setFromMatrixColumn(camera.matrixWorld,0)
   const start={x:p.x,z:p.z}
   advance(.1)
   const delta=new T.Vector3(p.x-start.x,0,p.z-start.z)
   close(delta.dot(forward),along*.235)
   close(delta.dot(right),across*.235)
   close(p.feet,0)
  }
 }
})

test('flight follows the image centre in 3D, including straight up and straight down',()=>{
 const camera=new T.PerspectiveCamera()
 const {p,fly,advance,keys}=walker(()=>0,camera)
 camera.position.set(12,160,-200)
 fly()
 const position=()=>new T.Vector3(p.x,p.feet+.64,p.z)
 close(position().distanceTo(camera.position),0)
 for(const [code,axis,sign] of [['KeyW',2,-1],['KeyS',2,1],['KeyD',0,1],['KeyA',0,-1]]){
  keys.clear();keys.add(code)
  for(const pitch of [-Math.PI/2,-.7,.3,Math.PI/2]){
   camera.rotation.set(pitch,-1.2,0,'YXZ')
   camera.updateMatrixWorld()
   const direction=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,axis).multiplyScalar(sign)
   const before=position()
   advance(.05)
   close(position().sub(before).normalize().dot(direction),1)
  }
 }
})

test('descending slows near a quay and stops above the boards, then S reverses',()=>{
 const camera=new T.PerspectiveCamera()
 const ground=walkable([],[boxes([[0,-.05,0,4,.1,4]])],shapes,()=>-Infinity,-6)
 const {p,fly,advance,keys}=walker(ground,camera)
 camera.position.set(0,80,0)
 camera.rotation.set(-Math.PI/2,0,0)
 fly();keys.add('KeyW')
 let last=Infinity
 for(let i=0;i<175;i++){
  const before=p.feet
  advance(.05)
  assert.ok(before-p.feet<=last+1e-6&&p.feet>=0)
  last=before-p.feet
 }
 close(p.feet,0)
 keys.clear();keys.add('KeyS');advance(.05)
 assert.ok(p.feet>0)
})

test('keyboard turning takes effect before forward motion in the same frame',()=>{
 const camera=new T.PerspectiveCamera()
 const {p,place,advance,keys}=walker(()=>0,camera)
 place(0,0,0)
 keys.add('KeyW');keys.add('ArrowLeft')
 for(let i=0;i<30;i++){
  const {x,z}=p
  advance(.05)
  const delta=new T.Vector3(p.x-x,0,p.z-z).normalize()
  close(delta.dot(camera.getWorldDirection(new T.Vector3())),1)
 }
 assert.ok(p.x<0)
})

test('starting flight from a distant orbit does not snap back to the city boundary',()=>{
 const camera=new T.PerspectiveCamera()
 camera.position.set(1100,70,950)
 const {p,fly,advance,keys}=walker(()=>0,camera)
 fly()
 keys.add('KeyW')
 advance(.05)
 close(p.x,1100);assert.ok(p.z<950&&p.z>930)
})

test('a rotated roof follows its raised ridge and leaves the street below clear',()=>{
 const roof=new T.BufferGeometry()
 roof.setAttribute('position',new T.Float32BufferAttribute([-1,0,1,1,0,1,0,1,0],3))
 const mesh=new T.InstancedMesh(roof,undefined,1)
 const matrix=new T.Matrix4().makeRotationY(Math.PI/2)
 matrix.scale(new T.Vector3(3,2,4)).setPosition(4,2,8)
 mesh.setMatrixAt(0,matrix)
 const floor=walkable([],[mesh],{...shapes,roof},()=>0,-6)
 close(floor(6,8,0),0)
 close(floor(6,8,3),3)
 close(floor(5,8,3.5),3.5)
 assert.equal(floor(6,8,2.5,true),null)
 close(floor(6,8,3.2,true),3)
 close(floor(4,10,0),0)
})
