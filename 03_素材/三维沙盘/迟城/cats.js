import {blinkAt} from '../共同营造/资产库/猫颜.mjs'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {residents} from '../共同营造/猫.js'
export const {catModel,contact,touchCat,watch}=residents(T,mergeGeometries)

// 旧渡的空位一直留着。小橘猫时而回望石埠，岸上的白猫有时才抬头。
// 灯棚的两只认得头一盏灯，灯一路亮过去时，小的多看一会儿。
export function neighbourhood(actors,request){
 const locals=actors.filter(a=>a.habit)
 let origin=performance.now(),held=null,timer,lastLight=-Infinity
 const seconds=()=>((held??performance.now())-origin)/1000
 const ease=t=>T.MathUtils.smoothstep(t,0,1)
 const glance=(t,length)=>ease(t/.58)*(1-ease((t-length)/.84))
 function pose(a,nod,turn,tip){
  a.head.rotation.set(a.tilt+nod,a.look+turn,tip*.09,'YXZ')
  a.tail.rotation.y=.14*tip
 }
 function draw(eye,time,leaf,touching){
  clearTimeout(timer)
  if(touching)return
  const t=seconds(),night=time===2,hot=leaf===0&&time===0
  const span=hot?19:time===3?9:leaf===2?11:14
  const lap=Math.floor(t/span),u=t%span
  const lightAge=t-lastLight
  const fresh=night&&lightAge<8
  let near=false
  for(const a of locals){
   if(!a.root.visible||eye.distanceToSquared(a.root.position)>36)continue
   near=true
   if(!a.asleep)a.lids?.(blinkAt(t,a.root.position.x+a.root.position.z))
   if(a.habit==='aboard'){
    const shore=night?0:glance(u,2.5)
    pose(a,night?.28:-.17*shore,.54*shore-.5*glance(u-5,1.6),shore*Math.sin(4*u))
   }else if(a.habit==='ashore'){
    const reply=night||hot||lap%3===2?0:glance(u-.86,2.7)
    const down=glance(u-5,hot?8:2)
    pose(a,.28*down+.13*reply,reply*.11-.68*down,reply*Math.sin(3*u))
   }else if(a.habit==='lamp'){
    const follow=night?glance(fresh?lightAge:t%13,2.45):0
    const turn=glance(t%13-5,hot?1:3.7)
    pose(a,.27*turn-.53*follow,1.04*turn-.93*follow,turn*Math.sin(t*3))
   }else if(a.habit==='underLamp'){
    const follow=night?glance((fresh?lightAge:t%13)-.54,fresh?5.9:3.1):0
    const up=glance(t%13-5.91,2.24)
    pose(a,(hot?.29:.09)-.52*follow-.32*up,-.81*up-.58*follow,follow*Math.sin(t*4))
   }
  }
  if(near&&held===null)timer=setTimeout(request,85)
 }
 function quiet(on){
  const now=performance.now()
  if(on&&held===null){held=now;clearTimeout(timer)}
  if(!on&&held!==null){origin+=now-held;held=null;request()}
 }
 return {draw,quiet,lit:()=>{lastLight=seconds()}}
}
