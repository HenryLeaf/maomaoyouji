import {clearing} from './snowline.js'
import {pad} from './hillside.js'
import {rests} from './船棚.js'
import * as T from 'three'
import {terraces} from './terraces.js'
import {seedFrom,markets,rise,open} from './wards.js'
const {sin,cos,abs}=Math
const oak=0x935437,old=0x483032,stone=0x706466
const fur=[0x4f3632,0xeee2d8,0xd8884b,0x747681,0x372931]
const colors=[0xaa4021,0xc69652,0x445f67,0x7a483c]

// Secondary street texture covers the western extension only, at matching
// world coordinates. The river bend keeps its fine-grain original plate.
function streetTexture(town,winter){
 const tile=document.createElement('canvas')
 tile.width=tile.height=2048
 const g=tile.getContext('2d')
 g.setTransform(2,0,0,2,2240,1024)
 g.fillStyle=winter?'#dfebf7':'#788b53';g.fillRect(-1120,-512,1024,1024)
 const r=seedFrom(14)
 for(let i=0;i<12500;i++){
  g.fillStyle=winter?'#ffffff14':i%2?'#ecd97622':'#47553037'
  g.beginPath();g.ellipse(-1120+r()*1024,-512+r()*1024,1+r()*11,1+r()*4,r()*3,0,7);g.fill()
 }
 for(const {x,z,w,d,a} of town.blocks){
  g.save();g.translate(x,z);g.rotate(-a)
  g.fillStyle='#21304a36';g.fillRect(-w*.61,-d*.67,w*1.22,d*1.34)
  g.fillStyle='#1b203b59';g.fillRect(-w*.5,-d*.52,w,d*1.04)
  g.fillStyle=winter?'#a3b4c8':'#ae8d62';g.fillRect(-w*.21,d*.42,.92,3.72)
  g.restore()
 }
 g.lineCap='round';g.lineJoin='round'
 for(const {points,w} of town.roads){
  g.beginPath()
  for(const p of points)g.lineTo(...p)
  g.lineWidth=w+1;g.strokeStyle=winter?'#607da14a':'#69584259';g.stroke()
  g.lineWidth=w;g.strokeStyle=winter?'#c4d2e1':'#c5a571';g.stroke()
 }
 const tex=new T.CanvasTexture(tile)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}

