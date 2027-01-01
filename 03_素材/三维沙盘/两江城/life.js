// 坐、卧、走、乘船都用同一套关节。动作只改近处的实例，不为每只猫拆出一批网格。
import {Vector3,Matrix4,Euler,MathUtils,Quaternion} from 'three'
import {anchor,bind,world} from './model.js'

const {sin,cos,abs,PI}=Math
const {clamp,smoothstep}=MathUtils
const residents=[]
const tmp=new Matrix4(),turn=new Euler(0,0,0,'YXZ'),rot=new Matrix4(),shift=new Matrix4()
const head=new Matrix4(),joint=new Matrix4(),body=new Matrix4()
const one=new Vector3(1,1,1),delta=new Vector3()
const forward=new Vector3(),side=new Vector3()
const updated=new Set()
const wrist=new Vector3(),shoulder=new Vector3(.134,.504,.182)
const restPaw=new Vector3(.134,.079,.247),down=new Vector3(0,-1,0),q=new Quaternion(),inverse=new Matrix4()
const hash=k=>MathUtils.euclideanModulo(Math.sin((k+5)*79.23)*47521.03,1)
export function span(t,a,b,rise,fall=rise){
  return smoothstep(t,a,a+rise)*(1-smoothstep(t,b-fall,b))
}
export function resident(id,scale,pose){
  const {parent,frame}=anchor()
  frame.scale(one.setScalar(scale))
  const basis=frame.clone().invert()
  const slots={}
  const rig={id,parent,frame,slots,...pose,seed:hash(id),pace:hash(id+39),touch:-100,
    origin:new Vector3().setFromMatrixPosition(frame),point:new Vector3(),direction:new Matrix4(),
    size:frame.getMaxScaleOnAxis(),near:false}
  rig.attach=(name,fn)=>{
    const parts=slots[name]??=[]
    const start=parts.length
    bind(parts,fn)
    for(let i=start;i<parts.length;i++)parts[i].base.premultiply(basis)
  }
  residents.push(rig)
  return rig
}
function pose(parts,matrix){
  if(!parts)return
  for(const part of parts)setPart(part,matrix)
}
function setPart({batch,index,base},matrix){
  const mesh=batch.mesh
  if(!mesh)return
  mesh.setMatrixAt(index,tmp.multiplyMatrices(matrix,base))
  updated.add(mesh.instanceMatrix)
}
function pivot(out,base,x,y,z,rx,ry,rz,sy=1,dx=0,dy=0,dz=0){
  rot.makeRotationFromEuler(turn.set(rx,ry,rz,'YXZ'))
  if(sy!==1)rot.scale(one.set(1,sy,1))
  rot.setPosition(x+dx,y+dy,z+dz)
  out.multiplyMatrices(base,rot).multiply(shift.makeTranslation(-x,-y,-z))
  return out
}

