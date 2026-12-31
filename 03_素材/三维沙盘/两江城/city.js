import * as T from 'three'
import {softwareRenderer} from './software.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {scene,world,finish,prepareMaterials,visibility} from './model.js'
import {createMover,closeView} from './navigation.js'
import {setLight,frameLight,lightLanterns} from './atmosphere.js'
import {buildLand} from './land.js'
import {greet} from './life.js'
import {updateHousehold} from './household.js'
import {updateHomes} from './joinery.js'
import {advanceCats} from './cats.js'
import {buildFleet,moveFleet} from './fleet.js'
import {views,waters,crossing,quayPoint,dockWest,dockEast} from './map.js'
import {vessels,gangway} from './vessels.js'

const $=id=>document.getElementById(id)
const paths={
  cat:'M3 12 4 3l5 4q3-1 6 0l5-4 1 9q2 9-9 9T3 12M8 12v1m8-1v1m-5 3h2',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0',
  dusk:'M2 16h20M5 20h14M12 3v3M3 8l2 2m16-2-2 2M7 16a5 5 0 1 1 10 0',
  moon:'M20.8 14.2A9 9 0 0 1 9.7 3.15 9 9 0 1 0 20.8 14.2ZM17 3v6m-3-3h6',
  focus:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5',
  pin:'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 0 1 14 0M14.5 10a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0',
  map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15',
  left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  reset:'M4 9a8 8 0 1 1 .5 7M4 4v6h6',close:'M6 6l12 12M6 18 18 6',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  boat:'M12 2v13H4l8-12m3 3 5 8h-5zM2 18h20l-3 3H5z',
  waves:'M2 7q2.5-3 5 0t5 0 5 0 5 0M2 12q2.5-3 5 0t5 0 5 0 5 0M2 17q2.5-3 5 0t5 0 5 0 5 0',
  paw:'M6 18c0-2 3-7 6-7s6 5 6 7c0 4-4 2-6 2s-6 2-6-2ZM3 9c-2 1 0 6 2 5s0-6-2-5M21 9c2 1 0 6-2 5s0-6 2-5M8 3c-2 .6-1 6 1 5s1-6-1-5M16 3c2 .6 1 6-1 5s-1-6 1-5',
  surge:'M12 12V3m-4 4 4-4 4 4M2 15q2.5-3 5 0t5 0 5 0 5 0M2 20q2.5-3 5 0t5 0 5 0 5 0',
  pause:'M8 5v14m8-14v14',play:'M6 4l13 8-13 8Z'
}
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(el=>{
  el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon))
  if(el.title)el.setAttribute('aria-label',el.title)
})

