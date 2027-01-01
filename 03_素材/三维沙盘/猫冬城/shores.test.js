import test from 'node:test'
import assert from 'node:assert/strict'
import {waterField,lakes,channel} from './waters.js'
import {benches,opposite,courts} from './shores.js'
import {lot,intersects} from './lots.js'
import {arrivalSeason,afloat} from './river.js'

test('Downstream to the east, only the south bank retreats',()=>{
 const {shore,height}=waterField(Array.from({length:360},(_,i)=>[i-180,125]))
 assert(shore(0,181)<0)
 assert(shore(0,91)>0)
 assert.equal(height(0,85,6,40),6)
 assert(shore(0,255)>0)
})
test('Lake, island and open channel are continuous in the survey',()=>{
 assert(lakes(96,-853)>0)
 assert(lakes(160,-803)<0)
 for(let i=1;i<channel.length;i++){
  const [x,z]=channel[i-1],[a,b]=channel[i]
  for(let j=0;j<=100;j++)assert(lakes(x+(a-x)*j/100,z+(b-z)*j/100)<0)
 }
})
test('Grade the sloping lot locally and preserve the adjacent path',()=>{
 const raw=(x,z)=>10+.31*z
 const h={...lot(0,0,6,5),base:8,floor:11.1}
 const adjusted=benches([h],raw)
 assert(h.floor<10.5)
 assert(Math.abs(adjusted(0,0)-h.floor)<.2)
 assert.equal(adjusted(0,6),raw(0,6))
})
test('First snowfall is separate from both the ice season and normal ferry traffic',()=>{
 assert.equal(arrivalSeason(51,2,4),4)
 assert(!afloat(4))
 assert.equal(arrivalSeason(0,4),0)
})

test('隔江住屋避开小市、学堂与井前空地',()=>{
 const {blocks}=opposite(()=>9,()=>40)
 assert(blocks.length>0)
 for(const h of blocks)for(const court of courts)assert(!intersects(h,court,0))
})
