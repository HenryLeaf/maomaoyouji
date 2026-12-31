import {cat} from './cats.js'
import * as T from 'three'
import {nearLand,grade} from './basin.js'
import {nap,crossing} from './map.js'
import {world,river,box,part,post,beam,group,local,lantern,wood,dark,cream,red,gold,pick,range,rnd,terrain} from './model.js'
const {PI,cos,sin}=Math
const ferry=new T.Group(), craft=[]
const colors=[cream,cream,red,0xffbd60,0xef6c37]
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
      cat(-.46*s,.75*s,2.34*s,.13,.405,0,style==='nap')
      if(style==='ferry'){
        cat(.66*s,.75*s,1.88*s,.87,.292,6,true)
        cat(-.35*s,.75*s,-2.59*s,2.53,.382,2)
        cat(.59*s,.75*s,-1.84*s,1.63,.324,7,true)
      }
    }
  }))
}
export function buildFleet(){
  vessel(ferry,0,0,0,.888,'ferry',0x37716b)
  ferry.scale.x=1.856/(.888*3.16)
  vessel(river,...nap,-1.25,.69,'nap',0x558271)
  vessel(river,1630,-316,.94,.58,'skiff')
  for(let j=0;j<3;j++)vessel(river,-137,-6-j*4,.92,.71,j%2?'home':'canopy',pick([red,0xb07339,0x418073]))
  const spots=[]
  function launch(x,z,yaw,size){
    if(Math.hypot(x-nap[0],z-nap[1])<65||nearLand(x,z)||Math.hypot(x-1625,z+339)<280||Math.abs(x)<203&&Math.abs(z)<108)return
    if(spots.some(([u,v,l])=>Math.hypot(x-u,z-v)<(size+l)*6.5+4))return
    spots.push([x,z,size])
    vessel(river,x,z,yaw,size,rnd()<.75?'sail':pick(['canopy','home']),pick(colors))
  }
  // 长须江上下游、清水江口和两岛外侧的船流。内湾留给短渡。
  for(let j=0;j<970;j++){
    const x=range(-2200,2350),z=grade*x+range(-1430,1430)
    const yaw=(rnd()<.5?PI:0)+PI*5/12+range(-.41,.41)
    launch(x,z,yaw,range(1,2.76))
  }
  for(let j=0;j<165;j++){
    const z=range(510,2310)
    launch(-z+range(-650,650),z,-PI/4+range(-.33,.33),range(1.24,2.45))
  }
  for(let j=0;j<92;j++)launch(range(-141,80),range(-399,419),range(-.46,.46),range(.8,1.78))
  for(const [x,z,size,yaw,color] of [[-35,136,2.22,.68,0xe54a24],[17,112,1.73,-.75,cream],[-5,178,1.6,-.6,0xffb241],[36,61,1.54,.91,red],[-20,-110,1.8,.8,cream],[9,-144,1.77,-.46,red],[-20,41,1.12,-.77,cream],[4,69,1,.9,0xec893d],[-97,117,1.28,.5,0xffd889]]){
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
