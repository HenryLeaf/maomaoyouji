import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {dimensions as spec} from '../共同营造/尺度.mjs'
import {surveyedGrid,sweep,trace} from '../../../skill/m3d/05_技术实践/可复用代码与测试/验路.mjs'
import {terrain} from './terrain.js'
import {plan} from './banks.js'
import {lotusCourse,trunk} from './course.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {residents} from '../共同营造/猫.js'
import {boats,harbour} from './boats.js'
import {bank,creek,deck,spans,passable} from './map.js'
import {footing,origin,lake,mill,shoreAt,crossings,centres,terrace} from './waterways.js'
import {villages} from './villages.js'
import {summer} from './grove.js'
import {corners,neighbours,willowRoute,bambooRoute} from './lanes.js'
import {berth,quayMemory} from './landing.js'
import {floodplain} from './nature.js'
import {stops} from './stops.js'
import {streetLife} from './courtyards.js'
const {hypot,cos,sin,abs,max,min}=Math
const survey=plan(),stand=footing(survey)
const no=()=>{},leaf=[],cats=[]
const tree=new T.IcosahedronGeometry(.5),double=new T.MeshBasicMaterial({side:T.DoubleSide})
const w={box:no,beam:no,ball:no,put(type,x,y,z,width,height,depth,c,yaw=0,pitch=0){
 if(type!=='leaf'||y<1.5||abs(x-960)>16||abs(z-1805)>35)return
 const item=new T.Mesh(tree,double)
 item.position.set(x,y,z);item.rotation.set(pitch,yaw,0,'YXZ')
 item.scale.set(width,height,depth);item.updateMatrixWorld();leaf.push(item)
}}
function cat(x,y,z,coat,pose,size,yaw){
 const item=new T.Group();item.position.set(x,y,z);cats.push(item);return item
}
const small=centres(w),old=villages(small,cat)
summer(small,cat,small,terrace(w,lake))
neighbours(small,old,cat);corners(small)
const here=cats.length
floodplain(w,survey)
const seats=streetLife(survey,cat,new T.Scene())
test('两镇与州府分别清点，宅址有路、有朝向、有前后，屋檐不重叠',()=>{
 const totals=[0,1,2].map(k=>[survey.homes.filter(o=>o.kind===k).length,old.filter(o=>origin(o.x,o.z)[0]===[0,mill[0],lake[0]][k]).length])
 console.log('新宅和旧街心',totals,'室内',old.filter(o=>o.studio).length,'原街心猫',here,'街边歇处',seats.rests.length)
 assert(totals[0][0]>totals[1][0]+totals[2][0])
 const occupied=new Set(),seen=[]
 let right=0
 for(const o of survey.homes){
  assert(!occupied.has(o.x+','+o.z))
  occupied.add(o.x+','+o.z)
  assert(o.street&&o.epoch>=0&&o.epoch<=2)
  const c=cos(o.yaw),s=sin(o.yaw)
  if(abs(sin(o.yaw*2))<sin(Math.PI/9))right++
  assert(hypot(o.lane[0]-o.x-s*o.gap,o.lane[1]-o.z-c*o.gap)<1e-6)
  for(const a of [-1,1])for(const b of [-1,1])
   assert(shoreAt(o.x+c*a*o.w/2+s*b*o.d/2,o.z-s*a*o.w/2+c*b*o.d/2)>.81)
  for(let q=o.d/2+.14;q<=o.gap;q+=.1){
   assert.equal(stand(o.x+s*q,o.z+c*q),bank,o.street+'门前受阻 '+o.x+','+o.z)
  }
  // 独立于生成用的网格，遍历全部近邻的包络。
  for(const p of seen)if(abs(p.x-o.x)<7&&abs(p.z-o.z)<7)assert(hypot(p.x-o.x,p.z-o.z)>=o.r+p.r)
  seen.push(o)
 }
 console.log('近轴向 ±10°',right,'/',seen.length)
 assert(right<.5*seen.length)
 for(const o of old){
  const [x,z]=origin(o.x,o.z)
  for(const a of [-1,1])for(const b of [-1,1]){
   const u=o.w/2*a,v=o.d/2*b
   assert(shoreAt(x+o.x+u*cos(o.yaw)+v*sin(o.yaw),z+o.z-u*sin(o.yaw)+v*cos(o.yaw))>.8)
  }
  assert(!seen.some(p=>hypot(x+o.x-p.x,z+o.z-p.z)<p.r+hypot(o.w,o.d)/2))
 }
})
function walk(points,zone=[0,0]){
 const route=points.map(([x,z])=>[x+zone[0],z+zone[1]])
 const result=trace(route,.044,(x,z,X,Z)=>passable(stand,x,z,X,Z))
 assert(result.ok,JSON.stringify(result))
}
test('实装植被后过十二座新桥、老埠、四桥、两处借步板和跳板，原路回来',()=>{
 for(const {x,z,half} of crossings)walk([[x-half-1,z],[x+half+1,z],[x-half-1,z]])
 for(const z of spans)walk([[46,z],[68.5,z],[46,z]],lake)
 walk([[0,-41],[0,-7]])
 walk(willowRoute)
 walk(bambooRoute,lake)
 walk([[16.21,30],[18.42,30],[16.21,30]],lake)
 walk([[24,-41.95],[24,-39.57],[24,-41.95]],mill)
 walk([[-40,-7.39],[-40,berth.z],[-40,-7.39]])
 for(const [name,,[x,,z]] of stops){
  let ok=false
  for(let d=0;!ok&&d<28;d+=.24)for(let j=0;j<44;j++)if(Number.isFinite(stand(x+d*sin(j*.143),z+d*cos(j*.143)))){ok=true;break}
  assert(ok,name)
 }
})
// 从本次渲染器所用的近岸网格读三角面，测试不再另抄河床生成函数。
function surveyBed(){
 const scene=new T.Scene(),update=terrain(scene),tiles=new Map()
 return (x,z)=>{
  const key=Math.floor(x/64)+','+Math.floor(z/64)
  if(!tiles.has(key)){
   update({position:{x,y:.55,z}})
   tiles.clear()
   for(const o of scene.children){
    const {widthSegments:cols,heightSegments:rows}=o.geometry.parameters
    if(cols!==96||!o.visible)continue
    const p=o.geometry.attributes.position
    tiles.set(Math.round(p.getX(0)/64)+','+Math.round(p.getZ(0)/64),surveyedGrid(o.geometry,cols,rows))
   }
  }
  assert(tiles.has(key),'河床缺近岸地块 '+key)
  return tiles.get(key)(x,z)
 }
}
function sample(track,boat,step){
 const bed=surveyBed()
 const marks=[-.5,0,.5].flatMap(k=>[-.5,0,.5].map(q=>[boat.width*k,boat.length*q]))
 const at=s=>track.at(s)
 const worst=sweep({length:track.length,at,step,marks,margin:(x,z)=>-bed(x,z)-boat.draft})
 assert(worst.clearance>.09,JSON.stringify(worst))
 console.log('最小水底余量',worst.clearance.toFixed(3),'m，位置',worst.x.toFixed(2),worst.z.toFixed(2))
}
test('从江面穿过桥洞、溪口、柳荫、窗前和两条穿莲水路，另验晚舟与四桥',()=>{
 const a=trunk(),b=lotusCourse(),c=lotusCourse(true)
 console.log('主航路、东汊、西汊长度 m',...[a,b,c].map(r=>r.length.toFixed(2)))
 assert(hypot(...a.point(a.length).map((q,i)=>q-b.point(0)[i]))<1e-6)
 sample(a,spec.family,.23)
 for(const track of [b,c])sample(track,spec.family,.04)
 sample({length:2*Math.PI,at:harbour},spec.ferry,.004)
 sample({length:62,at:d=>({x:lake[0]+creek(d+11),z:lake[1]+11+d,yaw:Math.atan2(creek(d+11.02)-creek(d+10.98),.04)})},spec.family,.035)
 for(const z of spans)assert(deck(54+spec.family.width/2,z)-.18>spec.family.depth-spec.family.draft+.46)
})
test('午后按太阳方向穿过实际低模树冠，另有一段回到天光',()=>{
 const ray=new T.Raycaster(),dir=new T.Vector3(-49,77,39).normalize()
 const r=lotusCourse()
 function shade(from,to){
  let n=0
  for(let i=from;i<to;i++){
   const [x,z]=r.point(i)
   ray.set(new T.Vector3(x,.55,z),dir)
   if(ray.intersectObjects(leaf,false).length)n++
  }
  return n
 }
 const n=shade(0,45)
 console.log('树下每米测一次，遮光',n,'/45')
 assert(n>=25);assert(shade(72,87)<4)
})
test('同一户歇脚的猫经过回看、离开、时间过去，动作回落',()=>{
 const q=seats.rests[0],camera={x:q.x+.47,y:.88,z:q.z+.39}
 seats.locate(camera,2,1)
 const end=q.watch
 assert(end>2);seats.locate({x:-999,y:36,z:-30},13,1)
 assert(q.watch<13)
 seats.locate(camera,24,1);assert(q.watch>24)
})
test('量实际船体和甲板、席面、篷下净高、挂花牌数，桨叶离水与入水',()=>{
 const scene=new T.Scene(),animals=[]
 const {catModel}=residents(T,mergeGeometries)
 function make(x,y,z,coat,pose,size,yaw,parent){
  return catModel(parent,animals,{x,y,z,coat,pose,size,yaw,seed:animals.length})
 }
 const fleet=boats(scene,make)
 const eq=(x,y)=>assert(abs(x-y)<.00001,x+' != '+y)
 for(const g of [fleet.lotus,fleet.friend,fleet.moored,...fleet.barges]){
  const measures=spec[g.name]
  const box=new T.Box3(),localSpace=new T.Box3()
  for(const m of g.children.slice(0,39)){
   m.updateMatrix()
   m.geometry.computeBoundingBox()
   box.union(localSpace.copy(m.geometry.boundingBox).applyMatrix4(m.matrix))
  }
  const {x,y,z}=box.getSize(new T.Vector3())
  eq(x,measures.width);eq(y,measures.depth);eq(z,measures.length);eq(-box.min.y,measures.draft)
  const deck=box.min.y+y*.84
  eq(g.userData.rower.position.y,deck)
  if(g.userData.guest){
   eq(g.userData.guest.position.y,deck+(g.name==='family'?.012:0))
   assert(g.userData.guest.position.z-g.userData.rower.position.z>spec.length)
  }
  if(g.name==='ferry'){
   const roof=new T.Box3()
   for(const m of g.children.slice(43,52)){
    m.updateMatrix();roof.union(localSpace.copy(m.geometry.boundingBox).applyMatrix4(m.matrix))
   }
   assert(roof.min.y-deck>.57)
  }
  const pins=g.children.filter(o=>o.isGroup&&o.children.length===2&&o.children.every(m=>m.isMesh))
  assert(pins.length)
  for(const pin of pins){
   const blade=pin.children[1]
   const tip=()=>blade.localToWorld(new T.Vector3(.5*Math.sign(blade.position.x),0,0)).y
   g.userData.stroke(0);assert(tip()<0)
   g.userData.stroke(Math.PI/3.42);assert(tip()>.18)
  }
 }
 for(const h of [0,1,2,3]){
  fleet(4,h)
  const signs=fleet.barges.filter(b=>b.userData.mark[0].visible)
  assert.equal(signs.length,h===2?2:0)
 }
})

