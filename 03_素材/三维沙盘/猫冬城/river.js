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
export const iceField=`
vec2 iceAt(vec2 p){
 vec2 base=floor(p),f=fract(p);
 float first=9.,second=9.,seed=0.;
 for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
  vec2 a=vec2(float(j),float(k));
  vec2 q=base+a;
  vec2 h=fract(sin(vec2(dot(q,vec2(13.7,78.91)),dot(q,vec2(36.2,18.3))))*4583.);
  vec2 d=f-a-.13-.74*h;
  float r=dot(d,d);
  if(r<first){second=first;first=r;seed=h.y;}
  else second=min(second,r);
 }
 return vec2(sqrt(second)-sqrt(first),seed);
}`

// Keep the cap rail, inner boards and outer planking on the same sheer
// curve. This also supplies a continuous silhouette when looking out from
// inside the boat, where the gaps between separate boxes used to show.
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
export function mirrorRiver(){
 const reflected=new T.PerspectiveCamera(),rt=new T.WebGLRenderTarget(512,288)
 const plane=new T.Plane(),normal=new T.Vector3(0,1,0)
 const u={image:{value:rt.texture},mirror:{value:new T.Matrix4()},wet:{value:0}}
 const forward=new T.Vector3(),up=new T.Vector3(),viewPlane=new T.Vector4()
 function refresh(renderer,scene,camera,water,enabled){
  u.wet.value=0
  if(!enabled||camera.position.y<.2||camera.position.y>53)return
  camera.updateMatrixWorld()
  if(!new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)).intersectsObject(water))return
  reflected.position.copy(camera.position);reflected.position.y*=-1
  camera.getWorldDirection(forward);forward.y*=-1
  up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1
  reflected.up.copy(up);reflected.lookAt(forward.add(reflected.position));reflected.updateMatrixWorld()
  const projection=reflected.projectionMatrix.copy(camera.projectionMatrix)
  u.mirror.value.multiplyMatrices(projection,reflected.matrixWorldInverse)
  plane.set(normal,0).applyMatrix4(reflected.matrixWorldInverse)
  viewPlane.set(...plane.normal.toArray(),plane.constant)
  const corner=new T.Vector4(Math.sign(viewPlane.x),Math.sign(viewPlane.y),1,1).applyMatrix4(camera.projectionMatrixInverse)
  const dot=viewPlane.dot(corner)
  if(dot<.0001)return
  viewPlane.multiplyScalar(2/dot)
  const row=projection.elements
  row[2]=viewPlane.x;row[6]=viewPlane.y;row[10]=1+viewPlane.z;row[14]=viewPlane.w
  reflected.projectionMatrixInverse.copy(projection).invert()
  const target=renderer.getRenderTarget(),pending=renderer.shadowMap.needsUpdate
  water.visible=false;renderer.shadowMap.needsUpdate=false
  try{
   renderer.setRenderTarget(rt);renderer.render(scene,reflected)
   u.wet.value=1
  }finally{
   renderer.setRenderTarget(target);water.visible=true;renderer.shadowMap.needsUpdate=pending
  }
 }
 return {u,refresh}
}
