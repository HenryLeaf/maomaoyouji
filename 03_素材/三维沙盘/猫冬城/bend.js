import * as T from 'three'
import {river,routes,sites} from './atlas.js'

const {sin,cos,PI,min,max,hypot,abs,exp}=Math
const X=u=>(u-600)*.34,Z=v=>(v-340)*.34
const smooth=(a,b,v)=>T.MathUtils.smoothstep(v,a,b)
const hill=(v,w)=>exp(-((v/w)**2))
const bark=0x4b3029,clay=0x985336,oak=0x73412c,ink=0x362628,rock=0x736360,snow=0xf6faff
const fur=[0x392f33,0xc06e39,0xfef5d5,0xcdbbaf,0x848083]
function path(d){
 const el=document.createElementNS('http://www.w3.org/2000/svg','path')
 el.setAttribute('d',d)
 return el
}
function sample(line,t){
 const p=line.getPointAtLength(t)
 return [X(p.x),Z(p.y)]
}
// A single river centreline drives channel, ice, terrain, planting and two boat sightings.
function valley(){
 const line=path(river.replace(/^M-65 836/,'M-810 1610 Q-405 958 -65 836')+' Q-320 -37 -930 -880')
 const lengths=line.getTotalLength(),spine=[],cells=new Map()
 for(let i=0;i<lengths;i+=3){
  const [x,z]=sample(line,i),[a,b]=sample(line,i+1)
  const l=hypot(a-x,b-z)
  if(!l)continue
  spine.push([x,z,(b-z)/l,(x-a)/l,i*.34])
  const u=Math.floor(x/32),v=Math.floor(z/32)
  for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
   const key=(u+j)*1024+v+k
   if(!cells.has(key))cells.set(key,[])
   cells.get(key).push([x,z])
  }
 }
 function distance(x,z){
  const list=cells.get(Math.floor(x/32)*1024+Math.floor(z/32))
  let best=64*64
  if(list)for(let i=0;i<list.length;i++){
   const p=list[i],a=x-p[0],b=z-p[1]
   best=min(best,a*a+b*b)
  }
  return Math.sqrt(best)
 }
 function contour(x,z){
  const d=distance(x,z)+.55*sin(x*.34+z*.2)+.33*cos(z*.5-x*.26)
  const ridge=12.8*hill(z+9-4*sin(.033*x),44)*smooth(-235,-125,x)*(1-smooth(82,188,x))
  const outer=smooth(108,242,hypot(x*.83,z))
  const wave=sin(x*.047+z*.013)*cos(z*.036)+.34*sin(x*.098+z*.085)
  const land=2.8+ridge+9*hill(x+124,55)*hill(z+13,46)+wave+outer*(12+7*wave+5*sin(x*.03))
  return -3+4.6*smooth(11,21,d)+(land-1.6)*smooth(18,49,d)
 }
 // Benches cut into the hill at the well, houses, boat sheds and lane wall.
 const levels=[[416,468,13,5],[619,243,5,4.6],[380,259,3,2.6],[599,296,8,6],
  [415,313,3,3],[890,347,5.5,4],[743,502,5,2.4],[219,296,5,3.9]]
  .map(([u,v,w,l])=>[X(u),Z(v),w,l,contour(X(u),Z(v))])
 function ground(x,z){
  let h=contour(x,z)
  for(const [a,b,w,l,y] of levels){
   const u=abs(x-a),v=abs(z-b)
   if(u<w+5&&v<l+4)h+=(y-h)*(1-smooth(w,w+5,u))*(1-smooth(l,l+4,v))*smooth(17,21,distance(x,z))
  }
  return h
 }
 return {ground,spine,distance}
}
// Deterministic ridge relief in world coordinates, continuous across the north seam.
function noise(x,z){
 const hash=(i,j)=>{
  let h=Math.imul(i,93131)^Math.imul(j,198491317)
  h=Math.imul(h^(h>>>16),0x45d9f3b)
  return ((h^(h>>>16))>>>0)/2147483648-1
 }
 const i=Math.floor(x),j=Math.floor(z),u=smooth(0,1,x-i),v=smooth(0,1,z-j)
 return (1-v)*((1-u)*hash(i,j)+u*hash(i+1,j))+v*((1-u)*hash(i,j+1)+u*hash(i+1,j+1))
}
function relief(x,z){
 let sum=0,scale=1
 for(let i=0;i<5;i++){
  sum+=(.37-abs(noise(x,z)))*scale
  const u=x*1.58+z*1.27+3.3
  z=z*1.58-x*1.27-8.7;x=u;scale*=.51
 }
 return sum
}
function stream(scene,spine,thaw,time){
 const positions=[],indices=[],tex=[]
 for(let i=0;i<spine.length;i++){
  const [x,z,nx,nz,t]=spine[i]
  for(let j=-1;j<=1;j+=2){
   positions.push(x+nx*21*j,0,z+nz*21*j)
   tex.push(t,j*21)
  }
  const a=i*2
  if(i)indices.push(a-2,a-1,a,a,a-1,a+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 g.setIndex(indices)
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{thaw,time},vertexShader:`
 varying vec2 along;varying vec3 p;
 void main(){p=position;along=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 along;varying vec3 p;uniform float thaw,time;
 void main(){
  float x=along.x,v=along.y;
  float h=sin(x*.22+v*2.7+2.*cos(x*.37-v*.25))+.6*cos(x*.75-v*2.4)+.3*sin(v*6.+sin(x*1.7));
  float edge=abs(v+sin(x*.26)*.48+cos(x*.083)*1.24)+h*.28;
  float lead=(1.-smoothstep(32.,70.,abs(p.x+93.)))*smoothstep(36.,51.,p.z);
  float ice=thaw>.5?0.:smoothstep(-.14,.14,edge+1.-lead*5.4);
  float haze=1.-exp(-.0000025*dot(cameraPosition-p,cameraPosition-p));
  float rim=pow(1.-abs(normalize(cameraPosition-p).y),3.);
  vec3 blue=mix(vec3(.072,.295,.335),vec3(.18,.535,.55),smoothstep(0.,15.,abs(v)));
  blue+=rim*vec3(.35,.34,.36)+.018*h+.27*smoothstep(1.6,1.87,h);
  vec3 sheet=mix(vec3(.27,.55,.67),vec3(.76,.89,.93),smoothstep(0.,7.,edge+1.-lead*5.4));
  sheet+=.011*h+.031*sin(x*.052+sin(v*.6+cos(x*.42)))+.04*rim;
  vec3 c=mix(blue,sheet,ice);
  if(time>.5)c=mix(c*vec3(.88,.68,.72),vec3(1.,.64,.36),rim*.61);
  if(time>1.5)c=mix(blue,sheet,ice)*vec3(.29,.39,.59);
  c=mix(c,time>1.5?vec3(.17,.23,.42):vec3(.74,.79,.89),haze*.53);
  gl_FragColor=vec4(pow(max(c,vec3(.001)),vec3(2.2)),1.);
  #include <colorspace_fragment>
 }`})
 scene.add(new T.Mesh(g,mat))
}