test('埠头灰猫要当面遇见，停在原处、飞过、入夜、刷新都不增记',()=>{
 const visit=quayMemory(),here={x:-40,y:.885,z:-16.4}
 for(let t=0;t<=3;t++)assert.equal(visit(here,t,1,false).seen,0)
 for(let t=4;t<=7;t++)assert.equal(visit(here,t,3,true).seen,0)
 for(let t=8;t<=11;t++)assert.equal(visit({...here,y:10},t,1,true).seen,0)
 visit(here,12,1,true)
 assert.equal(visit(here,12,1,true).seen,0)
 assert.equal(visit(here,13,1,true).seen,1)
 assert.equal(visit(here,14,1,true).blink,0)
 assert.equal(visit(here,18,1,true).seen,1)
 visit({...here,x:0},19,1,true);visit(here,20,1,true)
 assert.equal(visit(here,21,1,true).seen,2)
 assert.equal(visit(here,22,1,true).blink,1)
 assert.equal(quayMemory()(here,22,1,true).seen,0)
})

test('从岸边可在窝旁停步，直走到树干会被挡住，绕回青石照常走',()=>{
 assert(Number.isFinite(stand(-35.68,-7.255)))
 assert(!passable(stand,-35.68,-7.255,-36.12,-7.255))
 walk(willowRoute.slice().reverse())
})

