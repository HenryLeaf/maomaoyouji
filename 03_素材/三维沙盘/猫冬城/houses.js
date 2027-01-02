import {plinth,pad} from './hillside.js'
import {entrySteps} from '../共同营造/坡基.js'
import {body,metrics} from '../共同营造/世界.js'
const entry=body.door,unit=metrics.猫冬城
import {lot,inside,intersects} from './lots.js'
const {sin,cos,PI,min,max,hypot,abs}=Math
const timber=0x553329,oak=0x93583a,sill=0xab7349,black=0x38262a,snow=0xf1f6ff
const wood=[0x8d523b,0x794736,0x663e34,0x6a4134,0x996146]
const lime=[0xd6ad84,0xe0c4a6,0xb38867,0xc7ab94]
const faded=[0x71605a,0x625051,0x866355,0x8d705e]
const steps=[0x817677,0x786964,0x6c6060]
const paper=[0xffbf77,0xfacd86,0xffb865,0xffdea2]
const sides=[-1,1]

// Room lights are chosen per household. A row of paper windows can go dark together.
export function settle(k,plan){
 const {box,put,local,only,roof,beam,post,cat,lamp,ring,ground,distance,random:r,pick,world,
        homes,approaches,glints,stack,detail}=k
 const {lanes,nearbyRoad,parcels,sample,open}=plan
 const blocks=[]
 function lodge(x,z,w,d,a,n,hero=false,config={}){
  const c=cos(a),s=sin(a),surface=(u,v)=>ground(x+u*c+v*s,z-u*s+v*c)
  const levels=sides.flatMap(i=>sides.map(j=>surface(i*w*.5,j*d*.5)))
  const floor=max(surface(0,0)+.14,max(...levels)-.68,surface(0,d/2)+.19)
  const under=min(...levels,surface(0,0))-.65
  const south=c>.42,old=x< -110||r()<.22
  const type=config.type??(south&&w>6&&r()<.65?'porch':z< -27?'shut':w>7.8?'hall':old?'old':'plain')
  const porch=type==='porch',hall=type==='hall',profile=type==='old'||type==='shut'
  const tone=pick(old?faded:wood),panel=pick(hall||porch||r()<.34?lime:wood)
  const rise=(.28+r()*.16)*d,wall=n*(2.14+r()*.28),storey=wall/n
  const setback=porch?1.29:0,front=d/2-setback
  const lampState=hero?1:r()<.23?1:r()<.52?2:0
  const side=pick(sides),door=config.door??(porch||profile?side*w*.27:0)
  const depth=d-setback,pitch=rise/(d/2)
  let napping=false
  homes.push([x,z,w,d,a])
  local(x,floor,z,a,()=>{
   // A continuous stone footing reaches the downhill corner. Only the lower
   // storey is set back under the south loggia.
   plinth(w+.11,d+.11,unit,(u,v)=>k.foundation(x+u*c+v*s,z-u*s+v*c)-floor,box,pick(steps))
   box(0,storey/2,-setback/2,w,storey,depth,tone)
   if(n>1)box(0,(wall+storey)/2,0,w,wall-storey,d,panel)
   if(!config.flat)put('gable',0,wall,0,w,rise,d,profile?tone:panel)
   const lip=hero?.78:.55
   if(!config.flat)roof(w+.96,d+2*lip,wall-pitch*lip,rise+pitch*lip,.19+r()*.19,hero)
   if((!hero&&r()<.69||hero)&&!config.flat)stack(w*-.26,wall-.36,-d*.17,rise+.7+r()*1.13)
   // Weathering depends on the exposure of the eave. Keep household
   // choices independent of the parcel generator's random sequence.
   if(!config.flat&&!hero){
    const lean=sin(x*9.21+z*3.8)
    const back=lean>0?1:-1,lipHeight=wall-pitch*lip
    if(w>5.7&&rise>1.41&&lean>.18){
     // Shallow attic under a projecting, double-pitched eyebrow.
     local(side*w*.192,wall+rise*.35,back*d*.32,back===1?0:PI,()=>{
      const start=rise*.36
      box(0,start*.27,-.52,1.45,start*.66,1.22,tone)
      box(0,start*.45,.102,.91,start*.42,.084,black)
      put(lampState===1?'lit':'shut',0,start*.45,.15,.727,start*.32,.042,0xffbc74)
      box(0,start*.45,.18,.07,start*.42,.054,timber)
      box(0,start*.73,-.563,1.74,.118,1.82,black,0,.187)
      only('snow',()=>box(0,start*.827+.078,-.564,1.81,.161,1.878,snow,0,.187))
     })
    }
    detail(()=>{
     if(profile||lean>.5){
      const y=lipHeight-.06
      for(const face of sides){
       for(let i=-2;i<=2;i++)box(i*w*.201,y-.052,face*(d*.5+lip-.19),.114,.124,.68,timber)
       only('snow',()=>{
        for(let j=-3;j<=3;j++){
         const u=j*w*.146,amount=sin(x+z*3.+j*6.857+face)
         if(amount<-.64)continue
         put('bank',u,lipHeight+.144,face*(d/2+lip),w*.102,.131+.042*amount,.198,snow,0,face*Math.atan(pitch))
         if(amount>.32&&face*c>0){
          const length=.082+.25*amount
          put('fir',u+.112,lipHeight-length*.5,face*(d*.5+lip+.047),.032,length,.036,0xabc5d8,0,PI)
         }
        }
       })
      }
     }
     if(lean<-.22&&!porch&&d>4.9){
      // Small, split billets fit between the gable post and the shutter.
      local(-side*(w*.5+.19),.027,-side*d*.303,side*PI/2,()=>{
       box(0,0,0,1.22,.107,.437,timber)
       for(const u of [-.564,.564])box(u,.31,0,.078,.68,.34,oak)
       for(let j=0;j<3;j++)for(let i=0;i<5-j;i++){
        put('post',-.388+j*.091+i*.192,.147+j*.161,.019*sin(x+5*i+j),.098,.395,.097,i%2?sill:oak,0,PI/2)
       }
      })
     }
    })
   }
   // A later, lower cross gable, or a recessed timber sleeping porch.
   if(hall||hero&&!porch){
    local(door,0,front-.27,PI/2,()=>{
     put('gable',0,1.96,0,2.16,.95,2.18,tone)
     roof(2.51,2.52,1.82,1.1,.18,false)
     for(const i of sides)post(.81,0,i*.94,.084,1.94)
    })
   }
   if(porch){
    box(0,.024,d*.5-.6,w,.115,1.37,oak)
    detail(()=>{
     for(let j=0;j<6;j++)box(0,.085,front+.11+j*.221,w,.024,.212,[0xb68258,0xc28b57,0xac7856,0x9b6847,0x916040,0x80543c][j])
    })
    for(const i of sides){
     box(i*(w*.5-.085),1.01,front+.64,.18,2.05,1.3,tone)
     box(i*w*.36,1.04,d/2,.13,2.12,.13,timber)
    }
    box(0,2.05,d*.5,w,.24,.29,black)
    if(hero||r()<.125){
     napping=true
     detail(()=>cat(-side*w*.185,.104,front+.6,.4,pick([0xddac66,0x413336,0xfef1ce]),'sleep'))
    }
   }
   // Mortised corner posts, a new board on an old front, and a low threshold.
   const doorHeight=(profile?entry.h1:entry.h2)/unit+.1,doorWidth=(profile?entry.w1:entry.w2)/unit
   box(door,doorHeight/2,front+.045,doorWidth+.24,doorHeight,.16,black)
   box(door,doorHeight/2-.048,front+.14,doorWidth,doorHeight-.1,.067,oak)
   const stepTop=porch?.088:-.012
   // Preserve the existing seeded households when the number of risers changes.
   const oldCourses=Math.ceil(max(.12,floor-surface(door,d/2+.5)+(porch?.1:0))/.21)
   for(let i=0;i<oldCourses;i++)r()
   entrySteps(unit,(v,u)=>surface(door+u,d/2+v)-floor-stepTop,1.52,
    (u,y,v,...args)=>box(door+u,y+stepTop,d/2+v,...args))
   // Break up a high downhill stone face with courses that return round the corner.
   if(floor-under>1.64&&(floor-under)*unit<.95)detail(()=>{
    for(const angle of [0,PI/2,PI,PI*1.5]){
     local(0,0,0,angle,()=>{
      const turned=angle%PI!==0
      const run=turned?d:w,reach=turned?w:d
      const tx=sin(a+angle),tz=cos(a+angle)
      const base=ground(x+tx*(reach*.5+.03),z+tz*(reach*.5+.03))
      const height=floor-base
      if(height>.72){
       for(let i=0;i<Math.ceil((floor-under)/.45);i++)
        box(0,-.35-.45*i,reach*.5+.065,run+.12,.046,.04,0x52474a)
       if(height>2.2&&angle!==0){
        for(const j of [-1,1]){
         box(j*run*.23,-.84,reach*.5+.09,1.14,.59,.11,black)
         for(let i=-2;i<=2;i++)box(j*run*.23+.18*i,-.82,reach*.5+.15,.055,.55,.045,timber)
        }
       }
      }
     })
    }
   })
   detail(()=>{
    box(door,doorHeight+.02,front+.21,1.42,.11,.34,sill)
    box(door+.28,.59,front+.19,.25,.09,.09,black)
    if(!hall&&!porch&&!hero){
     box(door,doorHeight+.38,front+.36,1.93,.14,1.05,timber,0,.26)
     only('snow',()=>box(door,doorHeight+.49,front+.36,1.97,.13,1.06,snow,0,.26))
    }
    if(old&&!hero)for(let i=0;i<3;i++)box(-side*.24*w,.26+i*.155,front+.024,w*.37,.14,.074,i===1?sill:oak)
    for(const i of sides){
     const height=max(0,floor-surface(i*.34*w,d*.53))
     for(let j=.25;j<height;j+=.27)box(i*.31*w,-j,d*.5+.057,w*.337,.23,.08,pick(steps))
    }
   })
   const sash=(u,v,t,width,state,yaw,shutter=false)=>{
    const h=profile?.72:.93
    const light=state===0?'shut':state===1?'lit':'evening'
    box(u,v,t+.032,width+.16,h+.17,.126,black)
    put(light,u,v,t+.104,width,h,.039,pick(paper))
    if(state&&v<1.7)glints.push([world(u,v,t+.17),yaw,width,state])
    detail(()=>{
     box(u,v,t+.142,.052,h,.06,timber)
     box(u,v+.105,t+.142,width,.046,.057,timber)
     box(u,v-h/2-.09,t+.16,width+.31,.103,.39,oak)
     if(!porch)only('snow',()=>box(u,v-h/2-.013,t+.24,width+.27,.072,.22,snow))
     if(shutter)for(const i of sides)box(u+i*(width*.5+.2),v,t+.104,.29,h+.12,.08,old?0x56635c:0x854132)
    })
   }
   for(const angle of [0,PI])local(0,0,0,angle,()=>{
    for(const i of sides)box(i*(w*.5-.06),wall/2,d/2,.14,wall,.16,timber)
    box(0,wall-.32,d/2,w+.18,.17,.23,black)
    for(let j=0;j<n;j++){
     const zFace=j||angle?d*.5:front,v=j*storey+1
     const count=w>7.7?3:2
     const state=j&&n>1&&r()<.56?0:lampState
     if(j)box(0,j*storey,d/2,w+.16,.16,.21,timber)
     if(!j&&!angle&&door!==0){
      sash(-side*w*.149,v,zFace,w*.38,state,a,true)
     }else for(let i=0;i<count;i++){
      if(count===3&&i===1&&!j&&!angle)continue
      sash((i/(count-1)-.5)*w*.576,v,zFace,min(1.56,w*.21),state,a+angle)
     }
    }
    // Windows on the gable end, set well below the roof structure.
    local(w/2,0,0,PI/2,()=>{
     for(let floor=0;floor<n;floor++){
      const off=floor===0&&porch?-.46*(angle?-1:1):0
      sash(off,floor*storey+1,0,min(1.52,d*.29),floor?lampState:0,a+angle+PI/2)
     }
     box(0,wall,.055,d+.13,.15,.19,timber)
     if(config.flat)return
     box(0,wall+rise*.5,.04,.126,rise,.12,black)
     detail(()=>{
      for(const i of sides){
       beam([0,wall+.07,.09],[i*d*.29,wall+rise*.395,.09],.102,timber)
       if(n>1)box(i*.32*d,wall*.5,.07,.11,wall,.11,timber)
      }
     })
    })
   })
   if(hero||r()<.044)lamp(door+.77,1.32,front+.4,.126)
   if(hero)detail(()=>{
    for(let i=0;i<8;i++)box(-side*.28*w,.13+.21*i,front+.051,w*.36,.035,.055,timber)
    ring(door+.31,.61,front+.245,.094,0xb19362)
   })
  })
  return {x,z,w,d,a,n,floor,type,door,rise,wall,napping}
 }
 // Work out oriented lots on each side of a road. Even eaves must clear other
 // roofs and the road centre. A patch above the boat sheds stays low.
 function clear(h){
  if(parcels.some(other=>intersects(h,other)))return false
  for(const [x,z] of nearbyRoad(h.x,h.z)){
   if(abs(x-h.x)<h.r+1.2&&abs(z-h.z)<h.r+1.2&&inside(h,x,z,1.13))return false
  }
  return true
 }
 for(const path of lanes){
  const length=path.getTotalLength()
  for(const side of [-1,1]){
   let t=2+6*r(),gap=r()
   while(t<length-2){
    const wide=gap<.29,small=gap>.74
    const w=wide?7.9+3.7*r():small?4.1+1.4*r():5.65+2.1*r()
    const d=small?3.7+r():4.4+r()*2.9
    const tick=t+w*.86
    const [u,v]=sample(path,tick),[x0,z0]=sample(path,t),[x1,z1]=sample(path,tick+w*.86)
    const theta=Math.atan2(z0-z1,x1-x0)
    const a=theta+(side>0?PI:0)
    const spacing=2.3+d*.5+(gap>.91?1.65:0)+r()*.71
    const x=u-spacing*sin(a),z=v-spacing*cos(a)
    gap=r()
    const h=lot(x,z,w+1.09,d+1.46,a)
    const inTown=x> -233&&x<226&&distance(x,z)>33+h.r&&!open(x,z)
    const fromEnd=x+36.54,fromPeak=z-61.48+.293*fromEnd
    const sightline=fromEnd<0&&fromEnd> -126&&abs(fromPeak)<4.25
      ||fromEnd<0&&fromEnd> -76&&abs(z-61.5+.574*fromEnd)<7
    if(!inTown||sightline||!clear(h)){
     t+=4.25+r()*3
     continue
    }
    let n=1
    const high=abs(z+10)<36&&x> -125&&x<180
    if(r()<(high?.75:.34))n++
    if(high&&n>1&&r()<.33)n++
    if(fromEnd<0&&abs(fromPeak)<13)n=1
    const house=lodge(x,z,w,d,a,n)
    parcels.push(h)
    blocks.push(house)
    const b=house.door
    approaches.push([[x+b*cos(a)+sin(a)*d*.5,z-b*sin(a)+cos(a)*d*.5],[u,v]])
    t+=(w+1.12+(r()<.15?3.4:r()*.66))/.58
   }
  }
 }
 const terraces=blocks.filter(h=>h.type==='porch'&&cos(h.a)>.92&&h.w>7)
 const towardsSlope=h=>hypot(h.x-43,h.z-36)
 const porch=terraces.sort((a,b)=>towardsSlope(a)-towardsSlope(b))[0]
 if(porch){
  porch.sundeck=true
  if(!porch.napping)local(porch.x,porch.floor,porch.z,porch.a,()=>{
   cat(-.7,.102,porch.d/2-.48,-.07,0xe0a164,'sleep')
  })
 }
 // Old foundations, small log stores, split shingles and sheltered upper rooms.
 // An addition may only use real space left beside the parent roof.
 for(const h of blocks){
  const {x,z,w,d,a,n,type,floor}=h
  const c=cos(a),s=sin(a)
  const pos=(u,v)=>[x+u*c+v*s,z-u*s+v*c]
  const level=(u,v)=>ground(...pos(u,v))-floor
  const high=type==='hall'||n===3
  const edge=pick(sides)
  const chimney=r()
  if((high||type==='porch')&&w>6.3){
   // Small attic, with a wind board and a triangular tread of snow.
   const size=high?2.38:1.68,sign=c<-.3?-1:1
   local(x,floor,z,a+(sign<0?PI:0),()=>{
    const pitch=h.rise/(d*.5),u=w*.18*edge,z0=d*.296
    const seat=h.wall+(d/2-z0)*pitch-.13
    local(u,seat,z0-.61,-PI/2,()=>{
     box(0,.26,0,1.5,1.4,size*.8,timber)
     put('gable',0,.95,0,1.5,.68,size*.8,timber)
     roof(1.94,size,.78,.87,.136,false)
     put('shut',.77,.49,0,.064,.56,size*.52,0xd0a973)
     box(.815,.49,0,.06,.72,.066,black)
    })
   })
  }
  if(chimney<.36){
   const [u,v]=pos(edge*(w*.5+2.37),.1)
   const ext=lot(u,v,3.46,d*.83,a)
   if(distance(u,v)>37&&clear(ext)){
    parcels.push(ext)
    local(u,ground(u,v),v,a,()=>{
     const rise=1.8
     pad(k,u,v,a,ground(u,v),2.96,d*.68,0x776966)
     box(0,-.52,0,2.96,4.14,d*.68,0x805645)
     for(let i=0;i<5;i++)box(-edge*(i*.55-1.09),1.48+.055*i,0,.555,.14+i*.11,d*.68,0x805645)
     box(0,rise,0,3.26,.23,d*.8,ink,0,0,-edge*.19)
     only('snow',()=>box(0,rise+.2,0,3.31,.22,d*.81,snow,0,0,-edge*.19))
     box(.37,.61,d*.34,.95,1.27,.13,timber)
     box(.37,.67,d*.34+.06,.88,.15,.13,oak)
    })
   }
  }
  // Stone feet are broken by low plank fences on old boundaries.
  if(chimney>.36&&chimney<.84){
   const [u,v]=pos(0,-d*.5-1.9)
   const ext=lot(u,v,w*.84,.39,a)
   if(distance(u,v)>33&&clear(ext)){
    parcels.push(ext)
    local(x,floor,z,a,()=>{
     const v=-d*.5-1.9
     for(let j=-2;j<=2;j++){
      const u=j*w*.16,y=level(u,v)
      box(u,y+.21,v,w*.16,1.21,.19,j===-2?oak:0x705248)
      only('snow',()=>box(u,y+.86,v,w*.16,.15,.25,snow))
      box(u,y+.38,v,.093,1.21,.28,timber)
     }
    })
   }
  }
 }
 return {lodge,blocks}
}
