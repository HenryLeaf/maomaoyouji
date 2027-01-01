import {PI,sin,cos,min,abs,H,ground,size,floor as F,stairN,stairTop,pier,ridge,shore} from './atlas.js'
import {scene,local,put,rand,tint,pick,box,post,ball,beam,shadow,seasonal} from './parts.js'
import {roof} from './town.js'
import {setPassing} from './passing.js'
import {porches} from './porches.js'
import {leaves} from './land.js'
import {catModel} from './cats.js'

const wood=0x804d2e,stone=0x898475,ivory=0xfff2d6,honey=0xe69a46,silver=0x99908a,ink=0x463635
function line(points,r,col){
 for(let j=1;j<points.length;j++)beam(points[j-1],points[j],r,col,r,true)
}
export const animals=[]
function cat(x,y,z,a,fur=honey,pose='loaf',s=1){
 const look=pose==='stand'?1.47:.54
 const coat=fur===ivory?(x<0?'patches':'snow'):fur===honey?'ginger':fur===silver?'grey':'socks'
 catModel(scene,animals,{x,y,z,size:s,coat,pose:pose==='nap'?'sleep':pose,yaw:a-look,look,seed:x+z})
 return animals.at(-1)
}
function bowl(x,y,z){
 const r=size.cup*.5
 post(x,y,z,.11*H,.012,0x545d49)
 for(let i=0;i<4;i++)post(x,y+.007+i*.008,z,r*(.71+.095*i),.008,i===3?0xeee7c6:0x65978b)
 post(x,y+.038,z,r*.88,.002,0xaca16d)
}
function table(x,y,z){
 const [w,h,d]=size.board
 box(x,y+h-.008,z,w,.016,d,wood)
 for(let s of [-1,1])for(let j of [-1,1])box(x+s*w*.435,y+(h-.012)*.5,z+j*d*.4,.023,h-.012,.023,0x573426)
 shadow(x,y,z,w*1.43,d*1.69)
}
function paw(x,y,z){
 const c=0x22363a
 ball(x,y,z,.011,.0009,.009,c)
 for(let i=0;i<4;i++){
  const a=(i-1.5)*.74
  ball(x+.014*sin(a),y,z+.016*cos(a),.004,.0009,.0052,c,a)
 }
}
// A low run from the elm to the deep wooden eave. The resting place is just
// wide enough for three cats, with a free edge for their tails.
function awning(){
 const y=F+.955
 const oak=0x64412b
 for(let j=0;j<12;j++)box(-1.36,y-.022,-2.96+.16*j,.87,.044,.156,wood)
 for(const z of [-2.89,-1.26]){
  post(-1.06,F,z,.032,.92,wood)
  box(-1.4,y-.071,z,.98,.062,.05,oak)
 }
 for(const [z,coat] of [[-2.57,'socks'],[-2.12,'ginger'],[-1.69,'patches']]){
  catModel(scene,animals,{x:-1.065,y,z,size:.91,coat,pose:'loaf',yaw:Math.PI,look:z< -2.3?-1.5:1.24,overhang:true,seed:z})
 }
}
// 这家铺子开得早，案边先围了一圈小猫。檐边三条尾巴垂在灶后。
function market(){
 const y=F+.03
 const fish=(x,h,z,c,a)=>local(x,h,z,a,()=>{
  ball(0,0,0,.065,.014,.029,c)
  for(const t of [-1,1])ball(-.072,0,.011*t,.026,.006,.01,c,-t*.62)
  for(const u of [-.022,0,.022])box(u,.013,0,.004,.003,.034,0x754226,-.46)
  ball(.041,.011,.005,.005,.005,.005,ink)
 })
 local(-.518,y,-2.24,PI/2,()=>{
  // 砌矮灶，陶盘搁在旁边的短木架上。
  box(0,.07,0,.537,.14,.281,0x50453c)
  for(let j=-3;j<=3;j++){
   box(.07*j,.145,0,.07,.018,.253,j%2?0x992d15:0xd25e28)
   box(.07*j,.161,0,.02,.015,.308,0x352421)
  }
  for(let s of [-1,1])box(s*.272,.15,0,.036,.091,.302,0x917665)
  for(let i=-1;i<=1;i++)fish(.154*i,.187,.012,0xf6b962,i*.17+.89)
  for(let s of [-1,1]){
   table(s*.515,0,0)
   for(let j=0;j<3;j++)post(.504*s,.13+.008*j,0,.1+j*.007,.01,0x95aea0)
   if(s>0)fish(.51,.166,0,0xdc8f43,.04)
   else for(let j=-1;j<=1;j++)fish(-.51,.176,j*.045,0x9aa6ab,0)
  }
 })
 for(const [x,z,a,c,p,s] of [[-.882,-2.202,1.27,ivory,'sit'],[-.036,-2.4,-1.14,honey,'sit'],
  [.094,-1.946,-1.73,silver,'sit',.72],[.393,-2.29,-1.8,ink,'loaf'],[-.085,-1.39,.65,ivory,'stand',.8],
  [-.245,-3.27,.52,honey,'loaf'],[.62,-1.36,-.8,silver,'sit']])cat(x,y,z,a,c,p,s)
 // 葛布挑到檐外，长短各异，留一条路通往后院。
 for(const [x,z,side] of [[3.37,-3.76,1],[-1.33,3.61,-1]]){
  const h=F+1.04
  beam([x,F,z],[x,h,z],.043,wood)
  beam([x,h-.04,z],[x+side*1.95,h+.23,z],.034,wood)
  for(let i=0;i<4;i++){
   const c=[0xaab9ad,0xf7e6b4,0x528184,0xddbb88][i],d=.46+.083*sin(i*1.78)
   box(x+side*(.296+i*.396),h+.105*i-d*.5,z,.34,d,.015,c,.012,.07,side*.119)
  }
 }
}
// 邻居从廊下就能串门。走到尽头，低廊散开，几家都能走到水边。
function verandas(){
 for(const [a,b] of [[-7.16,-3.35],[-.55,3.3],[4.48,7.14]]){
  const y=F+.127
  for(let j=0;j<Math.ceil((b-a)/.09);j++)box(-11.32,y-.018,a+j*.09,.973,.036,.087,tint(wood,.85,1.25))
  for(const z of [a+.1,b-.13]){
   for(const x of [-11.68,-10.94])post(x,F-.53,z,.032,1.43,wood)
   box(-11.32,y+.691,z,1.086,.039,.066,wood)
  }
  const m=(a+b)*.5
  box(-11.23,y+.839,m,1.37,.051,b-a+.07,0x424444,0,0,.16)
  box(-11.91,y+.747,m,.069,.083,b-a+.091,wood)
  for(let j=0;j<3;j++)box(-11.86-j*.1,y-.034*(j+1),a===-.55?1.973:m,.103,.073,.526,stone)
 }
 for(const [x,z,c,p] of [[-11.46,-4.21,honey,'loaf'],[-11.55,1.29,ink,'nap'],[-11.53,5.75,silver,'sit']])cat(x,F+.128,z,-1.24,c,p)
 for(const [x,z,c] of [[-14.22,-2.61,ivory],[-14.02,-2.32,honey],[-13.3,4.6,ink]])cat(x,ground(x,z)+.018,z,-1.5,c,'loaf')
 for(let i=0;i<780;i++){
  const x=rand(-19,-13.46),z=rand(-10,10),y=ground(x,z)
  if(y<.04||abs(z-2)<1.05||cos(z*1.9+x*.56)+sin(z*.62-x*1.84)<.17)continue
  const h=rand(.072,.168)
  put('tuft',x,y+h*.44,z,.26,h,1,pick([0xada651,0x9f9f45,0x828e3b]),rand(0,PI))
  if(i%8===0)ball(x,y+h*.84,z,.02,.014,.019,ivory)
 }
}
function garden(){
 awning()
 // Calibrate an open and a sleeping stance beside the old elm.
 const y=F+.003
 cat(.31,y,.43,.37,honey,'nap')
 cat(.154,y,.676,1.17,silver,'sit',size.kitten)
 for(let j=0;j<64;j++){
  const a=rand(0,2*PI),r=rand(.42,.76),xx=-.15+r*cos(a),z=r*sin(a)
  if(z>0&&xx>-.14)continue
  put('tuft',xx,y+.039,z,.12,.083,1,pick([0x9fa93b,0x688849]),a)
 }
 for(let k=0;k<8;k++)put('pebble',-.7+.021*k,y+.024,-.56+.15*k,.147,.084,.099,tint(stone,.64,1.31),k)
 for(const [x,z,a,coat,p] of [[1.85,-2.93,1.3,silver,'stand'],[2.78,-2.56,-.6,ivory,'sit'],[3.21,-1.5,-1.42,honey,'stand'],[.14,4,.4,ivory,'loaf'],[1.18,6,1.1,ink,'stand'],[1.8,-6.25,.36,ink,'sit'],[1.92,2.24,2,silver,'stand'],[3.87,4.9,0,honey,'sit']])cat(x,F+.036,z,a,coat,p)
 // Small stalls and the route from the street into the court.
 for(const [x,z,a] of [[3.78,-1.8,-PI/2],[3.59,-5.4,-PI/2],[-.8,-4,PI/2],[4.99,2.28,-PI/2],[.91,5,PI/2]]){
  local(x,F+.018,z,a,()=>{
   for(let i=-1;i<=1;i++){
    table(i*.429,0,0)
    for(let k=0;k<3;k++){
     const q=i*.429+(k-1)*.12
     if(i===0)bowl(q,.13,0)
     else if(i===1)put('ball',q,.157,0,.036,.035,.071,0xb18b57)
     else box(q,.147,0,.081,.034,.13,0x474543)
    }
   }
  })
 }
 // West veranda extends beyond the footings to catch the low sun.
 const deck=F+.128
 for(let i=0;i<34;i++)box(-11.53,deck-.019,-3.36+i*.085,1.35,.038,.082,tint(wood,.72,1.3))
 for(let j=0;j<5;j++)box(-12.03,F-.21,-3.31+j*.696,.079,.64,.088,wood)
 for(const s of [-1,1])post(-11.966,deck,-1.94+s*1.16,.034,.899,wood)
 table(-11.65,deck,-1.79)
 const top=deck+size.board[1]
 bowl(-11.548,top,-1.78)
 put('post',-11.75,top+.012,-1.805,.082,.024,.068,0x637578)
 paw(-11.753,top+.0245,-1.793)
 cat(-11.53,deck,-2.063,-.43,ivory,'sit',size.kitten)
 cat(-11.68,deck,-2.42,-1,silver,'loaf')
 for(let i=0;i<6;i++)put('pebble',-11.85,deck+.013,-1.21+i*.078,.051,.015,.039,pick([0x383538,0x57666d,0x687577]),i)
 // The well has a raised curb and a fitted wooden cover.
 const x=10.08,z=1.524
 post(x,F,z,.327,.32,stone)
 for(let i=0;i<14;i++){
  const a=i*PI/7
  box(x+.314*sin(a),F+.29,z+.314*cos(a),.142,.13,.085,tint(stone,.7,1.19),a)
 }
 post(x,F+.323,z,.274,.022,wood)
 for(let i=-1;i<=1;i+=2)post(x+i*.393,F,z,.031,1.07,wood)
 box(x,F+.953,z,.98,.065,.06,wood)
 put('post',x,F+.781,z,.069,.53,.069,0x9e663c,0,0,PI/2)
 post(x,F+.36,z,.006,.42,0xd6bb83)
 cat(9.73,F,1.99,-.47,honey,'loaf')
 leaves(x,F,z,88,1.51)
 for(let i=0;i<28;i++)box(10+i%2*.427,F+.002,2.07+Math.floor(i/2)*.225,.412,.014,.21,tint(0x988e78,.93,1.1))
 // Unbleached and blue-grey plant cloth. A bowed lower edge leaves a view under it.
 for(let j=0;j<2;j++){
  const z=-5.64-j*.92,h=F+.89
  for(const x of [8.37,11.68])post(x,F,z,.022,1,wood)
  box(10,h,z,3.42,.031,.031,wood)
  for(let i=0;i<4;i++){
   const x=8.886+i*.74,c=pick([ivory,0xe4d3ad,0xcdc8a2,0x879f9d])
   for(let k=0;k<14;k++){
    const t=k/13
    const w=.05,b=.63+.012*sin(t*5+j)+.062*cos(i)-.035*cos(t*4)
    box(x+k*w-.327,h-b/2,z+.016*sin(k*1.49),w+.009,b,.018,c,cos(k*1.49)*.35,.073*sin(i))
   }
  }
 }
 cat(9.84,F,-5.541,.55,silver,'nap')
 cat(10.28,F,-5.65,1.1,honey,'loaf',size.kitten)
 leaves(10.2,F,-5.21,116,1.67)
}
function pavilion(){
 const x=42,z=0,y=ground(x,z)+.25
 local(x,y,z,.1,()=>{
  box(0,-.31,0,2.61,.62,2.26,stone)
  for(let j=0;j<7;j++)box(0,-j*.035-.021,1.157+j*.104,1.08,.042,.105,stone)
  for(const a of [-1,1])for(const b of [-1,1])post(a*1.075,0,b*.868,.055,1.16,wood)
  roof(3.04,2.76,1.18,.654)
  for(let i=0;i<4;i++)put('pebble',.746,0,-.59+i*.35,.213,.134,.221,tint(stone,.74,1.4))
 })
 cat(x-.21,y,z+.31,.81,ivory,'sit')
}
function boat(x,z,yaw,dim,canopy){
 const [l,w,h,d]=dim
 local(x,0,z,yaw,()=>{
  const c=0x784127
  const rim=t=>[l*.5*t,h-d+.081*t**4,w*.5*(1-.655*t**4)]
  for(let j=0;j<36;j++){
   const [a,b,r]=rim(j/18-1),[u,v,q]=rim((j+1)/18-1)
   box((u+a)/2,(b+v)/2-.068,0,l/36+.001,.036,2*min(r,q)-.04,0x945e37)
   for(const s of [-1,1]){
    const p0=[a,b,s*(r-.022)],p1=[u,v,s*(q-.022)]
    if(canopy&&s<0&&a>=.299&&u<=1.001)continue // 靠岸侧低舷登船口
    beam(p0,p1,.062,0xb67947,.032)
    p0[1]-=h/2;p1[1]-=h/2
    beam(p0,p1,.047,c,h)
   }
  }
  for(const s of [-1,1]){
   const [u,v,q]=rim(s)
   box(u-s*.02,v-h/2,0,.04,h,2*q,c)
  }
  if(canopy){
   box(-.09,h-d-.029,0,.162,.042,w*.95,0x93542e)
   for(const s of [-1,1]){
    if(s<0)continue // 靠岸侧收桨
    beam([-.63,.23,s*.32],[1.19,.268,s*.398],.019,wood,.019,true)
    box(1.112,.262,s*.397,.306,.026,.077,wood)
   }
  }else box(.37,h-d-.029,0,.136,.042,w*.85,0x93542e)
  if(canopy){
   for(let i=0;i<=20;i++){
    const a=(i-10)*PI/20
    box(-.28,h-d+.193+.53*cos(a),.536*sin(a),1.56,.04,.095,tint(0xa88151,.7,1.12),0,-a)
    for(const q of [-1,1])box(-.28+q*.675,h-d+.199+.556*cos(a),.55*sin(a),.047,.026,.09,wood,0,-a)
   }
   for(let k of [-1,1])for(let j of [-1,1])post(-.28+j*.66,h-d-.08,k*.497,.025,.33,wood)
  }else{
   post(-.323,.1,0,.02,1.6,wood)
   for(let j=0;j<6;j++){
    box(.1,.47+.19*j,-.124,.86,.192,.025,0xefd8ab,.29)
    box(.1,.376+.19*j,-.124,.878,.013,.034,wood,.29)
   }
  }
 })
}
function docks(){
 // Thirteen bored stones face the river. The centre remains clear for the ferry.
 // A few worn stones mark the top of the path across the plain.
 const [u,v]=ridge
 put('pebble',u,ground(u,v)+.137,v,1.13,.393,.874,stone,.34)
 put('pebble',u-.72,ground(u-.72,v+.61)-.023,v+.61,.46,.244,.49,stone,.37)
 box(4,.026,pier-.49,5.7,.768,1.84,0x88796b)
 for(let j=0;j<12;j++)box(4,.417,pier-1.22+.14*j,5.74,.028,.133,tint(0xa5957a,.82,1.16))
 for(let j=0;j<13;j++){
  const x=1.46+j*.414+(j>7?.38:0),z=pier+.168
  local(x,.43,z,0,()=>{
   const color=tint(0x71675c,.82,1.31)
   box(0,.042,0,.218,.085,.18,color)
   for(let i=0;i<16;i++){
    const a=i*PI/8
    box(.076*cos(a),.143+.076*sin(a),0,.054,.039,.124,color,0,0,a)
   }
   shadow(0,0,0,.356,.326)
  })
 }
 boat(4.12,pier+1.29,0,size.ferry,true)
 line([[2.702,.48,pier+1.32],[2.70,.45,pier+.601],[2.702,.57,pier+.16],[2.75,.49,pier+.04]],.011,0xd6b685)
 // 短接板的两端搭在平埠和舱板上，靠岸端下设垫木
 const rise=.431-.222,run=.78,tilt=Math.atan2(rise,run)
 box(4.77,.431+rise*.04/run/2,pier+.385,size.boardWidth,.04*rise/run,.07,wood)
 box(4.77,.431-rise/2+.02/Math.cos(tilt),pier+.42+run/2,size.boardWidth,.04,Math.hypot(run,rise)+.08,wood,0,tilt)
 for(const [x,d,a,c,p,s] of [[2.87,-.14,1.12,ink,'sit'],[3.31,.18,1.37,honey,'loaf'],
     [3.63,-.12,.48,ivory,'sit'],[4.32,.119,1.25,silver,'loaf'],[4.72,.235,2.19,honey,'sit',.74]]){
  const passenger=cat(x,.22+.081*((x-4.12)/1.8)**4,pier+1.29+d,a,c,p,s)
  if(s===.74)passenger.habit='aboard'
 }
 for(let j=0;j<16;j++)box(5.13+j*.027,.231+j*.0013,pier+1.29,.026,.013,.396,j%4?0xd9b674:0x996947)
 for(const [x,d] of [[10,3.9],[-2.5,4.6],[-27,13],[-4,25],[47,19],[22,12],[-48,7],[-61,9],[66,42]])boat(x,shore(x)+d,x*.175,size.skiff,false)
 cat(5.655,.435,pier-.479,-.53,ivory,'sit').habit='ashore'
 cat(3.724,.435,pier-.29,1.34,honey,'loaf')
 for(let j=0;j<4;j++)local(1.56+.24*j,.438,pier-1.16,0,()=>{box(0,.11,0,.213,.22,.21,wood);box(0,.179,0,.22,.024,.221,0xdab278)})
}
function shoreLife(){
 const [d,h]=size.step
 for(let j=0;j<stairN;j++){
  const x=stairTop-(j+.5)*d,y=F-(j+1)*h
  for(const sign of [-1,1])box(x,y-.08,2+.249*sign,d-.002,.16,.493,tint(stone,.77,1.25))
  seasonal(4,()=>{
   for(let k=0;k<4;k++)put('pebble',x+rand(-.035,.035),y+.005,2+pick([-1,1])*rand(.12,.47),.016,.004,.034,pick([0xe4a137,0xb76725,0xffca5c]),k)
  })
 }
 box(-12.426,F-.089,2,.567,.178,1.016,stone)
 cat(-15.05,F-23*h,1.755,-1.43,ivory,'sit',size.kitten)
 for(let i=0;i<6;i++){
  const x=-20.35-i*.601,z=1.98-1.67*sin(i*3.6)
  local(x,0,z,i*.81,()=>{
   for(let s of [-1,1])post(s*.051,-.36,0,.008,.61,0x483626)
   ball(0,.241,0,.099,.103,.17,ivory)
   line([[0,.263,.08],[0,.331,.16],[0,.444,.121],[0,.528,.173]],.027,ivory)
   ball(0,.523,.186,.042,.045,.065,ivory)
   beam([0,.523,.208],[0,.517,.364],.018,0xf1a331)
  })
 }
 for(let j=0;j<29;j++){
  const x=-14+rand(-9,9),z=rand(-18,-6),h=9+.206*x-.35*z+rand(-1.4,1.4)
  local(x,h,z,rand(-.4,.4),()=>{
   const w=rand(.27,.56),q=rand(-.35,.43)
   for(let s of [-1,1]){
    beam([0,0,0],[w*s*.56,.084,-.016],.032,ivory,.075)
    beam([w*s*.56,.084,-.016],[s*w,q,-.122],.025,ivory,.049)
   }
   ball(0,0,0,.04,.034,.14,ivory)
  })
 }
}
// 城东长街。门口留出一条通路，两只半大猫占了日光里的一块砖。
function eastStreet(){
 const flags=[]
 for(let i=0;i<71;i++){
  const z=-134-.417*i
  const x=385.47+.104*Math.sin((z+139)*-.085)
  for(let j=-4;j<=4;j++){
   const a=x+j*.467
   box(a,ground(a,z)+.041,z,.459,.033,.409,tint(0xbfae91,.87,1.11))
  }
  flags.push([x,z])
 }
 for(const [i,offset,coat,pose,yaw,scale=1] of [
  [11,-.56,'peach','sit',-.05,.74],[12,-.94,'socks','stand',1.2,.7],
  [16,1.63,'snow','loaf',-.9],[20,1.57,'grey','sleep',.97],
  [24,-1.3,'tortie','stand',1.4],[30,-.5,'saddle','sit',1.32]]){
  const [u,z]=flags[i],x=u+offset,look=pose==='stand'?1.42:.46
  catModel(scene,animals,{x,y:ground(x,z)+.058,z,coat,pose,size:scale,yaw:yaw-look,look,seed:i})
 }
}
export function life(){garden();pavilion();docks();shoreLife();eastStreet();market();verandas();porches(animals);setPassing(animals)}
