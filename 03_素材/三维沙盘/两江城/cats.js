import * as T from 'three'
import {part,local,register,surface,detail,group,world,river} from './model.js'
import {standardCat,bayPassage} from './vessels.js'

const white=0xffefd2,ink=0x312b2a,orange=0xf29a46
const coats=[
  // 底毛，斑纹，足尖，左耳，右耳
  [orange,0xb7491d,white,orange,orange],
  [0x998472,0x483833,white,0x604f42,0x604f42],
  [white,ink,white,ink,ink],
  [white,orange,white,ink,orange],
  [0xfff4dc,0xfff4dc,0xfff4dc,white,white],
  [0x363037,0x363037,0x363037,ink,ink],
  [0xadb5bc,0x526175,white,0x526175,0x526175],
  [white,0xce6c2d,white,0xce6c2d,white]
]
const scarves=[0x2c8486,0xa33428,0x365883,0xedab3a,0xb45738,0x507358,0xb26c81,0xe8ce8b,0x44778d]
const {PI,sin,cos,abs}=Math
export function furColor(i,region,x,y,z) {
  const [base,mark]=coats[i]
  if(i===4||i===5)return base
  if(region==='tail')return z>.91?base:sin(z*29)>.09?mark:(i===3?ink:base)
  const wave=.07*sin(8*x+3*z)+.038*cos(11*y-2*z)
  if(i===0||i===1||i===6){
    if(region==='head'){
      if(y<-.4+z*.23)return white
      if(y>.28&&abs(x)<.54&&cos(x*22+sin(y*7)*.52)>.17+(1-y)*.38)return mark
      if(abs(x)>.54&&y<.33&&cos(17*y+2*z)> .42)return mark
    }else{
      if(y<-.4||z>.62)return white
      if(y>.78||cos(17*z+3*abs(x)+wave)>.31-y*.23&&y>-.18+.16*sin(7*z))return mark
    }
  }else if(region==='head'){
    if(y>.22-abs(x)*.84+wave&&Math.abs(x)>.08-.29*y)return i===3&&x<0?ink:mark
    if(z<-.2&&y>-.41+wave)return mark
  }else{
    if((z+.37)**2+(y-.66)**2<.48+wave)return i===3?ink:mark
    if((z-.54)**2+(y-.38)**2<.37-wave)return mark
    if(i===3&&z<-.42&&y<.18+wave)return orange
  }
  return base
}
// UV 取自球面和弯曲的尾巴。同一套网格按实例选取纹样，换景、变光不会换猫。
function coatMap(region) {
  const w=384,h=192,n=coats.length,data=new Uint8Array(w*h*n*4)
  for(let i=0;i<n;i++)for(let v=0;v<h;v++)for(let u=0;u<w;u++){
    const a=2*PI*(u+.5)/w,b=PI*(v+.5)/h
    const c=furColor(i,region,-cos(a)*sin(b),-cos(b),region==='tail'?u/w:sin(a)*sin(b))
    const k=4*((i*h+v)*w+u)
    data[k]=c>>16;data[k+1]=c>>8;data[k+2]=c;data[k+3]=255
  }
  const map=new T.DataTexture(data,w,h*n)
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
  const mat=new T.MeshLambertMaterial({map})
  mat.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`
      vMapUv.y=(.012+.976*vMapUv.y+instanceColor.r)/${n}.;
      vColor=vec3(1.);
    `)
  }
  return mat
}
function shawl(){
  const p=[],ix=[]
  for(let j=0;j<=3;j++)for(let k=0;k<=12;k++){
    const a=(k-6)*.253,t=j/3
    p.push(.36*sin(a),.322*cos(a)-t*.045,.08-.37*t-.135*t*cos(a))
    if(j&&k){
      const l=p.length/3-1
      ix.push(l-14,l-13,l,l-14,l,l-1)
    }
  }
  return surface(p,ix)
}
const curve=new T.CatmullRomCurve3([[.02,.2,-.48],[.22,.09,-.55],[.39,.074,-.34],[.43,.073,-.06],[.39,.073,.21],[.25,.072,.34]].map(v=>new T.Vector3(...v)))
register('tail',new T.TubeGeometry(curve,22,.079,9),coatMap('tail'))
register('head',new T.SphereGeometry(1,16,10),coatMap('head'))
register('coat',new T.SphereGeometry(1,14,9),coatMap('body'))
register('shawl',shawl(),new T.MeshLambertMaterial({side:T.DoubleSide}))
register('scarf',new T.TorusGeometry(.264,.045,5,18))
const order=[0,2,1,3,4,6,7,0,5,3,1,4,2,7,6,1,0,3,2]
let serial=0
export function cat(x,y,z,yaw,s=1,style,rest=false,walking=null,head=null) {
  const j=serial++,i=style??order[j%order.length]
  const cloth=scarves[(j*5+Math.floor(j/6))%scarves.length]
  const [base,mark,paw,left,right]=coats[i]
  const tex=new T.Color(i,0,0)
  // 旧短埠局部 1 单位折合 0.4 米。统一以成年坐猫的头顶（不含耳）校准全身。
  const width=.95+.1*cos(5.4*j),kitten=(s>.55?s*.4:s)<.344,neck=rest?.35:.599
  s*=standardCat.seated/(.4*(.881+.277))
  const pose=rest?.28:.4
  detail(()=>local(x,y,z,yaw,()=>{
    const piece=(type,x,y,z,w,h,d,c,ry=0,rx=0,rz=0)=>part(type,x*s,y*s,z*s,w*s,h*s,d*s,c,ry,rx,rz)
    const oval=(...p)=>piece('dot',...p)
    if(walking){
      piece('coat',0,.654,-.09,.289*width,.316,.616,tex)
      // 腿各有独立的肩、胯支点。落地时脚掌向后蹬，收回时抬离地面。
      for(const side of [-1,1])for(const front of [-1,1]){
        const leg=new T.Group()
        leg.position.set(side*.146*s,.65*s,(front*.379-.09)*s)
        walking.body.add(leg)
        walking.legs.push({leg,offset:(side<0?PI:0)+(front<0?0:PI*.81)})
        group(leg,()=>{
          oval(0,-.214,0,.104,.297,.119,front<0?mark:base)
          oval(0,-.453,0,.078,.172,.084,base)
          oval(0,-.577,.032,.089,.073,.123,paw)
        })
      }
      walking.scale=s
      piece('tail',-.157,1.166,-.623,.71,1,1,tex,0,-1.96)
      piece('shawl',0,.655,.343,width*.94,.968,1.06,cloth,0,-.14,.044)
      piece('scarf',0,.718,.339,width,.96,1,cloth,0,.79)
    }else{
      if(rest)oval(0,.26,.236,.243,.211,.27,i===5?base:white)
      piece('coat',0,pose,-.123,.337*width,pose,.485,tex)
      if(!rest)oval(0,.51,.113,.273*width,.361,.267,i===5?base:white,0,.31)
      for(const k of [-1,1]){
        if(rest)oval(k*.136,.149,.306,.108,.116,.258,base,0,.235)
        else oval(k*.134,.251,.182,.103,.251,.118,base)
        oval(k*.134,.079,rest?.485:.247,.104,.08,.155,paw)
      }
      piece('tail',0,0,0,width,1,rest?1.1:1,tex)
      oval(.25*width,.072,rest?.374:.34,.073,.071,.075,base)
      // 一片弧形短披巾随肩背落下，前足处敞开。
      const fold=rest?.45:.65
      piece('shawl',0,rest?.36:.54,rest?.13:.1,width*1.04,rest?.92:1,.98+.22*sin(j*2),cloth,0,-.05,.12*cos(j))
      piece('scarf',0,neck,rest?.213:.12,width*1.08,1.05,1,cloth,0,rest?1.1:1.31)
      const side=j%2?1:-1
      oval(side*.201,fold-.08,rest?.32:.31,.064,.072,.066,j%3?0xfabc56:cloth)
    }
    const scale=kitten?1.09:1,chin=walking?.94:rest?.475:.881
    const face=()=>{
      piece('head',0,0,0,.325*scale,.277*scale,.283*scale,tex)
      for(const k of [-1,1]){
        const ear=k<0?left:right
        piece('tip',k*.202,.259*scale,0,.141,.301,.12,ear,0,0,-.18*k)
        piece('tip',k*.202,.273*scale,.046,.085,.195,.079,0xe4927a,0,0,-.18*k)
        const shut=rest&&(j%3!==1||style===0)
        oval(k*.126,.019,.259*scale,.049,shut?.009:.052,.022,shut?0x201711:0xb3bd72)
        if(!shut){
          oval(k*.126,.019,.276*scale,.028,.044,.014,0x151313)
          oval(k*.126-.009,.04,.289*scale,.009,.011,.005,0xfffbe6)
        }
        oval(k*.057,-.072,.26*scale,.075,.06,.049,i===5?0x554749:white)
      }
      oval(0,-.045,.307*scale,.035,.023,.017,0xc16a61)
    }
    const forward=(walking?.507:rest?.426:.228)*s
    if(head){
      head.position.set(0,chin*s,forward)
      group(head,face)
    }else local(0,chin*s,forward,walking?0:.26*sin(j*3.61),face)
  }))
}