export function buildBend(kit){
 const {scene,box,put,post,beam,local,only,roof,cat,bowl,lamp,grid,daylight,thaw,time,pine,ridges}=kit
 const {ground,spine,distance}=valley()
 let seed=3145
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pick=values=>values[Math.floor(random()*values.length)]
 const height=(u,v)=>ground(X(u),Z(v))
 const sites3=sites.map(([name,u,v])=>[name,X(u),height(u,v),Z(v)])
 const groundMat=new T.MeshLambertMaterial({side:T.DoubleSide})
 const map=grid(352,324,(a,b)=>{
  const stretch=t=>t*(169+87*t*t+330*t**10)
  const x=stretch(2*a-1),z=stretch(2*b-1)
  return [x,ground(x,z)-.012,z]
 },groundMat)
 const xyz=map.geometry.attributes.position,uv=[]
 for(let i=0;i<xyz.count;i++)uv.push(.5+xyz.getX(i)/440,.5-xyz.getZ(i)/440)
 map.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const lanes=routes.flatMap(s=>s.split(/ (?=M)/)).map(path)
 const roadPoints=lanes.flatMap(l=>{
  const n=l.getTotalLength(),points=[]
  for(let t=0;t<n;t+=3)points.push(sample(l,t))
  return points
 })
 const nearRoad=(x,z,r)=>roadPoints.some(([a,b])=>(a-x)**2+(b-z)**2<r*r)
 const homes=[]
 function streetMap(winter){
  const c=document.createElement('canvas')
  c.width=c.height=2048
  const g=c.getContext('2d'),scale=2048/440
  g.fillStyle=winter?'#dfebf7':'#8d9c58';g.fillRect(0,0,c.width,c.height)
  g.setTransform(scale,0,0,scale,1024,1024)
  for(let i=0;i<18000;i++){
   g.fillStyle=winter?'rgba(255,255,255,.075)':i%2?'rgba(228,200,90,.1)':'rgba(36,84,60,.1)'
   g.beginPath()
   g.ellipse((random()-.5)*440,(random()-.5)*440,random()*5+.1,random()*2+.1,random(),0,2*PI)
   g.fill()
  }
  for(const [x,z,w,d,a] of homes){
   g.save();g.translate(x,z);g.rotate(-a)
   g.fillStyle='#10243944';g.fillRect(-w*.58,-d*.65,w*1.16,d*1.3);g.restore()
  }
  g.scale(.34,.34);g.translate(-600,-340)
  g.lineCap='round';g.lineJoin='round'
  for(const [i,p] of routes.entries()){
   const curve=new Path2D(p)
   for(const [j,w] of [13,10,6].entries()){
    g.strokeStyle=(winter?['#647a943b','#97aabcba','#ced9e3']:['#6d644552','#946f50db','#debd85'])[j]
    g.lineWidth=w*(i===0?1.35:i>6?.72:1)
    g.stroke(curve)
   }
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
 }
 stream(scene,spine,thaw,time)
 // White Ridge lies west by south. Keep the opposite, northern skyline low.
 for(let k=0;k<3;k++){
  const hills=grid([310,512,984][k],[28,42,80][k],(u,t)=>{
   const a=u*2*PI,delta=Math.atan2(sin(a+1.285),cos(a+1.285))
   const r=[245,380,570][k]+t*[185,270,462][k]+12*sin(a*7)+20*sin(a*4)
   const x=sin(a)*r,z=cos(a)*r
   const peak=max(0,1-abs(t-.62+.08*noise(x*.008,z*.008))*2.32)
   const south=.41+.59*smooth(-.98,.23,cos(a))
   const massif=hill(delta,.187)+.5*hill(delta+.32,.16)+.26*hill(delta-.26,.16)
   const h=[25,69,103][k]*south+[5,31,147][k]*massif
   const fold=relief(x*.012,z*.012)
   const channel=k===2?1:smooth(19,54,distance(x,z))
   return [x,-6+h*peak**1.28*(1+.49*fold)*channel,z]
  },ridges)
  hills.receiveShadow=false
 }
 const chimneys=[]
 function window(x,y,z,w=1.12,h=1){
  box(x,y,z,w+.19,h+.23,.16,ink)
  put('paper',x,y,z+.095,w,h,.055,pick([0xffbd76,0xffd293,0xe59954]))
  box(x,y,z+.14,.067,h,.052,oak)
  box(x,y+.1,z+.14,w,.052,.056,oak)
  box(x,y-h*.5-.12,z+.14,w+.3,.12,.39,oak)
  only('snow',()=>box(x,y-h*.5-.032,z+.21,w+.29,.08,.25,snow))
 }
 function stack(x,y,z,h){
  box(x,y+h*.5,z,.55,h,.59,rock);box(x,y+h,z,.79,.18,.8,ink)
  if(random()<.43)chimneys.push(kit.world(x,y+h,z))
 }
 function lodge(x,z,w,d,a,n,detail=false){
  const base=ground(x,z),wall=2.54*n,r=d*(.3+.1*random()),tone=pick([0x6b3d31,0x8e5338,0xa26042,0x774131,0x855238])
  homes.push([x,z,w,d,a])
  local(x,base,z,a,()=>{
   const levels=[-1,1].flatMap(i=>[-1,1].map(j=>ground(x+i*w*.5*cos(a)+j*d*.5*sin(a),z-i*w*.5*sin(a)+j*d*.5*cos(a))-base))
   const y=max(0,...levels)*.42,lo=min(-.3,...levels)-.28
   box(0,(lo+y+.32)/2,0,w+.12,y+.32-lo,d+.13,rock)
   local(0,y,0,0,()=>{
    box(0,wall*.5+.14,0,w,wall-.27,d,tone)
    for(let i=0;i<6;i++)box(0,wall+r*(i+.5)/6,0,w,r/6+.03,d*(1-i/6),tone)
    roof(w+1.04,d+1.27,wall,r+.38,.32,detail)
    if(random()<.83)stack(-w*.29,wall,-.4,r+1.34)
    for(const side of [0,PI]){
     local(0,0,0,side,()=>{
      for(let j=0;j<n;j++){
       for(const s of [-1,1]){
        const u=s*w*.279
        if(detail)window(u,1.43+j*2.54,d/2,1.51)
        else {
         const v=1.43+j*2.54
         put('paper',u,v,d/2+.03,w*.2,.95,.08,pick([0xf2ac6c,0xf7ce9a,0xe38647]))
         box(u,v,d/2+.09,.07,1,.055,ink)
         box(u,v-.5,d/2+.1,w*.21,.12,.29,oak)
        }
       }
       box(0,j*2.54+.43,d/2,w+.12,.17,.23,ink)
      }
      for(let j=0;j<n;j++){
       const y=1.47+j*2.54
       box(w*.5,y,0,.11,1.48,1.69,ink)
       put('paper',w*.5+.08,y,0,.05,1.13,1.34,0xffbf78)
       box(w*.5+.12,y,0,.1,1.14,.07,oak)
       box(w*.5+.12,y+.12,0,.1,.07,1.37,oak)
       box(w*.5+.16,y-.63,0,.36,.14,1.8,oak)
       only('snow',()=>box(w*.5+.18,y-.53,0,.32,.088,1.77,snow))
      }
      box(w*.5+.04,wall-.14,0,.21,.22,d+.18,ink)
      for(const j of [-1,1])box(w*.5+.03,wall*.5,j*(d*.5-.05),.18,wall,.19,oak)
     })
    }
    box(0,.93,d*.5+.26,1.19,1.86,.62,ink)
    box(0,.79,d*.5+.6,.88,1.55,.09,oak)
    box(0,1.97,d*.5+.51,1.96,.17,1.49,ink,0,.23)
    only('snow',()=>box(0,2.08,d*.5+.51,2,.19,1.51,snow,0,.23))
    if(detail)lamp(.72,1.58,d*.5+.67,.17)
   })
  })
 }
 const open=(x,z)=>hill(x-18,23)*hill(z-35,17)>.28
 const reserve=[10,8,7,15,11,11,16,10,7,10,11]
 const free=(x,z,r)=>sites3.every(([,a,,b],i)=>hypot(x-a,z-b)>reserve[i]+r)
 for(const path of lanes){
  const length=path.getTotalLength()
  for(let t=3;t<length;t+=20+random()*6){
   const [x,z]=sample(path,t),[u,v]=sample(path,t+1)
   const angle=Math.atan2(z-v,u-x)
   for(const side of [-1,1]){
    const s=side*(6+random()*1.82),a=x+s*sin(angle),b=z+s*cos(angle)
    if(a< -125||a>126||open(a,b)||!free(a,b,2)||distance(a,b)<26||nearRoad(a,b,5.3))continue
    if(a< -17&&a> -99&&abs(b-36+(.293*(a+21)))<8)continue
    if(homes.some(([m,n])=>hypot(a-m,b-n)<9.9))continue
    lodge(a,b,5.8+random()*1.64,4.6+random()*1.24,angle+(s>0?PI:0),random()<.36?2:1)
   }
  }
 }
 for(let i=0;i<3200;i++){
  const x=random()*600-300,z=random()*470-235
  if(distance(x,z)<20||free(x,z,1)===false||nearRoad(x,z,4)||open(x,z))continue
  if(x> -116&&x<120&&z> -61&&z<71&&random()<.74)continue
  if(x< -19&&x> -158&&abs(z-36+.293*(x+21))<10)continue
  if(homes.some(([a,b])=>hypot(a-x,b-z)<6))continue
  if(sin(x*.14+z*.046)+cos(z*.124)-.32*sin(x*.066-z*.11)<-.43)continue
  pine(x,z,3.9+random()*9,false,ground)
 }
 // Local coordinates around each landmark, +Z south.
 function site(i,fn,a=0){
  const [,x,y,z]=sites3[i]
  local(x,y,z,a,()=>fn(x,y,z))
 }
 // The sunny hillside remains open. A few neighbours have found the sheltered patch.
 site(0,(x,y,z)=>{
  for(let j=0;j<9;j++){
   const a=3.1*cos(j*2.4)*Math.sqrt(j),b=2.75*sin(j*2.4)*Math.sqrt(j)
   cat(a,ground(x+a,z+b)-y+.018,b,random()*PI,pick(fur),j%3?'sleep':'sit')
  }
  only('bloom',()=>{
   for(let i=0;i<450;i++){
    const a=random()*47-22,b=random()*27-13
    if(nearRoad(x+a,z+b,2.3))continue
    put('lump',a,ground(x+a,z+b)-y+.095,b,.116,.13,.11,pick([0xffed96,0xe7efff,0xffb32f]))
   }
  })
 })
 const west=sites3[1]
 for(const [dx,dz,h] of [[-4,6.45,11],[-6,-5,11],[-13,8,13],[-11,-6,9],[-19,-4,7.6],[-17,5,11.8]]){
  const x=west[1]+dx,z=west[3]+dz
  if(!nearRoad(x,z,2.1)&&!homes.some(([a,b])=>hypot(a-x,b-z)<4.9))pine(x,z,h,true,ground)
 }
 lodge(X(219),Z(296),8,6,.06,2,true)
 // Well at the fork. Leave the actual path clear past its curb.
 site(2,(x,y,z)=>{
  const a=-4,b=3.4
  local(a,ground(x+a,z+b)-y,b,0,()=>{
   post(0,-.92,0,1.45,1.1,rock)
   for(let i=0;i<14;i++){
    const a=i*PI/7
    box(sin(a),.4,cos(a),.44,.54,.32,i%2?0x8e7971:0x766260,a)
   }
   post(0,.62,0,1.13,.12,oak)
   for(let i=-3;i<=3;i++)box(i*.3,.757,0,.29,.08,2.17-.094*i*i,clay)
   box(0,.85,0,.74,.14,.14,ink)
   for(const u of [-1.4,1.4])post(u,0,0,.12,2.9)
   beam([-1.6,2.52,0],[1.6,2.52,0],.22,ink)
   roof(4,3.75,2.56,1.45,.21)
   lamp(-1.1,1.99,0,.17)
   cat(.13,.018,1.46,2.32,fur[1])
  })
 })
 // The kitchen, with the high row of lit windows above two roofs.
 site(3,(x,y,z)=>{
  local(0,ground(x,z-6.2)-y,-6.2,0,()=>{
   box(0,1.15,0,14,6.9,8,clay)
   for(let i=-3;i<=3;i++)window(i*1.95,2.95,4,1.28,1.71)
   roof(16.1,10,4.62,3.13,.43)
   box(0,7.72,0,10,2.44,2.94,oak)
   for(let i=-3;i<=3;i++)window(i*1.26,8.09,1.46,.74,.85)
   roof(11,4.32,8.92,1.64,.29)
   for(const i of [-1,1]){stack(i*5.36,4.3,-.33,6.88);stack(i*3.6,3.7,-2,4.75)}
   for(let j=0;j<5;j++)for(let k=-9;k<=9;k++)box(k*.65+(j%2)*.24,.28+.26*j,4.14,.635,.24,.4,j%2?0x96462b:0xae5731)
   box(0,.07,4.82,13.7,.21,1.55,rock)
   for(let j=0;j<6;j++)cat((j-2.5)*1.23,.18,4.79,random()*PI,fur[j%5],j%3?'sleep':'loaf')
  })
 })
 // The long market descends in small timber bays. The last bay is open to the southwest.
 const end=sites3[4],angle=-.34
 const station=(i,d=3.15)=>{
  const x=end[1]-sin(angle)*i*d,z=end[3]-cos(angle)*i*d
  return [x,ground(x,z),z]
 }
 for(let j=0;j<12;j++){
  const [x,y,z]=station(j),[,v]=station(j+1)
  local(x,y,z,angle,()=>{
   const h=v-y
   for(let i=0;i<9;i++){
    const top=.31+i*h/9
    box(0,top-.44,-(i+.5)*.35,4,.88,.345,i%2?0x9a694a:0x885236)
   }
   for(const s of [-1,1]){
    post(1.78*s,-.46,0,.133,3.92)
    beam([s*1.78,3,0],[s*1.78,3+h,-3.15],.25,ink)
    if(j>1&&s===1){
     box(1.85,1.74+h*.46,-1.57,.16,2.5,3.15,oak)
     only('snow',()=>{
      box(1.32,.91+h*.47,-1.52,.89,.19,2.72,clay)
      for(let i=-1;i<=1;i++)bowl(1.26,1.01+h*.47,-1.52+.52*i,.205,i?0x897f5b:0x477480)
     })
    }
   }
   beam([-2.14,3,0],[2.14,3,0],.23,ink)
   local(0,h*.5+.35,-1.57,PI/2,()=>roof(3.31,4.78,3,1.37,.23,false))
   if(j%3===1)lamp(-1.62,2.26,-.4,.195)
   if(!j){
    box(-1.12,.35,-.62,1.43,.08,1.17,0xc8904c)
    for(let i=0;i<17;i++)box(-1.73+i*.075,.398,-.62,.046,.015,1.08,0xe2b26b)
    cat(-1.13,.409,-.56,.69,0x29232c,'sleep')
   }
  })
 }
 site(5,(x,y,z)=>{
  for(let i=-6;i<=6;i++){
   const a=i*.71,h=ground(x+a,z)-y
   box(a,h+.34,0,.714,1.64,.51,rock)
   only('snow',()=>{
    box(a,h+1.22,0,.74,.21,.62,snow)
   })
  }
  only('snow',()=>{
   for(const side of [-1,1])for(const a of [-2.65,0,2.65]){
    put('bank',a,-.053,side*.49,2.83,1.27,2.36+side*.28+.14*sin(a),snow)
   }
   cat(.04,1.33,0,.23,0x874334)
  })
 })
 function skiff(x,y,z,a,red=false){
  local(x,y,z,a,()=>{
   for(let j=-8;j<=8;j++){
    const u=j/8,k=1-.73*u*u
    box(0,.12+.25*u*u,j*.4,1.84*k,.25,.44,oak)
    for(const side of [-1,1])box(side*.86*k,.39+.36*u*u,j*.4,.17,.73,.44,0x573624)
   }
   for(const v of [-2.1,0,2.1])box(0,.55,v,1.29,.1,.28,clay)
   if(red){
    for(const a of [-1,1])for(const b of [-1,1])post(a*.68,.63,b,.043,1.08)
    for(let i=-4;i<=4;i++)box(.22*i,1.98-i*i*.018,0,.25,.095,2.56,0xa92e16,0,0,-i*.15)
    cat(0,.61,2.1,-.53,0xe9ca95)
   }
  })
 }
 site(6,(x,y,z)=>{
  for(let j=0;j<3;j++){
   const a=-10.5+j*8.35,h=ground(x+a,z)-y
   local(a,h,0,0,()=>{
    box(0,-1.22,0,7.74,2.86,8.8,rock)
    for(const s of [-1,1])for(const i of [-4,0,4])post(s*3.5,.1,i,.15,3.54)
    for(let j=-5;j<=5;j++)box(j*.65,1.84,-4,.63,3.24,.22,oak)
    roof(8.46,9.62,3.55,2.89,.3)
    for(const s of [-1,1]){
     const park=()=>{
      for(const b of [-1.65,1.65])box(s*1.64,.475,b,2.28,.58,.35,bark)
      skiff(s*1.64,.68,0,.01)
     }
     if(j===0&&s===1)park()
     else only('snow',park)
    }
    if(j===1)cat(.12,.21,3.8,-.75,0xe2b569)
   })
  }
 })
 const boatpath=path(river)
 for(const t of [645,1360,2110]){
  const [x,z]=sample(boatpath,t),[u,v]=sample(boatpath,t+1)
  only('thaw',()=>skiff(x,-.125,z,Math.atan2(u-x,v-z),t===1360))
 }
 lodge(X(619),Z(246),9,5.6,PI,1,true)
 site(7,(x,y,z)=>{
  box(0,-.93,-1.86,7.8,2.12,2.12,oak)
  for(let i=-6;i<=6;i++)box(i*.59,.126,-1.95,.577,.05,2.4,clay)
  box(1,.31,-1.92,1.34,.38,.93,ink)
  bowl(1,.51,-1.92,.27,0x7a9596)
  cat(-.56,.156,-2.14,-2.58,0xdfa76c,'loaf')
 })
 site(8,(x,y,z)=>{
  for(let i=0;i<5;i++){
   const a=i-2
   box(a,-.48,-1,.98,1.21,2.57,rock)
  }
  cat(.91,.14,-1.43,PI,0xeea047)
 })
 lodge(X(890),Z(347),9.6,7.23,.08,3,true)
 site(9,()=>{
  box(0,7.2,0,7.3,2.65,6.3,oak)
  for(const a of [0,PI/2,PI,3*PI/2])local(0,0,0,a,()=>{
   for(let j=-1;j<=1;j++)window(j*1.45,11.32,2.24,.82,1.11)
  })
  box(0,9.46,0,5.74,5.44,4.44,oak)
  roof(7.42,6.36,12.1,3,.27)
  stack(2,11.85,0,3.48)
 })
 // Two small, high-resolution prints on the actual slope, without floating decals.
 const paws=document.createElement('canvas')
 paws.width=2048;paws.height=1024
 const g=paws.getContext('2d')
 g.scale(64,64)
 for(const [i,curve] of [
  'M.5 7 C5 7 4 9.3 9 9.3 S14 7.1 15.6 7.4',
  'M.4 11 C4.5 11 5.8 10.8 7 9.38 S7.2 8.2 7.25 7.65'
 ].entries()){
  const trail=path(curve)
  let side=1
  for(let t=.11;t<trail.getTotalLength();t+=.36+.03*cos(5*t)){
   const pt=trail.getPointAtLength(t),ahead=trail.getPointAtLength(t+.02)
   g.save();g.translate(pt.x+16*i,pt.y)
   g.rotate(Math.atan2(ahead.y-pt.y,ahead.x-pt.x)+.08*side)
   g.translate(0,side*.077)
   g.fillStyle='#556684ab'
   g.beginPath();g.ellipse(0,0,.046,.056,0,0,2*PI);g.fill()
   for(let j=-1;j<=1;j++){
    g.beginPath();g.arc(.074-.013*abs(j),.044*j,.021,0,2*PI);g.fill()
   }
   g.restore();side=-side
  }
 }
 const prints=new T.CanvasTexture(paws)
 prints.anisotropy=4
 const winter=streetMap(true),green=streetMap(false)
 groundMat.map=winter
 groundMat.onBeforeCompile=shader=>{
  daylight(shader)
  shader.uniforms.imprint={value:prints}
  shader.uniforms.melt=thaw
  shader.uniforms.here={value:[3,4].map(i=>new T.Vector2(sites3[i][1],sites3[i][3]))}
  shader.fragmentShader='uniform sampler2D imprint;uniform vec2 here[2];uniform float melt;\n'+
   shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(melt<.5){
    for(int i=0;i<2;i++){
     vec2 uv=(place.xz-here[i])/16.+.5;
     if(all(lessThan(abs(uv-.5),vec2(.5)))){
      float paw=texture2D(imprint,vec2((float(i)+uv.x)*.5,1.-uv.y)).a;
      outgoingLight*=1.-paw*vec3(.61,.53,.4);
     }
    }
   }
   #include <opaque_fragment>`)
 }

 return {ground,sites:sites3,chimneys,season(s){
  groundMat.map=s?green:winter
  groundMat.color.set(s===1?0xffe8cc:0xffffff)
 }}
}
