import {test} from 'node:test'
import assert from 'node:assert/strict'
import {houses,quay} from './houses.js'
import {life} from './water.js'
import {paths} from './paths.js'
import {hills} from './hills.js'
import {surface,canWalk,homes,cats,body,season,scene,moving,T} from './craft.js'
import {ground} from './land.js'
import boats from './资产/舟行.json' with {type:'json'}
import weather from './资产/天候.json' with {type:'json'}
import rooms from './资产/住窗.json' with {type:'json'}
import sites from './资产/行程.json' with {type:'json'}
houses();hills();quay();life();paths()
test('地形与船底，含整段循环的最浅处',()=>{
 for(const a of boats){
  const {width:w,length:l,draft}=body[a.type]
  const run=a.mps?86:0
  for(let x=a.start[0]-l/2-run;x<a.start[0]+l/2+run;x+=.1)
   for(let z=a.start[1]-w/2;z<=a.start[1]+w/2;z+=.05)
    assert.ok(ground(x,z)<-draft,a.name)
 }
})
test('天候、两次旅途、机位与屋址',()=>{
 assert.equal(new Set(homes.map(h=>h.id)).size,homes.length)
 assert.equal(new Set(weather.map(a=>a.id)).size,weather.length)
 for(const [i,w] of weather.entries()){
  for(const key of ['rain','wet','wind'])assert.ok(w[key]>=0&&w[key]<=1)
  assert.ok(w.colors.length===7&&w.sun[1]>0&&w.fog>0)
  for(let v=0;v<2;v++){
   for(const f of season)f(i,v)
   const guest=cats.filter(c=>c.coat==='grey'&&c.root.visible)
   assert.equal(guest.length,i<6||i===8?1:0)
   if(guest.length)assert.equal(guest[0].root.position.z,i===8?4.82:rooms[v===0?2:1].z+1)
  }
 }
 for(const [id,,,eye,target,fov] of sites){
  assert.ok(eye[1]>ground(eye[0],eye[2]),id)
  assert.ok(fov>0&&fov<100&&target.every(Number.isFinite))
 }
})
function trace(f,ok,x,z,u,v){
 const n=Math.ceil(Math.hypot(x-u,z-v)/.038),dx=(u-x)/n,dz=(v-z)/n
 for(let i=0;i<n;i++,x+=dx,z+=dz)assert.ok(ok(f,x,z,x+dx,z+dz),[x,z,f(x,z),f(x+dx,z+dz)].join(','))
}
test('听雨巷横穿、七扇门各自到窗、走出到晒窗坪',()=>{
 const routes=[[-4.2,-6.62,4.5,-6.62],[0,-6.63,0,-26]]
 for(const {x,z} of rooms)routes.push([x,z-2.1,x,z+1.01])
 for(const [a,b,c,d] of routes){
  trace(surface,canWalk,a,b,c,d)
  trace(surface,canWalk,c,d,a,b)
 }
})
import {support,next} from './crossing.js'
test('同一横坐标下，步檐与房间各走各的',()=>{
 let x=-4.921,z=-9.23,h=surface(x,z)
 function to(a,b){
  const n=Math.ceil(Math.hypot(a-x,b-z)/.037),dx=(a-x)/n,dz=(b-z)/n
  for(let i=0;i<n;i++){
   assert.ok(next(x,z,x+dx,z+dz,h),[x,z,h].join(','))
   x+=dx;z+=dz;h=support(x,z,h)
  }
 }
 to(x,-4);to(1.32,-4)
 assert.equal(h,3.236)
 assert.equal(support(-2.59,-4,1.16),1.165)
 to(-4.921,-4);to(x,-9.23)
 assert.ok(h<1.25)
})
test('沿石埠绕过临水屋脚，接西阶并原路返回',()=>{
 const route=[[-32,5],[-33.95,5],[-33.95,-2.9],[-40,-4.6],[-40,-8.6]]
 for(let i=1;i<route.length;i++){
  trace(surface,canWalk,...route[i-1],...route[i])
  trace(surface,canWalk,...route[i],...route[i-1])
 }
})

test('坡屋按旋转后的外廓留缝，完整保留七间住窗',()=>{
 const shells=homes.filter(h=>h.half)
 assert.equal(homes.length-shells.length,7)
 assert(shells.length>550)
 for(const [i,a] of shells.entries()){
  assert(Number.isFinite(a.y)&&a.y>ground(a.x,a.z))
  for(const b of shells.slice(i+1)){
   assert(Math.abs(a.x-b.x)>=a.half[0]+b.half[0]+.65||
    Math.abs(a.z-b.z)>=a.half[1]+b.half[1]+.78)
  }
 }
})

import {decks} from './craft.js'
import {free,plan} from './land.js'
test('五轮选择、留白、窗外遮挡与逐户短径',()=>{
 const shells=homes.filter(h=>h.half)
 assert.deepEqual(new Set(shells.map(h=>h.phase)),new Set([0,1,2,3,4]))
 assert(shells.some(h=>h.tried>1&&h.sight==='可见'))
 assert(shells.some(h=>h.first==='可见'&&h.sight==='屋顶'))
 assert(shells.some(h=>h.row<0)&&plan.rejected['汲水径']>0)
 for(const a of shells){
  assert(!free(a.x,a.z))
  assert(a.rise<=2.06)
  trace(surface,canWalk,a.x,a.threshold,a.x,a.street)
  trace(surface,canWalk,a.x,a.street,a.x,a.threshold)
 }
 for(const [x,z] of decks.filter((_,i)=>i%79===0)){
  let y=ground(x,z)
  for(const [a,b,w,d,h] of decks)if(Math.abs(x-a)<=w+.002&&Math.abs(z-b)<=d+.002)y=Math.max(y,h)
  assert.equal(surface(x,z),y)
 }
})

import {creek,south} from './land.js'
test('从两端跨过竹溪和汲水径，晴雨切换时石头上只有一对猫',()=>{
 const x=creek(26)
 for(const [a,b,c,d] of [[x-3.6,-26,x+3.6,-26],...[-73,57].map(u=>[u,south(u)+.2,u,south(u)+20])]){
  trace(surface,canWalk,a,b,c,d)
  trace(surface,canWalk,c,d,a,b)
 }
 for(const i of [1,4,5,8]){
  for(const f of season)f(i,0)
  const pair=cats.filter(c=>c.root.visible&&Math.abs(c.root.position.x+92.8)<1.4&&Math.abs(c.root.position.z+56)<.8)
  assert.equal(pair.length,2)
  for(const c of pair)assert.equal(c.root.position.x< -93,weather[i].rain>0)
 }
})
