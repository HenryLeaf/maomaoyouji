import {test} from 'node:test'
import assert from 'node:assert/strict'
import {layout,markets,open,rise,slips,upland,wards} from './wards.js'
import {intersects,lot} from './lots.js'

// Deliberately narrow the channel to two straight banks. A setback alone
// would permit a detached settlement on the far side of either bank.
const fixture=[]
for(let x=-1100;x<0;x+=1.8)for(const s of [-1,1])fixture.push([x,240*s,0,s])
const distance=(x,z)=>Math.abs(Math.abs(z)-240)
const bed=(x,z)=>upland(x,z,3,distance(x,z))
test('The opposite shore and the market courts remain clear',()=>{
 const first=layout(bed,distance,fixture),{blocks}=first
 const reserved=[lot(...rise,27,27),...markets.map(([x,z])=>lot(x,z,40,30)),...first.docks]
 assert(blocks.length>0)
 assert(blocks.filter(h=>h.levels===1).length>blocks.length*.85)
 for(const h of blocks){
  assert(Math.abs(h.z)<=203 && !open(h.x,h.z))
  assert(!reserved.some(p=>intersects(h,p,0)))
  assert(h.floor>h.base && Number.isFinite(h.floor))
 }
 const byX=blocks.slice().sort((a,b)=>a.x-b.x)
 for(let i=0;i<byX.length;i++){
  for(let j=i+1;j<byX.length&&byX[j].x-byX[i].x<14;j++){
   assert(!intersects(byX[i],byX[j],.44))
  }
 }
 assert.deepEqual(layout(bed,distance,fixture).blocks,blocks)
})
test('Sheds face their own shore even when the channel samples are reversed',()=>{
 const a=slips(fixture)
 assert.equal(a.length,4)
 for(const h of a){
  assert(Math.abs(h.z+h.c*36)===240)
  assert(Math.sign(h.c)===Math.sign(h.z))
 }
 const b=slips(fixture.map(([x,z,n,m])=>[x,z,-n,-m]))
 for(const [i,h] of a.entries()){
  assert(Math.hypot(h.x-b[i].x,h.z-b[i].z)<1e-8)
 }
})
test('Raising the west ridge cannot move the old hill or the riverbed',()=>{
 for(const d of [0,21,38,75,81])for(const x of [-250,-221,0,164])assert.equal(upland(x,35,13,d),13)
 for(const [name,x,z] of wards){
  assert.equal(upland(x,z,-2,13),-2,name)
  assert(Number.isFinite(bed(x,z)))
 }
 assert.equal(new Set(wards.map(([name])=>name)).size,18)
})
