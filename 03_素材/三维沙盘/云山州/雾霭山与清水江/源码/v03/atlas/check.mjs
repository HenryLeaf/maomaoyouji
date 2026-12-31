// Run after the terrain build. No browser or network access required.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {centerline,stair,tread,spacing,streetPoint} from './street.js'
import {populate,touchCat} from './cats.js'
import {frames,frameFar} from './frames.js'
import {quays} from './quays.js'
import {layoutPins} from './scenic-map.js'
import {workshop,lowerStreet} from './architecture.js'
import {town} from './town.js'

const world=JSON.parse(readFileSync(new URL('./data.json',import.meta.url),'utf8'))
const cx=centerline(world.roads[0][0])
const scene=new T.Scene(),fair=new T.Group(),animals=[]
scene.add(fair)
populate(scene,fair,animals,cx,tread)
assert.equal(animals.filter(a=>a.root.parent===fair).length,10)
assert.equal(animals.filter(a=>a.root.parent===scene).length,8)

const {zone,objects}=workshop(scene,[])
lowerStreet(zone,cx,tread)
const {morning,evening,subjects}=quays(scene,zone,animals,cx,tread,(_,y)=>stair(y))
assert.equal(morning.children.length,4)
assert.equal(evening.children.length,7)
assert.equal(frames.length,8)
assert.equal(new Set(frames.map(f=>f.shot.slice(0,3).join())).size,8)
assert.equal(frames.filter(f=>f.night).length,2)
scene.updateMatrixWorld(true)
// Every scenic label belongs to a distinct actor in the shared world.
const anchors=frames.map(f=>subjects[f.site])
assert.equal(new Set(anchors).size,frames.length)
assert.equal(subjects.pier.parent,morning)
assert.equal(subjects.boat.parent,evening)
for(const [i,actor] of anchors.entries()){
 const [x,h,n]=frames[i].shot
 assert(animals.some(a=>a.root===actor))
 assert(actor.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(x,h,-n))<13)
}
// The six waterside locations nearly coincide at town scale. Even in the
// limiting case, labels must fit above the picker without covering each other.
const cluster=frames.map((_,id)=>({id,x:160,y:211,inView:true}))
for(const [width,top,bottom,w,h] of [[320,70,420,99,34],[667,63,240,99,34],[1200,98,592,141,43]]){
 const pins=layoutPins(cluster,width,top,bottom,w,h)
 assert.equal(pins.length,frames.length)
 for(const item of pins){
  assert(item.left>=w/2 && item.left+w/2<=width)
  assert(item.center>=top+h/2 && item.center+h/2<=bottom)
  for(const other of pins)if(other.id!==item.id){
   assert(Math.abs(item.left-other.left)>=w||Math.abs(item.center-other.center)>=h)
  }
 }
}
for(const {group} of objects){
 const box=new T.Box3().setFromObject(group)
 assert(!box.isEmpty() && Number.isFinite(box.max.length()))
}
for(const {shot,name} of frames){
 const [x,h,y,u,v,n,fov]=shot
 assert(fov>20 && fov<75 && shot.every(Number.isFinite))
 const ray=new T.Raycaster(new T.Vector3(x,h,-y),new T.Vector3(u-x,v-h,y-n).normalize(),0,.35)
 assert.equal(ray.intersectObjects(objects.map(o=>o.group)).length,0,name+' lens obstruction')
}

// The street camera must reach the actual summit in terrain.js. Check the
// vertical crop, atmospheric transmission and the line through the eaves.
{
 const frame=frames[0]
 assert(frame.mountain)
 const [x,h,y,u,v,n,fov]=frame.shot
 const eye=new T.PerspectiveCamera(fov,16/9,.075,frameFar(frame,false))
 eye.position.set(x,h,-y)
 eye.lookAt(u,v,-n)
 eye.updateMatrixWorld()
 const summit=new T.Vector3(0,2500,-3280)
 const p=summit.clone().project(eye)
 assert(Math.abs(p.x)<.4 && p.y>.1 && p.y<.9 && p.z<1,'summit out of frame')
 const distance=summit.distanceTo(eye.position)
 assert(Math.exp(-((distance*frame.fog)**2))>.5,'summit lost in fog')
 const ray=new T.Raycaster(eye.position,summit.sub(eye.position).normalize(),eye.near,distance)
 assert.equal(ray.intersectObjects(objects.map(o=>o.group)).length,0,'summit blocked by street geometry')
}

// Sample both the model's stair spacing and the moving eye between treads.
for(let j=1;j<=640;j++){
 const rise=tread(j*spacing)-tread((j-1)*spacing)
 assert(rise>=0 && rise<=.100001,'unexpected rise at step '+j)
}
assert(Math.abs(tread(186)-world.levels[0])<.06,'gap at the mountain trail')
scene.updateMatrixWorld(true)
const cats=animals.flatMap(a=>[a.head,a.body].map(o=>new T.Box3().setFromObject(o)))
for(let j=30;j<=1850;j++){
 const y=j/10,eye=streetPoint(y,cx)
 assert(eye.y-tread(y)>.24 && eye.y-tread(y)<.48,'eye height at '+y)
 assert(cats.every(box=>box.distanceToPoint(eye)>.09),'camera clips a cat at '+y)
}

// Close-ups are relative to their local floor. Stand in for the terrain raster.
const stops=town(scene,world,(_,y)=>stair(y),stair,cx,animals)
scene.updateMatrixWorld(true)
assert.equal(stops.length,15)
assert.equal(animals.length,72)
assert.equal(new Set(animals.map(a=>a.coat)).size,13)
const stop=name=>stops.find(s=>s.name.startsWith(name))
const residents=name=>animals.filter(a=>a.root.parent===stop(name).root)
for(const [name,coats] of [
 ['竹器铺',['honey']],['借晒',['patches']],['鱼市',['socks']],['木作铺',['grey','tux','ginger']]
])assert.deepEqual(residents(name).map(a=>a.coat),coats)

for(const name of ['竹器铺','鱼市']){
 const [a]=residents(name)
 const head=a.head.getWorldPosition(new T.Vector3())
 const origin=head.clone().add(new T.Vector3(0,.12,1))
 const ray=new T.Raycaster(origin,head.sub(origin).normalize())
 const react=touchCat([a],ray)
 assert(react(.6))
 assert.equal(a.head.rotation.z===0,a.asleep)
 assert.notEqual(a.tail.rotation.y,0)
 assert.equal(react(3),false)
 assert.equal(a.head.rotation.y,a.look)
}
const middle=residents('木作铺')[0].head
const initial=middle.position.clone()
const play=stop('木作铺').interact()
assert(play(.6) && middle.position.y<initial.y)
assert.equal(play(3),false)
assert(middle.position.equals(initial))
for(const name of ['出山集','竹林','后街客栈']){
 const react=stop(name).interact()
 assert(react(.4))
 assert.equal(react(3),false)
}
console.log('山下镇 · 坡街、猫群与近景交互检查通过')
