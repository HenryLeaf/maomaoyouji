import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {headFrame} from './finishes.js'
import {body,catFrame,metrics} from '../共同营造/世界.js'

test('猫冬城的猫转头时保持颊宽，头部三轴等比且正交',()=>{
 const frame=catFrame('猫冬城',.448,.90,.55)
 for(const yaw of [-.32,.13,0,Math.PI/2])for(const size of [.64,1]){
  const m=headFrame(.229,.276,.135,yaw,size,frame)
  const [x,y,z]=[0,1,2].map(i=>new Vector3().setFromMatrixColumn(m,i))
  for(const axis of [x,y,z])assert(Math.abs(axis.length()*.448*metrics.猫冬城-body.head*size)<1e-10)
  assert(Math.abs(x.dot(z))+Math.abs(x.dot(y))+Math.abs(y.dot(z))<1e-10)
  const neck=new Vector3(.229,.276,.135).multiply(new Vector3(...frame)).multiplyScalar(size)
  assert(new Vector3().setFromMatrixPosition(m).distanceTo(neck)<1e-10)
 }
})
