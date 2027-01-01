import {footings} from '../共同营造/坡基.js'
import {quayWalk,tread,incline} from './fittings.js'
import {platform} from './walking.js'
import {customers} from './streetStay.js'
import {openHouse,roomShell,lodge} from './lodging.js'
import {oldGrove,exchange,backLane,hamlet,reedBank,loneLanding} from './places.js'
import {buildHousehold} from './household.js'
import {address} from './joinery.js'
import {streets,flights,wharf} from './streets.js'
import {parcels,towers,court} from './districts.js'
export {parcels}
import {harbor,cutInlets} from './harbor.js'
import {front,garden,streetLife,streetFronts,roofPaths,traders} from './neighbors.js'
import {east,west,section,islands,terrainPoint,resolution,coast,ground,radius,bankPoint,settlement,pierRamp,tau} from './basin.js'
import {cat,stroll,dailyWalks} from './cats.js'
import {pierHeight,berths} from './vessels.js'
import * as T from 'three'
import {nap,bed,channel,pools,quayOrigin,quayScale,steps,dockEast,dockWest} from './map.js'
import {group,summer,winter,feast,terrain,range,rnd,pick,part,box,post,beam,ball,wood,dark,red,gold,cream,slate,stone,leaf,blossom,local,tree,house,tile,lantern} from './model.js'
const {PI,cos,sin,abs,max,hypot}=Math
const roofs=[0x335970,0x486374,0x325263,0x3c706a,0x284151,0x556772,0x764841]
const walls=[0xf4d8a2,0xffefcf,0xfffbf1,0xe5a276,0xd57247]
const rock=[0xb6936d,0xc8ac83,0x897860,0xa68d76]
const color=new T.Color()

