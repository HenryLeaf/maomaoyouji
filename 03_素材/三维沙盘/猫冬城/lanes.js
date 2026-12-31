import * as T from 'three'
const {PI,sin,cos,exp,abs}=Math
const timber=0x59352e,oak=0x93583a,old=0x725348,ink=0x39272a,snow=0xf5f8ff

// Both doors, the end of the wall and the winter shortcut belong to one courtyard.
export function neighbours(k,lodge){
 const {box,put,post,only,cat,grid,local,sites3,daylight,ground,beam}=k
 const [,x,y,z]=sites3[5]
 lodge(x-7.62,z-.78,6.3,5.4,PI/2,1,true,{type:'old',door:0})
 lodge(x+7.62,z+1.1,7.62,5.4,-PI/2,2,true,{type:'plain',door:0})
 local(x,y,z,0,()=>{
  for(let j=0;j<5;j++)for(let i=0;i<14;i++){
   const t=-5.12+i*.76
   box(0,.104+j*.229,t+(j%2)*.27,.65,.222,.753,[0x776967,0x726359,0x8f7d71][(i+3*j)%3])
  }
  for(let i=0;i<9;i++)box(0,1.18,-4.94+1.19*i,.8,.13,1.174,i%2?0x645252:old)
  only('snow',()=>box(0,1.275,4.91,.81,.094,.73,snow))
  // On the far side, the wall returns to the end house. Entry is from the lane.
  for(const s of [-1,1]){
   const l=s>0?4.95:4.78
   for(let i=0;i<11;i++){
    const t=s*(.48+i*(l-.54)/10)
    box(t,.57,-5.12,.45,1.21,.13,i%4?old:oak)
   }
   box(s*l*.53,1.21,-5.12,l,.12,.29,ink)
   only('snow',()=>box(s*l*.53,1.32,-5.12,l,.17,.34,snow))
   for(let i=0;i<3;i++)post(s*(.42+i*2.21),-.15,-5.12,.132,1.59,timber)
  }
  // A small split-log pile under the dry side of the porch.
  for(let j=0;j<4;j++)for(let i=0;i<5-j;i++){
   const u=-3.86+(i+j*.5)*.252
   put('post',-4.54,.123+j*.22,u,.137,.91,.137,old,0,0,PI/2)
   put('post',-4.08,.123+j*.22,u,.113,.017,.113,0xc79769,0,0,PI/2)
  }
  for(const s of [-1,1])beam([s*.28,1.33,-4.8],[s*1.55,0,-3.9],.105,timber)
 })
 const mat=new T.MeshLambertMaterial({color:0xdfeaf7,side:T.DoubleSide})
 mat.onBeforeCompile=daylight
 const height=(a,b)=>{
  const ridge=1.34*Math.max(0,1-(Math.max(0,abs(a)-.37)/3.85)**1.68)
  const drift=exp(-(((b-a*.19)/2.23)**2))
  const brim=Math.min(4.69-abs(a),5.21-b,5.53+b)
  const cap=abs(a)<.45?1.365:0
  const fade=T.MathUtils.smoothstep(brim,0,abs(a)<.47?.22:1.21)
  return (Math.max(cap,ridge*drift)+.036*sin(3*a+b)*sin(b*2))*fade-.118*(1-fade)-.039*T.MathUtils.smoothstep(abs(a),2.56,4.01)
 }
 const drift=grid(114,94,(u,v)=>{
  const a=u*9.38-4.69,b=v*10.77-5.53
  return [x+a,y+height(a,b),z+b]
 },mat)
 drift.castShadow=true
 only('snow',()=>{
  for(let i=0;i<18;i++){
   const a=-4.03+i*.466,b=.185*a+.086*(i%2?1:-1)
   const h=height(a,b),angle=Math.atan((height(a+.05,b)-height(a-.05,b))*10)
   put('bank',x+a,y+h+.002,z+b,.084,.012,.072,0x7387a4,0,0,angle)
   for(let t=-1;t<=1;t++)put('bank',x+a+.09,y+height(a+.09,b+t*.051)+.006,z+b+t*.051,.027,.015,.019,0x8191ab,0,0,angle)
  }
  cat(x,y+height(0,.84),z+.84,-1.12,0xb16a47,'loaf')
 })
 only('thaw',()=>cat(x+1.75,ground(x+1.75,z+6),z+6,-.75,0xb16a47))
 return drift
}

