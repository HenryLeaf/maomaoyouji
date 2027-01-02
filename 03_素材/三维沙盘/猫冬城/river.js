import {body,metrics} from '../共同营造/世界.js'
import * as T from 'three'
// A single hull travels down the river. Distances are measured along the
// town drawing in SVG units. The stations represent three different times.
export const crossings=[
 {name:'南岸',t:650,eye:[-102.63,3.23,84.83],aim:[-103.9,-.56,118]},
 {name:'东头',t:1360,eye:[127,53.6,43],aim:[210,23.4,14]},
 {name:'北岸',t:2235,eye:[-126.24,4.962,-54.29],aim:[-129.1,-.23,-91]}
]
export const seasons=['长冬','春深','盛夏','开江','初雪']
export const lights=['晴昼','斜阳','月夜','余晖']
export const afloat=s=>s===1||s===2
export const isBoatView=i=>i>=28&&i<=30
// Preserve an open-water season across the three stations. Enter the
// shelter before spring launch to see both kittens on the same boat.
export function arrivalSeason(i,current,suggested){
 if(suggested===4)return 4
 if(current===4)current=0
 if(i===26||i===27)return afloat(current)?0:current
 if((isBoatView(i)||i===32||i===33)&&afloat(current))return current
 return suggested??current
}
export function passage(sample,i){
 const t=crossings[i].t
 const [x,z]=sample(t),[a,b]=sample(t-1),[u,v]=sample(t+1)
 return {x,z,yaw:Math.atan2(u-a,v-b)}
}

// A broken cover of irregular ice pans. Distance to the next closest site
// gives a thin dark seam. Shoreward ice is still fast in places.
export * from '../共同营造/资产库/冰面.mjs'
export function hull(){
 const p=[],colors=[],indices=[]
 const m=36,beam=body.ferry.width/(2*metrics.猫冬城)-.026
 for(let j=0;j<=m;j++){
  const t=2*j/m-1,z=t*3.42,q=t*t,width=beam-(beam-.074)*q
  const keel=.25*q,sheer=.66+.39*q
  const starboard=[
   [0,keel],[width*.63,keel],[width*.839,keel+.24],[width*.94,sheer-.25],
   [width,sheer],[width+.026,sheer+.069],[width-.069,sheer+.068],
   [width-.072,sheer-.01],[width*.83,sheer-.29],[width*.59,keel+.15],[0,keel+.15]
  ]
  const form=starboard.concat(starboard.slice(1,-1).reverse().map(([x,y])=>[-x,y]))
  const palette=[0x594038,0x623927,0x853e26,0x713a29,0xa7693b,0xb37845,0x835433,0x573528,0x76462f,0x8a5b3e]
  for(let i=0;i<20;i++){
   const [x,y]=form[i]
   p.push(x,y,z)
   colors.push(...new T.Color(palette[i<10?i:19-i]).toArray())
   if(j){
    const a=20*j+i,b=20*j+(i+1)%20
    indices.push(a-20,b-20,a,a,b-20,b)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices);g.computeVertexNormals()
 return g
}

// Reproject the real opposite bank onto y=0. A separate camera uses an
// oblique clip plane at water level. Only a settled view near the bank pays
// for the low resolution second pass. It never changes the main shadow map.
import {makeRiver} from '../共同营造/资产库/水面镜像.mjs'
export const {mirrorRiver}=makeRiver(T)
