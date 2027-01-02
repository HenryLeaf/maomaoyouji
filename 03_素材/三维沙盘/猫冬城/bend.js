import {body as spec,metrics} from '../共同营造/世界.js'
import {village,quarry} from './snowVillage.js'
import {snowline} from './snowline.js'
import {meshHeight,lakeSlope,pad} from './hillside.js'
import {waterField} from './waters.js'
import {benches,opposite,outside} from './shores.js'
import {layout} from './wards.js'
import {capital} from './capital.js'
import {upland,markets,slips} from './wards.js'
import {passage,iceField} from './river.js'
import {grade,trace,grove,trailX} from './cedar.js'
import {westRoom} from './west.js'
import {lot,inside,intersects,alleys} from './lots.js'
import {settle} from './houses.js'
import {neighbours,teaRoom,winterLane,roofWalk,riverMist} from './lanes.js'
import * as T from 'three'
import {river,routes,sites,scale,worldX as X,worldZ as Z} from './atlas.js'

const {sin,cos,PI,min,max,hypot,abs,exp}=Math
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
// A single river centreline drives channel, ice, terrain, planting and three boat sightings.
function valley(){
 const line=path(river.replace(/^M-65 836/,'M-810 1610 Q-405 958 -65 836')+' Q-320 -37 -930 -880')
 const lengths=line.getTotalLength(),spine=[],cells=new Map()
 for(let i=0;i<lengths;i+=3.3){
  const [x,z]=sample(line,i),[a,b]=sample(line,i+1)
  const l=hypot(a-x,b-z)
  if(!l)continue
  spine.push([x,z,(b-z)/l,(x-a)/l,i*scale])
 }
 // Keep every old sample in place. Carry both ends into the foothills.
 for(const end of [0,1]){
  const [a,b,nx,nz,s]=end?spine.at(-1):spine[0]
  for(let i=1;i<=296;i++){
   const t=(end?1:-1)*i*1.93
   const side=end?1:-1
   const w=side*.00335*t
   const dx=-nz*cos(w)-nx*sin(w),dz=nx*cos(w)-nz*sin(w)
   const k=side/.00335
   const p=[a+k*(-nz*sin(w)+nx*(cos(w)-1)),b+k*(nx*sin(w)+nz*(cos(w)-1)),dz,-dx,s+t]
   if(end)spine.push(p)
   else spine.unshift(p)
  }
 }
 for(const [x,z] of spine){
  const u=Math.floor(x/32),v=Math.floor(z/32)
  for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
   const key=(u+j)*1024+v+k
   if(!cells.has(key))cells.set(key,[])
   cells.get(key).push([x,z])
  }
 }
 function distance(x,z){
  const list=cells.get(Math.floor(x/32)*1024+Math.floor(z/32))
  let best=80*80
  if(list)for(let i=0;i<list.length;i++){
   const p=list[i],a=x-p[0],b=z-p[1]
   best=min(best,a*a+b*b)
  }
  return Math.sqrt(best)
 }
 const basin=waterField(spine)
 function contour(x,z){
  const d=distance(x,z)+.55*sin(x*.34+z*.2)+.33*cos(z*.5-x*.26)
  const ridge=26*hill(z+9-8*sin(.023*x),78)*smooth(-347,-184,x)*(1-smooth(132,274,x))
  const outer=smooth(165,300,hypot(x*.46,z))
  const wave=sin(x*.047+z*.013)*cos(z*.036)+.34*sin(x*.098+z*.085)
  const folds=4*hill(x-101,46)*hill(z-44,28)+6*hill(x+61,37)*hill(z-27,33)
    -4.1*hill(x+17,37)*hill(z+31,38)+5*hill(x-139,40)*hill(z+24,52)
  const shoulder=8.7*hill(x+34,19)*hill(z-56,22)+4.6*hill(x-166,34)*hill(z+1,41)
  const land=3.1+ridge+folds+shoulder+11*hill(x+211,64)*hill(z+19,55)+1.42*wave+outer*(12+7*wave+5*sin(x*.03))
  return upland(x,z,-3+5*smooth(17,31,d)+(land-2)*smooth(26,85,d),d)
 }
 // Bench widths are in house units, not SVG units.
 const tables=[
  ...markets.map(([x,z])=>[x,z,21,15,contour(x,z)]),
  ...slips(spine).flatMap(h=>[-1,0,1].map(j=>{
   const x=h.x+j*h.c*10,z=h.z-j*h.s*10
   return [x,z,6.5,6.5,2.3]
  }))
 ]
 const levels=[[422,468,15,5],[619,246,6,5.6],[380,259,3,2.6],[599,303,9,7],
  [420,309,3,3],[890,347,6,5],[743,502,11,6.5],[219,296,5,3.9]]
  .map(([u,v,w,l])=>[X(u),Z(v),w,l,contour(X(u),Z(v))])
 function ground(x,z){
  let h=basin.height(x,z,contour(x,z),distance(x,z))
  if(x< -295){
   for(const [a,b,w,l,y] of tables){
    const r=max(abs(x-a)-w,abs(z-b)-l)
    if(r<12)h+=(y-h)*(1-smooth(0,12,r))*smooth(24,29,distance(x,z))
   }
  }
  for(const [a,b,w,l,y] of levels){
   const u=abs(x-a),v=abs(z-b)
   if(u<w+5&&v<l+4)h+=(y-h)*(1-smooth(w,w+5,u))*(1-smooth(l,l+4,v))*smooth(24,30,distance(x,z))
  }
  return h
 }
 return {ground,spine,distance,basin}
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
function stream(scene,thaw,time,breakup,afterglow,boat,reflect){
 // One level water surface. The terrain cuts out the full channel,
 // lake, island and connecting reach without seams or overlapping strips.
 const g=new T.PlaneGeometry(3450,2990).rotateX(-Math.PI/2).translate(-220,0,0)
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{thaw,time,breakup,afterglow,boat,...reflect},vertexShader:`
 varying vec3 p;
 void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 p;uniform float thaw,time,breakup,afterglow;
 uniform vec3 boat;
 uniform sampler2D image;
 uniform float wet;
 uniform mat4 mirror;
 ${iceField}
 void main(){
  float x=p.x+.24*p.z,v=p.z-.24*p.x;
  float lake=1.-smoothstep(-665.,-500.,p.z);
  float leadZ=108.+.216*(p.x+150.)+.0018*pow(abs(p.x+150.),2.);
  float axis=p.z-leadZ;
  float h=sin(x*.22+v*2.7+2.*cos(x*.37-v*.25))+.6*cos(x*.75-v*2.4)+.3*sin(v*6.+sin(x*1.7));
  float edge=abs(axis+sin(x*.26)*.48+cos(x*.083)*1.24)+h*.28;
  float lead=(1.-smoothstep(54.,118.,abs(p.x+144.)))*smoothstep(84.,109.,p.z);
  float ice=thaw>.5||breakup<-.5?0.:smoothstep(-.14,.14,edge+1.-lead*8.4);
  float haze=1.-exp(-.0000025*dot(cameraPosition-p,cameraPosition-p));
  float rim=pow(1.-abs(normalize(cameraPosition-p).y),3.);
  vec3 blue=mix(vec3(.072,.295,.335),vec3(.18,.535,.55),smoothstep(0.,31.,abs(axis)));
  float shelfBlue=.5+.22*sin(.025*p.x+.016*p.z)+.26*cos(.018*p.z);
  blue=mix(blue,mix(vec3(.024,.22,.473),vec3(.062,.656,.709),shelfBlue),.98*lake);
  blue+=rim*vec3(.35,.34,.36)+.018*h+.27*smoothstep(1.6,1.87,h);
  vec3 sheet=mix(vec3(.27,.55,.67),vec3(.76,.89,.93),smoothstep(0.,7.,edge+1.-lead*8.4));
  sheet+=.033*sin(.049*p.z+.021*x)+.034*cos(.075*p.z-.029*x);
  sheet+=.011*h+.031*sin(x*.052+sin(v*.6+cos(x*.42)))+.04*rim;
  if(thaw<.5 && breakup==0. && distance(p.xz,vec2(157.,-945.))<27.){
   vec2 q=abs(p.xz-vec2(157.,-945.));
   if(max(q.x,q.y)<.945)discard;
   float scour=smoothstep(1.7,6.,length(q*vec2(1.2,.68))+.13*h);
   sheet=mix(vec3(.21,.43,.55)+.021*h,sheet,scour);
   // Sample through the surface at different depths, so the inclusions
   // shift relative to one another as the eye crosses the ice.
   vec2 frozenUV=p.xz-vec2(157.,-941.);
   if(length(frozenUV)<1.1){
    vec3 ray=refract(normalize(p-cameraPosition),vec3(0.,1.,0.),.763);
    vec2 offset=ray.xz/max(.3,-ray.y);
    vec2 leaf=frozenUV+vec2(.28,.01)+.072*offset;
    vec2 ab=mat2(.835,-.55,.55,.835)*leaf;
    float w=abs(ab.x)/.218;
    float halfLeaf=.104*max(0.,1.-w*w)*(.93+.07*cos(180.*ab.x));
    float edgeLeaf=abs(ab.y)-halfLeaf;
    float vein=abs(fract((ab.x-abs(ab.y)*.71)*26.)-.5);
    if(w<1.&&edgeLeaf<0.){
     sheet=mix(vec3(.55,.305,.165),vec3(.81,.55,.28),.38*(1.-smoothstep(.0,.08,vein))+.21*w);
     sheet+=.035*sin(126.*ab.x)*cos(89.*ab.y);
    }
    if(abs(ab.y)<.0035&&ab.x>-.267&&ab.x<.217)sheet=vec3(.79,.63,.39);
    for(int j=0;j<24;j++){
     float n=float(j),r=.009+.022*pow(cos(n*2.1),2.);
     vec2 b=frozenUV+offset*(.03+.004*n)-vec2(.206+.095*sin(n*1.3),-.227+.022*n);
     float s=length(b)/r;
     if(s<1.)sheet=mix(sheet,vec3(.81,.957,1.),.27+.52*s*s+.17*b.y/r);
    }
    sheet+=.024*sin(32.*frozenUV.x+4.*sin(6.*frozenUV.y))*(1.-smoothstep(.43,1.,length(frozenUV)));
   }
  }
  vec2 sunPath=normalize(vec2(-1.,.298));
  vec2 here=(p.xz-cameraPosition.xz);
  float foot=length(here);
  float line=pow(max(0.,dot(here/max(foot,.001),sunPath)),64.);
  blue+=line*rim*vec3(.87,.48,.22)*smoothstep(.28,1.49,h+.35)*(step(.5,time)-step(1.5,time));
  if(wet>.5){
   vec4 view=mirror*vec4(p,1.);
   vec2 q=.5+.5*view.xy/view.w;
   float ripples=sin(p.x*5.+sin(p.z*2.))+sin(p.z*7.+h*.8);
   q+=vec2(sin(p.z*3.+h),ripples)*vec2(.004,.009)*(.23+.77*rim);
   vec3 light=pow(texture2D(image,clamp(q,.002,.998)).rgb,vec3(.4545));
   blue=mix(blue*vec3(.48,.72,.83),light,.17+rim*.68)+vec3(.011,.023,.018)*h;
  }
  if(breakup>.5){
   vec2 pan=iceAt(vec2(.215*x+.23*sin(v*.68),.294*v+.25*sin(x*.87)) +vec2(.12,.15)*h*.27);
   float gap=.051+.164*pan.y+.079*sin(.11*x)+h*.034;
   float shelf=max(lake,smoothstep(.43,.86,sin(x*.043+v*.032)+h*.14));
   float solid=smoothstep(.46,.65,pan.y+.3*cos(x*.071+v*.34)+.04*h+.25*shelf);
   ice=max(shelf,solid*smoothstep(gap,gap+.053,pan.x));
   sheet=mix(vec3(.37,.61,.71),vec3(.84,.91,.965),smoothstep(gap,gap+.18,pan.x)+.075*h+.13*(pan.y-.6));
   sheet=mix(sheet,vec3(.78,.86,.93),shelf);
   blue=blue*vec3(.68,.76,.96)+.065*rim;
  }
  if(thaw>.5){
   vec2 delta=p.xz-boat.xy;
   vec2 track=vec2(dot(delta,vec2(cos(boat.z),-sin(boat.z))),dot(delta,vec2(sin(boat.z),cos(boat.z))));
   float wave=abs(track.x)+.28*track.y-.91;
   blue*=1.-.53*exp(-dot(track*vec2(.94,.33),track*vec2(.94,.33)));
   blue+=.23*exp(-abs(wave)*4.)*smoothstep(-15.,-4.,track.y)*(1.-smoothstep(0.,3.,track.y))*(1.+h*.55);
  }
  vec3 c=mix(blue,sheet,ice);
  if(time>.5)c=mix(c*vec3(.88,.68,.72),vec3(1.,.64,.36),rim*.61);
  if(time>1.5)c=mix(blue,sheet,ice)*vec3(.29,.39,.59);
  c=mix(c,mix(blue,sheet,ice)*vec3(.59,.61,.8)+vec3(.39,.136,.041)*line*rim,afterglow);
  c=mix(c,time>1.5?vec3(.17,.23,.42):vec3(.74,.79,.89),haze*.53);
  gl_FragColor=vec4(pow(max(c,vec3(.001)),vec3(2.2)),1.);
  #include <colorspace_fragment>
 }`})
 const mesh=new T.Mesh(g,mat);scene.add(mesh);return mesh
}

