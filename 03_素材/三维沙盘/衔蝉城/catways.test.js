import test from 'node:test'
import assert from 'node:assert/strict'
import {Object3D,Vector3} from 'three'
import {ways,jumpArc,nearestStep} from './catways.js'
import {neighbours} from './day.js'

const paths=ways(2.8)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)

test('each landing selects its own path, including both exits',()=>{
 for(const path of paths)for(const [index,[x,y,h]] of path.entries()){
  const step=nearestStep(paths,x,y,h)
  assert.equal(step.path,path)
  assert.equal(step.index,index)
  assert.equal(nearestStep(paths,x,y,h+9),undefined)
 }
 assert.equal(nearestStep(paths,0,0,0),undefined)
})

test('each hop lands exactly, clears both ends and retraces the same arc',()=>{
 for(const path of paths)for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j],arc=jumpArc(a,b),back=jumpArc(b,a)
  const d=arc.duration
  close(back.duration,d)
  for(let k=0;k<3;k++){
   close(arc.at(-.1)[k],a[k])
   close(arc.at(d+.1)[k],b[k])
  }
  let peak=-Infinity
  for(let i=0;i<=32;i++){
   const t=i*d/32,p=arc.at(t),q=back.at(d-t)
   for(let k=0;k<3;k++)close(p[k],q[k])
   peak=Math.max(peak,p[2])
  }
  assert.ok(peak>Math.max(a[2],b[2])+.36)
 }
})

function street(){
 const cats=['stall','sleeper','young','old'].map(role=>({
  root:new Object3D(),head:new Object3D(),lids:new Object3D(),role,
  sleep:role==='sleeper',stride(d,s){this.walking=s}
 }))
 return {day:neighbours(cats,paths),...Object.fromEntries(cats.map(c=>[c.role,c]))}
}

test('the same cats move between stall, upper door and shade, even with reduced motion',()=>{
 const {day,stall,sleeper,young,old}=street()
 day.settle(0,false)
 const shop=stall.root.position.clone(),kitten=young.root.position.clone()
 const nap=sleeper.root.position.clone(),end=old.root.position.clone()
 day.settle(0,true)
 assert.ok(nap.distanceTo(sleeper.root.position)>1)
 assert.ok(end.distanceTo(old.root.position)>1)
 day.settle(2,false)
 close(stall.root.position.y,10)
 close(young.root.position.y,4)
 day.settle(3,false)
 close(young.root.position.y,10)
 day.settle(0,false)
 assert.equal(day.watch(new Vector3(),21,0,true),false)
 assert.deepEqual(stall.root.position,shop)
 assert.deepEqual(young.root.position,kitten)
 assert.deepEqual(sleeper.root.position,nap)
})

test('kitten turns at the counters, sleepers keep resting and neighbours return a glance',()=>{
 const {day,stall,sleeper,young}=street()
 day.settle(0,false)
 const eye=stall.root.position.clone().add(new Vector3(.91,.64,1.16))
 assert.ok(day.watch(eye,1.75,0,false))
 assert.ok(stall.head.rotation.y>.25)
 assert.ok(stall.lids.scale.y<.15)
 day.watch(sleeper.root.position,4,0,false)
 close(sleeper.head.rotation.y,0)
 const x=young.root.position.x
 day.watch(eye,16.3,0,false)
 assert.equal(young.walking,0)
 day.watch(eye,36,0,false)
 assert.ok(young.root.position.x<x)
 day.watch(eye,4,0,false)
 close(young.root.position.x,x)
 assert.equal(young.walking,1)
 assert.equal(day.watch(new Vector3(900,900,900),4,0,false),false)
})
