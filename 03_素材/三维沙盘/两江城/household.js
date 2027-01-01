import {fittings as fit} from './fittings.js'
// 老树院北屋。正面留出真正贯通的低窗和两向活动的门扇，矮案从屋内铺到檐下。
import {Group,MathUtils} from 'three'
import {world,group,local,box,post,beam,part,lantern,dark,wood,cream,stone,slate,red} from './model.js'
import {cat,stroll} from './cats.js'
import {stopAt} from './lodging.js'
import {span} from './life.js'
import {platform} from './walking.js'

const {PI,cos,sin}=Math
const origin=[187.15,5.84,156.10]
const [x,y,z]=origin
const {cupW,cupH,foot,trayW,trayD,trayH,doorW,doorH,table}=fit
const start=.088+trayD/2,travel=.14
const teal=0x347a72,oak=0xa35732
const plank=(...p)=>part('board',...p)
const tray=new Group(),flap=new Group(),tassel=new Group(),server=new Group()
let guest
function fitting(node,name,u,h,v,build){
  node.position.set(x+u,y+h,z+v)
  node.name=name
  world.add(node)
  group(node,build)
}
function bowl(x,h,z,r,tint,drink){
  const R=cupW/2
  post(x,h,z,foot/2,cupH*.14,tint)
  for(let j=0;j<6;j++)post(x,h+cupH*(.14+j*.123),z,R*(.61+.073*j),cupH*.129,tint)
  part('rim',x,h+cupH*.89,z,R/1.11,cupH*.99,R/1.11,tint,0,PI/2)
  post(x,h+cupH*.89,z,R*.79,.0008,drink)
  part('dot',x-.012,h+cupH*.91,z-.01,.009,.001,.003,0xfff1bf)
}
function serving(u,h,v,color,drink){
  // 素托后耳、浅窝和盏足。每只托只安一个盏。
  plank(u,h+trayH/2,v,trayW,trayH,trayD,0x71402a)
  box(u,h+trayH+fit.ear/2,v-trayD/2+.007,.057,fit.ear,.014,oak)
  part('rim',u,h+trayH,v,.051,.021,.051,wood,0,PI/2)
  bowl(u,h+trayH,v,0,color,drink)
}
function room(){
  const plaster=0xffdfae
  box(0,-.147,-2.52,7.15,.28,5.18,stone)
  for(let j=0;j<32;j++)plank(-3.46+j*.223,.001,-2.44,.22,.028,5.02,j%3?0xa96747:0x8f4e31)
  box(0,1.83,-2.5,7.19,.082,5.09,wood)
  for(let i=-3;i<4;i++)box(i,1.69,-2.52,.135,.23,5.94,dark)
  for(const k of [-1,1]){
    box(k*3.49,.925,-2.51,.17,1.85,4.94,plaster)
    box(k*2.36,.925,-4.94,2.4,1.85,.129,plaster)
    for(let j=0;j<4;j++)box(k*3.36,.95,-.26-1.5*j,.136,1.9,.13,dark)
  }
  // 穿过后窗还能看见背巷。暗架按盏的宽度分层。
  for(const h of [.22,1.591])box(0,h,-4.94,2.4,.55,.14,wood)
  for(let i=-5;i<=5;i++)box(i*.227,.937,-4.94,.041,1.3,.04,dark)
  box(-.76,.79,-1.82,3.31,1.56,.1,dark)
  for(let i=0;i<4;i++){
    const h=.19+i*.394
    plank(-.76,h,-1.62,3.36,.069,.37,oak)
    for(let j=0;j<8;j++){
      if((i+j)%5===1)continue
      const u=j*.395-2.15
      const tint=[0x629392,cream,0x9c4f32,0xeeb95c][(j+2*i)%4]
      post(u,h+.109,-1.58,.107,.15,tint)
      post(u,h+.19,-1.58,.071,.047,tint)
      post(u,h+.224,-1.58,.082,.027,wood)
    }
  }
  for(const u of [-2.34,-1.18,.04,.88])box(u,.77,-1.57,.055,1.55,.36,wood)
  lantern(.88,1.25,-.62,.135)
  lantern(-1.64,1.11,-.31,.121)
  box(0,1.54,0,7.16,.642,.14,plaster)
  box(0,1.241,.044,7.16,.112,.215,dark)
  // 两侧墙裙、窗扇、横梁。开口中央没有碰撞墙。
  for(const [a,b] of [[-3.58,-1.29],[1.04,2.04],[2.84,3.58]]){
    box((a+b)/2,.62,0,b-a,1.24,.155,plaster)
    for(let j=0;j<7;j++)plank((a+b)/2,.054+j*.082,.083,b-a,.08,.045,j%3?0x994e2d:0xa3643c)
    box((a+b)/2,.595,.084,b-a,.059,.089,dark)
  }
  for(const u of [-3.46,-1.29,1.04,2.04,2.84,3.48]){
    box(u,.926,0,.112,1.852,.249,dark)
    box(u,.11,0,.159,.232,.271,stone)
  }
  for(const k of [-1,1])local(k===1?1.04:-1.29,0,.106,k*.48,()=>{
    const u=k*.294
    for(let j=-2;j<=2;j++)plank(u+.108*j,.691,0,.106,.925,.058,0x753c28)
    for(const h of [.29,.96,1.1])box(u,h,.034,.602,.059,.059,oak)
    for(const h of [.29,.96])for(const a of [-1,1])part('dot',u+a*.222,h,.066,.015,.015,.013,0xd0a35e)
  })
  for(let j=0;j<15;j++){
    const u=-1.18+j*.147
    const h=.22+.021*cos(j*3)
    box(u,1.19-h/2,.077,.141,h,.021,teal)
    box(u,1.225-h,.089,.14,.014,.013,0xffcc73)
  }
  // 宽门给整篓货物，最下面一片轻扇独立绕横轴转动。
  for(const k of [-1,1]){
    const w=.40-doorW/2
    plank(2.44+k*(doorW+w)/2,.62,.023,w,1.24,.119,wood)
    for(let i=1;i<4;i++)box(2.44+k*(doorW/2+w*i/4),.596,.084,.006,1.181,.009,dark)
  }
  plank(2.44,(1.24+doorH+.018)/2,.026,doorW,1.24-doorH-.018,.105,oak)
  for(const h of [doorH+.053,1.106])box(2.44,h,.086,.73,.062,.081,dark)
  // 从门背看向窗边，矮架、足迹与灯在行路的一侧。
  for(let i=0;i<4;i++){
    plank(2.88,.101+i*.119,-.96,.54,.021,.251,oak)
    for(let n=0;n<=i%3;n++)bowl(2.74+.14*n,.112+i*.119,-.96,0,cream,teal)
  }
  for(const a of [2.62,3.14])plank(a,.24,-.96,.031,.472,.25,wood)
  for(let i=0;i<9;i++)plank(2.14-i*.255,.019,-.682+.12*sin(i*.7),.25,.006,.4,0xc18f5f)
  lantern(1.23,.73,-.92,.091)
  post(2.008,.015,.26,.072,.216,0x69987c)
  for(let j=0;j<9;j++){
    const a=j*2.37
    part('crown',2.008+.09*sin(a),.264+.047*sin(4*a),.3+.09*cos(a),.059,.093,.084,0x859458,a)
  }
  // 门楣下搁一只旧盏，盏把朝外。
  plank(1.698,.945,.191,.452,.056,.265,wood)
  bowl(1.698,.973,.193,.135,cream,0x814b2e)
  part('rim',1.698,.996,.247,.023,.022,.022,cream,PI/2)
  lantern(2.965,1.019,.29,.124)
  beam([2.96,1.224,.07],[2.96,1.224,.34],.044,dark)
  plank(-.114,(table-.026)/2,0,2.28,table-.026,.82,oak)
  for(let j=0;j<5;j++)plank(-.116,table-.013,.328-j*.164,2.28,.026,.163,[0xc98552,0xb57543,0xc6864f][j%3])
  for(const k of [-1,1]){
    const u=-.184+k*(trayW/2+.008)
    box(u,table+.004,.217,.009,.008,.365,dark)
    box(u-k*.018,table+.008,start+travel+trayD/2+.006,.031,.016,.012,wood)
    serving(-.184+k*.332,table,.246,k===1?teal:cream,0xca803d)
  }
  serving(.522,table,.13,cream,0xe0aa58)
  plank(-.184,.013,.615,.68,.026,.411,wood)
  for(let j=0;j<19;j++)box(-.491+j*.034,.029,.62,.032,.007,.394,0xd8a553)
  platform(x+2.44,y+.018,z-.82,.74,3.8)
}
export const trayTiming={out:1.15,served:2.69,back:12.43,home:14.9,cycle:26}
function servings(t){
  const {out,served,back,home,cycle}=trayTiming
  const beat=t%cycle
  return {beat,slide:span(beat,out,home,served-out,home-back),drink:span(beat,3.3,10.8,1.33,1.67)}
}
export function buildHousehold(){
  local(...origin,0,room)
  stopAt(x+2.88,z-.96,.57,.278,y-.05,y+.714,.36)
  stopAt(x-3.47,z-2.51,.17,5,y-.1,y+1.9)
  stopAt(x+3.47,z-2.51,.17,5,y-.1,y+1.9)
  stopAt(x,z-4.94,7.2,.16,y-.1,y+1.9)
  stopAt(x-.76,z-1.65,3.37,.4,y-.1,y+1.64)
  stopAt(x-.71,z,5.796,.164,y-.1,y+1.35,.186)
  stopAt(x+3.127,z,.835,.164,y-.1,y+1.35,.186)
  fitting(tray,'tea-tray',-.184,table,start,()=>serving(0,0,0,cream,0xe7b96b))
  // 从室内送到檐下，客猫低头。收回时换下一轮。
  fitting(server,'window-seat',-.22,table,-.035,()=>{
    const inside=cat(0,0,0,0,.399,3)
    inside.action=time=>{
      const {beat,slide}=servings(time)
      const grip=span(beat,.64,3.61,.5,.9)+span(beat,11.36,15.4,1,.47)
      const answer=span(beat,4.44,8.86,.887,1.157)
      return {shut:span(beat,5.284,6.41,.334,.457),yaw:.1*cos(time)+.086*answer+.91*span(beat,10.35,14.2,.84,1.39)-.41*span(beat,23.3,26,.83,.5),pitch:.33*grip+.291*answer,reach:.12*grip+.032*answer,grip,
        paw:grip*(.051+.299*slide),lift:-.067*grip}
    }
  })
  const seat=new Group()
  let outside
  fitting(seat,'tea-guest',-.184,.033,.506,()=>{outside=cat(0,0,0,PI,.391,0)})
  // 喝完让开席子，三花目送它去檐柱拐角，回头才把空托勾回。
  const walk=stroll(y+.012,[[x-.184,z+.506],[x+.31,z+.692],[x+.74,z+1.121],
    [x+.36,z+1.447],[x-.242,z+1.24],[x-.36,z+.784]],0,.391,.38,{
      name:'leaving-tea',scarf:outside.scarf,motion(t){
        const beat=t%26
        seat.visible=beat<10.9||beat>=25.91
        return {travel:MathUtils.smoothstep(beat,10.9,14.21)*.526+MathUtils.smoothstep(beat,22.51,25.91)*.474,stride:span(beat,10.9,14.21,.86)+span(beat,22.51,25.91,.86),visible:!seat.visible}
      }
    })
  walk.body.visible=false
  outside.action=time=>{
    const {beat,drink}=servings(time)
    const sniff=span(beat,2.51,4.95,.68,1.6)
    return {pitch:.34*sniff+drink*(.69+.066*sin(time*15)),reach:.267*drink,
      lift:-.077*sniff-.038*drink,shut:drink*.69,yaw:.18*sin(time*.7)*(1-drink)}
  }
  fitting(flap,'swing-door',2.44,doorH+.018,0,()=>{
    const w=doorW-.003,h=doorH-.006
    for(let i=-2;i<=2;i++)plank(i*w/5,-h/2,0,w/5-.001,h,.009,i%2?0xa9653f:0xaf7142)
    for(const a of [-1,1]){
      for(const v of [-h+.025,-.023])box(0,v,a*.005,w,.018,.005,wood)
      part('dot',0,-.181,a*.006,.026,.022,.004,cream)
      for(let m=-1;m<=1;m++)part('dot',m*.024,-.147+.01*(1-Math.abs(m)),a*.006,.009,.011,.004,cream)
    }
  })
  fitting(tassel,'lintel-bell',2.789,.79,.177,()=>{
    post(0,-.146,0,.006,.148,red)
    part('ball',0,-.166,0,.038,.041,.038,0xe2af4c)
    part('tip',0,-.251,0,.029,.13,.029,red)
  })
  const gate=x+2.44
  guest=stroll(y+.016,[[gate,z-.82],[gate,z-.35],[gate,z+.33],[gate,z+.54],[gate,z+1.04],[gate+.39,z+1.27],
    [gate+.75,z+1.05],[gate+.6,z+.71],[gate,z+.58],[gate,z+.32],[gate,z-.381],[gate,z-1.27],
    [gate-.52,z-1.68],[gate-.77,z-1.39],[gate-.52,z-.98]],6,.261,.388,{pauseAt:10})
  updateHousehold(0)
}
export function updateHousehold(time){
  if(!guest)return
  const {slide,beat}=servings(time)
  const lean=span(beat,1.15,3.61,1.54,.9)+span(beat,11.36,14.9,1.07,2.47)
  tray.position.z=z+start+travel*slide
  server.position.z=z-.035+.059*lean
  const d=guest.body.position.z-z,dir=Math.cos(guest.body.rotation.y)>0?1:-1
  const u=dir*d
  const open=span(u,-.39,.59,.203,.245)
  flap.rotation.x=-dir*1.525*open
  tassel.rotation.z=.58*open*sin(16*time)
}
