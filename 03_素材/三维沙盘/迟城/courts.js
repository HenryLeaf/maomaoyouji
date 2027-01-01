// 七处院子。街上能看见门，穿过两边的廊子也能从背后绕回来。
import {Reflector} from 'three/addons/objects/Reflector.js'
import {PointLight,MeshLambertMaterial,CircleGeometry} from 'three'
import {PI,sin,cos} from './atlas.js'
import {at} from './guide.js'
import {buildEaves} from './eaves.js'
import {elm} from './land.js'
import {catModel} from './cats.js'
import {box,post,put,beam,ball,detail,scene,local,fittings,reseed,rand,tint,pick} from './parts.js'

const wood=0x694331,pale=0xf1e2bd,reed=0xc59350,brick=0x9f4c32,blue=0x396575,clay=0xb77049,ink=0x343942
const lanterns=[]
export function lightLane(t){
 for(const [i,{shade,light}] of lanterns.entries()){
  const a=i===0?1:Math.min(1,Math.max(0,(t-i*.39)*3.1))
  shade.emissiveIntensity=a*1.87
  if(light)light.intensity=.023+.61*a
 }
 return t<lanterns.length*.39+.56
}
function lamps(p,cat){
 for(const side of [-1,1]){
  for(const z of [-3.38,1.52,5.92])post(side*1.26,-.04,z,.062,1.84,wood)
  box(side*1.26,1.72,1.28,.09,.092,9.79,wood)
 }
 for(let i=0;i<10;i++){
  const z=1.64-i*.538
  box(0,1.74,z,2.89,.064,.071,wood)
  const shade=new MeshLambertMaterial({emissive:0xff8d38})
  const group=fittings(227+i,()=>{
   for(const side of [-1,1]){
    const x=side*rand(.67,1.061),y=i?rand(.59,1.34):side<0?.772:1.18,r=rand(.092,.144)
    if(!i&&side===1)continue
    post(x,y,z,.006,1.74-y,wood)
    put('globe',x,y,z,r,r*1.26,r,pick([0xd86636,0xe39549,0xedb959,0xffdf90]))
    for(const h of [-1,1]){
     post(x,y+h*r*1.16-.018,z,.58*r,.036,wood)
     put('rim',x,y+h*r*.59,z,r*.89,r*.89,r*.89,brick,0,PI/2)
    }
    post(x,y-r*2.01,z,.009,r*.9,brick)
   }
  })
  for(const o of group.children)if(o.name==='globe')o.material=shade
  scene.add(group)
  let light
  if(i===0||i===6){
   light=new PointLight(0xff9c43,.48,3,1.86)
   light.position.fromArray(at(p,-.55,.64,z+.334));scene.add(light)
  }
  lanterns.push({shade,light})
 }
 cat(-.315,.008,1.85,'peach','sit',.19).habit='lamp'
 cat(.118,.006,1.98,'snow','loaf',-.67,.72).habit='underLamp'

}
function cloth(cat){
 const colors=[0x365f71,0x538884,0xefd9a5,0xe4e0bc,0x91b1a6,0xbd6334]
 for(let i=0;i<5;i++){
  const z=3.65-i*1.46,h=1.59-.116*cos(i*3)
  for(const s of [-1,1])post(s*4.23,-.039,z,.04,h+.13,wood)
  box(0,h,z,8.86,.048,.049,wood)
  for(let k=-4;k<=4;k++){
   const x=k*.91+.05*sin(i),c=colors[(i*7+k+6)%6]
   const len=h-(k===0?i===0?.84:i===1?.395:.662:rand(.082,.266))
   const curve=(q)=>[x,h-len*q,z+.137*q*q+.061*sin(q*4+i)*q]
   for(let j=0;j<9;j++){
    const a=curve(j/9),b=curve((j+1)/9)
    const dy=a[1]-b[1],dz=b[2]-a[2]
    box(x,(a[1]+b[1])/2,(a[2]+b[2])/2,.808,Math.hypot(dy,dz)+.001,.009,c,0,-Math.atan2(dz,dy))
   }
   for(const a of [.915,.966])box(...curve(a),.807,.016,.014,c===0xefd9a5?brick:pale)
  }
 }
 cat(-.063,.005,2.848,'tux','sit',.26)
 cat(.284,.006,2.526,'ginger','stand',-.76,.68)
 cat(.11,.008,.78,'grey','stand',.28)
}
let pool
export function reflectPool(eye,enabled){
 pool.visible=enabled&&eye.distanceToSquared(pool.position)<10**2
}
function rain(cat,p){
 pool=new Reflector(new CircleGeometry(1,28),{textureWidth:512,textureHeight:384,color:0x718787,clipBias:.0001,multisample:0})
 pool.position.fromArray(at(p,-.194,.136,1));pool.rotation.order='YXZ';pool.rotation.set(-PI/2,p.angle,0)
 pool.scale.set(.621,.399,1);pool.renderOrder=1;scene.add(pool)
 // 凹下去的墨池只有一爪深，边缘几圈石皮露在外面。
 put('post',-.194,.058,1,.751,.112,.487,ink)
 put('post',-.194,.118,1,.69,.014,.446,0x465354)
 put('post',-.194,.126,1,.62,.006,.404,0x739698)
 for(const r of [.063,.119,.185])put('rim',-.414,.139,.814,r,r*.932,.015,0xb2cfc2,0,PI/2)
 for(let j=0;j<13;j++){
  const a=j*.51,x=-.2+1.435*sin(a),z=1+1.035*cos(a)
  if(z>1.37&&x>-.73)continue
  const y=rand(.046,.104)
  put('pebble',x,y-.033,z,.333,y,.187,tint(0x495557,.76,1.5),-a)
 }
 put('post',-.53,.07,.531,.236,.142,.203,0x505a5e)
 cat(-.535,.147,.61,'snow','dip',.386)
 cat(-1.013,.004,.831,'socks','sit',1.36,.83)
 for(let i=0;i<11;i++){
  const x=rand(-.21,.192),z=rand(.86,1.34)
  put('pebble',x,.14,z,.013,.003,.033,0xd9a842,rand(-1,1))
 }
}
function mat(x,y,z,w,d,c){
 box(x,y+.012,z,w,.024,d,c)
 for(let j=-1;j<=1;j+=2){
  box(x+j*(w*.5-.036),y+.026,z,.044,.005,d,wood)
  box(x,y+.026,z+j*(d*.5-.036),w,.005,.026,blue)
 }
 detail(()=>{for(let k=0;k<d/.028;k++)box(x,y+.024,z-d*.5+k*.028,w-.13,.004,.01,tint(c,.62,1))})
}
function mats(cat){
 for(let i=-3;i<=3;i++){
  const x=i*1.304,z=i?rand(-.91,1.8):1.49,d=i?rand(1.36,2.78):1.13
  const y=i?-.028:0
  const c=tint(0xd6ae65,.75,1.18)
  mat(x,y,z,.887,d,c)
  put('post',x,y+.108,z-d*.5,.108,.89,.108,c,0,0,PI/2)
  for(const s of [-1,1])put('post',x+s*.389,y+.108,z-d*.5,.11,.03,.11,wood,0,0,PI/2)
 }
 cat(.113,.032,1.453,'peach','sleep',-.72)
 cat(-.237,.031,1.306,'grey','loaf',.81,.69)
 cat(-1.88,0,.63,'snow','stand',.05)
}
function climb(cat){
 for(let j=0;j<=10;j++){
  const y=.155*j,x=3.255+.223*j,z=4.081-.045*j
  box(x,y,z,.349,.059,.614,tint(0xb88755,.62,1.21))
  for(const s of [-1,1])post(x,y-.068-y,z+s*.239,.047,y+.086,wood)
 }
 box(5.633,1.554,3.66,.852,.073,.737,wood)
 beam([5.9,1.48,3.61],[4.806,1.62,3.422],.128,wood,.094,true)
 cat(5.55,1.602,3.78,'ginger','loaf',-.86)
 cat(4.597,.967,3.813,'tux','sit',-.69,.71)
 cat(3.7,.349,3.992,'snow','stand',1,.72)
}
function vessel(x,y,z,r,c){
 for(let i=0;i<5;i++)put('post',x,y+r*(.066+i*.119),z,r*(.525+.113*i),r*.127,r*(.525+.113*i),i===3?pale:c)
 post(x,y+.61*r,z,.842*r,.008,c===blue?0x28505a:0x80442b)
 put('rim',x,y+.626*r,z,r*.96,r*.96,r*.96,pale,0,PI/2)
}
function bowls(cat){
 // 大碗的腹部留空，小猫能窝进碗沿下。
 post(0,0,1.19,.188,.043,blue)
 for(let i=0;i<8;i++){
  const r=.185+.011*i
  put('rim',0,.048+i*.015,1.19,r,.265,r,i===7||i===4?pale:blue,0,PI/2)
 }
 cat(0,.047,1.179,'honey','sit',.324,.71)
 cat(-.355,0,1.356,'tux','sit',.93)
 for(let i=0;i<9;i++)for(let j=-5;j<=5;j++){
  const r=rand(.05,.119)
  vessel(j*.296+.032*sin(i),0,.671-.323*i,r,pick([0xb57643,clay,0xb75d32,0x849d87,0x527685]))
 }
 for(const [x,z] of [[.375,1.33],[-.63,1.219],[.25,1.54],[-.074,1.581]])vessel(x,0,z,.102,clay)
}
function rest(cat){
 for(let i=0;i<8;i++){
  const x=-5.34+.74*cos(i*.79),z=4.44+.563*sin(i*.79)
  const h=rand(.052,.093)
  put('post',x,.018,z,.345,h*2,.272,tint(0xab977b,.8,1.1),i)
  if(i===4)cat(x,h+.026,z,'tux','sit',.79)
  if(i===1)cat(x,h+.026,z,'honey','sleep',-1.4)
 }
 mat(-5.34,-.034,4.42,.689,.532,reed)
 cat(-5.37,0,4.438,'patches','loaf',.53)
}
function furnish(i){
 // 正堂、东西厢房与门房低案错开。两扇门之间留出过道。
 const material=[brick,blue,ink,reed,wood,clay,0x7f9666][i]
 function hall(x,z,w,d,yaw){
  local(x,-.055,z,yaw,()=>{
   for(const side of [-1,1]){
    const u=w*.266*side
    box(u,.112,0,w*.345,.047,.628,wood)
    for(const k of [-1,1])box(u+k*w*.132,.05,0,.065,.102,.494,wood)
    mat(u,0,.814,.8,.561,reed)
    for(let j=-4;j<=4;j++){
     const q=u+w*.034*j,c=tint(material,.67,1.246)
     if(i===0){post(q,.13,0,.052,.073,wood);put('globe',q,.278,0,.086,.101,.086,c)}
     else if(i===1||i===3)put('post',q,.21,0,.082,.442,.082,c,0,PI/2)
     else if(i===5)vessel(q,.136,0,.116,c)
     else box(q,.165,0,.181,.065,.346,c,.13*sin(j))
    }
    for(const k of [-1,1]){
     box(u,1.401,k*(d*.5-.118),w*.455,.11,.106,wood)
     for(const j of [-1,0,1])box(u+w*.2*j,.71,k*(d*.5-.118),.085,1.431,.098,wood)
    }
   }
  })
 }
 hall(0,-7.4,17.2,6.1,0)
 for(const s of [-1,1]){
  hall(s*11.7,1.36,14,3.2,PI/2)
  hall(s*6.4,10,8,2.8,0)
 }
}
export function courtyards(yards,actors){
 reseed(456133)
 for(const [i,p] of yards.entries()){
  const cat=(x,y,z,coat,pose,yaw,scale=1)=>{
   const [u,v,w]=at(p,x,y,z)
   catModel(scene,actors,{x:u,y:v,z:w,coat,pose,yaw:yaw+p.angle,size:scale,seed:actors.length,tilt:pose==='dip'?.51:0})
   return actors.at(-1)
  }
  for(const s of [-1,1]){
   const [x,y,z]=at(p,s*5.9,-.032,3.6)
   elm(x,z,5.2+rand(.45,2.2),i===4||i===6,y)
  }
  local(...at(p,0,0,0),p.angle,()=>{
   for(let j=-5;j<=5;j++)box(0,-.017,j*.878+.566,2.467,.031,.866,tint(0xd9cdaa,.817,1.06))
   for(const s of [-1,1]){
    for(let j=-3;j<=3;j++)box(s*8.27,-.038,j*1.41+2.03,.913,.036,1.395,0xb5a68b)
    for(let j=0;j<15;j++){
     const x=rand(2.5,7.94)*s,z=rand(5.43,7.23)
     put('tuft',x,.103,z,.427,.313,1,0x9caa67,rand(-1,1))
    }
   }
   detail(()=>furnish(i))
   if(!i)lamps(p,cat)
   else [null,cloth,rain,mats,climb,bowls,rest][i](cat,p)
  })
 }
 buildEaves(yards[6],actors)
 lightLane(0)
}
