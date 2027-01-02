import test from 'node:test'
import assert from 'node:assert/strict'
import {measure} from './尺度.mjs'
import {body,metres,catFrame,metrics} from './世界.js'
import {footings} from './坡基.js'
import {hull} from '../猫冬城/river.js'
import {size} from '../迟城/atlas.js'
import {vessels} from '../两江城/vessels.js'
const near=(a,b)=>assert(Math.abs(a-b)<.00001,a+' vs '+b)
test('尺度缺原件不回退，五地坐标可往返',()=>{
 assert.throws(()=>measure(''))
 assert.throws(()=>metres('待核',[1]))
 for(const name in metrics)near(metres(name,[1/metrics[name]])[0],1)
 const [w,h,l]=catFrame('猫冬城',.448,.9,.55)
 const values=metres('猫冬城',[w*.448,h*.55,l*.9])
 ;[body.head,body.shoulder,body.length].forEach((n,i)=>near(values[i],n))
})
test('寒爪江船体长宽、迟城与两江城渡船读同一条目',()=>{
 const mesh=hull();mesh.computeBoundingBox()
 const {max,min}=mesh.boundingBox
 const [length,width]=metres('猫冬城',[max.z-min.z,max.x-min.x])
 near(length,body.ferry.length);near(width,body.ferry.width)
 assert.deepEqual(Object.values(vessels.ferry),size.ferry)
})
test('从平地到斜坡，基顶贴地板，木柱上下有承托',()=>{
 for(const m of Object.values(metrics))for(const slope of [0,.21,.74,-.63]){
  const ground=(x,z)=>-.16/m+slope*(x+.5*z)
  const parts=[]
  const p=footings(4/m,3/m,m,ground,(...v)=>parts.push(v))
  assert.equal(p.nx,slope?2:1)
  const [cap,...below]=parts
  near(cap[1]+cap[4]/2,0)
  assert(parts.every(v=>v.every(Number.isFinite)&&v.slice(3,6).every(n=>n>0)))
  if(!slope)assert.equal(below.length,1)
  for(const [x,y,z,w,h,d,c] of below)if(c===0x584034){
   const pad=below.find(a=>a[0]===x&&a[2]===z&&a[3]>w&&a[6]===0x756a5e)
   assert(pad);near(pad[1]+pad[4]/2,y-h/2)
   assert(pad[1]-pad[4]/2<ground(x,z))
   near(y+h/2,-(.092+.17)/m)
  }
 }
 assert.throws(()=>footings(3,3,1,()=>NaN,()=>{}))
})
import {entrySteps} from './坡基.js'
test('门阶从平门槛落向斜巷，过陡的地块标记复核',()=>{
 for(const m of Object.values(metrics)){
  const pieces=[],land=(v,u)=>-.33/m-.13*v+.07*u
  const plan=entrySteps(m,land,.62/m,(...p)=>pieces.push(p))
  assert(!plan.review&&plan.n===4)
  const last=pieces.at(-1)
  near(last[1]+last[4]/2-plan.rise/m,land(last[2]+last[5]/2,0))
  assert(entrySteps(m,v=>-1/m-v,.6/m,()=>{}).review)
 }
})

import {readFileSync} from 'node:fs'
test('越界船长、超排水预算、过窄跳板均阻断建模',()=>{
 const doc=readFileSync(new URL('../../../01_世界/器物设定/南国底层器物设定_v0.1.md',import.meta.url),'utf8')
 assert.throws(()=>measure(doc.replace('1.80×0.64×0.28','2.00×0.64×0.28')),/超出/)
 assert.throws(()=>measure(doc.replace('32 | 16 | 0.58','32 | 1600 | 0.58')),/排水预算/)
 assert.throws(()=>measure(doc.replace('宽 0.60 m，厚 4 cm','宽 0.45 m，厚 4 cm')),/负篓/)
})

import {insetEye,blinkAt} from './资产库/猫颜.mjs'
import {neighbourhood} from './沿路安家.js'
test('三地旧模型共用眼眶，左右眼沿颊面贴合，高光与瞳孔同组',()=>{
 const pair=[-1,1].map(side=>{
  const rows=[]
  insetEye((...p)=>rows.push(p),side,.088,.012,.177,.044,0xb29a4f)
  assert.equal(rows.length,5)
  for(const p of rows)assert(p.every(Number.isFinite)&&p.slice(3,6).every(n=>n>0))
  assert(rows[3][2]>rows[2][2]&&rows[2][2]>rows[0][2])
  return rows
 })
 for(let i=0;i<3;i++){
  near(pair[0][i][0],-pair[1][i][0])
  near(pair[0][i][7],-pair[1][i][7])
 }
 near(blinkAt(1.5,0),0);near(blinkAt(2,0),1)
})
test('深门坪通道不能被后建的邻居截断，原有屋墙也能阻止选址',()=>{
 const street={points:[[-1,0],[0,0],[1,0]],width:1,side:-1}
 const plan=existing=>neighbourhood({seed:()=>.25,dry:()=>true,existing,frontage:()=>6})
 const old={x:0,z:-3,w:2,d:2,r:1.5,yaw:0}
 const blocked=plan([old])
 blocked.settle(street,1)
 assert.equal(blocked.homes.length,0)
 const village=plan([])
 village.settle(street,1)
 assert.equal(village.homes.length,1)
 assert(village.near(0,-3,.2))
 assert(!village.blocked(0,-3))
})
