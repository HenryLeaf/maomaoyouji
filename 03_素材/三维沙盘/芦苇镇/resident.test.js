import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {residents} from '../共同营造/猫.js'
import {body} from '../共同营造/世界.js'

test('坐、站、卧、睡、俯身和戴笠，转头与抬眼时颅骨不拉伸',()=>{
 const scene=new T.Scene(),cats=[],{catModel,watch}=residents(T,mergeGeometries)
 for(const [i,pose] of ['sit','stand','loaf','sleep','dip'].entries()){
  const size=i===2?.74:1
  catModel(scene,cats,{pose,coat:i?'ginger':'patches',size,hat:i===1,x:0,y:0,z:0,articulated:true})
  const cat=cats.at(-1),{head,lids}=cat
  const turn=watch(cat,new T.Vector3(2,.35,1))
  for(const time of [0,.32,1,1.75,2.15]){
   turn(time)
   for(const yaw of [-1.45,0,1.17]){
    head.rotation.y=yaw
    scene.updateMatrixWorld(true)
    const axes=[0,1,2].map(j=>new T.Vector3().setFromMatrixColumn(head.matrixWorld,j))
    for(const [j,axis] of axes.entries()){
     assert(Math.abs(axis.length()*.216-body.head*size)<1e-6)
     assert(Math.abs(axis.dot(axes[(j+1)%3]))<1e-6)
    }
   }
  }
  lids(0);assert(!head.children[0].visible&&head.children[1].visible)
  lids(1);assert(head.children[0].visible&&!head.children[1].visible)
 }
})
