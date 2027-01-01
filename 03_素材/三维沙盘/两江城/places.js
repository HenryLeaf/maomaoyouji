import {fittings} from './fittings.js'
// 近景的铺地与通行面用同一组尺寸，坐标和高度都按米。
import {box,beam,bough,part,post,local,tree,lantern,leaf,blossom,stone,wood,cream,slate,gold,dark,detail} from './model.js'
import {court,courtLevel,market} from './districts.js'
import {ground,coast} from './basin.js'
import {cat} from './cats.js'
import {pot,stall,shade} from './neighbors.js'
import {crate} from './harbor.js'
import {platform} from './walking.js'
const {PI,cos,sin}=Math
const sail=[0x247874,0xe6a44a,0xb6422a,0xffdda5,0x33627f,0xc7673c]

function level(x,h,z,w,d,color,thickness=.24){
  box(x,h-thickness/2,z,w,thickness,d,color)
  platform(x,h,z,w,d)
}

export function oldGrove(){
  const [x,z]=court,h=courtLevel
  level(x,h,z,22,22,0xb9a486,2.55)
  // 四级踏步上去是同一面卧台。树枝伸过墙，树根之间还留有走道。
  local(x,h,z,0,()=>{
    tree(0,0,0,18,leaf,true)
    for(let m=0;m<11;m++){
      const a=m*2*PI/11+.15*sin(m*3.77),r=1.82+.56*sin(m*7)
      const u=cos(a)*r,v=sin(a)*r
      const elbow=[.74*cos(a),.85+sin(a*6)*.37,.74*sin(a)]
      const bark=[0x583422,0x764832,0x613a24][m%3]
      bough(elbow,[.44*cos(a+.6),3.65+.89*sin(m),.56*sin(a+.6)],.46,bark)
      bough(elbow,[u,.07,v],.51,bark)
      bough([u*.94,.1,v*.94],[u*1.35,-.09,v*1.32],.26,bark)
      for(let j=0;j<7;j++){
        const t=.17+.12*j
        part('crown',u*t+.42*cos(j),.045,v*t+.37*sin(j),.29,.154,.267,leaf[(m+j)%6],a+j)
      }
      if(m%2===0){
        bough([0,1.72,0],[u*1.46,3.69,v*1.46],.43,dark)
        bough([u*1.46,3.67,v*1.46],[u*2.38,4.67,v*2.38],.24,dark)
        part('crown',u*2.37,5.08,v*2.4,2.38,1.26,2.87,leaf[(m+1)%6],a)
      }
    }
    for(const a of [-1.12,-.29,.57,1.47,2.42,3.44,4.12]){
      local(3.49*sin(a),0,3.49*cos(a),a,()=>{
        box(0,.114,0,2.44,.228,.79,wood)
        for(let k=0;k<5;k++)box(0,.235,.15*(k-2),2.49,.022,.14,k%2?0xc18655:0xae6b42)
        if(a>0)pot(.98,.25,0,Math.round(a*10))
      })
    }
    cat(-3.14,.246,1.52,-1.12,.42,0,true)
    cat(-.96,.246,3.34,.18,.4,2)
    cat(.91,0,4.43,-1.69,.32,6)
    cat(3.44,.246,.35,1.6,.37,3,true)
    // 院墙从食台两端收住，过檐下还可绕去后巷。
    for(const k of [-1,1]){
      const v=k*5.86
      box(-11,.43,v,.22,.86,6.19,cream)
      box(-11,.89,v,.4,.12,6.38,slate)
      post(-11,0,2.67*k,.105,1.54,dark)
      lantern(-10.92,1.36,2.37*k,.135)
      box(-.6,1.71,k*7.84,17.83,.107,2.16,slate,0,-k*.143)
      for(let j=0;j<6;j++){
        const u=-8.8+3.38*j
        post(u,0,k*6.97,.081,1.62,wood)
        if(j%2===0)lantern(u+.24,1.28,k*6.97,.144)
      }
    }
    const {rise,run}=fittings,h4=4*rise
    box(-5.25,(h4-.022)/2,-6.51,3.82,h4-.022,1.48,wood)
    for(let m=0;m<4;m++){
      const step=(m+1)*rise
      box(-5.64,step/2,-5.77+(3.5-m)*run,1.31,step,run,0xd1b993)
    }
    for(let m=0;m<8;m++)box(-5.25,h4-.011,-5.89-.18*m,3.86,.022,.17,m%3?0xc58449:0x98532e)
    cat(-4.68,h4,-6.11,-1.1,.43,1,true)
    for(let j=0;j<3;j++)pot(-6.89,h4,-6.04-j*.41,6+j)
    box(-10.46,.14,3.31,1.38,.28,.79,wood)
    for(let j=0;j<2;j++){
      post(-10.27,.28,3.12+j*.37,.158,.064,0x458888)
      post(-10.27,.344,3.12+j*.37,.14,.013,cream)
    }
    cat(-9.85,0,3.77,-2.33,.4,7)
    // 铺石随根脚收边，树影下有几丛被风吹到一起的落叶。
    detail(()=>{
      for(let j=-10;j<=10;j++)for(let k=-7;k<=7;k++){
        const r=Math.hypot(j,k)
        if(r<2.9||r>7.28&&Math.abs(k)>1)continue
        box(j+.26*sin(k*14),.001,k,.987,.008,.982,[0xd1bd97,0xc4ad8f,0xcab497][Math.abs(j+k*2)%3])
      }
      for(let m=0;m<183;m++){
        const a=m*3.71,r=1.9+5*(.5+.49*sin(m*42))**2
        part('crown',r*sin(a),.012,r*cos(a),.046,.014,.097,[gold,0xab7031,leaf[5],0xd3883d][m%4],a*3)
      }
    })
  })
  for(let j=0;j<65;j++){
    const t=(j+.5)/65,u=x-47+36*t,y=2.41+(h-2.41)*t
    level(u,y,z,36/65+.002,3.93,j%4?0xbba688:0xccb999,1.78)
    if(j%7===0)for(const k of [-1,1]){
      post(u,y-.9,z+2.09*k,.116,1.6,wood)
      if(j%3===0)lantern(u,y+.76,z+2.09*k,.147)
    }
  }
  for(let j=0;j<28;j++){
    const a=j*2.4,r=31+4*sin(j*7.1),u=x+r*sin(a),v=z+r*cos(a)
    if(u<x&&Math.abs(v-z)<6)continue
    tree(u,ground(0,u,v),v,6+2*cos(a*4),j%4?leaf:blossom)
  }
}

