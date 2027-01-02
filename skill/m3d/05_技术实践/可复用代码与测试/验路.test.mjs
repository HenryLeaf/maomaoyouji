import test from 'node:test'
import assert from 'node:assert/strict'
import {surveyedGrid,sweep,trace} from './验路.mjs'

test('量实际三角面，不拿四角平均值或制图公式顶替',()=>{
 const p=[[0,0,0],[1,0,0],[0,0,1],[1,1,1]]
 const g=array=>surveyedGrid({attributes:{position:{count:p.length,getX:i=>p[i][0],getY:i=>p[i][1],getZ:i=>p[i][2]}},index:{array}},1,1)
 const a=g([0,2,1,2,3,1])
 assert.equal(a(.5,.5),0)
 assert.equal(a(1,1),1)
 assert.equal(g([0,3,1,0,2,3])(.5,.5),.5)
 assert.throws(()=>a(1.002,.5))
})
test('故意把障碍放在终点外舷，中心线会漏检',()=>{
 const path={length:1,step:.34,at:z=>({x:0,z,yaw:0}),margin:(x,z)=>x>.3&&z>.99?-.1:1}
 assert.equal(sweep({...path,marks:[[0,0]]}).clearance,1)
 const hit=sweep({...path,marks:[[0,0],[.4,0]]})
 assert.equal(hit.clearance,-.1)
 assert.equal(hit.s,1)
 assert.throws(()=>sweep({...path,marks:[[0,0]],margin:()=>NaN}))
 assert.throws(()=>sweep({...path,step:0}))
})
test('只去不回、两端都能落脚但途中被挡，分别失败',()=>{
 const p=[[0,0],[1,0],[1,.5]]
 assert.equal(trace(p,.1,(x,z,X)=>X>=x).ok,true)
 assert.equal(trace(p.slice().reverse(),.1,(x,z,X)=>X>=x).ok,false)
 assert.equal(trace(p,.1,(x,z,X)=>Math.abs(X-.5)>.04).ok,false)
})

test('跨区后理论格线与实际顶点相差一丝，仍命中真正托住脚的面',()=>{
 const g=surveyedGrid({attributes:{position:{count:6,getX:i=>[1024,1024.3333740234375,1024.6666259765625][i%3],getY:i=>i%3===1?1:0,getZ:i=>i<3?0:1}},index:{array:[0,3,1,3,4,1,1,4,2,4,5,2]}},2,1)
 assert(g(1024.33335,.5)>.999)
})
