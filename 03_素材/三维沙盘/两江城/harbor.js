import {Color} from 'three'
import {ground,radius} from './basin.js'
import {inlets} from './streets.js'
import {platform} from './walking.js'
import {cat,watchBay} from './cats.js'
import {local,group,river,box,beam,post,part,tile,lantern,leaf,wood,dark,stone,tree,slate,cream,red,detail,terrain} from './model.js'

// 只在与港汊相交的三角形上切边，插值岸线的高程。江面和倒影可直接进入。
export function cutInlets(p,idx,colors){
  function clip(poly,axis,at,sign){
    const result=[]
    for(let j=0;j<poly.length;j++){
      const a=poly[j],b=poly[(j+1)%poly.length]
      const da=p[3*a+axis]-at,db=p[3*b+axis]-at
      if(da*sign>=0)result.push(a)
      if(da*db<0){
        const t=da/(da-db)
        result.push(p.length/3)
        for(const array of [p,colors])for(let k=0;k<3;k++){
          const start=array[3*a+k]
          array.push(start+(array[3*b+k]-start)*t)
        }
      }
    }
    return result
  }
  for(const {end,z,half} of inlets){
    const out=[]
    function add(poly){
      for(let m=2;m<poly.length;m++)out.push(poly[0],poly[m-1],poly[m])
    }
    for(let n=0;n<idx.length;n+=3){
      const poly=idx.slice(n,n+3)
      if(poly.every(a=>p[3*a]>=end)||poly.every(a=>p[3*a+2]<=z-half)||poly.every(a=>p[3*a+2]>=z+half)){
        out.push(...poly);continue
      }
      add(clip(poly,2,z-half,-1))
      add(clip(poly,2,z+half,1))
      add(clip(clip(clip(poly,2,z-half,1),2,z+half,-1),0,end,1))
    }
    idx=out
  }
  return idx
}

