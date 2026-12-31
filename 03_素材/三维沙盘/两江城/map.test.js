import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4, Vector3, PerspectiveCamera} from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {createMover} from './navigation.js'
import {coast,islands,radius,west,east,mid,section,settlement,terrainPoint,resolution,grade,bankPoint} from './basin.js'
import {views, waters, crossing, bed, pools,dockEast,dockWest} from './map.js'
import {scene, world, finish, feast, summer, winter} from './model.js'
import {buildLand,parcels} from './land.js'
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

test('六岛的方位、岸顶面积、四座散岛长宽与 v10 一致',()=>{
  assert.deepEqual(islands.map(i=>[i.x,i.z]),[[515,42],[-403,-5],[-934,-802],[1120,652],[-386,834],[1625,-339]])
  const bounds=[[936.20,1256.83],[550.82,812.42],[181.65,129.71],[153.14,108.59],[354.41,39.08],[50.20,33.95]]
  const areas=islands.map((_,i)=>{
    const [n,steps]=resolution(i)
    const p=Array.from({length:n},(_,m)=>terrainPoint(i,steps,m))
    const span=k=>Math.max(...p.map(a=>a[k]))-Math.min(...p.map(a=>a[k]))
    assert.deepEqual([span(0),span(2)].map(x=>Number(x.toFixed(2))),bounds[i])
    return p.reduce((area,[x,,z],j)=>area+x*p[(j+1)%n][2]-z*p[(j+1)%n][0],0)/20000
  })
  assert.ok(Math.abs(areas[0]-82.26)<.005&&Math.abs(areas[1]-32.90)<.005)
  assert.ok(Math.abs(areas[1]/areas[0]-.4)<.00001)
  const peak=i=>Math.max(...Array.from({length:100},(_,j)=>
    Math.max(...Array.from({length:180},(_,m)=>coast(i,m*Math.PI/90,j/100)[1]))))
  assert.ok(peak(0)>158&&peak(1)<15)
})
test('按地块统计住宅，留出街岛树院与江心独户',()=>{
  const count=islands.map((_,i)=>{
    const houses=i<2?parcels(i).homes:settlement(i).sites.filter(s=>s.n)
    for(const {x,z} of houses)assert.ok(radius(i,x,z)<1)
    return houses.length
  })
  assert.deepEqual(count,[4063,1862,20,20,43,1])
  assert.equal(settlement(4).sites.filter(s=>!s.n).length,11)
})
test('按常水面与原版断面的交点复核上游、江盆、下游与清水江口宽度',()=>{
  function width(x,z,dx,dz){
    const cuts=[]
    for(const side of [-1,1,0]){
      let last
      for(let j=-310;j<=310;j++){
        const a=bankPoint(side,j*24,0),b=bankPoint(side,j*24,17)
        const f=-a[1]/(b[1]-a[1]),u=a[0]+f*(b[0]-a[0])-x,v=a[2]+f*(b[2]-a[2])-z
        if(last){
          const [U,V]=last,t=(u*dz-v*dx)/((u-U)*dz-(v-V)*dx)
          if(t>=0&&t<1)cuts.push(((u+t*(U-u))*dx+(v+t*(V-v))*dz)/Math.hypot(dx,dz))
        }
        last=[u,v]
      }
    }
    cuts.sort((a,b)=>a-b)
    return cuts.find(x=>x>0)-cuts.filter(x=>x<0).pop()
  }
  for(const [x,target] of [[-2950,2138],[480,3406],[2700,2558]]){
    const w=width(x,x*grade,-grade,1)
    assert.ok(Math.abs(w-target)<1,String(w))
  }
  assert.ok(Math.abs(width(-1450,1450,1,1)-1369)<1)
})
test('冬桥岸间长 216 米，中段宽 30 米，冬天能通行，春水横断，平水淹没',()=>{
  assert.equal(east-west,216)
  assert.deepEqual([west,mid,east].map(x=>section(x).w*2),[90,30,90])
  assert.equal(crossing(1,0)[0],dockEast)
  assert.equal(crossing(1,1)[0],dockWest)
  for(let j=0;j<=1300;j++)assert.ok(crossing(1,j/1300)[1]>waters[1].y)
  for(const [x,z] of pools)assert.ok(bed(x,z)<waters[1].y)
  for(let z=-46;z<=46;z+=.1)assert.ok(bed(mid,z)<waters[2].y)
  for(let x=west;x<=east;x+=.5)for(let z=-50;z<=50;z+=.5)assert.ok(bed(x,z)<waters[0].y)
})
test('平水短渡与春水绕行线都留出船体吃水',()=>{
  for(const w of [0,2])for(let j=0;j<=490;j++){
    const [x,y,z]=crossing(w,j/490)
    for(let u=-6;u<=6;u+=.5)for(let v=-2;v<=2;v+=.5){
      assert.ok(y-bed(x+u,z+v)>.2)
      for(const i of [0,1])assert.ok(radius(i,x+u,z+v)>1)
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
      for(const other of places)assert.ok(other.distanceTo(position)>.32,'两只猫挤在一起')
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
        for(const p of places)assert.ok(Math.hypot(p.x-center.x,p.z-center.z)>radius+.32,'碎石侵入猫的落脚处')
      }
    })
  }
  assert.equal(counts.head,counts.coat)
  assert.equal(counts.shawl,counts.coat)
  assert.equal(counts.tail,counts.coat)
  assert.equal(new Set(styles).size,8)
  assert.equal(places.filter(v=>radius(5,v.x,v.z)<1).length,1)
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

