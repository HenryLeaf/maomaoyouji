import {place} from '../资产库/依院成村.mjs'
import {shoreSound} from '../资产库/岸声.mjs'
import {island} from '../资产库/洲岸.mjs'
import {reeds} from '../资产库/芦荡.mjs'
import {autumn} from '../资产库/秋水.mjs'
import {shop} from '../资产库/铺面.mjs'
import {hullData} from '../资产库/船壳.mjs'
import {vessels,deck} from '../资产库/舟尺.mjs'
import {orbitView,syncView} from '../视向.mjs'
import {rendererFor} from '../兼容.js'
import {metrics} from '../世界.js'
import {street} from '../街坊.js'
import {residents} from '../猫.js'
import {passable} from '../河岸.js'
import {createFlight,bindFlight} from '../行路.js'
import {travel} from '../旅途.js'

export function mount(T,Controls,merge,town,config){
 const p=island(config),clock={value:0},scene=new T.Scene()
 const views=config.views??[['望洲',[-10,1.47,0],[12,1,0]],['俯瞰',[30,40,48],[0,0,0]]]
 metrics[town]=1
 const camera=new T.PerspectiveCamera(51,1,.018,240),renderer=rendererFor(T,{antialias:true})
 const surf=shoreSound(T,camera,p.boats)
 const canvas=renderer.domElement,soft=renderer.soft
 document.body.append(canvas)
 const orbit=orbitView(new Controls(camera,canvas))
 orbit.maxPolarAngle=Math.PI*.59;orbit.maxDistance=108;orbit.minDistance=.16
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const g=new T.PlaneGeometry(p.size,p.size,p.n,p.n).rotateX(-Math.PI/2),colors=[]
 p.grid.forEach((y,i)=>{
  g.attributes.position.setY(i,y)
  const x=g.attributes.position.getX(i),z=g.attributes.position.getZ(i)
  const path=Math.abs(x)<36&&Math.abs(z)<40&&p.road(x,z)
  new T.Color(path?0xcab38a:y<.24?0xb29b74:y<.5?0xc1ab78:y<.7?0xa5a36a:0x758066).toArray(colors,i*3)
 })
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 const land=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}))
 land.receiveShadow=true;scene.add(land)
 const season=street(T,scene,p),wind=reeds(T,scene,p,clock,soft),day=autumn(T,scene,p,clock,soft)
 const {catModel}=residents(T,merge),animals=[]
 const cat=(coat,x,y,z,options={})=>catModel(scene,animals,{coat,x,y,z,pose:'sit',...options})
 function timber(x,y,z,w,h,d,c){
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c}))
  o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;scene.add(o)
 }
 for(const {x,k} of p.docks){
  for(let i=0;i<35;i++)timber(x+(i-17)*.2,.6,0,.196,.08,1.3,i%3?0xac7244:0x96613e)
  for(const z of [-.49,.49]){
   timber(x,.496,z,7,.128,.115,0x69452f)
   for(let i=-3;i<=3;i++){
    const X=x+i,bottom=p.height(X,z)-.29,top=i*k<0?.84:.59
    timber(X,(top+bottom)/2,z,.12,top-bottom,.12,0x624236)
   }
  }
 }
 for(const {x,z,offset} of p.boats){
  const {p:pos,idx,c}=hullData(T,'skiff',vessels,deck,0x925235,0x4a3127)
  const hull=new T.BufferGeometry()
  hull.setAttribute('position',new T.Float32BufferAttribute(pos,3));hull.setAttribute('color',new T.Float32BufferAttribute(c,3))
  hull.setIndex(idx);hull.computeVertexNormals()
  const boat=new T.Mesh(hull,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
  boat.position.set(x,offset,z);boat.castShadow=boat.receiveShadow=true;scene.add(boat)
  // 船首尾的短系缆连到同岸木桩。
  for(const end of [-1,1]){
   const a=new T.Vector3(x,offset+deck('skiff')+.034,z+end*.4)
   const b=new T.Vector3(Math.sign(x)*(end<0?5:6),.79,Math.sign(z)*.49)
   const mid=a.clone().lerp(b,.5);mid.y-=.044
   const rope=new T.TubeGeometry(new T.QuadraticBezierCurve3(a,mid,b),10,.009,6,false)
   scene.add(new T.Mesh(rope,new T.MeshLambertMaterial({color:0xc69760})))
  }
  for(const sign of [-1,1])timber(x,offset+deck('skiff')+.017,z+sign*.4,.51,.034,.15,0x5e3623)
 }
 const lamps=[]
 for(const h of p.houses.filter(h=>h.use==='铺面')){
  const [x,z]=place(h,0,h.d/2)
  const entry=new T.Group()
  entry.position.set(x,h.floor,z);entry.rotation.y=h.yaw;scene.add(entry)
  lamps.push(shop(T,entry).furnish(h))
 }
 cat('patches',6.54,.64,.09,{yaw:Math.PI,look:1.17,tilt:-.045})
 cat('ginger',-6.21,.64,-.19,{pose:'stand',coatlet:0x596874,hat:true,look:1.13})
 for(const [i,h] of p.houses.entries())if(h.seat&&h.use!=='铺面'&&i%3===2){
  const [x,z]=place(h,h.side*h.w*.307,h.d/2+.29)
  cat(i%2?'grey':'honey',x,h.floor,z,{pose:'loaf',yaw:h.yaw-Math.PI/2,look:1.24})
 }
 const visitor=animals[0]
 function glance(t){
  const dx=camera.position.x-visitor.root.position.x,dz=camera.position.z-visitor.root.position.z
  const near=Math.max(0,1-Math.hypot(dx,dz)/2.4)
  const turn=Math.max(-.45,Math.min(.45,Math.atan2(-dx,-dz)-visitor.look))
  visitor.head.rotation.y=visitor.look+near*turn+.04*Math.sin(.81*t)
  visitor.head.rotation.z=.065*near*Math.sin(t*.72)
  visitor.lids(1-Math.max(0,1-Math.abs(t%5.7-3)*4.5))
 }
 let sky=0,site=0,rain=false,cut=false,paused=false,pending=false,last=0,mixWind
 function draw(){
  if(pending)return
  pending=true
  requestAnimationFrame(()=>{pending=false;surf.move();renderer.render(scene,camera,sky)})
 }
 const pilot=createFlight(camera,orbit,(x,z)=>Math.max(0,p.height(x,z)),()=>[56,66,80,70],1,p.surface,passable)
 bindFlight(pilot,draw,draw)
 const el=id=>document.getElementById(id)
 const bar=document.createElement('nav')
 bar.id='places'
 const css=document.createElement('style')
 css.textContent=`#clock,.clean #places{display:none}
 #places{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#152e30ed;border:1px solid #fff3bd55;border-radius:22px;padding:5px;display:flex;width:max-content;max-width:94vw;overflow:auto;scrollbar-width:none}
 #places button{white-space:nowrap;border:0;color:#fff4d9;background:none;border-radius:18px;font:15px serif;padding:9px 12px;cursor:pointer}
 #places button:hover{background:#ffffff22}#places button.active{background:#f7e5b9;color:#203d3e}
 #places button.time{border-left:1px solid #ffedce66;color:#ffd08e}`
 document.head.append(css);document.body.append(bar)
 function button(text,fn){
  const b=document.createElement('button');b.textContent=text;b.onclick=fn;bar.append(b);return b
 }
 const buttons=views.map(([name],i)=>button(name,()=>go(i)))
 const time=button('',()=>light(sky+1)),weather=button('',()=>{rain=!rain;light(sky)}),harvest=button('',()=>{cut=!cut;light(sky)})
 time.className='time'
 function go(i){
  site=i;pilot.walk(false)
  const [,eye,aim]=views[i]
  camera.position.fromArray(eye);orbit.target.fromArray(aim);syncView(orbit)
  buttons.forEach((b,j)=>b.classList.toggle('active',i===j));draw()
 }
 function light(i){
  sky=i%4
  time.textContent=['霜晨','晴昼','斜阳','江月'][sky]+' ›'
  weather.textContent=rain?'收雨':'听雨';harvest.textContent=cut?'回到芦花时':'秋分开芦'
  day(sky,rain);wind(cut,sky===0&&!rain,sky===3);season(2,sky>=2)
  lamps.forEach(on=>on(sky>=2));mixWind?.();draw()
 }
 function walk(on){
  if(on){
   const v=camera.position
   if(!Number.isFinite(p.surface(v.x,v.z))||v.y>2)go(0)
   const y=p.surface(v.x,v.z)+.32
   orbit.target.y+=y-v.y;v.y=y;syncView(orbit);draw()
  }
  pilot.walk(on)
 }
 function windProfile(cutoff,gain,audio){
  surf.attach(audio)
  mixWind=()=>{
   cutoff.setTargetAtTime(rain?1210:sky===3?365:650,audio.currentTime,.36)
   gain.setTargetAtTime(rain?.032:.019,audio.currentTime,.36)
  }
  mixWind()
 }
 el('map').onclick=()=>go(1);el('book').onclick=()=>go((site+1)%views.length)
 el('reset').onclick=()=>go(site);el('clear').onclick=()=>document.body.classList.toggle('clean')
 canvas.onclick=()=>document.body.classList.remove('clean')
 window.addEventListener('keydown',e=>{if(e.code==='KeyH')el('clear').click()})
 orbit.addEventListener('change',draw)
 function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);draw()}
 window.addEventListener('resize',resize)
 travel({windProfile,town,map:'map',book:'book',header:'#clock',soft,read:()=>({camera,orbit,site,sky}),refresh:draw,sun:light,groundWalk:walk,restore:go,pause:b=>{paused=b}})
 resize();light(0);go(0)
 function tick(t){
  if(!paused&&t-last>50){clock.value+=Math.min(.12,(t-last)/1000);last=t;glance(clock.value);draw()}
  requestAnimationFrame(tick)
 }
 if(!soft&&!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(tick)
}
