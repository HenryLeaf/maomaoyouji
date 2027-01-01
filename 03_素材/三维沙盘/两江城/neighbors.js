import {fittings,courtyard} from './fittings.js'
import {openHouse,stock} from './lodging.js'
import {cat} from './cats.js'
import {address} from './joinery.js'
import {ground,islands} from './basin.js'
import {box,part,post,beam,detail,local,tree,lantern,leaf,blossom,stone,wood,slate,red,dark,cream,gold} from './model.js'
import {crate} from './harbor.js'
import {roofSupport,platform} from './walking.js'

const {PI,sin,cos,abs,floor}=Math
const cloth=[0x217b73,0xf2b252,0xd14d30,0xf1deb0,0x415e7c,0x9b4536,0x518269]
const flowers=[0xff8966,0xffca62,0xf7eacc,0xeb7999]
const potware=[0x478c89,0x935339,0x214e68,0xd89c60]
// 按宅址取样，调整一户时不让整条街的颜色跟着换。
function roll(j,k){
  const v=sin(j*71.57+k*32.099+.7)*43187
  return v-floor(v)
}
export function pot(x,y,z,n){
  const h=.16+n%3*.054
  post(x,y,z,h*.57,h,potware[n%4])
  post(x,y+h*.8,z,h*.65,.049,potware[n%4])
  for(let j=0;j<3;j++){
    const u=x+.11*sin(j*2.1),v=z+.096*cos(j*2.1)
    part('crown',u,y+h+.04,v,.105,.12,.11,leaf[(j+n)%4])
    if(n%3)part('crown',u,y+h+.13,v,.061,.058,.071,flowers[n%4])
  }
}
export function stall(x,y,z,n,bin=null){
  if(bin==null||bin===-1)box(x,y+.075,z,1.58,.15,.49,wood)
  for(let j=0;j<3;j++){
    if(bin!=null&&j!==bin)continue
    const u=x+(j-1)*.48
    if(n%3===0){pot(u,y+.15,z,n+j);continue}
    post(u,y+.15,z,.206,.096,0xad723d)
    post(u,y+.245,z,.18,.012,dark)
    for(let k=0;k<4;k++){
      const v=u+.083*(k%2?1:-1),w=z+.076*(k>1?1:-1)
      if(n%3===1){
        part('crown',v,y+.293,w,.051,.046,.108,0xb4c4b0,.38)
        part('tip',v+.041,y+.288,w+.094,.049,.071,.035,slate,0,PI/2)
      }else part('crown',v,y+.307,w,.084,.067,.086,[gold,red,0x799549][j])
    }
  }
}
export function shade(x,y,z,w,d,c){
  // 两段风帆从墙檐斜挑到前杆，中间略下垂。
  for(const k of [-1,1]){
    const rise=k<0?.25:.197
    box(x,y-.08+rise/2,z+k*d/4,w,.036,Math.hypot(d/2,rise)+.006,c,0,-k*Math.atan2(rise,d/2))
    post(x+k*(w/2-.07),0,z+d*.47,.041,y+.17,dark)
  }
  box(x,y+.117,z+d*.48,w+.09,.065,.063,wood)
  box(x,y+.024,z+d*.49,w,.158,.027,c)
}
function stepDown(x,y,z,yaw,u){
  const a=x+cos(yaw)*u+sin(yaw)*4.05,b=z-sin(yaw)*u+cos(yaw)*4.05
  const delta=y-ground(0,a,b)
  if(delta<.08)return
  const count=Math.min(13,Math.ceil(delta/.081))
  for(let l=0;l<count;l++){
    const h=-delta*(l+.5)/count
    box(u,h-.129,3.21+.86*(l+.5)/count,.94,.26,.86/count+.004,l%2?stone:0xc4aa83)
  }
}

