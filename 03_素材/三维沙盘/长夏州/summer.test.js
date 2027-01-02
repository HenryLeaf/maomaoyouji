import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {residents} from '../共同营造/猫.js'
import {windowRun,hold,crossed} from '../共同营造/借步.js'
import {villages} from './villages.js'
import {summer} from './grove.js'
import {corners,neighbours,willowRoute,bambooRoute} from './lanes.js'
import {household} from './life.js'
import {surface,passable,sill,bank} from './map.js'

const scene=new T.Scene(),animals=[],at={},sounds=[]
const {catModel}=residents(T,mergeGeometries)
function cat(x,y,z,coat,pose,size=1,yaw=0){
 return catModel(scene,animals,{x,y,z,coat,pose,size,yaw,seed:animals.length,articulated:pose==='loaf'||pose==='sleep'})
}
function finite(...values){
 for(const v of values.flat())if(typeof v!=='string')assert(Number.isFinite(v))
}
const workshop={put:finite,beam:finite,ball:finite,box:finite}
const homes=villages(workshop,cat)
summer(workshop,cat)
neighbours(workshop,homes,cat)
laneLife(workshop,cat)
corners(workshop)
for(const a of animals)if(a.root.userData.life)at[a.root.userData.life]=a
const play=household(scene,animals,name=>sounds.push(name))
const near=(t,x,z)=>play(t,{position:{x,z}})
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b)
test('借步板的上面和足下同高，内侧通，外沿止',()=>{
 assert.throws(()=>windowRun({rise:0,run:1,depth:1,inset:2}))
 const {plank,angle}=sill
 for(let i=0;i<=20;i++){
  const offset=plank.length*(i/20-.5)
  const q=plank.q+offset*Math.cos(angle)-plank.thick/2*Math.sin(angle)
  const h=plank.y+offset*Math.sin(angle)+plank.thick/2*Math.cos(angle)
  eq(sill.sample(q),h)
 }
 assert.ok(Number.isNaN(sill.sample(0)))
})
function route(points){
 for(let j=1;j<points.length;j++){
  const [a,b]=points[j-1],[c,d]=points[j]
  const n=Math.ceil(Math.hypot(c-a,d-b)/.046)
  for(let i=0;i<n;i++){
   const x=a+(c-a)*i/n,z=b+(d-b)*i/n
   assert.ok(passable(surface,x,z,x+(c-a)/n,z+(d-b)/n),'挡在 '+x+','+z)
  }
 }
}
test('实装所有邻居及钵后出后门、回来、登两张窗板，窗外、住户及墙脚止步',()=>{
 for(const path of [
  [[15.55,30],[17.68,30.09],[18.89,30.33]],
  [[24,-42.1],[24,-40.89],[23.43,-40.23],[23.43,-39.03]]
 ]){
  route(path);eq(surface(...path.at(-1)),1.034)
  route(path.reverse());eq(surface(...path.at(-1)),bank)
 }
 for(const xy of [[18.82,30],[19.18,30.33],[24,-39.31],[16.37,29.23]])assert.ok(Number.isNaN(surface(...xy)))
})
test('柳窝可见伸、让、再靠近；离镜错过中间动作也能跟上，不补响',()=>{
 const {ginger:g,white:w}=at
 const wrist=g.wrists[1].geometry.attributes.position
 near(0,-36,-7)
 const base=wrist.array.slice(),z=w.root.position.z
 near(1.51,-36,-7)
 assert.notDeepEqual(base,wrist.array)
 eq(w.root.position.z,z)
 near(2.77,-36,-7)
 assert(w.root.position.z<z)
 const after=sounds.length
 near(5,24,-40);near(8.9,-36,-7)
 assert(w.root.position.z>z)
 assert(w.head.position.y<w.rest.y)
 assert.equal(sounds.length,after)
 near(13,-36,-7)
 assert.deepEqual(wrist.array,base)
})
test('暂停与跳时不重放声响，跨圈能触发一次',()=>{
 assert(!crossed(2,2,11,2))
 assert(crossed(10.94,11.12,11,.1))
 assert(!crossed(0,8,11,6))
 assert.equal(hold(9,1,2,5,9),0)
})
test('伸爪的猫有支点，桶下的小猫后探出，重复采样不漂移',()=>{
 const {tap,hidden}=at
 const track=tap.wrists[0].geometry.attributes.position
 near(0,45,36)
 const before=track.array.slice(),rest=hidden.root.position.x
 near(1.2,45,36)
 assert.equal(rest,hidden.root.position.x)
 const atReach=track.array.slice()
 assert.notDeepEqual(before,atReach)
 let shoulder=0
 for(let i=2;i<before.length;i+=3)if(before[i]<-.025){
  eq(before[i],atReach[i]);shoulder++
 }
 assert(shoulder)
 near(3,45,36);assert(hidden.root.position.x>rest)
 near(11.9,45,36);assert.deepEqual(track.array,atReach)
})

