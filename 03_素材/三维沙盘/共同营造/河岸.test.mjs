import {test} from 'node:test'
import assert from 'node:assert/strict'
import {types,river,passable,perch,audit} from './河岸.js'
import {body} from './世界.js'
for(const kind in types)test(kind+' · 双岸、桥、宅基、居民落脚',()=>{
 for(let seed=0;seed<24;seed++){
  const p=river({kind,seed}),{bridge:b,surface}=p
  assert(audit(p)>0)
  assert(!passable(surface,p.road(-1,3),3,p.road(1,3),3))
  assert(!passable(surface,p.center(0),0,p.center(0),.6))
  assert.equal(surface(p.center(0),0),b.y)
  for(const h of p.houses){
   assert(h.base.high<=0&&h.stairs.rise<=.108)
   assert(!passable(surface,p.road(h.k,h.z),h.z,h.x,h.z))
   for(const sky of [0,1,2,3])for(const rain of [true,false]){
    const loc=perch(h,sky,rain,true)
    const y=surface(loc.x,loc.z)
    assert(Number.isFinite(y))
    if(rain){
     assert(loc.sheltered)
     assert.equal(y,h.floor)
     assert(Math.abs(loc.x-h.front)+body.length/2<.59)
    }
   }
  }
 }
})
test('局部留空、早期聚落均保持同址同貌',()=>{
 const p=river({kind:'河谷'}),id=p.houses[0].id
 assert.deepEqual(river({kind:'河谷',omit:[id]}).houses,p.houses.filter(h=>h.id!==id))
 assert.deepEqual(river({kind:'河谷',years:1}).houses,p.houses.filter(h=>h.epoch===1))
 assert.throws(()=>river({kind:'河谷',style:{spacing:1}}))
 assert.throws(()=>river({kind:'未知'}))
 assert.throws(()=>audit(river({kind:'河谷',omit:p.houses.map(h=>h.id)})))
})