export function front(i,site,height,rise,roof){
  const {x,y,z,w,j,k,angle,shop,slope}=site
  const n=floor(roll(j,k)*997),wide=w/2-.23
  const color=cloth[(floor((z+860)/84)+n%3)%cloth.length]
  const door=(n%3-1)*w*.26
  address(i,site,height,rise,roof,door)
  const porch=shop||n%4!==0
  const deck=porch?3.05:2.84
  const outside=y+.26-ground(i,x+sin(angle)*3.1,z+cos(angle)*3.1)
  const high=i===0&&slope>.23
  if(shop||n%5===0){
    box(0,1.23,2.96,w+.21,.098,1.32,shop?color:roof,0,.143)
    for(const k of [-1,1])post(wide*k,-.08,3.36,.059,1.32,dark)
  }
  const landing=high||shop||n%8===2
  if(landing){
    box(0,-.107,deck,w-.05,.215,porch?1.12:.7,high?0xa76236:wood)
    if(high)for(const k of [-1,1])post(wide*k,-4.6,3.38,.085,4.6,dark)
  }else box(door,-.09,2.89,1.32,.18,.82,stone)
  // 坡上错落的晒台接到宽脊，留下穿过树荫的空段。
  if(i===0&&(n%6===0||high&&n%4===1)){
    const h=height+rise+.09
    const span=w*.75
    box(0,h,0,span,.13,1.94,0xb56836)
    detail(()=>{
      for(let a=0;a<7;a++)box(0,h+.073,(a-3)*.273,span,.02,.26,a%2?wood:0xc07e4b)
      for(const k of [-1,1])for(const s of [-1,1])post(k*(span/2-.09),height,s*.86,.052,rise+.32,dark)
    })
    if(n%24===0)cat(.25,h+.086,.21,.51*n,.4,undefined,n%48===0)
  }
  detail(()=>{
    // 错开门扇和低窗，留出实木卧台。
    box(door,.35,2.524,.64,.7,.08,dark)
    box(door,.297,2.576,.424,.58,.039,n%3===0?0x392d27:wood)
    box(door,.749,2.69,1.04,.077,.49,roof,0,.12)
    box(door-.28,.352,2.596,.039,.68,.043,0xda8c4a)
    box(-wide,.7,2.518,.11,1.42,.099,dark)
    box(wide,.7,2.518,.11,1.42,.099,dark)
    if(i===0&&porch)stepDown(x,y+.26,z,angle,door)
    else if(!high)for(let m=0;m<3;m++)box(door,-.12-.072*m,3.29+.132*m,.86,.16,.14,stone)
    if(shop||n%4===1){
      lantern(wide-.32,.867,3.16,.106)
      for(let m=0;m<3;m++)box(door+(m-1)*.22,.566,2.796,.212,.294,.021,color)
    }
    if(n%4===0)box(-door||1.47,.28,2.6,1.36,.098,.35,wood)
    if(shop){
      const u=door>0?-1.38:1.38
      if(n%5<3)stall(u,0,3.19,n)
      else for(let m=0;m<3;m++)crate(u+.59*m,0,3.18,.5)
    }else if(n%5===2&&porch)pot(door+.46,.004,2.83,n)
    if(high&&outside>.2){
      for(const k of [-1,1]){
        const end=k*wide
        post(end,0,3.31,.046,.43,wood)
        if(abs(door-end)>1.66)box(end-k*.72,.4,3.31,1.51,.062,.075,wood)
        if(abs(door-end)>2.01)pot(end-k*.42,.006,2.91,n+1)
      }
    }
  })
  if(outside>.08&&(n%29===5||high&&j===8&&k===-4)){
    const u=shop?(door>0?1:-1)*2:door
    cat(u,0,shop?3.19:2.961,.86*sin(j),n%2?.41:.346,undefined,n%3===0)
  }
}

