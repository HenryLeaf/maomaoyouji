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
import {views, waters, crossing, bed, pools,dockEast,dockWest} from './map.js'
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
  const specs={skiff:[2,.62,.08],ferry:[3.6,1.15,.18],passenger:[6.4,1.8,.25],cargo:[8,2.1,.35]}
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
      close(size.x,.45);close(size.y,.04);close(size.z,1.8)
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
      const floor=({2:5.85,3:8.59,4:5.856,14:7.63,15:9.55,16:62.552,17:1.22,18:1.22})[i]??4.11
      m.updateMatrixWorld()
      const foot=m.children.filter(c=>c.isGroup).map(leg=>{
        const dot=leg.getObjectByName('dot'),matrix=new Matrix4()
        dot.getMatrixAt(dot.count-1,matrix)
        const e=matrix.premultiply(dot.matrixWorld).elements
        return e[13]-Math.hypot(e[1],e[5],e[9])
      })
      assert.equal(foot.length,4)
      if(stops[i])close(Math.max(...foot),floor)
      if(i!==19)close(Math.min(...foot),floor)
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
  server.touch=-100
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
      close(paw[14]+paw[10],tray.position.z-.137,.006)
      close(paw[13]-paw[5],tray.position.y+.013,.002)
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