// 依照旧版的径向、环向采样和对角线连接顶点。外岸则沿河岸铺网。
function mesh(rows,cols,point,port=false){
  const p=[],idx=[],c=[]
  for(let j=0;j<rows;j++)for(let m=0;m<cols;m++){
    const [x,y,z,tint,shade=1]=point(j,m),k=j*cols+m
    p.push(x,y,z)
    color.set(tint).multiplyScalar(shade).toArray(c,c.length)
    if(j&&m)idx.push(k-cols-1,k-cols,k,k-cols-1,k,k-1)
  }
  return terrain(p,port?cutInlets(p,idx,c):idx,c)
}
function landscape(){
  for(const side of [-1,1,0]){
    const bank=mesh(52,621,(k,j)=>{
      const t=k<4?[0,17,42,76][k]:76+(k-3)*70
      const [x,y,z]=bankPoint(side,(j-310)*24,t)
      const tint=k<=2?(side&&x>-950&&x<1800?0xbba778:0x69685a):k<14?0x668355:0x416450
      return [x,y,z,tint,range(.91,1.08)]
    })
    bank.castShadow=false
  }
  islands.forEach((island,i)=>{
    const [n,steps]=resolution(i)
    const land=mesh(steps+3,n+1,(j,m)=>{
      const [x,y,z]=terrainPoint(i,j,m)
      const tint=j>steps?0x76685b:j===steps?stone:i>=2?0x8ca253:
        i===0&&y>18?0x737d51:i===1?0xb59873:0xaa996a
      return [x,y,z,i<2?0xffffff:tint,range(.91,1.07)]
    },i===1)
    land.name='island-'+i
    if(i<2)mainIsland(i,land)
    else smallIsland(i)
  })
}
function home(site,i){
  const {x,y,z,w,n,angle}=site
  const shop=i===4||site.shop
  const wall=i===1?pick([0xeac890,0xc57645,0xd49557,0xffdda1,0xb86039]):pick(walls)
  const roof=i===1?pick([0x286264,0x377274,0x794431,0xae5130,0x593633]):i===0?pick([0x2c4657,0x3e596d,0x394a58,0x4b6274,0x5e5552]):pick(roofs)
  const height=1.6*n+(shop&&n>1?.3:0),rise=n===1?1.1:shop?1.2:1.3
  const c=cos(angle),s=sin(angle)
  local(x,y+.26,z,angle,()=>{
    const through=i===0&&site.j===-51,inn=i===4&&openHouse(site)
    const shift=through?.26:0
    footings(w,5,1,(u,v)=>ground(i,x+c*u+s*v,z-s*u+c*v)-y-.26+shift,
      (u,h,v,...rest)=>box(u,h-shift,v,...rest),0x8e7a60)
    for(let level=0;level<n;level++){
      if((through||inn)&&level===n-1)continue
      part('wall',0,height-(level+.5)*1.6,0,w,1.6,5,wall)
      if(level)box(0,height-level*1.6,0,w+.4,.15,5.44,roof)
    }
    if(inn)roomShell(site,wall)
    if(!inn&&height>1.6*n)box(0,.15,0,w,.3,5,wood)
    if(i<2){
      part('ridge',0,height,0,w+.71,rise,6.12,roof)
      if(i===1&&shop){
        box(0,height+rise*.83,0,w*.84,.24,1.08,roof)
        box(0,height+rise+.045,0,w*.82,.094,.18,dark)
        for(const a of [-1,1])box(a*(w*.5-.08),height+.36,0,.21,.84,5.3,wall)
      }else if(i===0&&n>1){
        box(0,height+rise+.047,0,w*.58,.14,.29,roof)
      }
      if(!through)front(i,site,height,rise,roof)
      return
    }
    address(i,{...site,shop},height,rise*.89,roof,0)
    tile(0,height,0,w+.6,6.12,rise*.89,roof)
    if(!inn)box(0,.5,2.51,.8,1,.06,wood)
    for(const k of [-1,1]){
      post(k*(w/2-.23),0,3.235,.065,1.62,dark)
      lantern(k*(w/2-.45),1.35,3,.13)
    }
    box(0,-.06,2.9,w,.12,.8,wood)
    box(0,1.6,2.93,w+.34,.095,1.24,slate,0,.17)
  })
}
function lookout(x,y,z,levels,w){
  local(x,y,z,0,()=>{
    box(0,-3,0,w+4,7.6,w+2,stone)
    for(let j=0;j<levels;j++){
      const b=.8+j*4.1,d=w*(1-.44*j/levels)
      part('wall',0,b+1.5,0,d,3,d*.81,red)
      tile(0,b+2.8,0,d+6,d+4,2.19,0x205464,0x803d24)
      for(const k of [-1,1])for(const l of [-1,1]){
        post(k*d*.48,b,l*d*.4,.23,3,red)
        lantern(k*(d/2+1.6),b+2.49,l*d*.44,.39)
      }
    }
    post(0,levels*4.1,0,.19,8,0xeeb559)
  })
}
function grove(x,y,z,h){
  post(x,y-h*.22,z,.045*h,h*.9,dark)
  const tint=pick(rnd()<.13?blossom:leaf)
  for(let k=0;k<3;k++){
    const a=k*tau/3
    part('crown',x+.2*h*cos(a),y+h*(.65+.075*k),z+.2*h*sin(a),h*.36,h*.32,h*.36,tint,a)
  }
}
function mainIsland(i,land){
  const lots=parcels(i)
  if(typeof document!=='undefined')streets(land,i,lots)
  flights(i,lots)
  for(const site of lots.homes)home(site,i)
  if(i===0)roofPaths(lots.homes)
  else traders(lots.homes)
  for(const site of lots.gardens){
    const {x,z}=site,y=ground(i,x,z)
    if(!garden(i,site,y)&&rnd()<(i?.28:.47))grove(x,y,z,i?range(4,9):range(6,16))
  }
  for(const [x,z] of lots.groves){
    const y=ground(i,x,z)
    if(rnd()<.62)grove(x,y,z,range(9,22))
    else if(rnd()<.4)part('crown',x,y-.6,z,3.8,range(1.6,4.5),3.8,pick(rock))
  }
  if(i===1){harbor();exchange()}
  else oldGrove()
  for(const [x,z,n,w] of towers[i])lookout(x,ground(i,x,z),z,n,w)
  for(let m=0;m<360;m++){
    const a=tau*m/360,[x,y,z]=coast(i,a),[u,,v]=coast(i,a+tau/360)
    if(i===1&&wharf(x,z))continue
    if(abs(z)<22&&abs(x)<172)continue
    const angle=-Math.atan2(v-z,u-x)
    box((x+u)/2,-.99,(z+v)/2,hypot(u-x,v-z)+.1,6.25,1.76,stone,angle)
    if(i===0&&a>3.67&&a<5.22&&abs(sin(a*26))>.52){
      part('crown',x,y-1,z,6,range(2,9),7,pick([0x494c46,0x605c50,0x737065]),a)
    }
    // 泊位靠近缓岸聚成簇。岩岬、树院望江口和两条渡线让空。
    if(abs(z)<83&&abs(x)<230||!i&&x<199&&abs(z-court[1])<24)continue
    const bend=sin(17*a+i)+.6*cos(9*a)
    if(bend<.14||m%(bend>1?2:3)||!i&&a>3.67&&a<5.22)continue
    local(x,y,z,angle,()=>{
      const l=range(6,17),width=range(1.8,3.7)
      for(let j=0;j<10;j++)box(0,-.18-j*.164,-.32*j,width,.34,.33,j%2?wood:0xab623b)
      box(0,-1.79,-3-l/2,width,.34,l,wood)
      for(const s of [-1,1])for(let d=3;d<l+3;d+=3.5)post(s*(width*.5-.1),-6,-d,.095,5,dark)
      lantern(width*.5-.1,-.94,-2-l,.16)
      if(m%3)cat(.22,-1.62,-2-l,PI+.7*sin(m),.395,undefined,m%4===0)
    })
  }
}
function smallIsland(i){
  const {x,z}=islands[i],{side,sites:lots,paths,bank}=settlement(i)
  const sites=i===4?streetFronts(lots):i===5?lots:hamlet(i,lots)
  for(const site of sites){
    if(site.n)home(site,i)
    else tree(site.x,site.y,site.z,range(5,9),pick([blossom,leaf]))
  }
  if(i===5){
    tree(x-6,4,z-1,13,leaf,true)
    loneLanding(x,z)
    cat(x+4,ground(i,x+4,z+5),z+5,.14,.37)
    return
  }
  if(i===4){
    box(x,2.97,z,296,2.26,5.8,0xb9a586)
    for(let j=-72;j<=72;j++)box(x+2*j,4.09,z,1.99,.04,4.2,j%3===0?0xc1ab88:0xd0b697)
    streetLife(sites)
    backLane(sites)
    for(const [u,v,a,s] of [[-138,1,-2,.87],[-138.43,-.23,2.14,1.13],[-132,-1,-.7,1],[-128,1,-1.45,.86],[-115,-.98,2,1.11],[-79,1.32,2.8,.73]]){
      cat(x+u,4.11,z+v,a,s*.38,undefined,u===-132)
    }
    return
  }
  for(const path of paths)mesh(path.length,2,(j,k)=>[...path[j][k],0xb29d7c])
  for(let m=0;m<70;m++){
    const u=x+range(-.86,.86)*islands[i].w,v=z-side*range(14,islands[i].d*.86)
    if(radius(i,u,v)<.89)tree(u,ground(i,u,v),v,range(5,13))
  }
  reedBank(i)
  const pier=z+bank
  box(x,1.015,pier+side*7,3.6,.35,18,dark)
  platform(x,1.22,pier+side*7,3.6,18)
  // 两侧留出靠船处。埠根铺上宽缓坡，接回原有石路，坡面与脚下托底共用顶高。
  const {length,start,end,climb,slope}=pierRamp(i)
  const angle=-Math.atan(slope)
  for(let j=0;j<100;j++){
    const t=(j+.5)/100,h=1.22+climb*t,v=start-side*t*length
    box(x,h-.086/cos(angle),v,3.597,.172,length/100/cos(angle)+.001,j%5?0xb36e42:0xc08755,0,angle)
    platform(x,h,v,3.597,length/100+.001,slope)
    if(j%18===4)for(const k of [-1,1]){
      post(x+k*1.707,.71,v,.051,h-.36,dark)
      if(j%36===4&&k>0)lantern(x+k*1.707,h+.462,v,.111)
      part('crown',x+k*(2+.141*cos(j)),h-.351,v,.41,.55,.68,leaf[j%5])
    }
  }
  for(const k of [-1,1]){
    beam([x+k*1.707,1.56,start],[x+k*1.707,1.56+climb,end],.044,wood)
    for(let j=0;j<36;j++){
      const u=x+k*(2.18+j*.345),v=pier+side*(.58+.35*sin(j))
      part('crown',u,1.24+.38*cos(1.4*j),v,.65,.51+.39*sin(j),.638,slate,j)
      if(j%2)part('crown',u,1.79+.125*sin(j),v-.131*side,.59,.49,.718,leaf[j%6],j)
    }
  }
  for(let j=0;j<60;j++){
    const v=pier+side*(j*.3-1.85)
    part('board',x,1.205,v,3.6,.03,.296,j%4?0xb16d40:0xcb8751)
    for(const k of [-1,1])post(x+1.353*k,1.22,v,.016,.004,dark)
  }
  for(const k of [-1,1]){
    const u=x+1.593*k
    post(u,-4,pier+side*14,.108,6.88,dark)
    box(u-k*.19,2.796,pier+side*14,.47,.047,.065,wood)
    lantern(u-k*.331,2.559,pier+side*14,.15)
    for(let j=0;j<5;j++)part('rim',x+1.31*k,1.247+j*.023,pier+side*13.29,.217,.218,.218,0xe1ab5f,0,PI/2)
    beam([u,2.348,pier+side*14],[u,2.76,pier+side*13.49],.045,wood)
    post(u,1.22,pier+side*11.6,.082,1.62,wood)
  }
  for(let j=0;j<8;j++){
    const h=2.84+.038*(j-3.5)**2
    box(x+(j-3.5)*.53,h,pier+side*12.8,.556,.052,3.21,j%2?cream:0x3c8075,0,0,Math.atan((j-3.5)*.144))
    box(x+(j-3.5)*.53,h-.104,pier+side*14.39,.55,.236,.026,j%2?cream:0x3c8075,0,0,Math.atan((j-3.5)*.144))
  }
  for(const d of [11.6,14]){
    box(x,2.822,pier+side*d,3.49,.087,.081,dark)
    for(const k of [-1,1])beam([x+k*1.481,2.815,pier+side*d],[x+k*1.937,3.28,pier+side*d],.088,dark)
  }
  for(const k of [-1,1])for(let d=0;d<=15;d+=5)post(x+k*1.55,-4,pier+side*d,.14,5.54,dark)
  // 泊船靠近岸边的老树。保留小岛面江一侧的灌木和两条石路。
  for(const k of [-1,1])for(let m=0;m<28;m++){
    const u=x+k*range(10,islands[i].w*.86),v=z+side*range(27,islands[i].d*.95)
    if(radius(i,u,v)>.92)continue
    const y=ground(i,u,v)
    if(m%4===0)tree(u,y,v,range(5,10))
    else part('crown',u,y,v,range(1,3),range(.8,2),range(1,3),pick(leaf))
  }
  if(i===2)tree(nap[0]-1.3,2,pier-2,17,leaf,true)
  else{
    const first=cat(x+.78,1.22,pier-12.3,PI-.56,.39)
    cat(x-.179,1.22,pier-11.287,2.16,.368,undefined,true)
    const third=cat(x-1.02,1.22,pier-12.777,1.977,.404)
    first.action=t=>({yaw:.69*sin(t*.51),pitch:.17+.132*sin(t*.71)})
    third.action=t=>({yaw:-.431*cos(t*.617),pitch:.181+.173*sin(t*.43)})
  }
}

