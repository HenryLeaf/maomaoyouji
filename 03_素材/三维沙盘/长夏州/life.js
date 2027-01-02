import * as T from 'three'
import {reachPaw,interval as ease,hold,crossed} from '../共同营造/借步.js'
import {creek} from './map.js'

// 每只猫保存自己的支点。所有位移都从休息姿态算，掉帧、换景后不会越挪越远。
export function household(scene,animals,hear,room=scene,pond=scene){
 const actors={}
 for(const a of animals){
  const key=a.root.userData.life
  if(key){
   actors[key]=a
   a.paws=a.wrists.map(reachPaw)
  }
  a.rest=a.head.position.clone()
 }
 const {ginger,white,window:blue,artist,hidden,tap,pod,bowl,small}=actors
 const oval=new T.SphereGeometry(1,10,7)
 function piece(parent,x,y,z,w,h,d,color,geo=oval){
  const m=new T.Mesh(geo,new T.MeshLambertMaterial({color}))
  m.position.set(x,y,z);m.scale.set(w,h,d);m.receiveShadow=true;parent.add(m);return m
 }
 const seed=piece(pond,0,0,0,.011,.009,.012,0xffeab7)
 seed.name='莲子'
 const paper=new T.Group();paper.name='在画的云';room.add(paper)
 const sheet=new T.BoxGeometry()
 piece(paper,24.054,1.04,-39.11,.26,.005,.161,0xfffee4,sheet)
 piece(room,24.054,1.038,-39.11,.26,.005,.161,0xfff6d9,sheet)
 const pile=piece(room,23.727,1.039,-39.11,.26,.01,.161,0xffefd2,sheet)
 const marks=[]
 for(let i=0;i<24;i++){
  const a=i/23
  marks.push(piece(paper,24.013+.077*a,1.043,-39.119-.016*Math.abs(Math.sin(a*7)),.004,.0007,.004,0x526b7e))
 }
 // 叠到左边的画一直留在那儿。下张纸覆盖它，原画才看不见。
 const previousPage=paper.clone()
 previousPage.name='留下的云'
 previousPage.position.set(-.327,.006,0);room.add(previousPage)
 const archiveAt=12
 // 爪端压一小块炭。笔迹只会越来越长，没有倒着擦掉的云。
 const stick=piece(room,24,1.048,-39.119,.008,.007,.013,0x343237)
 const dish=new T.Group();scene.add(dish)
 piece(dish,0,.025,0,.075,.05,.075,0x4a8085,new T.CylinderGeometry(1,.62,1,16))
 piece(dish,0,.051,0,.066,.002,.066,0xffeaca)
 piece(dish,-.076,.033,-.029,.021,.019,.024,0x386371)
 const rings=[]
 dish.name='同一盏鱼白汤'
 for(let i=0;i<2;i++){
  const ring=piece(dish,-.018,.053,.019,1,1,1,0xe5bb89,new T.TorusGeometry(1,.042,4,22))
  ring.rotation.x=Math.PI/2;rings.push(ring)
 }
 // 从同一片肩胛抬颈。靠背和前腿保持原状，抬头时只带动上肩的毛。
 const shoulder=white.body.geometry,skin=shoulder.attributes.position
 const base=skin.array.slice()
 const weights=Float32Array.from({length:skin.count},(_,i)=>
  ease(skin.getY(i),.062,.19)*ease(skin.getX(i),-.1,.067))
 function nape(raise,lean){
  for(let i=0;i<weights.length;i++){
   const w=weights[i],k=i*3
   if(w)skin.setXYZ(i,base[k]+w*(.021*raise-.019*lean),
    base[k+1]+w*(.033+.018*raise-.038*lean),base[k+2]+w*(.028+.025*raise+.039*lean))
  }
  skin.needsUpdate=true
  shoulder.computeVertexNormals()
  shoulder.computeBoundingSphere()
 }
 const clay=new T.Group()
 clay.name='橘帘下的陶片'
 clay.position.set(-41.31,1.52,-9.87)
 scene.add(clay)
 for(const sign of [-1,1]){
  piece(clay,0,-.091,.024*sign,.002,.094,.002,0x755138)
  piece(clay,0,-.185,sign*.018,.037,.052,.018,sign===1?0x5aa9a1:0xf5ca82)
 }
 const host=animals.find(a=>a.root.userData.neighbour==='ceramic')
 const visitor=animals.find(a=>a.root.userData.verge===-38.67)
 const paw=(a,n,u,l,v)=>a.paws[n](u,l,v)
 let last=-Infinity
 function update(t,camera){
  const {x,z}=camera.position
  function foley(name,period,at,point){
   if(crossed(last,t,period,at)){
    const parent=point===artist.root.position?room:point===ginger.root.position||point===bowl.root.position?scene:pond
    hear(name,point.clone().add(parent.position),camera)
   }
  }
  for(let i=0;i<animals.length;i++){
   const a=animals[i]
   if(!a.root.visible||a.head.userData.travel||!a.head.visible)continue
   const q=t*(.66+(i%7)*.091)+i*4,listen=hold((q+60)%11,2,2.78,4,5.5)
   const eye=hold(q%8,1,1.19,1.37,1.68)
   a.lids?.(a.asleep?0:1-eye)
   if(a.wrists.length&&!a.root.userData.life){
    const nap=i%4===1?hold(q%17,3,5,12,15):0
    const stretch=i%3===2?hold(q%13,1.4,2.6,7,9.2):0
    a.head.rotation.z=(a.asleep?-.33:.14)*Math.sin(i*3.24)+.19*stretch
    if(!a.asleep)a.lids(1-Math.max(eye,nap))
    a.rest.y=(a.asleep?.117:.207)-.062*nap+.011*Math.sin(i)
    a.tail.rotation.x=.12*stretch
    a.wrists[0].rotation.y=stretch*.54
   }
   a.body.scale.y=1+(.017+.006*(i%3))*Math.sin(q*2.56)
   a.head.rotation.y=a.look+(a.root.userData.glance||0)+(a.asleep?.013:.108)*Math.sin(q)+(a.asleep?0:(i%2?-.43:.42)*listen)
   a.head.rotation.x=a.tilt+(a.asleep?.027:.145)*listen
   a.head.position.y=a.rest.y+.004*Math.sin(q*2.56)
   a.tail.rotation.y=(a.asleep?.026:.08+.22*listen)*Math.sin(q*1.4)
  }
  // 同一阵风。对门先抬头，窗口的猫才转向它。两边错开一次慢眨。
  const breeze=t%17.6
  const gust=hold(breeze,1.8,2.37,2.88,5.32)
  clay.rotation.x=.052*Math.sin(t*2.8)+gust*.52*Math.sin((breeze-2.4)*8.8)
  if(host&&visitor){
   const look=hold(breeze,2.36,2.96,4.92,6.17)
   const turn=hold(breeze,3.43,4.66,8.77,10.63)
   // 窗高过门槛，窄巷里一个仰头，一个低头。两双眼睛相遇前各有自己的事。
   const rest=1-hold(breeze,2.37,2.94,9,11)
   visitor.head.rotation.x=.41*rest-.61*look-.22*turn
   visitor.head.position.set(.111,.207-.039*rest+.03*look+.01*turn,.069+.044*rest+.023*look)
   visitor.tail.rotation.y=.48*look+.22*turn
   host.head.position.set(.111,.207+.027*gust-.036*turn,.068+.024*turn)
   visitor.head.rotation.y=.59*rest+.34*look-.07*turn
   visitor.head.rotation.z=.18*look
   host.head.rotation.y=-.46*rest+1.07*gust+.29*turn
   host.head.rotation.x=.47*turn
   host.head.rotation.z=-.2*turn
   visitor.lids(1-.94*rest)
   if(turn>.8){
    host.lids(1-hold(breeze,5.69,6.03,6.66,7.1))
    visitor.lids(1-hold(breeze,7.31,7.84,8.3,8.92))
   }
  }
  if(Math.abs(x+36)<13&&Math.abs(z+7)<13){
   // 睡着的橘猫伸爪。白猫先让开，再把下巴搁到它颈窝。
   const p=t%13,s=hold(p,.9,2,5.1,7),give=hold(p,1.6,2.55,5.4,7.2),nest=hold(p,5.4,7.6,11.4,12.9)
   paw(ginger,1,.034*s,.012*s,.043*s)
   ginger.head.position.z=.028+.047*s;ginger.head.rotation.z=-.28*s
   ginger.root.position.z=-7.15-.034*s
   white.root.position.z=-7.36-.04*give+.052*nest
   white.head.rotation.y=.33-.78*give-.94*nest
   white.head.rotation.x=.34*give+.51*nest
   white.head.position.set(.111+.032*give-.023*nest,.212+.022*give-.039*nest,.068+.036*give+.053*nest)
   white.tail.rotation.y=.48*give
   // 白猫靠过来时，橘猫才醒。让出一边，再把头枕回去。
   const rouse=hold(p,7.1,7.91,9.75,11.2)
   const turn=hold(p,7.48,8.52,9.42,10.56)
   ginger.lids(rouse*.93)
   ginger.head.position.z+=.053*turn
   ginger.head.position.x=.111+.037*turn
   ginger.root.rotation.y=1.28+.13*turn
   ginger.head.position.y=.117+.079*rouse
   ginger.head.rotation.y=.79*rouse
   ginger.head.rotation.z+=.26*rouse
   ginger.tail.rotation.y=-.3*nest
   white.lids(1-hold(p,8.03,8.95,11.91,12.9))
   white.head.position.y+=.016*turn
   white.head.rotation.z=-.25*nest
   nape(give,nest)
   paw(white,0,-.01*nest,0,.024*nest)
   foley('grass',13,1.9,ginger.root.position)
  }
  if(Math.abs(x-pond.position.x-45)<14&&Math.abs(z-pond.position.z-36)<14){
   const p=t%10.7,reach=hold(p,.4,1.25,1.8,2.3),reply=hold(p,1.87,2.9,5.4,6.7)
   const sniff=hold(p,3,4,6.1,7.5)
   tap.head.rotation.y=-.6*reach-.92*sniff
   tap.head.rotation.x=.48*reach+.37*sniff
   paw(tap,0,-.028*reach,.049*reach,.051*reach)
   hidden.root.position.x=45.175+.109*reply
   hidden.head.rotation.y=-.39*reply
   tap.head.position.y=.207-.037*sniff
   paw(hidden,0,-.017*reply,0,.04*reply)
   foley('wood',10.7,1.2,tap.root.position)
   foley('rustle',10.7,2.9,hidden.root.position)
  }
  if(Math.abs(x-pond.position.x-18)<14&&Math.abs(z-pond.position.z-30)<14){
   const p=t%18,lean=hold(p,3,5,9,10.8)
   blue.head.rotation.y=-.18-.79*lean+1.25*hold(p,11,12,14,16)
   blue.head.rotation.x=.32*lean
   blue.head.rotation.z=.13*lean
   paw(blue,0,-.018*lean,0,.046*lean)
  }
  const k=t%14,turn=hold(k,9.29,11.76,13.83,14),draw=hold(k,1.6,2.6,8.5,9.6)
  const u=hold(k,2.5,8.5,10.4,13.8),v=Math.abs(Math.sin(u*7))
  artist.head.rotation.x=-.43+1.16*draw
  artist.head.rotation.y=draw*(u-.6)*.53
  artist.head.position.y=.208-.029*draw
  stick.position.x=24.013+.077*u;stick.position.z=-39.119-.016*v
  artist.root.position.z=-39.245+.018*draw
  paw(artist,1,(u-.5)*.133,.016,.062-.03*v)
  // 旧页留在左侧，爪退回时露出下一页。跨圈时纸叠接住旧页。
  paper.position.x=-.327*turn
  paper.position.y=.012*turn
  paper.visible=k<13.83
  previousPage.visible=t>=archiveAt
  if(k>12.05&&k<13.83)paper.position.y=.012-.006*ease(k,12.05,13.83)
  paw(artist,0,-.051*hold(k,9.3,11,12,13.8),.016,.043*hold(k,9,10,12,13.8))
  marks.forEach((m,i)=>{m.visible=k>=8.5||u*23>=i})
  foley('paper',14,10.4,artist.root.position)
  foley('charcoal',14,3.7,artist.root.position)
  // 从孔里勾出一粒，脱爪后落在草上。伸左爪拦住，拨出近景。
  const s=t%9
  const loosen=hold(s,.61,1.53,2.71,3.34),roll=ease(s,2.57,4.32)
  const drop=Math.max(0,Math.min(.151,s-2.57))
  const flick=ease(s,6.32,7.56)
  const px=creek(74)-3.96
  seed.visible=s<7.61
  seed.position.set(px+.096+.017*roll+.039*flick,.6+.037*loosen-Math.min(.041+.037*loosen,4.905*drop*drop),
   73.954+.043*roll+.001*loosen+.054*flick)
  seed.rotation.x=roll*9
  pod.head.rotation.x=.71-.34*loosen+.08*roll
  pod.head.rotation.y=-.08-.47*roll+.47*ease(s,7.32,8.93)
  pod.head.rotation.z=-.26*loosen
  const wait=hold(s,2.63,3.58,6.41,7.72)
  pod.root.position.x=px+.019*roll*(1-flick)
  pod.body.rotation.x=-.105*loosen
  paw(pod,1,-.069*hold(s,.19,.64,2.76,3.49),.046*hold(s,.12,.6,2.89,3.62)+.047*loosen,.015*loosen)
  paw(pod,0,-.045*wait,.004*wait,.032*wait)
  foley('husk',9,2.68,pod.root.position)
  foley('grass',9,6.49,pod.root.position)
  // 盏边朝自己的一侧。右爪先抵住粗陶耳，肩过去，盏才跟着动。
  const c=t%19,offer=hold(c,2.35,5.45,13.6,17.05),taste=hold(c,5.9,7.13,10.65,11.8)
  const grip=hold(c,1.48,2.29,5.57,6.17)+hold(c,12.78,13.53,17.16,17.87)
  dish.position.set(-27.206,.844,-6.939+.227*offer)
  bowl.head.rotation.x=.29+.25*grip
  bowl.head.rotation.y=.06-.65*offer+.81*hold(c,.38,1.12,1.94,2.8)
  bowl.root.position.z=-6.84+.109*offer
  bowl.root.rotation.y=1.61-.77*offer
  // 由盏耳的世界坐标反算爪尖，方向改变时仍旧相接。松开以后留在原地。
  const delta=bowl.root.worldToLocal(dish.position.clone().add(new T.Vector3(-.075,.029,-.029)))
  paw(bowl,1,(delta.x-.15)*grip,(delta.y-.026)*grip,(delta.z-.16)*grip)
  small.head.rotation.x=.1+.86*taste
  small.head.rotation.y=.91*offer
  small.head.position.set(.111+.032*taste,.207-.067*taste,.028+.094*taste)
  // 小猫在盏边舔鱼白汤，水纹随每次低头起。盏里没有需要突然补齐的食物。
  small.root.position.x=-27.344+.041*taste
  small.head.position.y-=.009*taste*Math.sin((c-7.28)*Math.PI*3)
  rings.forEach((ring,i)=>{
   const phase=((c-7.28)*1.5+i*.5+24)%1
   ring.visible=c>7.28&&c<10.86&&phase<.94
   ring.scale.setScalar(.004+.032*phase)
  })
  const lick=hold(c,10.95,11.6,12.45,13.32)
  small.head.rotation.z=.27*lick
  small.lids(1-lick)
  small.head.rotation.y+=.39*lick
  bowl.head.rotation.z=.18*lick
  foley('pot',19,2.63,bowl.root.position)
  foley('pot',19,13.84,bowl.root.position)
  last=t
 }
 return update
}
