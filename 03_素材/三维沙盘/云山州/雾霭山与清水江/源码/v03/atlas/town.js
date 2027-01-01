// Local coordinates: metres, +x along the counter, +z out towards the street.
// Each stop uses the existing world datum, including its shop's raised sill.
import * as T from 'three'
import {catModel,watch} from './cats.js'
import {contact,grain,woodenFish,basin} from './detail.js'
export function town(scene,world,height,stair,cx,animals){
 const stops=[], oak=0x67412d,reed=0xd7a15d,cream=0xffedc3,ink=0x293739,blue=0x296978,stone=0x747b78
 const forms={box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,20,12),round:new T.CylinderGeometry(1,1,1,24),ear:new T.ConeGeometry(1,1,5),lip:new T.TorusGeometry(1,.055,7,30),lit:new T.SphereGeometry(1,16,12)}
 const matte=new T.MeshLambertMaterial(), glow=new T.MeshBasicMaterial()
 const materials={lit:glow,box:new T.MeshLambertMaterial({map:grain()})}
 const dummy=new T.Object3D()
 let root,batches
 function stop(name,x,y,h,angle,eye,aim,fov=48,night=false){
  root=new T.Group()
  root.position.set(x,h,-y);root.rotation.y=angle;scene.add(root)
  const point=xyz=>{const v=root.localToWorld(new T.Vector3(...xyz));return [v.x,v.y,-v.z]}
  batches=new Map()
  stops.push({name,x,y,night,root,shot:[...point(eye),...point(aim),fov],batches})
 }
 function shop(name,kind,u,eye,aim,level=0,night=false){
  const [x,y,,depth]=world.homes.find(a=>a[7]===kind)
  const a=Math.abs(x-cx(y))<11&&y>=18?Math.sign(cx(y)-x)*Math.PI/2:0
  const z=depth/2+.65
  stop(name,x+z*Math.sin(a)+u*Math.cos(a),y-z*Math.cos(a)+u*Math.sin(a),
    height(x,y)+.16+(level||.11),a,eye,aim,48,night)
 }
 function part(type,x,h,z,w,b,d,c,ry=0,rx=0,rz=0){
  dummy.position.set(x,h,z);dummy.scale.set(w,b,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix()
  if(!batches.has(type))batches.set(type,[])
  batches.get(type).push([dummy.matrix.clone(),new T.Color(c)])
 }
 const box=(...p)=>part('box',...p),ball=(...p)=>part('ball',...p)
 const cyl=(x,h,z,r,b,c)=>part('round',x,h,z,r,b,r,c)
 const rim=(x,h,z,r,c)=>part('lip',x,h,z,r,r,r,c,0,Math.PI/2)
 function cord(points,r,c){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  root.add(new T.Mesh(new T.TubeGeometry(path,20,r,7,false),new T.MeshStandardMaterial({color:c})))
 }
 function shade(x,y,z,w,d){
  contact(root,x,y,z,w,d)
 }
 function bench(x,z,w,d,h=.24){
  for(let j=0;j<4;j++)box(x,h-.021,z+d*(j-1.5)/4,w,.042,d/4-.003,j%2?0x9b6440:0xa77146)
  for(let s of [-1,1])box(x+s*w*.39,(h-.04)/2,z,.065,h-.04,d*.87,oak)
 }
 function basket(x,y,z,r,h){
  shade(x,y,z,r*1.07,r*.97)
  cyl(x,y+h*.43,z,r*.95,h*.85,0xb47740)
  for(let i=0;i<18;i++){
   const a=i*Math.PI/9
   cyl(x+Math.sin(a)*r*.95,y+h*.5,z+Math.cos(a)*r*.95,.009,h,0x805332)
  }
  for(let i=1;i<=9;i++)rim(x,y+h*i/9,z,r,i%3?reed:0x976135)
  cyl(x,y+h*.85,z,r*.91,.01,oak)
 }
 function fish(x,y,z,s,c=0xa4b7b2){
  ball(x,y+.028*s,z,.122*s,.029*s,.048*s,c)
  for(let a of [-1,1])ball(x-.127*s,y+.028*s,z+a*.019*s,.044*s,.009*s,.014*s,c,-a*.53)
  ball(x+.081*s,y+.05*s,z+.014*s,.008*s,.008*s,.008*s,ink)
 }
 function cat(x,y,z,coat,size=1,pose='loaf',look=0,tilt=0,full=1){
  catModel(root,animals,{x,y,z,coat,size,pose,look,tilt,full,seed:stops.length*.87+x})
 }
 function bowl(x,h,z,c){
  shade(x,h,z,.093,.088);cyl(x,h+.026,z,.066,.049,c);rim(x,h+.055,z,.072,cream)
  cyl(x,h+.051,z,.063,.005,0xbc9062)
 }
 function lantern(x,h,z,s){
  part('lit',x,h,z,.119*s,.145*s,.119*s,0xffc267)
  for(let a of [-1,1])cyl(x,h+.145*s*a,z,.071*s,.026*s,oak)
  for(let a of [-1,0,1])rim(x,h+.067*s*a,z,(a?.106:.12)*s,0xca6734)
  cord([[x-.06*s,h+.15*s,z],[x,h+.23*s,z],[x+.06*s,h+.15*s,z]],.006,oak)
 }
 // Spring at the first eaves
 stop('竹林 · 一道山泉',-2.1,186,height(-2.1,186)+.15,1.57,[.72,.56,1.7],[0,.31,0])
 box(0,-.3,0,2,.6,1.06,stone)
 for(let j=0;j<15;j++){
  let x=(j%8-3.5)*.29,z=-.69-(j%3)*.23
  cyl(x,1,z,.039,4,0x526535)
  for(let i=1;i<7;i++){
   cyl(x,i*.38,z,.045,.022,0x899455)
   ball(x+.09*Math.cos(i+j),i*.38,z+.04,.18,.016,.036,0x627d41,j,0,i*.6)
  }
 }
 for(let a of [-1,1]){
  box(0,.076,a*.215,.98,.152,.068,0x81847d)
  box(.49*a,.076,0,.063,.152,.495,0x81847d)
 }
 basin(stops.at(-1),0,.137,0,.92,.365,-.3,.058)
 cord([[-.3,.64,-1],[-.3,.55,-.27],[-.3,.52,-.075]],.061,reed)
 cord([[-.3,.52,-.07],[-.3,.48,0],[-.3,.14,.058]],.012,0xb8e3e0)
 rim(-.3,.14,.058,.071,0xafd6cd)
 cat(.722,0,.218,'brown',.86,'loaf',-.55,.17)
 // The short leg on the downhill side rests on a shim.
 stop('借晒 · 对街的太阳',cx(79)+1.35,79,stair(79)+.18,-Math.PI/2,[-.84,.62,1.29],[0,.25,0])
 box(0,-.054,0,1.69,.1,.82,stone)
 bench(0,0,1.33,.55,.44)
 for(let i=-2;i<=2;i++)for(let j of [-1,1])fish(i*.247,.44,j*.119,.78,0xd09a65)
 box(.516,.013,0,.14,.03,.5,0x88837a)
 cat(-.06,0,.102,'patches',1.14,'sleep',.27,0,1.21)
 shop('竹器铺 · 旧篓','竹器铺',-.87,[.53,.46,1.56],[0,.23,0])
 basket(-.51,0,-.14,.192,.68);basket(.47,0,-.14,.158,.43);basket(0,0,.12,.276,.212)
 cat(.012,.184,.125,'honey',.84,'sleep',-.16)
 for(let j=0;j<3;j++)cyl(-.52+j*.059,.69,-.14,.029,.24+j*.042,cream)
 cord([[-.63,.52,-.02],[-.56,.25,.19],[-.38,.5,-.04]],.016,oak)
 shop('蓝记 · 一杆秤','蓝记',.8,[-.53,.87,1.29],[0,.36,0])
 bench(0,0,1.49,.67)
 basket(-.47,.24,0,.187,.149);fish(-.47,.37,0,1.02,0xc69356)
 box(.12,.47,-.16,.035,.46,.035,oak);box(.12,.68,-.16,.78,.026,.029,reed)
 for(let x of [-.185,.425]){
  for(let a of [-1,1])cord([[x,.68,-.16],[x+a*.112,.409,-.16]],.005,oak)
  cyl(x,.402,-.16,.126,.019,0xc2964e)
 }
 fish(-.185,.413,-.16,.68);cyl(.425,.446,-.16,.052,.072,stone)
 box(.213,.245,.142,.26,.009,.148,cream)
 ball(.22,.252,.15,.032,.002,.025,blue)
 for(let j=-1;j<3;j++)cyl(.21+j*.022,.252,.115+Math.abs(j-.5)*.009,.009,.003,blue)
 for(let i=0;i<4;i++)cyl(.505,.25+i*.014,.14,.053,.014,0xb38140)
 shop('后街客栈 · 窗下水','后街客栈',-.9,[.39,.63,1.56],[0,.22,0])
 box(0,.046,0,1.32,.09,.27,stone)
 for(let a of [-1,1])box(0,.111,a*.13,1.35,.102,.039,stone)
 basin(stops.at(-1),0,.124,0,1.32,.22,-.31,.06)
 cord([[-.31,1.39,-.19],[-.31,.41,-.19],[-.31,.34,-.03]],.047,reed)
 cord([[-.31,.34,-.03],[-.31,.32,.018],[-.31,.12,.06]],.009,0xaadeef)
 cat(.194,0,.30,'blue',1,'sleep')
 shop('后街客栈 · 窗灯','后街客栈',.32,[.76,.665,-.403],[-.153,.047,-.073],4.428,true)
 // Street-facing writing shelf at the gallery rail.
 for(let x of [-.58,.58])box(x,-.28,-.143,.06,.567,.52,oak)
 box(0,.026,-.17,1.38,.052,.78,oak)
 box(.07,.056,-.1,.52,.009,.305,cream,-.18)
 for(let i of [-1,1])part('round',.07+i*.25,.078,-.1,.025,.356,.025,cream,0,Math.PI/2)
 cyl(.49,.081,-.122,.08,.052,ink)
 box(.28,.092,-.11,.014,.014,.32,reed,.65)
 lantern(-.412,.228,-.177,1)
 const lamp=new T.PointLight(0xffad56,.64,2.4)
 lamp.position.set(-.4,.24,.015);root.add(lamp)
 shop('鱼市 · 收摊后的青石','鱼市',0,[.54,.61,1.56],[0,.16,.07])
 box(0,.012,0,2,.023,.96,0x475c62)
 for(let j=0;j<2;j++)cyl(j*.539-.135,.025,.062,.24,.004,0xb5ab92)
 cat(-.13,.028,.058,'socks',.84,'sit',.42)
 basket(-.68,.025,-.17,.19,.19);fish(-.68,.198,-.17,.92)
 basket(.711,.025,-.19,.22,.23)
 stop('东坡 · 滚篓歇脚',39,24,height(39,24)+.36,-.61,[-.94,.485,1.46],[0,.21,0])
 box(0,-.265,0,2.21,.53,1.11,stone)
 part('round',0,.287,0,.274,.68,.274,reed,0,0,Math.PI/2)
 for(let a of [-1,1]){
  for(let i=0;i<4;i++)part('lip',a*(.34-i*.092),.287,0,.274,.274,.274,i?0xad7541:oak,Math.PI/2)
  box(a*.283,.055,.234,.16,.101,.14,oak)
 }
 cat(-.58,0,.1,'saddle',.91,'sleep',-.26)
 shop('香盏肆 · 临江的座','香盏肆',.53,[-1.32,.516,-.435],[0,.189,.195])
 bench(0,.11,1.24,.38,.154)
 for(let j of [-1,1]){
  bowl(j*.311,.155,.11,j===1?blue:0xbe6a42)
  box(.311*j+.132,.18,.11,.088,.049,.09,oak)
  for(let i=-1;i<=1;i++)box(.311*j+.132+i*.023,.209,.11,.011,.011,.089,reed)
 }
 cat(.204,0,-.289,'tortie',1.08,'sit',-.63)
 stop('临江货棚 · 一船灯',36,9.35,height(36,13)+.276,0,[.64,.57,1.93],[0,.295,0])
 box(0,-.113,0,3,.226,1.34,oak)
 for(let i=-1;i<=1;i++){
  basket(i*.535,0,-.112,.246,.312)
  lantern(i*.535,.439,-.112,1.1)
 }
 basket(.437,0,.315,.173,.132);cat(-.31,0,.343,'chestnut',.98,'sleep')
 stop('东埠 · 缆边',46,-24,1.16,Math.PI,[.96,.514,1.99],[0,.25,-.51],54)
 cyl(0,.232,0,.122,.464,oak)
 for(let j=0;j<4;j++)rim(0,.123+j*.033,0,.128,reed)
 cord([[.13,.149,0],[.39,.026,-.15],[.94,.022,-.37],[1.41,.019,-.73],[1.67,-.21,-.97]],.018,reed)
 basket(-.623,0,.013,.214,.284);cat(.486,0,.227,'saddle',1,'sit',.61)
 stop('低水阶 · 试水',-28,-5.5,.145,0,[.98,.374,.346],[0,.066,.19],49)
 cat(0,0,.073,'peach',1,'dip',.51,.49)
 stop('出山集 · 木鱼下坡',cx(51.52)+1.78,51.52,stair(51.52)+.18+.2675,-Math.PI/2,[-.31,.639,.84],[0,.152,0])
 box(-.318,.077,0,.062,.155,.173,oak)
 box(0,.105,0,.783,.027,.184,reed,0,0,-.198)
 for(let a of [-1,1]){
  box(0,.137,a*.091,.79,.054,.016,oak,0,0,-.198)
 }
 woodenFish(stops.at(-1))
 // Market-edge workshop. The play space is below the timber bench.
 const workshop=world.homes.find(([x,y])=>x<0&&y===58)
 const [wx,wy,,wd]=workshop
 stop('木作铺 · 刨花',wx+wd/2+.71,wy,height(wx,wy)+.27,Math.PI/2,
      [-.28,.303,1.27],[0,.142,.11],46)
 for(let j=0;j<4;j++)box(-.68,.039+j*.08,-.214,.79,.077,.177,j%2?reed:0xb7844a)
 cat(.07,0,.046,'grey',1,'loaf',-.36,.14)
 cat(-.368,0,.11,'tux',.67,'loaf',.46,.16)
 cat(.46,0,.19,'ginger',.74,'loaf',-.57,.17)
 const curls=[]
 function curl(x,h,z,j){
  const ribbon=[]
  for(let i=0;i<25;i++){
   const a=i*.44,r=.01+.002*i
   ribbon.push([x+Math.sin(a)*r,h+Math.cos(a)*r,z+.002*i])
  }
  const strip=new T.BufferGeometry(),vertices=[],faces=[]
  ribbon.forEach(([u,v,w],i)=>{
   vertices.push(u-x,v-h,w-z,u-x,v-h,w-z+.022)
   const k=i*2
   if(i)faces.push(k-2,k-1,k,k-1,k+1,k)
  })
  strip.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  strip.setIndex(faces);strip.computeVertexNormals()
  const o=new T.Mesh(strip,new T.MeshLambertMaterial({color:j%2?0xffda94:0xd69652,side:T.DoubleSide}))
  o.position.set(x,h,z);root.add(o)
  curls.push(o)
 }
 for(let j=0;j<44;j++)curl(Math.sin(j*34)*.339,.059+(j%4)*.013,.241+.114*Math.cos(j*7),j)
 // Keep the shaving on the middle cat's head when it follows the loose curls.
 const playmates=animals.filter(a=>a.root.parent===root)
 curl(.175,.332,.032,0)
 playmates[0].head.attach(curls.pop())
 const workshopStop=stops.at(-1)
 // 灰猫找地上的刨花，旁边两只偶尔追着它额上的那片看。
 // 点过哪一堆，下一次低头还看那里。离开再进铺子不重置进度。
 const [grey,left,right]=playmates
 const loose=curls.filter(o=>o.position.x>.04&&o.position.x<.23)
 let lastCurl=null,noticedAt=-Infinity
 workshopStop.idle=(seconds,dark)=>{
  const settle=T.MathUtils.smoothstep
  const glance=(t,length)=>settle(t,0,.54)*(1-settle(t,length,length+.76))
  const lap=Math.floor(seconds/11),phase=seconds%11
  const recall=seconds-noticedAt
  const remembered=lastCurl&&recall<7
  const target=remembered?lastCurl:loose[lap%loose.length]
  const dip=dark?0:glance(remembered?recall-3:phase,remembered?2.1:1.45)
  const turn=Math.atan2(target.position.x-grey.root.position.x-.083,target.position.z-.065)
  grey.head.rotation.set(grey.tilt+(dark?.23:.39*dip),
    T.MathUtils.lerp(grey.look,T.MathUtils.clamp(turn,-1,1),dip),-.12*dip,'YXZ')
  grey.tail.rotation.y=.13*Math.sin(seconds*4)*dip
  for(const [j,kit] of [left,right].entries()){
   const lead=(lap+j)%2===0
   const t=remembered?recall-3:phase
   const follow=dark?0:glance(t-(lead?.32:.96),lead?2.1:1.34)
   const doze=dark?.31+.03*Math.sin(seconds*1.3+j):.24*glance(phase-5-j,2)
   kit.head.rotation.set(kit.tilt+doze-.51*follow,kit.look+(j?-.83:.88)*follow,
     (j?1:-1)*.18*follow,'YXZ')
   kit.tail.rotation.y=.09*follow*Math.sin(5*t+j)
  }
 }
 workshopStop.interact=(ray,seconds,foley)=>{
  const center=ray?ray.intersectObjects(curls)[0]?.object:curls[7]
  if(!center)return
  lastCurl=center
  noticedAt=seconds
  const pos=center.position.clone()
  const group=curls.filter(o=>o.position.distanceTo(pos)<.18)
  const target=workshopStop.root.localToWorld(pos.clone())
  foley?.('curl',target)
  const follow=playmates.map(a=>watch(a,target,.055))
  return t=>{
   follow.forEach((react,j)=>react(t-[.12,0,.24][j]))
   const u=Math.min(1,t/1.6)
   group.forEach((o,i)=>{
    const d=Math.sin(u*Math.PI)*(1-u)
    o.rotation.z=d*(i%2?1:-1)*4.5
    o.position.y=o.geometry.userData.baseY+Math.abs(Math.sin(3*Math.PI*u))*d*(.11+i*.009)
   })
   return t<2.4
  }
 }
 for(const o of curls)o.geometry.userData.baseY=o.position.y
 stop('山货 · 竹与菌',cx(93)-1.49,93,stair(93)+.18,Math.PI/2,[.56,.54,1.58],[0,.194,0])
 for(let j=0;j<2;j++){
  let x=j*.469-.221
  basket(x,0,.041,.208,.211)
  for(let i=0;i<13;i++){
   let a=x+Math.cos(i*2.4)*.041*Math.sqrt(i),z=.041+Math.sin(i*2.4)*.041*Math.sqrt(i),h=.263+.052*Math.cos(i*5)
   cyl(a,(h+.18)/2,z,.016,h-.18,cream)
   ball(a,h,z,.054,.032,.054,j?0x966039:0xc08f57)
  }
 }
 for(let i=0;i<3;i++){
  const z=-.274+.048*i
  part('round',0,.04,z,.039,1.27,.039,0x879350,0,0,Math.PI/2)
  for(let a of [-1,1])part('lip',a*.38,.04,z,.042,.042,.042,reed,Math.PI/2)
 }
 for(let stop of stops){
  for(let [type,items] of stop.batches){
   const mesh=new T.InstancedMesh(forms[type],materials[type]||matte,items.length)
   items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
   stop.root.add(mesh)
  }
  delete stop.batches
 }
 return stops
}