export function crate(x,y,z,w=.53){
  box(x,y+w*.36,z,w,w*.72,w*.78,0xc98547)
  for(const k of [-1,1])box(x+w*k*.34,y+w*.36,z,w*.06,w*.75,w*.8,0x76432a)
}
// 贴着八角柱的各面插值木色。肩、耳高度露出的浅色木纹向上渐淡。
function patina(x,z){
  const p=[],idx=[],tint=[],base=new Color(dark),worn=new Color(0xaa6940)
  const at=n=>[Math.sin(n*Math.PI/4),Math.cos(n*Math.PI/4)]
  for(let n=0;n<8;n++){
    const [a,b]=at(n),[u,v]=at(n+1)
    for(let i=0;i<=8;i++){
      const t=i/8,k=n*8+i
      const grain=.62+.16*Math.sin(k*1.4)+.21*Math.cos(k*4)
      for(let h=0;h<9;h++){
        const j=p.length/3
        p.push(x+.109*(a+t*(u-a)),.367+h*.065,z+.109*(b+t*(v-b)))
        const fade=Math.sin(h*Math.PI/8)**2*Math.exp(-((h-2.66-Math.cos(k*2.3)*.7)**2)/6)
        base.clone().lerp(worn,grain*fade).toArray(tint,tint.length)
        if(i&&h)idx.push(j-10,j-1,j,j-10,j,j-9)
      }
    }
  }
  terrain(p,idx,tint,river)
}
// 与浮埠共用一层地板，柱外留给缆绳。檐口收在泊船的桅杆以内。
function colonnade(){
  const center=-623.52
  for(let j=-5;j<=5;j++){
    const x=center+j*3.1
    for(const z of [159.4,160.56]){
      post(x,.305,z,.108,1.85,dark)
      post(x,.305,z,.126,.063,wood)
      post(x,2.01,z,.145,.091,wood)
      if(j===0&&z>160)patina(x,z)
    }
    box(x,2.16,159.98,.19,.136,1.8,wood)
    if(j<5)beam([x,1.72,160.56],[x+.5,2.12,160.56],.09,dark)
    if(j>-5)beam([x,1.72,160.56],[x-.5,2.12,160.56],.09,dark)
    if(j%3===0){
      box(x+.15,1.44,160.53,.34,.047,.04,wood)
      post(x+.28,1.277,160.53,.011,.164)
      lantern(x+.28,1.13,160.53,.1)
    }
  }
  for(const z of [159.4,160.56])box(center,2.09,z,31.6,.17,.16,dark)
  tile(center,2.22,159.98,32,1.88,.54,slate)
  for(const x of [-637.48,-609.24])for(let i=0;i<3;i++)crate(x,.305+.475*i,159.93,.66)
  watchBay(-623.12,160.39,0,.405,0)
}
export function harbor(){
  for(const [a,{start,end,z,half,basin}] of inlets.entries()){
    const top=ground(1,end,z)+.15
    box(end+.08,(top-5)/2,z,.55,top+5,2*half,stone)
    if(basin){
      platform(end+3.5,top,z,7,half*2)
      box(end+3.5,top-.13,z,7,.26,half*2,wood)
      for(const k of [-1,1]){
        for(let j=0;j<13;j++)crate(end+1.21+j%5,top,z+k*(3.97+Math.floor(j/5)),.87)
        for(const u of [.28,5.98]){
          post(end+u,top,z+k*2.68,.13,2.8,dark)
          lantern(end+u,top+1.85,z+k*2.17,.223)
        }
      }
      local(end+3,top+2.67,z,-Math.PI/2,()=>tile(0,0,0,8.53,8.42,1.17,0x386768))
    }else local(end,top,z,-Math.PI/2,()=>{
      part('wall',0,1.28,-2.83,half*1.66,2.56,5.55,cream)
      tile(0,2.56,-2.54,half*1.88,7.5,1.12,slate)
      box(0,-.07,.77,half*1.8,.16,1.72,wood)
      for(const k of [-1,1]){
        post(k*half*.73,-top-4,1,.104,top+6.46,dark)
        lantern(k*half*.64,1.99,1.07,.18)
      }
      for(let j=0;j<12;j++){
        box(0,-top+.22+j*.16,1.88-j*.128,3.6-j*.054,.18,.7,stone)
      }
    })
    for(const side of [-1,1]){
      const edge=z+side*half
      for(let x=start;x<end;x++){
        if(radius(1,x,edge)>1.005)continue
        const y=ground(1,x,edge)+.12
        box(x+.5,(y-5)/2,edge+side*.11,1.01,y+5,.45,stone)
        box(x+.5,y,edge+side*.24,1,.14,.95,0xdac39a)
        if(x%4===0)post(x,-4,edge-side*.23,.13,y+4.32,dark)
        detail(()=>{
          for(let k=0;k<17;k++){
            const r=1+.045*Math.sin(.7*x+k*58)
            box(x+.36+(k%2)*.24,y-.24-k*.414,edge-side*.11,.987,.402,.09,
              k>8?0x655c54:k%3===0?0x97775c:0xad967b,0,0,Math.atan((r-1)*.15))
          }
        })
      }
      if(a===0){
        for(let j=0;j<19;j++){
          const u=start-1.27-.38*j,v=edge+side*(.62+.248*Math.sin(j*.85))
          for(let b=0;b<4;b++){
            part('crown',u,.09-1.117*b+.27*Math.sin(j),v-side*.306*b,.666,.984,.77,
              b%2?0x666153:0x7e735e,j*.47)
          }
          if(j%3)part('crown',u,.834,v,.556,.406,.543,leaf[j%6],j)
          for(let k=-2;k<=2;k++)beam([u,-.348,v+k*.087],[u+.125*Math.cos(3*k),1.181+.464*Math.sin(k+j),v+k*.105],.016,0x928247)
        }
      }
      // 浮码头和泊船同升降，固定的栈房入口开在上层的长檐内。
      group(river,()=>{
        for(let x=start;x<end-1;x+=.5){
          box(x+.25,.16,edge-side*.98,.49,.29,1.44,x%1?0xaf6c3b:wood)
          if(x%5===0){
            post(x,-.3,edge-1.57*side,.067,.83,dark)
            if(!a&&x===-675){
              for(let j=0;j<3;j++)post(x+.33,.305+j*.053,edge-side*.613,.233,.043,j===2?0xe7bd62:wood)
            }else if(!a&&x===-665){
              crate(x+.57,.305,edge-side*.6,.68)
              crate(x+1.01,.305,edge-side*.65,.54)
              post(x+.806,.305,edge-side*1.518,.026,.58,wood)
              lantern(x+.806,.927,edge-side*1.518,.093)
            }else if(a||x!==-660)crate(x+.57,.305,edge-side*.6)
          }
        }
        for(let x=start+8;x<end-16;x+=17)cat(x,.305,edge-side*1.04,side*2.7,.38,undefined,x%2===0)
        if(basin&&side===-1){
          colonnade()
          watchBay(-604.18,166.05,0,.37,6)
        }
        if(basin)for(const x of [-642,-604,-582]){
          local(x,.305,edge-side*1.4,side>0?Math.PI:0,()=>{
            for(let j=0;j<20;j++)box(0,-.095,.43+j*.31,1.78,.19,.304,j%2?0xb67240:wood)
            for(const k of [-1,1])for(const d of [1.55,4,6.09])post(.81*k,-.65,d,.062,1.03,dark)
            crate(.42,0,1.83)
            if(x!==-604||side!==-1)cat(-.18,0,5.65,.58,.37,undefined,x===-582)
            // 小吊杆、双滑轮和系缆。
            post(.63,0,3.61,.094,2.42,dark)
            beam([.63,.89,3.61],[2.18,2.13,3.61],.108,wood)
            beam([.63,2.43,3.61],[2.18,2.13,3.61],.031,dark)
            for(const t of [1.08,2.11])part('rim',2.13,t,3.61,.091,.091,.091,cream)
            for(const k of [-1,1])post(2.13+.082*k,1.08,3.61,.013,1.03,0xe2b279)
            for(let j=0;j<4;j++)part('rim',.24,.041+j*.035,4.96,.26,.26,.26,0xd7954f,0,Math.PI/2)
          })
        }
      })
      // 上层收货廊外挑，斜撑回石壁，水边的猫在廊影里等船。
      for(let x=start+5,j=0;x<end-16;x+=8,j++){
        const y=ground(1,x,edge)-.17
        const shade=[0x399286,0xd14e36,0xefbd60,cream][(j+(side+1)*2+a)%4]
        if((j+side)%3===0)continue
        local(x,y,edge,side>0?Math.PI:0,()=>{
          box(0,0,1.1,6,.148,2.23,wood)
          box(0,1.32,1.32,6.28,.085,2.78,shade,0,.154)
          box(0,1.018,2.68,6.29,.19,.059,shade)
          for(const k of [-1,1]){
            beam([2.59*k,-1.61,.14],[2.59*k,-.08,2.08],.13,dark)
            post(k*2.59,.04,2.02,.07,1.22,dark)
            lantern(k*2.36,.84,2.2,.102)
            for(let m=0;m<2;m++)crate(k*(1.95-.61*m),.075,1.11,.55)
          }
          box(0,.37,2.01,5.19,.056,.066,wood)
          if(j%2)cat(0,.074,1.64,-.5,.39)
        })
      }
      for(let x=start+6,j=0;x<end-5;x+=10,j++){
        const y=ground(1,x,edge+side*3)+.54
        if((j+a)%4===1){
          tree(x,y-.37,edge+side*6,7,leaf,true)
          continue
        }
        local(x,y,edge,side>0?Math.PI:0,()=>{
          box(0,-.76,-4,9.64,1.5,8,stone)
          part('wall',0,1.49,-5.38,9.2,3,5.16,cream)
          tile(0,3.04,-5.4,10,6.1,1.04,slate)
          box(0,1.52,-1.19,9.93,.12,3.7,j%3?slate:0x98624e,0,.13)
          for(const k of [-4.43,0,4.43])post(k,-.12,-.48,.087,1.6,dark)
          for(let m=0;m<=j%4;m++)crate(m*.77-3.8,0,-1.71,.71)
          lantern(3.79,1.05,-.16,.15)
          if(j%2)cat(1.32,0,-.44,.52,.4)
        })
      }
      // 沿岸下到浮埠的踏道。下端随水位露出。
      for(let m=0;m<63;m++){
        const x=end-.36-m*.226,y=top-m*.139
        box(x,y-.113,edge-side*.93,.23,.22,1.3,wood)
      }
    }
    if(basin)continue
    const x=start+16.5,h=ground(1,x,z)+.82
    box(x,h-.135,z,2.16,.27,2*half+1.6,dark)
    for(const k of [-1,1]){
      for(let m=-1;m<=1;m+=2)post(x+.9*k,-4,z+m*(half-.45),.092,h+5.24,dark)
      box(x+.92*k,h+.37,z,.07,.075,2*half,red)
    }
    local(x,h+1.27,z,Math.PI/2,()=>tile(0,0,0,2*half+2.3,2.69,.67,slate))
    for(const k of [-1,1])lantern(x+1.1,h+.89,z+k*half*.68,.16)
    cat(x,h,z,.9,.385)
  }
}
