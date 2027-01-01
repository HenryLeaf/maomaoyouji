import {fittings,quayWalk} from './fittings.js'
import {verifyScale} from './verify-scale.mjs'
import {advanceCats} from './cats.js'
import {greet,population} from './life.js'
import {updateHousehold} from './household.js'
import {updateHomes} from './joinery.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4, Vector3, PerspectiveCamera, Raycaster} from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {createMover} from './navigation.js'
import {ground,coast,islands,radius,west,east,mid,section,settlement,terrainPoint,resolution,grade,bankPoint} from './basin.js'
import {views, waters, arrival, crossing, bed, pools,dockEast,dockWest} from './map.js'
import {scene, world, finish, feast, summer, winter} from './model.js'
import {buildLand,parcels} from './land.js'
import {buildFleet, moveFleet} from './fleet.js'
import {standardCat,vessels,berths,gangway,deck,bayPassage} from './vessels.js'
import {inlets} from './streets.js'
import {support} from './walking.js'
import {setLight,lightLanterns,poolsOfLight} from './atmosphere.js'
import {softwareRenderer} from './software.js'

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

const close=(a,b,tol=.0001)=>assert.ok(Math.abs(a-b)<tol,a+' 与 '+b+' 不符')
test('四类船的实物长宽与吃水符合器物表，实例与父节点都没有拉伸',()=>{
  const specs={skiff:[1.8,.64,.08],ferry:[3.6,1.25,.18],passenger:[6.4,1.8,.25],cargo:[8,2.1,.35]}
  setLight(0,0)
  moveFleet(0,0,.5)
  scene.updateMatrixWorld(true)
  for(const [kind,[length,width,draft]] of Object.entries(specs)){
    const hulls=scene.getObjectsByProperty('name','boat-'+kind)
    assert.ok(hulls.length)
    for(const m of hulls){
      m.geometry.computeBoundingBox()
      const bounds=m.geometry.boundingBox,size=bounds.getSize(new Vector3())
      close(size.x,width)
      close(size.z,length)
      close(bounds.min.y,-draft)
      const matrix=new Matrix4()
      for(let j=0;j<m.count;j++){
        m.getMatrixAt(j,matrix)
        const scale=new Vector3().setFromMatrixScale(matrix.premultiply(m.matrixWorld))
        for(const axis of scale)close(axis,1)
      }
    }
  }
})

test('四只渡船猫落在甲板上，坐高、舱口与上下船通道按猫尺检查',()=>{
  const boat=scene.getObjectByName('boat-ferry').parent
  const heads=boat.getObjectByName('head'),bodies=boat.getObjectByName('coat')
  assert.equal(bodies.count,4)
  const matrix=new Matrix4()
  for(let i=0;i<bodies.count;i++){
    bodies.getMatrixAt(i,matrix)
    const {x,y,z}=new Vector3().setFromMatrixPosition(matrix)
    close(y-matrix.elements[5],deck('ferry'))
    const room=standardCat.length/2
    assert.ok(Math.abs(z)>gangway.width/2+room)
    assert.ok(Math.abs(x)+room<.89*vessels.ferry.width/2*(1-.95*(z/1.8)**4))
    heads.getMatrixAt(i,matrix)
    const top=matrix.elements[13]+matrix.elements[5]-deck('ferry')
    if(i===0)close(top,.315)
    assert.ok(top<1.25*standardCat.shoulder)
  }
  assert.ok(gangway.width>standardCat.length)
  assert.ok(vessels.passenger.door>standardCat.length&&vessels.passenger.headroom>1.55*standardCat.shoulder)
})

test('两岸跳板落在埠头与渡船平口上，船走前收好，冬桥时撤去',()=>{
  const ramps=scene.getObjectsByProperty('name','gangway')
  const hull=scene.getObjectByName('boat-ferry')
  const down=new Vector3(0,-1,0)
  const at=(p,targets)=>new Raycaster(p.clone().addScaledVector(down,-.12),down,0,.2).intersectObjects(targets,false)[0]?.point.y
  for(const w of [0,2]){
    setLight(w,0)
    const docks=(w===0?summer:world).children.filter(c=>c.name==='box')
    for(const t of [0,1]){
      moveFleet(w,0,t)
      scene.updateMatrixWorld(true)
      const {x,sign}=berths[w]
      const ramp=ramps.find(r=>r.visible&&r.position.x===x[t])
      const board=ramp.getObjectByName('box'),m=new Matrix4()
      board.getMatrixAt(0,m)
      const size=new Vector3().setFromMatrixScale(m)
      close(size.x,.60);close(size.y,.04);close(size.z,1.8)
      for(const k of [-.49,.49]){
        const point=d=>new Vector3(k*size.x,-size.y,sign*d).applyMatrix4(ramp.matrixWorld)
        const base=point(0),end=point(size.z)
        close(at(base,docks),base.y)
        close(at(end,[hull]),end.y)
      }
      const folded=t===0?.04:.96
      moveFleet(w,0,folded)
      assert.ok(Math.abs(ramp.rotation.x)>1.45)
      assert.deepEqual(crossing(w,folded),crossing(w,t))
    }
  }
  moveFleet(1,0,0)
  assert.ok(!hull.parent.visible&&ramps.every(r=>!r.visible))
})

