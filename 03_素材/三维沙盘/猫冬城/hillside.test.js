import {test} from 'node:test'
import assert from 'node:assert/strict'
import {lakeSlope,meshHeight,cabinLevel,plinth} from './hillside.js'
import {waterField} from './waters.js'
test('木屋在干地，屋后接山，门前一路降到水边，原岸线不动',()=>{
 const basin=waterField([])
 for(let x=214;x<=222;x++){
  let previous=Infinity
  for(let z=-659;z>=-707;z-=.25){
   const raw=basin.height(x,z,0,200),h=lakeSlope(x,z,raw,basin.shore)
   if(z>=-669)assert(Math.abs(h-cabinLevel)<1e-6)
   if(basin.shore(x,z)<=1){assert.equal(h,raw);break}
   assert(h<=previous+.03,`${x},${z} : ${h} > ${previous}`)
   previous=h
  }
 }
})
test('同一网格对角线取高，陡坡台基四角均入土',()=>{
 const h=meshHeight({getX:i=>i%2,getZ:i=>i>>1,getY:i=>[1,3,5,1][i]},1,1)
 assert.equal(h(.25,.25),2.5)
 assert.equal(h(.75,.75),2.5)
 const ground=(u,v)=>h(u+.5,v+.5)-5
 plinth(1,1,.53,ground,(x,y,z,w,b,d)=>{
  assert.equal(y+b/2,0)
  for(const s of [-1,1])for(const t of [-1,1])assert(y-b/2<ground(x+s*w/2,z+t*d/2))
 })
})
