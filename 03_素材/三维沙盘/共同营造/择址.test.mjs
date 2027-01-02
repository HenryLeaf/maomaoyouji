import test from 'node:test'
import assert from 'node:assert/strict'
import {bed,outlook,settleInOrder} from './资产库/依院成村.mjs'
test('换爱好就换岸，先来者保住位置，水线不能靠高分越过',()=>{
 const options=[{x:-1},{x:1},{x:3}]
 const run=p=>settleInOrder({requests:[{phase:2,preference:p,options},{phase:1,preference:p,options}],
  permit:(h,all)=>h.x===3?'水':all.some(a=>h.x===a.x)?'旧宅':null,
  compare:(h,_,r)=>({value:h.x*r.preference})})
 assert.deepEqual(run(1).settled.map(h=>h.x),[1,-1])
 assert.deepEqual(run(-1).settled.map(h=>h.x),[-1,1])
 assert.deepEqual(run(1).rejected,{水:2,旧宅:1})
})
test('宅角触水，转向后通过。薄墙也能遮住旧窗',()=>{
 const h={x:0,z:0,w:4,depth:2,yaw:0},sample=()=>bed(h,x=>x,(_,z)=>z>-1.5)
 assert.equal(sample().rise,4);h.yaw=Math.PI/2;assert.equal(sample(),null)
 const see=(height,roofs)=>outlook([0,1,0],[0,1,5],height,roofs,1)
 assert.equal(see(()=>0,[]),'可见')
 assert.equal(see(()=>0,[{x:0,z:2.5,half:[1,.01],top:2}]),'屋顶')
 assert.equal(see(()=>2,[]),'地形')
})
