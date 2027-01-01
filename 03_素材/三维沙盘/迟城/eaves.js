// 一小截临院的矮檐。猫在屋脊上拨叶子，落到哪一条瓦沟，站在檐下才知道。
import * as T from 'three'
import {PI,cos,sin,smooth,size} from './atlas.js'
import {scene,box,put,post,beam,local,seasonal,rand,pick} from './parts.js'
import {at} from './guide.js'
import {catModel} from './cats.js'
import {roof} from './town.js'

const chips=[],watchers=[]
const width=3.32,depth=1.42,height=.67,rise=.316
let shed,turn=0,adult
function leaf(){
 const g=new T.Group()
 // 纵向的主脉稍稍拱起。叶片两面都着色，迎风翻动时能看见叶背。
 const vein=new T.MeshLambertMaterial({color:0xb5732b})
 const side=new T.MeshLambertMaterial({color:pick([0xf0af19,0xe99128,0xb9792a,0xe1be45]),side:T.DoubleSide})
 const p=[],indices=[]
 for(let j=0;j<=9;j++){
  const t=j/9,x=.036*(t*2-1),w=Math.pow(sin(PI*t),.77)*.018
  p.push(x,.002*t,w,x,.005*sin(PI*t),0,x,-.002*t,-w*.92)
  if(j)for(let i=j*3;i<=j*3+1;i++)indices.push(i-3,i-2,i,i,i-2,i+1)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));geometry.setIndex(indices)
 geometry.computeVertexNormals()
 g.add(new T.Mesh(geometry,side))
 const stem=new T.Mesh(new T.CylinderGeometry(.00065,.0009,.083,5),vein)
 stem.rotation.z=PI/2;stem.position.set(-.005,.003,0);g.add(stem)
 return g
}
function onTile(x,t){
 return height+rise*((1-t)**1.44+.139*(2*x/width)**6*(.5+.5*t))+.017
}
export function buildEaves(p,actors){
 shed=new T.Group()
 shed.position.fromArray(at(p,4.4,-.035,1.21))
 shed.rotation.y=p.angle;scene.add(shed)
 local(...shed.position.toArray(),p.angle,()=>{
  roof(width,depth,height,rise)
  const wood=0x724631
  for(const i of [-1,1]){
   for(const s of [-1,1])post(i*1.25,0,s*.447,.053,height,wood)
   box(i*.923,.238,-.44,.977,.489,.075,0xd7bf92)
   box(i*.836,.47,-.416,1.119,.05,.126,wood)
   for(let j=-3;j<=3;j++)box(i*.867+j*.128,.25,-.392,.023,.482,.02,wood)
  }
  for(let i=-17;i<=17;i+=2){
   const x=width*i/38
   put('post',x,height-.029,depth*.5+.022,.037,.054,.037,0x414445,0,PI/2)
   for(let j=0;j<6;j++){
    const point=k=>[x,onTile(x,k/6)-.009,depth*k/12]
    beam(point(j),point(j+1),.031,0x4e5157,.018)
   }
  }
  // 靠檐一侧铺一溜不怕雨的暖石。
  for(let j=-5;j<=5;j++)box(j*.316,.009,1.16,.31,.017,.627,0xaf9775)
  seasonal(4,()=>{
   for(let j=0;j<74;j++){
    const x=rand(-1.46,1.46),z=rand(.13,1.89)
    const y=j%3===0?onTile(x,z/2.1):.025
    put('pebble',x,y,j%3===0?z*depth/4.2:z,.018,.004,.036,pick([0xcd8f3b,0xd6a33e,0x9d542a]),rand(-2,2))
   }
  })
 })
 function cat(x,y,z,coat,pose,yaw,tilt,scale){
  const [u,v,w]=at(p,4.4+x,y-.035,z+1.21)
  catModel(scene,actors,{x:u,y:v,z:w,coat,pose,yaw:p.angle+yaw,tilt,size:scale,seed:actors.length})
  return actors.at(-1)
 }
 adult=cat(-.2,height+rise+.037,-.012,'grey','loaf',.38,.42,1)
 watchers.push(cat(-.36,.022,1.27,'peach','sit',2.56,-.63,size.kitten))
 watchers.push(cat(.321,.023,1.185,'tux','sit',-1.99,-.58,size.kitten))
 for(let i=0;i<10;i++){
  const chip=leaf()
  chip.visible=false;shed.add(chip);chips.push(chip)
 }
}
// 音量留得很低。只在主动点「听」时，用短噪声擦过几道瓦缝。
let context,noise,hushed=false
export function quietEaves(on){
 hushed=on
 if(on&&context){
  noise?.stop()
  context.suspend().catch(()=>{})
 }
}
const grooves=[-.349,.1747,0]
function rustle(){
 if(hushed||!window.AudioContext)return
 try{
  context??=new AudioContext()
  if(context.state==='suspended')context.resume().catch(()=>{})
  const lane=grooves[turn]
  const n=Math.ceil(context.sampleRate*1.4),data=context.createBuffer(1,n,context.sampleRate)
  const channel=data.getChannelData(0)
  const beats=[.09,.315,.53,.732,.867,.979,1.07].map((t,i)=>t+lane*.052*sin(3*i))
  for(let j=0;j<n;j++){
   const t=j/context.sampleRate
   const pulse=beats.reduce((v,u)=>v+Math.exp(-Math.abs(t-u)*34),0)
   channel[j]=(Math.random()-.5)*(.12*pulse+.026*sin(PI*t/1.4)**2)
  }
  const filter=context.createBiquadFilter()
  filter.type='bandpass';filter.frequency.value=2740+lane*630;filter.Q.value=.8
  noise=context.createBufferSource();noise.buffer=data;noise.connect(filter)
  if(context.createStereoPanner){
   // 檐下正望屋脊。叶子沿同一条沟靠近，越近左右越分明。
   const stereo=context.createStereoPanner()
   stereo.pan.setValueAtTime(lane*.82,context.currentTime)
   stereo.pan.linearRampToValueAtTime(lane*2.28,context.currentTime+1.22)
   filter.connect(stereo).connect(context.destination)
  }else filter.connect(context.destination)
  noise.start()
 }catch{noise=null}
}
export function resetEaves(){
 if(noise){noise.stop();noise=null}
 for(const chip of chips)chip.visible=false
 for(const cat of watchers.concat(adult||[]))cat.head.rotation.set(cat.tilt,cat.look,0,'YXZ')
}
export function listen(){
 turn=(turn+1)%3
 rustle()
}
export function sweep(t){
 const channel=grooves[turn]
 const lead=.09
 for(const [i,o] of chips.entries()){
  const start=lead+i*.092
  const u=smooth((t-start)/1.13),v=Math.min(1,Math.max(0,(t-start-1.13)/1.41))
  const x=channel+.008*sin(i*4),k=.114+.886*u
  const a=v*PI*2+i*2,spread=sin(v*PI)
  const hop=.035*Math.abs(sin(v*21))*smooth((v-.75)*4)
  const z=k*depth*.5+.356*v+spread*sin(a)*.098+.036*(i%5)*v
  const y=onTile(x,k)*(1-v)+(.024+.003*(i%3))*v+spread*.042*sin(a)+hop
  o.position.set(x+.174*spread*sin(a*.84)+.152*v*cos(i*2),y,z)
  o.rotation.set(sin(a)*spread*3,i*1.74+v*4,.158*(1-u)+sin(a)*spread*1.42)
  o.visible=t>=start
 }
 adult.head.rotation.x=adult.tilt+.249*sin(smooth(t/1.4)*PI)
 for(const [i,a] of watchers.entries()){
  const f=smooth((t-1.08-.18*i)/1.87)
  a.head.rotation.set(a.tilt+f*1.171,(i?.41:-.328)*f+channel*.72*sin(PI*f),.149*sin(t*5+i)*f,'YXZ')
 }
 return t<3.74
}
