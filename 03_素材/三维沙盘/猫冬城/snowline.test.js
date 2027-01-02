import test from 'node:test'
import assert from 'node:assert/strict'
import {X,Y,Z,cabins,snowline,passView,weatherAt,winterViews} from './snowline.js'
import {lakes} from './waters.js'
import {arrivalSeason} from './river.js'

const bench=(x,z)=>snowline(x,z,4,()=>42)
test('山口至村口连续下降，路上猫眼离地，九座低屋有平整宅基',()=>{
 let previous=Infinity
 for(let i=0;i<=180;i++){
  const [[x,y,z],[u,,v]]=passView(i/180,bench)
  assert(u>x&&Math.abs(v-z)<4)
  assert(Math.abs(y-bench(x,z)-.63)<1e-6)
  assert(y<=previous+1e-5)
  previous=y
 }
 assert.equal(cabins.length,9)
 for(const [x,z] of cabins)for(const a of [-3.7,3.7])for(const b of [-2.5,2.5])
  assert(Math.abs(bench(X+x+a,Z+z+b)-Y)<.001)
 assert.equal(snowline(X,Z,-3,()=>-1),-3)
 assert.equal(snowline(218,-664,9.4,()=>45),9.4)
})
test('采冰场与岛分开，雪橇两道痕落在湖内',()=>{
 for(let x=154;x<=161;x++)for(let z=-962;z<=-940;z++)assert(lakes(x,z)<-3)
 for(let i=-3;i<=3;i++)assert(lakes(96+4*i,-853-i*1.43)>3)
})
test('新景从盛夏切入长冬，雾凇、风雪与落雪各有入口',()=>{
 const views=winterViews(bench)
 assert.equal(views.length,8)
 views.forEach((v,i)=>assert.equal(arrivalSeason(i+63,2,v[8]),0))
 assert.deepEqual(views.map((_,i)=>weatherAt(63+i)),['clear','snow','wind','rime','clear','clear','snow','clear'])
})
