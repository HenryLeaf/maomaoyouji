import {trading} from './lodging.js'
import {cat,stroll} from './cats.js'
import {streetFronts} from './neighbors.js'
import {settlement} from './basin.js'
import {group,world,part,box} from './model.js'
import {Group,MathUtils,Vector3} from 'three'
import {span} from './life.js'
const pairs=[]
// 经过摊前的熟客，晒架下的主人。收铺后两只都往檐内让，睡猫仍留在原处。
export function customers(){
  const plots=streetFronts(settlement(4).sites)
  for(const j of [42,46,47]){
    const s=plots[j],k=s.angle?-1:1
    const x=s.x-Math.min(2.23,s.w/2-1.62),z=s.z+k*3.044
    const seller=new Group()
    world.add(seller)
    seller.name='shopkeeper'
    const phase=j*3.8
    const winch=new Group()
    winch.name='basket-winch'
    winch.position.set(x+.596,4.281,z+.259*k)
    world.add(winch)
    group(winch,()=>{
      box(0,0,0,.104,.017,.016,0xf1ac41)
      part('post',.042,0,k*.036,.017,.074,.017,0xf1c76a,0,Math.PI/2)
    })
    const state={x,z,k,phase,seller,site:s,winch,knob:new Vector3(),busy:0,lookBack:0}
    pairs.push(state)
    group(seller,()=>{
      const a=cat(0,0,0,0,.366,j%2?0:3)
      a.action=t=>({pitch:.225*state.chat+.216*state.busy,
        ...(state.pull>.001?{grip:state.pull,knob:state.knob}:{}),
        shut:span((t+phase)%21,8.91,9.76,.31,.427)*(1-state.leave),yaw:k*(.44*span((t+phase)%21,7,10,1.2)*state.chat+.56*state.busy-.72*state.lookBack)})
    })
    const visitor=stroll(4.111,[[x-1.04,z+.81*k],[x-.62,z+.66*k],[x+.181,z+.593*k],
      [x+.327,z+.738*k],[x+.27,z+.879*k],[x-.64,z+.974*k]],j%2?6:7,.327,.38,{
        name:'neighbour',
        motion(t){
          const a=(t+phase)%21
          const go=MathUtils.smoothstep(a,0,4.5),back=MathUtils.smoothstep(a,12,17)
          const regular=.434*go+.566*back,withdraw=state.leave??0
          const extra=withdraw*(1-regular)
          return {travel:regular+extra,stride:Math.max((1-withdraw)*(span(a,0,4.5,1.5)+span(a,12,17,1.7)),4*withdraw*(1-withdraw))}
        }
      })
    visitor.cat.action=()=>({yaw:-.69*state.chat*k+.768*state.farewell*k,pitch:.21*state.chat+.12*state.farewell,
      shut:state.blink})
  }
  visit(0,0)
}
export function visit(t,light){
  for(const pair of pairs){
    const {x,z,k,phase,seller}=pair
    const at=trading(pair.site.x),a=(t+phase)%21
    pair.leave=MathUtils.smoothstep(at,.02,.52)
    pair.busy=span((at*3.21)%1,.01,.91,.15,.21)*span(at,0,1,.03,.08)
    pair.lookBack=span(a,12,16,.71,1.6)*(1-pair.leave)
    pair.chat=(1-pair.leave)*span(a,4.5,14,1.2,1.7)
    pair.farewell=span(a,13.32,15.63,.59,.74)*(1-pair.leave)+span(at,.26,.68,.13,.171)
    pair.blink=span(a,8.05,8.77,.28,.3)*(1-pair.leave)
    const winding=span(at,0,1,.076,.065),home=MathUtils.smoothstep(at,.938,1)
    pair.winch.rotation.z=-k*at*6*Math.PI
    pair.pull=span(at,0,1,.05,.061)
    pair.knob.set(.042,0,k*.055).applyQuaternion(pair.winch.quaternion).add(pair.winch.position)
    pair.knob.y+=.031
    seller.position.set(x+.744+.202*home,4.114,z+(.442-.052*winding)*k)
    seller.rotation.y=(k>0?-1.43:-1.712)-k*(.903*winding-.391*pair.chat+.42*pair.lookBack+.237*home)
  }
}