export function buildBend(kit){
 const {scene,box,put,post,beam,local,only,roof,cat,bowl,lamp,grid,daylight,thaw,time,pine,ridges}=kit
 const {ground:raw,spine,distance,basin}=valley()
 const town=layout(raw,distance,spine),far=opposite(raw,basin.shore)
 const graded=benches([...town.blocks,...far.blocks],raw)
 function ground(x,z){
  const y=graded(x,z)
  if(z< -226&&z> -254&&x> -153&&x< -78){
   for(const [u,v,w] of [[-134,-239,11.5],[-92,-242,7]]){
    const d=max(abs(x-u)-w,abs(z-v)-4.5)
    if(d<3)return T.MathUtils.lerp(raw(u,v),y,smooth(0,3,d))
   }
  }
  return snowline(x,z,grade(x,z,lakeSlope(x,z,y,basin.shore)),basin.shore)
 }
 let seed=3145
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pick=values=>values[Math.floor(random()*values.length)]
 const height=(u,v)=>ground(X(u),Z(v))
 const sites3=sites.map(([name,u,v])=>[name,X(u),height(u,v),Z(v)])
 const end=sites3[4],angle=-.32
 const station=(i,d=3.15)=>{
  const x=end[1]-sin(angle)*i*d,z=end[3]-cos(angle)*i*d
  return [x,ground(x,z),z]
 }
 // Cut a narrow level bed underneath the sloping aisle. Outside its last
 // post the snow rejoins the same hillside, so no corner of the mat is buried.
 const decks=Array.from({length:13},(_,i)=>station(i)[1])
 function bed(x,z){
  const dx=x-end[1],dz=z-end[3]
  const lateral=abs(dx*cos(angle)-dz*sin(angle))
  const forward=-dx*sin(angle)-dz*cos(angle)
  const h=ground(x,z)
  if(lateral>4.34||forward< -2.81||forward>40.18)return h
  const t=max(0,min(12,forward/3.15))
  const i=min(11,Math.floor(t))
  const deck=T.MathUtils.lerp(decks[i],decks[i+1],t-i)
  const weight=(1-smooth(2.36,4.34,lateral))*smooth(-2.8,-.24,forward)*(1-smooth(38,40.18,forward))
  return T.MathUtils.lerp(h,min(h,deck-.29),weight)
 }
 const groundMat=new T.MeshLambertMaterial({side:T.DoubleSide})
 // Retain the original grid under the east bend. On the western
 // slopes keep the interval small enough to carry a downhill sill.
 const cols=980,rows=1120
 const map=grid(cols,rows,(a,b)=>{
  const stretch=t=>t*(236+78*t*t+377*t**10)
  function axis(t,n,k){
   const v=abs(t),edge=.78
   if(v<=edge)return stretch(t)*k
   const cells=(v-edge)*n
   return Math.sign(t)*(stretch(edge)*k+cells*1.94+Math.max(0,cells-(n===233?418:189))**2*.15)
  }
  const col=a*cols,row=b*rows-212
  const x=col>805?stretch(182/233)+(col-805)*2.94+max(0,col-952)**2*.96:
   axis((col-623)/233,233,1)-max(0,60-col)**2*.18
  const z=abs(row-410)>318?Math.sign(row-410)*(axis(318/175,175,.82)+
   (abs(row-410)-318)*2.42+max(0,44-row,row-878)**2*.47):axis((row-410)/175,175,.82)
  return [x,bed(x,z)-.012,z]
 },groundMat)
 const xyz=map.geometry.attributes.position,uv=[]
 for(let i=0;i<xyz.count;i++)uv.push(.5+xyz.getX(i)/600,.5-xyz.getZ(i)/600)
 map.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 // A continuous field of normals, but separate draw ranges, so an
 // eye at the sill need not render the whole western floodplain.
 const faces=map.geometry.index.array
 scene.remove(map)
 for(let j=0;j<rows;j+=68)for(let i=0;i<cols;i+=68){
  const tile=new T.BufferGeometry(),ids=[],bounds=new T.Box3(),v=new T.Vector3()
  for(const [key,value] of Object.entries(map.geometry.attributes))tile.setAttribute(key,value)
  for(let y=j;y<min(j+68,rows);y++){
   const first=(y*cols+i)*6
   ids.push(...faces.subarray(first,first+6*min(68,cols-i)))
  }
  for(let y=j;y<=min(j+68,rows);y++)for(let x=i;x<=min(i+68,cols);x++)
   bounds.expandByPoint(v.fromBufferAttribute(xyz,y*(cols+1)+x))
  tile.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
  tile.setIndex(ids)
  const patch=new T.Mesh(tile,groundMat)
  patch.receiveShadow=true;scene.add(patch)
 }
 const streets=[...routes,...alleys]
 const lanes=streets.flatMap(s=>s.split(/ (?=M)/)).map(path)
 const roadPoints=lanes.flatMap(l=>{
  const n=l.getTotalLength(),points=[]
  for(let t=0;t<n;t+=3)points.push(sample(l,t))
  return points
 })
 const roadCells=new Map()
 for(const p of roadPoints){
  const id=Math.floor(p[0]/16)*1024+Math.floor(p[1]/16)
  for(const a of [-1024,0,1024])for(const b of [-1,0,1]){
   const key=id+a+b
   if(!roadCells.has(key))roadCells.set(key,[])
   roadCells.get(key).push(p)
  }
 }
 const nearbyRoad=(x,z)=>roadCells.get(Math.floor(x/16)*1024+Math.floor(z/16))||[]
 const nearRoad=(x,z,r)=>nearbyRoad(x,z).some(([a,b])=>(a-x)**2+(b-z)**2<r*r)
 const homes=[]
 function streetMap(winter){
  const c=document.createElement('canvas')
  c.width=c.height=3072
  const g=c.getContext('2d'),factor=3072/600
  g.fillStyle=winter?'#dfebf7':'#788b53';g.fillRect(0,0,c.width,c.height)
  g.setTransform(factor,0,0,factor,1536,1536)
  for(let i=0;i<31500;i++){
   g.fillStyle=winter?'rgba(255,255,255,.075)':i%2?'rgba(228,200,90,.1)':'rgba(36,84,60,.1)'
   g.beginPath()
   g.ellipse((random()-.5)*600,(random()-.5)*600,random()*5+.1,random()*2+.1,random(),0,2*PI)
   g.fill()
  }
  for(const [x,z,w,d,a] of homes){
   const grad=g.createRadialGradient(x,z,1,x,z,w*.96)
   grad.addColorStop(0,'#1c243e75');grad.addColorStop(1,'#1c243e00')
   g.fillStyle=grad;g.fillRect(x-w,z-w,2*w,2*w)
   g.save();g.translate(x,z);g.rotate(-a)
   g.fillStyle='#10243944';g.fillRect(-w*.58,-d*.65,w*1.16,d*1.3);g.restore()
  }
  for(const {points,w} of far.roads){
   g.beginPath();for(const p of points)g.lineTo(...p)
   g.strokeStyle=winter?'#b5c9da':'#cba574';g.lineWidth=w;g.stroke()
  }
  g.scale(scale,scale);g.translate(-600,-340)
  g.lineCap='round';g.lineJoin='round'
  for(const [i,p] of streets.entries()){
   const curve=new Path2D(p)
   for(const [j,w] of [8,6,4].entries()){
    g.strokeStyle=(winter?['#647a943b','#97aabcba','#ced9e3']:['#6d644552','#946f50db','#c2a576'])[j]
    g.lineWidth=w*(i===0?1.29:i>=routes.length?.5:i>6?.7:1)
    g.stroke(curve)
   }
  }
  g.setTransform(factor,0,0,factor,1536,1536)
  trace(g,winter)
  // Worn door approaches. The warm-season route goes round the south end.
  for(const [[x,z],[u,v]] of approaches){
   g.beginPath();g.moveTo(x,z);g.quadraticCurveTo((x+u)*.5+.25,(z+v)*.5,u,v)
   g.strokeStyle=winter?'#9dabb960':'#b5996fad';g.lineWidth=.89;g.stroke()
  }
  g.translate(X(743),Z(502))
  g.beginPath();g.moveTo(-5,-.78);g.bezierCurveTo(-2,0,-3,6.45,0,6.6)
  g.bezierCurveTo(3.2,6.8,2.1,1.8,5,1.1);g.moveTo(0,6.6);g.lineTo(.15,10.3)
  g.lineWidth=1.16;g.strokeStyle=winter?'#a6b8c155':'#d4b587';g.stroke()
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
 }
 const breakup={value:0},boat={value:new T.Vector3()}
 const water=stream(scene,thaw,time,breakup,kit.afterglow,boat,kit.reflection.u)
 // White Ridge lies west by south. Keep the opposite, northern skyline low.
 for(let k=0;k<3;k++){
  const hills=grid([310,512,984][k],[28,42,80][k],(u,t)=>{
   const a=u*2*PI,delta=Math.atan2(sin(a+1.285),cos(a+1.285))
   const r=[328,412,570][k]+t*[185,270,462][k]+12*sin(a*7)+20*sin(a*4)
   const x=sin(a)*r,z=cos(a)*r
   const peak=max(0,1-abs(t-.62+.08*noise(x*.008,z*.008))*2.32)
   const south=.41+.59*smooth(-.98,.23,cos(a))
   const massif=hill(delta,.187)+.5*hill(delta+.32,.16)+.26*hill(delta-.26,.16)
   const h=[25,69,103][k]*south+[5,31,147][k]*massif
   const fold=relief(x*.012,z*.012)
   const span=smooth(-.12,.57,-sin(a)),gain=1+span*[2.91,2.56,1.37][k]
   const channel=(1-smooth(220,360,-z*gain)*smooth(-710,-425,x*gain)) *
    (1-smooth(455,623,z*gain)*smooth(618,812,-x*gain))*smooth(-2,40,basin.shore(x*gain,z*gain+(k===2?span*74:0)))*
    (k===2?1:.06+.94*smooth(19,96,distance(x*gain,z*gain)))
   const y=h*gain*peak**1.28*(1+.49*fold)*channel
   return [x*gain,-6+y,k===2?z*gain+span*74:z*gain]
  },ridges)
  hills.receiveShadow=false
 }
 // Looking north across the lake, overlapping rock faces remain visible
 // beyond the reach of the close forest, even in the long light of summer.
 for(let k=0;k<3;k++){
  grid(470,63,(u,v)=>{
   const x=u*2900-1300, z=-1010-355*k-605*v+47*sin(.011*x+k)
   const height=84+76*k+93*hill(x+318-112*k,193)+69*hill(x-407,100)
   const along=abs(v-.51-.104*sin(.012*x+k))
   const ridge=1-smooth(0,.49,along)
   const ledge=relief(x*.01+k*12,z*.014)
   return [x,-10+ridge*height*(.78+.27*ledge+.135*sin(x*.036+k))*smooth(35,143,basin.shore(x,z)+max(0,-z-1120)),z]
  },ridges)
 }
 const chimneys=[]
 function window(x,y,z,w=1.12,h=1){
  box(x,y,z,w+.19,h+.23,.16,ink)
  put('lit',x,y,z+.095,w,h,.055,pick([0xffbd76,0xffd293,0xe59954]))
  box(x,y,z+.14,.067,h,.052,oak)
  box(x,y+.1,z+.14,w,.052,.056,oak)
  box(x,y-h*.5-.12,z+.14,w+.3,.12,.39,oak)
  only('snow',()=>box(x,y-h*.5-.032,z+.21,w+.29,.08,.25,snow))
 }
 function stack(x,y,z,h){
  box(x,y+h*.5,z,.55,h,.59,rock);box(x,y+h,z,.79,.18,.8,ink)
  if(random()<.43)chimneys.push(kit.world(x,y+h,z))
 }
 // Reserve actual footprints, not circular clearings around attractions.
 const open=(x,z)=>hill(x-31,20)*hill(z-53,13)>.41
 const parcels=[]
 function reserve(i,w,d,dx=0,dz=0,yaw=0){
  parcels.push(lot(sites3[i][1]+dx,sites3[i][3]+dz,w,d,yaw))
 }
 reserve(0,29,19);reserve(1,10,9,0,Z(296)-Z(319))
 reserve(2,6,6,-4,3.4);reserve(3,18,13,0,-5.1)
 reserve(4,11,9);reserve(4,6,40,-sin(angle)*19,-cos(angle)*19,angle)
 reserve(5,24,15);reserve(6,28,13,-2);reserve(7,13,12,0,3)
 reserve(8,8,6,0,-1);reserve(9,14,12);reserve(10,7,6)
 const free=(x,z,r)=>parcels.every(h=>!inside(h,x,z,r))
 const approaches=[],glints=[]
 const neighbourhood={...kit,ground,foundation:meshHeight(xyz,cols,rows),basin,distance,random,pick,sites3,homes,chimneys,glints,stack,window,approaches}
 const {lodge,blocks}=settle(neighbourhood,{lanes,nearbyRoad,parcels,sample,open})
 for(let i=0;i<5350;i++){
  const x=random()*760-380,z=random()*600-300
  if(distance(x,z)<32||free(x,z,1)===false||nearRoad(x,z,4)||open(x,z))continue
  if(x> -225&&x<220&&z> -79&&z<113&&random()<.40)continue
  if(x< -36&&x> -195&&abs(z-62+.293*(x+36))<13)continue

  if(sin(x*.14+z*.046)+cos(z*.124)-.32*sin(x*.066-z*.11)<-.43)continue
  const treeHeight=3.9+random()*9
  if(z> -42&&z< -12&&x>trailX(z)-21&&x< -224)continue
  if(x> -284&&basin.shore(x,z)>4&&z> -164&&z<213)pine(x,z,treeHeight,false,ground)
 }
 // Local coordinates around each landmark, +Z south.
 function site(i,fn,a=0){
  const [,x,y,z]=sites3[i]
  local(x,y,z,a,()=>fn(x,y,z))
 }
 // The sunny hillside remains open. A few neighbours have found the sheltered patch.
 site(0,(x,y,z)=>{
  for(const [a,b,r,i,pose] of [[-9,3,.4,3,'sit'],[-1,2,1,1,'sleep'],[.04,2.36,-1,0,'sleep'],[1.8,1,2,4,'loaf'],[3,-4,0,2,'sleep'],[6,-.7,2.2,1,'sit'],[-5,-4,-1.8,3,'sleep']]){
   cat(a,ground(x+a,z+b)-y+.018,b,r,fur[i],pose)
  }
  only('bloom',()=>{
   for(let i=0;i<950;i++){
    const a=random()*34-17,b=random()*21-10.5
    if(nearRoad(x+a,z+b,2.3))continue
    const col=pick([0xffed96,0xe7efff,0xffb32f])
    const h=ground(x+a,z+b)-y
    const tall=.167+.097*cos(a*1.19+b*9)
    kit.detail(()=>{
     put('fir',a,h+tall*.36,b,.034,tall*1.43,.031,0x667835)
     for(let j=0;j<4;j++){
      const t=1.571*j+31*a
      put('lump',a+sin(t)*.057,h+tall,b+cos(t)*.057,.044,.026,.065,col,t)
     }
     put('lump',a,h+tall+.016,b,.047,.035,.047,0xf6ae4a)
    })
   }
  })
 })
 const west=sites3[1]
 for(const [dx,dz,h] of [[-4,6.45,11],[-6,-5,11],[-13,8,13],[-11,-6,9],[-19,-4,7.6],[-17,5,11.8]]){
  const x=west[1]+dx,z=west[3]+dz
  if(basin.shore(x,z)>4&&!nearRoad(x,z,2.1)&&!homes.some(([a,b])=>hypot(a-x,b-z)<4.9))pine(x,z,h,true,ground)
 }
 const room=westRoom(neighbourhood)
 grove(neighbourhood)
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
   for(const u of [-1.4,1.4]){
    post(u,-.33,0,.12,4.3)
    beam([u,2.52,-1.85],[u,2.52,1.85],.18,bark)
    for(const s of [-1,1])beam([u,2.52,s*1.84],[u,3.97,0],.14,oak)
   }
   beam([-1.9,4,0],[1.9,4,0],.16,bark)
   post(-1.1,2.13,0,.017,.38)
   beam([-1.6,2.52,0],[1.6,2.52,0],.22,ink)
   roof(4,3.75,2.56,1.45,.21)
   lamp(-1.1,1.99,0,.17)
   cat(.13,.018,1.46,2.32,fur[1])
  })
 })
 // The kitchen, with the high row of lit windows above two roofs.
 site(3,(x,y,z)=>{
  local(0,ground(x,z-5.8)-y,-5.8,0,()=>{
   pad(neighbourhood,x,z-5.8,0,ground(x,z-5.8),14,8,rock)
   box(0,1.15,0,14,6.9,8,clay)
   for(let i=-3;i<=3;i++)window(i*1.95,2.95,4,1.28,1.71)
   roof(16.1,10,4.62,3.13,.43)
   box(0,7.72,0,10,2.44,2.94,oak)
   for(let i=-3;i<=3;i++)window(i*1.26,8.09,1.46,.74,.85)
   roof(11,4.32,8.92,1.64,.29)
   // Back and side faces of the monitor keep their timber framing.
   for(const side of [-1,1]){
    local(7*side,0,0,side*PI/2,()=>{
     for(const dx of [-2.85,2.85])window(dx,2.7,0,1.31,1.77)
    })
    put('gable',side*5.05,4.62,0,3.86,2.5,8,clay)
   }
   local(0,0,0,PI,()=>{
    for(let i=-3;i<=3;i++){window(i*1.95,2.95,4,1.28,1.71);window(i*1.26,8.09,1.46,.74,.85)}
   })
   for(const i of [-1,1]){stack(i*5.36,4.3,-.33,6.88);stack(i*3.6,3.7,-2,4.75)}
   for(let j=0;j<5;j++)for(let k=-10;k<=10;k++)box(k*.65+(j%2)*.18,.28+.26*j,4.09,.642,.25,.29,(j+k*3)%5?0x883c26:0x9d5230)
   box(0,.07,4.82,13.7,.21,1.55,rock)
   for(let i=-5;i<=5;i++)box(i*1.21,.166,4.91,1.2,.06,1.38,i%2?0x827673:0x7f7266)
   for(const [a,b,r,i,pose] of [[-4.8,4.99,-.43,0,'sleep'],[-2.52,4.86,-.76,1,'sleep'],[-1.65,5.18,-1.8,2,'sleep'],[1.61,4.99,-1.04,3,'loaf'],[2.94,4.89,-.55,4,'sleep'],[5.85,4.92,-.38,1,'sit']]){
    only('snow',()=>cat(a,.196,b,r,fur[i],pose))
   }
   only('thaw',()=>cat(2.94,.196,4.89,-.55,fur[4],'sleep'))
   for(let i=-3;i<=3;i++)glints.push([kit.world(i*1.95,2.34,4.18),0,1.48,1])
   for(const side of [-1,1])local(side*7,0,0,side*PI/2,()=>{
    box(0,1.3,.08,2.67,2.67,.38,ink);box(0,1.04,.29,1.75,2.09,.1,oak)
    for(const j of [-1,1])post(j*1.25,-.5,1.35,.105,2.96)
    roof(3.6,3.73,2.48,1.23,.21)
    lamp(-1.2,1.95,.83)
   })
  })
 })
 // The long market descends in small timber bays. The last bay is open to the southwest.
 for(let j=0;j<12;j++){
  const [x,y,z]=station(j),[,v]=station(j+1)
  local(x,y,z,angle,()=>{
   const h=v-y
   if(j===11)for(const s of [-1,1])post(1.78*s,h-.6,-3.15,.133,3.96)
   for(let i=0;i<9;i++){
    const top=.31+(j===0&&i<4?0:i*h/9)
    box(0,top-1.19,-(i+.5)*.35,4,2.38,.349,i%2?0x9a694a:0x885236)
   }
   for(const s of [-1,1]){
    post(1.78*s,-.46,0,.133,3.92)
    beam([s*1.78,3,0],[s*1.78,3+h,-3.15],.25,ink)
    if(j>1&&s===1){
     box(1.85,1.74+h*.46,-1.57,.16,2.5,3.15,oak)
     only('market',()=>{
      box(1.32,.91+h*.47,-1.52,.89,.19,2.72,clay)
      if(j%3===1){
       for(let i=0;i<2;i++){
        post(1.31,1.01+h*.47,-2+i*.98,.35,.5,0x986544)
        for(let r=0;r<4;r++)kit.ring(1.31,1.11+h*.47+r*.11,-2+i*.98,.357,0xc39755)
       }
      }else if(j%3===0){
       for(let i=-1;i<=1;i++)box(1.34,1.08+h*.47,-1.58+i*.68,.62,.14,.54,i?0x8e4935:0x536e73)
       cat(1.24,1.15+h*.47,-1.62,-1.45,0xddaa6e,'loaf')
      }else for(let i=-1;i<=1;i++)bowl(1.26,1.01+h*.47,-1.52+.52*i,.205,i?0x897f5b:0x477480)
     })
    }
   }
   beam([-2.14,3,0],[2.14,3,0],.23,ink)
   for(const s of [-1,1])beam([s*2.42,3.13,0],[0,4.53,0],.19,ink)
   beam([0,3,0],[0,4.53,0],.14,oak)
   beam([0,4.56,0],[0,4.56+h,-3.15],.16,ink)
   post(0,3,0,.063,1.41,oak)
   if(j%3===1){
    post(-1.62,2.44,-.4,.014,.68+h*.13)
    lamp(-1.62,2.26,-.4,.195)
   }
   if(!j){
    box(-1.12,.35,-.62,1.43,.08,1.17,0xc8904c)
    for(let i=0;i<17;i++)box(-1.73+i*.075,.398,-.62,.046,.015,1.08,0xe2b26b)
    cat(-1.13,.409,-.56,.69,0x29232c,'sleep')
   }
  })
 }
 const snowLane=[neighbours(neighbourhood,lodge),...winterLane(neighbourhood),
  ...roofWalk(neighbourhood,station,angle),riverMist(neighbourhood,spine)]
 function skiff(x,y,z,a,red=false,familiar=false){
  local(x,y,z,a,()=>{
   const extra=spec.ferry.depth/metrics.猫冬城-.729
   put('hull',0,-extra,0,1,1+extra/.729,1,0xffffff)
   for(const s of [-1,1]){
    box(0,.652,3.367*s,.14,.96,.164,bark)
    for(let j=0;j<16;j++){
     const rail=i=>{
      const t=i/8-1
      return [s*(.94+(spec.ferry.width/(2*metrics.猫冬城)-.996)*(1-t*t)-.84*t*t),.693+.39*t*t,3.42*t]
     }
     beam(rail(j),rail(j+1),.091,oak)
    }
   }
   for(const v of [-2.1,0,2.1]){
    // The longer bench supports a curled tail as well as the front paws.
    const half=familiar&&v>=0?5:2
    for(let j=-half;j<=(v===0?half:2);j++){
     const u=v+j*.125
     box(0,.55,u,1.62-.153*u*u,.1,.124,clay)
    }
   }
   if(familiar){
    // The same light repair on the cap rail is visible in both seasons.
    for(const s of [-1,1]){
     beam([s*.924,.733,.13],[s*.888,.747,.61],.095,0xba8051)
     for(const u of [.19,.53])kit.ball(s*.889,.782,u,.014,.008,.014,ink)
    }
   }
   if(red){
    for(const a of [-1,1])for(const b of [-1,1])post(a*.68,.25,b,.047,1.48)
    for(let i=-4;i<=4;i++)box(.22*i,1.98-i*i*.018,0,.25,.095,2.56,0xa92e16,0,0,-i*.15)
    for(const s of [-1,1]){
     beam([s*.68,.48,-1],[s*.68,1.67,-1],.079,oak)
     beam([s*.68,.48,1],[s*.68,1.67,1],.079,oak)
     box(s*.894,1.692,0,.041,.142,2.58,0x77311c)
    }
    cat(0,.61,2.1,-.53,0xe9ca95)
   }
  })
 }
 site(6,(x,y,z)=>{
  for(let j=0;j<3;j++){
   const a=-10.5+j*8.35,h=ground(x+a,z)-y
   local(a,h,0,0,()=>{
    pad(neighbourhood,x+a,z,0,y+h,7.74,8.8,rock)
    box(0,.105,0,7.74,.21,8.8,rock)
    for(const s of [-1,1])for(const i of [-4,0,4])post(s*3.5,.1,i,.15,3.54)
    for(let j=-5;j<=5;j++)box(j*.65,1.84,-4,.63,3.24,.22,oak)
    roof(8.46,9.62,3.55,2.89,.3)
    for(const s of [-1,1]){
     // The timber cradles remain when the boats are launched.
     for(const b of [-1.65,1.65]){
      box(s*1.64,.475,b,2.28,.58,.35,bark)
      for(const i of [-1,1])box(s*1.64+i*.91,.867,b,.39,.28,.347,clay,0,0,i*.4)
     }
     const park=()=>skiff(s*1.64,.68,0,.01,false,j===1&&s===1)
     if(j===0&&s===1)park()
     else only('snow',park)
    }
    if(j===1){
     // Worn walkway between the boats. Kittens are smaller than the winter visitors.
     for(let i=-10;i<=10;i++)box(0,.288,i*.364,1.27,.155,.355,i%2?clay:oak)
     for(const side of [-1,1])box(side*.69,.344,0,.083,.25,7.61,bark)
     only('snow',()=>cat(.319,.366,1.92,1.59,0xe2b569,'sit',.76))
     only('snow',()=>cat(1.627,1.285,2.075,-1.58,0x493830,'sit',.69))
    }
   })
  }
 })
 const boatpath=path(river)

 // Above the south shore the skids run downhill from the boat sheds.
 // Two old posts remain on the same stone lip all through the year.
 for(const side of [-1,1]){
  const x=-102.7+side*1.86
  beam([x,2.184,86],[x,.11,94],.23,oak)
  for(const z of [87.93,91.28]){
   const a=x+side*.28,top=z>90?1.92:3.42
   post(a,-1,z,.176,1+top,bark)
   for(let j=0;j<4;j++)kit.ring(a,top-.215-j*.039,z,.187,0xb58855)
   only('snow',()=>put('bank',a,top,z,.201,.096,.201,snow))
  }
 }
 for(let j=0;j<14;j++){
  const z=86+j*.598
  box(-102.7,2.102-(z-86)*.259,z,4.05,.14,.344,j%3?bark:oak,0,.254)
 }
 // A flat stone below the north path. Small ears pick up the boat first.
 put('bank',-126.79,3.011,-56.18,1.57,.913,1.26,rock,.22)
 only('thaw',()=>cat(-126.8,3.916,-56.19,-2.89,0xb5683e,'sit',.88))
 only('snow',()=>put('bank',-126.79,3.171,-56.18,1.644,.926,1.341,snow,.22))
 const stops=[0,1,2].map(i=>passage(t=>sample(boatpath,t),i))
 const afloatY=(spec.ferry.depth-spec.ferry.draft)/metrics.猫冬城-.729
 only('sail',()=>skiff(0,afloatY,0,0,true))
 // Off the end of the western slip, after the ice has passed. The boat
 // lies parallel to the river. The shore kitten cannot reach its friend.
 const prow=1.326
 only('thaw',()=>{
  skiff(-126.9,afloatY,91.64,prow,false,true)
  local(-126.9,afloatY,91.64,prow,()=>{
   cat(.619,.602,.004,1.539,0x493830,'loaf',.69)
  })
  cat(-125.62,.624,87.07,-.278,0xe2b569,'sit',.76)
 })
 local(-125.62,0,87.07,-.244,()=>{
  for(let j=-3;j<4;j++)box(0,.52,.319*j,2.37,.205,.31,j%2?oak:clay)
  for(const s of [-1,1])for(const t of [-1,1])post(s*1.038,-1.42,t*.921,.105,1.881,bark)
  only('snow',()=>box(0,.682,0,2.431,.125,2.267,snow))
 })
 for(const t of [912,1840]){
  const [x,z]=sample(boatpath,t),[u,v]=sample(boatpath,t+1)
  only('thaw',()=>skiff(x,afloatY,z,Math.atan2(u-x,v-z)))
 }
 // Discontinuous shelves of rock, snow lips and reed beds along the
 // actual waterline. Never root a tree or a reed in the navigation channel.
 for(let t=260;t<2620;t+=3.27){
  if(sin(t*.034)+.67*cos(t*.066)<-.46)continue
  const [cx,cz]=sample(boatpath,t),[bx,bz]=sample(boatpath,t+1)
  const inv=1/hypot(bx-cx,bz-cz)
  for(const side of [1]){
   const nx=side*(bz-cz)*inv,nz=side*(cx-bx)*inv
   const x=cx+nx*(26+sin(t*.53)*1.2),z=cz+nz*(26+sin(t*.53)*1.2)
   const h=ground(x,z)
   if(abs(h)>1.35||hypot(x+102.7,z-93)<4||hypot(x+126,z-87)<3.42)continue
   const r=.68+.51*cos(4*t)+.35*sin(t*.18)**2
   if(sin(t*.382+side)<.44){
    put('bank',x,h-.11,z,r*1.61,r*.75,r*1.24,cos(t)>.12?0x655954:0x514c51,t,.25)
    only('snow',()=>put('bank',x,h-.09+r*.385,z,r*1.46,r*.436,r,0xe3edf8,t,.23))
   }else if(h>-.38)only('thaw',()=>{
    for(let j=0;j<7;j++){
     const a=x+.08*j*nz,b=z-.08*j*nx
     beam([a,h-.5,b],[a+.12+.3*cos(j),h+.68+.34*sin(t+j),b+.14*sin(j)],.048,j%3?0x8b763e:0x66672c)
    }
   })
  }
 }
 teaRoom(neighbourhood)
 // The edge of an older bank of stone. A short run of boards survives
 // away from the drift. The northward view stays entirely open.
 site(8,(x,y,z)=>{
  for(let i=-3;i<=2;i++){
   const north=-2.51+.16*cos(i*3.23),south=.32+.25*sin(i*2.11)
   const t=i===-3?-.072:.054+.008*sin(i*2)
   const width=i===-3?.71:.982
   box(i,t-.64,(south+north)/2,width,1.28,south-north,[0x887871,0x746c6a,0x786f6c][(i+3)%3])
   if(i<0||i===2)only('snow',()=>{
    const h=i<0?.096-.046*i:.054
    box(i,t+h*.5,(south+north)/2,width+.017,h,south-north+.046,snow)
   })
  }
  for(let i=0;i<7;i++){
   box(.51,.096,-2.16+.291*i,1.91,.074,.278,i%3===1?0x83523b:0x764935)
   for(const a of [-.32,1.34])post(a,.133,-2.16+.291*i,.014,.006,ink)
  }
  only('snow',()=>{
   for(let i=0;i<9;i++){
    const a=1.34+.47*cos(.5*i)+(i%2?-.084:.084),b=-.09+i*.208
    const h=i<2?.135:ground(x+a,z+b)-y+.002
    if(i===1||i===2)continue
    kit.ball(a,h,b,.051,.009,.048,0x97a4bc)
    for(const side of [-1,0,1])kit.ball(a+.043*side,h,b-.065+.016*abs(side),.019,.01,.024,0x939fb1)
   }
  })
  cat(.91,.135,-1.43,PI,0xeea047)
 })
 lodge(X(890),Z(347),10.8,9.5,.0,3,true,{type:"porch",flat:true})
 site(9,()=>{
  box(0,11,0,5.62,8.1,5.62,oak)
  for(const [level,span] of [[10.9,10.2],[15.4,8.2]]){
   box(0,level-2.77,0,span-.65,.38,span-.65,ink)
   for(const a of [0,PI/2,PI,3*PI/2])local(0,level,0,a,()=>{
    const edge=span/2-.53
    for(const side of [-1,1])post(side*edge,-2.66,edge,.127,2.85,oak)
    for(let j=-4;j<=4;j++)post(j*edge/5,-2.66,edge,.047,.65,clay)
    box(0,-2,edge,edge*2,.1,.14,clay)
    for(let j=-1;j<=1;j++)window(j*1.54,-1.35,2.83,1.12,1.46)
    for(const s of [-1,1])beam([s*edge,-.61,edge],[s*(edge-.72),0,edge],.13,ink)
    box(0,-.15,edge,span,.21,.24,ink)
   })
   const peak=span*.36
   put('hip',0,level,0,span+.64,peak,span+.64,0x39394a)
   only('snow',()=>put('hip',0,level+.23,0,span+.76,peak,span+.76,snow))
   for(const a of [-1,1])for(const b of [-1,1]){
    const t=span*.5+.38
    beam([a*t,level+.03,b*t],[0,level+peak+.05,0],.16,oak)
   }
  }
  post(0,18.06,0,.12,.89,ink)
  kit.ball(0,18.76,0,.19,.25,.19,0xc0854d)
  cat(2.19,8.32,3.57,.08,0xe4ae86)
 })
 // On the lower east bank, short runs of dwellings stop at the high-water shelf.
 const east=path('M878 212 Q976 244 986 324 T968 451 Q954 484 893 516')
 for(let t=0;t<east.getTotalLength();t+=10.4+random()*3.5){
  const [x,z]=sample(east,t),[u,v]=sample(east,t+1)
  const a=Math.atan2(z-v,u-x),w=4.1+random()*2.6,d=3.6+random()
  const h=lot(x,z,w+1.15,d+1.7,a)
  if(distance(x,z)<34+h.r||parcels.some(p=>intersects(h,p))||nearRoad(x,z,4.46))continue
  parcels.push(h)
  blocks.push(lodge(x,z,w,d,a,random()<.04?2:1))
  let closest,dist=1e6
  for(const p of roadPoints){
   const l=hypot(p[0]-x,p[1]-z)
   if(l<dist){dist=l;closest=p}
  }
  approaches.push([[x,z],closest])
 }
 for(let i=0;i<720;i++){
  const x=136+random()*125,z=-81+random()*197
  if(distance(x,z)<30||!free(x,z,1.98)||nearRoad(x,z,1.52)||x>246)continue
  if(sin(x*.116)+cos(z*.077)<.49)continue
  const tree=3+random()*6
  if(basin.shore(x,z)>4)pine(x,z,tree,false,ground)
 }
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
 // R = late lights, G = households that have already gone to sleep.
 const glow=document.createElement('canvas')
 glow.width=glow.height=1536
 const light=glow.getContext('2d')
 light.setTransform(2.56,0,0,2.56,768,768);light.fillStyle='#000';light.fillRect(-300,-300,600,600)
 light.globalCompositeOperation='lighter'
 for(const [p,yaw,w,key] of glints){
  light.save();light.translate(p.x,p.z);light.rotate(-yaw)
  light.scale(w*.74+.54,2.13)
  const tint=key===1?'255,0,0':'0,255,0'
  const fade=light.createRadialGradient(0,0,.03,0,0,1.69)
  for(const [u,a] of [[0,1],[.53,.39],[1,0]])fade.addColorStop(u,'rgba('+tint+','+a+')')
  light.fillStyle=fade;light.fillRect(-1.7,0,3.4,1.7);light.restore()
 }
 const pools=new T.CanvasTexture(glow)
 const prints=new T.CanvasTexture(paws)
 prints.anisotropy=4
 const winter=streetMap(true),green=streetMap(false)
 outside(neighbourhood,far,skiff)
 village(neighbourhood)
 quarry(neighbourhood)
 const westTown=capital(neighbourhood,spine,distance,skiff,town,far)
 groundMat.map=winter
 groundMat.onBeforeCompile=shader=>{
  daylight(shader)
  shader.uniforms.westPlate=westTown.districtMap
  shader.uniforms.nearby={value:pools}
  shader.uniforms.imprint={value:prints}
  shader.uniforms.melt=thaw
  shader.uniforms.here={value:[3,4].map(i=>new T.Vector2(sites3[i][1],sites3[i][3]))}
  shader.fragmentShader='uniform sampler2D nearby,imprint,westPlate;uniform vec2 here[2];uniform float melt;\n'+
   shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 westUV=vec2(place.x+1120.,512.-place.z)/1024.;
    float join=smoothstep(280.,296.,-place.x);
    vec4 oldTown=texture2D(map,clamp(vMapUv,.001,.999));
    vec4 upland=texture2D(westPlate,clamp(westUV,.001,.999));
    vec4 paper=mix(oldTown,upland,join);
    float fringe=smoothstep(0.,1.,max(abs(place.z)-mix(292.,500.,join),place.x-286.)*.036);
    diffuseColor*=mix(paper,vec4(mix(vec3(.738,.831,.931),vec3(.188,.258,.087),melt),1.),fringe);
   `).replace('#include <opaque_fragment>',`
   vec2 patchUV=.5+vec2(place.x,-place.z)/600.;
   vec2 reach=texture2D(nearby,patchUV).rg;
   outgoingLight+=vec3(.55,.224,.057)*(reach.r+(1.-step(1.5,tide))*reach.g)*max(0.,tide-.69)*(.35+.65*snow);
   // A ridge catches the light before the whole bank warms. At a
   // distance the same grooves dissolve into different patches of grass.
   vec2 at=place.xz;
   float roll=sin(.33*at.x+.67*at.y+2.*sin(.2*at.y))+cos(.564*at.x-.42*at.y+.98*cos(.23*at.y));
   float grain=sin(12.*at.y+cos(5.*at.x))*cos(14.*at.x+sin(13.*at.y));
   vec2 village=place.xz-vec2(-965.,-534.);
   if(melt<.5&&abs(village.x)<150.&&abs(village.y)<55.){
    float approach=(1.-smoothstep(-96.,-69.,village.x+roll*2.))*smoothstep(-134.,-118.,village.x)*(1.-smoothstep(15.,45.,abs(village.y)));
    float crag=smoothstep(27.,40.,place.y+roll+grain)*(1.-smoothstep(-75.,-42.,village.x));
    outgoingLight*=mix(vec3(1.),vec3(.39,.265,.143),approach);
    outgoingLight*=mix(vec3(1.),vec3(.23,.19,.15),crag);
    float lane=(1.-smoothstep(.57,1.19,abs(village.y+.08*sin(village.x))))*(1.-smoothstep(19.,27.,abs(village.x)));
    outgoingLight*=1.-.24*lane;
    outgoingLight+=.14*lane*pow(1.-abs(normalize(cameraPosition-place).y),4.);
   }
   float near=1.-smoothstep(.05,1.6,length(fwidth(at)));
   outgoingLight*=1.+(.013+.019*melt)*roll+.059*near*grain;
   if(melt>.5){
    outgoingLight*=mix(vec3(.62,.78,.89),vec3(1.08,1.,.84),smoothstep(-1.6,1.95,.45*roll+soft-.2+wind));
    outgoingLight*=mix(vec3(.42,.56,.74),vec3(1.),smoothstep(.05,1.3,place.y));
   }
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

 return {water,basin,foundation:neighbourhood.foundation,ground:bed,westTown,sites:sites3,chimneys,blocks,room,stops,season(s,afloat,stop){
  westTown.season(afloat)
  breakup.value=s===4?-1:Number(s===3)
  const {x,z,yaw}=stops[stop]
  boat.value.set(x,z,yaw)
  for(const bank of snowLane)bank.visible=!afloat
  groundMat.map=afloat?green:winter
  groundMat.color.set(s===1?0xcee4ed:0xf1ffed)
 }}
}
