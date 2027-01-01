import assert from 'node:assert/strict'
import {Box3,Matrix4,Vector3} from 'three'
import {district, boundary, radius, heights} from './districts.js'
import {views} from './guide.js'
import {H,size,eye,ground,tread,stairN,floor,passage,length,stairEnd,pier,crest,ridge,approach,shortWalk,through} from './atlas.js'

const close=(v,w)=>assert.ok(Math.abs(v-w)<1e-6,`${v} ≠ ${w}`)
const range=(v,a,b)=>assert.ok(v>=a-1e-6&&v<=b+1e-6,`${v} 超出 ${a}–${b}`)
close(H,.26);close(eye,.32)
range(size.kitten,.6,.75)
const {door,window,step,board}=size
range(door[0]/H,1.4,1.6);range(door[1]/H,2,2.2)
range(window[0]/H,.9,1.2);range(window[1]/H,.9,1.05)
range(size.sill/H,.45,.55)
range(step[0]/H,.35,.45);range(step[1]/H,.12,.15)
range(board[1]/H,.45,.55);close(board[0],1.6*H);close(board[2],.8*H)
assert.deepEqual(size.ferry,[3.6,1.25,.45,.18])
assert.deepEqual(size.skiff,[1.8,.64,.28,.08])
range(floor-stairN*step[1],-step[1],0)
close(tread(stairEnd,2),floor-stairN*step[1])
assert.equal(new Set(views.map(v=>v[0])).size,36)
for(const [title,,,from,to,fov,pin,time=0] of views){
 assert.ok([...from,...to,...(pin||[]),fov].every(Number.isFinite),title)
 assert.ok(from[1]>Math.max(0,ground(from[0],from[2])),title)
 range(fov,30,85);range(time,0,3)
}
for(const [i,y] of [[2,.431],[5,floor],[6,floor+.128],[7,floor],[8,floor],[10,tread(-13.4,2)],[11,tread(-16.63,2)],[12,ground(42,0)+.25]]){
 close(views[i][3][1]-y,eye)
}
// Canvas is only used for leaf and grass textures. Assemble the real 3D meshes
// without a GPU so navigation and resting heights can be checked in Node.
const noop=()=>{}
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const {scene,finish,season}=await import('./parts.js')
const {land}=await import('./land.js')
const {buildTown,shopfronts}=await import('./town.js')
const {life,animals}=await import('./life.js')
const {buildWards}=await import('./wards.js')
land()
const original=buildTown()
life()
const {homes,yards,roads,villages,courts}=buildWards(original)
const {courtyards,lightLane}=await import('./courts.js')
const rooms=await import('./rooms.js')
const residents=rooms.register(shopfronts,{homes,villages,yards})
courtyards(yards,animals)
finish();scene.updateMatrixWorld()
// 两江城六岛江盆中商埠岛岸顶的 360 段多边形面积和住宅地块数。
// 此处量取迟城的实际外缘和实际生成的房屋，独立目录也能运行。
let area=0
for(let i=0;i<3600;i++){
 const [x,z]=boundary(i*Math.PI/1800),[u,v]=boundary((i+1)*Math.PI/1800)
 area+=(x*v-z*u)*.5
}
range(Math.abs(area-329044.46),0,1)
range(Math.abs(area-district.area),0,1)
const count=kind=>scene.children.filter(m=>m.name===kind).reduce((n,m)=>n+m.count,0)
assert.equal(original,64)
assert.equal(homes.length,count('hut'))
assert.equal(original+count('hut'),1862)
assert.equal(yards.length,7)
assert.equal(count('hamlet'),villages.length)
for(const h of homes.concat(villages)){
 const {low,high}=heights(h)
 assert.ok(low>h.y+.063-.58&&high<h.y+.063+.04,'房脚接地，门前留空')
}
for(const h of yards){
 const {low,high}=heights(h)
 assert.ok(low>h.y+.25-h.depth&&high<h.y+.25,'合院台基')
}
assert.ok(villages.length>0&&villages.every(p=>radius(p.x,p.z)>1&&ground(p.x,p.z)>0))
assert.ok(courts.length>0&&courts.length<homes.length/2)
for(const [x,z] of courts)assert.ok(ground(x,z)>0)
assert.deepEqual(views[3][3],crest)
close(crest[1],ground(...ridge)+.53+eye)
range(Math.abs(approach(ridge[1])-ridge[0]),1.12,1.6)
const aboard=animals.filter(a=>a.root.position.z>pier+.7)
assert.ok(aboard.length>=3&&aboard.every(a=>a.root.position.x<5))
assert.ok(roads.length>20)
for(const [x,z] of [...homes,...yards].map(o=>[o.x,o.z])){
 assert.ok(radius(x,z)<1)
 assert.ok(ground(x,z)>0)
}
for(const axis of ['x','z']){
 const a=homes.map(o=>o[axis])
 range(Math.max(...a)-Math.min(...a),...(axis==='x'?[710,825]:[460,555]))
}
const canopies=t=>{
 season(t)
 return scene.children.filter(m=>m.name==='leaf').reduce((n,m)=>n+m.count,0)
}
const summer=canopies(0),fall=canopies(2)
assert.ok(fall<summer*.4&&fall>0)
assert.equal(canopies(1),summer)
const obstacles=[],tmp=new Matrix4(),box=new Box3()
for(const m of scene.children){
 if(!['block','stock','crook','limb','post','pebble','hut','wood'].includes(m.name))continue
 m.geometry.computeBoundingBox()
 for(let j=0;j<m.count;j++){
  m.getMatrixAt(j,tmp)
  box.copy(m.geometry.boundingBox).applyMatrix4(tmp)
  if(box.min.x>16||box.max.x<-19||box.max.z<-11||box.min.z>pier+2||box.max.y-box.min.y<.11||box.min.y>13)continue
  obstacles.push({box:box.clone(),type:m.name,inverse:tmp.clone().invert(),bounds:m.geometry.boundingBox})
 }
}
const testPoint=new Vector3(),local=new Vector3()
const collisions=new Set(),sections=[]
function clearRoute(section,x,y,z){
 for(const o of obstacles){
  testPoint.set(x,y,z)
  if(!o.box.containsPoint(testPoint))continue
  if(o.bounds.containsPoint(local.copy(testPoint).applyMatrix4(o.inverse))){
   const c=o.box.getCenter(new Vector3())
   collisions.add(section+' '+o.type+' '+c.toArray().map(x=>x.toFixed(2)))
  }
 }
}
for(let d=0;d<=length;d+=.06){
 const {from:[x,y,z],to,section}=passage(d)
 if(section!==sections.at(-1))sections.push(section)
 close(y-tread(x,z),eye)
 assert.ok(y>Math.max(0,ground(x,z)),section)
 assert.ok(Math.hypot(to[0]-x,to[2]-z)>.4,section)
 clearRoute(section,x,y,z)
}
const shortSections=[]
for(let d=0;d<shortWalk;d+=.035){
 const {from:[x,y,z],section}=through(d)
 if(section!==shortSections.at(-1))shortSections.push(section)
 assert.ok(y>Math.max(0,ground(x,z)))
 clearRoute(section,x,y,z)
}
assert.deepEqual(shortSections,['铺前','前店','晒院','三扇门','后廊','临水石阶'])
assert.deepEqual(sections,['旧渡','江边平野','上坡','望城石','下坡','榆下','横街','砚铺后廊','临水石阶'])
assert.deepEqual([...collisions],[],'猫眼路线碰到障碍 '+[...collisions].join('、'))
const {action,spring,still}=await import('./passing.js')
const tails=animals.filter(a=>a.overhang)
assert.equal(tails.length,3)
action(4,.65)
assert.ok(tails.every(a=>a.tail.morphTargetInfluences[1]>.99))
action(4,3.1)
assert.equal(tails.filter(a=>a.tail.morphTargetInfluences[1]===0).length,1)
still()
assert.ok(tails.every(a=>a.tail.morphTargetInfluences.every(v=>v===0)))
season(2,.5)
const remaining=count('leaf')
assert.ok(fall<remaining&&remaining<summer)
assert.ok(canopies(3)>0)
spring(true);action(24,1.68)
assert.equal(animals.filter(a=>a.spring).length,8)
action(25,1.72)
assert.ok(scene.children.some(m=>m.isInstancedMesh&&m.geometry.type==='RingGeometry'&&m.count>0))
still();spring(false)
const adult=animals.find(a=>a.up),kitten=animals.find(a=>a.root.scale.x<.6)
assert.ok(adult&&kitten)
const top=(cat,mesh)=>new Box3().setFromObject(mesh,true).max.y-cat.root.position.y
close(kitten.root.scale.y/adult.root.scale.y,size.kitten)
range(top(adult,adult.body)/H,.99,1.01)
range(top(adult,adult.head)/H,1.30,1.36)
assert.ok(pier>30&&ground(4,pier+1.29)<-size.ferry[3])