function start(){
  const surface=document.createElement('canvas')
  const settings={antialias:true,alpha:false,powerPreference:'high-performance'}
  let gpu
  if(!new URLSearchParams(location.search).has('lite')){
    try{
      const context=surface.getContext('webgl2',settings)
      if(context)gpu=new T.WebGLRenderer({canvas:surface,context,...settings})
    }catch(e){console.warn('改用兼容模式',e)}
  }
  if(gpu){
    gpu.shadowMap.enabled=true
    gpu.shadowMap.autoUpdate=false
    gpu.shadowMap.type=T.PCFShadowMap
  }else{
    document.querySelector('header small').textContent='合水州 · 兼容模式'
  }
  const renderer=gpu||softwareRenderer()
  const canvas=renderer.domElement
  $('map').append(canvas)
  canvas.setAttribute('aria-label','两江城三维沙盘')
  const camera=new T.PerspectiveCamera(50,1,.05,34000)
  const controls=new OrbitControls(camera,canvas)
  controls.minDistance=.68;controls.maxDistance=9800
  controls.screenSpacePanning=false
  controls.maxTargetRadius=3800
  prepareMaterials();buildLand();buildFleet();finish()
  let index=0,water=0,light=0,changed=true,labels=true,tour=false,running=false,step=0,time=0
  const move=createMover(camera,controls,world)
  const keys=new Set()
  let roaming=false,fast=false,lastMove=0,pressedAt=0,turn=null,ferryPhase=.31
  function stop(){
    keys.clear()
    fast=false;turn=null
  }
  function advance(now){
    if(!keys.size||now<=lastMove)return
    move(keys.has('w')-keys.has('s'),keys.has('d')-keys.has('a'),fast,(now-lastMove)/1000,water)
    lastMove=now
  }
  let reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  function motion(){
    $('motion').innerHTML=icon(reduce?'play':'pause')+(reduce?'播放日常':'暂停日常')
    $('motion').setAttribute('aria-pressed',String(!reduce))
    changed=true
  }
  $('motion').onclick=()=>{
    reduce=!reduce
    prev=performance.now()
    motion()
    menu(false)
  }
  motion()
  const slider=$('progress').querySelector('input')
  const pins=[]
  const catViews=['等船的猫','屋顶晒台','老树合院','四级卧台','檐下两盏','从屋里看','门下小扇','货院早市','船湾横埠','老栈柱下','逛船','临江低窗','街岛','一片卷叶','街尾树院','后巷听水','屋脊小路','荫下小睡','苇岸归舟','石窝','冬桥歇脚','篝火宴']
  const floating=['荫下小睡','栈房水巷','船湾横埠','老栈柱下']
  let reverse=false
  const progress=()=>reverse?1-step:step
  const number=n=>String(n).padStart(2,'0')
  function menu(open){
    if(open)stop()
    $('book').hidden=!open
    $('list').setAttribute('aria-expanded',open)
    if(open)$('places').children[index].scrollIntoView({block:'nearest'})
  }
  function clean(on){
    menu(false)
    document.body.classList.toggle('clean',on)
    changed=true
  }
  function describe(){
    const view=views[index],w=waters[water]
    $('number').textContent=number(index+1)+' / '+views.length
    const from=reverse?'商埠':'老城',to=reverse?'老城':'商埠'
    $('area').textContent=tour?from+' → '+to:roaming?'两江城':view.area
    $('progress').firstElementChild.textContent=from
    $('progress').lastElementChild.textContent=to
    let note=view.note
    if(view.seasonal)note+=w.note
    if(view.title==='冬桥歇脚'&&water!==1)note='水漫过了岩床。切到冬桥，沿着脚印去找热汤。'
    if(view.title==='石窝'&&water!==1)note=water===0?'水窝连着整条江。冬天水落，才好认出它的边。':'涨水漫过石窝，低沟已经把两岸分开了。'
    if(view.title==='篝火宴'&&!(water===1&&light===2))note='切到冬桥的灯夜，能看见岩床上的篝火宴。'
    if(view.title==='等船的猫'&&water!==0)note='平水时，猫在短埠上等船。'
    if(view.title==='逛船'&&water!==0)note='开舱会要等两江水势都稳下来。'
    $('place').textContent=tour?w.trip:roaming?'自由漫游':view.title
    const trip=water===0?`船长 ${vessels.ferry.length} 米，宽 ${vessels.ferry.width} 米。四只猫分坐两头，船中留给 ${gangway.width*100} 厘米宽的跳板。`:w.note
    $('description').textContent=tour?trip:roaming?
      'W 沿视线前进，S 后退。点复位回到「'+view.title+'」。':note
    $('ride').innerHTML=tour?icon(running?'pause':'play')+(running?'停一停':step>=1?(reverse?'去商埠':'回老城'):'继续'):icon(water===1?'paw':'boat')+w.trip
    $('exit').hidden=$('progress').hidden=!tour
    document.body.classList.toggle('moving',tour)
    for(const [key,n] of [['lights',light],['waters',water]]){
      Array.from($(key).children).forEach((el,j)=>el.setAttribute('aria-pressed',j===n))
    }
    Array.from($('places').children).forEach((el,i)=>el.setAttribute('aria-current',index===i))
    changed=true
  }
  function look(eye,aim,fov) {
    controls.maxPolarAngle=Math.PI*.58
    camera.fov=fov
    camera.near=Math.max(.036,Math.min(12,new T.Vector3(...eye).distanceTo(new T.Vector3(...aim))*.003))
    camera.updateProjectionMatrix()
    camera.position.set(...eye)
    controls.target.set(...aim);controls.update()
    changed=true
  }
  function follow(){
    const t=progress(),dir=reverse?-1:1
    const [x,y,z]=crossing(water,t)
    if(water===1){
      const next=crossing(water,T.MathUtils.clamp(t+dir*.024,0,1))
      const eyeX=reverse?Math.max(dockWest+.38,x-.76):Math.min(dockEast-.38,x+.76)
      const finish=Math.max(0,1-(reverse?dockEast-x:x-dockWest)/8)
      look([eyeX+dir*finish*2.4,y+1.23-finish*.46,z+.41],[x-dir*5,next[1]+.55,next[2]+finish*5],61)
    }
    else{
      const side=water===0?1:-1
      const scale=Math.max(1,1.05/camera.aspect)
      // 离埠以后从船尾朝对岸看，靠岸时移到舷侧，露出跳板。
      const out=T.MathUtils.smoothstep(Math.min(t,1-t),.05,.29)
      const angle=.43-1.62*out,dist=(3.56+.8*out)*scale
      look([x-dir*Math.sin(angle)*dist,y+.32+(2.07-.94*out)*scale,z+side*Math.cos(angle)*dist],
        [x+dir*(.12-.74*out),y+.32+.16*out,z],56)
    }
    slider.value=Math.round(step*1000)
  }
  function reset(){
    stop();roaming=false
    if(tour)return follow()
    let {eye,aim,fov}=views[index]
    if(floating.includes(views[index].title)){
      eye=[eye[0],eye[1]+waters[water].y,eye[2]]
      aim=[aim[0],aim[1]+waters[water].y,aim[2]]
    }
    const ratio=camera.aspect
    const fit=index===0||['江盆','两江合流'].includes(views[index].title)
    if(ratio<.8&&views[index].title==='内湾渡口'){
      look([-37,218/ratio,98],[-38,0,45],64)
      return
    }
    const dist=fit?Math.max(1,(index===0?1.45:1.08)/ratio):1
    const catScene=catViews.includes(views[index].title)
    const portrait=catScene&&ratio<.7
    const scale=portrait?Math.min(1.44,.66/ratio):Math.min(2.48,dist)
    const pos=eye.map((v,i)=>aim[i]+(v-aim[i])*scale)
    if(fit&&ratio<.8){
      // 竖屏把岛群置于文字上方，留出两岸和外围散岛。
      if(index===0){
        const height=(innerWidth<365?2550:2370)/ratio
        const z=innerWidth<365?181:132
        look([-1530,height,z],[-235,0,z],60)
      }
      else look([342,3140/ratio,265],[342,0,135],60)
      return
    }
    // 低窗里不能向后穿墙，稍偏向窗沿的猫。
    if(portrait&&views[index].title==='临江低窗'){
      look(eye,quayPoint(-59,4.54,7.65),76)
    }else if(portrait&&['从屋里看','檐下两盏','门下小扇'].includes(views[index].title)){
      look(eye,aim,74)
    }else if(views[index].title==='老栈柱下'&&ratio<.93){
      // 浮栈背后就是石壁。竖屏只横移，保留水面上的相对眼高。
      look([-623,eye[1],eye[2]],[-623.39,eye[1]-.32,aim[2]],79)
    }else look(pos,aim,Math.min(83,fov+(ratio<.93?fit?16:12:0)))
  }
  function jump(i,defaults=true){
    tour=running=false
    menu(false);clean(false)
    index=(i+views.length)%views.length
    if(defaults){
      water=views[index].water??water
      light=views[index].light??light
    }
    setLight(water,light);reset();describe()
  }
  function resize(){
    const w=innerWidth,h=innerHeight
    gpu?.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(2400000/(w*h))))
    renderer.setSize(w,h)
    camera.aspect=w/h
    if(roaming){camera.updateProjectionMatrix();changed=true}
    else reset()
  }
  function zoom(factor){
    pause()
    camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target)
    controls.update()
  }
  function pause(){
    if(running){running=false;describe()}
  }
  function locate(){
    const used=[]
    const small=innerWidth<=760
    camera.updateMatrixWorld()
    for(const {el,p,river} of pins){
      el.hidden=true
      if(!labels||tour||camera.position.y<190||document.body.classList.contains('clean'))continue
      if(small&&el.textContent==='内湾渡口')continue
      if(river&&!['江盆','两江合流'].includes(views[index].title))continue
      const v=p.clone().project(camera)
      if(v.z>1||v.z< -1)continue
      const x=(1+v.x)*innerWidth/2,y=(1-v.y)*innerHeight/2-23
      const margin=small?el.textContent.length*6+14:60
      if(x<margin||x>innerWidth-margin||y<(small?87:112)||y>innerHeight-(small?225:132))continue
      if(!small&&x<310&&y<176)continue
      if(small&&x>innerWidth-61-margin&&y>innerHeight-424)continue
      if(used.some(([u,v])=>Math.abs(x-u)<(small?67:108)&&Math.abs(y-v)<(small?48:67)))continue
      used.push([x,y]);el.hidden=false
      el.style.left=x+'px';el.style.top=y+'px'
    }
  }
  views.forEach(({title,pin},i)=>{
    const button=document.createElement('button')
    button.innerHTML='<small>'+number(i+1)+'</small>'+title
    button.onclick=()=>jump(i)
    $('places').append(button)
    if(pin){
      const el=document.createElement('button')
      el.textContent=title
      el.onclick=()=>jump(i)
      $('labels').append(el)
      pins.push({el,p:new T.Vector3(...pin)})
    }
  })
  for(const [text,x,z] of [['长须江',-1520,-365],['清水江',-1210,1210],['长须江',1710,384]]){
    const el=document.createElement('span')
    el.className='rivername'
    el.textContent=text
    $('labels').append(el)
    pins.push({el,p:new T.Vector3(x,3,z),river:true})
  }
  for(const key of ['lights','waters']){
    Array.from($(key).children).forEach((el,n)=>el.onclick=()=>{
      if(key==='lights')light=n
      else {
        const dy=waters[n].y-waters[water].y
        water=n
        if(tour)follow()
        else if(floating.includes(views[index].title)){
          camera.position.y+=dy;controls.target.y+=dy;controls.update()
        }
      }
      menu(false);setLight(water,light);describe()
    })
  }
  $('cats').onclick=()=>{
    const next=(catViews.indexOf(views[index].title)+1)%catViews.length
    const target=views.findIndex(view=>view.title===catViews[next])
    if(next===0)light=0
    jump(target)
  }
  $('list').onclick=()=>menu($('book').hidden)
  $('close').onclick=()=>menu(false)
  $('home').onclick=()=>jump(0)
  $('prev').onclick=()=>jump(index-1)
  $('next').onclick=()=>jump(index+1)
  $('minus').onclick=()=>zoom(1.33)
  $('plus').onclick=()=>zoom(.75)
  $('reset').onclick=()=>{reset();describe()}
  $('hide').onclick=()=>clean(true)
  $('pins').onclick=()=>{
    labels=!labels;$('pins').setAttribute('aria-pressed',labels);changed=true
  }
  $('ride').onclick=()=>{
    stop();roaming=false
    menu(false)
    if(!tour||step>=1){
      reverse=tour&&!reverse
      tour=true;step=0;running=true
    }else running=!running
    follow();describe()
  }
  $('exit').onclick=()=>jump(index,false)
  slider.oninput=()=>{
    running=false;step=Number(slider.value)/1000;follow();describe()
  }
  let pointer
  canvas.addEventListener('pointerdown',e=>{
    pointer=[e.clientX,e.clientY];menu(false)
    // 近处漫游后，左键原地转头，避免绕街对面的目标点旋转穿墙。
    if(!roaming||!closeView(controls)||e.pointerType!=='mouse'||e.button||e.ctrlKey||e.metaKey)return
    e.stopImmediatePropagation()
    controls.maxPolarAngle=Math.PI-.02
    canvas.setPointerCapture(e.pointerId)
    turn={id:e.pointerId,x:e.clientX,y:e.clientY}
  },true)
  canvas.addEventListener('pointermove',e=>{
    if(turn?.id!==e.pointerId)return
    const scale=Math.PI/innerHeight
    const yaw=controls.getAzimuthalAngle()-(e.clientX-turn.x)*scale
    const pitch=T.MathUtils.clamp(controls.getPolarAngle()-(e.clientY-turn.y)*scale,.02,controls.maxPolarAngle)
    turn.x=e.clientX;turn.y=e.clientY
    controls.target.setFromSphericalCoords(controls.getDistance(),pitch,yaw).negate().add(camera.position)
    controls.update()
  })
  canvas.addEventListener('lostpointercapture',()=>{turn=null})
  canvas.addEventListener('pointerup',e=>{
    if(pointer&&Math.hypot(e.clientX-pointer[0],e.clientY-pointer[1])<5){
      if(!reduce&&!e.button&&!document.body.classList.contains('clean')){
        const pick=new T.Raycaster()
        pick.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera)
        greet(pick.ray,time)
      }
      clean(false)
    }
    pointer=null
  })
  controls.addEventListener('change',()=>{changed=true})
  controls.addEventListener('start',pause)
  addEventListener('resize',resize)
  const direction=e=>/^Key[WASD]$/.test(e.code)?e.code[3].toLowerCase():e.key.toLowerCase()
  addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey){stop();return}
    if(e.defaultPrevented||e.isComposing||e.target.isContentEditable||
      e.target!==slider&&e.target.matches?.('input,textarea,select'))return
    const key=direction(e)
    if(key==='shift'){advance(performance.now());fast=true}
    if(/^[wasd]$/.test(key)){
      e.preventDefault()
      if(e.repeat||keys.has(key))return
      const now=performance.now()
      advance(now)
      if(tour){
        ferryPhase=reverse?2-progress():progress()
        tour=running=false
      }
      menu(false)
      if(!roaming){roaming=true;describe()}
      fast=e.shiftKey
      if(!keys.size)pressedAt=now
      keys.add(key)
      lastMove=now
      return
    }
    if(e.key==='Escape'){
      stop()
      if(document.body.classList.contains('clean')||!$('book').hidden)clean(false)
      else if(tour)jump(index,false)
    }
    if(!e.repeat&&key==='p')$('motion').click()
    if(e.key.toLowerCase()==='h')clean(!document.body.classList.contains('clean'))
    if(e.target!==slider){
      if(e.key==='ArrowLeft')jump(index-1)
      if(e.key==='ArrowRight')jump(index+1)
    }
  })
  addEventListener('keyup',e=>{
    const key=direction(e)
    if(key==='shift'){advance(performance.now());fast=false}
    if(keys.has(key)){
      // 极短的点按也能走出一帧，松键后不再滑行。
      advance(Math.max(performance.now(),pressedAt+1000/60))
      keys.delete(key)
    }
  })
  addEventListener('blur',stop)
  resize();jump(0)
  // 连续慢帧时停止无人操作的水纹刷新，仍可主动过江和拖动进度。
  let prev=performance.now(),slowFrames=0,nearCat=false
  const resting=()=>!gpu||reduce||slowFrames>=4
  document.addEventListener('visibilitychange',()=>{stop();prev=performance.now()})
  function tick(now){
    requestAnimationFrame(tick)
    if(document.hidden)return
    advance(now)
    if(!changed&&(resting()&&!running&&!nearCat||now-prev<(running?16:resting()?110:40)))return
    if(!changed&&!running&&slowFrames<4)slowFrames=now-prev>125?slowFrames+1:0
    const dt=Math.min(.65,Math.max(0,(now-prev)/1000));prev=now
    if(!reduce)time+=dt
    if(running){
      step=Math.min(1,step+dt/(water===1?31:23))
      follow()
      if(step===1)pause()
    }
    if(!tour&&!reduce)ferryPhase=(ferryPhase+dt/30)%2
    moveFleet(water,time,tour?progress():1-Math.abs(1-ferryPhase))
    nearCat=advanceCats(time,camera.position,light===2)&&!reduce
    updateHousehold(time)
    if(camera.position.y<waters[water].y+.19){
      camera.position.y=waters[water].y+.19
      camera.lookAt(controls.target)
    }
    if(changed){
      if(updateHomes(camera.position)&&gpu)gpu.shadowMap.needsUpdate=true
      visibility(camera.position)
      const near=Math.max(.036,Math.min(12,camera.position.distanceTo(controls.target)*.003))
      if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
      locate()
    }
    lightLanterns(camera.position,time,changed)
    if(gpu){
      frameLight(gpu,camera,controls.target,time,changed)
      gpu.render(scene,camera)
    }else renderer.render(camera,light)
    changed=false
  }
  tick(prev)
  $('loading').hidden=true
}
try{start()}catch(error){
  $('loading').textContent='沙盘未能载入。请在浏览器中打开完整的两江城.html，或刷新重试。'
  throw error
}
