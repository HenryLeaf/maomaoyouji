import test from 'node:test'
import assert from 'node:assert/strict'
import {inside,lot,intersects} from './lots.js'
import {riverViews} from './views.js'
import {sites} from './atlas.js'

test('Narrow alleys stay clear of the eaves of a turning house',()=>{
 const h=lot(7,11,8,3,Math.PI/2)
 assert(inside(h,7,14.9))
 assert(!inside(h,9,11))
 assert(inside(h,9,11,.6))
 assert(!intersects(h,lot(10.8,11,4,4)))
 assert(intersects(h,lot(10.8,11,4,4,Math.PI/4)))
})
test('Corner and cross collisions are symmetric including non-square roofs',()=>{
 const a=lot(1,1,14,3,.4)
 const b=lot(1,3,14,3,Math.PI/2)
 assert(intersects(a,b))
 for(let i=0;i<100;i++){
  const c=lot(i/9,-i/12,3,7,i/100)
  assert.equal(intersects(a,c),intersects(c,a))
 }
})
test('Landmark names stay unique and critical views retain their numbers',()=>{
 const v=riverViews(sites.map(([s,x,z])=>[s,x,0,z]))
 assert.equal(v[2][0],'长廊尽头')
 assert.equal(v[9][0],'灶前街')
 assert.equal(v[10][0],'半年巷')
 assert.equal(new Set(v.map(s=>s[0])).size,v.length)
 for(const [title,,body,eye,focus,fov] of v){
  assert(title&&body)
  assert([...eye,...focus].every(Number.isFinite))
  assert(fov>10&&fov<100)
 }
})
