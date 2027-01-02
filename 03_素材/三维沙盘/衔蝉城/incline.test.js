import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Group} from 'three'
import {sections,alignment,buildIncline} from './incline.js'

for(const site of sections){
 const {L,H,s,h,pose}=alignment(site)
 test('山轨 '+site[0]+'｜直坡、站台、四轮与净空',()=>{
  assert(s<=1/3.5)
  assert.equal(h(-1),-.02)
  assert.equal(h(L+1),H+.02)
  for(let i=0;i<=500;i++){
   const x=-1.38+(L+2.48)*i/500,p=pose(x)
   assert(h(x+.01)>h(x))
   for(const sign of [-1,1]){
    const dx=sign*.205*Math.cos(p.angle)
    const dz=sign*.205*Math.sin(p.angle)
    const error=(p.y+dz-h(x+dx))*Math.cos(p.angle)-.105
    assert(Math.abs(error)<.003)
   }
   assert(x-.31> -1.94&&x+.40<L+1.62)
  }
  const push=21*9.81*Math.sin(Math.atan(s))*.225/(6*.6)
  assert(push<3.6)
 })
 test('山轨 '+site[0]+'｜装车、暂停、卸货、受控回程',()=>{
  const scene=new Scene()
  const rail=buildIncline(scene,site,()=>{},()=>({root:new Group(),stride(){}}))
  const path=scene.children[0].children[0]
  const cart=path.children.find(o=>o.isGroup&&o.position.x<0)
  const load=cart.children[0]
  for(const [t,empty,held] of [[0,false,true],[.45,false,false],[.45,false,true],[1,false,true],[1,true,true],[.47,true,false],[0,true,true]]){
   rail.set(t,empty,held)
   assert.equal(load.visible,!empty)
   assert(Math.abs(cart.position.x-(-1.38+t*rail.length))<1e-8)
   scene.updateMatrixWorld(true)
   scene.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)))
  }
 })
}
