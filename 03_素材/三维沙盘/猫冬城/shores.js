import {seedFrom} from './wards.js'
import {lot,intersects,inside} from './lots.js'

// Cut into the uphill side instead of exposing a full storey of masonry.
// Blend each cut back into the hillside before the next street.
export function benches(blocks,raw){
 const bins=new Map(),key=(x,z)=>Math.floor(x/12)*1024+Math.floor(z/12)
 for(const h of blocks){
  const center=raw(h.x,h.z)
  if(h.floor-h.base<1.33)continue
  const door=raw(h.x-.194*h.w*h.c+.42*h.d*h.s,h.z+.194*h.w*h.s+.42*h.d*h.c)
  h.floor=Math.min(h.floor,.62*center+.38*door+.13)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const id=key(h.x,h.z)+1024*i+j
   if(!bins.has(id))bins.set(id,[])
   bins.get(id).push(h)
  }
 }
 return (x,z)=>{
  const y=raw(x,z),list=bins.get(key(x,z))
  if(!list)return y
  let influence=0,level=y
  for(const h of list){
   const a=x-h.x,b=z-h.z
   const edge=Math.max(Math.abs(a*h.c-b*h.s)-h.w*.427,Math.abs(a*h.s+b*h.c)-h.d*.406)
   const t=Math.max(0,Math.min(1,1-edge/2.3))
   if(t>influence){influence=t;level=h.floor-.18}
  }
  return y+(level-y)*influence*influence*(3-2*influence)
 }
}

export function opposite(raw,shore){
 const blocks=[],roads=[{points:[[-112,-251],[-108,-215],[-112,-195],[-112,-161]],w:2.4}],r=seedFrom(779)
 for(const [x0,x1,z0,tilt] of [[-183,90,-227,-.22],[-189,80,-253,-.2],[-174,-18,-193,-.22],
   [101,263,-230,.28],[93,243,-255,.26],[-190,147,269,.2],[-210,44,292,.19]]){
  const points=[]
  for(let x=x0;x<x1;x+=2){
   const z=z0+tilt*(x-x0)+6*Math.sin(x*.053+z0)
   points.push([x,z])
  }
  roads.push({points,w:2.6})
 }
 for(const {points} of roads.slice(1))for(let i=2;i<points.length-3;i+=4+Math.floor(4*r())){
  const [x,z]=points[i],a=Math.atan2(z-points[i+2][1],4)
  for(const sign of [1,-1]){
   if(r()<.18)continue
   const h=lot(x-sign*5.5*Math.sin(a),z-sign*5.5*Math.cos(a),5.4+3*r(),5+r(),a+(sign<0?Math.PI:0))
   if(shore(h.x,h.z)<15||blocks.some(p=>intersects(h,p,.9))||
      roads.some(l=>l.points.some(([u,v])=>inside(h,u,v,1.4)))||Math.abs(h.x+112)<9)continue
   const y=raw(h.x,h.z)
   if(y<3)continue
   blocks.push(Object.assign(h,{type:'porch',levels:r()<.67?1:2,floor:y+.15,base:y-2,variant:2,tone:r(),lit:r()}))
  }
 }
 return {blocks,roads}
}

export function outside(kit,far,skiff){
 const {ground,local,box,put,post,ring,cat,bowl,beam,roof,pine,only,lamp,basin}=kit
 const r=seedFrom(358),oak=0x714027,dark=0x412c29,wood=0xad7544
 for(let i=0;i<17800;i++){
  const x=r()*1170-497,z=-267-r()*865
  if(basin.shore(x,z)<4||Math.abs(x-218)<20&&z> -705||
    z> -320&&x<290||Math.sin(x*.037)+Math.cos(z*.063+x*.017)<-.45)continue
  pine(x,z,5+r()*12,false,ground)
 }
 for(let i=0;i<4600;i++){
  const x=-1350+r()*540,z=555+r()*502
  if(basin.shore(x,z)>5&&ground(x,z)>3)pine(x,z,4+r()*13,false,ground)
 }
 // Landings face one another. No passage on the ice.
 for(const [z,s] of [[-161,1],[-60,-1]]){
  for(let j=0;j<=14;j++){
   const v=z+j*.78*s
   box(-112,1.66,v,2.63,.18,.764,j%3?oak:wood)
   if(j%3===0)for(const k of [-1,1])post(-112+1.16*k,-3.5,v,.121,5.64,dark)
  }
 }
 local(-112,ground(-112,-212),-212,0,()=>{
  post(0,-.61,0,1.23,1.29,0x857671)
  ring(0,.72,0,1.16,dark)
  for(let j=-3;j<=3;j++)box(0,.78,.28*j,2.16,.12,.27,oak)
  for(const k of [-1,1])post(k*1.42,-.7,0,.13,3.13,dark)
  roof(3.72,3.27,2.35,1.22,.18,false)
 })
 local(218,ground(218,-664)+.31,-664,Math.PI,()=>{
  box(0,-1.31,1,8,2.62,8,dark)
  for(let j=0;j<14;j++){
   const y=.119+j*.238
   for(const s of [-1,1])box(3.74*s,y,0,.31,.232,6.48,oak)
   box(0,y,-3,8.12,.233,.3,wood)
   box(0,y,3,8.17,.233,.3,j%2?wood:oak)
  }
  for(const u of [-2.44,1.64]){
   box(u,1.76,3.19,1.79,1.63,.18,dark)
   put('lit',u,1.76,3.29,1.54,1.38,.06,0xffcf86)
   box(u,1.76,3.34,.083,1.5,.08,oak)
   box(u,1.76,3.34,1.55,.081,.089,oak)
  }
  box(-.49,1.14,3.21,1.38,2.27,.15,dark)
  for(const s of [-1,1])post(3.62*s,0,4.69,.14,2.56,oak)
  put('gable',0,3.28,0,7.6,3.16,6,oak)
  roof(8.96,8.1,3.32,3.56,.27,false)
  box(0,2.68,4.03,8.52,.21,2.82,dark,0,.17)
  only('snow',()=>box(0,2.81,4.05,8.58,.12,2.87,0xf5f8ff,0,.17))
  post(-2.35,3,1,.39,3.71,0x735a50)
  lamp(-1.41,2.17,4.53,.185)
  cat(1.75,0,4.58,.25,0xce7232,'loaf')
  for(let i=0;i<5;i++)box(0,-.86-.14*i,5.19+i*.38,2.67,1.43,.386,oak)
 })
 // After the first snowfall, before freeze-up. The rod rests on the rail.
 only('first',()=>{
  skiff(-1050,-.125,876,0,false,true)
  local(-1050,.475,876,0,()=>{
   cat(.18,0,.04,1.41,0x77726c,'sit')
   put('fir',.094,.399,.04,.425,.635,.425,0x96714d)
   put('fir',.33,1.005,.056,.424,.222,.424,0xb58c51)
   ring(.33,.897,.056,.394,oak)
   beam([.4,.061,.43],[3.6,.74,.54],.047,wood)
   beam([3.6,.74,.54],[5.54,.79,.6],.031,oak)
   beam([5.54,.79,.6],[5.54,-.48,.6],.012,0x302824)
   box(-.24,.03,1.96,.62,.06,.63,0x81736a)
   post(-.24,.06,1.96,.225,.32,0xab4426)
   post(-.24,.38,1.96,.265,.17,dark)
   bowl(-.24,.55,1.96,.166,0x855239)
  })
 })
}