export function buildLand(){
  landscape()
  riverbed()
  for(const s of [-1,1]){
    const [x,y,z]=quayOrigin(s)
    local(x+65*s*quayScale,y,z,PI,()=>quay(s),quayScale)
  }
  shoreDetails()
  // 旧岸外叠有涨落水留下的石脚，间隔露出背后的土岸。主航道与短埠栈板留空。
  for(let j=0;j<79;j++){
    const z=3.097+.177*j
    const x=63.479+.099*(z-3)+.351*sin(1.5*z)+.129*cos(7.3*j)
    for(let b=0;b<3;b++){
      const r=.229+.075*sin(j*1.72+b)+.039*b
      part('crown',x+b*.479,.298+.506*b+.203*cos(j*1.92+b),z,
        r*1.93,r*1.55,r*1.79,[0x837365,0x947b60,0xb69871,0x70665d][(b+j)%4],j*.93,b*.46)
    }
    if(j%4===0)for(let b=0;b<6;b++){
      const v=.641+.417*sin(b*5.02+j*.71)
      beam([x+.211,v,z+.041*b],[x+.123+.138*cos(b*3.78),v+.518+.173*cos(2*b),z+.067*b],.018,0x818451)
    }
  }
  stroll(4.11,[[-523,834.32],[-516,834.28],[-512,834.33],[-511,834],[-512,833.6],[-522,833.64],[-523.87,833.95]],3)
  stroll(4.11,[[-386.7,833.8],[-382,834.32],[-375,834.22],[-374,833.46],[-381,833.52]],0,.36)
  stroll(5.85,[[185.1,168.97],[182.63,165],[186,160],[191.63,161.25],[193,166],[190.6,169.77]],4,.39,.305)
  stroll(8.59,[[-502.2,171.86],[-506,172.3],[-508,173.4],[-504,173.97],[-494,173.37],[-493.24,172.34]],7,.4,.43)
  buildHousehold()
  dailyWalks()
  lodge()
  customers()
}
// 复用上一轮短埠的局部坐标，随老城与商埠转向。两边的廊檐止于各自岸边。
function quay(s){
  box(s*82.5,-4,0,35,15.98,80,stone)
  // 岸墙沿水边分级退台，让低潮时露出的基脚也看得到支承。
  for(let j=-36;j<=36;j++){
    if(abs(j+4)<3)continue
    const v=j*1.09,u=64.81-.22*sin(j*2.817)
    for(let b=0;b<4;b++){
      const d=.743+.172*cos(j*3+b)
      box(s*(u-b*.372),3.463-b*.666,v,.97+b*.51,d,1.058,b%2?0x896451:0xad8762)
    }
    if(j%3!==0)part('crown',s*(u-1.031),.827+.34*sin(j),v,1.29,.639,.926,slate,j)
    if(j%3===1||j%4===-2){
      for(let m=0;m<5;m++){
        const h=-.531-m*1.158
        part('crown',s*(u-1.367-m*.24),h,v+.52*sin(4*j+m),1.33,.96,1.156,m%3?0x726657:slate,m)
      }
      for(let m=0;m<7;m++)beam([s*(u-1.66),-.29,v+.12*m],[s*(u-1.95-.181*sin(m*3)),1.165+.63*cos(j+m),v+.12*m],.033,0x97925a)
    }
    if(j%4===1||j%4===-3)part('crown',s*(u-.458),3.58,v,.571,.427,.572,leaf[abs(j)%5])
  }
  for(let j=-4;j<=4;j++){
    const z=j*9
    const old=s<0
    house(93*s,4,z,old?PI/2:-PI/2,7,6.4,j%2?1:2,pick(walls),pick(roofs))
    if(j%2===0&&(!old||j!==2))tree(86*s,4,z,range(7,11),j%4?blossom:leaf)
    if(!old||abs(z)>13)house(77*s,4,z,old?PI/2:-PI/2,7.2,6.3,old?1:2,pick(walls),pick(roofs))
    if(!old||abs(z)>13){
      box(68*s,7.25,z,6.8,.36,9,slate,0,0,.115*s)
      // 码头正对的廊柱靠边，留出登岸后穿过长檐的路。
      const pillar=!old&&j===0?1.14:z-4
      post(65.7*s,4,pillar,.19,3.33,dark)
      lantern(65.7*s,6.53,pillar+1,.32)
    }
  }
  group(summer,()=>{
    const z=-4
    const q=quayWalk,K=quayScale
    const along=d=>(65-d/K)*s,level=h=>4+(h-q.top)/K
    // 保留候船处横板，中央留一条直路。靠老城一侧接上歇脚处。
    for(let j=0;j<12;j++){
      const x=along((j+.5)*q.upper/12)
      box(x,3.82,z,q.upper/12/K,.36,3.9,j%2?wood:0xac6036)
    }
    if(s<0)for(let j=10;j<17;j++){
      const top=3.99-.051*j
      box((64.5-j)*s,top-.18,-.77,1,.36,2.57,j%2?wood:0xac6036)
      if(j%3===1)post((64.5-j)*s,-7,.381,.123,top+7.2,dark)
    }
    // 迎江的立面入夜后仍看得见铜包边。每隔几阶换一块浅木。
    for(let j=0;j<q.steps;j++){
      const d=q.upper+(j+.5)*q.run,x=along(d),top=level(tread(d))
      box(x,top-.146,z,q.run/K,.292,3.9,j%5===0?0xe1a768:j%2?0xb36234:0x824533)
      box(x-s*q.run/(2*K),top-.018,z,.028,.038,3.81,j%5===0?cream:0xe5ac63)
    }
    const angle=Math.atan(s*(q.top-q.base)/q.span)
    for(let j=0;j<64;j++){
      const d=(j+.5)*q.span/64
      box(along(d),level(incline(d))-.15/cos(angle),-7.35,q.span/64/K/cos(angle)+.003,.3,2.8,
        j%4?0xa5613a:0xd19252,0,0,angle)
    }
    for(const lateral of [-2.13,-6.02,-8.61]){
      for(let j=0;j<=8;j++){
        const d=q.span*j/8,x=along(d),h=level(lateral< -8?incline(d):tread(d))
        post(x,-7,lateral,.081,h+7.88,dark)
        if(j%2===1&&lateral> -3)lantern(x,h+.581,lateral,.173)
        if(j===8)break
        const v=q.span*(j+1)/8
        const end=level(lateral< -8?incline(v):tread(v))
        beam([x,h+.86,lateral],[along(v),end+.86,lateral],.066,0xb66935)
      }
    }
    // 末段留平，给跳板和转往缓坡的猫留地方。
    for(let j=0;j<6;j++){
      const d=q.span+(j+.5)*(q.lower-q.span)/6
      box(along(d),level(q.base)-.16,-5.4,(q.lower-q.span)/6/K,.32,6.7,j%2?wood:0xc78649)
    }
  })
  for(const [u,v,a,size] of [[67,-32,1.45,.98],[69,-26,2.84,.84],[69.2,-24.8,-2.4,1.08],[67.8,32,1.62,1.05],[68.5,30.1,.14,.78],[72,18,.54,.9],[67,9,1.22,.87],[66.1,-13,1.04,1.07],[68,-14,1.78,.73],[70,-1,-.55,.86]]){
    if(s<0&&u===70)continue
    cat(s*u,4,v,-s*a,size,undefined,u===72||v===30.1)
  }
  group(summer,()=>{
    for(const [j,z,size,angle] of [[3,-2.96,1,-.48],[8,-5.1,.95,.4],[10,-4.8,1.1,1.11],[10,-3.1,.67,1.86],[6,-2.97,.92,1.64]]){
      // 右耳黄、左耳黑的三花一直坐在上阶转平的地方。栏柱上系着同色旧布。
      if(s<0&&j===10&&z===-4.8){
        const cloth=0x187d88
        const keeper=cat(-54.5,4,z,1.87,size,3,false,null,null,cloth)
        keeper.quayKeeper=true
        const x=-65+quayWalk.span*3/(8*quayScale)
        post(x,4.48,-6.02,.103,.223,cloth)
        box(x+.13,4.492,-6.02,.123,.314,.046,cloth,0,0,.39)
      }else cat((64.5-j)*s,4,z,-s*angle,size,undefined,j===8)
    }
  })
  if(s<0)platform(75.12,5.88,-8.752,5.28,2.57)
  if(s<0)oldCourt()
  else stalls()
}
function oldCourt(){
  // 临水低窗与老城树院。留出窗前视线和通巷。
  box(-70,4.58,4,7,1.18,8,wood)
  for(const k of [-1,1]){
    box(-69,6.7,4+k*3.75,6,3.6,.29,cream)
    post(-66.55,4,4+k*3,.14,4.1,dark)
    lantern(-65.97,7.11,4+2.11*k,.29)
  }
  tile(-69.7,8.14,4,10.5,11,2)
  box(-66.68,5.22,4,1.14,.2,7.68,0xc4844b)
  box(-66.6,7.65,4,.42,.33,7.69,dark)
  for(const z of [.65,1.32,6.52,7.28])box(-66.49,6.5,z,.14,2.6,.12,dark)
  cat(-66.87,5.32,5.72,1.71,1.13,0,true)
  for(let j=0;j<4;j++)box(-73.45-j*.52,4.99-j*.28,4,.53,.34,2.4,wood)
  tree(-79,4,-4,15,blossom,true)
  for(let j=0;j<2;j++) {
    const x=-82-j*6.6
    for(let n=0;n<9;n++)box(x,11.09,19+n*.72,6.6,.22,.706,n%2?0xa96237:0xc27c46)
    for(const k of [-1,1])for(const l of [-1,1])post(x+k*2.82,4,22+l*2.95,.17,7.15,dark)
  }
  cat(-83.65,11.21,22,.82,1.22,3)
  cat(-84.2,11.21,23.6,-.9,1.06,1,true)
  for(let j=0;j<3;j++)post(-80.9,11.2,20.2+j*.62,.29,.58,0x9d4729)
}
function stalls(){
  group(summer,()=>{
    for(let i=0;i<13;i++){
      box(60.012,3.729,27.94-i*.681,5.96,.23,.676,i%3?0xb26b41:wood)
      if(i%4===0)post(57.211,-6,27.94-i*.681,.14,10.152,dark)
    }
    for(let i=1;i<=4;i++)box(60.012,3.729,27.94+i*.681,5.96,.23,.676,wood)
  })
  cat(65.6,4,12,-1.5,1.09,2)
  group(summer,()=>{
    for(let n=0;n<5;n++){
      const z=14+n*4.6
      box(64.52,5.48,z,3,.16,4.35,pick([red,0xf6b74e,0x337885]),0,0,.11)
      for(const k of [-1,1])post(63.42,-1,z+k*1.9,.14,6.42,wood)
      box(64.52,3.71,z,3,.3,4.5,wood)
      for(let j=0;j<4;j++){
        post(64.33,3.85,z+j*.64-1.17,.28,.44,n%2?gold:0x64ada5)
        part('rim',64.33,4.29,z+j*.64-1.17,.28,.28,.28,cream,0,PI/2)
      }
      if(n!==1)cat(63.59,3.86,z-.43,-1.23-.38*n,.77+n*.057,undefined,n===3)
      if(n===2)cat(63.65,3.86,z+.96,-1.67,.71,3)
      lantern(63.6,5.01,z-1.39,.225)
    }
  })
  for(const x of [66,70]){
    for(const z of [8,12,19,25,30]){
      for(let j=0;j<2;j++){
        const c=pick([wood,0xa16936,0xb68345])
        box(x+j*1.3,4.38,z,1.25,.79,1.03,c)
        for(const k of [-1,1])box(x+j*1.3+k*.42,4.39,z,.058,.82,1.048,dark)
      }
    }
  }
}

