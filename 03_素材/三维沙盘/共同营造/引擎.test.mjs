import {place,overlaps} from './资产库/依院成村.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {assets,recommend,validate,verify} from './资产.mjs'
import {flotation,support} from './引擎/物理.mjs'
import {island} from './资产库/洲岸.mjs'
import {skiffLoad} from './资产库/舟尺.mjs'
import {passable} from './河岸.js'
const dir=fileURLToPath(new URL('../芦苇镇',import.meta.url))
const cfg=JSON.parse(readFileSync(dir+'/地方.json'))
test('专属、地貌、重复、未入库与查漏',()=>{
 validate()
 assert.throws(()=>validate([...assets,assets[0]]),/重复/)
 assert(recommend('衔蝉城').versions.山轨)
 for(const city of ['枕窗城','迟城','猫冬城','两江城','山下镇','长夏州','芦苇镇'])assert(!recommend(city).versions.山轨)
 assert(recommend('猫冬城').versions.风雪)
 assert(!recommend('芦苇镇').versions.风雪)
 assert.throws(()=>verify(dir,['../共同营造/资产库/山轨.mjs']),/仅限/)
 assert.throws(()=>verify(dir,['本地新门.js']),/登记/)
 assert.throws(()=>verify(dir,['../共同营造/资产库/风雪.mjs']),/未选用/)
 for(const word of ['衣服','帽子','碗','背篓','桌子','窗户','门','灯具','招牌','船'])assert(assets.some(a=>a.tags.includes(word)),word)
})
test('淡水排量平衡、超载与搁浅',()=>{
 const hull=skiffLoad,empty=flotation(hull,0,1),full=flotation(hull,hull.payload,1)
 assert(full.draft>empty.draft&&full.freeboard<empty.freeboard)
 assert(Math.abs(full.draft*hull.length*hull.width*hull.block*1000-full.mass)<1e-8)
 for(const kg of [-1,NaN,hull.payload+.1])assert.throws(()=>flotation(hull,kg,1))
 assert.throws(()=>flotation(hull,0,empty.draft))
})
test('盏底接触与边界',()=>{
 support([.51,.29,.13],[.12,0,.0285,.13])
 assert.throws(()=>support([.51,.29,.13],[.12,0,.0285,.14]))
 assert.throws(()=>support([.51,.29,.13],[.24,0,.0285,.13]))
})
test('隔江无桥，两岸能从地面上码头，船底不碰岸，台基接地',()=>{
 const p=island(cfg)
 assert.equal(p.houses.filter(h=>h.k===1).length,14)
 for(const k of [-1,1]){
  assert(passable(p.surface,k*11.75,0,k*4.65,0))
  assert(!passable(p.surface,k*4.65,0,-k*4.65,0))
 }
 assert(p.boats.every(b=>b.clearance>0))
 for(const h of p.houses){
  for(const a of [-.48,0,.48])for(const b of [-.48,0,.48]){
   const u=a*h.w,v=b*h.d,y=p.height(...place(h,u,v))-h.floor
   assert(y<0)
   assert(h.parts.some(([x,m,z,w,t,d])=>Math.abs(x-u)<=w/2&&Math.abs(z-v)<=d/2&&m-t/2<=y&&m+t/2>=y))
  }
 }
 assert.throws(()=>island({...cfg,plots:[[1,1]]}))
 assert.throws(()=>island({...cfg,plots:[[-14,0],[-14,0]]}))
})
test('院路连到各自码头，檐角无交叠，聚居与独居共存',()=>{
 const p=island(cfg)
 assert.equal(p.houses.length,31)
 assert.deepEqual(p.houses,island(cfg).houses)
 for(const k of [-1,1]){
  const bank=p.houses.filter(h=>h.k===k)
  assert(new Set(bank.map(h=>Math.round(Math.sin(h.yaw)*4))).size>=4)
  assert(new Set(bank.map(h=>h.use)).size>=3)
  assert(bank.some(h=>cfg.yards[h.yard].uses.length===1))
  assert(bank.some(h=>cfg.yards[h.yard].uses.length>=3))
 }
 for(const [i,h] of p.houses.entries()){
  assert(!p.houses.slice(i+1).some(b=>overlaps(h,b)))
  const a=place(h,0,h.d/2+.14)
  assert(passable(p.surface,...a,...cfg.yards[h.yard].at))
  assert(!Number.isFinite(p.surface(h.x,h.z)))
 }
 assert.throws(()=>island({...cfg,yards:[{at:[14,3],via:1,uses:[]},{at:[15,4],via:0,uses:[]}]}),/无出口/)
})
