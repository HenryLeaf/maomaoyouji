import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {body,metrics} from '../共同营造/世界.js'
import {tiledRoof,ward,roofwright} from './roofscape.js'

test('The centre ridge and the four raised corners survive both detail levels',()=>{
 for(const detailed of [true,false]){
  const g=tiledRoof(detailed),p=g.attributes.position
  assert(p.array.every(Number.isFinite))
  const top=(x,z)=>{
   const points=[]
   for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i)-x)<1e-6&&p.getZ(i)===z)points.push(p.getY(i))
   return Math.max(...points)
  }
  assert(top(detailed?.68:.62,0)>.8)
  for(const a of [-1,1])for(const b of [-1,1])assert(top(a,b)>.28)
  assert.equal(g.attributes.band.count,p.count)
 }
})
test('Street identity and details are independent of generation order',()=>{
 const examples=[[1,-124],[-22,22],[-12,114],[213,49],[-238,164],[0,554]]
 assert.equal(new Set(examples.map(([x,y])=>ward(x,y))).size,examples.length)
 const rows=[],record=(...a)=>rows.push(a)
 const {dress}=roofwright({put:record,box:record,beam:record,post:record})
 const draw=([x,y])=>{
  rows.length=0
  dress(x,y,0,6,4,6,0,'house')
  assert(rows.flat(2).every(v=>typeof v==='string'||Number.isFinite(v)))
  return JSON.stringify(rows)
 }
 const first=examples.map(draw)
 assert.deepEqual(examples.slice().reverse().map(draw).reverse(),first)
})
test('Turning a head preserves its width, depth and height in world space',async()=>{
 globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
 const {resident}=await import('./residents.js')
 for(const [coat,pose,size,elder] of [['ginger','stand',1,false],['smoke','belly',1,true],['calico','sit',.67,false],['snow','curl',1,false]]){
  const {head}=resident(new T.Scene(),new T.Vector3(),{coat,pose,size,elder,cloth:0x398d70})
  const axes=()=>head.getWorldScale(new T.Vector3()).multiply(new T.Vector3(.386,.316,.326))
  const original=axes()
  assert(original.y/original.x>.88&&original.z/original.x>.92)
  if(coat==='ginger')assert(Math.abs(original.x*metrics.衔蝉城-body.head)<1e-7)
  for(const angle of [-1.57,-.75,0,.9,1.57]){
   head.rotation.y=angle
   head.rotation.x=angle*.2
   assert(axes().distanceTo(original)<1e-6)
  }
 }
})
