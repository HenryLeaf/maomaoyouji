import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4, Vector3} from 'three'
import {views, waters, coast, islands, crossing, bed, pools} from './map.js'
import {scene, finish, feast, summer, winter} from './model.js'
import {buildLand} from './land.js'
import {buildFleet, moveFleet} from './fleet.js'
import {setLight} from './atmosphere.js'

test('风物录机位互异且有限',()=>{
  assert.equal(new Set(views.map(v=>v.title)).size,views.length)
  for(const {eye,aim,fov,water,light,pin} of views){
    assert.ok([...eye,...aim,...(pin??[]),fov].every(Number.isFinite))
    assert.notDeepEqual(eye,aim)
    assert.ok(fov>0&&fov<100)
    assert.ok(water==null||waters[water])
    assert.ok(light==null||[0,1,2].includes(light))
  }
})

test('冬桥从岸到岸有干路，石窝有水，春涨横断，平水淹没',()=>{
  assert.equal(crossing(1,0)[0],coast(islands[0],0)[0])
  assert.equal(crossing(1,1)[0],coast(islands[1],Math.PI)[0])
  for(let j=0;j<=1300;j++)assert.ok(crossing(1,j/1300)[1]>waters[1].y)
  for(const [x,z] of pools)assert.ok(bed(x,z)<waters[1].y)
  for(let z=-26;z<=26;z+=.1)assert.ok(bed(-6,z)<waters[2].y)
  for(let x=-54;x<=54;x+=.5)for(let z=-26;z<=26;z+=.5)assert.ok(bed(x,z)<waters[0].y)
})

test('平水短渡与春水绕行线都留出船体吃水',()=>{
  for(const w of [0,2])for(let j=0;j<=490;j++){
    const [x,y,z]=crossing(w,j/490)
    for(let u=-6;u<=6;u+=.5)for(let v=-2;v<=2;v+=.5){
      assert.ok(y-bed(x+u,z+v)>.2)
    }
  }
})

buildLand()
buildFleet()
finish()
function residents(w,l,t=.5){
  setLight(w,l)
  moveFleet(w,0,t,true)
  scene.updateMatrixWorld()
  const places=[],styles=[],counts={}
  scene.traverseVisible(m=>{
    if(!m.isInstancedMesh)return
    counts[m.name]=(counts[m.name]||0)+m.count
    if(m.name!=='coat')return
    for(let j=0;j<m.count;j++){
      const matrix=new Matrix4()
      m.getMatrixAt(j,matrix)
      const position=new Vector3().setFromMatrixPosition(matrix.premultiply(m.matrixWorld))
      for(const other of places)assert.ok(other.distanceTo(position)>.85,'两只猫挤在一起')
      assert.ok(position.y>waters[w].y,'猫身落入水中')
      places.push(position)
      styles.push(m.instanceColor.getX(j))
    }
  })
  if(w===1){
    assert.ok(counts.pebble>0)
    scene.traverseVisible(m=>{
      if(m.name!=='pebble')return
      for(let j=0;j<m.count;j++){
        const matrix=new Matrix4()
        m.getMatrixAt(j,matrix)
        const center=new Vector3().setFromMatrixPosition(matrix)
        const radius=matrix.getMaxScaleOnAxis()
        for(const p of places)assert.ok(Math.hypot(p.x-center.x,p.z-center.z)>radius+.6,'碎石侵入猫的落脚处')
      }
    })
  }
  assert.equal(counts.head,counts.coat)
  assert.equal(counts.shawl,counts.coat)
  assert.equal(counts.tail,counts.coat)
  assert.equal(new Set(styles).size,8)
  assert.equal(places.filter(v=>v.x>430&&v.z>190).length,1)
  return {places,styles}
}
test('各水位有八种花色和完整披挂，那一户独住；冬夜才聚到火边',()=>{
  for(const w of [0,1,2]){
    const day=residents(w,0)
    assert.equal(summer.visible,w===0)
    assert.equal(winter.visible,w===1)
    assert.ok(!feast.visible)
    assert.deepEqual(day,residents(w,1))
    const night=residents(w,2)
    if(w===1)assert.ok(night.places.length>day.places.length)
    else assert.deepEqual(day,night)
    for(const t of [0,.25,.75,1])residents(w,0,t)
    console.log(waters[w].name,'白天',day.places.length,'灯夜',night.places.length)
  }
})
