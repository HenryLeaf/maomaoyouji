import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {walkable,walker,clearsCats} from './roam.js'
import {homeward} from './homeward.js'
import {buildHouse,windowX} from './rooms.js'
import {quarters} from './neighbourhood.js'
import {teaWindow} from './repair.js'

// Exercise the model's actual walls, floor boards, banisters and steps with
// the two terraces underneath. Omit decorative shapes with no collision.
function model(){
 const shapes={box:new T.BoxGeometry(),round:new T.CylinderGeometry()}
 const rows={box:[],round:[]}
 const dummy=new T.Object3D()
 const put=(kind,x,n,h,w,l,d,c,yaw=0,pitch=0,roll=0)=>{
  dummy.position.set(x,h,-n)
  dummy.scale.set(w,l,d)
  dummy.rotation.set(pitch,yaw,roll,'YXZ')
  dummy.updateMatrix()
  rows[kind]?.push(dummy.matrix.clone())
 }
 const point=([x,n,h])=>new T.Vector3(x,h,-n)
 function beam(a,b,w){
  const u=point(a),v=point(b)
  dummy.position.lerpVectors(u,v,.5)
  dummy.scale.set(w,w,u.distanceTo(v))
  dummy.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),v.sub(u).normalize())
  dummy.updateMatrix()
  rows.box.push(dummy.matrix.clone())
 }
 const kit={put,beam,box:(...args)=>put('box',...args),
  post:(x,n,h,r,d)=>put('round',x,n,h+d/2,r,d,r),lamp(){},ball(){},ring(){}}
 kit.box(-21,25,3.9,10,.2,10)
 kit.box(-21,32,9.9,10,.2,4)
 const shutters=buildHouse(new T.Scene(),kit,quarters(kit))
 const meshes=Object.entries(rows).map(([key,list])=>{
  const mesh=new T.InstancedMesh(shapes[key],undefined,list.length)
  list.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
  return mesh
 })
 const floor=walkable([],meshes,shapes,(x,n)=>n>30?10:4,-6)
 return {floor,shutters}
}

test('both doors of the hillside home can be reached from each other on foot',()=>{
 const {floor,shutters}=model()
 const path=[[-19.47,23.91,4],[-19.47,25.965,4],[-18.04,25.965,4],
  [-18.04,29.443,7],[-19.37,29.443,7],[-19.37,25.96,10],[-20.75,25.96,10],
  [-20.75,27.61,10],[-20.27,27.61,10],[-20.27,32.37,10]]
 for(const stops of [path,[...path].reverse()]){
  const w=walker(floor,undefined,shutters.clear)
  const [u,v,h]=stops[0]
  assert.ok(w.place(u,-v,h))
  w.keys.add('KeyW')
  for(const [x,n,y] of stops.slice(1)){
   w.turn(Math.atan2(x-w.p.x,n+w.p.z),0)
   w.advance(Math.hypot(x-w.p.x,n+w.p.z)/2.35)
   assert.ok(Math.hypot(w.p.x-x,w.p.z+n,w.p.feet-y)<.01)
  }
 }
})

test('a shutter blocks the centre only when its leaves cover the opening',()=>{
 const {shutters}=model()
 assert.equal(shutters.clear(windowX,-25.78,10.24),false)
 shutters.state.open=true
 shutters.advance(.01,0,false,true)
 assert.equal(shutters.clear(windowX,-25.78,10.24),true)
 assert.equal(shutters.clear(windowX+2.58,-25.78,10.24),false)
 shutters.state.open=false
 shutters.advance(.8,3,true,false)
 assert.equal(shutters.clear(windowX,-25.78,10.24),false)
})

test('following stays on the treads, including reduced motion and portrait modes',()=>{
 const {floor}=model()
 for(const skip of [true,false]){
  const cat={root:new T.Group(),head:new T.Group(),stride(){}}
  const free=walker(floor)
  const path=homeward(floor,cat,free,()=>skip?.48:1.67)
  assert.ok(path)
  path.frame(false)
  for(let i=0;i<600&&!path.finished;i++){
   path.advance(.05,skip)
   const {x,z,feet,yaw,pitch}=free.p
   assert.ok(Number.isFinite(yaw+pitch))
   assert.notEqual(floor(x,z,feet),null)
  }
  assert.equal(path.finished,true)
  assert.equal(path.following,false)
  assert.ok(Math.abs(free.p.feet-10)<.01)
  assert.ok(Math.hypot(cat.root.position.x+23.94,cat.root.position.z+26.97)<.01)
  path.watchWindow(0)
  assert.ok(cat.root.rotation.y>2)
  path.watchWindow(1)
  assert.ok(cat.root.rotation.y<1)
 }
})

test('the tea shop sash jams once, can be repaired, then slides freely both ways',()=>{
 for(const instant of [false,true]){
  const w=teaWindow(new T.Scene(),{box(){}})
  const events=[]
  for(const expected of [.461,.461,.461,.461,1,0,1]){
   w.start(s=>events.push(s),instant)
   if(!instant)w.start(()=>assert.fail('double input'),false)
   for(let i=0;i<20;i++)w.advance(.05,instant)
   assert.ok(Math.abs(w.offset-expected)<1e-6)
   assert.equal(w.busy,false)
  }
  assert.deepEqual(events,['jam','pick','rub','rub','slide','close','slide'])
 }
})

test('walk round a sleeping cat and escape if a moving cat approaches',()=>{
 const cats=[{root:new T.Group(),sleep:true}]
 const clear=(...args)=>clearsCats(cats,false,...args)
 const w=walker(()=>0,undefined,clear)
 w.place(0,1,0,0);w.keys.add('KeyW');w.advance(1)
 assert.ok(w.p.z>=.44&&w.p.z<.47)
 cats[0].root.position.z=w.p.z-.1
 w.keys.clear();w.keys.add('KeyS');w.advance(.25)
 assert.ok(w.p.z>1)
})

test('南窗修好后重访，开合状态还在；未修完和禁存时不假记',()=>{
 const data=new Map(), store=()=>({setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)})
 const make=(s=store)=>teaWindow(new T.Scene(),{box(){}},s)
 const w=make(),step=x=>x.start(()=>{},true)
 for(let i=0;i<4;i++)step(w)
 assert.equal(make().label,'试推南窗')
 step(w)
 const back=make()
 assert.equal(back.offset,1)
 step(back)
 assert.equal(make().label,'推开南窗')
 const denied=make(()=>{throw Error('blocked')})
 for(let i=0;i<5;i++)step(denied)
 assert.equal(denied.offset,1)
})
