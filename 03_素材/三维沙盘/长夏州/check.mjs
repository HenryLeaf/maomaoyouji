import {river,spans,bank,creek,height,shore,surface,passable,deck,blocks} from './map.js'
import {villages} from './villages.js'
import {dimensions as body} from '../共同营造/尺度.mjs'
import {strict as assert} from 'node:assert'
function no(...args){
 for(const v of args.flat())if(typeof v!=="string")assert(Number.isFinite(v),"静态构件出现无效坐标或尺寸 "+args)
 return {userData:{}}
}
const homes=villages({box:no,ball:no,put:no,beam:no},no)
import {summer} from './grove.js'
summer({box:no,ball:no,put:no,beam:no},no)
function walk(x,z,X,Z){
 const n=Math.ceil(Math.hypot(X-x,Z-z)/.04)
 let px=x,pz=z
 for(let i=1;i<=n;i++){
  const a=x+i*(X-x)/n,b=z+i*(Z-z)/n
  assert(passable(surface,px,pz,a,b),'blocked '+a+','+b)
  px=a;pz=b
 }
}
import {plan} from './banks.js'
const town=plan()
assert.equal(homes.filter(o=>o.studio).length,5)
assert.equal(homes.filter(o=>o.studio&&o.x<0).length,3)
assert(town.homes.filter(o=>!o.kind).length>=130)
for(const z of spans){
 walk(46,z,68.5,z)
 assert(deck(54,z)-.17>body.family.depth-body.family.draft+.36)
}
walk(46,18,46,66);walk(68.5,18,68.5,66)
walk(0,-41,0,-7)
for(let z of [-4,6])walk(-37,z,-27,z)
let distance=0
for(let z=11;z<=73;z+=.05){
 const x=creek(z),dx=creek(z+.05)-x,r=Math.atan2(dx,.05)
 if(z>=18&&z<66)distance+=Math.hypot(dx,.05)
 for(let side of [-1,1])for(let end of [-1,1]){
  const u=side*body.family.width/2,v=end*body.family.length/2
  assert(height(x+u*Math.cos(r)+v*Math.sin(r),z-u*Math.sin(r)+v*Math.cos(r))<-body.family.draft-.1)
 }
}
assert(distance>48)
for(let x=-57;x<=-7;x+=.1){
 for(let lane=0;lane<4;lane++){
  const z=river(x)+6-lane*3.8
  assert(shore(x,z)<-body.passenger.width)
 }
}
console.log(homes.length+' 处旧街宅址 · 四桥水路 '+distance.toFixed(1)+' 米，西埂 48 米，过桥与航道检查通过')
// Enter from the back and return to ground under the window.
walk(16.21,30,18.2,30);walk(18.2,30,16.21,30)
walk(24,-41.95,24,-39.57);walk(24,-39.57,24,-41.95)
assert(!Number.isFinite(surface(17,29.2)))
assert(!Number.isFinite(surface(24.75,-41.2)))
import {farewell} from './map.js'
for(const sign of [-1,1]){
 let prev
 for(let k=0;k<6200;k++){
  const f=farewell(sign===1?11+k*.01:73-k*.01,sign)
  assert(Number.isFinite(surface(f.x,f.z)))
  if(prev)assert(Math.hypot(f.x-prev.x,f.z-prev.z)<.023,'送船小猫跳过了一段路')
  prev=f
 }
 for(const z of spans){
  const f=farewell(z,sign)
  assert(!f.running&&Math.abs(f.z-z)<.3&&f.x>50)
 }
}
import {local as stops} from './stops.js'
const [bx,,bz]=stops[1][2]
assert(surface(bx,bz)>bank&&surface(bx,bz)===deck(bx,bz),'送别机位应落在桥面')
walk(-40,-7.39,-40,-17)
