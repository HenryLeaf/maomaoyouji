// 街市有两层路。下层摆货，上层窄到只容猫回身，顺着窗沿、廊顶接过去。
import {PI,sin,cos,ground,floor as F} from './atlas.js'
import {box,beam,post,ball,put,local,detail,rand,rnd,pick,tint,reseed,scene} from './parts.js'
import {shopfronts,lantern,roof} from './town.js'
import {catModel} from './cats.js'

const oak=0x65412c, dark=0x422e25, rim=0x99623d, tile=0x343e45, stone=0x968975
const bolts=[0x486565,0xb47945,0xe7cea1,0x829995,0xd2ba95,0x92492d,0xf5e1b7]
function rail(w,y,z,col=oak){
 box(0,y+.204,z,w,.032,.04,col)
 box(0,y+.037,z,w,.026,.031,col)
 const count=Math.ceil(w/.17)
 for(let i=0;i<=count;i++)box((i/count-.5)*w,y+.103,z,.023,.202,.026,col)
}
// 中间抬高的窗格，檐下留着木头的本色。
function lattice(w,h,y,z,n){
 box(0,y,z,w+.095,h+.074,.039,dark)
 put('light',0,y,z+.02,w,h,.018,0xf2c887)
 for(let i=0;i<=n;i++){
  const u=(i/n-.5)*w,l=.13*h*(1+cos(u*2*PI/w))
  box(u,y,z+.042,.015,h+.044,.023,oak)
  if(i<n)box(u+w/n/2,y+h*.21-l*.64,z+.043,w/n,.018,.024,oak)
 }
 for(const s of [-1,1])box(0,y+s*h*.5,z+.043,w+.061,.039,.067,oak)
}
function screen(x,y,z,w,h,c){
 const count=Math.ceil(w/.039)
 for(let i=0;i<count;i++){
  const u=(i+.5)/count,b=h+.019*sin(u*7)+.006*sin(u*21)
  const v=z+.021*sin(u*12)
  box(x+(u-.5)*w,y-b*.5,v,w/count+.004,b,.012,tint(c,.88,1.07),.066*cos(u*12))
  box(x+(u-.5)*w,y-b+.043,v+.008,w/count+.004,.013,.007,0xf7dba1)
 }
}
function brackets(x,y,z){
 box(x,y,z,.072,.072,.38,oak)
 box(x,y-.066,z-.029,.164,.063,.182,rim)
 beam([x,y-.26,z-.126],[x,y-.012,z+.14],.047,oak)
}
function veranda(w,h,seed){
 const d=.386
 box(0,h-.069,d*.5,w,.077,d,dark)
 for(let j=0;j<6;j++)box(0,h-.016,(j+.5)*d/6,w,.032,.061,tint(rim,.73,1.11))
 for(const s of [-1,1]){
  const x=s*(w*.5-.13)
  box(x,h+.431,.306,.051,.865,.059,oak)
  brackets(x,h+.757,.422)
  if(seed%3!==0)local(s*w*.334,h,d,0,()=>rail(w*.32,0,0))
 }
 box(0,h+.81,.327,w+.07,.049,.708,tile,0,.147)
 box(0,h+.746,.655,w+.095,.05,.067,oak)
 for(let j=-1;j<=1;j++)local(j*w*.31,0,0,0,()=>lattice(w*.258,.416,h+.398,.088,6))
 if(seed%4===0)screen(-w*.267,h+.731,.49,w*.39,.41,0xb08f57)
}
function livedIn(){
 for(const [i,p] of shopfronts.entries()){
  const {x,y,z,ang,w,d,h,shop,n,through}=p
  if(through)continue
  local(x,y,z,ang,()=>{
   const f=d/2+.043
   // 墙脚的旧石条、接过的瓦和雨水留下的深色。每家修补的地方不同。
   detail(()=>{
    const k=Math.ceil(w/.412)
    for(let j=0;j<k;j++){
     const u=w*((j+.5)/k-.5)
     if(Math.abs(u)>.37)box(u,.049,f,w/k-.012,rand(.079,.136),.058,tint(stone,.57,1.14))
    }
    for(const s of [-1,1]){
     box(s*w*.5,h-.126,0,.071,.034,d+.072,oak)
     for(const k of [-1,1])brackets(s*w*.438,h-.143,k*d*.49)
     // 两条贴山墙的跳板，接到上层窗台。
     if(n>1&&i%3===1)for(let j=0;j<3;j++){
      const Y=.252+.246*j,Z=.263*(j-1)
      box(s*(w*.5+.109),Y,Z,.239,.045,.374,tint(oak,.9,1.21))
      beam([s*w*.5,Y-.159,Z],[s*(w*.5+.18),Y-.026,Z],.036,oak)
     }
    }
    if(!shop&&i%3===2)for(let j=-2;j<=2;j++)
     box(w*.31+j*.067,.61,f+.033,.045,.45,.069,0xa18354,0,-.136)
   })
   if(n>1&&(shop||i%3!==1))local(0,0,f,0,()=>veranda(w*.94,.97,i))
   if(shop||i%4===2){
    // 山墙收一个暗色的眼，晨昏时有光透出来。
    for(const s of [-1,1])local(s*w*.5,h,0,s*PI/2,()=>{
     box(0,.199,.055,.379,.29,.04,dark)
     put('light',0,.201,.079,.304,.223,.013,0xeab97f)
     for(let j=-2;j<=2;j++)box(j*.058,.201,.093,.019,.224,.027,oak)
     box(0,.044,.099,.477,.037,.168,oak)
    })
   }
   if(!shop)return
   // 支开的半扇木窗下各留一方矮案。
   for(const s of [-1,1]){
    const u=w*.312*s
    box(u,.568,f+.141,.582,.03,.339,oak,0,.475)
    box(u,.196,f+.156,.63,.046,.335,rim)
    for(const k of [-1,1])box(u+k*.253,.093,f+.246,.04,.19,.04,oak)
    for(let j=-2;j<=2;j++){
     const v=u+.11*j
     if(i%3===1)put('post',v,.234,f+.228,.046,.029,.072,tint(tile,.8,1.65),.18)
     else if(i%3===0)put('post',v,.255,f+.231,.04,.212,.04,pick(bolts),0,PI/2)
     else post(v,.214,f+.23,.047,.06,pick([0x96afa2,0x946045,0xd7ab6e]))
    }
   }
  })
 }
}
// 前店深、后门窄。三道门的门槛都低，正中的门洞和石阶在同一条线上。
function clothHall(){
 for(const {x,y,z,w,d,h} of shopfronts.filter(p=>p.through)){
  const back=x< -8
  local(x,y,z,0,()=>{
   for(const s of [-1,1]){
    const u=s*w/2
    local(u,0,0,s*PI/2,()=>{
     const outer=back&&s===-1
     for(const sign of [-1,1]){
      box(sign*(d*.5-.058),.478,0,.099,.956,.13,oak)
      brackets(sign*d*.387,.85,.077)
     }
     box(0,.876,0,d,.12,.168,oak)
     box(0,.784,0,d,.052,.154,rim)
     if(outer)for(const k of [-1,0,1]){
      const v=k*.91
      for(const t of [-1,1]){
       box(v+t*.34,.383,0,.092,.766,.104,oak)
       box(v+t*.383,.34,.066,.063,.677,.079,rim)
      }
      if(k===1){
       screen(v-.151,.764,.08,.302,.573,0x3f6867)
       screen(v+.151,.764,.08,.302,.59,0xcbba8d)
      }
      for(let j=-2;j<=2;j++)box(v+j*.11,.71,.02,.019,.106,.056,oak)
      box(v,.653,0,.69,.038,.115,oak)
     }
     if(back)veranda(d,.982,6)
     if(!back&&s===1){
      for(const k of [-1,1]){
       screen(k*.573,.798,.167,.442,.396,k===1?0x476f72:0xf1d7a7)
       lantern(k*.831,.59,.155,.069)
      }
      box(0,.838,.36,d+.183,.085,.78,tile,0,.123)
     }
    })
   }
   for(const s of [-1,1]){
    const v=s*(d/2-.229)
    for(let i=0;i<3;i++)box(0,.105+i*.189,v,w-.091,.044,.33,oak)
    for(let j=-6;j<=6;j++){
     const u=j*.155
     for(let i=0;i<2;i++){
      const a=.186+i*.19
      put('post',u,a,v,.062,.269,.062,pick(bolts),0,PI/2)
      post(u,a-.013,v+s*.124,.014,.026,oak)
     }
    }
   }
   for(let j=-4;j<=4;j++)box(j*w/10,.853,0,.049,.13,d,oak)
   for(let j=0;j<12;j++)box(((j+.5)/12-.5)*w,.006,0,w/12-.004,.012,d,tint(rim,.7,1.15))
  })
 }
 for(let i=0;i<7;i++)box(-7.45-i*.149,F+.017,1.964,.141,.036,.941,tint(stone,.82,1.14))
 for(let i=0;i<3;i++)box(-10.76-i*.104,F+.017+.035*i,1.98,.106,.034,.881,stone)
 for(let i=0;i<10;i++)box(-4.43+i*.41,F+.012,1.938,.402,.025,.81,tint(stone,.76,1.17))
 // 老根横在第一扇门外，向旁边绕一下，留着猫能钻过的口子。
 beam([-11.91,F+.1,.946],[-11.42,F+.235,.85],.109,dark,.092,true)
 beam([-11.42,F+.235,.85],[-10.88,F+.137,.935],.071,oak,.063,true)
 for(let j=0;j<7;j++)beam([-11.52,F+.18,.89],[-11.3+rand(-.41,.21),F+.121,rand(.46,1.22)],.028,oak,.021,true)
 // 院心的葛布离地半尺，风能从底下过。
 for(const v of [.66,3.18]){
  beam([-8.51,F+.834,v],[-7.28,F+.82,v],.02,oak)
  for(let j=-1;j<=1;j++)screen(-7.91+j*.349,F+.821,v,.312,.58,pick(bolts))
 }
}
function tradeBay(w,k){
 const deep=2.2,section=k%4
 box(0,-.264,-.194,w,.519,deep+.55,0x8a7d65)
 for(let j=0;j<=14;j++)box(0,-.008,-1.38+.182*j,w,.023,.176,tint(rim,.77,1.09))
 box(0,.508,-1.253,w,1.038,.089,0xd7bd90)
 for(const sign of [-1,1]){
  const X=sign*(w*.5-.103)
  for(const z of [-1.18,.986]){
   box(X,.532,z,.106,1.064,.115,oak)
   brackets(X,.916,z)
  }
  box(X,.184,-.527,.059,.37,1.512,oak)
 }
 box(0,.962,.984,w,.124,.137,dark)
 for(let j=0;j<3;j++){
  local((j-1)*w*.301,0,-1.21,0,()=>lattice(w*.274,.494,.595,0,7))
 }
 if(k%3!==1){
  box(0,1.02,0,w,.091,2.63,dark)
  box(0,1.571,-.437,w-.08,1.143,1.638,k%2?0xd9c09a:0xe7d4b4)
  put('gable',0,2.106,0,w-.109,.855,2.36,0xdbceb5)
  local(0,0,.402,0,()=>veranda(w-.091,1.078,k))
  roof(w+.19,2.967,2.097,.828)
 }else roof(w+.129,2.939,1.083,.761)
 const c=bolts[(k*3+1)%bolts.length]
 for(let j=-4;j<=4;j++){
  const u=j*w/9
  box(u,.853+.042*cos(j*.673),1.322,w/9+.003,.016,.796,c,0,.234)
  box(u,.702+.042*cos(j*.673),1.707,w/9-.006,.123,.019,c)
  box(u,.664+.042*cos(j*.673),1.72,w/9-.006,.012,.012,0xf0daa5)
 }
 for(const s of [-1,1])lantern(s*w*.394,.564,1.547,.077)
 for(let j=-1;j<=1;j++){
  const u=j*w*.296
  if(j===0&&section!==1)continue
  box(u,.166,.936,w*.271,.048,.479,rim)
  for(const a of [-1,1])box(u+.32*a,.081,.936,.05,.165,.381,dark)
  for(let l=-3;l<=3;l++){
   const X=u+l*.107
   if(section===0)put('post',X,.209,1,.053,.036,.091,tint(0x526464,.64,1.38))
   if(section===1){
    post(X,.183,.966,.044,.091,0xceb591)
    post(X,.264,.966,.047,.024,pick([0x346360,0x987252]))
    post(X,.288,.966,.018,.028,0xd4b684)
   }
   if(section===2)for(let i=0;i<3;i++)put('post',X,.242+.095*i,.941,.053,.328,.053,pick(bolts),0,PI/2)
   if(section===3)for(let i=0;i<2;i++){
    const Z=.861+i*.161
    ball(X,.212,Z,.029,.019,.057,0x8ea09f)
    ball(X,.212,Z-.058,.023,.008,.018,0x626d68)
   }
  }
 }
 if(section===2)for(let j=-2;j<=2;j++)screen(j*.438,.934,-.442,.41,.676,pick(bolts))
}
function east(animals){
 const center=385.5
 // 两列长棚逐间落下，横街从中间穿过去。街上方也通行。
 for(const sign of [-1,1])for(const [j,v] of [-133.75,-136.61,-139.47,-144.47,-147.33,-150.19].entries()){
  const u=center+sign*(3.39+(j%2)*.17),y=ground(u,v+1.34)+.031
  local(u,y,v,-sign*PI/2,()=>tradeBay(2.711,j+(sign===1?2:5)))
  for(let l=0;l<3;l++){
   const x=u-sign*(1.412+.105*l)
   box(x,y-.038*l-.043,v,.114,.085,1.13,stone)
  }
  const coat=pick(['ginger','tux','peach','snow','socks','grey','patches'])
  catModel(scene,animals,{x:u-sign*.414,y:y+.005,z:v+.293,coat,pose:'sit',yaw:-sign*1.55-.56,look:.56,seed:v})
  if(j%2===1)catModel(scene,animals,{x:u-sign*1.222,y:y+.006,z:v+.993,coat:'blue',pose:'loaf',yaw:-sign*1.1-.63,look:.63,seed:u})
 }
 const v=-152.88,y=ground(center,v)
 local(center,y,v,0,()=>{
  for(const s of [-1,1]){
   for(const k of [-1,1]){
    const u=2.53*s
    box(u,.614,k*.691,.183,2.064,.18,oak)
    box(u,-.053,k*.691,.289,.559,.289,stone)
    brackets(u,1.463,k*.691)
    beam([u,.919,k*.694],[s*1.663,1.503,k*.694],.105,oak)
   }
   for(let j=0;j<9;j++)box((2.92+j*.104)*s,1.404-j*.106,0,.112,.142,.907,oak)
   for(const x of [-2,-1,0,1,2]){
    box(x,2.117,s*.733,.075,.982,.083,oak)
    brackets(x,2.441,s*.763)
   }
   lantern(s*1.916,1.173,.73,.126)
   local(0,0,.771*s,0,()=>rail(5.638,1.624,0))
  }
  box(0,1.532,0,5.848,.181,1.839,dark)
  box(0,2.558,0,5.892,.133,1.871,oak)
  roof(6.372,2.406,2.654,.82)
 })
 for(const [u,V,c,a,s] of [[1.05,-143.2,'socks',-.74,1],[.52,-143.21,'ginger',1.11,.76],
  [-.85,-146,'snow',-1,1],[1.38,-148,'tux',1,1],[-1.54,-149.4,'honey',-.9,.72],
  [.34,-151.1,'peach',1.73,1],[.73,-149.73,'snow',.21,1],[-1.39,-142,'blue',1.4,1]]){
  const x=center+u,look=s===1?1.42:.46
  catModel(scene,animals,{x,y:ground(x,V)+.058,z:V,coat:c,pose:s===1?'stand':'sit',size:s,yaw:a-look,look,seed:V})
 }
 catModel(scene,animals,{x:center+.4,y:y+1.625,z:v+.46,coat:'patches',pose:'loaf',yaw:-.6,look:.46})
}
export function porches(animals){
 reseed(7518)
 livedIn()
 clothHall()
 east(animals)
 for(const [x,z,c,a,s] of [[-5.67,1.39,'grey',1.26,.76],[-7.88,2.81,'honey',1.11,.75],[-9.927,1.11,'tux',-1.65,1]]){
  catModel(scene,animals,{x,y:F+.034,z,coat:c,pose:'sit',yaw:a-.46,look:.46,size:s,seed:x})
 }
}
