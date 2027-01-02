import rooms from './资产/住窗.json' with {type:'json'}
import {footings} from '../共同营造/坡基.js'
import {bank,ground,parcels} from './land.js'
import {T,scene,body,homes,cat,box,plate,oval,cup,tree,fish,lamp,wood,block,lights,season,shelters,abs,r,sin,cos,PI,min,max,pick} from './craft.js'
const stone=0xb2a996,slate=0x576568
export function houses(){
 const panes=[],glint=new T.Object3D()
 const warm=new T.Color()

 for(const a of parcels()){
  const {x,z,w,depth:d,yaw,levels:n}=a,C=cos(yaw),S=sin(yaw)
  const land=(u,v)=>ground(x+C*u+S*v,z+C*v-S*u)
  let y=-10,lo=100
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const l=land(w*i/4,d*j/4);y=max(y,l);lo=min(lo,l)}
  if(y-lo>2.06)continue
  y+=.063
  const B=(u,h,v,l,m,k,c,rx=0)=>box(x+C*u+S*v,y+h,z+C*v-S*u,l,m,k,c,yaw,rx)
  homes.push({...a,y})
  block(x,z,2*a.half[0],2*a.half[1])
  footings(w,d,1,(u,v)=>land(u,v)-y,B,0x857d6e)
  // 踏面从墙脚连到横巷。低侧柱间仍能看见下面的山石。
  const door=body.door, edge=z-a.sign*d/(2*C)
  const distance=abs(a.street-a.threshold), steps=Math.ceil(distance/.15)
  const end=ground(x,a.street)+.06
  const outer=edge+a.sign*.035
  const run=abs(outer-a.threshold)
  plate(x,y,(outer+a.threshold)/2,door.w2+.14,run+.008,wood,.09)
  for(let j=0;j<steps;j++){
   const t=(j+.5)/steps,b=a.threshold+(a.street-a.threshold)*t
   const top=max(ground(x,b)+.04,y+(end-y)*t)
   plate(x,top,b,door.w2+.105,distance/steps+.002,stone,max(.13,top-ground(x,b)+.055))
  }
  B(0,door.h2/2,-d/2-.016,door.w2,door.h2,.04,0x2e201b)
  B(0,door.h2+.052,-d/2-.076,door.w2+.18,.075,.21,wood)
  // 靠竹林的院子有疏竹帘，靠溪的廊子下留出听水的地方。
  if(a.kind==='竹院'||a.kind==='石院'){
   const col=a.kind==='竹院'?0x8e8557:0x73736c
   for(const s of [-1,1])B(s*(w/2-.15),.21,d/2+.14,.19,.42,.31,col)
   if(a.kind==='竹院')for(let j=0;j<6;j++)B(w*.31,.9-j*.046,d/2+.095,w*.23,.026,.03,col)
  }
  if(a.kind==='溪廊'||a.kind==='添廊楼'||a.kind==='浅湾木屋'){
   B(0,.042,d/2+.19,w,.083,.39,wood)
   for(const s of [-1,1])B(s*(w/2-.1),.52,d/2+.32,.08,1.04,.08,wood)
   B(0,1.02,d/2+.21,w+.18,.07,.53,slate,.19)
  }
  const H=n*1.12,roof=pick([0x293941,0x30383d,0x354550,0x263d43,0x465055,0x494342])
  B(0,H*.5,0,w,H,d,pick([0x82563d,0x976948,0x564136,0xb48659,0x695046,0xcbb895]))
  const high=abs(x)<42&&z>-46
  for(let i=0;i<n;i++){
   const q=i*H/n
   B(0,q+.48,d*.5+.014,w-.27,.57,.04,0x261f1d)
   B(0,q+.17,d*.5+.065,w-.2,.061,.19,slate)
   B(0,q+.91,d*.5+.04,w,.076,.16,wood)
   if(a.kind==='独窗宅'){
    B(0,.154,d*.5+.11,w*.82,.087,.35,wood)
    B(0,.91,d*.5+.11,w*.85,.064,.38,slate,.13)
   }
   if(i>0&&(a.x< -42||i===2||a.kind==='叠窗楼')){
    B(0,q+.065,d/2+.15,w+.18,.087,.47,wood)
    B(0,q+.28,d/2+.34,w+.12,.045,.045,0x583a2a)
    for(const s of [-1,1])B(s*(w/2-.11),q+.17,d/2+.34,.049,.25,.05,wood)
   }
   for(let j=-1;j<=1;j++){
    const u=j*(w-.3)/3
    if(a.kind!=='独窗宅'&&r()<.64)B(u,q+.5,d*.5+.046,(w-.44)*(.1+r()*.19),.51,.04,pick([0xbc9864,0x6f4e37,0xcda56d,0x435656]))
    if(r()<.24){
     const width=(w-.44)*(.09+.114*r()),v=d/2+.078
     glint.rotation.y=yaw
     glint.scale.set(width,.453,.022)
     glint.position.set(x+C*u+S*v,y+q+.532,z+C*v-S*u)
     glint.updateMatrix()
     panes.push([glint.matrix.clone(),pick([0xffb960,0xffda94,0xe68d46,0xffc875])])
     for(const k of [-1,0,1])B(u+k*width/4,q+.53,v+.021,.023,.5,.024,wood)
     B(u,q+.59,v+.024,width,.026,.022,wood)
    }
    if(high||j===0)B(u-.14*w,q+.51,d/2+.068,.055,.78,.065,wood)
   }
   for(const j of [-1,1]){
    B(j*(w*.5-.055),q+.51,d*.5,.09,1.1,.1,wood)
    B(j*w/2,q+.55,0,.06,.48,d-.67,0x5b4032)
   }
  }
  for(const s of [-1,1]){
   const len=d/2+.38
   B(0,H+.18,s*len*.5,w+.57,.106,len*1.094,roof,s*.394)
   B(0,H-.033,s*(len-.02),w+.64,.075,.086,0x314246)
   if(high)for(let i=-8;i<=8;i++)B(w*i/16,H+.244,s*len*.5,.054,.047,len*1.09,0x526972,s*.394)
  }
  B(0,H+.22+(d/2+.38)*.207,0,w+.79,.118,.158,slate)
  for(const s of [-1,1])B(s*(w/2+.34),H+.23+(d/2+.38)*.207,0,.23,.16,.18,roof)
 }
 const windows=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),panes.length)
 panes.forEach(([m,c],i)=>{windows.setMatrixAt(i,m);windows.setColorAt(i,warm.set(c))})
 scene.add(windows)
 season.push(i=>{windows.visible=[2,3,4,5,8].includes(i)})

}
function grid(x,y,z,w,h){
 for(const s of [-1,1]){
  box(x+s*w*.5,y,z,.037,h+.05,.05,wood)
  box(x,y+s*h*.5,z,w+.06,.04,.05,wood)
 }
 for(let j=-2;j<=2;j++)box(x+w*j/6,y,z,.012,h,.016,wood)
 for(let j of [-1,1])box(x,y+h*j*.27,z,w,.015,.022,wood)
}
function room(x,z,id,street=false){
 const y=1.165,w=3.84,d=2.8,h=1.33,k=body.door.w2/2,front=z+1.4,back=z-1.4
 const fill=0xede0c5
 homes.push({id,x,z,w,y,depth:d,levels:1,yaw:0})
 const wall=(u,v,W,D,H=h)=>{box(x+u,y+H/2,z+v,W,H,D,fill);block(x+u,z+v,W,D)}
 plate(x,y,z,w,d,0xb88754,.132)
 for(let u=-1.85;u<1.91;u+=.21)box(x+u,y+.0006,z,.004,.002,2.78,0x664127)
 for(const s of [-1,1]){
  wall(1.86*s,0,.12,d)
  wall(s*(.96+.5*k),-1.35,1.92-k,.1)
  wall(s*1.68,1.33,.48,.14)
  box(x+s*1.435,y+.68,front,.083,1.35,.18,wood)
  box(x+s*(k+.036),y+.321,back-.02,.072,.642,.098,wood)
  box(x+s*1.84,y+.668,front,.12,h,.12,wood)
  box(x,y+h+.32,z+s*.99,4.53,.1,2.18,0x374957,0,s*.397)
  for(let u=-2.15;u<=2.18;u+=.097)box(x+u,y+h+.384,z+s*.99,.056,.051,2.18,slate,0,s*.397)
  box(x,y+h-.109,z+s*1.96,4.55,.083,.096,wood)
  box(x+s*1.86,y+h+.28,z,.12,.64,2.1,fill)
 }
 box(x,y+h+.76,z,4.7,.12,.15,slate)
 box(x,y+h,z,4.1,.1,3.2,wood)
 box(x,y+1.16,front,3,.29,.16,wood)
 const dh=body.door.h2
 box(x,y+(h+dh)/2,back+.044,k*2,h-dh,.126,fill)
 for(let j=0;j<5;j++){
  const a=x-1.68+j*.23
  box(a,y+.615,back+.108,.031,1.23,.029,0x946744)
 }
 for(const j of [-1,1]){
  box(x+j*1.04,y+.136,back+.115,1.56,.083,.051,wood)
  box(x+j*1.06,y+.982,back+.107,1.57,.068,.073,wood)
 }
 cup(x+.93,y+.13,z-.94,.255,.26,.255,0xab7c46)
 cup(x+.93,y+.266,z-.94,.26,.028,.26,0x56452b)
 box(x,y+dh+.041,back-.034,.68,.082,.1,wood)
 plate(x,y-.031,back-.133,.72,.29,stone)
 // One continuous deep sill and two broad inner steps.
 box(x,y+.098,z+1.084,2.88,.19,.555,fill);block(x,front,3,.06)
 plate(x,y+.244,z+1.055,3,.75,stone,.045)
 for(let j=0;j<2;j++)plate(x,y+.083*(j+1),z+.37+j*.209,.68,.214,stone)
 for(const side of [-1,1]){
  const a=x+1.12*side
  grid(a,y+.652,front-.028,.53,.76)
  if(side===1)box(a,y+.65,front-.05,.53,.743,.012,0xeecf93)
 }
 for(let i=0;i<8;i++)box(x-.38,y+.98-i*.025,front+.053,1.056,.022,.022,0x966736)
 for(let s of [-.79,.03])box(x+s,y+.893,front+.072,.009,.205,.008,0x4a3d31)
 plate(x-1.18,y+.022,z-.48,.91,.56,0xb9a167,.022)
 cup(x+1.28,y+.035,z-.63,.18,.07,.18,0x477976)
 lamp(x+.69,y+.815,back-.19)
 box(x+.69,y+1.11,back-.19,.012,.42,.012,wood)
 shelters.push([x,z,2.26,1.98,y+1.24])
 if(id==='fish'){
  plate(x,y+.157,z+.545,.42,.266,wood,.157)
  for(const s of [-1,1])for(let i=0;i<4;i++)fish(x+s*(.195+.089*i),y+.247,z+1.175,i===0?1.12*s:.16*i)
  cat(x+.7,y+.245,z+.957,'saddle','sit',-.68,1,-.55)
  cat(x-.027,y+.157,z+.565,'ginger','stand',-1.55,.72,.48)
 }else{
  if(!street&&id!=="river"){cat(x,y+.245,z+1.09,x>0?"socks":"ginger","sleep");return}
  const a=cat(x-.27,y+.246,z+1,'grey','loaf',.22,body.sange/body.shoulder,.3)
  const b=cat(x-.6,y+.246,z+1.08,'honey','sleep',0,1)
  const c=cat(x-.92,y+.023,z-.49,'patches','sleep')
  season.push((s,visit)=>{a.visible=visit===Number(!street)&&s<6;b.visible=!a.visible&&s!==4;c.visible=!a.visible&&!b.visible})
 }
 const tray=new T.Group();scene.add(tray)
 cup(x+.62,y+.264,z+1.28,.134,.037,.134,0xeee6d5,0,0,0,tray)
 oval(x+.62,y+.289,z+1.28,.075,.022,.051,0xc78357,0,0,0,tray)
 season.push(s=>tray.visible=s===6)
}
export function quay(){
 for(let j=0;j<24;j++)for(let i=-23;i<=23;i++){
  const x=i*.606,z=-1.69-j*.421
  plate(x,1.117+r()*.003,z,.603,.419,pick([0x958f83,0x9a9a90,0xa4a196,0xb1a79b]),.055,false)
 }
 for(let i=-22;i<=22;i++)box(i*.64,.55,-1.24,.636,1.13,.49,0x877e71)
 for(const a of rooms)room(a.x,a.z,a.id,a.view==='街')
 for(let i=0;i<11;i++){
  const x=-6.82-i*.59
  plate(x,1.16+(i%4)*.075,-8.24,.54,1.2,stone,.16+(i%4)*.075);block(x,-8.24,.54,1.2)
 }
 for(let j=0;j<9;j++)plate(-.2,1.124-j*.111,-1+j*.305,1.47,.316,slate,1.31)
 plate(-.2,.239,2.3,2.72,1.83,wood,.17)
 for(const x of [-1.4,1.07])for(const z of [1.75,3])box(x,.15,z,.122,.91,.122,wood)
 tree(-5.76,1.06,-8,4.5)
 cat(-1,1.12,-6.55,'tux','stand',0,.95,-.65)
 cat(-9.2,1.12,-7.43,'chestnut','sit',.35)
 cat(1.95,1.12,-6.05,'blue','loaf')
 const walk=cat(-.91,1.12,-1.63,'peach','sit',.3,.73)
 season.push(s=>{walk.position.z=s===4?-2.25:-1.63})
 // Shop and lattice repairs on the shady side.
 box(-2.53,1.83,-9.6,3.81,1.48,2.48,0xdec398);block(-2.53,-9.6,3.81,2.48)
 box(-2.53,2.66,-9.6,4.26,.15,3.57,slate,0,.133)
 for(let j=0;j<4;j++)grid(-3.85+.78*j,1.59,-8.28,.63,.87)
 cat(-2.42,1.12,-7.92,'brown','sleep')
 for(const x of [-3.91,-1.19])box(x,1.82,-8.02,.096,1.47,.096,wood)
 // Steps alongside the stream of roof tiles.
 for(let i=0;i<36;i++)plate(.05,1.13+i*.053,-10-i*.183,.95,.188,stone,.24)
 for(let i=0;i<3;i++){
  const a=-4-i*1.41,h=ground(-4,-26)+.06
  grid(a,h+.49,-26,1.07,.96)
  for(const b of [-.41,.41])box(a+b,h+.28,-26.22,.043,.72,.053,wood,0,.636)
 }
}