export function garden(i,site,y){
  const {x,z,j,k,slope}=site,n=floor(roll(j,k)*271)
  if(slope>.37||n%4!==1||site.w<7.45)return false
  const h=y+.29+slope*2
  local(x,h,z,site.angle,()=>{
    box(0,-1.12,0,7.46,2.24,5.6,stone)
    box(0,-.039,0,7.48,.086,5.62,i?0xd6ab75:0xd8bd8f)
    if(i===0){
      tree(-1.61,0,-.15,6+n%6,n%5?leaf:blossom,n%4===1&&n%7===0)
      box(-1.61,.12,.94,2.84,.24,.86,wood)
      for(const k of [-1,1]){
        box(3.46*k,.398,0,.22,.8,5.6,cream)
        box(3.46*k,.845,0,.34,.14,5.8,slate)
      }
      if(n%3===0)cat(-1.44,.24,1.04,.7,.4,undefined,true)
    }else{
      shade(-1.46,1.53,.13,3.61,3.8,cloth[n%7])
      for(const k of [-1,1])post(-1.46+k*1.73,0,-1.68,.056,1.68,wood)
      for(let l=0;l<4;l++)crate(1.3+(l%2)*.79,0,-1.21+floor(l/2)*.71,.75)
      if(n%3===0)cat(-1.46,0,1.44,1.68,.38)
    }
    detail(()=>{
      if(i)stall(-1.46,0,1.32,n)
      else for(let m=0;m<3;m++)pot(2,.01,.61*m-.51,n+m)
    })
  })
  return true
}

export function streetFronts(sites){
  return sites.map((s,j)=>{
    if(!s.n||j<2)return s
    const gap=roll(j,14)**1.55*1.96
    const w=6.36+2.48*roll(j,3)
    const z=s.z+(s.angle?gap:-gap)
    return {...s,x:s.x+(roll(j,2)-.5)*.88,z,w,gap}
  })
}

