import {ground,radius} from './basin.js'
import {inlets} from './streets.js'
import {cat} from './cats.js'
import {local,group,river,box,beam,post,part,tile,lantern,leaf,wood,dark,stone,tree,slate,cream,red,detail} from './model.js'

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
export function harbor(){
  for(const [a,{start,end,z,half}] of inlets.entries()){
    const top=ground(1,end,z)+.15
    box(end+.08,(top-5)/2,z,.55,top+5,2*half,stone)
    local(end,top,z,-Math.PI/2,()=>{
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
      // 浮码头和泊船同升降，固定的栈房入口开在上层的长檐内。
      group(river,()=>{
        for(let x=start;x<end-1;x+=.5){
          box(x+.25,.16,edge-side*.98,.49,.29,1.44,x%1?0xaf6c3b:wood)
          if(x%5===0){
            post(x,-.3,edge-1.57*side,.067,.83,dark)
            crate(x+.57,.305,edge-side*.6)
          }
        }
        for(let x=start+8;x<end-16;x+=17)cat(x,.305,edge-side*1.04,side*2.7,.38,undefined,x%2===0)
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