// 三进货院。背巷让住户出入，货物沿中缝直接抬到船湾。
export function exchange(){
  const [cx,z]=market
  for(let l=-1;l<=1;l++){
    const x=cx+l*24,h=8.58+l*.96
    level(x,h,z,24,17.82,0xb98150,2.8)
    detail(()=>{
      for(let j=0;j<60;j++)box(x-11.8+.4*j,h+.002,z,.391,.01,17.82,j%5?0xc28a53:0xd8a76b)
    })
    for(const side of [-1,1]){
      const gap=side===1&&l===0
      for(let j=0;j<5;j++){
        const n=10+l*4+side+j
        const u=x-9.53+j*4.72
        if(j===2&&l!==0||gap&&j===3){
          tree(u,h,z+side*6,6.1,j%2?blossom:leaf)
          continue
        }
        local(u,h,z+side*(4.22+.61*sin(j+l)),side===1?PI:0,()=>{
          const tint=sail[n%6]
          shade(0,1.59,0,4.17,3.79,tint)
          for(const k of [-1,1])post(k*2.02,0,-1.86,.055,1.79,dark)
          lantern(1.68,1.28,1.79,.132)
          for(let j=-3;j<4;j++)box(j*.55,1.46,1.846,.471,.29,.044,j%2?tint:cream)
          stall(-.74,0,1.47,n)
          if(n%4===1)stall(.99,0,1.47,n+1)
          else{
            crate(1.07,0,1.46,.52)
            cat(1.07,.375,1.46,.54,.39,n%8,n%3===1)
          }
          for(let j=0;j<3;j++)crate(-1.42+.61*j,0,-1.37,.57)
          if(n%3===1)cat(-.97,0,2.19,2.68,.369,undefined)
        })
      }
    }
    for(let m=0;m<8;m++){
      level(x-13.875+m*.25,h-(8-m)*.12,z,.251,4.12,m%2?stone:0xd5bd94,1.26)
    }
  }
  const landing=ground(1,-554,z)+.15
  for(let j=0;j<36;j++)level(-547+(j+.5)*8/36,landing+(6.66-landing)*(j+.5)/36,z,8/36+.001,4,stone,.59)
  // 两家铺面之间牵晾绳，鱼干让出中间。装鱼的木筐靠着货箱搁。
  for(const [u,h] of [[-529,7.62],[-504,8.58],[-497,8.58],[-473,9.54]]){
    local(u,h,z,0,()=>{
      const point=i=>[0,1.98+.014*i*i,i*.41]
      for(const s of [-1,1]){
        post(0,0,s*3.32,.047,3.01,dark)
        lantern(0,2.18,s*2.24,.176)
        beam([0,1.73,s*3.32],[0,2.5,s*2.49],.067,wood)
      }
      for(let j=-8;j<8;j++){
        beam(point(j),point(j+1),.026,wood)
        if(Math.abs(j)<4)continue
        local(...point(j),.68*j,()=>{
          part('tip',0,-.078,0,.089,.146,.044,0xb57a54,0,0,PI)
          part('dot',0,-.29,0,.081,.194,.047,0xe1b775)
          part('dot',.027,-.399,.031,.018,.018,.018,dark)
        })
      }
    })
  }
  for(const [u,v] of [[-503.16,171.23],[-506.28,174.96],[-493.88,170.87]]){
    crate(u,8.59,v,.569)
    cat(u,9.001,v,1.07,.4,2)
    for(let j=0;j<3;j++){
      post(u-.54-j*.45,8.59,v,.198,.243,wood)
      part('rim',u-.54-j*.45,8.835,v,.191,.191,.191,cream,0,PI/2)
    }
  }
}

