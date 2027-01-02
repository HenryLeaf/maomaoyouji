import * as T from 'three'
import {rain,inside} from '../../../../skill/m3d/05_技术实践/可复用代码与测试/雨巷/rain.mjs'
import {controller,height,stops,approach,clamps,runs} from './street.js'
import {painting} from './paint.js'
import {build} from './scene.js'
import {soundscape} from './sound.js'
const $=s=>document.querySelector(s),scene=new T.Scene()
const cam=new T.PerspectiveCamera(58,1,.015,143),paint=painting(scene)
const world=build(scene,paint),audio=soundscape()
const {renderer,soft}=paint,canvas=renderer.domElement
canvas.setAttribute('aria-label','衔蝉城雨巷。WASD 随视线移动，拖动或按方向键转头，空格漫步，H 隐藏界面，M 开关声音。')
canvas.tabIndex=0;document.body.prepend(canvas)
if(!soft)rain(T,scene,paint.uni,{...world,bounds:[-4,4,-8,39],floor:height})
const render=paint.prepare(world),nav=controller(world.blocks),{p}=nav
cam.layers.enable(1);cam.layers.enable(2)
cam.rotation.order='YXZ'
const keys=new Set(),stick={x:0,n:0},pad=$('#pad')
let reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
const pi=Math.PI,turn=a=>Math.atan2(Math.sin(a),Math.cos(a))
const modeMenu=$('#choices'),play=$('#play')
let t=1,mode=0,auto=0,path=[],dirty=true,y=height(p.n),last=0,foot=0
let budget=1820000,slowFrames=0
let looking,steering,prev,bob=0,noticeTimer,raf
function note(s){
 clearTimeout(noticeTimer);$('#notice').textContent=s
 noticeTimer=setTimeout(()=>$('#notice').textContent='',3200)
}
function schedule(){
 if(!raf&&!document.hidden)raf=requestAnimationFrame(frame)
}
function refresh(){dirty=true;schedule()}
function size(){
 cam.aspect=innerWidth/innerHeight
 cam.fov=cam.aspect<1?Math.min(94,60/Math.pow(cam.aspect,.64)):cam.aspect>2?54:59
 cam.updateProjectionMatrix()
 paint.size(innerWidth,innerHeight,budget)
 refresh()
}
function cruise(dir){
 auto=dir
 path=dir?approach(nav):[]
 play.setAttribute('aria-pressed',!!dir)
 play.querySelector('path').setAttribute('d',dir?'M3 1H7V15H3ZM10 1H14V15H10Z':'M2 1 15 8 2 15Z')
 schedule()
}
function jump(i){
 cruise(0);nav.place(i);bob=0;y=height(p.n,p.x,true)
 refresh()
}
function clockMenu(show){
 modeMenu.hidden=!show;$('#light').setAttribute('aria-expanded',show)
}
$('#light').onclick=()=>clockMenu(modeMenu.hidden)
document.addEventListener('pointerdown',e=>{if(!e.target.closest('aside'))clockMenu(false)})
Array.from(modeMenu.children).forEach((button,i)=>{
 button.onclick=()=>{
  mode=i
  $('#light span').textContent=button.textContent
  for(const b of modeMenu.children)b.setAttribute('aria-pressed',button===b)
  clockMenu(false);refresh()
 }
})
const markers=stops.map(([name],i)=>{
 const btn=document.createElement('button')
 btn.textContent=name;btn.onclick=()=>jump(i);btn.title=name+' · '+(i+1)
 $('nav').append(btn)
 return btn
})
function route(){
 const i=stops.findIndex(s=>p.n<=s[2])
 const f=i<0?4:i===0?0:i-1+(p.n-stops[i-1][2])/(stops[i][2]-stops[i-1][2])
 $('#ink').style.width=f*21+'%'
 markers.forEach((b,j)=>b.toggleAttribute('aria-current',j===Math.round(f)))
 const label=auto?'停步':p.n>29.9?'返回鱼市':'沿巷漫步'
 if($('#play span').textContent!==label)$('#play span').textContent=label
}
play.onclick=()=>cruise(auto?0:p.n>29.9?-1:1)
$('#sound').onclick=async()=>{
 try{
  const on=await audio.toggle()
  $('#sound').setAttribute('aria-pressed',on)
  $('#wave').setAttribute('d',on?'M17 8q4 4 0 8m3-11q6 7 0 14':'m17 10 5 5m0-5-5 5')
  refresh()
 }catch{note('此浏览器暂时不能播放声音')}
}
$('#hide').onclick=$('#back').onclick=()=>{
 clockMenu(false);document.body.classList.toggle('peek')
 canvas.focus({preventScroll:true})
}
canvas.addEventListener('pointerdown',e=>{
 if(looking!=null||e.button!==0)return
 looking=e.pointerId;canvas.setPointerCapture(looking)
 prev=e;cruise(0)
})
canvas.addEventListener('pointermove',e=>{
 if(e.pointerId!==looking)return
 const r=2/Math.min(930,Math.max(innerHeight,innerWidth*.52))
 p.yaw=turn(p.yaw+(e.clientX-prev.clientX)*r)
 p.pitch=clamps(p.pitch-(e.clientY-prev.clientY)*r,-1.34,1.48)
 prev=e;refresh()
})
canvas.onlostpointercapture=()=>looking=null
canvas.oncontextmenu=e=>e.preventDefault()
function throttle(e){
 if(e.pointerId!==steering)return
 const rect=pad.getBoundingClientRect(),radius=rect.width*.36
 const dx=e.clientX-rect.x-rect.width/2,dy=e.clientY-rect.y-rect.height/2
 const norm=Math.max(radius,Math.hypot(dx,dy))
 stick.x=dx/norm;stick.n=-dy/norm
 $('#pad b').style.transform='translate('+stick.x*radius+'px,'+(-stick.n*radius)+'px)'
 schedule()
}
pad.onpointerdown=e=>{
 steering=e.pointerId;pad.setPointerCapture(steering)
 cruise(0);throttle(e)
}
pad.onpointermove=throttle
function release(){steering=null;stick.x=stick.n=0;$('#pad b').style.transform=''}
pad.onlostpointercapture=release
function stop(){keys.clear();looking=null;release();cruise(0);last=0}
const key=k=>+keys.has(k)
const angle=(a,b,f)=>turn(a+turn(b-a)*f)
function motion(dt){
 const x=p.x,n=p.n
 if(auto){
  const aim=auto>0?0:pi
  const slope=runs.some(f=>p.n>f-1.4&&p.n<f+1.74)
  let pitch=auto>0?(slope?.273:.141):(slope?-.248:-.042)
  let yaw=aim+.057*Math.sin(.69*p.n)
  if(auto>0&&p.n<3.4)yaw=-.18*Math.sin((p.n+.3)*.87)
  if(auto>0&&p.n>28){pitch=.257;yaw=.058}
  p.yaw=angle(p.yaw,yaw,1-Math.exp(-dt*3.1))
  p.pitch+=(pitch-p.pitch)*(1-Math.exp(-dt*2.56))
  let budget=Math.abs(turn(p.yaw-aim))>.84?0:dt*(slope?.86:1.185)
  while(budget>0){
   const point=path[0]||{x:0,n:stops[auto>0?4:0][2]}
   const a=point.x-p.x,b=point.n-p.n,l=Math.hypot(a,b)
   const r=l?Math.min(1,budget/l):1
   p.x+=a*r;p.n+=b*r
   if(!nav.valid(p.x,p.n)){p.x=x;p.n=n;cruise(0);break}
   if(r<1)break
   if(path.length)path.shift()
   else {cruise(0);break}
   budget-=l
  }
  dirty=true
 }else if(keys.size||stick.n||stick.x){
  p.yaw=turn(p.yaw+(key('ArrowRight')-key('ArrowLeft'))*dt*1.52)
  p.pitch=clamps(p.pitch+(key('ArrowUp')-key('ArrowDown'))*dt*1.2,-1.34,1.48)
  nav.move(key('KeyW')-key('KeyS')+stick.n,key('KeyD')-key('KeyA')+stick.x,
   dt*(key('ShiftLeft')||key('ShiftRight')?3.09:1.39))
  dirty=true
 }
 const distance=Math.hypot(p.x-x,p.n-n)
 foot+=distance
 bob=(reduce||soft)?0:(distance>.00001?.004*Math.sin(foot*18):0)
 const target=height(p.n,p.x,true)
 if(Math.abs(target-y)>.0001){
  y+=(target-y)*(soft?1:1-Math.exp(-dt*26))
  y=Math.max(height(p.n,p.x)-.098,y)
  dirty=true
 }else y=target
 return distance
}
window.onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 const k=e.code
 if(k==='Space'&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible')&&e.target!==play)return
 if(/^(Key[WASD]|Arrow(Right|Left|Up|Down)|Shift(Left|Right))$/.test(k)){
  e.preventDefault()
  if(!keys.has(k)){
   keys.add(k);cruise(0)
   motion(.024);refresh()
  }
  return
 }
 if(e.repeat)return
 if(k==='Space'){e.preventDefault();play.click()}
 if(k==='KeyH')$('#hide').click()
 if(k==='KeyP'&&!soft){
  reduce=!reduce
  note(reduce?'雨景已暂停，再按 P 继续':'雨景已继续')
  refresh()
 }
 if(k==='KeyM')$('#sound').click()
 if(k==='Escape'){stop();clockMenu(false);document.body.classList.remove('peek')}
 if(/^Digit[1-5]$/.test(k))jump(+k.slice(-1)-1)
}
window.onkeyup=e=>{if(keys.delete(e.code))refresh()}
window.onresize=size
window.onblur=stop
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){stop();audio.suspend()}
 else {last=0;audio.resume();refresh()}
})
function observe(dt){
 for(const [i,c] of world.cats.entries()){
  const phase=t*(.83+i*.042)+i*2.3
  if(c.sleep){
   c.head.rotation.x=.028*Math.sin(phase*1.7)
   continue
  }
  const dx=p.x-c.x,dn=c.n-p.n
  const facing=turn(Math.atan2(dx,dn)-c.root.rotation.y)
  const close=Math.hypot(dx,dn)<1.92&&Math.abs(facing)<1.61
  c.head.rotation.y+=((close?clamps(facing,-.68,.68):.24*Math.sin(phase))-c.head.rotation.y)*(1-Math.exp(-dt*5.4))
  c.head.rotation.x=.053*Math.sin(phase*1.7)+(!close&&i===1?.23:-.054)
  c.lids.scale.y=clamps(Math.abs((phase+1.46)%4.07-2.036)*11,.05,1)
 }
}
function frame(now){
 raf=0
 if(!soft&&!reduce&&last&&budget>520000){
  slowFrames=now-last>49?slowFrames+1:0
  if(slowFrames>=10){
   budget=budget>1e6?920000:520000
   slowFrames=0
   size()
  }
 }
 const dt=last?clamps((now-last)/1000,.001,.125):.016
 last=now
 const distance=motion(dt)
 const wet=mode===2?0:mode===1?.64:1
 const covered=world.cover.some(a=>inside(p.x,p.n,a))
 if(dirty||!reduce&&!soft){
  if(!reduce)t+=dt
  audio.hear(covered,wet,distance)
  if(!reduce)observe(dt)
  cam.position.set(p.x,y+.345+bob,-p.n)
  cam.rotation.set(p.pitch,-p.yaw,0,'YXZ')
  render(cam,t,mode,wet,height(p.n,p.x),dirty)
  if(dirty)route()
  if(soft)fallbackRain(covered,wet)
  dirty=false
 }
 if(auto||keys.size||stick.x||stick.n||Math.abs(height(p.n,p.x,true)-y)>.0001||!soft&&!reduce)schedule()
}
function fallbackRain(covered,wet){
 const rain=$('#smallrain'),ctx=rain.getContext('2d')
 rain.width=innerWidth;rain.height=innerHeight
 ctx.strokeStyle='rgba(203,212,239,'+(wet*(covered?.052:.147))+')'
 ctx.beginPath()
 for(let i=0;i<rain.width*rain.height/515;i++){
  const x=Math.random()*rain.width,y=Math.random()*rain.height
  ctx.moveTo(x,y);ctx.lineTo(x+.88,y-4-Math.random()*19)
 }
 ctx.stroke()
}
if(soft){
 document.body.classList.add('soft')
 note('已启用兼容画面，开启浏览器硬件加速可见水面倒影')
}
size()