test('橘猫等白猫挨过来才睁眼，两只脚下始终有地',()=>{
 const {ginger,white}=at
 const eyes=ginger.head.children[0]
 near(5.1,-36,-7)
 const rest=white.root.position.z
 assert(!eyes.visible)
 near(6.95,-36,-7)
 assert(white.root.position.z>rest)
 assert(!eyes.visible)
 near(8.1,-36,-7)
 assert(eyes.visible)
 assert(ginger.head.position.y>ginger.rest.y)
 for(const a of [ginger,white]){
  const {x,y,z}=a.root.position
  eq(y,surface(x,z))
 }
})
test('莲子离孔、脱爪、落到草上，另一爪在滚动方向拦一次',()=>{
 const seed=scene.getObjectByName('莲子'),paw=at.pod.wrists[0]
 const atTime=t=>{
  near(t,57,74)
  return seed.position.clone()
 }
 const start=atTime(0),top=atTime(2.57),fall=atTime(2.67),ground=atTime(4.41)
 assert(top.y>start.y+.035)
 eq(top.y-fall.y,.04905)
 eq(ground.y,bank+.009)
 assert(ground.z>start.z+.04)
 const v=new T.Vector3(),vertices=paw.geometry.attributes.position
 paw.updateWorldMatrix(true,false)
 let gap=Infinity
 for(let i=0;i<vertices.count;i++){
  v.fromBufferAttribute(vertices,i).applyMatrix4(paw.matrixWorld)
  gap=Math.min(gap,ground.distanceTo(v))
 }
 assert(gap<.021,'拦爪距莲子中心 '+gap)
})
test('画纸上笔迹逐段留下，随后旧纸让位',()=>{
 const sheet=scene.getObjectByName('在画的云')
 function strokes(t){
  near(t,24,-40)
  return sheet.children.slice(1).filter(m=>m.visible).length
 }
 assert(strokes(1)<strokes(4))
 assert.equal(strokes(8.7),24)
 assert.equal(strokes(12.4),24)
 assert(sheet.position.x<-.29)
 assert(strokes(15)<5)
 const old=scene.getObjectByName('留下的云')
 for(const t of [13.8,13.84,14.02,15,28.1,42.3]){
  strokes(t)
  const ink=old.children.slice(1)
  assert.equal(ink.length,24,'留下的云不能只复制空纸')
  assert(old.visible&&ink.every(m=>m.visible))
  assert.deepEqual(ink.map(m=>m.position.toArray()),sheet.children.slice(1).map(m=>m.position.toArray()))
  const surface=old.children[0]
  assert(ink.every(m=>m.position.y>surface.position.y+surface.scale.y/2))
 }
})

test('檐下沿石径走到柳根，从青帘进竹荫，两条路可原途返回',()=>{
 for(const path of [willowRoute,bambooRoute.slice(0,8)]){
  route(path)
  route(path.slice().reverse())
 }
})
test('原稿的桥头与新增摊台同时成立，猫能从街面登上摊前长凳',()=>{
 route([[-37,-4],[-26.9,-4],[-26.56,-4],[-26.56,-6.76]])
 eq(surface(-26.56,-6.76),bank+.233)
 assert(Number.isNaN(surface(-27,-7)))
})
test('拨莲时真正够到，收回后能看见同一处空孔',()=>{
 const seed=scene.getObjectByName('莲子')
 for(const t of [1.53,2.21,2.57]){
  near(t,57,74)
  const v=new T.Vector3(),p=at.pod.wrists[1]
  p.updateWorldMatrix(true,false)
  const vertices=p.geometry.attributes.position
  let gap=Infinity
  for(let i=0;i<vertices.count;i++){
   v.fromBufferAttribute(vertices,i).applyMatrix4(p.matrixWorld)
   gap=Math.min(gap,seed.position.distanceTo(v))
  }
  assert(gap<=.013,'托爪距莲子中心 '+gap)
 }
})
test('早市按盏耳逐段量爪，先抵住再送，松爪后鱼白汤留在小猫跟前',()=>{
 const bowl=scene.getObjectByName('同一盏鱼白汤')
 const rim=bowl.children[2],wrist=at.bowl.wrists[1],p=wrist.geometry.attributes.position
 const point=new T.Vector3(),ear=new T.Vector3()
 const distances=t=>{
  near(t,-27,-6.7)
  rim.getWorldPosition(ear);wrist.updateWorldMatrix(true,false)
  let gap=Infinity
  for(let i=0;i<p.count;i++)gap=Math.min(gap,point.fromBufferAttribute(p,i).applyMatrix4(wrist.matrixWorld).distanceTo(ear))
  return gap
 }
 for(const start of [2.35,13.6])for(let offset=0;offset<=3;offset+=.2){
  const gap=distances(start+offset)
  assert(gap<.023,'掌与盏耳中心相距 '+gap)
 }
 distances(6.4);const z=bowl.position.z
 distances(11);eq(bowl.position.z,z)
})
import {laneLife} from './riverhomes.js'
test('陶片随风转动，窗内和对门先后眨眼，两处小猫各有花色',()=>{
 const host=animals.find(a=>a.root.userData.neighbour==='ceramic')
 const other=animals.find(a=>a.root.userData.verge===-38.67)
 const clay=scene.getObjectByName('橘帘下的陶片')
 assert.notEqual(at.white.coat,at.small.coat)
 near(2.6,-40,-9)
 assert(Math.abs(clay.rotation.x)>.38)
 near(3.3,-40,-9)
 assert(other.head.rotation.x<-.36)
 near(6.35,-40,-9)
 assert(!host.head.children[0].visible&&other.head.children[0].visible)
 near(8,-40,-9)
 assert(host.head.children[0].visible&&!other.head.children[0].visible)
})

