import {test} from 'node:test'
import assert from 'node:assert/strict'
import {afloat,arrivalSeason,crossings,hull,lights,isBoatView,passage,seasons} from './river.js'
import {tours} from './map.js'
import {riverViews} from './views.js'
import {sites,worldX,worldZ,planX,planZ} from './atlas.js'

const main=riverViews(sites.map(([label,x,z])=>[label,x,0,z]))
test('Each view has one place in the walking guide and a valid suggested sky',()=>{
 assert.equal(main.length,60)
 const numbers=tours.flatMap(([,list])=>list)
 assert.deepEqual(numbers.sort((a,b)=>a-b),main.map((_,i)=>i+1))
 for(const v of main){
  assert(lights[v[7]??0])
  assert(seasons[v[8]??0])
 }
 assert.equal(lights[main[24][7]],'余晖')
 assert.equal(seasons[main[31][8]],'开江')
})
test('Thaw is still unsafe for travel. Summer and spring share the sailing route',()=>{
 assert.deepEqual(seasons.filter((_,s)=>afloat(s)),['春深','盛夏'])
 assert.deepEqual(main.map((_,i)=>i).filter(isBoatView),[28,29,30])
 for(const [i,v] of main.entries())assert.equal(afloat(v[8]),isBoatView(i)||i===32||i===33||i>=48&&i<=50||i===55)
})
test('The boat passes from right to left on both sides of the ridge',()=>{
 // Local tangents on the south, east and north stretches in atlas.js.
 for(const [i,[dx,dz]] of [[1,.29],[.25,-1],[-1,.097]].entries()){
  const {t,eye,aim}=crossings[i]
  if(i)assert(t>crossings[i-1].t)
  const stop=passage(n=>[dx*n,dz*n],i)
  assert.equal(stop.x,dx*t)
  assert.equal(stop.z,dz*t)
  const right=[eye[2]-aim[2],aim[0]-eye[0]]
  assert(Math.sin(stop.yaw)*right[0]+Math.cos(stop.yaw)*right[1]<0)
 }
})
test('Gunwales form one continuous double-sided cross-section',()=>{
 const g=hull()
 assert.equal(g.attributes.position.count,g.attributes.color.count)
 assert(g.attributes.normal.array.every(Number.isFinite))
 g.computeBoundingBox()
 assert(g.boundingBox.min.y===0)
 assert(g.boundingBox.max.z>3.4&&g.boundingBox.max.x>.96)
 assert.equal(g.index.count,36*20*6)
 g.dispose()
})

test('Locator and 3D landmarks agree on both sides of the meridian',()=>{
 for(const [,u,v] of sites){
  assert(Math.abs(planX(worldX(u))-u)<1e-7)
  assert(Math.abs(planZ(worldZ(v))-v)<1e-7)
 }
})
test('Suggested seasons do not interrupt a summer boat trip',()=>{
 const visit=(season,n)=>arrivalSeason(n-1,season,main[n-1][8])
 assert.equal([29,30,31].reduce(visit,2),2)
 assert.equal([32,29,30,31].reduce(visit,2),1)
 assert.equal([31,27,28].reduce(visit,2),0)
 assert.equal([33,34].reduce(visit,2),2)
 assert.equal([32,27,28].reduce(visit,1),3)
 assert.equal([1,22,24,25].reduce(visit,2),2)
})

import {restingAt,rests} from './船棚.js'
test('河头白猫随冰况、日照换位置，仍在两排船架间的木道上',()=>{
 const seen=new Set()
 for(const s of seasons.keys())for(const l of lights.keys()){
  const key=restingAt(s,l)
  seen.add(key)
  const [x,y,z]=rests[key]
  assert.equal(y,.132)
  assert(Math.abs(x)+.6<.71&&Math.abs(z)+.61<4.34&&z> -1.98)
  if(l===2)assert.equal(rests[key][4],'sleep')
  if(key==='rack-spring'||key==='rack-shade')assert(afloat(s))
 }
 assert.deepEqual(seen,new Set(Object.keys(rests)))
 assert.notEqual(restingAt(0,0),restingAt(3,0))
 assert.notEqual(restingAt(1,0),restingAt(2,0))
})