function riverbed(){
  const p=[],idx=[],c=[]
  // 每个断面保留旧版的中线、脊高和三次下弯的侧坡，石窝附近细分到半米。
  for(let x=west-4;x<=east+4;x+=.5){
    const {w}=section(x)
    for(let j=-64;j<=64;j++){
      const z=channel(x)+j*w/64,k=p.length/3,y=bed(x,z)
      p.push(x,y,z)
      new T.Color(y< -2.37?0x967c63:0xe1cca7).multiplyScalar(range(.82,1.05)).toArray(c,c.length)
      if(x>west-4&&j> -64)idx.push(k-130,k-129,k,k-130,k,k-1)
    }
  }
  terrain(p,idx,c)
  const seats=[]
  function sit(x,z,angle,size,style,rest,y=bed(x,z)){
    seats.push([x,z])
    cat(x,y,z,angle,size*.385,style,rest)
  }
  for(const [x,dir] of [[east,-1],[west,1]]){
    // 北侧深水汊的备用埠。随春水走的船在栈桥末端外侧回转。
    const start=berths[2].x[x===east?0:1]-dir*17
    const height=j=>2.26+Math.min(1,j/16)*(-1.04+pierHeight-2.26)
    for(let j=0;j<18;j++){
      const h=height(j)
      box(start+dir*j,h-.12,-63,1.01,.24,3,wood)
      if(j%3===0)for(const k of [-1,1])post(start+dir*j,-4,-63+k*1.4,.15,h+4.4,dark)
    }
    for(let j=0;j<3;j++)cat(start+dir*(5+j*3),height(5+j*3),-63+.38*j,dir*1.53,j===0?.29:.39)
  }
  group(winter,()=>{
    for(const [x,dir] of [[dockEast,-1],[dockWest,1]]){
      for(let j=0;j<36;j++){
        const [u,top,z]=steps(x+dir*j*8/35)
        box(u,top-.19,z,.235,.38,3.46,stone)
      }
    }
    const print=(x,z,a)=>{
      const h=bed(x,z)+.012
      local(x,h,z,a,()=>{
        part('dot',0,0,0,.031,.009,.026,0x785841)
        for(let j=-1;j<=1;j++)part('dot',j*.025,0,.043-.007*abs(j),.011,.008,.013,0x987159)
      })
    }
    for(let j=0;j<880;j++){
      const x=dockWest+8+j*.22,z=channel(x)+.45+.04*(j%2?1:-1)
      print(x,z,Math.atan2(-1,channel(x)-channel(x+1)))
      if(j%4===0)print(x,z-.92+.18*sin(x*.21),1.6)
    }
    // 冬水退尽才支起的小棚。爪印从主路分出去，绕开石窝。
    for(let j=0;j<23;j++){
      const x=23.14+.084*j+.058*(j%2?1:-1),z=channel(23.14)+.209*j
      print(x,z,.39)
      seats.push([x,z])
    }
    const h=bed(25.5,7.75)+.083
    local(25.5,h,7.75,PI,()=>{
      box(0,-.129,0,3.49,.258,2.08,wood)
      for(const k of [-1,1]){
        for(const side of [-1,1])post(k*1.57,0,side*.86,.046,1.52,dark)
        box(0,1.54,k*.57,3.89,.057,1.22,0x356267,0,k*.26)
        lantern(k*1.42,1.11,.89,.142)
      }
      box(.02,.098,.39,2.92,.196,.44,0xc07143)
      for(let j=0;j<4;j++){
        const x=-.31+.33*j
        post(x,.196,.39,.132,.098,cream)
        post(x,.294,.39,.113,.009,0xb3662e)
      }
      post(-1.04,.19,.36,.246,.226,0x8f4531)
      part('dot',-1.04,.49,.36,.248,.194,.238,0x363b3c)
      part('rim',-1.04,.634,.36,.131,.131,.131,dark)
      post(-1.04,.649,.36,.137,.034,0x7c8175)
      box(.06,.105,-.12,.81,.21,.49,wood)
      cat(.06,.21,-.12,.28,.41,0)
      cat(1.18,.197,.41,-.67,.354,7)
      cat(-.37,0,.86,PI+.51,.388,6)
    })
    for(const x of [24,25,26,27])for(const z of [6.7,7.7,8.7])seats.push([x,z])
    for(const [x,z,radius] of pools){
      const u=x-radius-.38,top=bed(u,z)+.265
      post(u,top-.8,z,.46,.8,0xae9370)
      sit(u,z,PI/2,.92,undefined,false,top)
      for(let j=0;j<3;j++){
        const a=x+range(-.54,.54),b=z+range(-.3,.3)
        ball(a,-2.475,b,.17,.034,.057,0x748755)
        part('tip',a+.195,-2.47,b,.08,.083,.07,0xaf6d44,0,0,PI/2)
      }
    }
    for(const x of [-135,-118,-116,-98,-82,-77,-65,-54,-46,-32,-18,-11,2,27,32,39,51]){
      const z=channel(x)-range(.65,1.35)
      sit(x,z,pick([-1.5,1.5]),range(.7,1.12),undefined,x%3===0)
    }
  })
  group(feast,()=>{
    for(const [x,z] of [[-38,4.5],[-27,2],[-17,6],[-89,-3],[12,-4],[-59,-6],[49,7]]){
      const y=bed(x,z)
      for(let j=0;j<10;j++){
        const a=j*tau/10+range(-.052,.052),r=range(1.18,1.49),u=x+r*sin(a),v=z+r*cos(a)
        if(j!==8)sit(u,v,PI+a+range(-.34,.34),range(.64,1.18),undefined,j%5===0)
        beam([x+.46*sin(a),y,z+.46*cos(a)],[x,y+.28,z],.086,dark)
        part('flame',x+.165*sin(a),y+.38,z+.165*cos(a),.16,range(.42,.85),.16,pick([gold,0xff6422,0xffb12a]),a,-.21)
      }
      const light=new T.PointLight(0xff8833,9.5,6,1.7)
      light.position.set(x,y+.78,z);feast.add(light)
    }
  })
  for(let i=0;i<1200;i++){
    const x=range(west+4,east-4),z=channel(x)+range(-1,1)*section(x).w,h=bed(x,z)
    if(abs(z-channel(x))<1.9||h< -2.69||x<dockWest+1.4||x>dockEast-1.4)continue
    const w=range(.16,.78),d=range(.18,.65)
    if(seats.every(([u,v])=>hypot(x-u,z-v)>max(w,d)+.47)){
      part('pebble',x,h-.11,z,w,range(.14,.35),d,pick(rock),rnd()*PI)
    }
  }
}

