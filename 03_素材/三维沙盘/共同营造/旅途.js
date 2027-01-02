import {syncView,stopOrbit,turnEye} from './视向.mjs'
import {metres,metrics,body} from './世界.js'
import css from './旅途.css'
export function travel({town,read,refresh,map,book,header,sound,foot,soft,act,sun,pause,groundWalk,restore,quiet,windProfile,preserveSteps=false}){
 const id=k=>document.getElementById(k),click=k=>id(k)?.click()
 const host=document.createElement('div')
 host.id='south'
 const style=document.createElement('style')
 style.textContent='body:not(.local) :is('+header+'){visibility:hidden!important;pointer-events:none!important}body.clean #south{display:none!important}'
 document.head.append(style)
 document.body.append(host)
 const root=host.attachShadow({mode:'open'})
 root.innerHTML='<style>'+css+'</style><div class="row"><strong>'+town+'</strong><section></section></div><div class="more" hidden></div><output aria-live="polite"></output>'
 const row=root.querySelector('section'),panel=root.querySelector('.more'),out=root.querySelector('output')
 let timer
 function note(message){
  out.textContent=message
  clearTimeout(timer);timer=setTimeout(()=>out.textContent='',3400)
 }
 function button(parent,title,fn){
  const b=document.createElement('button')
  b.textContent=title;b.onclick=()=>{panel.hidden=true;fn()}
  parent.append(b)
  return b
 }
 const tool=(name,fn)=>button(panel,name,fn)
 button(row,'舆图',()=>click(map))
 button(row,'风物录',()=>click(book))
 button(row,'复位',()=>click('reset'))
 button(row,'净览',()=>click(town==='两江城'?'hide':'clear'))
 const more=button(row,'行囊',()=>{})
 more.onclick=()=>{panel.hidden=!panel.hidden;more.setAttribute('aria-expanded',String(!panel.hidden))}
 const local=button(root,'收起地方工具',()=>document.body.classList.remove('local'))
 local.className='close'
 tool('地方工具 · 时辰',()=>document.body.classList.add('local'))
 const key='nan.v1.'+town
 let last,cycle,paused=false
 if(sun){
  let step=0
  const next=()=>{if(!paused&&!document.hidden)sun(++step)}
  const auto=tool('时辰流转',()=>{
   if(cycle){clearInterval(cycle);cycle=null}else{next();cycle=setInterval(next,90000)}
   auto.textContent=cycle?'定住时辰':'时辰流转'
  })
 }
 const freeze=()=>{
  paused=!paused
  if(pause)pause(paused)
  syncSound()
  note(paused?'暂停时辰与日常':'继续')
 }
 tool('暂停 / 继续 · P',freeze)
 let walking=false
 function walk(){
  stopOrbit(read().orbit)
  if(foot)return click(foot)
  if(!groundWalk||!read().camera.isPerspectiveCamera)return note('先进入街景')
  if(groundWalk(!walking)===false)return note('附近没有落脚处');walking=!walking;note(walking?'循地形走':'沿视线飞')
 }

 // 通用步行镜头只转视线。已有专用导览或停用的控制器自行处理。
 let drag
 if(groundWalk){
  document.addEventListener('pointerdown',e=>{
   if(!walking||e.button||!e.isPrimary||e.ctrlKey||e.metaKey)return
   const {orbit,camera}=read()
   if(!orbit?.enabled||e.target!==orbit.domElement||!camera.isPerspectiveCamera)return
   e.stopPropagation()
   e.target.setPointerCapture(e.pointerId)
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,orbit}
  },true)
  document.addEventListener('pointermove',e=>{
   if(e.pointerId!==drag?.id)return
   if(!walking||drag.orbit!==read().orbit||!drag.orbit.enabled){drag=null;return}
   turnEye(drag.orbit,e.clientX-drag.x,e.clientY-drag.y)
   drag.x=e.clientX;drag.y=e.clientY
  },true)
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
   document.addEventListener(type,e=>{if(e.pointerId===drag?.id)drag=null},true)
 }
 function release(){
  drag=null
  if(walking){walking=false;groundWalk(false)}
 }
 window.addEventListener('click',e=>{if(e.target!==host&&e.target.closest?.('button')&&!e.target.closest('[data-keep-walk]'))release()},true)

 function shot(){
  const {camera:c,orbit:o,site,sky}=read()
  return {town,site,sky,projection:c.type,eye:metres(town,c.position.toArray()),target:metres(town,o.target.toArray()),unit:'m',zoom:c.zoom,fov:c.fov,aspect:c.aspect,focalMM:c.getFocalLength?.()}
 }
 tool('记下此处',()=>{
  last=shot()
  try{localStorage.setItem(key,JSON.stringify(last));note('记在这台设备上了')}catch{note('当前窗口内记住了')}
 })
 tool('回到此处',()=>{
  try{last??=JSON.parse(localStorage.getItem(key))}catch{}
  if(!last)return note('还没有记下歇处')
  if(last.town!==town||last.unit!=='m'||
     ![last.eye,last.target].every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite))||
     !(Number.isFinite(last.zoom)&&last.zoom>0)||
     (last.projection==='PerspectiveCamera'&&!(Number.isFinite(last.fov)&&last.fov>0&&last.fov<180)))return note('机位记录无效')
  release()
  if(restore&&last.site!==read().site)restore(last.site)
  // 回到院里可能已经换了相机和控制器。只还原眼位，不倒拨时令。
  const {camera:c,orbit:o,site}=read()
  if(last.site!==site||last.projection!==c.type)return note('请先回到原景 · '+last.site)
  c.position.fromArray(last.eye).divideScalar(metrics[town])
  o.target.fromArray(last.target).divideScalar(metrics[town])
  c.zoom=last.zoom
  if(c.isPerspectiveCamera)c.fov=last.fov
  c.updateProjectionMatrix();syncView(o);refresh()
 })
 tool('保存勘景数据',()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(shot(),null,2)],{type:'application/json'}))
  a.download=town+'·机位.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 })
 let audio,gate,wantsWind=false
 function syncSound(){
  const hush=paused||document.hidden
  quiet?.(hush)
  gate?.(wantsWind&&!hush)
  if(audio)return (hush||!wantsWind?audio.suspend():audio.resume()).catch(()=>note('请重新开启声音'))
 }
 async function listen(){
  if(sound)return click(sound)
  try{
   if(!audio){
    audio=new AudioContext()
    const wave=audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate)
    const data=wave.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(.7-.3*Math.cos(2*Math.PI*i/data.length))
    const wind=audio.createBufferSource(),filter=audio.createBiquadFilter(),volume=audio.createGain()
    wind.buffer=wave;wind.loop=true;filter.type='lowpass';filter.frequency.value=town==='猫冬城'?380:690
    volume.gain.value=.038
    gate=windProfile?.(filter.frequency,volume.gain,audio)
    wind.connect(filter).connect(volume).connect(audio.destination);wind.start()
   }
   wantsWind=!wantsWind
   await syncSound()
   const label=windProfile?'声音':'风声'
   note(!wantsWind?label+'已关':paused?'继续后可听':label+'已开')
  }catch{note('此浏览器未能开启声音')}
 }
 document.addEventListener('visibilitychange',syncSound)
 tool(sound||windProfile?'听声 · M':'听风 · M',listen)
 if(foot||groundWalk)tool('步行 · G',walk)
 const help=document.createElement('p')
 help.textContent=(soft?'兼容绘制 · ':'')+'左键环绕　右键平移　滚轮缩放。步行时左键转头。WASD 漫游　Shift 加速　H 净览　Home 复位。歇处按同一景别恢复，保留当前天色。'
 panel.append(help)
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing||e.target.matches?.('input,select,textarea,[contenteditable]'))return
  let action
  if(e.key==='Escape'&&(!panel.hidden||document.body.classList.contains('local')))action=()=>{panel.hidden=true;document.body.classList.remove('local')}
  if(e.code==='Home')action=()=>click('reset')
  if(e.code==='KeyM')action=listen
  if(e.code==='KeyG')action=walk
  if(e.code==='KeyP')action=freeze
  if(e.code==='Home'||!preserveSteps&&['ArrowLeft','ArrowRight','Escape'].includes(e.code))release()
  if(e.code==='KeyF'&&act&&id(act)?.getClientRects().length)action=()=>click(act)
  if(!action)return
  e.preventDefault();e.stopImmediatePropagation()
  if(!e.repeat)action()
 },true)
 document.addEventListener('pointerdown',e=>{if(e.target!==host)panel.hidden=true})
}