// 街岛中段两处相邻的树院，沿背水廊相通。檐绳避开街口望江的视线。
export function backLane(sites){
  level(-379.65,3.16,819.47,12.58,1.98,wood)
  for(let m=0;m<46;m++)box(-385.8+m*.273,3.16,819.47,.264,.017,1.98,m%2?0xae6a41:0xc88751)
  for(let j=0;j<6;j++){
    const x=-385.76+j*2.44
    post(x,.67,818.64,.068,2.96,dark)
    if(j===0){
      box(x+.658,3.53,818.64,1.316,.047,.064,dark)
      box(x+2.358,3.53,818.64,.164,.047,.064,dark)
    }else if(j<5)box(x+1.22,3.53,818.64,2.44,.047,.064,dark)
    if(j===0||j===5)continue
    post(x,2.13,820.25,.075,2.62,wood)
    beam([x,4.06,820.25],[x,4.59,819.52],.054,wood)
    if(j%2)lantern(x,4.39,819.48,.157)
  }
  // 小挑台从栏间探出岸沿，蹲在前端能看到水痕。
  for(let j=0;j<17;j++)box(-383.964,3.126,818.52-.184*j,1.03,.077,.179,j%3?wood:0xa26038)
  platform(-383.964,3.16,817.034,1.022,3.197)
  for(const k of [-1,1]){
    const u=-383.964+k*.473
    box(u,3.02,817.031,.085,.133,3.24,dark)
    for(const v of [815.646,817.028,818.536])post(u,1.142,v,.047,2.368,dark)
    box(u,3.493,817.042,.052,.054,2.991,wood)
  }
  lantern(-384.435,3.686,815.649,.125)
  // 靠水的旧测水桩；横档染色一面朝廊，退水才露出下半截。
  for(const a of [-383.51,-376.13]){
    post(a,-3,812.46,.127,6.59,wood)
    for(let i=0;i<29;i++)box(a,-2.55+i*.2,812.59,i%5?.106:.221,i%5?.038:.066,.026,i%5?cream:0xe8592c)
    for(let i=0;i<4;i++)part('rim',a,3.356+.044*i,812.46,.138,.126,.138,0xe1c078,0,PI/2)
  }
  for(const a of [-385,-374.3]){
    post(a+.83,2.41,820.922,.062,1.85,wood)
    lantern(a+.83,4.339,820.922,.122)
    beam([a+.83,3.28,820.922],[a+.75,3.31,819.77],.071,dark)
  }
  box(-379.66,4.72,819.83,8.68,.105,1.98,slate,0,-.096)
  box(-379.66,3.22,819.94,3.78,.12,.63,wood)
  cat(-380.64,3.28,819.81,-2.42,.392,3)
  cat(-379.74,3.28,819.94,2.98,.375,5,true)
  lantern(-379.33,3.767,820.176,.118)
  for(let j=0;j<4;j++)pot(-378.36+j*.38,3.17,818.84,j+4)
  for(let j=2;j<sites.length;j+=2){
    const a=sites[j],b=sites[j+1]
    if(!a.n||!b.n||j%10!==2&&j%8!==4)continue
    const y=6.61+.34*sin(j)
    const anchor=(s,k)=>{
      const x=s.x+(k>0?.63:-.93),z=s.z-k*2.77
      post(x,4.12,z,.053,y-3.94,dark)
      return [x,z]
    }
    const [x,z]=anchor(a,-1),[u,v]=anchor(b,1)
    const pt=t=>[x+(u-x)*t,y-1.87*t*(1-t),z+(v-z)*t]
    for(let m=0;m<12;m++){
      beam(pt(m/12),pt((m+1)/12),.024,dark)
      const [p,q,r]=pt(m/12)
      if(j%3===1&&m>1&&m<11)box(p,q-.161,r,.037,.31+.15*sin(m),.39,sail[(m+j)%6],.07)
      else if(m%3===0&&m)lantern(p,q-.21,r,.149)
    }
  }
}