export function streetLife(sites){
  const base=islands[4]
  // 摊前和树院留出不同宽度的空地，中间一线始终可以走通。
  for(const [u,v,a,s,fur,rest] of [
    [-97,-1.43,1.4,.37,6],[-83,.93,-1.38,.41,3],[-64,1.1,.43,.42,1,true],
    [-46,-1.18,2.36,.37,4],[-33,.94,-1.6,.41,2],[-32.43,1.25,-2,.29,7],
    [-14,-1.2,.27,.43,0,true],[9,.89,1.94,.34,3],[22,-1,-.65,.39,1],
    [39,1.34,-1.21,.42,5,true],[55,-1.18,.76,.37,7],[57.42,.88,-1.79,.425,3],
    [63,1.11,-2.56,.36,2],[78,-1.61,2.19,.32,4,true],[96,-.93,1.44,.43,0],
    [98,1.27,-2.53,.376,1],[117,-1.22,.77,.38,6],[128,.95,-1.46,.41,7],
    [141,1.22,1.51,.358,4,true]
  ])cat(base.x+u,4.11,base.z+v,a,s,fur,rest)
  for(const [j,s] of sites.entries()){
    const n=floor(roll(j,71)*91)
    if(!s.n){
      platform(s.x,4.11,s.z,7.5,6.22)
      local(s.x,4.11,s.z,s.angle,()=>{
        box(0,-.33,0,7.5,.66,6.22,0xb27b45)
        // 树院临街的空处接宽石沿，边角下面砌退台，露出的土坡种草。
        for(const k of [-1,1]){
          const edge=k*4.146,run=1.39
          box(edge,-.504,2.409,.801,1.008,run,stone)
          platform(s.x+edge,4.11,s.z+(s.angle?-1:1)*2.409,.801,run)
          for(let m=0;m<5;m++){
            const u=k*(3.83+m*.068),v=1.59-.386*m
            box(u,-.555-.043*m,v,.201+.134*m,1.083-.084*m,.389,0x996437)
            for(let b=0;b<4;b++)part('crown',u+.046*sin(b*3),-.069*m+.028,v+.075*b-.114,.132,.146,.114,leaf[(m+b)%4])
          }
          if(s.x<-370&&s.x>-390&&k===1)lantern(1.394,.729,3.084,.113)
        }
        for(const k of [-1,1]){
          post(k*1.67,0,2.41,.072,1.42,dark)
          lantern(k*1.67,1.39,2.41,.173)
        }
        box(0,.11,0,1.96,.22,1.79,0x8a5331)
        for(let m=0;m<6;m++)part('crown',.8*sin(m),.31,.76*cos(m),.43,.23,.37,leaf[m])
        for(const k of [-1,1])box(k*2.75,.071,1.36,1.48,.14,.71,wood)
        for(let m=0;m<4;m++)pot(-3+.57*m,0,2.59,n+m)
        cat(2.61,.142,1.34,-.61,.41,undefined,true)
        // 树院后侧顺坡下江，保留院中望出去的空隙。
        const loop=s.z<834&&s.x>=-386&&s.x<=-375
        if(loop){
          const {drop,span,steps}=courtyard,run=fittings.run
          const rest=(span-steps*run)/3
          const slab=(u,h,offset,w,len,c)=>{
            box(u,h-.085,-3.1-offset,w,.17,len+.002,c)
            platform(s.x+u,4.11+h,s.z-3.1-offset,w,len+.002)
          }
          // 靠院墙搭缓坡，右边两段短梯，中腰可以歇脚。
          for(let i=0;i<steps;i++){
            const h=-(i+1)*drop/steps,z=rest*(i<steps/2?1:2)+(i+.5)*run
            slab(1.37,h,z,1.06,run,i%2?0xbc8654:wood)
            if(i%4===1)box(1.74,h+.002,-3.1-z,.123,.004,run*.78,0xffd577)
          }
          for(let k=0;k<=2;k++){
            const z=rest/2+k*(span-rest)/2
            slab(1.37,-k*drop/2,z,1.06,rest,wood)
            for(const x of [.15,1.85])post(x,-2,-3.1-z,.047,2.31-k*drop/2,dark)
            if(k!==1)lantern(1.85,.37-k*drop/2,-3.1-z,.093)
          }
          for(let i=0;i<100;i++){
            const t=(i+.5)/100
            slab(.47,-drop*t,span*t,.74,span/100,i%5===0?0x8e5834:0xab7548)
          }
        }else for(let l=0;l<16;l++){
          const h=-.16*l
          box(1,h-.111,-3.33-l*.46,1.8,.22,.47,wood)
          platform(s.x+(s.angle?-1:1),4.11+h,s.z+(s.angle?1:-1)*(3.33+l*.46),1.8,.47)
        }
      })
      continue
    }
    local(s.x,4.11,s.z,s.angle,()=>{
      const color=cloth[n%7],u=(j%2?1:-1)*Math.min(2.23,s.w*.5-1.62)
      if(s.gap){
        box(0,-.394,2.88+s.gap/2,s.w+.26,.778,.84+s.gap,n%3?0xc6a17a:0x99582f)
        platform(s.x,4.1,s.z+(s.angle?-1:1)*(2.88+s.gap/2),s.w+.26,.84+s.gap)
        if(s.gap>1.25){
          const a=s.w*.5-.67
          tree(a,-.09,3.82,3.36,n%3?leaf:blossom)
          for(let m=0;m<3;m++)pot(a-.43*m,0,4.25,n+m)
        }
      }
      if(j>6&&n%3!==0){
        shade(u,1.209,3.11,3.63,1.28,color)
        if(s.x>-310||openHouse(s)){
          local(u,0,3.044,0,()=>stock(s,bin=>stall(0,0,0,j%2?1:2,bin)))
        }else stall(u,0,3.044,n)
        if(j%3===0)cat(-u,.002,3.14,.41*n,.392)
      }else{
        box(u,.118,2.923,2,.231,.69,wood)
        if(n%2)cat(u,.235,2.972,.61*n,.39,undefined,true)
        else for(let k=0;k<3;k++)pot(u+.56*(k-1),.238,2.96,n+k)
      }
      if(j>4&&!openHouse(s)){
        box(0,1.301,2.91,1.52,.045,.05,dark)
        for(let k=-2;k<=2;k++)box(.244*k,1.071,2.91,.226,.447,.03,color,0,.08)
        for(let a=0;a<4;a++)box(0,.103-.038*a,2.61+a*.144,1.21,.053,.15,0xb57c4c)
      }
      if(j>10&&j%4===1){
        for(const k of [-1,1])box(-u+k*1.4,1.54,2.92,.043,.05,.89,wood)
        box(-u,1.54,3.34,2.99,.042,.048,wood)
        for(let k=-2;k<=2;k++)box(-u+.57*k,1.17,3.34,.44,.68-.084*(k%3),.029,cloth[(n+k+7)%7],0,.095)
      }
    })
  }
}

