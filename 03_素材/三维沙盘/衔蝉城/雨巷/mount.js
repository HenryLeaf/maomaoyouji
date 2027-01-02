// The city owns its camera, lights, clock, weather, input and walkable surfaces.
// Only the metres-based detail group and an offscreen reflection are local.
import * as T from 'three'
import {rain,inside} from '../../../../skill/m3d/05_技术实践/可复用代码与测试/雨巷/rain.mjs'
import {painting} from './paint.js'
import {build} from './scene.js'
import {m,N,origin} from './anchor.js'

export function mountLane(scene,renderer,soft,deck){
 const root=new T.Group()
 root.name='鱼市至半坡'
 root.position.set(0,deck[1],-origin)
 root.scale.setScalar(1/m)
 scene.add(root)
 const paint=painting(root,renderer,soft),world=build(root,paint,deck)
 const {blocks,cover,drops,height,cats}=world
 if(!soft)rain(T,root,paint.uni,{bounds:[-3.4,3.4,N(16),N(117)],floor:height,
    metres:m,cover,drops,density:108})
 const render=paint.prepare(world)
 function clear(x,z,h){
  if(Math.abs(x)>9||z> -16||z< -116)return true
  const n=N(-z)
  if(h>deck[1]+height(n)/m+2)return true
  return !blocks.some(([a,b,w,d])=>Math.abs(x*m-a)<w&&Math.abs(n-b)<d)
 }
 const clamp=T.MathUtils.clamp
 function nearby({x,y,z}){
  const n=N(-z),distance=Math.max(Math.abs(x)-4,16+z,-z-115,Math.abs(y-deck[1]-height(n)/m)-4)
  return 1-clamp(distance/9,0,1)
 }
 function hearing(eye){
  const level=nearby(eye)
  return level*(cover.some(c=>inside(eye.x*m,N(-eye.z),c))?.31:1)
 }
 let t=1,then=0
 function update(cam,now,wet,hour,freeze,changed){
  const eye=cam.position,n=N(-eye.z)
  root.visible=Math.abs(eye.x)<145&&eye.z<87&&eye.z> -230&&eye.y<141
  if(!root.visible)return
  cam.layers.enable(2)
  if(!freeze)t+=Math.min(.16,Math.max(0,(now-then)/1000))
  then=now
  for(const [i,c] of cats.entries()){
   if(c.sleep)continue
   const a=t*(.85+.044*i)+i*1.17,dx=eye.x*m-c.x,dz=c.n-n
   const angle=Math.atan2(dx,dz)-c.root.rotation.y
   const face=Math.atan2(Math.sin(angle),Math.cos(angle))
   c.head.rotation.y=Math.hypot(dx,dz)<1.83&&Math.abs(face)<1.54?
    clamp(face,-.65,.65):.197*Math.sin(a)
   c.head.rotation.x=.047*Math.sin(a*1.7)-.049
   c.lids.scale.y=clamp(Math.abs((a+1.46)%4.07-2.036)*11,.05,1)
  }
  render(cam,t,hour===3?1:!wet&&hour===2?2:0,wet,height(n)+.009,changed)
 }
 return {update,nearby,hearing,clear,size:paint.size}
}
