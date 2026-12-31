import assert from 'node:assert/strict'
import {Box3,Matrix4,Vector3} from 'three'
import {H,size,eye,ground,tread,views,stairN,floor,passage,length,stairEnd,pier} from './atlas.js'

const close=(v,w)=>assert.ok(Math.abs(v-w)<1e-6,`${v} ≠ ${w}`)
const range=(v,a,b)=>assert.ok(v>=a-1e-6&&v<=b+1e-6,`${v} 超出 ${a}–${b}`)
close(H,.26);close(eye,.32)
range(size.kitten,.6,.75)
const {door,window,step,board}=size
range(door[0]/H,1.4,1.6);range(door[1]/H,2,2.2)
range(window[0]/H,.9,1.2);range(window[1]/H,.9,1.05)
range(size.sill/H,.45,.55)
range(step[0]/H,.35,.45);range(step[1]/H,.12,.15)
range(board[1]/H,.45,.55);close(board[0],1.6*H);close(board[2],.8*H)
assert.deepEqual(size.ferry,[3.6,1.15,.45,.18])
assert.deepEqual(size.skiff,[2,.62,.28,.08])
range(floor-stairN*step[1],-step[1],0)
close(tread(stairEnd,2),floor-stairN*step[1])
assert.equal(new Set(views.map(v=>v[0])).size,16)
for(const [title,,,from,to,fov,pin,time=0] of views){
 assert.ok([...from,...to,...(pin||[]),fov].every(Number.isFinite),title)
 assert.ok(from[1]>Math.max(0,ground(from[0],from[2])),title)
 range(fov,30,85);range(time,0,2)
}
for(const [i,y] of [[2,.431],[5,floor],[6,floor+.128],[7,floor],[8,floor],[10,tread(-13.4,2)],[11,tread(-16.63,2)],[12,ground(42,0)+.25]]){
 close(views[i][3][1]-y,eye)
}
// Canvas is only used for leaf and grass textures. Assemble the real 3D meshes
// without a GPU so navigation and resting heights can be checked in Node.
const noop=()=>{}
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const {scene,finish,season}=await import('./parts.js')
const {land}=await import('./land.js')
const {buildTown}=await import('./town.js')
const {life,animals}=await import('./life.js')
land();buildTown();life();finish();scene.updateMatrixWorld()
const canopies=t=>{
 season(t)
 return scene.children.filter(m=>m.name==='leaf').reduce((n,m)=>n+m.count,0)
}
const summer=canopies(0),fall=canopies(2)
assert.ok(fall<summer*.4&&fall>0)
assert.equal(canopies(1),summer)
const obstacles=[],tmp=new Matrix4(),box=new Box3()
for(const m of scene.children){
 if(!['block','limb','post','pebble'].includes(m.name))continue
 m.geometry.computeBoundingBox()
 for(let j=0;j<m.count;j++){
  m.getMatrixAt(j,tmp)
  box.copy(m.geometry.boundingBox).applyMatrix4(tmp)
  if(box.max.y-box.min.y<.11||box.min.y>2.3)continue
  obstacles.push({box:box.clone(),type:m.name,inverse:tmp.clone().invert(),bounds:m.geometry.boundingBox})
 }
}
const testPoint=new Vector3(),local=new Vector3()
const collisions=new Set()
for(let d=0;d<=length;d+=.06){
 const {from:[x,y,z],to,section}=passage(d)
 close(y-tread(x,z),eye)
 assert.ok(y>Math.max(0,ground(x,z)),section)
 assert.ok(Math.hypot(to[0]-x,to[2]-z)>.4,section)
 for(const o of obstacles){
  testPoint.set(x,y,z)
  if(!o.box.containsPoint(testPoint))continue
  if(o.bounds.containsPoint(local.copy(testPoint).applyMatrix4(o.inverse))){
   const c=o.box.getCenter(new Vector3())
   collisions.add(section+' '+o.type+' '+c.toArray().map(x=>x.toFixed(2)))
  }
 }
}
assert.deepEqual([...collisions],[],'猫眼路线碰到障碍 '+[...collisions].join('、'))
const adult=animals.find(a=>a.up),kitten=animals.find(a=>a.root.scale.x<.6)
assert.ok(adult&&kitten)
const top=(cat,mesh)=>new Box3().setFromObject(mesh,true).max.y-cat.root.position.y
close(kitten.root.scale.y/adult.root.scale.y,size.kitten)
range(top(adult,adult.body)/H,.99,1.01)
range(top(adult,adult.head)/H,1.30,1.36)
assert.ok(pier>30&&ground(4,pier+1.29)<-size.ferry[3])
console.log(`通过 · ${views.length} 景、${animals.length} 只猫、三季树冠、器物比例、${stairN} 级石阶及 ${length.toFixed(1)} 米试走路线`)