test('两条水巷和船湾切开商埠地表，巷尾及两侧仍是陆地，浮埠跟随水位',()=>{
  const land=scene.getObjectByName('island-1')
  const hit=(x,z)=>new Raycaster(new Vector3(x,30,z),new Vector3(0,-1,0)).intersectObject(land).length>0
  for(const {z,end,half} of inlets){
    assert.ok(hit(end+1,z))
    for(let x=-650;x<end;x+=9){
      assert.ok(!hit(x,z))
      for(const k of [-1,1]){
        assert.ok(hit(x,z+k*(half+.5)))
        assert.ok(!hit(x,z+k*(half-.5)))
      }
    }
    for(const w of [0,1,2])close(support(-640,z+half-1,5,w),waters[w].y+.305+.36)
  }
})

function residents(w,l,t=.5){
  setLight(w,l)
  moveFleet(w,0,t)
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
    const street=islands[4]
    const cats=day.places.filter(p=>radius(4,p.x,p.z)<1)
    for(let i=0;i<4;i++){
      const left=street.x-148+i*74
      assert.ok(cats.filter(p=>p.x>=left&&p.x<left+74).length>=4,'街岛有一段街太空')
    }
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

test('从屋脊沿短板走到邻家再接下一段，桥下仍可通行',()=>{
  const {eye,move}=walking('屋脊小路')
  for(let j=0;j<60;j++){
    const h=support(eye.x,eye.z,eye.y,0)
    assert.ok(h>62&&eye.y>=h-.001)
    assert.equal(support(eye.x,eye.z,60,0),-Infinity)
    move(1,0,false,.1,0)
  }
  assert.ok(eye.x>624)
})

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

test('无 WebGL 的画布能画出街景，移动相机后画面跟着变化',()=>{
  let frame
  const ctx={
    createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
    putImageData:image=>{frame=new Uint32Array(image.data.buffer).slice()}
  }
  const renderer=softwareRenderer({style:{},getContext(type){
    assert.equal(type,'2d')
    return ctx
  }})
  renderer.setSize(240,140)
  const {eye,aim,fov}=views.find(v=>v.title==='街岛')
  const camera=new PerspectiveCamera(fov,240/140,.036,34000)
  camera.position.fromArray(eye)
  camera.lookAt(...aim)
  setLight(0,0)
  moveFleet(0,0,0)
  renderer.render(camera,0)
  const first=frame
  assert.ok(new Set(first).size>100)
  camera.position.x+=1
  renderer.render(camera,0)
  assert.ok(frame.filter((color,i)=>first[i]!==color).length>frame.length*.1)
})

test('分坊顺坡转向，合院留江口，屋宅避开港汊',()=>{
  for(let i=0;i<2;i++){
    const {homes,paths,groves}=parcels(i)
    const districts=new Set(homes.map(s=>s.district).filter(n=>n>=0))
    assert.ok(districts.size>(i?45:105))
    assert.ok(paths.length>districts.size*3)
    const facing=new Set(homes.map(s=>Math.round(8*s.angle/Math.PI)))
    assert.ok(facing.size>15)
    if(i===0){
      assert.equal(homes.filter(s=>Math.hypot(s.x-188,s.z-165)<15).length,7)
      assert.ok(homes.every(s=>s.x>179||Math.abs(s.z-165)>5))
      assert.ok(groves.length>400)
    }else for(const {x,z} of homes){
      for(const p of inlets)assert.ok(x>p.end+4||Math.abs(p.z-z)>p.half+4)
    }
  }
})

test('从两座树院下到背水廊，横埠逐季随水升降',()=>{
  for(const x of [-385,-374.3]){
    for(let z=831;z>819.5;z-=.09)assert.ok(support(x,z,6,0)>3.5)
  }
  for(let x=-385;x<-374.3;x+=.12)close(support(x,819.47,5,0),3.57)
  for(const w of [0,1,2])for(const x of [-642,-604,-582]){
    for(let z=160;z<166.7;z+=.2)close(support(x,z,3,w),waters[w].y+.665)
  }
  for(let x=141;x<197;x+=.1)assert.ok(support(x,165,7,0)>2.7)
})

test('二十只活动猫在街巷、屋脊和埠头绕圈，足底不穿地，给歇着的猫让路',()=>{
  const movers=scene.getObjectsByProperty('name','strolling-cat')
  assert.equal(movers.length,20)
  const still=residents(0,0).places
  const start=movers.map(m=>m.position.clone())
  assert.ok(start[17].y>2&&start[18].y>2)
  const targets=start.map(p=>still.filter(q=>q.distanceTo(p)<27&&q.distanceTo(p)>.23))
  const previous=start.map(v=>v.clone())
  const span=movers.map(()=>0)
  const stops=movers.map(()=>0),longest=movers.map(()=>0)
  for(let j=0;j<=1800;j++){
    advanceCats(j*.1,new Vector3(0,1200,0))
    movers.forEach((m,i)=>{
      const q=m.position
      assert.ok(q.distanceTo(previous[i])<(i===19?.19:.06), '步速异常 '+[i,j,q.distanceTo(previous[i])])
      stops[i]=j>0&&Math.hypot(q.x-previous[i].x,q.z-previous[i].z)<1e-7?stops[i]+1:0
      longest[i]=Math.max(stops[i],longest[i])
      span[i]+=q.distanceTo(previous[i])
      previous[i].copy(q)
      for(const other of targets[i]){
        assert.ok(Math.hypot(q.x-other.x,q.z-other.z)>.36,'散步路线太近 '+[i,q.x,q.z,other.x,other.z])
      }
      const pier=i===17||i===18
      const floor=pier?0:({2:5.85,3:8.59,4:5.856,14:7.63,15:9.55,16:62.552})[i]??4.11
      m.updateMatrixWorld()
      const foot=m.children.filter(c=>c.isGroup).map(leg=>{
        const dot=leg.getObjectByName('dot'),matrix=new Matrix4()
        dot.getMatrixAt(dot.count-1,matrix)
        const e=matrix.premultiply(dot.matrixWorld).elements
        if(pier){
          // 用步行网格在爪垫前后取得真实切面，坡脚同时检验平段与斜段。
          const height=dz=>support(e[12],e[14]+dz,5,0)-.41
          const y=height(0),g=(height(.14)-height(-.14))/.28
          const edge=t=>Math.hypot(e[1]-t*e[2],e[5]-t*e[6],e[9]-t*e[10])
          const gap=e[13]-y-edge(g)
          assert.ok(gap>=-.0015&&gap<.05,'栈桥爪垫 '+[i,j,gap])
          return gap
        }
        return e[13]-Math.hypot(e[1],e[5],e[9])
      })
      assert.equal(foot.length,4)
      if(stops[i])close(Math.max(...foot),floor,pier?.0015:.0001)
      if(i!==19)close(Math.min(...foot),floor,pier?.0015:.0001)
      else assert.ok(Math.min(...foot)>=floor-.0001,'小橘猫落地 '+[j,...foot])
      assert.ok(Math.max(...foot)<floor+(i===19?.23:.05))
    })
  }
  assert.ok(span.every(d=>d>=35),span.join(" "))
  assert.ok(longest.every(n=>n>=39))
  advanceCats(0,new Vector3(0,1200,0))
})

function partWorld({batch,index}){
  const mat=new Matrix4()
  batch.mesh.getMatrixAt(index,mat)
  batch.mesh.updateWorldMatrix(true,false)
  return mat.premultiply(batch.mesh.matrixWorld)
}
const eyeAt=title=>new Vector3(...views.find(v=>v.title===title).eye)

test('每只猫都绑定了关节，近处点中一只猫会慢眨眼，拉远后不能隔街点中',()=>{
  const all=population()
  assert.equal(all.length,scene.getObjectsByProperty('name','coat').reduce((n,m)=>n+m.count,0))
  for(const cat of all)for(const slot of ['face','eyes','breath','ear1','ear-1','tail']){
    assert.ok(cat.slots[slot]?.length)
    for(const part of cat.slots[slot])assert.ok(part.index<part.batch.mesh.count)
  }
  const eye=eyeAt('檐下两盏')
  const server=all.find(c=>c.parent.name==='window-seat')
  advanceCats(0,eye)
  const point=new Vector3(0,server.chin,server.snout).applyMatrix4(server.direction)
  const ray=new Raycaster(eye,point.clone().sub(eye).normalize()).ray
  assert.ok(greet(ray,0)===server)
  advanceCats(1,eye)
  const lid=partWorld(server.slots.eyes[0])
  const height=m=>new Vector3().setFromMatrixColumn(m,1).length()
  assert.ok(height(lid)<.006)
  advanceCats(4,eye)
  assert.ok(height(partWorld(server.slots.eyes[0]))>.01)
  advanceCats(5,eye.clone().addScalar(100))
  assert.equal(greet(ray,5),undefined)
  server.touch=-100;server.familiar=false;server.away=false;server.returned=undefined
})

test('送盏时爪尖贴托边，收回也不悬空，两面看都是同一张案',()=>{
  const server=population().find(c=>c.parent.name==='window-seat')
  const tray=scene.getObjectByName('tea-tray')
  for(const title of ['檐下两盏','从屋里看']){
    const eye=eyeAt(title)
    for(let j=115;j<=1490;j+=5){
      if(j>269&&j<1243)continue
      const t=j/100
      advanceCats(t,eye)
      updateHousehold(t)
      const paw=partWorld(server.slots.leg1[1]).elements
      close(paw[14]+paw[10],tray.position.z-fittings.trayD/2,.006)
      close(paw[13]-paw[5],tray.position.y+fittings.trayH,.002)
    }
  }
  updateHousehold(0)
})

test('猫来回过门时轻扇向行进的一侧打开，离开后落下',()=>{
  const flap=scene.getObjectByName('swing-door')
  const doorCat=scene.getObjectsByProperty('name','strolling-cat').find(c=>c.position.distanceTo(flap.position)<1.2)
  const eye=eyeAt('门下小扇'),sides=new Set()
  for(let j=0;j<480;j++){
    const t=j/20
    advanceCats(t,eye)
    updateHousehold(t)
    const d=Math.abs(doorCat.position.z-flap.position.z)
    if(d>.6)close(flap.rotation.x,0)
    if(d>.105)continue
    const side=Math.sign(Math.cos(doorCat.rotation.y))
    sides.add(side)
    assert.ok(-side*flap.rotation.x>1.1)
    close(doorCat.position.x,flap.position.x,.16)
  }
  assert.equal(sides.size,2)
  advanceCats(0,eye)
  updateHousehold(0)
})

test('走近才装窗扇晒架，离开卸下，回来仍是原先那排人家',()=>{
  const eye=eyeAt('窗外晾衣'),sky=new Vector3(0,2000,0)
  const homes=()=>world.children.filter(m=>m.name==='joinery')
  const record=()=>homes().map(m=>[...m.position.toArray(),...m.children.map(c=>[c.name,c.count,...c.instanceMatrix.array.slice(0,16)])])
  updateHomes(eye)
  const before=record()
  assert.ok(before.length>1)
  assert.equal(updateHomes(eye),false)
  let disposed=0
  const parts=homes().flatMap(m=>m.children)
  for(const m of parts)m.addEventListener('dispose',()=>disposed++)
  updateHomes(sky)
  assert.equal(homes().length,0)
  assert.ok(parts.length>0)
  assert.equal(disposed,parts.length)
  updateHomes(eye)
  assert.deepEqual(record(),before)
  updateHomes(sky)
})

test('两座主岛住宅墙体不互穿，正门朝外能看到地面',()=>{
  const {sin,cos,abs}=Math
  // 以房屋的四条边为分离轴。只需比较横向投影相近的两块地。
  for(let i=0;i<2;i++){
    const houses=parcels(i).homes.sort((s,t)=>s.x-t.x)
    for(let k=0;k<houses.length;k++){
      const s=houses[k]
      assert.ok(ground(i,s.x+sin(s.angle)*2.6,s.z+cos(s.angle)*2.6)<s.y+.63)
      for(let j=k+1;j<houses.length&&houses[j].x-s.x<13;j++){
        const t=houses[j],dx=t.x-s.x,dz=t.z-s.z
        if(abs(dz)>13)continue
        const cosA=abs(cos(s.angle-t.angle)),sinA=abs(sin(s.angle-t.angle))
        const gap=(p,q)=>2*abs(dx*cos(p.angle)-dz*sin(p.angle))>p.w+cosA*q.w+5*sinA||
          2*abs(dx*sin(p.angle)+dz*cos(p.angle))>5+5*cosA+q.w*sinA
        assert.ok(gap(s,t)||gap(t,s),[s.x,s.z,t.x,t.z].join(' '))
      }
    }
  }
})

test('长帆匀速过湾，转向避开两岸横埠，柱下和埠头的猫依次转头',()=>{
  const boat=scene.getObjectByName('bay-boat')
  const heads=scene.getObjectsByProperty('name','watching-bay').sort((a,b)=>a.parent.position.x-b.parent.position.x)
  assert.equal(heads.length,2)
  let prev=bayPassage(0)
  for(let i=1;i<2800;i++){
    const t=.05*i,p=bayPassage(t)
    close(Math.hypot(p.x-prev.x,p.z-prev.z),.05*1.52,.00002)
    assert.ok(Math.cos(p.yaw-prev.yaw)>.999)
    const spread=Math.abs(Math.cos(p.yaw))*vessels.cargo.length/2+Math.abs(Math.sin(p.yaw))*vessels.cargo.width/2
    assert.ok(Math.abs(p.z-173)+spread<6.06)
    prev=p
  }
  for(const [w,{y}] of waters.entries()){
    setLight(w,0)
    for(const [i,head] of heads.entries()){
      const x=head.parent.position.x
      const t=(x+624)/1.52
      moveFleet(w,t,.5)
      close(boat.getWorldPosition(new Vector3()).x,x)
      close(boat.getWorldPosition(new Vector3()).y,y)
      advanceCats(t+.32,head.parent.position)
      close(head.rotation.y,0)
      advanceCats(t+4,head.parent.position)
      assert.ok(head.rotation.y>.5)
      if(i===1)close(heads[0].rotation.y,0)
    }
  }
  moveFleet(0,0,.5)
  advanceCats(0,heads[0].parent.position)
})

test('老栈灯光紧随浮埠，切到白天时熄灯',()=>{
  const {eye}=views.find(v=>v.title==='老栈柱下')
  for(const [w,{y}] of waters.entries()){
    setLight(w,2)
    const camera=new Vector3(...eye)
    camera.y+=y
    lightLanterns(camera,0,true)
    const lamp=poolsOfLight[0]
    assert.ok(lamp.visible&&lamp.intensity>0)
    close(lamp.position.y,1.13+y)
    assert.ok(lamp.position.distanceTo(camera)<lamp.distance)
    setLight(w,0)
    assert.ok(poolsOfLight.every(l=>!l.visible))
  }
})

test('在老栈能横向挪步靠近柱子，也能在不同水位退回柱间',()=>{
  for(const [w,{y}] of waters.entries()){
    setLight(w,0)
    const {eye,aim,controls,move}=walking('老栈柱下')
    eye.y+=y
    aim.y+=y
    controls.update()
    const initial=eye.clone()
    for(let j=0;j<7;j++)move(0,1,false,.1,w)
    assert.ok(initial.x-eye.x>.38&&initial.x-eye.x<.68)
    assert.ok(eye.y>=y+.665)
    for(let j=0;j<4;j++)move(0,-1,false,.1,w)
    assert.ok(eye.x>initial.x)
  }
})

test('直接读取外部器物原件，缺条目或尺寸变化必须重新校核', async()=>{
  const {readFileSync}=await import('node:fs')
  const doc=readFileSync(new URL('../../../01_世界/器物设定/南国底层器物设定_v0.1.md',import.meta.url),'utf8')
  assert.match(verifyScale(),/^[0-9a-f]{64}$/)
  assert.throws(()=>verifyScale(doc.replace('| 盏口外径 |','| 缺项 |')),/盏口外径/)
  assert.throws(()=>verifyScale(doc.replace(/本文按 \*\*H＝[\d.]+ cm/,'本文按 **H＝99 cm')),/肩高/)
})

test('小扇开口让耳尖、披巾和尾梢完整经过，测量往返时穿过门框的顶点',()=>{
  const flap=scene.getObjectByName('swing-door')
  const actor=scene.getObjectsByProperty('name','strolling-cat')[4]
  const eye=eyeAt('门下小扇'),point=new Vector3(),m=new Matrix4()
  const seen=new Set()
  for(let i=0;i<1100;i++){
    const t=i/50
    advanceCats(t,eye)
    updateHousehold(t)
    if(Math.abs(actor.position.z-flap.position.z)>.46)continue
    actor.updateMatrixWorld()
    actor.traverse(mesh=>{
      if(!mesh.isInstancedMesh||mesh.name==='box')return // 胡须可弯
      for(let j=0;j<mesh.count;j++){
        mesh.getMatrixAt(j,m)
        m.premultiply(mesh.matrixWorld)
        const p=mesh.geometry.attributes.position
        for(let k=0;k<p.count;k++){
          point.fromBufferAttribute(p,k).applyMatrix4(m)
          if(Math.abs(point.z-flap.position.z)>.077)continue
          seen.add(mesh.name+Math.sign(flap.rotation.x))
          assert.ok(Math.abs(point.x-flap.position.x)<fittings.doorW/2,mesh.name)
          assert.ok(point.y<flap.position.y,mesh.name)
          assert.ok(Math.abs(flap.rotation.x)>1.26)
        }
      }
    })
  }
  for(const type of ['head','shawl','tip','tail'])for(const dir of [-1,1])assert.ok(seen.has(type+dir))
  advanceCats(0,eye);updateHousehold(0)
})

test('饮盏时鼻尖在盏口上方，席上的客猫和离座的客猫不会同时出现',()=>{
  const guest=population().find(c=>c.parent.name==='tea-guest')
  const moving=population().find(c=>c.parent.name==='leaving-tea')
  const tray=scene.getObjectByName('tea-tray')
  assert.equal(guest.scarf,moving.scarf)
  for(let j=0;j<265;j++){
    const t=j/10
    advanceCats(t,eyeAt('檐下两盏'))
    updateHousehold(t)
    assert.notEqual(guest.parent.visible,moving.parent.visible)
    if(t>=4.75&&t<=9.1){
      const nose=new Vector3().setFromMatrixPosition(partWorld(guest.slots.face.at(-1)))
      const delta=nose.sub(tray.position)
      assert.ok(Math.hypot(delta.x,delta.z)<fittings.cupW/2)
      assert.ok(delta.y>fittings.trayH+fittings.cupH-.001&&delta.y<fittings.trayH+fittings.cupH+.02)
    }
  }
  advanceCats(0,eyeAt('檐下两盏'));updateHousehold(0)
})

test('两户能沿正门走到后窗，低窗不穿墙，廊下留出避开三花的路',()=>{
  for(const [title,goal] of [['黄墙屋门前',828],['廊上人家',828],['后巷听水',-378],['临江低窗',67.8]]){
    const {eye,move}=walking(title)
    const origin=eye.clone()
    for(let j=0;j<24;j++){
      advanceCats(1,eye)
      move(1,0,false,.1,0)
      if(title==='后巷听水')assert.ok(Math.hypot(eye.x+380.64,eye.z-819.81)>.29)
    }
    if(title==='后巷听水')assert.ok(eye.x>goal)
    else if(title==='临江低窗')assert.ok(eye.x>goal&&eye.x<origin.x-.5)
    else assert.ok(eye.z<goal&&eye.z>825.8)
  }
})

test('声场随转身换侧，走进低窗后高频与水声衰减',async()=>{
  const {hearing}=await import('./sound.js')
  const porch=eyeAt('后巷听水'),right=new Vector3(0,0,1)
  const hear=pos=>hearing(pos,right,0,false,0)
  const a=hear(porch)
  right.negate()
  assert.ok(a.riverPan<0&&hear(porch).riverPan>0)
  const room=hear(eyeAt('临江低窗'))
  assert.ok(room.lowpass<a.lowpass&&room.water<a.water)
  assert.ok(hear(eyeAt('门下小扇')).door>hear(porch).door)
})

test('街岛两铺的货筐依次穿过各自门洞，收完后可还原，合盖声晚于落筐',async()=>{
  const {trade,rooms,rackEvents}=await import('./lodging.js')
  const loads=scene.getObjectsByProperty('name','market-basket')
  assert.ok(loads.length>=6)
  const center=g=>{
    const mesh=g.getObjectByName('post')
    const at=new Matrix4()
    mesh.getMatrixAt(0,at);mesh.updateWorldMatrix(true,false)
    return new Vector3().setFromMatrixPosition(at.premultiply(mesh.matrixWorld))
  }
  trade(0,0,true)
  const testLoads=loads.map(g=>({g,start:center(g)})).filter(({start})=>Math.abs(start.x+281)<1.8)
  assert.equal(testLoads.length,6)
  const supports=[]
  const decks=['market-base','basket-runner'].flatMap(name=>scene.getObjectsByProperty('name',name))
  for(const deck of decks){
    const mesh=deck.getObjectByName('box')
    mesh.updateWorldMatrix(true,false)
    for(let j=0;j<mesh.count;j++){
      const m=new Matrix4()
      mesh.getMatrixAt(j,m);m.premultiply(mesh.matrixWorld)
      const a=m.elements
      if(Math.abs(a[13]+Math.abs(a[5])/2-4.26)<.001)
        supports.push([a[12],a[14],Math.abs(a[0])/2,Math.abs(a[10])/2])
    }
  }
  assert.ok(supports.length>=6)
  const events=[]
  const seen=new Set()
  for(let i=1;i<551;i++){
    trade(2,i/100,false)
    events.push(...rackEvents.filter(e=>Math.abs(e.x+281)<1.8&&e.z<834))
    for(const {g,start} of testLoads){
      const room=rooms.find(r=>Math.abs(r.x+279)<1&&Math.sign(r.z-834)===Math.sign(start.z-834))
      const pos=center(g)
      assert.ok(Math.abs(pos.y-.048-4.26)<.001)
      assert.ok(supports.some(([x,z,w,d])=>Math.abs(pos.x-x)<=w+.001&&Math.abs(pos.z-z)<=d+.001),JSON.stringify({pos,start,i}))
      for(const other of testLoads)if(other.g!==g)assert.ok(pos.distanceTo(center(other.g))>.416)
      if(Math.abs(pos.z-room.front)<.286){
        seen.add(g)
        assert.ok(Math.abs(pos.x-room.door)+.206<.694-.047)
      }
    }
  }
  assert.equal(seen.size,6)
  assert.deepEqual(events.map(e=>e.roll?'转':e.lid?'盖':'入'),['转','入','转','入','转','入','盖'])
  for(const {g,start} of testLoads)assert.ok(Math.abs(center(g).z-start.z)>1.6)
  trade(0,6,true)
  for(const {g,start} of testLoads)assert.ok(center(g).distanceTo(start)<.001)
})


test('点过的醒猫在离开后认出一次回访，未走远不能连续触发',()=>{
  const server=population().find(c=>c.parent.name==='window-seat')
  const eye=eyeAt('檐下两盏')
  advanceCats(28,eye)
  const pt=new Vector3(0,server.chin,server.snout).applyMatrix4(server.direction)
  assert.equal(greet(new Raycaster(eye,pt.sub(eye).normalize()).ray,28)?.id,server.id)
  advanceCats(31,eye.clone().addScalar(33));advanceCats(34,eye)
  assert.equal(server.returned,34)
  advanceCats(57,eye)
  assert.equal(server.returned,34)
  server.touch=-100;server.familiar=false;server.returned=undefined
})

test('收摊时两位摊主的右爪跟着摇柄转，收完松爪',async()=>{
  const {trade}=await import('./lodging.js'),{visit}=await import('./streetStay.js')
  const at=eyeAt('收摊之前')
  trade(0,0,true)
  const wheels=scene.getObjectsByProperty('name','basket-winch').filter(w=>w.position.distanceTo(at)<7)
  assert.equal(wheels.length,2)
  for(let i=0;i<53;i++){
    const t=i*.1
    trade(2,t,false);visit(t,2);advanceCats(t,at)
    if(i<4||i>48)continue
    for(const w of wheels){
      const seller=population().find(c=>c.parent.name==='shopkeeper'&&c.parent.position.distanceTo(w.position)<.57)
      assert.ok(seller)
      const paw=new Vector3().setFromMatrixPosition(partWorld(seller.slots.leg1[1]))
      const k=w.position.z>834?-1:1
      const grip=new Vector3(.042,0,k*.055).applyQuaternion(w.quaternion).add(w.position)
      grip.y+=.031
      assert.ok(paw.distanceTo(grip)<.002)
    }
  }
  trade(0,6,true);visit(6,0);advanceCats(0,at)
})

test('步行在商埠岸沿止步，东南小岛能从埠根上坡走回岛上',()=>{
  for(const [w,{y}] of waters.entries()){
    setLight(w,0)
    const {eye,aim,controls,move}=walking('老栈柱下')
    eye.y+=y;aim.y+=y;controls.update()
    for(let j=0;j<30;j++)move(1,0,false,.1,w,true)
    assert.ok(eye.z>159.54&&eye.z<161.3)
  }
  setLight(0,0)
  const {eye,aim,controls,move}=walking('苇岸归舟')
  aim.set(1120,1.949,602.71);controls.update()
  for(let j=0;j<104;j++)move(1,0,false,.1,0,true)
  assert.ok(eye.z>603.7&&eye.y>2.68,eye.toArray().join())
})


test('近景初始落脚，逐景按步行键都能起步，短埠和屋脊能继续走',()=>{
  let checked=0
  for(const view of views){
    const {eye,controls,move}=walking(view.title)
    if(controls.getDistance()>18)continue
    const origin=eye.clone(),w=view.water??0
    setLight(w,view.light??0)
    for(let j=0;j<12;j++){
      advanceCats(j*.1,eye)
      move(1,0,false,.1,w,true)
    }
    const dist=Math.hypot(eye.x-origin.x,eye.z-origin.z)
    assert.ok(dist>.25,view.title)
    if(['等船的猫','屋脊小路'].includes(view.title))assert.ok(dist>1.3)
    checked++
  }
  assert.equal(checked,32)
  setLight(0,0)
})


test('俯身转柄时披布面片随背部起伏，取三角形边中点和中心查穿插',async()=>{
  const {trade}=await import('./lodging.js'),{visit}=await import('./streetStay.js')
  const eye=eyeAt('收摊之前')
  trade(0,0,true)
  const at=(shape,cat)=>cat.slots.breath.find(p=>p.batch.mesh.name===shape)
  for(let j=0;j<=52;j++){
    const t=j/10
    trade(2,t,false);visit(t,2);advanceCats(t,eye,true)
    const sellers=population().filter(c=>c.parent.name==='shopkeeper'&&c.point.distanceTo(eye)<7)
    assert.equal(sellers.length,2)
    for(const cat of sellers){
      const shawl=at('shawl',cat),body=at('coat',cat)
      const relative=partWorld(body).invert().multiply(partWorld(shawl))
      const g=shawl.batch.mesh.geometry,idx=g.index
      const v=i=>new Vector3().fromBufferAttribute(g.attributes.position,idx.getX(i)).applyMatrix4(relative)
      for(let i=0;i<idx.count;i+=3){
        const a=v(i),b=v(i+1),c=v(i+2)
        assert.ok(a.clone().add(b).add(c).divideScalar(3).length()>1.02)
        for(const [one,two] of [[a,b],[b,c],[c,a]])assert.ok(one.clone().lerp(two,.5).length()>1.02)
      }
    }
  }
  trade(0,6,true);visit(6,0);advanceCats(0,eye)
})

test('滑台上过筐时，客猫一侧仍留出从街到屋里的通路',async()=>{
  const {trade}=await import('./lodging.js'),{visit}=await import('./streetStay.js')
  for(const phase of [0,.72,1.68,3.37]){
    const {eye,aim,controls,move}=walking('黄墙屋门前')
    eye.x+=.233;aim.x+=.233;controls.update()
    trade(0,0,true)
    for(let j=0;j<44;j++){
      const t=phase+j/10
      trade(2,t,false);visit(t,2);advanceCats(t,eye,true)
      for(const g of scene.getObjectsByProperty('name','market-basket')){
        const mesh=g.getObjectByName('post'),m=new Matrix4()
        mesh.getMatrixAt(0,m);mesh.updateWorldMatrix(true,false)
        const p=new Vector3().setFromMatrixPosition(m.premultiply(mesh.matrixWorld))
        assert.ok(Math.hypot(eye.x-p.x,eye.z-p.z)>.36)
      }
      move(1,0,false,.1,0,true)
    }
    assert.ok(eye.z<829)
  }
  trade(0,10,true);visit(10,0);advanceCats(0,eyeAt('黄墙屋门前'))
})


test('平水、冬桥、春涨往返均能在到达埠起步，继续走向岸上',()=>{
  for(const w of [0,1,2])for(const old of [true,false]){
    const {eye,aim,move,controls}=walking('等船的猫'),pose=arrival(w,old)
    eye.fromArray(pose.eye);aim.fromArray(pose.aim)
    setLight(w,0);controls.update()
    const dir=old?1:-1
    const start=eye.x
    for(let i=0;i<17;i++){
      advanceCats(i*.1,eye)
      move(1,0,false,.1,w,true)
      assert.ok(eye.x*dir>0)
    }
    assert.ok((eye.x-start)*dir>1.45,JSON.stringify({w,old,start,eye}))
  }
  setLight(0,0)
})

test('平水两端的铜边木阶和邻近缓坡各自能走通，过长檐不撞廊柱',()=>{
  setLight(0,1)
  for(const old of [false,true])for(const lane of [1.594,2.96]){
    const {eye,aim,move,controls}=walking('等船的猫'),pose=arrival(0,old)
    eye.fromArray(pose.eye);aim.fromArray(pose.aim)
    eye.z=aim.z=lane;controls.update()
    const dir=old?1:-1
    for(let i=0;i<106;i++){
      const before=eye.clone()
      advanceCats(i*.1,eye)
      move(1,0,false,.1,0,true)
      assert.ok((eye.x-before.x)*dir>.12,JSON.stringify({old,lane,i,eye}))
      assert.ok(eye.y>=before.y-.061&&eye.y<before.y+.2)
    }
    assert.ok(eye.y>quayWalk.top)
  }
  setLight(0,0)
})

test('固定机位留在水上，离船后篷下的阴影随船离开',()=>{
  const w=248,h=156
  function capture(){
    let pixels
    const ctx={
      createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
      putImageData:img=>{pixels=new Uint32Array(img.data.buffer.slice(0))}
    }
    const renderer=softwareRenderer({style:{},getContext:()=>ctx})
    renderer.setSize(w,h)
    return (camera,light)=>{renderer.render(camera,light);return pixels}
  }
  for(const water of [0,2]){
    const camera=new PerspectiveCamera(57,w/h,.036,34000)
    const [x,y,z]=crossing(water,.35)
    camera.position.set(x+1,y+2.3,z+4.5)
    camera.lookAt(x,y,z)
    setLight(water,0);moveFleet(water,0,.35)
    const locked=capture(),before=locked(camera,0)
    moveFleet(water,0,.68)
    const after=locked(camera,0),fresh=capture()(camera,0)
    assert.ok(before.some((v,i)=>v!==after[i]),'船没有移动')
    const different=after.reduce((n,v,i)=>n+(v!==fresh[i]),0)
    assert.equal(different,0,'原机位有残影 '+different)
  }
  setLight(0,0);moveFleet(0,0,0)
})

test('短埠三花认得从面前走过再回来的猫；俯瞰和背后不触发',()=>{
  const cat=population().find(c=>c.quayKeeper)
  summer.visible=true
  const front=new Vector3(61.9,3.45,1.58),far=new Vector3(45,3.5,1)
  advanceCats(100,far)
  cat.familiar=false;cat.away=false;cat.returned=undefined
  advanceCats(101,new Vector3(63.5,3.43,1.9))
  advanceCats(102,new Vector3(62,4.27,1.5))
  assert.equal(cat.familiar,false)
  advanceCats(103,front)
  assert.equal(cat.familiar,true)
  assert.equal(cat.returned,undefined)
  advanceCats(106,far)
  advanceCats(119,front)
  assert.equal(cat.returned,119)
  advanceCats(147,front)
  assert.equal(cat.returned,119)
})