// 只连相邻、檐距较近的两户。路板两头压在脊木上，太陡或相隔一条主路就断开。
export function roofPaths(homes){
  const addresses=new Map(homes.map(s=>[[s.j,s.k].join(','),s]))
  function end(s,side){
    const a=s.axis
    return [s.x+side*cos(a)*s.w*.214,s.y+.26+s.n*1.6+(s.n===1?1.1:1.3)+.176,s.z-side*sin(a)*s.w*.214]
  }
  const linked=new Set()
  let count=0
  for(const s of homes){
    const t=addresses.get(s.j+','+(s.k+1))
    if(!t||s.district>=0&&roll(s.j-4,s.k)>.78)continue
    const a=end(s,1),b=end(t,-1)
    if(abs(a[1]-b[1])>1.45)continue
    for(const home of [s,t]){
      if(linked.has(home))continue
      linked.add(home)
      const [x,y,z]=end(home,0)
      roofSupport(end(home,-1),end(home,1))
      box(x,y-.058,z,home.w*.45,.113,.68,wood,home.angle)
    }
    count++
    roofSupport(a,b)
    const length=Math.hypot(b[0]-a[0],b[2]-a[2]),yaw=-Math.atan2(b[2]-a[2],b[0]-a[0])
    const angle=Math.atan2(b[1]-a[1],length)
    box((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,length/cos(angle)+.17,.097,.64,0xac6842,yaw,0,angle)
    for(const [x,y,z] of [a,b])box(x,y-.081,z,1.2,.16,1.04,wood,yaw)
    if(count%17===0||s.x>607&&s.x<613&&s.z>280&&s.z<284){
      cat(a[0]+(b[0]-a[0])*.28,a[1]+(b[1]-a[1])*.28+.065,a[2]+(b[2]-a[2])*.28,yaw,.372,3)
    }
    detail(()=>{
      for(let n=1;n<length/.28;n++){
        const t=n*.28/length
        box(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+.05,a[2]+(b[2]-a[2])*t,.043,.025,.64,dark,yaw,0,angle)
      }
    })
  }
  return count
}

// 沿巷能从摊台前通过。旧帆下沿抬高，相邻两铺有的共用一面，有的各自揭篷。
export function traders(homes){
  const sites=new Map(homes.map(s=>[[s.j,s.k].join(','),s]))
  for(const s of homes){
    if(s.district<0?s.j!==8:!s.shop||s.j%2!==0)continue
    const t=sites.get((s.j+1)+','+s.k)
    if(!t||!t.shop||Math.abs(t.y-s.y)>1.05||Math.hypot(t.x-s.x,t.z-s.z)>11.85&&s.district>=0)continue
    const x=(s.x+t.x)/2,y=(s.y+t.y)/2,z=(s.z+t.z)/2
    const n=floor(roll(s.k,s.j+6)*431)
    local(x,y,z,s.angle,()=>{
      box(-.83,-.27,(n%2?1:-1)*2.76,5.31,1.06,1.18,0xa5683d)
      if(n%4===1||s.j===8&&s.k===-3){
        const sail=[cream,0xd09455,0x54918a][n%3]
        const width=4.25+n%3
        for(const k of [-1,1]){
          box(0,1.91,k*1.46,width,.022,2.969,sail,0,-k*.182)
          for(const u of [-1,1]){
            post(u*width/2,-.23,k*2.91,.056,2.58,dark)
            beam([u*width/2,2.2,k*2.91],[u*width/2,2.51,k*3.88],.029,dark)
          }
        }
      }
      detail(()=>{
        const sign=n%2?1:-1
        for(let j=0;j<3;j++)post(-2.53+j*.33,.297,sign*2.51,.14,.225,j===2?0xa95b36:0xbf9660)
        box(-2.18,.205,sign*2.51,1.19,.189,.55,wood)
        if(n%3===0)pot(.64,.25,sign*2.47,n)
      })
      if(n%4!==0||s.j===8&&s.k===-3)cat(-1.22,.26,n%2?2.91:-2.91,-.14*n,.415,undefined,n%3===1)
    })
  }
}
