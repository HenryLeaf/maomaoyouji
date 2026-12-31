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