function animate(rig,time,eye,night,passers,ferryAt){
  const {slots:s,seed,pace,rest,asleep,walk,chin,snout,frame,external,point}=rig
  const phase=time+seed*23,age=time-rig.touch
  const welcome=span(time-(rig.returned??-100),0,3.6,.53,1.23)
  const wake=Math.max(span(age,0,3.2,.35,1),welcome*.81)
  const calm=rest||asleep,active=night?seed>.63:seed>.24
  const breath=sin(time*(1.26+pace*.92)+seed*50)*(calm?.019:.013)
  const period=active?8+seed*7:16+seed*10
  const beat=phase%period
  const glance=rig.action?0:span(beat,0,period*.55,1.2,1.37)
  let yaw=glance*(.31+.29*pace)*sin(Math.floor(phase/period)*2.3+pace*9.3)
  let pitch=.07*sin(phase*.83)*glance
  const blink=(time+pace*11)%(3.2+seed*4.6)
  let shut=Math.max(span(blink,0,.31,.088,.175),span(age,.64,1.63,.29,.52))
  if(welcome)shut=Math.max(shut,span(time-rig.returned,1.04,2.37,.53,.51))
  // 路过的猫进入视野才留意，不追着背后已经走远的猫转一圈。
  forward.setFromMatrixColumn(rig.direction,2).normalize()
  side.setFromMatrixColumn(rig.direction,0).normalize()
  if(!walk&&!asleep&&!external){
    let nearest=2.7
    for(const p of passers){
      delta.subVectors(p.position,point)
      if(abs(delta.y)>.56)continue
      const d=delta.length()
      if(d>nearest||delta.dot(forward)<-.06)continue
      nearest=d
      const mix=1-smoothstep(d,1.14,2.7)
      const look=Math.atan2(delta.dot(side),delta.dot(forward))
      yaw+=(clamp(look,-.97,.97)-yaw)*mix
      pitch+=.1*mix
    }
  }
  // 渡船临埠时先望船，跳板放下才低头。熟客走到跟前时让出视线。
  if(rig.quayKeeper){
    const vessel=1-smoothstep(ferryAt,.05,.135)
    const plank=1-smoothstep(ferryAt,0,.04)
    yaw+=(-.62+.31*plank-yaw)*vessel
    pitch+=(.115+.26*plank-pitch)*vessel
  }
  if(wake&&!asleep){
    delta.subVectors(eye,point)
    const angle=Math.atan2(delta.dot(side),delta.dot(forward))
    yaw+=(clamp(angle,-1.07,1.07)-yaw)*wake
    pitch+=(clamp(-Math.atan2(delta.y-rig.size*chin,Math.hypot(delta.x,delta.z)),-.53,.36)-pitch)*wake
  }
  const activity=rig.action?.(time)??{}
  // 先抬爪舔一舔，再从颊边往耳根抹过去。落爪后接回原来的坐姿。
  const t=(time+seed*37)%(active?23+pace*11:36+pace*17)
  const wash=activity.wash??(calm||external||walk||rig.action?0:span(t,0,4.6,.78,.72)*(1-wake))
  const rub=wash*(.5+.5*cos(t*5.7+pace))
  const hand=seed<.5?-1:1
  const stretch=rest?span(phase%(20+pace*9),3,7.5,1.3,2):0
  const drowse=asleep?1:calm?span(beat,1,period*.82,1.95,1.28)*(1-wake):0
  const nod=wash*(.45+.16*sin(t*5.7))+.18*drowse
  if(external||asleep){yaw=0;pitch=0}
  if(activity.yaw!=null)yaw+=activity.yaw
  if(activity.pitch!=null)pitch+=activity.pitch
  yaw=yaw*(calm?.67:1)*(1-wash)+wash*hand*.32
  shut=Math.max(shut,drowse,activity.shut??0,rub*.93)
  pivot(body,frame,0,walk?.55:0,0,0,0,0,1+breath)
  pose(s.breath,body)
  pivot(head,frame,0,external?0:chin,external?0:snout,pitch+nod+.044*stretch,yaw,.058*sin(phase)*glance-hand*.17*rub,
    1,hand*.046*wash,breath*.48-.061*drowse-.099*wash+(activity.lift??0),.046*stretch+(activity.reach??0))
  pose(s.face,head)
  pose(s.eyes,pivot(joint,head,0,external?.019:chin+.019,external?0:snout,0,0,0,asleep?1:1-.915*shut))
  for(const k of [-1,1]){
    const ear=(time+pace*15+k*.16+1)%(6+seed*8)
    const flick=(Math.max(0,1-abs(ear-.22)*4)**2+.76*span(age,0,.53,.11,.32))
    pose(s['ear'+k],pivot(joint,head,k*.2,external?.16:chin+.16,external?0:snout,.38*flick,0,-k*.45*flick))
    const lift=k===hand?wash:0
    if(k===1&&activity.knob){
      const [foreleg,paw]=s.leg1
      wrist.copy(activity.knob).applyMatrix4(inverse.copy(rig.direction).invert())
      wrist.lerp(restPaw,1-activity.grip)
      delta.subVectors(wrist,restPaw)
      setPart(paw,joint.multiplyMatrices(frame,shift.makeTranslation(delta.x,delta.y,delta.z)))
      delta.subVectors(wrist,shoulder)
      const length=delta.length()
      q.setFromUnitVectors(down,delta.normalize())
      rot.makeRotationFromQuaternion(q).scale(one.set(1,length/.506,1))
      rot.setPosition(shoulder)
      joint.multiplyMatrices(frame,rot).multiply(shift.makeTranslation(-shoulder.x,-shoulder.y,-shoulder.z))
      setPart(foreleg,joint)
      continue
    }
    if(k===1&&activity.paw){
      // 肩留在身上，爪垫沿桌面推托边，前臂在肩与爪垫间转动。
      const [foreleg,paw]=s.leg1
      const reach=activity.paw,h=.425-.073*activity.grip
      setPart(foreleg,pivot(joint,frame,.134,.504,.182,-Math.atan2(reach,h),0,0,Math.hypot(h,reach)/.425))
      setPart(paw,pivot(joint,frame,0,0,0,0,0,0,1,0,.073*activity.grip,reach))
      continue
    }
    pose(s['leg'+k],pivot(joint,frame,k*.134,.442,.175,-1.84*lift-.29*rub*lift,0,
      -.23*k*lift,1,0,0,.175*stretch))
  }
  const swish=(.3+.7*span(beat,.2,period*.62,1.2,1.45))*sin(phase*(1.28+pace))
  const paceShift=rig.stride??0
  const brush=(calm?.048:.117)*swish+.07*wake+(rig.sway??0)*paceShift*.159
  pose(s.tail,pivot(joint,frame,0,walk?1.16:.16,walk?-.62:-.46,walk?.22*(1-paceShift)+.066*swish:0,brush,0))
}
function locate(rig){
  const {parent,point,origin,direction,frame}=rig
  if(parent===world){point.copy(origin);direction.copy(frame)}
  else{
    parent.updateWorldMatrix(true,false)
    point.copy(origin).applyMatrix4(parent.matrixWorld)
    direction.multiplyMatrices(parent.matrixWorld,frame)
  }
}
function visible(node){
  for(;node;node=node.parent)if(!node.visible)return false
  return true
}
export function liveNearby(time,eye,night,passers,ferryAt=1){
  let active=false
  updated.clear()
  for(const r of residents){
    r.near=false
    if(!r.familiar&&r.parent===world&&(abs(r.origin.x-eye.x)>21||abs(r.origin.z-eye.z)>21))continue
    if(!visible(r.parent))continue
    locate(r)
    const d=r.point.distanceToSquared(eye)
    // 正面近身经过才算见过，俯瞰、背后和隔层都不计。第二趟才慢眨。
    const passing=r.quayKeeper&&d<1.65**2&&abs(eye.y-r.point.y)<.79&&
      delta.subVectors(eye,r.point).dot(forward.setFromMatrixColumn(r.direction,2))>0
    if(passing)r.familiar=true
    if(r.familiar&&!r.asleep){
      if(d>8*8)r.away=true
      else if(r.away&&(r.quayKeeper?passing:d<2.5*2.5)){
        r.away=false
        if(time-r.touch>3.2&&time-(r.returned??-100)>14)r.returned=time
      }
    }
    if(d>21*21)continue
    r.near=true
    active=true
    if(d>100&&time-r.last<.115)continue
    r.last=time
    animate(r,time,eye,night,passers,ferryAt)
  }
  for(const buffer of updated)buffer.needsUpdate=true
  return active
}
// 点击只在贴近猫的距离内有效。取最近的头或身体，睡着的只动一下耳朵。
export function greet(ray,time){
  let best,depth=9
  for(const r of residents){
    if(!r.near||!visible(r.parent))continue
    for(const [height,z,radius] of [[r.chin,r.snout,.4],[r.rest?.27:r.walk?.63:.43,-.1,.47]]){
      const center=delta.set(0,height,z).applyMatrix4(r.direction)
      const d=ray.origin.distanceTo(center)
      if(d>=depth||ray.distanceSqToPoint(center)>(radius*r.size)**2)continue
      best=r;depth=d
    }
  }
  if(best){
    best.touch=time
    if(!best.asleep&&!best.walk&&!best.external){best.familiar=true;best.away=false}
  }
  return best
}
export const population=()=>residents