function walking(title){
  const {eye,aim}=views.find(view=>view.title===title)
  const camera=new PerspectiveCamera()
  const controls=new OrbitControls(camera)
  controls.maxTargetRadius=3800
  camera.position.fromArray(eye)
  controls.target.fromArray(aim)
  controls.update()
  const move=createMover(camera,controls,world)
  return {eye:camera.position,aim:controls.target,move,controls}
}

test('WASD 与镜头同向，直行和斜行等速，帧率不改变步速',()=>{
  for(const title of ['江心群岛','两江合流','街岛']){
    const {eye,aim,move}=walking(title)
    const origin=eye.clone(),sight=aim.clone().sub(eye)
    const forward=sight.clone().normalize()
    move(1,0,false,.1,0)
    const stride=eye.distanceTo(origin)
    assert.ok(stride>0)
    assert.ok(eye.distanceTo(origin.clone().addScaledVector(forward,stride))<1e-8)
    for(let i=0;i<6;i++)move(-1,0,false,1/60,0)
    assert.ok(eye.distanceTo(origin)<1e-8)
    move(1,1,false,.1,0)
    assert.ok(Math.abs(eye.distanceTo(origin)-stride)<1e-8)
    move(-1,-1,false,.1,0)
    move(0,1,true,.1,0)
    const right=forward.cross(new Vector3(0,1,0)).normalize()
    assert.ok(eye.distanceTo(origin.clone().addScaledVector(right,stride*3))<1e-8)
    move(0,-1,true,5,0)
    assert.ok(eye.distanceTo(origin)<1e-8)
    assert.ok(aim.clone().sub(eye).distanceTo(sight)<1e-8)
  }
})

test('街岛可以一路直走到街尾，横移遇墙停步，还能退出来',()=>{
  const {eye,move}=walking('街岛')
  const start=eye.clone()
  for(let i=0;i<10;i++)move(0,1,true,.1,0)
  const edge=eye.z
  assert.ok(edge>835.5&&edge<836.9)
  move(0,1,true,.1,0)
  assert.ok(Math.abs(eye.z-edge)<1e-8)
  move(0,-1,true,.1,0)
  assert.ok(eye.z<edge-.6)
  const walk=walking('街岛')
  const heading=walk.aim.clone().sub(walk.eye).normalize()
  for(let i=0;i<405;i++)walk.move(1,0,true,.1,0)
  assert.ok(Math.abs(walk.eye.x-(start.x+heading.x*405*.72))<1e-7)
  assert.ok(Math.abs(walk.eye.x-(-238))<.1)
  assert.ok(Math.abs(walk.eye.z-start.z)<1e-8)
  assert.ok(Math.abs(walk.eye.y-(4.11+.52))<1e-8)
})

test('抬头、俯视和斜看时按 W 都沿视线飞行，S 可原路退回',()=>{
  const {eye,aim,move,controls}=walking('街岛')
  for(const target of [[2,3,1],[0,-4,.001],[-1,-1,-3]]){
    const direction=new Vector3(...target).normalize()
    aim.copy(eye).addScaledVector(direction,4)
    controls.update()
    const start=eye.clone()
    move(1,0,false,.1,0)
    assert.ok(eye.distanceTo(start.clone().addScaledVector(direction,.24))<1e-8)
    move(-1,0,false,.1,0)
    assert.ok(eye.distanceTo(start)<1e-8)
  }
})

test('从高处俯冲到水面时减速，贴水后还能沿原视线后退升高',()=>{
  const {eye,aim,move,controls}=walking('两江合流')
  eye.set(0,1000,201)
  aim.set(0,0,200)
  controls.update()
  const direction=aim.clone().sub(eye).normalize()
  for(let i=0;i<130;i++)move(1,0,false,.1,0)
  assert.ok(eye.y>0&&eye.y<1)
  assert.ok(controls.getDistance()<=5.01)
  assert.ok(aim.clone().sub(eye).normalize().distanceTo(direction)<1e-8)
  for(let i=0;i<100;i++)move(-1,0,false,.1,0)
  assert.ok(eye.y>500&&controls.getDistance()>999)
})

test('转过身再前进，沿新朝向移动，低处不会没入岛面',()=>{
  const {eye,aim,move,controls}=walking('街岛')
  eye.y=2
  aim.copy(eye).add(new Vector3(0,0,4))
  controls.update()
  const z=eye.z
  move(1,0,false,.1,0)
  assert.ok(eye.z>z+.2&&eye.y>4.11)
  assert.ok(Math.abs(aim.y-eye.y)<1e-8)
})
