// Street coordinates are east, north, height. The lower door opens into the
// market alley at 4. The upstairs threshold rests on the next terrace at 10.
import * as T from 'three'

const oak=0xa35832,cedar=0x753a24,ink=0x422524,daylight=0xffdf99,
 paper=0xf3d6a3,jade=0x287372,stone=0x89786c,vermilion=0xb44129
const {sin,cos,PI}=Math
export const windowX=-23.06
export const tea={x:259.05,north:130.82,floor:30.6}
export const indoors=(x,n,h)=>x>-26&&x< -17.07&&n>25.27&&n<31.2&&h>=3.95&&h<12.4
export const inTea=(x,n,h)=>Math.abs(x-tea.x)<3.18&&Math.abs(n-tea.north)<3.15&&h>30.35&&h<36.9
export const stairRise=3/15,run=2.7,first=26.33,last=first+run
export const stairX=[-18.04,-19.37]
export const door=-20.27

export function buildHouse(scene,kit,district){
 const {put,box,beam,post,ring,lamp,ball}=kit
 const {planter,basket,rope}=district
 const slab=(x0,x1,n0,n1,h,thick,c)=>box((x0+x1)/2,(n0+n1)/2,h-thick/2,x1-x0,thick,n1-n0,c)
 const wall=(x0,x1,n,lo,hi,c=paper)=>box((x0+x1)/2,n,(lo+hi)/2,x1-x0,hi-lo,.136,c)
 function planks(x0,x1,n0,n1,h){
  const m=Math.ceil((x1-x0)/.246)
  for(let j=0;j<m;j++){
   const x=x0+(x1-x0)*j/m
   slab(x+.001,x+(x1-x0)/m,n0,n1,h,.132,[0xa5633d,0xae6b40,0x9e5937,0xac6339,0xb46d48][j%5])
  }
 }
 function frame(x,n,h,w,d){
  for(const side of [-1,1]){
   post(x+w*side/2,n,h,.094,d,cedar)
   post(x+w*side/2,n,h,.117,.23,stone)
   beam([x+w*side/2,n,h+d-.41],[x+(w/2-.35)*side,n,h+d-.06],.081,oak)
  }
  box(x,n,h+d,w+.45,.15,.24,ink)
  box(x,n,h+.032,w,.064,.29,oak)
 }
 function lantern(x,n,h,r){
  post(x,n,h+r,.011,.345,ink)
  lamp(x,n,h,r)
  for(let j=-3;j<=3;j++)ring(x,n,h+r*j*.29,r*(1.013-.034*j*j),j%2?vermilion:oak)
  post(x,n,h-r*1.87,.016,r*.65,vermilion)
  ball(x,n,h-r*1.88,.045,.066,.045,vermilion)
 }
 function dish(x,n,h,r){
  for(let j=0;j<7;j++)ring(x,n,h+(j+.5)*.11*r,r*(.64+.058*j),j===6?daylight:jade)
  post(x,n,h,.69*r,.11*r,jade)
  post(x,n,h+.56*r,.926*r,.018,0xb56526)
  ball(x-.23*r,n+.45*r,h+.567*r,.36*r,.011,r*.089,0xfaaf55,.4)
 }
 function mat(x,n,h,w,d){
  for(let j=0;j<42;j++)box(x+(j-20.5)*w/42,n,h+.019,w/42-.002,.038,d,j%3?0xd39d55:0xb98143)
  for(const s of [-1,1]){
   box(x,n+s*(d/2-.057),h+.04,w+.015,.021,.116,jade)
   box(x,n+s*(d/2-.082),h+.052,w,.006,.013,daylight)
  }
 }
 // At the corner only a post separates the carpentry bench from the
 // stairs. Daylight reaches the feet of both flights from the lower door.
 for(const x of [-25.77,-17.26]){
  box(x,27.71,7.01,.14,6.06,4.52,0xc79060)
  box(x,28.18,11.13,.14,2.35,5.54,0xd19b68)
 }
 wall(-25.85,-17.2,29.919,4,10,0xac7444)
 const street=25.52
 for(const [a,b] of [[-25.8,-24.97],[-21.16,-20.27],[-18.68,-17.24]])wall(a,b,street,4,6.33)
 wall(-24.99,-21.15,street,4,4.57,oak)
 wall(-25.8,-17.24,street,6.25,10.03,0xd8a16f)
 frame(-19.47,25.43,4,1.65,2.25)
 for(let k=0;k<5;k++){
  const x=-19.47+.277*(k-2)
  box(x,25.23,5.945+.042*cos(k),.268,.61,.053,k%2?0x1b6564:jade)
  box(x,25.197,5.714+.042*cos(k),.255,.031,.019,daylight)
 }
 lantern(-20.64,25.11,5.58,.175)
 for(const x of [-25.68,-23.06,-21.16,-18.65,-17.33]){
  if(x!==-23.06)post(x,25.372,4,.095,8.29,cedar)
  for(const h of [6.45,9.64,12.18]){
   box(x,25.16,h,.145,.18,.87,ink)
   beam([x,25.42,h-.51],[x,24.94,h-.03],.127,oak)
  }
 }
 for(const h of [6.43,9.64,12.2]){
  box(-21.51,25.32,h,8.64,.21,.26,cedar)
  box(-21.51,25.07,h+.114,9.01,.108,1.19,0x425967,0,.12)
 }
 for(let j=0;j<3;j++){
  const x=-24.12+j*2.58
  box(x,25.402,8.13,2.09,1.25,.106,ink)
  box(x,25.336,8.13,1.87,1.118,.036,0xbc7946)
  for(let i=-3;i<=3;i++)box(x+i*.249,25.3,8.13,.052,1.15,.055,cedar)
  for(const s of [-1,1])box(x,25.31,8.13+s*.29,1.93,.056,.064,oak)
 }
 // Two narrow flights share the back landing. The right flight goes
 // under the top floor. The left flight comes up through a long slot.
 for(const [i,x] of stairX.entries()){
  const side=i?-1:1
  for(let j=0;j<15;j++){
   const n=(i?last:first)+side*(j+.5)*run/15,h=4+i*3+(j+1)*stairRise
   box(x,n,h-.106,1.25,.212,.181,j%2?oak:0x995334)
   box(x,n-side*.083,h-.021,1.236,.041,.034,0xe0a35e)
  }
  for(const s of [-1,1]){
   const start=i?last:first,end=i?first:last,z=i?7:4
   beam([x+s*.55,start,z-.08],[x+s*.55,end,z+2.9],.085,ink)
  }
  for(let j=0;j<=5;j++){
   const n=(i?last:first)+side*j*run/5
   const h=4+i*3+.6*j
   post(x-.592,n,h,.032,.56,cedar)
  }
  beam([x-.592,i?last:first,4.56+i*3],[x-.592,i?first:last,7.56+i*3],.063,oak)
 }
 planks(-20.1,-17.34,last,29.86,7)
 for(const x of [-19.87,-17.65])post(x,29.62,4,.067,2.89,ink)
 planks(-25.7,-19.98,25.56,30.92,10)
 planks(-18.73,-17.34,25.56,30.92,10)
 planks(-19.98,-18.73,25.56,26.33,10)
 planks(-19.98,-18.73,27.75,30.92,10)
 for(const x of [-19.986,-18.68]){
  for(let j=0;j<4;j++)post(x,26.74+j*.337,10,.036,.47,oak)
  box(x,27.275,10.47,.078,.071,1.18,cedar)
 }
 // Front counter, drying joints, timber shavings and a partly repaired sash.
 planks(-25.7,-20.27,25.59,29.85,4.078)
 planks(-25.7,-20.21,25.59,29.85,7)
 slab(-24.99,-21.05,25.29,25.97,4.626,.091,oak)
 for(let j=0;j<6;j++){
  box(-25.16+j*.092,28.8,5.21,.079,2.18+.118*sin(j),.249,j%2?oak:cedar,0,0,-.136)
  box(-25.28+j*.089,28.4,5.48,.071,2.62,.152,j%2?jade:0x99602d,0,0,.115)
 }
 slab(-24.36,-21.63,28.39,29.26,4.565,.09,0xc78646)
 for(const x of [-24.16,-21.81])for(const n of [28.48,29.13])post(x,n,4.064,.066,.48,cedar)
 for(const i of [-1,1]){
  box(-22.99+i*.81,28.79,4.617,.052,.086,.729,cedar)
  box(-22.99,28.79+i*.34,4.617,1.65,.086,.065,cedar)
 }
 for(let j=-4;j<=4;j++)box(-22.99+j*.157,28.79,4.61,.029,.054,.67,oak)
 for(let j=0;j<20;j++){
  const n=28.29-.293*sin(2.4*j)-.031*j
  ring(-23.55+.71*cos(j*2.4),n,4.11,.032+(j%3)*.009,0xf0c387,j*.73)
 }
 basket(-21.26,29.023,4.084,.337)
 mat(-24.66,26.96,4.084,1.49,1.07)
 planter(-24.63,25.69,4.63)
 lantern(-21.57,28.63,5.978,.212)
 lantern(-18.31,29.5,8.22,.149)
 // Upper room and north exit at street level.
 wall(-25.79,-21.17,30.88,10,12.32)
 wall(-19.48,-17.22,30.88,10,12.32)
 wall(-21.17,-19.48,30.88,11.86,12.32,cedar)
 frame(door,30.826,10,1.59,1.86)
 wall(-25.81,-24.9,street,10,12.37)
 wall(-21.22,-17.19,street,10,12.37)
 wall(-24.9,-21.22,street,10,10.28,cedar)
 wall(-24.9,-21.22,street,12.07,12.37,cedar)
 for(const x of [-24.91,-21.21])post(x,25.61,10,.091,2.29,ink)
 for(const n of [25.47,28.29,30.96]){
  box(-21.52,n,12.29,8.54,.168,.23,ink)
  for(const x of [-25.48,-17.53])post(x,n,10,.074,2.24,cedar)
 }
 planks(-25.82,-17.2,25.46,31.01,12.48)
 put('roof',-21.47,28.19,12.48,5.49,1.97,3.755,0x374c5b)
 box(-21.47,28.19,14.18,7.49,.23,.21,0x4c5a60)
 for(let j=0;j<18;j++)box(-25.56+.476*j,28.19,12.276,.083,.123,6.196,cedar)
 // The sill is wide enough for two. The fabric edge has a double selvedge.
 slab(-25.05,-21.08,25.4,26.35,10.24,.24,oak)
 mat(-23.19,26.995,10.001,2.96,1.16)
 mat(-24.35,29.731,10.001,1.78,1.36)
 for(let i=0;i<18;i++)ring(-24.38,29.78,10.08+i*.013,.48+i*.008,i%2?0xd49b58:0x88502f)
 ball(-24.38,29.78,10.168,.493,.139,.493,0xd5905c)
 for(let i=0;i<3;i++){
  const h=10.075+i*.384
  slab(-25.69,-25.197,26.64,28.79,h,.076,cedar)
  for(let j=0;j<6;j++)dish(-25.44,26.81+j*.32,h,.116)
 }
 for(let i=0;i<4;i++)post(-25.28,26.65+i*.695,10,.037,1.28,oak)
 planter(-24.569,25.99,10.25,.249)
 dish(-21.67,26.136,10.243,.177)
 for(let i=0;i<6;i++)box(-21.87,29.05,10.04+i*.057,.81,.053,.516,i%2?0x396464:paper,.18*i)
 rope([-25.49,30.68,11.77],[-22.22,30.68,11.52],.22)
 for(let k=0;k<5;k++)box(-25.051+k*.423,30.666,11.152-.08*sin(k*.63),.407,.566,.044,k%2?jade:0xf1aa72)
 lantern(-24.88,28.89,11.734,.212)
 lantern(-19.72,30.46,11.602,.151)
 return shutter(scene)
}

