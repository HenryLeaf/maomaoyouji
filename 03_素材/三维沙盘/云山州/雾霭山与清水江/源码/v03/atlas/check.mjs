// Run after the terrain build. No browser or network access required.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {viewMotion} from './movement.js'
import {centerline,street,stair,tread,spacing,streetPoint} from './street.js'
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
// Keyboard movement follows the live lens. No GPU or operating-system
// key repeat is needed, even for a tap between two animation frames.
{
 const camera=new T.PerspectiveCamera()
 const controls=new OrbitControls(camera)
 const motion=viewMotion(controls,{state:{active:false}},()=>{})
 const V=T.Vector3
 const key=(k,shiftKey=false)=>({key:k,code:'Key'+k.toUpperCase(),shiftKey})
 const close=(a,b)=>assert(a.distanceTo(b)<1e-7,a.toArray()+' vs '+b.toArray())
 function aim(dir){
  controls.target.copy(camera.position).add(dir)
  controls.update()
 }
 camera.position.set(2,4,-5)
 for(const direction of [new V(1,1,0),new V(-2,-1,3),new V(.01,4,.01)]){
  aim(direction)
  const start=camera.position.clone(),to=controls.target.clone()
  for(const [k,x,z] of [['w',0,-1],['s',0,1],['a',-1,0],['d',1,0]]){
   const before=camera.position.clone(),delta=new V(x,0,z).applyQuaternion(camera.quaternion)
   motion.down(key(k),0)
   motion.up(key(k),100)
   close(camera.position,before.addScaledVector(delta,.36))
  }
  close(camera.position,start)
  close(controls.target,to)
 }
 aim(new V(0,0,-1))
 const start=camera.position.clone()
 motion.down(key('w'),0)
 for(let i=1;i<=5;i++)motion.tick(20*i)
 aim(new V(1,0,0))
 motion.tick(200)
 close(camera.position,start.add(new V(.36,0,-.36)))
 motion.down(key('d'),200)
 motion.tick(300)
 assert(Math.abs(camera.position.distanceTo(start)-.36)<1e-7)
 motion.clear()
 const stopped=camera.position.clone()
 motion.down({...key('w'),repeat:true},301)
 motion.tick(400)
 close(camera.position,stopped)
 motion.down(key('e',true),400)
 motion.up(key('e',true),500)
 close(camera.position,stopped.add(new V(0,1.44,0)))
 motion.down(key('q'),500)
 motion.up(key('q'),500)
 assert(camera.position.y<stopped.y)
 camera.position.y=.13
 motion.down(key('q'),600)
 motion.up(key('q'),700)
 assert(Math.abs(camera.position.y-.12)<1e-7)
 camera.position.set(0,-9,10)
 controls.target.set(0,5,0)
 controls.update()
 assert(Math.abs(camera.position.y-.12)<1e-7)
 const atWater=camera.position.clone()
 motion.down(key('a'),0)
 motion.up(key('a'),100)
 close(camera.position,atWater.add(new V(-.36,0,0)))
 const map=controls.object=new T.OrthographicCamera(-10,10,10,-10)
 map.position.set(100,100,0)
 controls.target.set(0,0,0)
 controls.update()
 motion.down(key('w'),0)
 motion.up(key('w'),100)
 close(map.position,new V(99.36,100,0))
 assert(!motion.down(key('q'),100))
}

// Taking over while running must not jump back to the route on a drag.
{
 const els={play:{},turn:{},progress:{setAttribute(){}}},events={}
 globalThis.document={getElementById:id=>els[id],addEventListener(){}}
 const canvas={clientHeight:600,addEventListener(k,cb){events[k]=cb},setPointerCapture(){}}
 const cam=new T.PerspectiveCamera()
 const walk=street(cam,canvas,cx,()=>{},()=>{})
 const move=viewMotion(new OrbitControls(cam),walk,()=>{})
 walk.start(49,1,true)
 const home=cam.position.clone(),fwd=cam.getWorldDirection(new T.Vector3())
 const right=new T.Vector3(1,0,0).applyQuaternion(cam.quaternion)
 const w={key:'w'}
 move.down(w,0)
 move.tick(100)
 assert(walk.state.free&&!walk.state.playing)
 const point=home.clone().addScaledVector(fwd,.36)
 assert(cam.position.distanceTo(point)<1e-7)
 events.pointerdown({isPrimary:true,clientX:0,clientY:0})
 events.pointermove({isPrimary:true,clientX:200,clientY:-40})
 const turned=cam.getWorldDirection(new T.Vector3())
 assert(turned.dot(right)>0&&turned.y>fwd.y)
 assert(cam.position.distanceTo(point)<1e-7)
 move.up(w,200)
 assert(cam.position.distanceTo(point.addScaledVector(cam.getWorldDirection(fwd),.36))<1e-7)
 walk.toggle()
 walk.tick(300)
 assert(!walk.state.free&&walk.state.playing&&cam.position.distanceTo(home)<1e-7)
 const ahead=cam.getWorldDirection(new T.Vector3())
 events.pointerdown({isPrimary:true,clientX:0,clientY:0})
 events.pointermove({isPrimary:true,clientX:-120,clientY:55})
 const afterDrag=cam.getWorldDirection(new T.Vector3())
 assert(afterDrag.dot(right)<0&&afterDrag.y<ahead.y)
 delete globalThis.document
}
console.log('山下镇 · 视角移动、坡街、猫群与近景交互检查通过')

// 无需点击也能低头。途中离镜与一直在场应得到同一姿态，不积累转角。
{
 const shop=stop('木作铺')
 const angles=(t,dark=false)=>{
  shop.idle(t,dark)
  return residents('木作铺').flatMap(a=>[a.head.rotation.x,a.head.rotation.y,a.tail.rotation.y])
 }
 const away=angles(23)
 for(let t=0;t<23;t+=.13)angles(t)
 assert.deepEqual(angles(23),away)
 assert.notDeepEqual(angles(23,true),away)
 assert.notDeepEqual(angles(24),angles(27))
 const beforeTouch=angles(28),afterExpiry=angles(34)
 let heard=[]
 const release=shop.interact(null,24,kind=>heard.push(kind))
 release(3)
 assert.deepEqual(heard,['curl'])
 assert.notDeepEqual(angles(28),beforeTouch)
 assert.deepEqual(angles(34),afterExpiry)
}
