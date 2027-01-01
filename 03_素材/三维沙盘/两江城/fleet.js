import {cat} from './cats.js'
import * as T from 'three'
import {nearLand,grade} from './basin.js'
import {nap,crossing,sailing} from './map.js'
import {vessels,berths,passengers,deck,gangway,pierHeight,bayPassage} from './vessels.js'
import {world,river,box,part,post,beam,group,local,lantern,wood,dark,cream,red,pick,range,rnd,terrain} from './model.js'
const {PI,cos,sin}=Math
const ferry=new T.Group(), craft=[],ramps=[]
const colors=[cream,cream,red,0xffbd60,0xef6c37]
river.add(ferry)
const bayBoat=new T.Group()
bayBoat.name='bay-boat'
river.add(bayBoat)
// 船身、乘客和活动跳板一起投影，留在原处的码头可以继续复用阴影。
export const movingFleet=new Set([ferry,bayBoat])
export function boatNearby(eye){
  for(const b of movingFleet){
    if(b.visible&&b.name!=='gangway'&&eye.distanceToSquared(b.position)<24**2)return true
  }
  return false
}

// 各船型独立放样。甲板、低船帮和底板共用同一断面，靠埠处留平口。
function hull(kind){
  const {length,width,draft}=vessels[kind],top=deck(kind)
  const p=[],c=[],idx=[],n=16
  for(let j=0;j<=n;j++){
    const t=2*j/n-1,z=t*length/2,w=width/2*(1-.95*t**4)
    const entry=kind==='ferry'&&Math.abs(t)<.26
    const rail=entry?top:top+.05+.18*t**6,lip=entry?top:top+.012+.18*t**6
    const section=[[-w*.68,-draft],[-w,rail],[-w*.91,rail],[-w*.91,lip],[-w*.89,top],
      [w*.89,top],[w*.91,lip],[w*.91,rail],[w,rail],[w*.68,-draft]]
    const count=section.length
    section.forEach(([x,y],k)=>{
      p.push(x,y,z)
      new T.Color([dark,wood,0xedab63,wood,0xc47b46,0xc47b46,wood,0xedab63,wood,dark][k])
        .multiplyScalar(j%2?.95:1).toArray(c,c.length)
      const b=j*count+k,d=j*count+(k+1)%count
      if(j)idx.push(b-count,d-count,b,d-count,d,b)
    })
    if(j===0||j===n)for(let k=2;k<count;k++)idx.push(j*count,j*count+k-1,j*count+k)
  }
  const mesh=terrain(p,idx,c)
  world.remove(mesh)
  return mesh
}
const boats=new Map()
function floorboards(kind){
  const {length,width}=vessels[kind]
  // 依照同一船身断面裁板缝，两端收在船帮内。
  for(let j=1;j<width*.44/.116;j++){
    const x=.116*j
    const span=length*((1-x/(width*.445))/.95)**.25-.08
    for(const k of [-1,1])box(k*x,.0005,0,.006,.002,span,0x86452b)
  }
}
function vessel(parent,x,z,yaw,kind,tint=cream,style=''){
  if(!boats.has(parent))boats.set(parent,new Map())
  const types=boats.get(parent)
  if(!types.has(kind))types.set(kind,[])
  types.get(kind).push(new T.Matrix4().makeRotationY(yaw).setPosition(x,0,z))
  const top=deck(kind)
  group(parent,()=>local(x,top,z,yaw,()=>{
    if(kind==='ferry'||style==='nap')floorboards(kind)
    if(kind==='cargo'){
      const h=vessels.cargo.mast
      post(0,0,-.58,.056,h,dark)
      for(let i=0;i<10;i++){
        const t=i/10,w=4.44-1.6*t,y=.62+t*5
        const v=k=>sin(k*PI)*.87-.6
        const z0=v(t),z1=v(t+.1)
        box(-.14,y+.25,(z0+z1)*.5,w,Math.hypot(.5,z1-z0)+.014,.024,tint,0,Math.atan2(z1-z0,.5))
        box(-.14,y,z0,w+.1,.034,.068,wood)
      }
      beam([0,h-.06,-.58],[0,.18,3.54],.023,dark)
      box(.42,h-.2,-.58,.84,.24,.04,red)
      box(0,.19,-1.91,1.48,.38,2.19,dark)
      box(0,.39,-1.91,1.54,.06,2.24,wood)
    }else if(kind==='passenger'){
      const {cabin,door,headroom}=vessels.passenger
      for(const k of [-1,1]){
        for(const end of [-1,1])post(k*.72,0,-.32+end*1.47,.041,cabin+.08,dark)
        box(k*.425,cabin+.152,-.32,.92,.064,3.56,tint,0,0,-k*.26)
        if(style==='home'){
          // 两侧低窗各 30 cm 见方，舱门和低窗都是开口。
          for(const f of [-1,1]){
            box(k*.69,cabin/2,-.45+f*.75,.065,cabin,1.2,0xa66336)
            box(k*(.72+door/2)/2,cabin/2,-.45+f*1.35,.72-door/2,cabin,.07,wood)
          }
          box(k*.69,.11,-.45,.065,.22,.3,wood)
          box(k*.69,.685,-.45,.065,.33,.3,wood)
        }
      }
      if(style==='home')for(const f of [-1,1])box(0,(cabin+headroom)/2,-.45+f*1.35,door,cabin-headroom,.07,dark)
      lantern(.71,.63,1.19,.095)
      if(style==='nap')cat(-.24,0,1.88,.13,.405,0,true)
    }else if(kind==='ferry'){
      box(0,.105,-.51,.91,.05,.18,wood)
      box(0,.065,-1.32,.31,.13,.082,wood)
      box(0,.918,0,.04,.039,1.82,wood)
      for(const k of [-1,1]){
        box(.37*k,.046,-.51,.05,.092,.18,dark)
        for(const end of [-1,1]){
          post(k*.45,0,end*.76,.022,.79,dark)
          beam([0,.896,end*.76],[k*.57,.727,end*.76],.038,wood)
        }
        box(.29*k,.836,0,.623,.034,1.8,tint,0,0,-k*.29)
        box(.58*k,.739,0,.034,.039,1.82,wood)
        // 双桨搁在横凳与尾架上，不横在乘客面前。
        box(k*.056,.141,-.861,.022,.022,1.06,0xd7a45f)
        box(k*.056,.141,-1.488,.09,.022,.28,wood)
      }
      post(0,0,1.5,.019,.9,dark)
      box(0,.89,1.397,.029,.027,.235,wood)
      lantern(0,.78,1.315,.067)
      for(const [u,v,a,s,color,rest] of passengers)cat(u,0,v,a,s,color,rest)
    }else{
      box(0,.072,-.25,.51,.044,.15,dark)
      beam([-.16,.09,-.67],[-.16,.12,.71],.023,wood)
    }
  }))
}
function gangways(){
  const {length,width,thickness,tread}=gangway
  berths.forEach((pier,w)=>{
    if(!pier)return
    for(const [end,x] of pier.x.entries()){
      const plank=new T.Group()
      plank.name='gangway'
      plank.position.set(x,pierHeight+thickness,pier.hinge)
      river.add(plank)
      movingFleet.add(plank)
      ramps.push({plank,w,end,sign:pier.sign})
      group(plank,()=>{
        box(0,-thickness/2,pier.sign*length/2,width,thickness,length,0xce884c)
        for(let j=1;j*tread<length;j++)box(0,.005,pier.sign*j*tread,width,.01,.024,dark)
        for(const k of [-1,1])for(const d of [.04,length-.04]){
          part('rim',k*(width/2-.005),.007,pier.sign*d,.027,.027,.027,cream,0,PI/2)
        }
      })
    }
  })
}
export function buildFleet(){
  vessel(ferry,0,0,0,'ferry',0x37716b)
  gangways()
  group(river,()=>{
    // 船边靠脚的小木台，水巷靠外的一小段候船板。与可走区域一起随水浮动。
    for(const [x,z,w,d] of [[nap[0]-3.4,nap[1]+2.02,1.274,2.942],[-672.36,86.093,3.836,.772]]){
      for(let j=0;j<15;j++)box(x,.25,z+d*((j+.5)/15-.5),w,.11,d/15-.006,j%2?0xb68053:wood)
      for(const k of [-1,1])box(x+k*w*.389,.138,z,.103,.149,d,dark)
    }
  })
  vessel(river,...nap,-1.25,'passenger',0x558271,'nap')
  vessel(river,1630,-316,.94,'skiff')
  vessel(river,1116.94,588.68,-.09,'passenger',0xbb5535,'home')
  vessel(river,1122.64,587.94,.1,'skiff')
  for(let j=0;j<3;j++)vessel(river,-137,-6-j*4,.92,'passenger',pick([red,0xb07339,0x418073]),j%2?'home':'canopy')
  for(const x of [-638,-624,-603])vessel(river,x,87.18,PI/2,'passenger',0xf4c77e,'home')
  for(const x of [-648,-634,-601])vessel(river,x,93.08,PI/2,'skiff')
  vessel(river,-635,125,PI/2,'skiff')
  // 宿船沿边泊，货船在外，小舟系在横埠上。湾心留出通船的水道。
  for(const s of [-1,1]){
    for(const [x,c] of [[-652,0xb74531],[-631,0xf5ce87],[-615,0x449887],[-592,0xdf7836]]){
      // 有帆的泊位略向外移，最低的帆桁也越过浮廊檐口。
      const z=173+(x===-631?9.72:10.62)*s
      vessel(river,x,z,-s*PI/2,x===-631?'cargo':'passenger',c,x===-615?'home':'canopy')
      group(river,()=>{
        if(x!==-631)cat(x-s*1.91,deck('passenger'),z,-s*1.27,.383,undefined,x===-615)
        for(const k of [-1,1])beam([x+k*2,.41,z+s*.71],[x+k*2.7,.327,173+s*12.46],.021,cream)
      })
    }
    for(const x of [-642,-604,-582])vessel(river,x+1.64*s,173+s*7.38,s*PI,'skiff')
  }
  const spots=[]
  function launch(x,z,yaw,spacing){
    if(Math.hypot(x-nap[0],z-nap[1])<65||nearLand(x,z)||Math.hypot(x-1625,z+339)<280||Math.abs(x)<203&&Math.abs(z)<108)return
    if(spots.some(([u,v,l])=>Math.hypot(x-u,z-v)<(spacing+l)*6.5+4))return
    spots.push([x,z,spacing])
    vessel(river,x,z,yaw,rnd()<.75?'cargo':'passenger',pick(colors),pick(['home','canopy']))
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
  for(const [x,z,yaw,color] of [[-35,136,.68,0xe54a24],[17,112,-.75,cream],[-5,178,-.6,0xffb241],[36,61,.91,red],[-20,-110,.8,cream],[9,-144,-.46,red],[-20,41,-.77,cream],[4,69,.9,0xec893d],[-97,117,.5,0xffd889]]){
    const b=new T.Group()
    vessel(b,0,0,0,'cargo',color)
    river.add(b)
    movingFleet.add(b)
    craft.push({b,x,z,yaw})
  }
  vessel(bayBoat,0,0,0,'cargo',0xf7d299)
  group(bayBoat,()=>{
    const y=deck('cargo')
    lantern(0,y+5.28,-.78,.14)
    beam([0,y+5.54,-.58],[0,y+5.54,-.78],.031,wood)
    post(0,y+5.46,-.78,.012,.08)
    cat(.19,y+.42,-2.67,-.34,.41,1)
    cat(-.37,y+.42,-2.22,1.43,.34,0,true)
  })
  const shapes=new Map()
  for(const [parent,types] of boats)for(const [kind,items] of types){
    if(!shapes.has(kind))shapes.set(kind,hull(kind))
    const source=shapes.get(kind)
    const mesh=new T.InstancedMesh(source.geometry,source.material,items.length)
    mesh.name='boat-'+kind
    items.forEach((m,i)=>mesh.setMatrixAt(i,m))
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh)
  }
  boats.clear()
}
export function moveFleet(water,time,t){
  const pass=bayPassage(time)
  bayBoat.position.set(pass.x,0,pass.z)
  bayBoat.rotation.y=pass.yaw
  ferry.visible=water!==1
  if(ferry.visible){
    const [x,,z]=crossing(water,t)
    ferry.position.set(x,0,z)
    const slope=(water===0?1.8:-16)*PI*sin(2*PI*sailing(t))/(berths[water].x[1]-berths[water].x[0])
    // 两头靠埠，原船退回。乘客和跳板不会在触岸时骤然调头。
    ferry.rotation.y=-PI/2-Math.atan(slope)
  }
  for(const {plank,w,end,sign} of ramps){
    plank.visible=w===water
    const lift=Math.min(1,Math.abs(t-end)/.04)
    plank.rotation.x=sign*((1-lift)*Math.asin((pierHeight-deck('ferry'))/gangway.length)-lift*1.5)
  }
  for(const {b,x,z,yaw} of craft){
    const d=sin(time*.082+x)*12
    b.position.set(x+sin(yaw)*d,.055*sin(time*1.56+x),z+cos(yaw)*d)
    b.rotation.set(.012*cos(time+x),yaw,.016*sin(time+z))
  }
}
