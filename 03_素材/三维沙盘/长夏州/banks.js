import {neighbourhood} from '../共同营造/沿路安家.js'
import {random} from './map.js'
import {crossings,lake,mill,bend,shoreAt,arms,armX,clearRiver,halfWidth,approach} from './waterways.js'
const {sin,cos,abs,hypot,PI}=Math

export function plan(){
 const rng=random(2418)
 const [U,V]=lake,[P]=mill
 // 两段林荫水道先留树。码头、廊前和几棵柳的老地方不重分宅地。
 const avoid=(x,z,r)=>
  x>-69-r&&x<15+r&&z>-61-r&&z<22+r||
  x>P+5-r&&x<P+46+r&&z>-57-r&&z<-34+r||
  x>U-115-r&&x<U+111+r&&z>V-58-r&&z<V+110+r&&
  !(z<V+9-r&&x<U+44-r&&x>U-5+r&&abs(x-U-bend(z-V))>6+r)||
  abs(z-V)<158&&Math.abs(x-U-54)<13||
  // 留住旧柳、分汊口的系舟岸和纸坊出灰浆的小院
  abs(z)<215&&arms.some((a,j)=>hypot(x-a.x-(j%2?27:-34),z-(j%2?54:-72))<r+12+j*1.22)||
  abs(x-P)<160&&hypot((x-P-53)*.77,z+87)<r+12
 function dry(x,z,r){
  if(shoreAt(x,z)<r+1.1)return false
  for(let i=0;i<10;i++)if(shoreAt(x+r*sin(i*PI/5),z+r*cos(i*PI/5))<.97)return false
  return true
 }
 function frontage({kind,name},x,z,sign){
  if(name.startsWith('晒纸坡'))return sign>0?1.18+.57*cos((x-P)/9):.14
  if(name.startsWith('莲溪小埠'))return .53+.35*sin((z-V)/5)
  if(kind===0&&name.startsWith('柳湾'))return .34*(1+cos(z/6))
  return 0
 }
 const town=neighbourhood({seed:rng,dry,avoid,frontage})
 for(const b of crossings)for(let q=-b.half-2;q<b.half+2;q+=.5)town.reserve({x:b.x+q,z:b.z,r:.79,lane:true})
 function lane(kind,name,age,lo,hi,point,w=1.3,side=0){
  let points=[]
  const close=()=>{
   if(points.length>=6)town.path(name,kind,age,points,w,side)
   points=[]
  }
  for(let i=lo;i<=hi;i++){
   const [x,z]=point(i)
   if(shoreAt(x,z)<w/2+1.12||avoid(x,z,0)){close();continue}
   points.push([x,z])
  }
  close()
 }
 // 江街先沿高水线，两岸各自沿泊地开街。埠后的巷道再向河汊展开。
 for(const side of [-1,1]){
  lane(0,'沿江石岸',0,-510,511,x=>[x,clearRiver(x)+side*(halfWidth(x)+3.2+.39*sin(x*.075))],1.52,-side)
  for(let j=0;j<7;j++){
   const end=491-14*j
   lane(0,'回水岸里'+j,1,-end,end,x=>[x,clearRiver(x)+side*(halfWidth(x)+10+9.86*j+sin(x/22+j*.65)*Math.min(12,3+j*2.4)+4*cos(x/13+j*.37))],1.28)
  }
 }
 for(const [i,a] of arms.entries()){
  for(const sign of [-1,1]){
   lane(0,'汊口埠'+i,0,-a.n,a.s,z=>[armX(a,z)+sign*(a.w+3.17),z],1.53,-sign)
   for(let k=0;k<(sign<0?5:4);k++){
    const span=11.8+10.21*k,phase=i*2.14+k*.48
    lane(0,'沿汊背巷'+i+'·'+k,1,-a.n-14+rng()*44,a.s+5-rng()*25,z=>
     [armX(a,z)+sign*(a.w+span+(k+3)*sin(z/14+phase)+.09*k*z*.47+2.3*cos(z/8+i)),z])
   }
  }
  // 住久后抄出来的横巷，向背风的旧树聚拢。
  for(const sign of [-1,1]){
   for(let j=0;j<8;j++){
    const z=sign*(55+j*21+12*rng())-18
    lane(0,'埠后归路'+i+'·'+j,2,0,136,t=>[a.x+t-7,z+18*sin(t/41+i+j*.32)+6*cos(t/14+sign*i)],1.06)
   }
  }
 }
 // 短街围着各自的老树绕开。每个回水埠上、下两座小桥，旧路朝桥头收拢。
 for(const [i,a] of arms.entries()){
  for(const z of [-78,49]){
   const x=armX(a,z),m=a.w+2.2
   for(const sign of [-1,1])lane(0,'桥边巷'+i+'·'+sign,0,0,37,t=>[x+sign*(m+t),z+sin(t/9)*t*.23],1.38)
  }
  for(const side of [-1,1]){
   const u=a.x+(i%2?27:-34),v=i%2?54:-72
   const r=15+i*1.23
   lane(0,'柳湾'+i,1,-22,25,k=>[u+(r+3)*sin(k/15),v+side*r*cos(k/15)],1.24)
  }
 }
 // 纸坊的宽院朝风开，晒纸道中间留着一段日头。
 for(let i=0;i<10;i++){
  let extent=151-i*7
  lane(1,'晒纸坡'+i,i<2?0:1,-extent,extent,x=>[P+x,clearRiver(P+x)-halfWidth(P+x)-4-i*12-4*(1+sin(x/15+i*.44))+.41*i*cos(x/10+i*.67)],i%3?1.75:2.6)
 }
 for(let j=-4;j<5;j++)lane(1,'抄帘小路'+j,2,0,138,t=>[P+21+j*25+sin(t/20+j)*8,-40-t])
 // 莲溪镇沿着弯水自北而来，留下西边的草甸。游到窗外，屋行便断了。
 for(const side of [-1,1])for(let j=0;j<7;j++){
  const more=j>2?18*j:0
  lane(2,'溪上来路'+side+'·'+j,j<1?0:1,-289+more,-56,z=>
   [approach(V+z)+side*(12+j*10+(3+j*1.4)*sin(z/14+j*.4)),z+V],1.24)
 }
 for(let i=0;i<7;i++)lane(2,'东埂'+i,2,-101+i*5,146-i*16,z=>[U+116+10*i+8*sin(z/19+i*.75)+4*cos(z/10+i*.54),V+z])
 for(let i=0;i<6;i++)lane(2,'石湾'+i,2,-74,158,x=>[U+x,V-87-i*32+7*sin(x/24+2*i)])
 // 林下水巷两侧的临窗人家。担心挡住窗的地段，靠溪一侧不再添屋。
 for(const side of [-1,1])lane(2,'莲溪小埠'+side,0,-53,5,z=>[U+bend(z)+side*(8.6+.72*sin(z/6)),V+z],1.01,-side)
 // 从桥头过去，能走到两岸临水人家。塘边留出独树和旧窗，窄宅只取东边的高岸。
 for(let k=0;k<3;k++)lane(2,'桥东人家'+k,0,-39,102,z=>[U+112+9*k+sin(z/9)*3,z+V])
 // 从水边起家再往里长。后辈只能取还留得下屋檐的地方。
 for(const epoch of [0,1,2])for(const path of town.paths)if(path.epoch===epoch)town.settle(path,Infinity)
 return town
}

