import {closeSounds} from '../共同营造/近响.js'
import {creek} from './land.js'
import {shelters,T} from './craft.js'
import weather from './资产/天候.json' with {type:'json'}
// Fixed eaves in world space. No music, no autoplay, no catch-up after a pause.
export function hearing(camera,read,weatherAt){
 const sounds=closeSounds(),lastStep=new T.Vector3()
 let walk=false
 const step=()=>{
  if(!walk||camera.position.distanceTo(lastStep)<.34)return
  lastStep.copy(camera.position)
  const {x,z}=lastStep,inside=shelters.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d)
  sounds.play(inside?'pad':'stone',lastStep.clone().setY(lastStep.y-.32),camera)
 }
 function windProfile(freq,gain,audio){
  const gate=sounds.attach(audio)
  let active=false,drip=0
  setInterval(()=>{
   if(!active||document.hidden)return
   const {x,y,z}=camera.position,w=weather[read()],river=Math.exp(-Math.hypot(z,y)/15)
   const stream=Math.exp(-Math.abs(x-creek(-z))/5),rain=weatherAt(x)
   const dry=shelters.some(([a,b,w,d,h])=>y<h&&Math.abs(x-a)<w&&Math.abs(z-b)<d)
   freq.setTargetAtTime(380+920*stream+rain*(dry?910:1920),audio.currentTime,.31)
   gain.setTargetAtTime((dry?.59:1)*(.014+.028*river+.016*stream+.04*w.wind),audio.currentTime,.28)
   if(rain&&audio.currentTime>drip){
    const edge=z< -6.55?-6.99:-5.97
    sounds.play('water',new T.Vector3(Math.min(4.6,Math.max(-4.6,x+Math.random()*2-1)),1.13,edge),camera)
    drip=audio.currentTime+.39+Math.random()*1.42
   }
  },230)
  return on=>{active=on;gate(on);if(!on)gain.value=0}
 }
 return {windProfile,step,walking:on=>{walk=on;lastStep.copy(camera.position)}}
}
