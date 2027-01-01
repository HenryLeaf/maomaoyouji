// 街尾两户及廊上那家。门、窗口与近景止步位置由同一组墙段给出。
import {Group} from 'three'
import {box,part,post,lantern,local,group,world,dark,wood,cream,slate,leaf,beam} from './model.js'
import {platform} from './walking.js'
import {cat} from './cats.js'
import {fittings} from './fittings.js'
const {sin,cos,PI,abs}=Math
const plank=(...p)=>part('board',...p)
const teal=0x276964,sun=0xe5a344
const stalls=[]
export const rooms=[]
export const openHouse=site=>site.n&&(abs(site.x+279)<.6||abs(site.x+397)<1&&site.z<834)
const fences=[]
export function stopAt(x,z,w,d,base,top,margin=.23){
  fences.push({x,z,w:w/2+margin,d:d/2+margin,base,top})
}
export function hitRoom(old,x,y,z){
  return fences.some(f=>y>f.base&&y<f.top&&abs(x-f.x)<f.w&&abs(z-f.z)<f.d&&
    (old.y<=f.base||old.y>=f.top||abs(old.x-f.x)>=f.w||abs(old.z-f.z)>=f.d))
}
function bed(u,v,tint){
  // 枕下可卷的席子。床前的空档留给尾巴。
  plank(u,.053,v,.71,.105,.46,wood)
  for(let j=-9;j<=9;j++)box(u+.035*j,.111,v,.033,.021,.41,j%4?tint:cream)
  for(let j=0;j<5;j++)part('post',u-.256,.155,v-.15+.074*j,.05,.076,.05,j%2?tint:cream,0,PI/2)
  for(const k of [-1,1])plank(u+.334*k,.066,v,.028,.132,.47,dark)
}
function rail(x,h,z,w){
  for(let j=0;j<7;j++)plank(x+w*(j/7-.42),h,z,.026,.34,.04,dark)
  plank(x,h,z,w,.029,.044,wood)
}
function pots(x,h,z,tint){
  post(x,h,z,.082,.104,tint)
  post(x,h+.1,z,.061,.032,tint)
  for(let j=0;j<7;j++)part('crown',x+.06*sin(3*j),h+.15+.036*sin(j),z+.058*cos(j),.051,.084,.042,leaf[j%4],j,.46)
}
export function roomShell(s,tint){
  const {x,z,angle,w}=s,sign=angle?-1:1
  const workshop=x< -330,half=w*.5,door=sign===1?-.68:.69,col=workshop?0x9a4129:angle?0x2d5272:teal
  rooms.push({x,z,w,door:x+door*sign,front:z+2.5*sign})
  const wall=(u,v,width,depth)=>{
    box(u,.96,v,width,1.92,depth,tint)
    for(let j=0;j<3;j++)plank(u,.041+j*.084,v,width+.013,.081,depth+.02,j===0?dark:wood)
    stopAt(x+u*sign,z+v*sign,width,depth,3.9,6.12)
  }
  // 一个直通铺面，一个从树院的侧廊进。后窗留下江面。
  const gap=workshop?.59:.694
  for(const k of [-1,1]){
    const end=door+k*gap
    if(!angle&&!workshop&&k===-1){
      // 货台后留低窗。能从门外看到第一只筐停进最里侧，窗台仍然止步。
      const left=end-1.477,mid=(left+end)/2
      wall((left-half)/2,2.473,half+left,.084)
      plank(mid,.054,2.473,1.477,.108,.112,wood)
      plank(mid,.108,2.49,1.534,.031,.213,wood)
      box(mid,1.445,2.473,1.477,.948,.084,tint)
      plank(mid,.977,2.473,1.549,.074,.158,teal)
      plank(left,.502,2.473,.075,1.005,.166,wood)
      stopAt(x+mid,z+2.473,1.477,.112,3.9,6.12)
    }else wall((half*k+end)/2,2.473,abs(half*k-end),.084)
    wall(k*(half+.59)/2,-2.461,half-.59,.1)
    if(!angle&&!workshop&&k===-1){
      // 货窗和正门共用一根过梁，接货的视线下不另立柱。
      const left=end-1.477,right=door+gap
      plank((left+right)/2,1.084,2.525,right-left+.154,.173,.165,dark)
      plank(end,1.589,2.525,.094,.822,.137,dark)
      beam([left,.713,2.522],[left+.398,1.072,2.522],.062,wood)
    }else plank(end,1,2.525,.094,2,.137,dark)
    for(const a of [-1,1])plank(k*(half-.047),.97,a*2.47,.122,1.94,.13,dark)
    const side=x>-300?-1:1
    if(k===sign*side){
      for(const a of [-1,1])wall(k*(half-.055),a*1.52,.1,1.82)
      plank(k*(half-.055),1.49,0,.125,.86,1.22,dark)
      plank(k*(half-.055),1.029,0,.161,.083,1.43,wood)
      for(const a of [-1,1])plank(k*(half-.055),.55,a*.605,.161,1.1,.086,col)
      lantern(k*(half+.12),.85,.768,.116)
      // 对着树院的门前小桥，落到街面，不要求跳过地基。
      const len=(angle?6.74:x>-300?7.58:7.19)-half
      for(let j=0;j<18;j++)plank(k*(half+len*(j+.5)/18),-.037,0,len/18-.004,.075,1.32,j%3?0xad6842:wood)
      for(const edge of [-1,1]){
        const v=edge*.602
        plank(k*(half+len/2),-.128,v,len+.1,.18,.14,dark)
        for(let i=0;i<4;i++){
          const q=k*(half+len*(i+.25)/4)
          post(q,-1.74,v,.079,1.623,dark)
          beam([q,-.71,v],[q-k*.44,-.16,v],.072,wood)
          if(edge<0){
            post(q,0,v,.041,.351,wood)
            if(i===2)lantern(q,.462,v,.092)
          }
        }
        if(edge<0)plank(k*(half+len/2),.333,v,len,.064,.067,wood)
      }
      platform(x+side*(half+len/2),4.1,z,len,1.32)
    }else wall(k*(half-.055),0,.1,4.9)
  }
  if(s.n===1)plank(0,1.732,0,w,.26,5,wood)
  plank(door,1.51,2.47,2*gap+.004,.85,.11,wood)
  box(0,.113,-2.46,1.19,.226,.105,wood)
  box(0,1.32,-2.46,1.19,1.2,.105,tint)
  plank(0,.232,-2.421,1.37,.042,.231,wood)
  plank(0,.731,-2.421,1.37,.062,.215,dark)
  rail(.442,.484,-2.469,.242)
  stopAt(x,z-2.46*sign,1.18,.1,4,6.1)
  for(let j=0;j<24;j++)plank(0,-.022,-2.392+.208*j,w,.044,.206,j%3?0xbc784a:0xa36342)
  platform(x,4.1,z,w,5)
  box(0,1.87,0,w,.09,5,wood)
  for(let j=-2;j<=2;j++)plank(j*1.17,1.76,0,.116,.186,5.69,dark)
  for(let j=0;j<8;j++)plank(door+.133*(j-3.5),.981,2.54,.127,.252,.026,j===1||j===6?sun:col)
  for(let j=0;j<12;j++)plank(door,.006,2.681-.245*j,.72,.012,.24,j%3?0xce9e62:0xcd9155)
  if(workshop){
    // 廊上这户向阳面修晒席。席条斜靠、线团穿在轴上，回来认得这一圈红。
    bed(.528,-1.823,sun)
    for(let j=-2;j<=2;j++){
      const u=-1.327+.159*j
      plank(u,.384,-2.13,.118,.781,.037,j%2?0xe4ad62:0xcb904e,0,-.23,-.054*j)
      plank(u,.134,-2.04,.12,.025,.047,col)
    }
    for(const a of [-1,1])post(1.481+a*.387,0,-.66,.031,.637,dark)
    beam([1.06,.548,-.66],[1.92,.548,-.66],.026,wood)
    for(let j=0;j<4;j++){
      const u=1.208+.183*j
      part('post',u,.548,-.66,.079,.124,.079,[cream,teal,0xd76136,sun][j],0,0,PI/2)
      beam([u,.522,-.584],[u,.131,-.348],.007,cream)
    }
    plank(1.484,.109,-.322,.763,.079,.394,wood)
    lantern(-.921,.602,-1.622,.109)
    // 门上挂一卷没编完的席子，从树院也能辨认。
    for(let a=-4;a<5;a++)part('post',door+1.04,.634+a*.053,2.595,.026,.55,.026,a%2?sun:cream,0,0,PI/2)
    for(const a of [-1,1])plank(door+1.04+a*.211,.632,2.626,.033,.542,.02,col)
  }else if(angle){
    bed(-.203,-2.021,0x416989)
    for(let j=0;j<5;j++)pots(-1.233+.192*j,.008,-1.463,j%2?teal:wood)
    plank(-1.93,.243,.41,.08,.48,.671,wood)
    lantern(-.892,.714,-1.786,.104)
  }else{
  bed(-.256,-2.04,col)
  pots(.594,.012,-2.154,teal)
  pots(door-.77,0,2.79,wood)
  lantern(.892,.723,-1.78,.096)
  lantern(door+.644,.73,2.721,.12)
  for(let j=0;j<4;j++){
    const h=.08+.116*j
    plank(1.676,h,-1.57,1.08,.02,.283,0x9d5835)
    for(let n=0;n<5-j%3;n++){
      const u=1.293+.185*n
      post(u,h+.01,-1.57,.065,.073,(j+n)%2?col:cream)
      post(u,h+.083,-1.57,.069,.009,wood)
    }
  }
  for(const k of [-1,1])plank(1.676+k*.527,.23,-1.57,.037,.46,.289,dark)
  stopAt(x+1.676*sign,z-1.57*sign,1.1,.29,4,4.68)
  // 各户门内的矮案。一家理麻线，另一家摊着新洗的盏。
  }
  const a=door+1.157
  plank(a,fittings.table-.013,.819,.416,.026,.208,wood)
  for(const k of [-1,1])plank(a+.167*k,.05,.819,.043,.104,.188,dark)
  for(let j=-1;j<=1;j++)for(let t=0;t<(angle?2:5);t++){
    part('rim',a+.116*j,.142+t*.011,.819,.046,.047,.046,angle?teal:t%2?sun:cream,0,PI/2)
  }
}
// 每一只筐都从架上经门洞进入屋内，门洞同时只过一只。
export function stock(site,draw){
  const day=new Group(),night=new Group(),loads=[]
  const k=site.angle?-1:1,side=Math.min(2.23,site.w/2-1.62)
  const lane=side+(site.angle?-.69:-.68)-.237
  const open=openHouse(site)
  stalls.push({day,night,site,loads,progress:0,lane})
  if(open){
    // 门边的低滑台，两段横案之间穿过门洞，始终托住筐底。
    const runner=new Group()
    runner.name='basket-runner'
    world.add(runner)
    group(runner,()=>{
      for(const v of [0,-1.68]){
        const from=v===0?.785:-.731,to=lane+.237
        box((from+to)*k/2,.127,v,to-from,.046,.472,0xc58b51)
        for(let j=0;j<2;j++)box((j?to-.041:from+.041)*k,.051,v,.071,.106,.418,dark)
      }
      box(lane*k,.128,-.84,.478,.044,1.209,0x9d5f3a)
      for(const a of [-1,1]){
        box((lane+.222*a)*k,.084,-.84,.042,.058,1.214,wood)
        box((lane+.222*a)*k,.16,-.84,.021,.021,1.103,0xde9c4f)
      }
      for(let j=0;j<11;j++){
        const v=-.315-.105*j
        box(lane*k,.147,v,.4,.007,.034,j%2?0xb78350:0xe9ab68)
      }
      // 檐下牵索从台面转入门内。
      box((lane-.221)*k,.151,-.84,.016,.012,1.682,0xd6ae61)
      for(const j of [0,1,2])post((lane-.221)*k,.007,-.366-.539*j,.019,.117,wood)
      part('rim',.596*k,.171,.259,.054,.058,.055,wood)
      post(.596*k,.006,.253,.021,.166,wood)
      beam([.598*k,.171,.251],[(lane-.219)*k,.163,-.057],.015,cream)
    })
  }
  day.name='market-base'
  world.add(day,night)
  group(day,()=>draw(-1))
  for(let i=0;i<3;i++){
    const bin=new Group()
    bin.name='market-basket'
    world.add(bin)
    loads.push(bin)
    group(bin,()=>draw(i))
  }
  group(night,()=>{
    for(let i=-4;i<=4;i++)plank(i*.18,.17,0,.178,.031,.57,0x985336)
    for(const k of [-1,1])box(k*.43,.195,0,.014,.025,.59,cream)
    if(site.z<834)post(-.45,.185,0,.054,.063,teal)
  })
}
const ramp=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
export const trading=x=>stalls.find(a=>abs(a.site.x-x)<.005)?.progress??0
export const rackEvents=[]
export function trade(light,time,still){
  rackEvents.length=0
  for(const unit of stalls){
    const {night,site,loads,lane}=unit,target=light===2?1:0
    const dt=Math.max(0,time-(unit.last??time)),k=site.angle?-1:1
    unit.last=time
    const prev=unit.progress
    unit.progress=still?target:prev+Math.min(dt/5.2,Math.max(-dt/5.2,target-prev))
    const at=unit.progress
    const u=Math.min(2.23,site.w/2-1.62)
    const open=openHouse(site)
    for(const [j,bin] of loads.entries()){
      const slot=k<0?j:2-j
      const q=at*3.21-slot
      const cross=ramp(q/.304),carry=ramp((q-.305)/.303),settle=ramp((q-.609)/.301)
      const start=k*(j-1)*.48
      if(open){
        // 最右一筐先行，靠墙停在最里。后两筐不必从它上面越过。
        bin.position.set((lane-start)*cross+(-start-lane)*settle,0,-1.68*carry*k)
      }else bin.position.set(0,-.397*carry,0)
      bin.visible=open||carry<.64
      if(open&&!still&&((q>=.304)!==(prev*3.21-slot>=.304))){
        rackEvents.push({x:site.x-u+lane,z:site.z+3.044*k,roll:true})
      }
      if(!still&&((q>=.91)!==(prev*3.21-slot>=.91))){
        rackEvents.push({x:site.x-u-(j-1)*.48*k,z:site.z+(open?1.364:3.044)*k})
      }
    }
    const lid=ramp((at-.911)/.089)
    night.visible=lid>.01
    night.position.y=-.194*(1-lid)
    if(!still&&(at>=.99)!==(prev>=.99))rackEvents.push({x:site.x-u,z:site.z+3.044*k,lid:true})
  }
}
export function lodge(){
  // 旧低窗在局部模型内，以下木作统一转回世界坐标。
  stopAt(68.6,-.10,2.4,.116,3.33,4.89)
  stopAt(68.6,-3.1,2.4,.116,3.33,4.89)
  stopAt(67.575,-1.60,.093,3.05,3.20,4.47,.27)
  stopAt(69.99,-.53,.11,.9,3.3,4.81)
  stopAt(69.99,-2.67,.11,.9,3.3,4.81)
  platform(68.98,3.47,-1.6,2.81,3.13)
  local(68.98,3.47,-1.6,0,()=>{
    bed(.321,-1.114,teal)
    pots(-.833,.004,1.15,0x995331)
    lantern(.817,.558,-.86,.091)
    for(const k of [-1,1]){
      plank(.985,.627,k*1.064,.119,1.254,.87,cream)
      plank(.976,.544,k*.602,.12,1.088,.071,dark)
      for(let j=0;j<3;j++)plank(.451,.066+j*.147,k*1.388,.866,.034,.194,wood)
      for(let n=0;n<4;n++)post(.2+n*.148,.087,k*1.39,.051,.087,n%2?teal:cream)
    }
    for(let j=-11;j<=11;j++)plank(.053*j,.009,.48,.052,.018,.527,j%5?0xd69b56:cream)
    plank(.46,.199,1.351,.06,.39,.15,wood)
    for(const k of [-1,1])plank(.451+k*.399,.205,-1.39,.043,.41,.184,wood)
    for(let j=0;j<6;j++)plank(1.015,.893,.155*j-.389,.15,.366,.143,j%2?teal:0x287e70)
  })
  // 候船猫的同伴从台阶走来。轮流探看水面，渡船靠岸时一起向江边张望。
  for(const [j,z] of [1.022,2.16].entries()){
    const c=cat(67.53,3,z,-1.55,.378,j?1:3)
    c.action=t=>({yaw:.47*sin(t*.71+j*1.27),pitch:.09+.12*sin(t*.53+j)})
  }
  for(let j=0;j<40;j++){
    const x=-386+j*.36,z=818-.14*sin(j*.55)
    part('crown',x,.164+.176*cos(3*j),z,.26,.46,.41,j%4?slate:0x768568)
    for(let k=0;k<4;k++)beam([x,.18,z],[x+.12*sin(k*5),.69+.54*sin(j+3*k),z-.11*k],.021,0x8c995c)
  }
  for(const x of [-385.56,-373.61]){
    post(x,-3,818.411,.072,6.86,dark)
    for(let j=0;j<21;j++)box(x,-2.52+j*.191,818.34,.104,.042,.024,j%5?cream:0xf05126)
  }
  // 同一处岸石，水退后显出湿痕。
  for(let j=0;j<53;j++){
    const z=-11+j*.39
    if(z>0&&z<3)continue
    part('crown',66.97,-.273+.364*sin(j*7),z,.259,.62,.344,j%3?slate:0x747f6c)
  }
}