// A real open sash and a deep interior sill. The camera can look out through it.
export function teaRoom(k){
 const {box,post,put,beam,lamp,roof,local,cat,bowl,sites3,only,stack,world,glints}=k
 const [,x,y,z]=sites3[7]
 local(x,y,z,0,()=>{
  box(0,-1.29,3.2,10.5,3.04,7.65,0x796965)
  for(let i=-8;i<=8;i++)box(i*.59,.245,3.06,.58,.12,7.49,i%4?oak:old)
  for(const s of [-1,1]){
   box(s*4.98,1.93,3.14,.25,3.57,7.62,timber)
   box(s*3.67,1.97,-.47,2.56,3.5,.26,oak)
   post(2.36*s,0,-.5,.146,3.6)
   for(let j=0;j<3;j++)box(s*(2.81+j*.79),1.24,-.622,.72,1.13,.1,old)
   put('lit',s*3.65,2.51,-.625,2.04,.81,.085,0xffcd95)
   for(let i=-2;i<=2;i++)box(s*3.65+i*.415,2.51,-.673,.064,.89,.058,ink)
   glints.push([world(s*3.65,2.51,-.64),PI,1.6,1])
  }
  box(0,1.98,6.85,10,3.55,.26,old)
  box(0,.48,-.5,4.8,.8,.26,oak)
  box(0,3.18,-.5,4.84,.91,.26,timber)
  put('gable',0,3.68,3.14,10.2,2.49,7.5,oak)
  roof(11.6,9.92,2.89,3.28,.3)
  stack(-3.62,3,2.66,4.15)
  // The propped frame is paper, not transparent glass.
  for(let j=-4;j<=4;j++){
   box(j*.497,2.57,-1.33,.494,.065,1.68,0xb49367,0,-.19)
   box(j*.497-.22,2.53,-1.33,.043,.088,1.72,timber,0,-.19)
  }
  for(const s of [-1,1])beam([s*2.345,1.13,-.61],[s*2.16,2.38,-2.06],.074,oak)
  for(let i=0;i<5;i++)box(0,.846,-.57+i*.305,4.67,.15,.297,i===1?0xba8156:0x935934)
  box(-1.2,.48,1.17,1.65,.36,.5,timber)
  box(.82,.936,-.05,1.35,.047,.84,0x425866)
  bowl(.82,.963,-.05,.235,0x9dc4c3)
  cat(-.81,.924,.056,2.85,0xd5a06a,'loaf')
  post(-1.82,2.32,.21,.019,1.4,ink)
  lamp(-1.82,2.13,.21,.165)
  // Shelves on the wall behind the open window, visible through the raised paper.
  for(let i=-2;i<=2;i++){
   box(2*i,1.39,6.63,1.85,1.24,.15,oak)
   put('shut',2*i,1.52,6.52,1.55,1.02,.08,0xf2dac1)
   box(2*i,1.51,6.43,.05,1.11,.11,timber)
   box(2*i,1.51,6.43,1.61,.05,.11,timber)
   box(2*i,2.86,3.3,.19,.19,7.52,timber)
  }
  for(let j=0;j<2;j++){
   box(0,.9+j*.52,5.64,7.29,.13,.85,old)
   for(let i=-3;i<=3;i++)bowl(i*.86,.97+j*.52,5.78,.27,i%2?0x9b7961:0x759b9e)
  }
  for(let j=0;j<3;j++){
   box(3.75,.23-j*.142,-.98-j*.47,2.12,.3,.55,0x877972)
   only('snow',()=>box(3.42,.427-j*.142,-.98-j*.47,1.52,.17,.55,snow))
  }
  box(3.78,1.05,-.69,1.26,1.48,.14,timber)
  box(3.78,.97,-.76,1.06,1.31,.096,old)
  for(const i of [-1,1])post(3.78+i*.72,0,-1.94,.085,2.03)
  box(3.78,2.12,-1.38,2.08,.18,2.08,ink,0,-.19)
  only('snow',()=>box(3.78,2.23,-1.38,2.1,.15,2.11,snow,0,-.19))
 })
}