// 伏在栈边的两只猫离水道的距离不同。身子压在原处，近船走到跟前才转脸。
const watchers=[]
export function watchBay(x,z,yaw,size,style){
  const body=new T.Group(),head=new T.Group()
  body.position.set(x,.305,z)
  body.rotation.y=yaw
  head.name='watching-bay'
  body.add(head)
  river.add(body)
  group(body,()=>cat(0,0,0,0,size,style,false,null,head))
  watchers.push({body,head})
}

// 只让有连续平地的猫巡游。弧长决定脚步，帧率变动不改变速度。
const walkers=[]
export function stroll(y,path,style,size=.4,speed=.38){
  const route=new T.CatmullRomCurve3(path.map(([x,z])=>new T.Vector3(x,y,z)),true)
  route.arcLengthDivisions=1024
  const body=new T.Group()
  body.name='strolling-cat'
  const rig={body,legs:[],route,speed,length:route.getLength(),pauseAt:12+walkers.length*3}
  group(body,()=>cat(0,0,0,0,size,style,false,rig))
  world.add(body)
  walkers.push(rig)
  place(rig,0)
}
function place({body,route,speed,length,scale,legs,pauseAt},time){
  // 半秒收步，四爪都落稳后歇一阵，再从上一步接着走。
  const cycle=2*pauseAt+5,elapsed=time%cycle-pauseAt
  const ramp=t=>t*t
  const lost=elapsed<=0?0:elapsed<.5?ramp(elapsed):elapsed<4.5?elapsed-.25:
    elapsed<5?4.5-ramp(5-elapsed):4.5
  const stride=Math.min(1,Math.max(0,1-2*elapsed,2*elapsed-9))
  const distance=(time-Math.floor(time/cycle)*4.5-lost)*speed,t=distance%length/length
  const d=route.getTangentAt(t),phase=2*PI*distance/(1.46*scale)
  route.getPointAt(t,body.position)
  body.rotation.y=Math.atan2(d.x,d.z)
  const bob=.012*scale*sin(phase*2)*stride
  body.position.y+=bob
  for(const {leg,offset} of legs){
    const step=phase+offset
    const reach=.36*2/PI*Math.asin(sin(step))*stride
    leg.rotation.x=-Math.atan2(reach,.58)
    // 足尖在踝前 0.032 个体长单位，倾斜时补上椭球下缘的高度差。
    const tilt=sin(leg.rotation.x)
    const ankle=.577+.032*tilt+Math.hypot(.073,.123*tilt)
    leg.position.y=scale*(ankle+.133*stride*Math.max(0,cos(step)))-bob
    leg.scale.y=1/cos(leg.rotation.x)
  }
}
export function advanceCats(time,eye){
  let near=false
  const boat=bayPassage(Math.max(0,time-.32))
  for(const {body,head} of watchers){
    const dx=boat.x-body.position.x,dz=boat.z-body.position.z
    const interest=T.MathUtils.smoothstep(23-abs(dx),0,15)
    head.rotation.y=interest*T.MathUtils.clamp(Math.atan2(dx,dz)-body.rotation.y,-.98,.98)
    head.rotation.x=-.14*interest
    if(body.position.distanceTo(eye)<52)near=true
  }
  for(const rig of walkers){
    if(rig.body.position.distanceTo(eye)>32+rig.length)continue
    place(rig,time)
    if(rig.body.position.distanceTo(eye)<24)near=true
  }
  return near
}
