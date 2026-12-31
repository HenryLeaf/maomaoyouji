// 老树院北屋。正面留出真正贯通的低窗和两向活动的门扇，矮案从屋内铺到檐下。
import {Group,MathUtils} from 'three'
import {world,group,local,box,post,beam,part,lantern,dark,wood,cream,stone,slate,red} from './model.js'
import {cat,stroll} from './cats.js'
import {span} from './life.js'
import {platform} from './walking.js'

const {PI,cos,sin}=Math
const origin=[187.15,5.84,156.10]
const [x,y,z]=origin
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
  post(x,h,z,r*.56,r*.16,tint)
  for(let j=0;j<5;j++)post(x,h+r*(.16+j*.103),z,r*(.69+.069*j),r*.111,tint)
  part('rim',x,h+r*.66,z,r*.93,r*.37,r*.93,tint,0,PI/2)
  post(x,h+r*.665,z,r*.83,r*.012,drink)
  part('dot',x-.026,h+r*.679,z-.02,.014,.0018,.005,0xfff1bf)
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
  for(const k of [-1,1])plank(2.44+k*.302,.62,.023,.124,1.24,.119,wood)
  for(let i=0;i<5;i++)plank(2.249+i*.095,.89,.026,.094,.677,.105,oak)
  for(const h of [.57,1.106])box(2.44,h,.086,.632,.066,.081,dark)
  post(2.11,.028,.3,.072,.216,0x69987c)
  for(let j=0;j<9;j++){
    const a=j*2.37
    part('crown',2.11+.09*sin(a),.264+.047*sin(4*a),.3+.09*cos(a),.059,.093,.084,0x859458,a)
  }
  // 门楣下搁一只旧盏，盏把朝外。
  plank(1.698,.945,.191,.452,.056,.265,wood)
  bowl(1.698,.973,.193,.135,cream,0x814b2e)
  part('rim',1.698,1.034,.315,.052,.051,.051,cream,PI/2)
  lantern(2.965,1.019,.29,.124)
  beam([2.96,1.224,.07],[2.96,1.224,.34],.044,dark)
  plank(-.114,.082,0,2.28,.133,1.256,oak)
  for(let j=0;j<5;j++)plank(-.116,.144,.501-j*.25,2.28,.027,.246,[0xc98552,0xb57543,0xc6864f][j%3])
  for(const k of [-1,1]){
    plank(-.12+k*.866,.119,.395,.338,.166,.64,wood)
    plank(-.12+k*.866,.212,.395,.357,.04,.672,0xeaaf65)
    bowl(-.12+k*.866,.234,.466,.124,k===1?0x378988:cream,0x88543c)
  }
  // 下巴离盏面只有一小段，爪下各有实面，盏从不越过台沿。
  plank(-.12,.05,.798,.856,.103,.48,0x98522b)
  for(let j=0;j<19;j++)box(-.48+j*.04,.104,.798,.036,.013,.436,0xd8a553)
  platform(x+2.44,y+.018,z-.82,.74,3.8)
}
function servings(t){
  const beat=t%16
  return {beat,slide:span(beat,1.15,14.9,1.54,2.47),drink:span(beat,3.3,10.8,1.33,1.67)}
}
export function buildHousehold(){
  local(...origin,0,room)
  fitting(tray,'tea-tray',-.13,.158,.225,()=>{
    plank(0,.013,0,.454,.026,.274,0x633825)
    for(const k of [-1,1]){
      box(k*.221,.03,0,.016,.044,.28,wood)
      box(0,.029,k*.13,.447,.031,.014,wood)
      bowl(k*.098,.026,0,.084,k===1?0x438d89:cream,k===1?0xffcd7c:0xe59a56)
    }
  })
  // 从室内送到檐下，客猫低头。收回时换下一轮。
  fitting(server,'window-seat',-.22,.158,-.035,()=>{
    const inside=cat(0,0,0,0,.399,3)
    inside.action=time=>{
      const {beat,slide}=servings(time)
      const grip=span(beat,.64,3.61,.5,.9)+span(beat,11.36,15.4,1,.47)
      return {yaw:.1*cos(time),pitch:.33*grip,reach:.12*grip,grip,
        paw:grip*(.058+.423*slide),lift:-.067*grip}
    }
  })
  const outside=cat(x-.224,y+.111,z+.655,PI,.391,0)
  outside.action=time=>{
    const {beat,drink}=servings(time)
    const sniff=span(beat,2.51,4.95,.68,1.6)
    return {pitch:.34*sniff+drink*(.69+.066*sin(time*15)),reach:.22*drink,
      lift:-.077*sniff-.137*drink,shut:drink*.69,yaw:.18*sin(time*.7)*(1-drink)}
  }
  fitting(flap,'swing-door',2.44,.543,0,()=>{
    for(let i=-2;i<=2;i++)plank(i*.091,-.25,0,.09,.493,.028,i%2?0xa9653f:0xaf7142)
    for(const h of [-.439,-.061])box(0,h,0,.46,.042,.044,wood)
    for(const k of [-1,1])for(const a of [-1,1])part('dot',k*.182,-.44,a*.023,.012,.012,.011,0xe4ab58)
    for(const k of [-1,1]){
      part('dot',0,-.297,k*.016,.062,.049,.005,cream)
      for(let m=-1;m<=1;m++)part('dot',m*.056,-.22+.017*(1-Math.abs(m)),k*.016,.021,.026,.005,cream)
    }
  })
  fitting(tassel,'lintel-bell',2.789,.79,.177,()=>{
    post(0,-.146,0,.006,.148,red)
    part('ball',0,-.166,0,.038,.041,.038,0xe2af4c)
    part('tip',0,-.251,0,.029,.13,.029,red)
  })
  const gate=x+2.44
  guest=stroll(y+.016,[[gate,z-.82],[gate,z+.54],[gate,z+1.04],[gate+.39,z+1.27],
    [gate+.75,z+1.05],[gate+.6,z+.71],[gate+.06,z+.5],[gate,z-.381],[gate,z-1.27],
    [gate-.52,z-1.68],[gate-.77,z-1.39],[gate-.52,z-.98]],6,.31,.388,{pauseAt:10})
  updateHousehold(0)
}
export function updateHousehold(time){
  if(!guest)return
  const {slide,beat}=servings(time)
  const lean=span(beat,1.15,3.61,1.54,.9)+span(beat,11.36,14.9,1.07,2.47)
  tray.position.z=z+.225+.201*slide
  server.position.z=z-.035+.086*lean
  const d=guest.body.position.z-z,dir=Math.cos(guest.body.rotation.y)>0?1:-1
  const u=dir*d
  const open=span(u,-.36,.59,.25,.29)
  flap.rotation.x=-dir*1.31*open
  tassel.rotation.z=.58*open*sin(16*time)
}