import * as T from 'three'
import {body} from '../共同营造/世界.js'
import {workshop} from './craft.js'
// 托住远景的屋脊常留。走近哪一巷，才添那一巷的门格、石阶和檐下的东西。
const base=.55
function frontage(w,o,close){
 const {x,z,w:width,d,yaw:a,kind:k,form:f,shade:u,high,epoch}=o
 const C=cos(a),S=sin(a),paint=[0xeee4c6,0xfff1d0,0xf5e8cd,0xe5dec7,0xd4c6a6][f]
 const roof=[0x324852,0x385660,0x405761,0x344448,0x596a6a][Math.floor(u*5)]
 const wood=[0x59362b,0x804e2f,0x75583d][k]
 const h=1.07+u*.34+(high?1.08:0),v=d/2
 function part(l,y,q,b,g,e,col,r=0,kind='box'){
  w.put(kind,x+l*C+q*S,y+base,z-l*S+q*C,b,g,e,col,a,r)
 }
 if(!close){
  part(0,h*.5,0,width,h,d,paint)
  const pitch=.28+u*.20+(k===2?.08:0),half=v+.25,apex=h+v*pitch
  for(const s of [-1,1]){
   part(0,apex-half*pitch*.5,s*half/2,width+.46,.108,half*hypot(1,pitch),roof,s*Math.atan(pitch))
  }
  part(0,h+.117,0,width*.997,.27,d*.57,wood)
  // 门前共同的檐廊、晒墙和窄院先于近处窗格可见，沿江抬头仍能辨认街坊。
  if(k===0&&epoch===0){
   part(0,1.01,v+.31,width+.05,.105,.84,f%2?0x844636:0x30615e,.15)
   for(const s of [-1,1])part(s*(width*.5-.14),.49,v+.59,.085,.98,.085,wood)
  }else if(k===1){
   part(-width*.39,.454,v+.41,width*.23,.91,.1,wood)
   part(-width*.39,.476,v+.473,width*.194,.701,.036,0xfff7db)
  }else if(f===1||f===3){
   part(-width*.25,h+.375,-v*.6,width*.408,.47,d*.52,paint)
   part(-width*.25,h+.649,-v*.6,width*.54,.114,d*.63,roof,-.16)
  }
  return
 }
 part(0,.089,0,width+.035,.178,d+.038,epoch?0x908575:0x657474)
 for(const l of [-1,1]){
  part(l*(width/2-.05),h/2,v,.084,h,.095,wood)
  part(l*.29*width,.53,v+.022,.49,.41,.055,wood)
  part(l*.29*width,.53,v+.05,.41,.335,.016,0xffebbe,0,'win')
  part(l*.29*width,.53,v+.072,.035,.35,.042,wood)
  part(l*.29*width,.31,v+.08,.56,.056,.24,wood)
  part(l*width/2,.58,.2,.05,.43,.53,wood)
  part(l*width/2,.58,.2,.085,.334,.42,0xf2d6a8,0,'win')
  part(0,h-.03,l*(v+.216),width+.54,.095,.087,roof)
 }
 const {w2,h2}=body.door
 part(0,.117+h2*.5,v+.019,w2+.117,h2+.064,.086,wood)
 part(0,.116+h2*.5,v+.068,w2,h2,.019,f===2?0x405c52:0x945c3c)
 part(0,.066,v+.151,w2+.24,.132,.31,0x97877a)
 part(0,.034,v+.39,w2+.32,.068,.17,0xb6a686)
 if(high){
  part(0,1.119,0,width+.11,.12,d+.13,wood)
  for(const j of [-1,0,1]){
   part(j*width*.305,1.67,v+.015,.49,.49,.07,wood)
   part(j*width*.305,1.67,v+.055,.41,.39,.018,0xecd4ac,0,'win')
  }
 }
 if(k===0){
  if(epoch>0&&(f===0||f===2)){
   part(0,h-.119,v+.31,width-.035,.06,.75,0x29665d,.15)
   for(let j=-3;j<=3;j++)part(j*width*.133,h-.32,v+.67,width*.121,.33,.024,j%2?0x29665d:0x21544f)
  }else if(epoch>0&&f===3)part(.61,h-.26,v+.18,.22,.28,.22,0xf5bc62,0,'win')
 }else if(k===1){
  part(.67,.93,v+.24,.99,.04,.064,wood)
  for(const j of [0,1])part(.43+j*.48,.656,v+.26,.435,.49,.017,0xfff9d4,.06)
 }else{
  part(-.67,.89,v+.25,.75,.058,.59,0xbca369,.2)
  for(let j=0;j<5;j++)part(-.67,.84-.061*j,v+.52,.71,.043,.023,0xbda269)
 }
}
export function buildStreets(scene,plan,w){
 const districts=new Map()
 for(const o of plan.homes){
  const key=Math.floor(o.x/44)+','+Math.floor(o.z/44)
  if(!districts.has(key))districts.set(key,{lots:[],x:Math.floor(o.x/44)*44+22,z:Math.floor(o.z/44)*44+22})
  districts.get(key).lots.push(o)
  frontage(w,o,false)
  const tx=sin(o.yaw),tz=cos(o.yaw),d=o.gap-o.d/2
  w.box(o.lane[0]-d*tx/2,base+.004,o.lane[1]-d*tz/2,.71,.009,d,0xc4ae88,o.yaw)
 }
 for(const lane of plan.paths){
  const p=lane.points
  for(let i=0;i<p.length-1;i+=3){
   const [x,z]=p[i],[u,v]=p[Math.min(i+3,p.length-1)]
   w.box((x+u)/2,base+.003,(z+v)/2,lane.width,.01,hypot(x-u,z-v)+.075,
    lane.epoch===0?0xaaa99b:lane.kind===1?0xd4c9a6:0xd3bd89,Math.atan2(u-x,v-z))
  }
 }
 const active=new Set()
 return (camera,hour)=>{
  const {x,y,z}=camera.position
  for(const c of districts.values()){
   const distance=hypot(c.x-x,c.z-z,y)
   if(distance<(active.has(c)?82:65)){
    if(!active.has(c)){
     const group=c.group=new T.Group(),street=workshop(group)
     c.win=street.windows
     for(const lot of c.lots)frontage(street,lot,true)
     street.batch();scene.add(group);active.add(c)
    }
    c.win.emissive.set([0x452508,0,0x814416,0xcf6821][hour])
   }else if(active.delete(c)){
    scene.remove(c.group)
    const materials=new Set(),geometry=new Set()
    for(const m of c.group.children){m.dispose();materials.add(m.material);geometry.add(m.geometry)}
    for(const item of [...materials,...geometry])item.dispose()
    c.group=c.win=null
   }
  }
 }
}
