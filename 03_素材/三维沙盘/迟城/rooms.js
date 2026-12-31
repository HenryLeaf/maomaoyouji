// 前后两道门之间留出猫能一直走到街对面的视线。只有上层仍用整块体积。
import {PI,cos,sin,ground,size,eye,smooth} from './atlas.js'
import {box,put,post,ball,beam,fittings,rand,tint,pick,scene} from './parts.js'
import {catModel} from './cats.js'
import {PointLight} from 'three'

const wood=0x75462a,cedar=0xa56c41,dark=0x482e23,slate=0x39464a
const straw=0xd8ae65,cream=0xf3e4bd,teal=0x447572,red=0x9c472d
export function shell(w,d,h,ceiling,color,dw=size.door[0],dh=size.door[1]){
 const span=w*.5-dw*.5
 box(0,(h+ceiling)*.5,0,w,h-ceiling,d,color)
 for(const s of [-1,1]){
  box(s*(w*.5-.046),ceiling*.5,0,.092,ceiling,d,color)
  for(const t of [-1,1])box(t*(span+dw)*.5,ceiling*.5,s*(d*.5-.048),span,ceiling,.096,color)
  box(0,(ceiling+dh)*.5,s*(d*.5-.048),dw,ceiling-dh,.096,color)
 }
}
export const homes=[]
let courts=[]
const grid=new Map()
const tileKey=(x,z)=>Math.floor(x/10)+','+Math.floor(z/10)
export function point(p,x,y,z){
 return [p.x+x*p.c+z*p.s,p.y+y,p.z+z*p.c-x*p.s]
}
export function inside(p,x,z){
 const u=x-p.x,v=z-p.z
 return [p.c*u-p.s*v,p.s*u+p.c*v]
}
// 物件的高度统一以室内地面为零。小院在地块之间留空。
export function nearby(x,z){return grid.get(tileKey(x,z))||[]}
export function floorAt(x,z){
 for(const p of courts){
  if(Math.abs(x-p.x)>21||Math.abs(z-p.z)>21)continue
  const [u,v]=inside(p,x,z),a=Math.abs(u)
  if(a<14&&Math.abs(v)<12)return p.y+(a<10&&v>=-3.75&&v<8.5?.31:.255)
  if(v>=12&&v<13.23&&a<1.5){
   const i=Math.floor((v-12)/.104)
   if(i<Math.min(12,p.steps))return p.y+.25-i*.035
  }
  if(p.steps>12&&v>=13.23&&v<14.15&&a<1.5+(p.steps-12)*.104)return p.y+.25-.035*(12+Math.max(0,Math.ceil((a-1.5)/.104)))
 }
 for(const p of nearby(x,z)){
  const [u,v]=inside(p,x,z),a=Math.abs(u),b=Math.abs(v)
  if(a<p.w*.5&&b<p.d*.5)return p.y+.017
  if(a<.247&&b>=p.d*.5&&b<p.d*.5+.45){
   const t=smooth((b-p.d*.5)/.45)
   return (p.y+.017)*(1-t)+(ground(x,z)+.026)*t
  }
 }
}
export function benchAt(x,y,z){
 for(const p of nearby(x,z)){
  if(p.through||y>p.y+.753)continue
  const [u,v]=inside(p,x,z)
  if(Math.abs(v)>p.d*.36||Math.abs(u)>p.w*.5)continue
  if(u< -p.w*.5+.694||u>p.w*.5-.416)return true
 }
 return false
}
const types=[
 ['砚铺','大砚留在案上。小的几方，挨个搬到窗边晒去了。'],
 ['织屋','一屋子的葛布，卷起来，才看出青的有好几种。'],
 ['木作','架上摆着做好的矮案。地上还有没扫净的刨花。'],
 ['陶家','歪口的小碗也留下了，盛水恰好够两只小猫喝。'],
 ['编席','一张铺开，一张收起，给门前的日头挪个地方。'],
 ['灯铺','有只小灯，挂得只比猫耳尖高一点。'],
 ['晒鱼','鱼在架上，盛鱼的浅盘在下面。'],
 ['窗下','屋里最暖和的一小块地方，早就叫它找到了。']
]
const basket=[0,4,2,7,3,5,1,6]
export function register(shops,lots){
 homes.length=0;grid.clear()
 courts=lots.yards.map(p=>({...p,c:cos(p.angle),s:sin(p.angle)}))
 function add(o,y,angle,w,d,low,rural){
  const id=homes.length
  const {x,z}=o,seed=Math.abs(Math.floor(x*259+z*907+id*53))
  const q=x<5?0:z< -330?4:x>385?1:z> -55?6:x<170?3:x<335?5:2
  const kind=o.through?1:seed%5<2?basket[q]:Math.floor(seed/7)%8
  const [name,desc]=types[kind]
  const p={id,x,z,y,w,d,height:low?o.h+.51:o.n*1.23+1.12,angle,c:cos(angle),s:sin(angle),ceiling:low?.925:1.212,
   district:rural?'四乡':low?'榆下':z< -330?'城北':x>385?'城东':z> -55?'城南':x<170?'城西':'城中',
   through:!!o.through,kind,name:o.through?'葛布铺':name,desc,seed,low,rural}
  homes.push(p)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const k=tileKey(x+i*10,z+j*10)
   if(!grid.has(k))grid.set(k,[])
   grid.get(k).push(p)
  }
 }
 for(const o of shops)add(o,o.y,o.through?PI/2:o.ang,o.through?o.d:o.w,o.through?o.w:o.d,true,false)
 for(const a of [lots.homes,lots.villages])for(const o of a)add(o,o.y+.063,o.angle,o.w,o.d,false,a===lots.villages)
 return homes
}