import {summerSound} from './sound.js'
test('柳窝原地回身，身边水汊与柳枝各自换边。橘帘一阵风里两声入耳，走远不补响',()=>{
 const pans=[],notes=[]
 const param=()=>({value:0,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},
  linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}})
 const node=()=>({gain:param(),frequency:param(),Q:param(),playbackRate:param(),connect(to){return to},start(){},stop(){}})
 const ctx={
  currentTime:0,destination:{},createGain:node,createBiquadFilter:node,createBufferSource:node,
  createBuffer:(_,n)=>({duration:n/24000,getChannelData:()=>new Float32Array(n)}),
  createStereoPanner(){const pan=param();pans.push(pan);return {...node(),pan}},
  createOscillator(){const o=node();o.start=t=>notes.push([o.frequency.value,t]);return o}
 }
 const s=summerSound(),eye=new T.PerspectiveCamera()
 s.windProfile({},param(),ctx)(true)
 const at=(x,z,t)=>s.update(x,z,1,t,eye,t)
 at(-35.69,-7.28,1)
 const left=pans.map(p=>p.value)
 eye.rotation.y=Math.PI;eye.updateMatrixWorld()
 at(-35.69,-7.28,1.23)
 const flipped=pans.filter((p,i)=>Math.abs(left[i])>.24&&Math.abs(left[i]+p.value)<1e-5)
 assert(flipped.length>=2)
 at(-40.37,-9.415,2.2);at(-40.37,-9.415,2.46);at(-40.37,-9.415,2.6)
 assert.deepEqual(notes.map(n=>n[0]),[1172,2521,978,2024])
 assert(notes[2][1]>notes[0][1])
 at(-27,-4,19.88);at(-27,-4,20.12);at(-40.37,-9.415,20.51)
 assert.equal(notes.length,4)
})
for(const [name,a,frames] of [
 ['柳窝白猫',at.white,130],
 ['巷口三花',animals.find(a=>a.root.userData.verge===-38.67),176],
 ['对窗花猫',animals.find(a=>a.root.userData.neighbour==='ceramic'),176]
])test(name+'转头期间，鼻尖、眼珠和胡须根不能藏在自己的肩膀里',()=>{
 const p=new T.Vector3(),v=new T.Vector3(),cast=new T.Raycaster()
 const self=a.root.children.filter(o=>o.isMesh&&o!==a.head&&!o.material.transparent)
 const failures=[]
 for(let frame=0;frame<frames;frame++){
  const t=frame/10
  near(t,-36,-7)
  a.root.updateMatrixWorld(true)
  for(const pt of [[0,-.016,.116],[.044,.006,.102],[-.044,.006,.102],[.02,-.027,.11],[-.02,-.027,.11]]){
   p.set(...pt).applyMatrix4(a.head.matrixWorld)
   v.set(0,0,1).transformDirection(a.head.matrixWorld)
   cast.set(p.clone().addScaledVector(v,.06),v.negate())
   if(cast.intersectObjects(self,false).some(h=>h.distance<=.06)){failures.push(frame);break}
  }
 }
 assert.deepEqual(failures,[])
})