// Two independent leaves slide on the inside of the sill. Light reaches
// the boards through the same opening, even while a leaf is in motion.
function shutter(scene){
 const leaves=[],wood=new T.BoxGeometry()
 const surface=new T.MeshLambertMaterial()
 for(const sign of [-1,1]){
  const parts=[]
  const panel=(x,y,w,h,d,tint,n=0)=>parts.push({x,y,w,h,d,tint,n})
  for(const s of [-1,1]){
   panel(s*.873,0,.082,1.78,.094,ink)
   panel(0,s*.839,1.76,.081,.094,cedar)
   panel(0,s*.534,1.744,.055,.072,oak)
   panel(-sign*.76,s*.044,.073,.174,.063,0xda9d46,.061)
  }
  for(let j=-5;j<=5;j++){
   panel(j*.15,0,.026,1.656,.044,cedar)
   for(const s of [-1,1])panel(j*.15+.073,s*.678,.02,.273,.04,oak)
  }
  for(let j=-1;j<=1;j++)panel(0,j*.27,1.71,.025,.054,cedar)
  const mesh=new T.InstancedMesh(wood,surface,parts.length)
  parts.forEach(({x,y,w,h,d,tint,n},i)=>{
   mesh.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,n))
   mesh.setColorAt(i,new T.Color(tint))
  })
  mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh)
  leaves.push({mesh,sign})
 }
 const light=new T.PointLight(0xffcd84,0,6.47)
 scene.add(light)
 const state={open:false,fraction:0}
 function pose(hour,wet){
  const t=state.fraction
  for(const {mesh,sign} of leaves)mesh.position.set(windowX+sign*(.913+1.67*t),11.182,-25.78)
  const noon=hour===1,night=hour===3
  light.position.set(windowX+(noon?-.43:hour===2?.91:-.7),11.38,-26.23)
  light.color.set(night?0x90cfff:hour===2?0xffab57:noon?0xffedb6:0xffcb77)
  light.intensity=(.31+.69*t)*(night?1.37:wet?2.14:noon?5.6:4.3)
 }
 function advance(dt,hour,wet,instant){
  if(+state.open===state.fraction)return false
  const dir=state.open?1:-1
  state.fraction=instant?+state.open:Math.max(0,Math.min(1,state.fraction+dir*dt*1.42))
  pose(hour,wet)
  return true
 }
 function clear(x,z,h){
  if(h>12.08||h+.78<10.25||Math.abs(z+25.78)>.189)return true
  return Math.abs(Math.abs(x-windowX)-(.913+state.fraction*1.67))>1.045
 }
 return {state,pose,advance,clear}
}