function rug(x,y,z,w,d,c){
 box(x,y+.006,z,w,.012,d,c)
 for(const sign of [-1,1]){
  box(x+sign*(w*.5-.029),y+.013,z,.026,.003,d,wood)
  box(x,y+.013,z+sign*(d*.5-.029),w,.003,.025,dark)
 }
 for(let i=1;i<15;i++)box(x,y+.012,z+d*(i/15-.5),w-.089,.004,.009,tint(c,.7,1.09))
}
function table(x,y,z,w,d,h){
 box(x,y+h-.013,z,w,.026,d,cedar)
 for(const i of [-1,1])for(const j of [-1,1])box(x+i*(w*.5-.048),y+h*.5-.012,z+j*(d*.5-.04),.042,h-.024,.043,wood)
}
function bowl(x,y,z,r,c){
 for(let i=0;i<4;i++)post(x,y+r*i*.14,z,r*(.66+.106*i),r*.156,i===3?cream:c)
 post(x,y+r*.626,z,r*.842,r*.016,0x588084)
}
function roll(x,y,z,h,r,c){
 put('post',x,y,z,r,h,r,c,0,0,PI/2)
 for(const sign of [-1,1]){
  put('post',x+sign*(h/2+.01),y,z,r*.239,.033,r*.239,wood,0,0,PI/2)
  put('post',x+sign*h*.313,y,z,r+.001,.023,r+.001,cream,0,0,PI/2)
 }
}
function lamp(x,y,z,h,r,c){
 post(x,y,z,.007,h,wood)
 put('globe',x,y-.077,z,r,r*1.272,r,c)
 for(const t of [-1,1])post(x,y-.086+t*r*1.126,z,r*.541,.021,dark)
}
function work(kind,x,d,H){
 const edge=x+.315
 switch(kind){
 case 0:
  for(let i=-2;i<=2;i++){
   const c=pick([slate,0x566e65,0x8e6252])
   put('post',edge,.162,i*.21,.139,.042,.087,c,.26*i)
   post(edge+.05,.182,i*.21,.047,.004,0x253638)
  }
  for(let k=0;k<3;k++)beam([edge-.114,.191,.1+k*.062],[edge+.096,.195,.128+k*.06],.013,0xcca161)
  bowl(edge,.14,-.636,.068,teal)
  break
 case 1:
  for(let i=-2;i<=2;i++)for(let j=0;j<2;j++)roll(edge,.217+j*.124,i*.157,.44,.072,pick([teal,0xb88c55,cream,0x8da5a1,0x255158]))
  break
 case 2:
  table(edge,.14,-.222,.32,.344,.135)
  table(edge,.14,.27,.411,.346,.19)
  for(let j=0;j<6;j++){
   const x0=edge+rand(.233,.293),z=rand(-.56,.59)
   for(let k=0;k<16;k++){
    const a=k*.333
    box(x0+.031*cos(a),.045+.022*sin(a),z+.003*k,.015,.004,.015,0xe7bb7b,0,0,a+PI/2)
   }
  }
  break
 case 3:
  for(let j=-2;j<=2;j++)for(const s of [-1,1])bowl(edge+s*.091,.14,j*.208,rand(.056,.088),pick([0x9d5335,teal,0x51727b,straw]))
  break
 case 4:
  for(let j=0;j<5;j++)roll(edge,.212,-.38+j*.187,.465,.082,tint(straw,.72,1.21))
  rug(edge+.144,.017,.499,.58,.404,straw)
  break
 case 5:
  for(let j=-2;j<=2;j++){
   const h=.198+.035*j
   lamp(edge+.046,h+.278,j*.293,H-h-.278,.097,pick([red,cream,0xe29438]))
   post(edge,.136,j*.293,.081,.031,wood)
  }
  break
 case 6:
  for(const s of [-1,1])post(edge,.14,s*d*.32,.026,H*.615,wood)
  box(edge,H*.72,0,.064,.054,d*.73,wood)
  for(let i=-3;i<=3;i++){
   const z=.162*i,y=H*.72
   post(edge,y-.132,z,.005,.126,straw)
   ball(edge,y-.194,z,.026,.086,.045,0x869c99)
   for(const s of [-1,1])ball(edge,y-.109,z+.016*s,.018,.036,.021,0xb38662,0,s*.58)
   bowl(edge,.14,z,.071,teal)
  }
  break
 default:
  rug(edge,.14,0,.451,.832,0xba945a)
  bowl(edge,.14,.553,.061,teal)
 }
}
function fill(p){
 const {w,d,ceiling:H,kind,seed}=p,A=w*.5,B=d*.5
 const timber=seed%3===0?0x6e3c27:wood
 const self=fittings(seed,()=>{
  // 横梁穿过上方，地板顺进深铺，正中始终给猫过。
  const n=Math.ceil(w/.159)
  for(let j=0;j<n;j++)box(((j+.5)/n-.5)*w,.008,0,w/n-.004,.016,d-.068,tint(0xa0734d,.69,1.17))
  box(0,H-.016,0,w-.061,.032,d-.063,0x68432c)
  for(let j=-2;j<=2;j++)box(0,H-.056,d*j*.213,w-.094,.062,.074,dark)
  for(const s of [-1,1]){
   const z=s*(B-.113)
   box(0,H-.113,z,w-.07,.065,.039,timber)
   box(0,.59,z,.551,.066,.072,timber)
   for(const j of [-1,1]){
    box(j*.229,.29,z,.046,.584,.041,dark)
    box(j*(A-.131),H*.5,z,.092,H,.099,timber)
    // 窗纸嵌入格间，在内侧也看得见。
    const u=.287*w*j
    box(u,.51,z,.474,.398,.037,dark)
    put('light',u,.51,z-s*.024,.437,.358,.021,0xffe3a1)
    for(let i=-2;i<=2;i++)box(u+.077*i,.51,z-s*.041,.014,.369,.014,timber)
    box(u,.529,z-s*.041,.45,.018,.022,wood)
    box(u,.316,z,.535,.031,.193,cedar)
   }
   box(s*(A-.097),.057,0,.063,.113,d-.147,timber)
  }
  // 靠墙的木裙到猫肩为止。白墙上有几道拆得下来的旧木隔扇。
  for(const s of [-1,1]){
   box(s*(A-.107),.149,0,.028,.258,d-.145,wood)
   for(let j=-2;j<=2;j++){
    const z=j*d*.188
    box(s*(A-.129),H*.5,z,.077,H,.081,dark)
   }
   for(const u of [-1,1]){
    const z=s*(B-.152)
    box(u*(A*.5+.162),.119,z,A-.328,.215,.058,timber)
    box(u*(A*.5+.162),.235,z,A-.302,.025,.091,cedar)
    box(u*.317,.297,z,.081,.545,.042,cedar)
   }
  }
  const X=-A+.109
  table(X+.341,.016,0,.489,d*.662,.124)
  work(kind,X,d,H)
  // 侧墙上留矮架。先在窗台晒背，再转到小席。
  const r=A-.18
  for(let i=0;i<4;i++)box(r-.034,.116+i*.176,d*(.211-.128*i),.258,.047,d*.172,cedar)
  for(let i=0;i<3;i++){
   box(X+.109,H-.485+i*.145,0,.204,.023,d*.68,timber)
   for(let j=-3;j<=3;j++){
    const z=j*.084*d
    if(kind===1||kind===4)roll(X+.12,H-.422+i*.145,z,.137,.046,pick([cream,teal,straw,red]))
    else if(kind===0||kind===2)box(X+.116,H-.451+i*.145,z,.149,.043,.123,kind===0?slate:cedar)
    else bowl(X+.112,H-.472+i*.145,z,.061,pick([0xc08a5e,0x6c9494,0x61807a]))
   }
  }
  const c=pick([0xb28254,0x859c8c,0xba9d63,0x698385])
  const sun=.292*w
  rug(sun,.016,-B+.619,.652,.725,c)
  bowl(sun-.382,.016,-B+.641,.067,teal)
  for(let j=0;j<3;j++)roll(A-.342,.091+j*.129,B-.363,.291,.072,j===1?c:straw)
  // 碗架旁的窄帘有一道缝，抬爪就能过去。
  const hue=[0x608081,0x8eb4aa,0xb8905b,0x985740,0xa69058,0xbd5635,0x42616e,0x709f94][kind]
  for(let j=0;j<3;j++){
   const x=-A+.267+j*.257,z=-B+.382
   const length=H-.455-.026*j
   box(x,H-.131-length*.5,z,.237,length,.012,j===1?cream:hue)
   for(const dy of [.047,.085])box(x,H-.131-length+dy,z,.24,.012,.015,j===1?hue:cream)
   box(x,H-.124,z,.29,.032,.035,cedar)
   post(x,.016,-B+.333,.053,.271,timber)
  }
  box(-A+.5,.28,-B+.328,.792,.043,.344,wood)
  if(kind===0)for(let i=0;i<3;i++)put('post',-A+.235+i*.197,.331,-B+.319,.081,.054,.112,slate)
  if(kind===7)rug(.098,.016,.124,Math.min(1.2,w*.388),.868,c)
  lamp(A-.354,H-.212,-B+.378,.212,.087,seed%3?0xe48537:red)
 })
 self.position.set(p.x,p.y,p.z);self.rotation.y=p.angle
 return self
}

