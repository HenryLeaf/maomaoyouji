import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {neighbourhood} from './cats.js'

test('旧渡隔岸看一眼，盛夏不总回应。灯棚记得刚才的灯，暂停和离镜分开。',t=>{
 let ms=0
 t.mock.method(performance,'now',()=>ms)
 const cats=['aboard','ashore','lamp','underLamp'].map(habit=>({
  habit,head:new T.Group(),tail:new T.Group(),root:new T.Group(),look:0,tilt:0
 }))
 const life=neighbourhood(cats,()=>{})
 const pose=(time,leaf,d=1)=>{
  life.draw(new T.Vector3(d,0,0),time,leaf,false)
  return cats.map(a=>[a.head.rotation.x,a.head.rotation.y])
 }
 try{
  ms=2000
  const autumn=pose(0,2)
  assert.notDeepEqual(pose(0,0)[1],autumn[1])
  life.quiet(true)
  ms+=7000
  assert.deepEqual(pose(0,2),autumn)
  life.quiet(false)
  pose(0,2,30)
  ms+=5000
  assert.notDeepEqual(pose(0,2),autumn)
  life.lit()
  ms+=2000
  assert(pose(2,2)[3][0]<0)
  ms+=14000
  assert(pose(2,2)[3][0]>=0)
 }finally{life.quiet(true)}
})
