import * as T from 'three'
import {PI,sin,cos,ground} from './atlas.js'
import {shape,geo,beam,put,seasonal,rand,pick,tint,reseed,C,ball} from './parts.js'

// 树皮沿木纹裂开，树脚压宽。树杈两端仍落在真实的分枝点。
function wood(flare,bend){
 const p=[],faces=[],colors=[],sides=13,sections=9
 for(let j=0;j<=sections;j++)for(let i=0;i<sides;i++){
  const t=j/sections,a=i*2*PI/sides
  const groove=sin(5*a+t*2)+.67*sin(3*a-t*1.2)
  const r=(1.04-.39*t+flare*(1-t)**6)*(1+.089*groove+.071*sin(13*t+2*a))
  const x=bend*sin(t*PI)*(.58+cos(4*t)),z=.55*bend*sin(t*PI*2)
  p.push(x+r*cos(a),t-.5,z+r*sin(a))
  const shade=.8+.18*groove+.06*sin(i*8+j*.72)
  colors.push(shade,shade,shade)
  if(j){
   const u=j*sides+i,v=j*sides+(i+1)%sides
   faces.push(u-sides,u,v,v,v-sides,u-sides)
  }
 }
 // 封住树瘤和枝条的断面。
 for(let i=1;i<sides-1;i++){
  const t=sections*sides
  faces.push(0,i,i+1,t,t+i+1,t+i)
 }
 return geo(p,faces,colors)
}
shape.stock=wood(.88,.298)
shape.crook=wood(.08,1.27)
const tuft=new T.IcosahedronGeometry(1,1)
const v=tuft.attributes.position
for(let i=0;i<v.count;i++){
 const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
 const r=.931+.104*cos(8*x+4*y)*sin(z*7)+.07*sin(8*z+y)
 v.setXYZ(i,x*r,y*r,z*r)
}
tuft.computeVertexNormals()
shape.topiary=tuft
function bough(p,q,r){beam(p,q,r,0x583d29,r*.87,'crook')}
// 一棵低枝通檐，一棵横卧水上，另一棵被街坊从两边绕过去。
export function veteran(x,z,h,y){
 const a=[x,y,z]
 if(x===-.15){
  bough([x,y+.49,z],[-.44,y+.656,-.49],.126)
  bough([-.44,y+.656,-.49],[-.855,y+.8,-1.04],.116)
  bough([-.855,y+.8,-1.04],[-1.31,y+.881,-1.66],.09)
  for(let k=0;k<7;k++){
   const X=x+.173*cos(k*2.4),Z=z+.175*sin(k*2.4)
   put('pebble',X,y+.41+.08*cos(k),Z,.076,.141,.081,0x503724,k)
  }
 }
 if(x===-15.86){
  const elbow=[x-1.72,y+.85,z+.46],wrist=[x-3.65,y+.936,z+.71]
  bough([x,y+.51,z],elbow,.196);bough(elbow,wrist,.156)
  const end=[x-4.34,y+1.94,z+1.04]
  bough(wrist,end,.101)
  for(let j=0;j<5;j++){
   const u=[end[0]+.9*cos(j*2.4),end[1]+.54+j*.174,end[2]+.94*sin(j*2.4)]
   bough(end,u,.047)
   seasonal(1,()=>{for(let k=0;k<11;k++){
    const t=k*.724
    put('leaf',u[0]+.63*cos(t),u[1]+.2*cos(3*t),u[2]+.61*sin(t),1.31,1.38,1,C(0).setRGB(.82+.16*cos(t),.52,.32+j*.14),t,-1.24,t*.3,u)
   }})
  }
 }
 if(x===-2.25){
  const fork=[x-1.56,y+1.83,z-.68],tip=[x-1.61,y+h*.51,z-.73]
  bough(a,fork,.314);bough(fork,tip,.197)
  bough(fork,[x-.14,y+2.39,z],.127)
  for(let i=0;i<6;i++)bough(tip,[x-.96+1.69*sin(i*2),y+h*.69,z+cos(i*2)*1.27],.083)
 }
}
// 水边的一株柳。细条的尖端朝下，叶片长在条上。
const blades=[],faces=[]
for(let i=0;i<21;i++){
 const t=i/21,a=i*2.4,x=.007*sin(t*5),z=.007*cos(t*4),k=blades.length/3
 blades.push(x,t-.5,z,x+.013*cos(a),t-.52,z+.013*sin(a),x+.023*sin(a),t-.547,z-.025*cos(a))
 faces.push(k,k+1,k+2)
}
shape.willow=geo(blades,faces)
export function bank(){
 reseed(120928)
 const x=-18.57,z=5.64,y=ground(x,z),top=[x+.726,y+2.086,z+.35]
 beam([x,y-.07,z],top,.18,0x514632,.15,'stock')
 for(let j=0;j<9;j++){
  const a=j*2.4,r=rand(1.08,2.36),u=[x+r*sin(a),y+rand(2.57,3.89),z+r*cos(a)]
  bough(top,u,.074)
  for(let i=0;i<10;i++){
   const q=i*2.4,v=[u[0]+.62*sin(q),u[1]+rand(-.2,.32),u[2]+.6*cos(q)]
   const len=rand(1.03,2.53)
   beam(u,v,.016,0x635035,.013,true)
   beam(v,[v[0],v[1]-len,v[2]],.0037,0x776039,.003,true)
   seasonal(1,()=>put('willow',v[0],v[1]-len*.5,v[2],2,len,2,C(0).setRGB(rand(.81,1.42),.61,rand(.1,.979)),q,0,0,v))
  }
 }
 // 草窝里一丛一丛的白花，只到猫的腕边。
 for(const [x,z] of [[-16.84,.56],[-16.32,3.45],[-14.98,-6.22],[-14.31,5.4],[8.43,56.4],[10,55.9],[12.6,56.7]]){
  for(let j=0;j<46;j++){
   const X=x+rand(-.69,.69),Z=z+rand(-.48,.48),Y=ground(X,Z)
   if(Y<.08||Z>50&&X>9.24&&X<11.91)continue
   const h=rand(.046,.134)
   beam([X,Y,Z],[X-.026,Y+h,Z],.0027,0x768437,.002,true)
   put('tuft',X,Y+h*.39,Z,.13,h,1,tint(0x858f3a,.88,1.38),j*2.4)
   if(j%3)ball(X-.026,Y+h,Z,.014,.009,.014,pick([0xfaf1cb,0xf4db7b,0xfff9df]))
  }
 }
}