// 以街坊为单位轮换，不必在内存里同时摆满近两千户的碗和板凳。
const visible=new Map(),residents=[],coats=['grey','peach','socks','ginger','tux','snow','patches','blue']
const light=new PointLight(0xffc787,.32,3.3,1.82)
export function prepare(actors){
 for(const [index,coat] of coats.entries()){
  catModel(scene,actors,{x:0,y:0,z:0,yaw:0,coat,pose:index%3===2?'sleep':index%3===0?'sit':'loaf',look:.65,seed:index})
  const cat=actors.at(-1)
  cat.neighbour=true;cat.root.visible=false
  residents.push(cat)
 }
 scene.add(light)
}
export function roomsAt(eye,time){
 const candidates=nearby(eye.x,eye.z).map(p=>[p,Math.hypot(p.x-eye.x,p.z-eye.z,p.y-eye.y)])
  .filter(([p,d])=>d<9.8&&!p.through).sort((a,b)=>a[1]-b[1])
 const keep=new Set(candidates.map(([p])=>p))
 for(const [p,g] of visible)if(!keep.has(p)){
  scene.remove(g);visible.delete(p)
  for(const child of g.children)child.dispose()
 }
 for(const [p] of candidates)if(!visible.has(p)){
  const room=fill(p);scene.add(room);visible.set(p,room)
 }
 for(const a of residents)a.root.visible=false
 for(const [p] of candidates){
  const cat=residents[p.seed%coats.length]
  if(!cat||cat.root.visible)continue
  const {root}=cat
  root.visible=true
  const nap=cat.asleep,at=.292*p.w
  root.position.fromArray(point(p,at,.049,-p.d*.5+(nap?.578:.641)))
  root.rotation.y=p.angle-(nap?.31:.87)-cat.look
 }
 const near=candidates[0]?.[0]
 light.visible=!!near
 if(near){
  light.position.fromArray(point(near,.234*near.w,.467,-near.d*.5+.304))
  light.intensity=[.28,.395,.095,.195][time]
 }
}
export function doorstep(p,stage=0){
 const {w,d,through}=p,B=d*.5
 if(through){
  const x=stage===0?B+.58:stage===1?B-.214:stage===2?0:stage===3?-B+.517:-B+.177
  return [point(p,0,eye+.029,x),point(p,0,eye,-B-1.2),57]
 }
 if(stage===0)return [point(p,0,eye+.025,B+.692),point(p,0,.354,-B-.31),58]
 if(stage===1)return [point(p,-.116*w,eye+.016,B*.687),point(p,.076*w,.311,-B*.64),71]
 if(stage===2)return [point(p,-w*.5+1.186,eye+.058,.617),point(p,-w*.5+.484,.237,-.067),57]
 if(stage===3)return [point(p,w*.292-.593,.263,-B+1.261),point(p,w*.292-.056,.189,-B+.567),48]
 return [point(p,-.027,.346,-B+.449),point(p,0,.285,-B-.7),60]
}
export function pickHouse(ray){
 let first=Infinity,match
 for(const p of homes){
  // 同时量屋面和墙体，低视点也可以直接点邻家的正门。
  const [u,v]=inside(p,ray.origin.x,ray.origin.z)
  const dir=ray.direction
  let lo=.05,hi=first
  for(const [offset,component,r] of [[u,p.c*dir.x-p.s*dir.z,p.w/2+.15],
   [v,p.s*dir.x+p.c*dir.z,p.d/2+.17],[ray.origin.y-p.y-p.height*.5,dir.y,p.height*.5]]){
   const a=(-r-offset)/(component||1e-9),b=(r-offset)/(component||1e-9)
   lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
   if(hi<lo)break
  }
  if(hi>=lo&&lo<first){first=lo;match=p}
 }
 return match
}