import {destinations,footpaths,clear} from './footpath.js'
import {rooms,roomPoint,inside,laneLife} from './riverhomes.js'
test('本城三户都可从廊下步入、登窗、原路回到柳窝，七个地点逐对检验',()=>{
 const find=footpaths(stand)
 for(const r of rooms){
  const from=roomPoint(r,0,-r.f-.59),home=roomPoint(r,0,r.f-.38)
  assert.equal(inside(...from),0)
  assert(inside(...home)>.88)
  assert.equal(stand(...home),bank+.484)
  assert(!Number.isFinite(stand(...roomPoint(r,-.436,r.f-.325))))
  assert(!Number.isFinite(stand(...roomPoint(r,0,r.f))))
  walk([from,home,from])
 }
 for(const [,x,z] of [...destinations,['廊下',-45.9,-12]])for(const dest of destinations){
  const path=find(x,z,dest)
  assert.deepEqual(path.at(-1),dest.slice(1,3),dest[0]+' from '+x+','+z)
  if(x!==dest[1]||z!==dest[2])walk([[x,z],...path])
 }
 assert(!clear(stand,[-45.9,-12],destinations[0].slice(1,3)))
 laneLife(w,(x,y,z)=>{assert.equal(stand(x,z),y);return cat(x,y,z)})
})

import {meadow} from './terrain.js'
test('平原草色连续越过分块边界，邻近坡地不重复同一块纹样',()=>{
 const tones=new Set()
 for(let x=-448;x<=448;x+=64)for(let z=-384;z<384;z+=4){
  const v=meadow(x,z)
  assert(v>=0&&v<=1)
  assert(Math.abs(meadow(x-.01,z)-meadow(x+.01,z))<.001)
  tones.add(v.toFixed(3))
 }
 assert(tones.size>300)
})
