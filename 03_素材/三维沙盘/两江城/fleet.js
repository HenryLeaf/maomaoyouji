import {cat} from './cats.js'
import * as T from 'three'
import {nearMainland, crossing} from './map.js'
import {world,river,box,part,post,beam,group,local,lantern,wood,dark,cream,red,gold,pick,range,rnd,terrain} from './model.js'
const {PI,cos,sin}=Math
const ferry=new T.Group(), craft=[]
river.add(ferry)

function hull() {
  // 船舷朝两端收窄上翘。
  const p=[],c=[],idx=[]
  for(let j=0;j<=10;j++){
    const t=j/5-1,z=t*5,w=1.58*(1-.998*t**4),h=.72+.64*t**4
    const sides=[[-w*.66,-.16],[-w,h],[-w*.87,h],[0,h-.26],[w*.87,h],[w,h],[w*.66,-.16]]
    sides.forEach(([x,y],i)=>{
      p.push(x,y,z);new T.Color([dark,wood,0xdf9952,0xd59143,wood,wood,dark][i]).toArray(c,c.length)
      const k=p.length/3-1
      if(j&&i)idx.push(k-8,k-7,k,k-8,k,k-1)
    })
  }
  return [p,idx,c]
}
const hullData=hull()
// 同一副船体的几何用实例复用。水面移动时泊船与渡船一起升降。
const boats=new Map()
function vessel(parent,x,z,yaw,size,style,tint=cream){
  if(!boats.has(parent))boats.set(parent,[])
  boats.get(parent).push(new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(size,size,size)).setPosition(x,0,z))
  group(parent,()=>local(x,0,z,yaw,()=>{
    const s=size
    box(0,.62*s,0,2.54*s,.25*s,6.8*s,wood)
    if(style==='sail'){
      const h=range(6.9,10.9)
      post(0,.61*s,-.5*s,.089*s,h*s,dark)
      const stripes=6
      for(let i=0;i<stripes;i++){
        const t=i/stripes,w=(5.85-2.3*t)*s,y=(1.41+t*h*.82)*s,d=h*.82/stripes*s
        const v=k=>s*(sin(k*PI)*1.15-.55)
        const z0=v(t),z1=v(t+1/stripes)
        box(-.19*s,y+d*.5,(z0+z1)*.5,w,Math.hypot(d,z1-z0)+.04*s,.069*s,tint,0,Math.atan2(z1-z0,d))
        box(-.19*s,y,z0,w+.22*s,.072*s,.14*s,wood)
      }
      beam([0,h*s,-.5*s],[0,1.05*s,4.68*s],.039*s,dark)
      box(.72*s,(h+.28)*s,-.5*s,1.6*s,.5*s,.09*s,red)
      box(0,1.03*s,-2.34*s,2.28*s,.88*s,2.71*s,dark)
    } else if(style!=='skiff'){
      for(const k of [-1,1]){
        post(k*1.12*s,.56*s,-1.8*s,.09*s,1.8*s,dark)
        post(k*1.12*s,.56*s,1*s,.09*s,1.8*s,dark)
        box(k*.725*s,2.32*s,-.51*s,1.66*s,.14*s,4.58*s,tint,0,0,-k*.31)
        lantern(k*1.06*s,1.73*s,1.08*s,.19*s)
      }
      if(style==='home'){
        box(0,1.36*s,-1*s,2.14*s,1.51*s,2.67*s,0xbf7a45)
        for(let j=0;j<3;j++){
          post(-.85*s,.75*s,(j*.55+1)*s,.25*s,.44*s,red)
          part('crown',-.85*s,1.37*s,(j*.55+1)*s,.33*s,.41*s,.35*s,0x76a043)
        }
      }
    }
    if(style==='ferry'||style==='nap'){
      cat(-.46*s,.75*s,2.34*s,.13,1.07*s,0,style==='nap')
      if(style==='ferry'){
        cat(.66*s,.75*s,1.88*s,.87,.76*s,6,true)
        cat(-.35*s,.75*s,-2.59*s,2.53,.98*s,2)
        cat(.59*s,.75*s,-1.84*s,1.63,.82*s,7,true)
      }
    }
  }))
}
export function buildFleet(){
  vessel(ferry,0,0,0,1.18,'ferry',0x37716b)
  vessel(river,-63,-236,-1.25,1,'nap',0x558271)
  vessel(river,455,232,-.15,.76,'skiff')
  for(let j=0;j<4;j++)vessel(river,55+2*(j%2),24+j*9.9,-1.24,1.27,j%2?'home':'canopy',pick([red,0xb07339,0x418073]))
  for(const i of [-1,1])for(const j of [-1,1]){
    for(let k=0;k<11;k++){
      const z=j*(60+12*k),x=i*range(28,70)
      if(nearMainland(x,z)||z>139&&x>50||z< -167||x>45&&z<90||z<0&&z> -75)continue
      vessel(river,x,z,range(-.57,.57)+(rnd()<.5?PI:0),range(.83,1.46),pick(['sail','canopy','skiff']),pick([cream,red,0xf4b350,0x396568]))
    }
  }
  const spots=[]
  for(let j=0;j<285;j++){
    const x=range(-448,391),z=range(-368,340)
    if(nearMainland(x,z)||Math.abs(z)<68||Math.abs(x)<58||x>310&&z>100||z< -310||z>278)continue
    if(Math.abs(z)>155&&Math.abs(z)<283||spots.some(([u,v])=>Math.hypot(x-u,z-v)<15))continue
    spots.push([x,z])
    vessel(river,x,z,range(-2.2,2.2),range(.85,1.73),rnd()<.67?'sail':'canopy',pick([cream,cream,red,0xffbd60,0xef6c37]))
  }
  for(const [x,z,size,yaw,color] of [[-35,136,2.22,.68,0xe54a24],[17,112,1.73,-.75,cream],[-5,178,1.6,-.6,0xffb241],[36,61,1.54,.91,red],[-20,-88,1.8,.8,cream],[9,-144,1.77,-.46,red],[-20,41,1.12,-.77,cream],[4,69,1,.9,0xec893d],[5,-74,1.28,.5,0xffd889]]){
    const b=new T.Group()
    vessel(b,0,0,0,size,'sail',color)
    river.add(b)
    craft.push({b,x,z,yaw})
  }
  const source=terrain(...hullData)
  world.remove(source)
  for(const [parent,items] of boats){
    const mesh=new T.InstancedMesh(source.geometry,source.material,items.length)
    items.forEach((m,i)=>mesh.setMatrixAt(i,m))
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh)
  }
  boats.clear()
}
export function moveFleet(water,time,t,forward){
  ferry.visible=water!==1
  const [x,,z]=crossing(water,t)
  const [u,,v]=crossing(water,t+.001)
  ferry.position.set(x,0,z)
  ferry.rotation.y=Math.atan2(u-x,v-z)+(forward?0:PI)
  for(const {b,x,z,yaw} of craft){
    const d=sin(time*.082+x)*12
    b.position.set(x+sin(yaw)*d,.055*sin(time*1.56+x),z+cos(yaw)*d)
    b.rotation.set(.012*cos(time+x),yaw,.016*sin(time+z))
  }
}