// Two banks of shovelled snow, discontinuous at the junction and at doors.
export function winterLane(k){
 const {grid,ground,daylight,cat,only,put,sites3}=k
 const meshes=[]
 const road=x=>-16.5+.185*(x+61)
 const earth=ground
 for(const s of [-1,1]){
  const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  m.onBeforeCompile=daylight
  const colors=[]
  const mesh=grid(120,15,(u,v)=>{
   const x=-66+u*(s>0?11.2:13.8)
   const z=road(x)+s*(.70+v*1.47+sin(x*2.13)*.047+.05*cos(x))
   const end=T.MathUtils.smoothstep(Math.min(u,1-u),0,.18)
   const t=sin(PI*v)**.68
   const h=t*end*(1.05+.12*s+.136*sin(x*1.8)+.09*cos(x*2.36)+.075*cos(x*.49+v*8))
   colors.push(.59+.38*t,.69+.29*t,.86+.14*t)
   return [x,earth(x,z)+h-.063,z]
  },m)
  mesh.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  mesh.castShadow=true;meshes.push(mesh)
  only('thaw',()=>{
   for(let i=0;i<91;i++){
    const x=-65+i*.11,z=road(x)+s*(1.82+.35*sin(i*4.56))
    put('fir',x,earth(x,z)+.09,z,.045,.19+.08*sin(i),.033,0x94af55,0,0,.35*cos(i*8))
   }
  })
 }
 const a=-56.9,z=road(a)+.11
 only('snow',()=>cat(a,earth(a,z),z,-1.95,0x68636a,'sit'))
 // Across the river bank, the old path out of the yard skirts the wall.
 const [,u,y,v]=sites3[5]
 only('thaw',()=>{
  for(const side of [-1,1])for(let i=0;i<98;i++){
   const z=v-4+i*.09,x=u+side*(.48+.29*sin(i*37)**2)
   put('fir',x,y+.083,z,.045,.24+.16*sin(i*2.3),.033,i%3?0x819548:0x93a75a,0,0,.37*sin(i*4))
  }
 })
 return meshes
}

// A continuous sloping roof follows the stepped aisle. Each truss ends on the
// pair of posts at a station, even where the gradient changes between bays.
export function roofWalk({grid,daylight},station,angle){
 const cover=[]
 for(const side of [-1,1])for(const winter of [false,true]){
  const m=new T.MeshLambertMaterial({color:winter?snow:0x40363a,side:T.DoubleSide})
  m.onBeforeCompile=daylight
  const mesh=grid(12,4,(u,v)=>{
   const [x,y,z]=station(12*u)
   const w=v*side*(winter?2.52:2.47)
   return [x+cos(angle)*w,y+4.61-v*1.45+(winter?.147:0),z-sin(angle)*w]
  },m)
  mesh.castShadow=true
  if(winter)cover.push(mesh)
 }
 return cover
}

// A narrow, faint plume overlies only the unfrozen reach of the channel.
export function riverMist({scene},spine){
 const group=new T.Group()
 const c=document.createElement('canvas');c.width=c.height=128
 const ctx=c.getContext('2d'),fade=ctx.createRadialGradient(64,64,0,64,64,64)
 fade.addColorStop(0,'#ffffff50');fade.addColorStop(.49,'#ffffff24');fade.addColorStop(1,'#ffffff00')
 ctx.fillStyle=fade;ctx.fillRect(0,0,128,128)
 const mat=new T.SpriteMaterial({map:new T.CanvasTexture(c),depthWrite:false,color:0xc9d8df})
 for(const [x,z,,,u] of spine){
  if(Math.abs(x+144)>69||z<110)continue
  const fog=new T.Sprite(mat)
  fog.scale.set(7+3*sin(u),2+.96*cos(u*.88),1)
  fog.position.set(x,.62+.4*sin(u*.52),z+1.32*sin(u*.25))
  group.add(fog)
 }
 scene.add(group)
 return group
}
