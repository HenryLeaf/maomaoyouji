import {plinth} from './hillside.js'
import {metrics} from '../共同营造/世界.js'
import {lakeZ} from './cedar.js'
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

// School, shops and the shared winter courtyard keep their sunny frontage.
export const courts=[lot(-134,-239,31,17),lot(-92,-242,24,16),lot(-111,-219,21,31)]
export function opposite(raw,shore){
 const blocks=[],roads=[{points:[[-112,-251],[-108,-215],[-112,-195],[-112,-161]],w:2.4}],r=seedFrom(779)
 // Cross streets tie the hillside lanes to the landing and the school.
 for(const points of [
  [[-112,-251],[-117,-274],[-113,-309],[-82,-326]],
  [[-176,-211],[-162,-252],[-158,-295],[-131,-324]],
  [[-59,-201],[-71,-233],[-48,-272],[-55,-320]],
  [[3,-241],[9,-281],[35,-325]],
  [[-184,-231],[-111,-230],[-56,-235],[0,-248],[80,-246],[148,-242],[215,-192]],
  [[165,-205],[154,-258],[172,-305]],[[226,-173],[216,-229],[240,-289]],
  [[-171,257],[-180,297]],[[12,295],[7,339]]
 ]){
  const knots=[]
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(u-x,v-z))
   for(let j=0;j<n;j++)knots.push([x+(u-x)*j/n,z+(v-z)*j/n])
  }
  roads.push({points:knots,w:2.5})
 }
 const residentialStart=roads.length
 for(const [x0,x1,z0,tilt] of [[-183,90,-227,-.22],[-189,80,-253,-.2],[-174,-18,-193,-.22],
   [101,263,-230,.28],[93,243,-255,.26],[-190,147,269,.2],[-210,44,292,.19],
   [-183,122,-277,-.031],[-161,50,-296,-.04],[-148,113,-313,.02],
   [32,206,-320,.14],[64,257,-298,.165],[117,286,-266,.19],
   [-206,-82,-216,-.025],[-42,129,-223,-.005]]){
  const points=[]
  for(let x=x0;x<x1;x+=2){
   const z=z0+tilt*(x-x0)+6*Math.sin(x*.053+z0)
   points.push([x,z])
  }
  roads.push({points,w:2.6})
 }
 for(const {points} of roads.slice(residentialStart))for(let i=2;i<points.length-3;i+=4+Math.floor(4*r())){
  const [x,z]=points[i],a=Math.atan2(z-points[i+2][1],4)
  for(const sign of [1,-1]){
   if(r()<.18)continue
   const h=lot(x-sign*5.5*Math.sin(a),z-sign*5.5*Math.cos(a),5.4+3*r(),5+r(),a+(sign<0?Math.PI:0))
   if(courts.some(p=>intersects(h,p,.4))||shore(h.x,h.z)<15||blocks.some(p=>intersects(h,p,.9))||
      roads.some(l=>l.points.some(([u,v])=>inside(h,u,v,1.4)))||Math.abs(h.x+112)<9)continue
   const y=raw(h.x,h.z)
   if(y<3||Math.abs(raw(h.x,h.z-3)-raw(h.x,h.z+3))>2.35)continue
   blocks.push(Object.assign(h,{type:h.z< -272?"wood":"porch",levels:r()<.76?1:2,floor:y+.15,base:y-2,variant:2,tone:r(),lit:r()}))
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
    z> -351&&x<315||Math.sin(x*.037)+Math.cos(z*.063+x*.017)<-.45)continue
  const h=5+r()*12
  if(x>50&&x<148&&z<lakeZ(x)+21&&z> -684)continue
  pine(x,z,h,false,ground)
 }
 for(let i=0;i<4600;i++){
  const x=-1350+r()*540,z=555+r()*502
  if(basin.shore(x,z)>5&&ground(x,z)>3)pine(x,z,4+r()*13,false,ground)
 }
 // A long low eave along the north edge of the market. The middle
 // bay is empty once the winter stalls come out.
 for(const [x,z,school] of [[-134,-239,false],[-92,-242,true]]){
  local(x,ground(x,z)+.12,z,0,()=>{
   const width=school?13:22
   plinth(width,7,metrics.猫冬城,(u,v)=>kit.foundation(x+u,z+v)-ground(x,z)-.12,box,dark)
   box(0,1.42,-3.31,width,2.84,.28,oak)
   for(const s of [-1,1]){
    box(s*(width/2-.12),1.4,-.68,.24,2.8,5.62,oak)
    post(s*(width/2-.28),0,3.06,.14,2.81,dark)
   }
   for(let k=-2;k<=2;k++){
    const u=k*width*.19
    put('evening',u,1.53,-3.14,width*.15,1.57,.07,0xffcf8c)
    box(u,1.52,-3.08,.081,1.63,.08,dark)
    box(u,1.52,-3.08,width*.15,.074,.08,dark)
    if(school){
     for(let j=0;j<2;j++)box(u,.055,.24-1.63*j,1.76,.11,1.23,0xb88b54)
    }else if(k!==0)only('market',()=>{
     box(u,.22,.34,3.56,.44,1.12,wood)
     for(let j=-2;j<=2;j++)bowl(u+.55*j,.444,.34,.197,k>0?0x346075:0x976243)
    })
   }
   for(const s of [-1,1]){
    post(s*width*.19,0,3,.129,2.84,dark)
    lamp(s*width*.19,2.16,2.77,.22)
   }
   box(0,2.72,3,width,.23,.27,dark)
   roof(width+1,8.2,2.76,2.69,.25,false)
   for(let i=0;i<3;i++)box(0,-.27-i*.13,3.72+i*.4,3,.53,.43,oak)
   if(school){
    cat(-2.49,.112,.25,-.13,0xc17c34,'sit',.64)
    cat(.1,.112,.32,.34,0x45362e,'loaf',.7)
    cat(2.7,.112,-1.33,.05,0xab9b86,'sleep')
    cat(-.54,.01,2.35,3,0xddd6cc)
   }else cat(-1.62,0,2.77,1.2,0x96664f,'sleep')
  })
 }
 // A ferry tied to the outer edge of the northern landing in open water.
 only('thaw',()=>{
  skiff(-109.51,-.125,-151.35,0)
  beam([-110.23,.59,-152.87],[-110.84,1.97,-153.98],.055,wood)
 })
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
  local(0,0,1,0,()=>plinth(8,8,metrics.猫冬城,(u,v)=>kit.foundation(218-u,-665-v)-ground(218,-664)-.31,box,dark))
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
  for(let i=0;i<2;i++)box(0,-.51-.14*i,5.19+i*.38,2.67,.74,.386,oak)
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