// 沿旧版真实岸线取切向，摊棚和树根各随所在岛落地，给码头、短渡、坡口让位。
function shoreDetails(){
  for(const i of [0,1]){
    for(let j=0;j<360;j++){
      if(j%5===0)continue
      const a=tau*(j+.5)/360
      const [x,,z]=coast(i,a)
      if(i===1&&wharf(x,z))continue
      if(!i&&x<199&&abs(z-court[1])<8)continue
      if(abs(x)<225&&abs(z)<84)continue
      if(i===0&&a>3.67&&a<5.22)continue
      const [x0,,z0]=coast(i,a-.002),[x1,,z1]=coast(i,a+.002)
      const yaw=-Math.atan2(z1-z0,x1-x0)
      const u=x+sin(yaw)*2.24,v=z+cos(yaw)*2.24
      const y=ground(i,u,v)
      local(u,y,v,yaw,()=>{
        if(rnd()<(i===0?.55:.23)){
          grove(0,0,0,range(4.8,8.6))
        }else if(rnd()<.66){
          for(const k of [-1,1])post(k*2,0,.68,.12,2.42,dark)
          box(0,2.5,0,4.85,.14,2.95,pick([0xe97943,0x24867f,0xf7b652,cream,red]),0,.14)
          box(0,.37,0,3.7,.74,1.5,wood)
          lantern(1.83,1.8,.97,.27)
        }
      })
    }
  }
  // 西北小岛的老树从临江岩缝扎根，船靠在树荫下。
  const x=nap[0]-1.3,z=nap[1]-11
  for(let j=0;j<23;j++){
    const a=j*tau/23,u=x+cos(a)*4.1,v=z+sin(a)*3.4
    if(radius(2,u,v)>1)continue
    const y=ground(2,u,v)
    beam([x,3.8,z],[u,y,v],.38,0x66402b)
    part('crown',u,y-.22,v,1.12,.64,.96,pick(rock),a)
  }
}