// 散岛的宅地仍依旧图顺序，门前有深浅不同的小院。两座小岛分别留林荫和苇岸。
export function hamlet(i,sites){
  return sites.map((site,j)=>{
    const phase=2.48*j+.32*i
    const x=site.x+1.21*sin(phase)
    const z=site.z+cos(site.angle)*(1.82*cos(phase)-.95)
    const y=ground(i,x,z)
    const angle=site.angle+.25*sin(j*1.13)
    const w=5.86+1.02*cos(phase)
    local(x,y+.26,z,angle,()=>{
      const depth=2.87-1.68*cos(phase)
      box(0,-.58,2.51+depth/2,w,1.13,depth,j%3?0xb9956f:wood)
      for(const k of [-1,1]){
        box((w/2-.06)*k,.104,2.5+depth/2,.11,.22,depth,wood)
        for(let m=0;m<3;m++)pot(k*(w/2-.49),0,2.73+.23*depth*m,j+m)
      }
      if(j%3!==1)cat(.7,-.015,2.93,.72*sin(j),.389,undefined,j%3===0)
      if(j%4===1)tree(1.35,-.23,-4.11,7.6,blossom)
    })
    return {...site,x,y,z,w,angle}
  })
}
export function reedBank(i){
  for(let j=0;j<122;j++){
    const a=j*.0515
    if(Math.abs(cos(a))<.19||sin(a*5+1)<-.42)continue
    const [x,,z]=coast(i,a)
    part('crown',x,1.04,z,2.57,1.8+.84*cos(j*1.94),2.47,j%3?0x82775d:0x9d845f,a)
    if(i===2&&j%3===0)tree(x,1.87,z,9+3*cos(j),leaf,true)
    if(i===3)for(let m=0;m<12;m++){
      const u=x+(2.46+.82*cos(m))*cos(a)+1.13*sin(m)
      const v=z+(2.46+.82*cos(m))*sin(a)+cos(m)
      const h=1.18+.54*sin(m*14+j)
      part('tip',u,h/2-.22,v,.163,h+.61,.163,leaf[(j+m)%6],a,.173)
      if(m%2===0)part('crown',u+.1,h,v+.061,.139,.29,.128,0xdabe75)
    }
  }
}
export function loneLanding(x,z){
  for(let j=0;j<49;j++){
    const u=x+5+sin(j*PI/24)*1.26,v=z+3.32+.28*j
    const h=ground(5,u,v)+.14+Math.max(0,.33-.051*j)
    level(u,h,v,1.75,.29,j%4?stone:0xaf946d,.46)
    if(j%5===0)part('crown',u+1.45,h-.33,v,.87,.52,.76,leaf[j%6])
  }
  for(let j=0;j<18;j++){
    const v=z+17+.284*j,h=2.23-j*.103
    level(x+5,h,v,1.52,.29,wood)
    if(j%5===0)for(const k of [-1,1])post(x+5+.67*k,-3,v,.074,h+3.36,dark)
  }
  lantern(x+5.68,.998,z+21.3,.145)
  for(let j=0;j<16;j++){
    const u=x-6+4.62*sin(j*2.49),v=z-1+3.83*cos(j*2.49)
    part('crown',u,ground(5,u,v),v,1.28,.71,.98,j%2?leaf[j%6]:0x98866d,j)
  }
}
