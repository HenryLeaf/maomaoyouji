// Same eave section as 鱼市雨巷, in the city's unit roof coordinates.
// Small rooflets use fewer courses. Their ridge and the four hips still
// have to meet the adjacent slopes at exactly the same points.
import * as T from 'three'
import {profile} from '../../../skill/m3d/05_技术实践/可复用代码与测试/雨巷/eaves.mjs'
const {cos,sin,PI,abs,min,max}=Math
export function tiledRoof(fine=true){
 const ridge=fine?.68:.62, rise=fine?.86:1, lift=fine?.29:.32
 const courses=fine?[0,.2,.45,.71,.88,1]:[0,.51,1]
 const side=fine?[-1,-.84,-.67,-.41,0,.41,.67,.84,1]:[-1,-.62,.62,1]
 const end=fine?[-1,-.66,0,.66,1]:[-1,0,1]
 const vertices=[],bands=[]
 function triangle(a,b,c,band){
  vertices.push(...a,...b,...c)
  bands.push(band,band,band)
 }
 function strip(a,b,c,d,band,reverse){
  if(reverse){[a,b,c,d]=[b,a,d,c]}
  if(a!==b && (a[0]!==b[0]||a[2]!==b[2]))triangle(a,b,c,band)
  triangle(a,c,d,band)
 }
 for(const s of [-1,1])for(const gable of [false,true]){
  const div=gable?end:side
  const point=(u,t,dy=0)=>{
   const span=ridge+(1-ridge)*t
   const x=gable?s*span:span*u,z=gable?u*t:s*t
   const h=profile(x,z,1,1,rise,ridge,lift/rise)[2]
   return [x,h+dy,z]
  }
  const reverse=gable?s<0:s>0
  for(let i=1;i<div.length;i++){
   const l=div[i-1],r=div[i]
   for(let j=1;j<courses.length;j++){
    const a=courses[j-1],b=courses[j]
    strip(point(l,a),point(r,a),point(r,b),point(l,b),0,reverse)
   }
   // Deep timber fascia beneath a narrow line of weathered tile.
   const fascia=(a,b,tag)=>strip(point(l,1,a),point(r,1,a),point(r,1,b),point(l,1,b),tag,reverse)
   if(fine)fascia(0,-.031,1)
   fascia(fine?-.031:0,fine?-.093:-.074,2)
  }
 }
 const roof=new T.BufferGeometry()
 roof.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 roof.setAttribute('band',new T.Float32BufferAttribute(bands,1))
 roof.computeVertexNormals()
 return roof
}

// Use a separate, spatial seed. Adding an awning must never reshuffle the
// occupants, the path on the east face or the far bank.
function grain(x,y,i=0){
 const t=sin(19.283*x+77.24*y+53.623*i)*21364.825
 return t-Math.floor(t)
}
const cedar=0x593633, dark=0x39292b, cypress=0x834534, wheat=0xdfb574
// Pantile, weathered wood, textile and second-storey openings, in that order.
const wards={
 quay:   [0x324853,0x75503d,0x386a77,0xd9894d],
 fish:   [0x354456,0x6a3734,0xa44229,0xffbb64],
 dye:    [0x36455d,0x503336,0x3f7180,0xd8a56a],
 tea:    [0x2a4951,0x7c4034,0x227671,0xe2ac66],
 hill:   [0x3e4f54,0x704033,0x9e5836,0xdb9d56],
 west:   [0x485453,0x684036,0x63765c,0xe0b985],
 north:  [0x394552,0x624035,0xa16635,0xea9c4d],
 gate:   [0x2f3e50,0x833c29,0x97502d,0xeea74e],
 orchard:[0x405755,0x704732,0x93613e,0xe2b56f]
}
export function ward(x,y){
 if(y< -111)return 'quay'
 if(y>430)return 'north'
 if(x< -180)return 'west'
 if(x>178)return 'hill'
 if(y>152)return 'gate'
 if(y<0)return abs(x)<42?'gate':x<0?'dye':'orchard'
 if(y<39&&x<0&&x> -70)return 'fish'
 if(y>98&&abs(x)<84)return 'tea'
 if(x< -45)return 'west'
 return y>70?'dye':'orchard'
}

