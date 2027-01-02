import {syncView} from '../共同营造/视向.mjs'
import {hitRoom} from './lodging.js'
import {population} from './life.js'
import {inWater} from './streets.js'
import {support} from './walking.js'
import {Matrix4,Vector3} from 'three'
import {islands,ground,radius,east,west} from './basin.js'
import {waters,bed,steps,dockEast,dockWest} from './map.js'
import {river} from './model.js'

// 浮埠与岸上的柱子共用索引。切换季节只改变浮埠高度，水平位置不变。
function obstacles(world){
  const cells=new Map(),matrix=new Matrix4()
  const cell=n=>Math.floor(n/16)
  for(const mesh of [...world.children,...river.children]){
    const post=mesh.name==='post'
    if(!post&&mesh.name!=='wall')continue
    for(let j=0;j<mesh.count;j++){
      mesh.getMatrixAt(j,matrix)
      const m=matrix.elements,x=m[12],y=m[13],z=m[14]
      const w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10])
      const a=m[0]/w,b=m[2]/w,hw=w*(post?1:.5)+.18,hd=d*(post?1:.5)+.18
      const r=Math.hypot(hw,hd)
      const wall={x,z,hw,hd,a,b,top:y+m[5]/2,base:y-m[5]/2,floating:mesh.parent===river}
      for(let i=cell(x-r);i<=cell(x+r);i++)for(let k=cell(z-r);k<=cell(z+r);k++){
        const id=i+','+k
        if(!cells.has(id))cells.set(id,[])
        cells.get(id).push(wall)
      }
    }
  }
  return (old,x,z,y)=>{
    const near=cells.get(cell(x)+','+cell(z))
    if(!near)return false
    return near.some(w=>{
      const level=w.floating?river.position.y:0
      if(y>level+w.top+.1||y<level+w.base-.3)return false
      const inside=(dx,dz)=>Math.abs(dx*w.a+dz*w.b)<w.hw&&Math.abs(dz*w.a-dx*w.b)<w.hd
      // 允许从鼠标环绕误入的模型中退出。
      return inside(x-w.x,z-w.z)&&(old.y>level+w.top+.1||old.y<level+w.base-.3||!inside(old.x-w.x,old.z-w.z))
    })
  }
}

function floor(x,z,water){
  let y=waters[water].y
  if(x>=west&&x<=east){
    y=Math.max(y,bed(x,z))
    if(water===1&&x>=dockWest&&x<=dockEast){
      const [,h,v]=steps(x)
      if(Math.abs(z-v)<1.73)y=Math.max(y,h)
    }
  }
  for(let i=0;i<islands.length;i++){
    if(i===1&&inWater(x,z))continue
    if(radius(i,x,z)<=1)y=Math.max(y,ground(i,x,z))
  }
  const street=islands[4]
  if(Math.abs(x-street.x)<=148&&Math.abs(z-street.z)<=2.9)y=4.11
  if(Math.abs(z)<=16&&(x>=dockEast&&x<=dockEast+14||x<=dockWest&&x>=dockWest-14))y=Math.max(y,3)
  return y+.52
}

export const closeView=controls=>controls.getDistance()<=18

export function createMover(camera,controls,world){
  const eye=camera.position,offset=new Vector3(),direction=new Vector3()
  let blocked,zoom=0,lastDistance=0,footing=null
  function moveTo(x,y,z,water,close,walk){
    if(walk){
      const deck=support(x,z,eye.y,water)
      const groundY=floor(x,z,water)
      if(!Number.isFinite(deck)&&groundY<=waters[water].y+.521)return false
      const next=Math.max(groundY,deck)
      // 机位是拍摄高度。先落到这一格的真实支承，随后只许相邻的小落差。
      const limit=footing?.distanceToSquared(eye)<.00001?.36:2.81
      if(Math.abs(next-eye.y)>limit)return false
      y=next
    }
    if(y<=190)y=Math.max(y,floor(x,z,water))
    if(close)y=Math.max(y,support(x,z,eye.y,water))
    if(close){
      if(blocked(eye,x,z,y)||hitRoom(eye,x,y,z))return false
      for(const cat of population()){
        if(!cat.near)continue
        const p=cat.point,d=(p.x-x)**2+(p.z-z)**2
        if(d<.24**2&&y>p.y-.07&&y<p.y+cat.size*(cat.rest?.88:1.48)
          &&d<(p.x-eye.x)**2+(p.z-eye.z)**2)return false
      }
      // 从岸外回头，沿石脚抬起视线，给岸顶和两侧台阶留出视野。
      if(x>64&&x<67.7&&z<.55&&z>-15)y=Math.max(y,3.43-1.31*Math.max(0,67-x))
    }
    eye.set(x,y,z)
    if(walk)(footing??=new Vector3()).copy(eye)
    return true
  }
  return (forward,right,fast,seconds,water,walk=false)=>{
    if(!forward&&!right||seconds<=0)return
    const close=closeView(controls)
    if(!walk)footing=null
    if(walk&&!close)return
    if(close)blocked??=obstacles(world)
    // 相机局部 -Z 是画面中心的视线，+X 是画面右侧。每帧都跟随转头和俯仰。
    direction.set(right,0,-forward).normalize().applyQuaternion(camera.quaternion)
    if(walk)direction.setY(0).normalize()
    const distance=controls.getDistance()
    if(Math.abs(distance-lastDistance)>1e-6)zoom=distance
    const speed=walk?1.23:Math.min(560,Math.max(2.4,distance*.42))*(fast?3:1)
    const length=speed*Math.min(.1,seconds)
    const n=close?Math.ceil(length/.15):1
    const {x:dx,y:dy,z:dz}=direction.multiplyScalar(length/n)
    offset.subVectors(controls.target,eye)
    for(let i=0;i<n;i++){
      const y=eye.y+dy
      if(moveTo(eye.x+dx,y,eye.z+dz,water,close,walk))continue
      // 斜碰墙面时分轴滑行，同一步的升降只算一次。
      if(dy)moveTo(eye.x,y,eye.z,water,close,walk)
      if(dx)moveTo(eye.x+dx,eye.y,eye.z,water,close,walk)
      if(dz)moveTo(eye.x,eye.y,eye.z+dz,water,close,walk)
    }
    // 从全景下降时收近环绕中心，步速和近裁剪面随之缩小。回升时恢复原缩放。
    const clearance=eye.y-floor(eye.x,eye.z,water)
    lastDistance=Math.min(zoom,Math.max(5,4*clearance))
    offset.setLength(lastDistance)
    controls.target.copy(eye).add(offset)
    syncView(controls)
  }
}
