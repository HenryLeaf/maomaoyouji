import {cat} from './cats.js'
import * as T from 'three'
import {islands,coast,bed,channel,pools} from './map.js'
import {group,summer,winter,feast,world,terrain,range,rnd,pick,part,box,post,beam,ball,wood,dark,red,gold,cream,slate,stone,leaf,blossom,local,tree,house,tile,lantern} from './model.js'
const {PI,cos,sin,abs,max,hypot}=Math
const roofs=[0x335970,0x486374,0x325263,0x3c706a,0x284151,0x556772,0x764841]
const walls=[0xf4d8a2,0xffefcf,0xfffbf1,0xe5a276,0xd57247]
const rock=[0xb6936d,0xc8ac83,0x897860,0xa68d76]
const full=2*PI

// 每层边线与上一层逐点相连，收口在水下。
function rings(n,bands,point){
  const p=[],idx=[],c=[]
  bands.forEach((b,j)=>{
    for(let i=0;i<n;i++){
      const [x,y,z,tint]=point(b,full*i/n)
      p.push(x,y,z)
      new T.Color(tint).toArray(c,c.length)
      if(j){
        const k=j*n+i,l=j*n+(i+1)%n
        idx.push(k-n,l-n,l,k-n,l,k)
      }
    }
  })
  terrain(p,idx,c)
}
function height(i,x,z) {
  const r=hypot((x-i.x)/i.rx,z/i.rz)
  if(abs(x)<100&&abs(z)<43)return 4
  return 4+max(0,.93-r)**1.45*(i.side<0?21:10)+max(0,.96-r)*(2.3*cos(.04*x)+1.25*sin(.06*z)+2)
}
function tower(x,y,z,size,levels,yaw=0){
  local(x,y,z,yaw,()=>{
    box(0,-2,0,size+2,4.6,size+1,stone)
    for(let i=0;i<levels;i++){
      const w=size*(1-.4*i/levels),b=i*4.85
      part('wall',0,b+1.9,0,w,3.8,w*.81,red)
      for(const k of [-1,1])for(const l of [-1,1])post(k*w*.49,b,l*w*.4,.28,3.8,0xb4391f)
      box(0,b+.3,0,w+1,.45,w*.81+1,gold)
      tile(0,b+3.55,0,w+5,w+4,3.2,0x205464,0x713c23)
      for(const k of [-1,1])for(const l of [-1,1]){
        lantern(k*(w/2+1.3),b+3,l*(w/2+1),.42)
        post(k*(w/2+2.3),b+4,l*(w/2+1.8),.12,1,gold)
      }
    }
    post(0,levels*4.85,0,.18,4.8,gold)
    part('dot',0,levels*4.85+3.75,0,.48,.64,.48,gold)
  })
}
function district(i) {
  const old=i.side<0
  rings(192,[0,.18,.33,.49,.63,.75,.86,.96,.99,1,1.02],(r,a)=>{
    const [u,v]=coast(i,a),x=i.x+(u-i.x)*r,z=v*r
    const y=r>1?-2:r===1?3.78:height(i,x,z)
    return [x,y,z,r>1?0x645745:r>=.96?stone:pick([0xab955e,0xb2a073,0xc3a576])]
  })
  let last=[0,0],remaining=0
  for(let j=0;j<=192;j++){
    const a=j/192*full, [x,z]=coast(i,a)
    if(j){
      const dx=x-last[0],dz=z-last[1],yaw=-Math.atan2(dz,dx)
      const X=(x+last[0])/2,Z=(z+last[1])/2,L=hypot(dx,dz)
      if(abs(X)>77||abs(Z)>40){
        box(X,1,Z,L+.33,6.15,2.36,pick(rock),yaw)
        box(X,4.03,Z,L+.38,.36,2.72,stone,yaw)
        remaining-=L
        if(remaining<=0){
          remaining=range(15,37)
          local(X,4.2,Z,yaw+PI,()=>{
            const length=range(8,17)
            box(0,-.54,length/2,range(2.2,4.2),.56,length,wood)
            for(let k=2;k<length;k+=4)for(const s of [-1,1])post(s*1.32,-5,k,.2,5.1,dark)
            post(0,.02,0,.12,3.2,dark)
            lantern(0,3.31,0,.37)
          })
        }
      }
    }
    last=[x,z]
  }
  // 扇区宽度按岸线长度取样。外街靠水，内街顺坡错开。
  const towers=old?[[-154,-31,14,5],[-156,111,11,3],[-248,-80,12,3]]:[[122,38,12,4],[196,-81,13,4],[196,81,11,3]]
  for(const [x,z,w,n] of towers)tower(x,height(i,x,z),z,w,n,.14)
  for(let r=.925;r>.045;r-=.093){
    const count=Math.floor(full*r*(i.rz+i.rx)*.5/(old?12.7:13))
    const offset=rnd()
    for(let j=0;j<count;j++){
      const a=full*(j+offset+range(-.04,.04))/count
      const [u,v]=coast(i,a),f=r+range(-.009,.009)
      const x=i.x+f*(u-i.x),z=f*v,y=height(i,x,z)
      if((abs(x)<100&&abs(z)<46)||towers.some(([tx,tz,w])=>hypot(tx-x,tz-z)<w*.55+5))continue
      const yaw=PI/2-a+range(-.14,.14)
      if(rnd()<(old?.215:.122)){
        tree(x,y,z,range(6,14),rnd()<.27?blossom:leaf)
        continue
      }
      const w=range(7.4,10.6),d=range(6.6,8.75),floors=rnd()<(r>.85?.54:.23)?1:rnd()<.75?2:3
      house(x,y,z,yaw,w,d,floors,pick(walls),pick(roofs),3.8)
      if(rnd()<(old?.41:.21))tree(x+5.7,y,z+4.8,range(4.7,10),rnd()<.23?blossom:leaf)
      if(r>.7&&rnd()<.64)local(x,y,z,yaw,()=>{
        box(0,2.36,d*.5+.83,w*.83,.16,1.8,pick([red,cream,0xd28436,0x227679]),0,.19)
        lantern(w*.38,1.74,d*.5+1.44,.32)
      })
    }
  }
}
function islet(x,z,w,d,h,terrainColor=0x93a944){
  const phase=rnd()*full
  rings(40,[[0,h],[.68,h],[.89,h*.76],[1,h*.36],[1.12,-2]],([r,y],a)=>{
    const m=r*(1+.09*sin(3*a+phase)+.04*sin(7*a))
    return [x+w*cos(a)*m,y,z+d*sin(a)*m,r<.88?terrainColor:r>1?0x736456:pick(rock)]
  })
}
function outlying(){
  islet(-75,-245,13,10,4.5)
  tree(-75,4.5,-245,28,leaf,true)
  islet(85,-250,56,16,4.1)
  for(const side of [-1,1])for(let k=-4;k<=4;k++){
    house(85+k*9.3,4.13,-250+6*side,side<0?0:PI,7.1,6.2,rnd()>.67?2:1,pick(walls),pick(roofs),3.5)
    if(k%2===0)tree(89+k*9.3,4,-250+3*side,6,leaf)
  }
  for(let n=0;n<45;n++){
    const x=41+n*2
    box(x,4.11,-250,1.97,.16,5.48, n%3===0?0xb29c7f:0xd0b697)
    if(n%4===1)for(const sign of [-1,1]){
      post(x,4.15,-250+2.64*sign,.088,2.11,dark)
      lantern(x,6.47,-250+2.64*sign,.235)
    }
  }
  for(const [x,z,a,s] of [[43,1.36,-2,.87],[43.43,-.23,2.14,1.13],[49,-1.5,-.7,1],[53,1.39,-1.45,.86],[66,-.98,2,1.11],[102,1.32,2.8,.73]])cat(x,4.19,z-250,a,s,undefined,x===49)
  islet(-69,220,17,11,3.2,0x7c9c49)
  for(let k=0;k<540;k++){
    const a=rnd()*full,b=Math.sqrt(rnd()),x=-69+17*b*cos(a),z=220+11*b*sin(a)
    const h=range(3.9,6.09)
    beam([x,1,z],[x+.46,h,z],.089,pick([0x867d34,0xae992f,0x99af54]))
    part('dot',x+.48,h,z,.083,.36,.074,cream,0,0,-.15)
  }
  islet(87,175,17,10,1.41,stone)
  for(let k=0;k<45;k++)part('crown',87+range(-16,16),1.2,175+range(-7,7),1.2,range(.4,1.17),1.2,pick(rock),rnd()*PI)
  islet(465,218,15,11,5)
  tree(468,5,215,13,leaf,true)
  house(461,5,217,-.35,7,5.6,1,cream,slate,2)
  box(459,3.6,229,2,.51,9,wood)
  for(const k of [-1,1])post(459+k*.92,-1,232,.18,5,dark)
  cat(464,5,220,.14)
  for(const [x,z,w,d] of [[-265,217,39,29],[-174,238,29,15],[-375,91,19,13],[12,310,32,12],[184,214,46,23],[335,-71,34,47],[-188,-264,44,26],[-306,-199,37,22],[-17,-330,37,14],[206,-220,41,33],[295,-159,18,17],[342,-233,27,12],[48,-196,16,9],[-9,-215,12,10],[245,173,23,12]]){
    islet(x,z,w,d,5.3)
    for(let j=-.45;j<=.45;j+=10/w)for(let k=-.39;k<=.39;k+=10/d){
      if(rnd()<.39)tree(x+j*w,5,z+k*d,range(8,17),rnd()<.28?blossom:leaf)
      else house(x+j*w,5.3,z+k*d,range(-.19,.19),7,6.3,rnd()<.58?2:1,pick(walls),pick(roofs))
    }
  }
  banks()
}
// 两江的外岸。南面的两段岸线渐渐向西南分开，给清水江留出入口。
function banks(){
  for(const side of [0,1,-1]){
    const p=[],idx=[],c=[]
    for(let j=0;j<=96;j++){
      const k=j/96
      for(let m=0;m<=14;m++){
        const along=side===0?k*2-1:k
        const bend=sin(9*k+side)*25+sin(27*k)*11+sin(63*k)*4
        const x=side===0?along*1530:side*(1490*k+143)-354-m*57
        const z=(side===0?-1:1)*(377+bend+66*m+10*cos(8*k))
        const h=m===0?-3:m===1?6:12+Math.min(5,m-1)*(10+9*cos(x*.014)*sin(z*.023)+range(0,4))
        p.push(x,h,z)
        new T.Color(m===0?0xc2b48e:pick([0x427e6c,0x58896c,0x517950,0x90a767])).toArray(c,c.length)
        const i=p.length/3-1
        if(j&&m)idx.push(i-16,i-15,i,i-16,i,i-1)
      }
    }
    terrain(p,idx,c)
  }
}
function riverbed(){
  const p=[],idx=[],c=[]
  for(let x=-66;x<=66;x+=.5)for(let z=-26;z<=26;z+=.5) {
    const k=p.length/3,y=bed(x,z)
    p.push(x,y,z)
    const v=.76+.12*sin(.37*x+.8*z)+range(0,.14)
    new T.Color(y<1?0x967c63:0xe1cca7).multiplyScalar(v).toArray(c,c.length)
    if(x>-66&&z>-26)idx.push(k-106,k-105,k,k-106,k,k-1)
  }
  terrain(p,idx,c)
  // 先排猫，再放碎石。保留原来的采样顺序，船只和街坊的位置不随避让改变。
  const stones=[],seats=[]
  function sit(x,z,...pose){
    seats.push([x,z])
    cat(x,bed(x,z),z,...pose)
  }
  for(let i=0;i<570;i++){
    const x=range(-60,60),z=range(-19,19),h=bed(x,z)
    if(abs(z-channel(x))<2.1||h<-.8||h>1.78)continue
    stones.push([x,h-.19,z,range(.37,1.74),range(.26,.79),range(.46,1.48),pick(rock),rnd()*PI])
  }
  group(winter,()=>{
    for(let x=-64;x<=64;x+=.73){
      const z=channel(x)+.6+sin(x*4)*.13
      part('dot',x,bed(x,z)+.02,z,.11,.037,.128,0x825a42)
    }
    for(const [x,z,radius] of pools){
      // 水窝沿较陡，四足与盘尾都落在同一块平石上。
      const u=x-radius-.64,top=bed(u,z)+.4
      seats.push([u,z])
      post(u,top-1,z,.81,1,0xae9370)
      cat(u,top,z,PI/2,.92)
      for(let j=0;j<3;j++){
        const a=x+range(-1,1),b=z+range(-.6,.6)
        ball(a,.014,b,.38,.061,.12,0x748755)
        part('tip',a+.42,.021,b,.165,.21,.14,0xaf6d44,0,0,PI/2)
      }
    }
    for(const x of [-58,-53,-51,-37,-31,-28,-15,-8,1,8,10,26,29,35,48,52,61]){
      const z=channel(x)-range(.77,2.1)
      sit(x,z,pick([-1.5,1.5]),range(.7,1.12),undefined,x%3===0)
    }
  })
  group(feast,()=>{
    for(const [x,z] of [[2,6],[20,4],[-19,-6],[-43,6],[42,-6],[-34,-7],[56,6]]){
      const y=bed(x,z)
      for(let j=0;j<10;j++){
        const a=j*full/10+range(-.052,.052),r=range(2.62,3.44),u=x+r*sin(a),v=z+r*cos(a)
        if(j!==8&&bed(u,v)>.45)sit(u,v,PI+a+range(-.34,.34),range(.64,1.18),undefined,j%5===0)
        beam([x+1.04*sin(a),y,z+1.04*cos(a)],[x,y+.68,z],.19,dark)
        part('flame',x+.38*sin(a),y+.83,z+.38*cos(a),.38,range(.94,2),.38,pick([gold,0xff6422,0xffb12a]),a,-.21)
      }
      const light=new T.PointLight(0xff8833,38,13,1.7)
      light.position.set(x,y+1.7,z);feast.add(light)
    }
  })
  for(const stone of stones){
    const [x,,z,w,,d]=stone
    if(seats.every(([u,v])=>hypot(x-u,z-v)>max(w,d)+.93)){
      part('pebble',...stone)
    }
  }
}
function closeBanks(){
  for(const s of [-1,1]){
    box(s*82.5,1,0,35,5.98,80,stone)
    for(let j=-4;j<=4;j++){
      const z=j*9
      const old=s<0
      house(93*s,4,z,old?PI/2:-PI/2,7,6.4,j%2?1:2,pick(walls),pick(roofs))
      if(j%2===0&&(!old||j!==2))tree(86*s,4,z,range(7,11),j%4?blossom:leaf)
      if(!old||abs(z)>13)house(77*s,4,z,old?PI/2:-PI/2,7.2,6.3,old?1:2,pick(walls),pick(roofs))
      if(!old||abs(z)>13){
        box(68*s,7.25,z,6.8,.36,9,slate,0,0,.115*s)
        post(65.7*s,4,z-4,.19,3.33,dark)
        lantern(65.7*s,6.53,z-3,.32)
      }
    }
    // 两处短埠互不相接，坡脚避开冬桥岩床。
    for(const z of [-37,-4]){
      group(z===-4?summer:world,()=>{
        for(let j=0;j<17;j++){
          const top=3.99-(z===-4?.051:.105)*j
          box((64.5-j)*s,top-.18,z,1,.36,3.9,j%2?wood:0xac6036)
          if(j%3===0)for(const k of [-1,1])post((64.5-j)*s,-1,z+k*1.87,.17,top+1.4,dark)
        }
      })
    }
  }
  // 临水低窗与老城树院。留出窗前视线和通巷。
  box(-70,4.58,4,7,1.18,8,wood)
  for(const k of [-1,1]){
    box(-69,6.7,4+k*3.75,6,3.6,.29,cream)
    post(-66.55,4,4+k*3,.14,4.1,dark)
    lantern(-65.9,7.11,4+2.68*k,.29)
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
  cat(65.6,4,12,-1.5,1.09,2)
  // 小群分散在坡口、树下、檐柱两侧，中间留走货的路。
  for(const s of [-1,1]){
    for(const [u,v,a,size] of [[67,-32,1.45,.98],[69,-26,2.84,.84],[69.2,-24.8,-2.4,1.08],[67.8,32,1.62,1.05],[68.5,30.1,.14,.78],[72,18,.54,.9],[67,9,1.22,.87],[66.1,-13,1.04,1.07],[68,-14,1.78,.73],[70,-1,-.55,.86]]){
      if(s<0&&u===70)continue
      cat(s*u,4,v,-s*a,size,undefined,u===72||v===30.1)
    }
    for(const [z,x] of [[-37,2],[-36.3,5],[-37.9,9]])cat((64.5-x)*s,3.99-x*.105,z,-s*1.52,x===2?.75:1.02)
    group(summer,()=>{
      for(const [j,z,size,angle] of [[3,-3.7,1,-.48],[8,-5.1,.95,.4],[10,-4.8,1.1,1.11],[10,-3.1,.67,1.86],[14,-4.3,.92,1.64]]){
        cat((64.5-j)*s,3.99-.051*j,z,-s*angle,size,undefined,j===8)
      }
    })
  }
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
}
export function buildLand(){
  for(const i of islands)district(i)
  closeBanks()
  riverbed()
  outlying()
  shoreDetails()
}

function shoreDetails(){
  // 旧城的驳岸多树。商埠朝水一侧留成排摊棚与卸货的空场。
  for(const i of islands){
    for(let j=0;j<110;j++){
      const a=j*full/110,[u,z]=coast(i,a)
      if(abs(u)<103&&abs(z)<47)continue
      const x=i.x+(u-i.x)*.975
      const old=i.side<0
      const [x1,z1]=coast(i,a+.01),[x0,z0]=coast(i,a-.01)
      const yaw=PI-Math.atan2(z1-z0,x1-x0)
      local(x,4,z*.975,yaw,()=>{
        if(rnd()<(old?.55:.23)){
          tree(0,0,0,range(6.4,10.6),rnd()<.32?blossom:leaf)
        }else if(rnd()<.66){
          for(const k of [-1,1])post(k*2,0,.68,.12,2.42,dark)
          box(0,2.5,0,4.85,.14,2.95,pick([0xe97943,0x24867f,0xf7b652,cream,red]),0,.14)
          box(0,.37,0,3.7,.74,1.5,wood)
          lantern(1.83,1.8,.97,.27)
        }
      })
    }
  }
  // 巨树的根落在高于平水的石缝里。
  for(let j=0;j<23;j++){
    const a=j*full/23,x=cos(a),z=sin(a)
    beam([-75,6.7,-245],[-75+x*6,4.39,-245+z*5],.65,0x66402b)
    part('crown',-75+x*8,4,-245+z*6.8,2.25,1.33,1.83,pick(rock),a)
  }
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