// 核对分区房址的间距，按房屋朝向分别投影，避免只看中心距离。
function separated(a,b,margin=.95){
 for(const angle of [a.angle,b.angle])for(const theta of [angle,angle+Math.PI/2]){
  const distance=Math.abs((a.x-b.x)*Math.cos(theta)-(a.z-b.z)*Math.sin(theta))
  const half=p=>.5*(Math.abs(Math.cos(theta-p.angle))*p.w+Math.abs(Math.sin(theta-p.angle))*p.d)
  if(distance>half(a)+half(b)+margin)return true
 }
 return false
}
const plots=homes.concat(villages,yards.map(o=>({...o,w:28,d:24}))).sort((a,b)=>a.x-b.x)
for(let i=0;i<plots.length;i++)for(let j=i+1;j<plots.length&&plots[j].x-plots[i].x<40;j++){
 if(Math.abs(plots[i].z-plots[j].z)<40)assert.ok(separated(plots[i],plots[j]),'屋檐间距')
}
const {createMover,surface}=await import('./roam.js')
const {PerspectiveCamera}=await import('three')
const cam=new PerspectiveCamera(),move=createMover(scene)
const ctrl={target:new Vector3(),update(){cam.lookAt(this.target)}}
const [,, ,pos,aim]=views[17]
cam.position.fromArray(pos);ctrl.target.fromArray(aim);ctrl.update()
for(let i=0;i<30;i++)move(cam,ctrl,1,0,.05,false)
assert.ok(cam.position.z<pos[2]-1.8)
assert.ok(cam.position.y>=surface(cam.position.x,cam.position.z))
cam.position.set(0,450,100);ctrl.target.set(0,0,-250);ctrl.update()
move(cam,ctrl,1,0,.1,true)
assert.ok(cam.position.y<440&&cam.position.z<90)
assert.equal(residents.length,1925)
assert.equal(residents.filter(p=>p.rural).length,63)
assert.equal(new Set(residents.map(p=>p.kind)).size,8)
const {Ray}=await import('three')
const down=new Vector3(0,-1,0)
const missed=[]
for(const a of residents.slice(0,64))for(const b of residents.slice(a.id+1,64))assert.ok(separated(a,b,.32),'旧街屋檐相交')
for(const p of residents){
 for(let i=0;i<5;i++){
  const [from,to,fov]=rooms.doorstep(p,i)
  assert.ok([...from,...to,fov].every(Number.isFinite),p.name)
  if(i>0)close(rooms.floorAt(from[0],from[2]),p.y+.017)
 }
 const vertical=new Ray(new Vector3(p.x,1100,p.z),down)
 assert.equal(rooms.pickHouse(vertical)?.id,p.id)
 const [from,to]=rooms.doorstep(p,0)
 cam.position.fromArray(from);ctrl.target.fromArray(to);ctrl.update()
 for(let i=0;i<(p.d+1.07)/.08;i++)move(cam,ctrl,1,0,.05,false)
 const [,z]=rooms.inside(p,cam.position.x,cam.position.z)
 if(z> -p.d/2-.16)missed.push([p.id,+z.toFixed(3),p.d.toFixed(2)])
}
assert.deepEqual(missed,[],'从门前直走到后巷')
rooms.prepare(animals)
const before=scene.children.length
for(let k=0;k<8;k++){
 const p=residents.find(o=>o.kind===k&&!o.low)
 const [from]=rooms.doorstep(p,1)
 rooms.roomsAt(new Vector3(...from),0)
 assert.ok(scene.children.length>before)
}
rooms.roomsAt(new Vector3(0,200,0),0)
assert.equal(scene.children.length,before)
const {sweep,resetEaves}=await import('./eaves.js')
assert.equal(sweep(.71),true);assert.equal(sweep(4.1),false);resetEaves()
assert.equal(lightLane(1.1),true);assert.equal(lightLane(7),false);lightLane(0)
console.log(`通过 · ${(area/10000).toFixed(2)} 公顷、${original+homes.length} 处房址、${views.length} 景、${animals.length} 只猫、四季、五件小事、${residents.length} 户点选与通行、器物比例、${stairN} 级石阶及 ${length.toFixed(1)} 米与 ${shortWalk} 米两条路线`)