export function capital(kit,spine,distance,skiff,town,far){
 town.far=far
 const {ground,box,local,post,put,roof,only,beam,cat,lamp,bowl,ring,pine,chimneys}=kit

 const map=[streetTexture(town,true),streetTexture(town,false)]
 town.districtMap={value:map[0]}
 town.season=thawed=>town.districtMap.value=map[Number(thawed)]
 town.adjust=terraces(kit,[...town.blocks,...far.blocks],chimneys)
 town.spine=spine
 const r=seedFrom(92)
 for(let i=0;i<32400;i++){
  const x=-1190+r()*906,z=(r()-.5)*1550
  const band=sin(.033*x-.02*z)+.6*cos(.094*z+.023*x)+.44*sin(.071*x+.02*z)
  if(kit.basin.shore(x,z)<4||band<-.11||open(x,z)||distance(x,z)<31||town.near(x,z,1.64)||town.way(x,z,2.24))continue
  if(x> -525&&abs(z-22)<38&&x< -334)continue
  const h=4+r()*9+band*2
  if(!clearing(x,z))pine(x,z,h,false,ground)
 }
 // On a spine the exposed side has a stone back. The carried roof
 // continues beyond the winter stalls, leaving a dry route in summer.
 for(const [i,[x,z]] of markets.entries()){
  const extent=[5,4,3,5][i]
  for(let j=0;j<extent;j++){
   const u=x+(j-(extent-1)*.5)*7.01,v=z-5
   const y=ground(u,v)+.25
   local(u,y,v,0,()=>{
    pad(kit,u,v,0,y,6.94,6.1,stone)
    for(let p=-6;p<=6;p++)box(p*.533,-.058,0,.523,.116,6.16,p%4?oak:0xb67546)
    box(0,1.35,-2.74,6.89,2.72,.27,i===2?stone:old)
    for(let b=-2;b<=2;b++){
     box(b*1.31,1.49,-2.57,1.14,1.74,.15,oak)
     put(b===1||b===-2?'lit':'evening',b*1.31,1.48,-2.47,.95,1.43,.04,0xffbd62)
     for(let k=-1;k<=1;k++)box(b*1.31,1.49+k*.39,-2.43,1.05,.064,.058,old)
     box(b*1.31,1.49,-2.41,.058,1.47,.06,old)
    }
    for(const s of [-1,1]){
     for(const a of [-1,1])post(a*3.2,0,s*2.62,.142,2.92,old)
     beam([s*3.2,1.84,2.62],[s*2.25,2.68,2.62],.144,oak)
    }
    box(0,2.66,2.62,7.02,.225,.24,old)
    roof(6.96,7.46,2.76,2.38,.24,false)
    if((i+j)%2===0)lamp(2.68,2.13,2.64,.225)
    if(i===0&&j===2){
     cat(-1.01,0,2.26,-.74,fur[2],'sleep')
     cat(.02,0,2.5,-1.24,fur[4],'loaf',.73)
     bowl(-.25,.008,1.62,.173,0x3a6972)
    }else{
     only('market',()=>{
      box(.15,.326,-.51,4.92,.14,1.25,oak)
      for(const a of [-2,2])box(a,.165,-.51,.21,.33,1.13,old)
      for(let k=-3;k<=3;k++)bowl(k*.591,.404,-.36,.217,colors[(k+4+i+j)%4])
      for(let k=-3;k<=3;k++)box(k*.62,2.28,2.65,.602,.68+.16*sin(k*13),.045,colors[(i+j)%4],0,.07)
      cat(1.22,0,-1.69,.27,fur[(j+i)%5],'sit')
     })
     if(j%3===0)cat(-1.7,.01,1.42,2.77,fur[(i+j+2)%5],'sit')
    }
   })
  }
  // The tall end houses have successive shallower lofts and an external
  // chimney kept on the high side. They give each market a recognisable end.
  const a=x+(i%2?-12:12),b=z+8,y=ground(a,b)
  local(a,y,b,0,()=>{
   const floors=[4,2,3,3][i]
   pad(kit,a,b,0,y,10,8,stone)
   box(0,.16,0,10,.32,8,stone)
   for(let k=0;k<floors;k++){
    const w=10-k*1.12,d=7.9-k*.83,h=.32+k*2.83
    box(0,h+1.32,0,w,2.64,d,k%2?0xb18055:old)
    for(const s of [-1,1]){
     for(let j=-2;j<=2;j++){
      box(j*w*.184,h+1.34,s*d*.5,w*.16,1.61,.14,oak)
      put(j%2?'lit':'evening',j*w*.184,h+1.34,s*(d*.5+.078),w*.135,1.37,.052,0xffb554)
      box(j*w*.184,h+1.34,s*(d*.5+.137),.067,1.42,.065,old)
     }
     box(0,h+.32,s*d*.5,w+.33,.18,.46,oak)
    }
    roof(w+1.36,d+1.2,h+2.52,k===floors-1?3.09:1.93,.25,false)
   }
   post(-3.1,0,-1.3,.419,3.23*floors+1.6,stone)
   chimneys.push(kit.world(-3.1,3.23*floors+1.6,-1.3))
  })
 }
 // Four haul-outs share the same keel and the same cradles as the bend.
 // For each shed the rack and its skid rails point along the bank normal.
 for(const [index,h] of town.docks.entries()){
  for(let j=-1;j<=1;j++){
   const x=h.x+h.c*j*10,z=h.z-h.s*j*10,y=ground(x,z)+.31
   local(x,y,z,h.a,()=>{
    pad(kit,x,z,h.a,y,8.9,9.07,stone)
    for(const s of [-1,1]){
     for(const b of [-4,0,4])post(s*4.14,0,b,.181,3.41,old)
     for(const b of [-1.7,1.7])box(s*1.9,.25,b,2.38,.5,.34,oak)
     only('snow',()=>skiff(s*1.9,.45,0,0))
     for(const off of [-.68,.68]){
      const u=s*1.9+off
      beam([u,.24,4],[u,-y-.3,15],.181,old)
     }
    }
    box(0,1.62,-4.45,8.46,3.24,.28,oak)
    for(let k=-4;k<=4;k++)box(k,1.62,-4.29,.11,3.24,.15,old)
    for(const s of [-1,1])beam([s*4.14,2.127,4],[s*2.94,3.33,4],.164,oak)
    roof(9.44,10.4,3.37,3.16,.26,false)
    for(let p=-10;p<=10;p++)box(0,.066,p*.415,1.42,.132,.394,p%4?oak:old)
    if(!j){
     if(index===1){
      for(const [tag,[u,v,w,yaw,pose]] of Object.entries(rests))only(tag,()=>cat(u,v,w,yaw,fur[index],pose))
     }else cat(-.15,.132,2.49,.4,fur[index],'sit')
     for(let k=0;k<6;k++)ring(.39,.167+k*.065,-2.6,.28,0xc39a60)
    }
   })
  }
 }
 const [a,b]=rise
 for(let i=-7;i<=7;i++){
  if(abs(i)<3)continue
  const x=a-4-.37*i*i*.13,z=b+i*1.43,y=ground(x,z)
  post(x,y-.3,z,.117,1.32,old)
  if(abs(i)>3){
   const j=i-Math.sign(i),u=a-4-.37*j*j*.13,v=b+j*1.43
   beam([x,y+.81,z],[u,ground(u,v)+.81,v],.11,oak)
  }
 }
 cat(a-3.8,ground(a-3.8,b-3),b-3,-1.67,0xb85933,'sit')
 for(const [x,z,f] of [[-607,192,2],[-608,192,4],[-600,189,0],[-827,-346,1]]){
  cat(x,ground(x,z),z,r()*3,fur[f],'sleep')
 }
 return town
}
