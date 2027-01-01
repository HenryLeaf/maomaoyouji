import {travel as southTravel} from '../共同营造/旅途.js'
import {soundscape} from './sound.js'
import {trade} from './lodging.js'
import {visit} from './streetStay.js'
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
import {buildFleet,moveFleet,boatNearby} from './fleet.js'
import {views,waters,crossing,arrival,quayPoint,dockWest,dockEast} from './map.js'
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
  const sound=soundscape(),door=scene.getObjectByName('swing-door')
  $('sound').onclick=async()=>{
    try{
      const on=await sound.toggle()
      if(on&&reduce)$('motion').click()
      $('sound').setAttribute('aria-pressed',String(on))
      $('sound').textContent=on?'静音':'听声'
      changed=true
    }catch{
      $('sound').textContent='无声'
      $('sound').disabled=true
    }
  }
  const move=createMover(camera,controls,world)
  let onFoot=false
  const keys=new Set()
  $('foot').onclick=()=>{
    stop()
    onFoot=!onFoot
    $('foot').setAttribute('aria-pressed',onFoot)
    $('foot').textContent=onFoot?'步行中':'步行'
    menu(false)
    describe()
  }
  let roaming=false,fast=false,lastMove=0,pressedAt=0,turn=null,ferryPhase=.31,watchingFerry=false
  function stop(){
    keys.clear()
    fast=false;turn=null
  }
  function advance(now){
    if(!keys.size||now<=lastMove)return
    move(keys.has('w')-keys.has('s'),keys.has('d')-keys.has('a'),fast,(now-lastMove)/1000,water,onFoot)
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
  let reverse=false,lookBack=false,aboardSeat=false,landing=null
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
    const gauge=index===26?['平水 · 水势已稳','冬桥 · 水落最低','春涨 · 仍低于平水'][water]:''
    if(gauge&&!tour)$('area').textContent='街岛 · '+gauge
    if(view.title==='冬桥歇脚'&&water!==1)note='水漫过了岩床。切到冬桥，沿着脚印去找热汤。'
    if(view.title==='石窝'&&water!==1)note=water===0?'水窝连着整条江。冬天水落，才好认出它的边。':'涨水漫过石窝，低沟已经把两岸分开了。'
    if(view.title==='篝火宴'&&!(water===1&&light===2))note='切到冬桥的灯夜，能看见岩床上的篝火宴。'
    if(view.title==='等船的猫'&&water!==0)note='平水时，猫在短埠上等船。'
    if(view.title==='逛船'&&water!==0)note='开舱会要等两江水势都稳下来。'
    $('place').textContent=tour?w.trip:roaming?(onFoot?'沿地步行':'自由漫游'):view.title
    $('settle').disabled=tour
    if(!tour&&landing){
      $('area').textContent=onFoot?'沿地步行':'自由漫游'
      $('place').textContent=landing+'码头'
    }
    const trip=step>=1?'已到'+to+'。按 W 或点「上岸」接着走。':lookBack?'正向来路看。按 V 转回前方，过江进度保留。':water===0?`船长 ${vessels.ferry.length} 米，宽 ${vessels.ferry.width} 米。四只猫分坐两头，船中留给 ${gangway.width*100} 厘米宽的跳板。`:w.note
    $('description').textContent=tour?trip:onFoot?
      (closeView(controls)?'步行时 W 沿脚下的路前进，S 后退。G 切回自由漫游。':'请先选一处近景步行，或按 G 切回自由漫游。'):roaming?
      'W 沿视线前进，S 后退。点复位回到「'+view.title+'」。':note
    $('ride').innerHTML=tour?icon(running?'pause':'play')+(running?'停一停':step>=1?(reverse?'去商埠':'回老城'):'继续'):icon(water===1?'paw':'boat')+w.trip
    if(tour){
      const reached=step>=1
      $('exit').title=reached?'在'+to+'上岸':'结束过江，回到出发处'
      if(reached!==$('exit').classList.contains('arrived')){
        $('exit').classList.toggle('arrived',reached)
        $('exit').innerHTML=reached?'上岸':icon('close')
      }
    }else if(landing){
      $('ride').innerHTML=icon(water===1?'paw':'boat')+(landing==='商埠'?'回老城':'去商埠')
      $('description').textContent=savedSeat?'在'+landing+'码头歇脚。R 起身，V 回头看。':
        '已抵达'+landing+'。W 沿视线前进，V 回头。R 就地歇脚。'
    }
    $('exit').hidden=$('progress').hidden=!tour
    document.body.classList.toggle('moving',tour)
    document.body.classList.toggle('doorway',!tour&&index===37)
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
    if((lookBack||aboardSeat)&&water!==1){
      // 随船取景。回看只换观察方向，航程、暂停与剩余路程照旧。
      const facing=(lookBack?1:-1)*dir
      const ahead=crossing(water,T.MathUtils.clamp(t+.01,0,1))
      const behind=crossing(water,T.MathUtils.clamp(t-.01,0,1))
      const across=(ahead[2]-behind[2])/(ahead[0]-behind[0]||1)
      const h=aboardSeat?.762:.862
      look([x-.964*facing,y+h,z-.964*facing*across+.014],
           [x+facing*3.262,y+.544,z+facing*3.262*across],68)
    }else if(water===1&&lookBack){
      const back=crossing(water,T.MathUtils.clamp(t-dir*.018,0,1))
      look([x,y+1.176,z+.22],[x+dir*4.01,back[1]+.481,back[2]],63)
    }else if(water===1){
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
    if(landing){
      const {eye,aim}=arrival(water,landing==='老城')
      look(eye,aim,67);roaming=true;return
    }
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
  let savedSeat=null,home
  function remember(){
    return {eye:camera.position.toArray(),aim:controls.target.toArray(),light,water,index,fov:camera.fov,roaming,landing,watchingFerry}
  }
  function resume(v){
    if(!v)return
    // 只回到那个位置。由现在的水位决定浮栈高程，不让旧住址改动时辰。
    jump(v.index,false)
    roaming=v.roaming;watchingFerry=v.watchingFerry===true
    if(['商埠','老城'].includes(v.landing)){
      landing=v.landing
      if(v.water!==water){reset();describe();return}
    }
    const dy=floating.includes(views[v.index].title)?waters[water].y-waters[v.water].y:0
    const lift=([x,y,z])=>[x,y+dy,z]
    look(lift(v.eye),lift(v.aim),v.fov);describe()
  }
  try{
    const h=JSON.parse(localStorage.getItem('two-rivers.home.1'))
    if(h&&views[h.index]&&waters[h.water]&&[0,1,2].includes(h.light)&&
      h.fov>0&&h.fov<100&&[h.aim,h.eye].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)))home=h
  }catch{}
  $('return').disabled=!home
  $('settle').onclick=()=>{
    home=remember()
    try{localStorage.setItem('two-rivers.home.1',JSON.stringify(home))}catch{}
    $('return').disabled=false
    $('settle').textContent='已记下住处'
    setTimeout(()=>$('settle').textContent='住在这里',1900)
  }
  $('return').onclick=()=>resume(home)
  $('face').onclick=()=>{
    stop();menu(false)
    if(tour){
      lookBack=!lookBack;follow();describe()
      return
    }
    pause()
    const v=camera.position.clone().sub(controls.target)
    controls.target.copy(camera.position).add(v.setY(-v.y))
    if(savedSeat&&index===14&&controls.target.z<camera.position.z)
      controls.target.set(camera.position.x-1.53,camera.position.y-.29,camera.position.z-.772)
    if(index===17)controls.target.y=camera.position.y+(controls.target.x<camera.position.x?1.42:-1.51)
    if(index===36&&Math.abs(camera.position.x-1120)<1.82&&controls.target.z>camera.position.z)
      controls.target.set(1120,1.949,602.71)
    if(savedSeat&&index===39&&Math.abs(camera.position.x-69.169)<.001){
      if(controls.target.x>camera.position.x)controls.target.set(70.64,3.906,-1.007)
      else controls.target.set(66.21,3.706,-1.485)
    }
    controls.update();roaming=true;tour=false;describe()
  }
  $('rest').onclick=()=>{
    if(tour){
      if(water===1){pause();return}
      aboardSeat=!aboardSeat
      $('rest').textContent=aboardSeat?'起身':'歇脚'
      follow();describe();return
    }
    if(savedSeat)return resume(savedSeat)
    const v=remember()
    const {x,z}=camera.position
    if(index===42&&Math.abs(x+281)<5&&Math.abs(z-833)<3){
      jump(42,false)
      look([-279.182,4.886,832.693],[-280.191,4.338,831.23],68)
    }else if(index===14&&water===0){
      jump(14,false)
      look([60.842,3.21,-.04],[62.331,3.061,1.64],68)
    }else if(Math.abs(x+279)<4.8&&Math.abs(z-834)<9||Math.abs(x+396.7)<4.6&&Math.abs(z-828)<6){
      const work=x< -330,south=z>835.6&&!work
      const t=work?[-396.699,828.234]:south?[-279.238,839.43]:[-278.624,828.334]
      const k=south?-1:1
      const u=t[0]+(work?.42:south?.19:-.29),w=t[1]-k*(work?1.85:2.03)
      jump(work?41:38,false)
      look([u,4.406,w],[t[0]+.018,4.39,t[1]-1.47*k*3],64)
    }else{
      // 就地伏低，只有同一处院子或埠头才移到近旁卧席。
      const near=(u,w,d)=>Math.hypot(x-u,z-w)<d
      const seat=(i,eye,aim,fov=62)=>{
        jump(i,false)
        look(eye,aim,fov)
      }
      if(index===36&&near(1120,593,15)){
        seat(36,[1120.07,1.617,592.496],[1119.97,1.464,589.159],66)
      }else if(near(68.6,-1.6,3.05)){
        seat(39,[69.169,3.808,-2.29],[66.21,3.706,-1.485],65)
      }else if(near(-380,819.5,6.7)){
        seat(26,[-383.943,3.56,815.502],[-383.51,.711,812.46],86)
      }else if(near(-289,830,4.98)){
        seat(40,[-287.9,4.49,829.93],[-286.42,4.464,829.58],71)
      }else if(near(187,156.1,2.33)){
        seat(31,[186.62,6.211,156.08],[186.976,6.024,156.326],54)
      }else{
        const e=[...v.eye],a=[...v.aim]
        const delta=Math.min(.104,Math.max(0,e[1]-waters[water].y-.23))
        e[1]-=delta;a[1]-=delta
        seat(v.index,e,a,Math.min(74,v.fov+5))
        roaming=v.roaming
      }
    }
    watchingFerry=v.watchingFerry
    if(v.landing)landing=v.landing
    savedSeat=v;$('rest').textContent='起身'
    describe()
  }
  function jump(i,defaults=true){
    savedSeat=null;$('rest').textContent='歇脚'
    tour=running=watchingFerry=false;landing=null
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
        else if(landing)reset()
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
      reverse=tour?!reverse:landing==='商埠'
      savedSeat=null;lookBack=aboardSeat=false;$('rest').textContent='歇脚'
      tour=true;step=0;running=true
    }else running=!running
    follow();describe()
  }
  function endTrip(){
    const reached=step>=1,source=landing
    const bank=reached?(reverse?'老城':'商埠'):source
    // 站在到达埠时，渡船也从这一端接着运行。
    if(reached)ferryPhase=reverse?0:1
    jump(bank?(bank==='老城'?1:7):index,false)
    if(bank){landing=bank;reset();describe()}
  }
  $('exit').onclick=endTrip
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
      if(tour&&step>=1)endTrip()
      if(tour){
        menu(false)
        follow();describe()
        $('place').textContent='等靠岸后再走'
        $('description').textContent='V 回望，Esc 回出发处。按 F 离开航程，从此处自由漫游。'
        return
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
      else if(tour)endTrip()
    }
    if(!e.repeat&&['m','r','b','v'].includes(key))$(({m:'sound',r:'rest',b:'return',v:'face'})[key]).click()
    if(!e.repeat&&key==='f'&&tour){
      if(step>=1){endTrip();return}
      if(onFoot)$('foot').click()
      aboardSeat=lookBack=false;$('rest').textContent='歇脚'
      ferryPhase=reverse?2-progress():progress()
      tour=running=false;landing=null;roaming=true;watchingFerry=water!==1
      describe()
    }
    if(!e.repeat&&key==='g')$('foot').click()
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
  let prev=performance.now(),slowFrames=0,nearMotion=false
  const resting=()=>!gpu||reduce||slowFrames>=4
  document.addEventListener('visibilitychange',()=>{stop();prev=performance.now()})
  function tick(now){
    requestAnimationFrame(tick)
    if(document.hidden)return
    advance(now)
    // F 只让镜头离船。即使船已远离近景，也让这位留在江面上的来客看完航程。
    const watch=watchingFerry&&!reduce&&water!==1&&!tour
    const interval=running?16:resting()?(watch&&!nearMotion?180:110):40
    if(!changed&&(resting()&&!running&&!nearMotion&&!watch||now-prev<interval))return
    if(!changed&&!running&&slowFrames<4)slowFrames=now-prev>125?slowFrames+1:0
    const dt=Math.min(.65,Math.max(0,(now-prev)/1000));prev=now
    if(!reduce)time+=dt
    if(running){
      step=Math.min(1,step+dt/(water===1?31:23))
      follow()
      if(step===1)pause()
    }
    if(!tour&&!reduce)ferryPhase=(ferryPhase+dt/30)%2
    const ferryAt=tour?progress():1-Math.abs(1-ferryPhase)
    moveFleet(water,time,ferryAt)
    trade(light,time,reduce);visit(time,light)
    nearMotion=(advanceCats(time,camera.position,light===2,ferryAt)||boatNearby(camera.position))&&!reduce
    updateHousehold(time)
    sound.update(camera,time,waters[water].y,light===2,reduce,door.rotation.x)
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

southTravel({town:'两江城',header:'header,#keys,nav',map:'home',book:'list',sound:'sound',sun:i=>$('lights').children[i%3].click(),pause:on=>{if(reduce!==on)$('motion').click()},restore:n=>{if(Number.isInteger(n)&&views[n-1])jump(n-1,false)},foot:'foot',soft:!gpu,
 read:()=>({camera,orbit:controls,site:index+1,sky:{water,light}}),refresh:()=>{changed=true}})
  tick(prev)
  $('loading').hidden=true
}
try{start()}catch(error){
  $('loading').textContent='沙盘未能载入。请在浏览器中打开完整的两江城.html，或刷新重试。'
  throw error
}
