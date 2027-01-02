import * as T from 'three'
import {random} from './map.js'
import {lake,mill} from './waterways.js'
import {PI,sin,cos,abs,max,min} from './craft.js'

import {makeWeather} from '../共同营造/资产库/夏云与天光.mjs'
export const {weather}=makeWeather(T,random,PI,sin,cos,abs,max,min)
export function spill(scene,homes){
 const points=[new T.Vector3(lake[0]+18.22,1.53,lake[1]+29.12),new T.Vector3(lake[0]+16.56,1.11,lake[1]+30.03),new T.Vector3(mill[0]+24,1.48,-39.97)]
 for(const {x,z,yaw,d,studio,w} of homes){
  if(studio)continue
  for(const side of [-1,1])for(const a of [-1,1]){
   const u=a*w*.29,v=side*(d/2+.19)
   points.push(new T.Vector3(x+u*cos(yaw)+v*sin(yaw),1.07,z-u*sin(yaw)+v*cos(yaw)))
  }
 }
 const lights=Array.from({length:4},()=>{
  const o=new T.PointLight(0xffaa59,0,1.39,1.67);scene.add(o);return o
 })
 const last=new T.Vector3(Infinity,0,0)
 let previous
 return (p,hour)=>{
  if(hour===previous&&last.distanceToSquared(p)<.075)return
  last.copy(p);previous=hour
  if(hour===3||hour===2)points.sort((a,b)=>a.distanceToSquared(p)-b.distanceToSquared(p))
  lights.forEach((l,i)=>{
   const q=points[i]
   l.position.copy(q)
   l.intensity=(hour===3?.54:hour===2?.134:0)*min(1,max(0,4.7-q.distanceTo(p)))
  })
 }
}
