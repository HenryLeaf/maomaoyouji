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
  let blocked,zoom=0,lastDistance=0
  function moveTo(x,y,z,water,close){
    if(y<=190)y=Math.max(y,floor(x,z,water))
    if(close)y=Math.max(y,support(x,z,eye.y,water))
    if(close&&blocked(eye,x,z,y))return false
    eye.set(x,y,z)
    return true
  }
  return (forward,right,fast,seconds,water)=>{
    if(!forward&&!right||seconds<=0)return
    const close=closeView(controls)
    if(close)blocked??=obstacles(world)
    // 相机局部 -Z 是画面中心的视线，+X 是画面右侧。每帧都跟随转头和俯仰。
    direction.set(right,0,-forward).normalize().applyQuaternion(camera.quaternion)
    const distance=controls.getDistance()
    if(Math.abs(distance-lastDistance)>1e-6)zoom=distance
    const speed=Math.min(560,Math.max(2.4,distance*.42))*(fast?3:1)
    const length=speed*Math.min(.1,seconds)
    const n=close?Math.ceil(length/.15):1
    const {x:dx,y:dy,z:dz}=direction.multiplyScalar(length/n)
    offset.subVectors(controls.target,eye)
    for(let i=0;i<n;i++){
      const y=eye.y+dy
      if(moveTo(eye.x+dx,y,eye.z+dz,water,close))continue
      // 斜碰墙面时分轴滑行，同一步的升降只算一次。
      if(dy)moveTo(eye.x,y,eye.z,water,close)
      if(dx)moveTo(eye.x+dx,eye.y,eye.z,water,close)
      if(dz)moveTo(eye.x,eye.y,eye.z+dz,water,close)
    }
    // 从全景下降时收近环绕中心，步速和近裁剪面随之缩小。回升时恢复原缩放。
    const clearance=eye.y-floor(eye.x,eye.z,water)
    lastDistance=Math.min(zoom,Math.max(5,4*clearance))
    offset.setLength(lastDistance)
    controls.target.copy(eye).add(offset)
    controls.update()
  }
}
