import {eyeDelta} from '../../../../../共同营造/视向.mjs'
import * as T from 'three'

export function centerline(points){
 return y=>{
  let j=1
  while(j<points.length-1 && y>points[j][1])j++
  const [a,b]=points[j-1],[c,d]=points[j]
  return a+(c-a)*T.MathUtils.clamp((y-b)/(d-b),0,1)
 }
}

export const spacing=.291
export function stair(y){
 const clamp=t=>T.MathUtils.clamp(t,0,1)
 // Last 26 risers close the gap from the last landing to the trail survey.
 if(y>=175)return 40.78+2.6*clamp((y-177)/7.7)
 let k=Math.max(0,y-7),j=Math.floor(k/14),t=k-j*14
 return 1.18+j*3.3+clamp((t-4)/(33*spacing))*3.3
}
// Stair boxes are centred 5 cm below the quantized level and 45 cm high.
export function tread(y){
 const level=stair(y)
 return (y<7?1.18:1.18+.1*Math.floor((level-1.18)*10+.00001))+.175
}

// The inset uses the same metre coordinates as the 3D atlas, north up.
export function inset(world, bay) {
 const svg = document.querySelector('#mini svg')
 const point = (x, y) => [77 + x * .77, 111 - y * .77]
 const line = (points, width, color) =>
  '<polyline points="' + points.map(([x,y]) => point(x,y)).join(' ') +
  '" fill="none" stroke="' + color + '" stroke-width="' + width + '"/>'
 const shore = []
 for(let x=-110;x<=110;x++){
  let y=44
  while(y>0 && bay(x,y)>0)y--
  shore.push([x,y])
 }
 let map='<rect width="154" height="154" fill="#e8e0c0"/>'
 for(const [x,y] of world.groves) {
  if(Math.abs(x)>104 || y>150 || y<0)continue
  const [a,b]=point(x,y)
  map+='<circle cx="'+a+'" cy="'+b+'" r="3" fill="#74875a" opacity=".42"/>'
 }
 for(const [path,w] of world.roads)map+=line(path, w*.8, '#fff9de')
 map+='<polygon fill="#649c95" points="'+[...shore,[110,-102],[-110,-102]].map(p=>point(...p)).join(' ')+'"/>'
 for(const [x,y,l,w] of world.piers)map+=line([[x,y],[x,y-l]],w*.77,'#825638')
 for(const [x,y,w,d,,,,kind] of world.homes) {
  if(Math.abs(x)>104 || y>150 || y<0)continue
  const [a,b] = point(x-w/2,y+d/2)
  map+='<rect x="'+a+'" y="'+b+'" width="'+w*.77+'" height="'+d*.77+'" fill="'+(kind==='民居'?'#867968':'#ac5737')+'"/>'
 }
 svg.innerHTML=map+line(world.roads[0][0],1.8,'#c0662e')+
  '<g><circle r="10" fill="#aa352a" opacity=".24"/><circle r="5.5" fill="#b63223" stroke="#fff8da" stroke-width="2"/></g>'
 const mark=svg.querySelector('g')
 return (x,y)=>{
  // Follow the upper street when the spring is beyond the edge of the inset.
  const top=Math.max(0,(y-113)*.77)-Math.max(0,(18-y)*.77)
  svg.setAttribute('viewBox','0 '+(-top)+' 154 154')
  svg.firstChild.setAttribute('y',-top)
  svg.firstChild.setAttribute('height',154)
  mark.setAttribute('transform','translate('+point(x,y)+')')
 }
}

// Move along the actual centreline. Average the tread profile over a short
// distance, retaining the flat landings while avoiding a 10 cm camera snap.
export function streetPoint(y,cx) {
 const bend = Math.exp(-(((y-50.6)/1.2)**2))
 const x = (cx(y-1)+2*cx(y)+cx(y+1))/4 + .35*bend
 const z = (stair(y-.65)+2*stair(y)+stair(y+.65))/4
 return new T.Vector3(x,z+.175+.32,-y)
}

export function street(camera,canvas,cx,redraw,update) {
 const $ = id=>document.getElementById(id)
 const bar=$('progress')
 const point=y=>streetPoint(y,cx)
 const state={active:false,free:false,playing:false,direction:1,y:49}
 let yaw=0,pitch=0,last=0,drag
 // Leave the guided position on the slider so play, turn and seek can
 // return to the route. While detached, dragging only changes orientation.
 function manual(){
  if(state.free)return
  play(false)
  state.free=true
  if(drag){
   drag.yaw+=camera.rotation.y-yaw
   drag.pitch+=camera.rotation.x-pitch
  }
  yaw=camera.rotation.y
  pitch=camera.rotation.x
 }
 function pose(){
  if(state.free){
   camera.rotation.set(pitch,yaw,0,'YXZ')
   redraw()
   return
  }
  const {y,direction}=state
  camera.position.copy(point(y))
  const ahead=point(y+direction*3.8)
  const target=ahead.sub(camera.position)
  camera.rotation.set(Math.atan2(target.y,Math.hypot(target.x,target.z))+.075+pitch,
   Math.atan2(-target.x,-target.z)+yaw,0,'YXZ')
  bar.value=y
  update(state)
  redraw()
 }
 function rejoin(){
  if(!state.free)return
  state.free=false
  yaw=pitch=0
  drag=null
 }
 function play(value){
  rejoin()
  last=0
  state.playing=value
  $('play').textContent=value?'停下':'跑起来'
  redraw()
 }
 function turn(){
  rejoin()
  state.direction*=-1
  yaw=pitch=0
  pose()
 }
 function start(y,dir,moving){
  state.active=true
  state.y=T.MathUtils.clamp(y,3,185)
  state.direction=dir
  yaw=pitch=0
  play(moving)
  pose()
 }
 function tick(now){
  if(!state.playing)return
  const dt=last?Math.min(.15,(now-last)*.001):0
  last=now
  const next=state.y+state.direction*dt*5.7
  state.y=T.MathUtils.clamp(next,3,185)
  if(next!==state.y)play(false)
  pose()
 }
 function toggle(){
  if(!state.playing && (state.y===185&&state.direction===1 || state.y===3&&state.direction===-1))turn()
  play(!state.playing)
 }
 $('turn').onclick=turn
 $('play').onclick=toggle
 bar.oninput=()=>{play(false);state.y=+bar.value;pose()}
 canvas.addEventListener('pointerdown',e=>{
  if(!state.active || !e.isPrimary || e.button)return
  drag={x:e.clientX,y:e.clientY,yaw,pitch}
  canvas.setPointerCapture(e.pointerId)
 })
 canvas.addEventListener('pointermove',e=>{
  if(!drag || !state.active || !e.isPrimary)return
  const {right,up}=eyeDelta(e.clientX-drag.x,e.clientY-drag.y,camera,canvas)
  yaw=drag.yaw-right
  const limit=state.free?Math.PI/2-.01:1
  pitch=T.MathUtils.clamp(drag.pitch+up,-limit,limit)
  drag={x:e.clientX,y:e.clientY,yaw,pitch}
  pose()
 })
 canvas.addEventListener('lostpointercapture',()=>drag=null)
 document.addEventListener('visibilitychange',()=>{last=0})
 return {state, tick, start, pose, toggle, turn, manual, stop(){
  drag=null
  state.active=false
  play(false)
 }}
}