// Building extensions are placed in the frame of the shop, not relative
// to the camera. A positive face opens north, a negative one opens south.
export function roofwright({put,box,beam,post,lamp}){
 function rooflet(x,y,z,w,d,h,angle,colour,detail=false){
  put(detail?'roof':'hip',x,y,z,w,h,d,colour,angle)
  if(detail)box(x,y,z+.86*h,w*1.47,.099,.146,0x7c7971,angle)
 }
 function silk(x,y,h,r,count,colour){
  post(x,y,h-count*r*2.88,.022,count*r*2.88,dark)
  for(let j=0;j<count;j++){
   const z=h-r*(1.62+j*2.88)
   put('silkLamp',x,y,z,r,1.19*r,r,colour)
   for(const s of [-1,1])post(x,y,z+s*r*1.07,r*.58,r*.17,cedar)
  }
  post(x,y,h-count*r*2.88-r*.79,.036,r*.85,0xb57b3c)
 }
 function dress(x,y,z,w,d,h,a,kind,face=-1){
  const style=ward(x,y),[tile,wood,cloth,paper]=wards[style]
  const old=style==='west',wind=style==='quay',mountain=style==='hill'
  const s=grain(x,y),t=grain(x,y,1),q=grain(x,y,2),dir=t<.5?1:-1
  const coarse=kind==='outer', busy=kind==='shop'||kind==='house'
  const near=busy||wind||kind==='row'&&s>.63
  const c=cos(a),b=sin(a)
  const at=(u,v,e)=>[x+c*u-b*v*face,y+b*u+c*v*face,z+e]
  const part=(u,v,e,W,H,D,col)=>box(...at(u,v,e),W,H,D,col,a)
  const cap=(u,v,e,W,H,D,rot=0,detail=false)=>rooflet(...at(u,v,e),W,D,H,a+rot,tile,detail)
  const p=d*.5
  // Loft set across the ridge, recessed lantern room, or low windbreak.
  // The roofs on a single lane share pitch but divide at different points.
  const probability=wind?.11:old?.29:style==='gate'?.49:mountain?.26:.34
  const freeRoof=!(x>228&&x<283&&y>109&&y<186)&&!(y>90&&y<125&&abs(x)<20)
  if(freeRoof&&s<probability&&w>4.8){
   const cross=q<.62
   const u=(cross?.235:.089)*dir*w,v=cross?.101*d:0
   const l=(.31+.16*t)*w,r=d*(cross?.76:.61)
   const lift=(coarse?2.8:wind?1.69:2.18)+q*.71
   const top=h+lift
   part(u,v,h+lift*.48,l,lift*1.04,r,wood)
   part(u,v+ r*.5,top-.66,l*.84,.68,.053,dark)
   if(near){
    for(let j=-1;j<=1;j++){
     part(u+l*.266*j,v+r*.5+.046,top-.685,l*.217,.53,.042,j===0&&t>.6?dark:paper)
     part(u+l*.266*j,v+r*.5+.078,top-.69,.041,.58,.042,wood)
    }
    part(u,v+r*.5+.08,top-1.015,l*.94,.083,.26,cedar)
   }
   const L=l*.5+.66,D=r*.5+.78
   cap(u,v,top,cross?D:L,wind?.84:1.07+.89*q,cross?L:D,cross?PI/2:0,near)
  }
  if(coarse){
   // Secondary low roof on a long wing, broad on the market side;
   // the opposite face keeps a strip of plaster visible from uphill.
   if(h>4.3&&s<.65||style==='north'&&t<.57){
    cap(w*.14*dir,p-.46,min(h-.4,2.35+t*.63),w*(.32+.19*q),1.1+t,2.04+.5*q)
   }
   return
  }
  const distance=kind==='shop'?1.51:wind?1.36:mountain?1.03:1.21
  const first=min(h-.08,(wind?1.95:2.21)+.32*t)
  const projecting=h>3.45||wind||s>.59
  const reach=distance*(.87+.36*q)
  const centre=w*(s-.5)*.234
  if(projecting){
   const width=w*(.412+.148*t)
   // Cantilever rafters let the pedestrian pass without a new row of posts.
   cap(centre,p-.31,first,width,wind?.64:old?.85:.83+.52*s,reach+.31,0,busy)
   part(centre,p+reach*.46,first-.137,width*1.86,.17,.152,wood)
   if(near){
    const bays=width>3?5:3
    for(let j=0;j<bays;j++){
     const u=centre+width*1.66*(j/(bays-1)-.5)
     part(u,p+.4*reach,first-.18,.115,.126,reach*1.23,cedar)
     part(u,p+reach*.91,first-.18,.146,.145,.076,old?0xad9476:0xb78952)
     if(j===0||j===bays-1)beam(at(u,p,first-.68),at(u,p+reach*.71,first-.162),.105,wood)
    }
    if(wind||style==='dye'||style==='fish'||style==='north'){
     const n=wind?6:4
     const span=width*(wind?.87:.67)
     for(let k=0;k<n;k++){
      const drop=(.43+.265*grain(x,y,k+4))*(wind?.73:1)
      const u=centre+dir*(span*(k+.5)/n-width*.83)
      part(u,p+.72*reach,first-.19-drop*.5,span/n-.026,drop,.034,k===2&&t<.41?wheat:cloth)
      part(u,p+.72*reach,first-.12-drop,span/n-.026,.026,.044,wheat)
     }
    }
    if(t>.55||style==='tea'){
     const u=centre+dir*.73*width
     silk(...at(u,p+reach*.69,first-.09),.133+.043*q,s>.77?2:1,
      old||wind?0xffce7c:0xfa5433)
    }
   }
  }
  // Windows high above a narrower lower awning, or a deep upper balcony.
  if(h>4.5&&t>.26){
   const u=w*.16*dir,L=w*(.43+.15*s),e=h-1.92
   const deep=mountain||style==='tea'||style==='dye'
   const r=deep?.99:.525
   part(u,p+.16,e+.61,L,1.26,.36,wood)
   part(u,p+.374,e+.66,L*.91,.84,.07,dark)
   part(u,p+r*.44,e,L+.27,.14,r+.21,cedar)
   cap(u,p+.16,h-.38,L*.55+.19,.65+t*.38,r+.51)
   if(near){
    for(let j=-2;j<=2;j++){
     part(u+L*j*.178,p+.424,e+.68,L*.15,.673,.034,grain(x,y,16+j)<.31?dark:paper)
     part(u+L*j*.178,p+.454,e+.68,.039,.698,.05,wood)
    }
    if(deep){
     for(let j=-3;j<=3;j++)part(u+L*j*.168,p+r*.91,e+.266,.055,.47,.057,wood)
     part(u,p+r*.91,e+.509,L+.16,.072,.084,wood)
     if(style==='dye')for(let j=0;j<3;j++)
      part(u+j*.38-.4,p+r*.94+.044,e+.198,.35,.701,.046,[cloth,wheat,cypress][j])
    }
   }
  }
 }
 return {dress,rooflet,silk}
}
