import {metrics,body} from '../共同营造/世界.js'
import {plinth} from './hillside.js'
import {entrySteps} from '../共同营造/坡基.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// One set of coloured vertices per prototype, shared across neighbourhoods.
// Only the closest cluster needs individual mullions, shutters and braces.
const timber=0x482c28,oak=0x99583b,stone=0x716364
const cache=new Map()
// Distant walls, roof, chimney and a pair of lit openings can share
// one depth pass. Omit all hidden faces, e.g. the bottom of the footings.
function silhouette(n,style,wall,rise,base){
 const pos=[],rgb=[],tag=[],ids=[],d=2.22,a=2.97,h=n*2.31
 function face(color,k,...p){
  const q=pos.length/3,c=new T.Color(color)
  for(const v of p){pos.push(...v);rgb.push(c.r,c.g,c.b);tag.push(k)}
  ids.push(q,q+1,q+2)
  if(p.length===4)ids.push(q,q+2,q+3)
 }
 for(const s of [-1,1]){
  const front=(x,y,z)=>[s*x,y,s*z],side=(x,y,z)=>[s*z,y,-s*x]
  for(const [f,w,l] of [[front,a,d],[side,d,a]]){
   face(wall,0,f(-w,0,l),f(w,0,l),f(w,h,l),f(-w,h,l))
   for(const x of [-1.14,1.14])
    face(0xffd99e,2,f(x-.53,h-1.54,l+.08),f(x+.53,h-1.54,l+.08),f(x+.53,h-.72,l+.08),f(x-.53,h-.72,l+.08))
  }
  face(wall,0,side(-d,h,a),side(d,h,a),side(0,h+rise*.8,a))
  face(0x41404a,1,front(-3.5,h-.2*rise+.13,2.8),front(3.5,h-.2*rise+.13,2.8),front(3.5,h+.8*rise+.13,0),front(-3.5,h+.8*rise+.13,0))
  for(const j of [front,side]){
   const g=(x,y)=>{const v=j(x,y,.26);return [v[0]+base,y,v[2]-.58]}
   face(0x735548,0,g(-.26,h),g(.26,h),g(.26,h+rise+.52),g(-.26,h+rise+.52))
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('surface',new T.Float32BufferAttribute(tag,1))
 g.setIndex(ids);g.computeVertexNormals()
 return g
}
function shell(n,style,close){
 const key=[n,style,close].join('/')
 if(cache.has(key))return cache.get(key)
 const parts=[],height=n*2.31,depth=5.6,width=7
 const porch=style===2,side=style===3
 const rise=side?2.92:style===1?2.57:2.18
 const wall=[0x93563d,0x71544a,0x854633,0xb99271][style]
 if(!close){
  const g=silhouette(n,style,wall,rise,style%2?1.99:-1.73)
  cache.set(key,g)
  return g
 }
 const brick=style===1?0x8a7d71:stone
 // Codes 1 and 2 identify the snowy roof and light coming through paper.
 function add(g,c,code=0){
  const tone=new T.Color(c),colors=[],codes=[]
  for(let i=0;i<g.attributes.position.count;i++){
   colors.push(tone.r,tone.g,tone.b);codes.push(code)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('surface',new T.Float32BufferAttribute(codes,1))
  parts.push(g)
 }
 function box(x,y,z,w,h,d,c,tag=0,a=0,b=0){
  add(new T.BoxGeometry(w,h,d).rotateX(a).rotateZ(b).translate(x,y,z),c,tag)
 }
 const b=porch?.88:0
 // Each parcel now supplies its own foundations.
 box(0,height*.5,-b*.5,5.94,height,4.44-b,wall)
 const gable=new T.Shape()
 gable.moveTo(-2.24,0);gable.lineTo(2.24,0);gable.lineTo(0,rise*.8);gable.closePath()
 const g=new T.ExtrudeGeometry(gable,{depth:5.96,bevelEnabled:false}).translate(0,height,-2.98).rotateY(Math.PI/2)
 add(g,side?0x744839:wall)
 const pitch=Math.atan2(rise,depth*.5),span=Math.hypot(rise,depth*.5)
 for(const s of [-1,1]){
  const y=height+rise*.3
  box(0,y,s*1.4,width,.26,span+.12,0x41404a,1,s*pitch)
  box(0,y-.178,s*1.4,width,.128,span,0x392833,0,s*pitch)
  for(const end of [-1,1])box(3.13*end,y-.16,s*1.4,.116,.16,span,timber,0,s*pitch)
 }
 const chimneyX=style%2?1.99:-1.73
 box(chimneyX,height+rise*.5,-.58,.53,rise+1,.57,0x735548)
 box(chimneyX,height+rise+.51,-.58,.66,.13,.69,timber)
 box(0,height+rise*.8+.12,0,7,.15,.24,0x392d31,1)
 for(const sx of [-1,1]){
  for(const sz of [-1,1])box(2.91*sx,height*.5,sz*2.21,.18,height,.18,timber)
  box(sx*3,height+rise*.39,0,.09,rise*.76,.127,timber)
  for(const j of [-1,1])box(sx*3,height+rise*.176,j*1.05,.107,.126,2.35,timber,0,j*pitch)
 }
 for(let j=0;j<n;j++){
  const y=j*2.31
  for(const s of [-1,1]){
   const z=s*2.22-(s===1?b:0)
   box(0,y+.03,s*2.254,6.12,.175,.14,timber)
   box(0,y+.03+2.18,s*2.254,6.12,.15,.14,timber)
   for(const t of [-1,1])box(t*2.986,y+.03,0,.13,.18,4.56,timber)
   if(porch&&s===1){
    box(0,y,1.84,5.88,.16,1.18,oak)
    for(const u of [-2.81,0,2.81])box(u,y+1.1,2.22,.137,2.2,.137,timber)
    if(j)box(0,y+.63,2.24,5.9,.117,.132,timber)
   }
   for(const t of [-1,1]){
    if(!j&&s===1&&t<0){
     // The entrance is placed per lot, independent of shell stretching.
     continue
    }
    const a=t*1.365,w=style===1?.88:1.61
    box(a,y+1.17,z+s*.049,w+.17,1.26,.14,timber)
    box(a,y+1.17,z+s*.129,w,1.06,.04,0xffdfa3,2)
    box(a,y+1.17,z+s*.16,.074,1.07,.05,timber)
    box(a,y+1.29,z+s*.17,w,.068,.055,timber)
    box(a,y+.56,z+s*.146,w+.29,.115,.38,oak)
   }
   for(const l of [-1,1]){
    box(s*3,y+1.18,l*.92,.135,1.2,1.01,timber)
    box(s*3.075,y+1.18,l*.92,.05,1.02,.869,0xffdea7,2)
    box(s*3.11,y+1.21,l*.92,.049,.079,.91,oak)
    box(s*3.09,y+.56,l*.92,.24,.114,1.13,oak)
   }
  }
 }
 const model=mergeGeometries(parts.map(p=>p.index?p.toNonIndexed():p))
 cache.set(key,model)
 return model
}

export function terraces({scene,daylight,thaw,world,local,ground,foundation,box,detail},blocks,chimneys){
 const mat=new T.MeshLambertMaterial({vertexColors:true})
 mat.onBeforeCompile=s=>{
  daylight(s)
  s.uniforms.melt=thaw
  s.vertexShader='attribute float surface;varying vec3 grain;\n'+s.vertexShader.replace(
   '#include <color_vertex>', 'grain=vec3(surface,instanceColor.g,instanceColor.b);vColor=color*instanceColor.r;')
  s.fragmentShader='varying vec3 grain;uniform float melt;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    if(grain.x>.5 && grain.x<1.5){
     diffuseColor.rgb=mix(vec3(.80,.869,.954)*(.83+.18*grain.z),diffuseColor.rgb*(.71+grain.z*1.18),melt);
    }
    if(grain.x>1.5)diffuseColor.rgb*=vec3(.24,.33,.49);`)
   .replace('// surface response',`
    if(grain.x>1.5){
     float on=1.-step(tide<.5?.13:tide<1.5?.62:.20,grain.y);
     outgoingLight+=vec3(1.,.353,.083)*on*(.27+.6*min(tide,1.))*(.6+.56*grain.z);
    }`)
 }
 const tiles=new Map()
 for(const h of blocks){
  const style=h.type==='porch'&&h.c>0?2:h.type==='shutter'||h.type==='stone'?1:
   h.type==='loft'?3:h.type==='quay'?0:h.variant%4
  const id=[Math.floor(h.x/102),Math.floor(h.z/102),h.levels,style].join('/')
  if(!tiles.has(id))tiles.set(id,[])
  const sy=.946+h.tone*.133
  h.wall=2.31*h.levels*sy
  h.rise=(style===3?2.92:style===1?2.57:2.18)*sy
  local(h.x,h.floor,h.z,h.a,()=>plinth(h.w*6.07/7,h.d*4.58/5.6,metrics.猫冬城,
   (u,v)=>foundation(h.x+u*h.c+v*h.s,h.z-u*h.s+v*h.c)-h.floor,box))
  // Threshold and the last submerged riser share the actual slope.
  const dx=-1.36*h.w/7,dz=h.d*.405
  const x=h.x+dx*h.c+dz*h.s,z=h.z-dx*h.s+dz*h.c
  local(x,h.floor,z,h.a,()=>detail(()=>{
   const land=(v,u=0)=>ground(x+v*h.s+u*h.c,z+v*h.c-u*h.s)-h.floor
   const w=body.door.w2/metrics.猫冬城,hDoor=body.door.h2/metrics.猫冬城
   const offset=((style===2?1.34:2.22)/5.6-.405)*h.d
   box(0,hDoor/2,offset+.024,w+.16,hDoor+.16,.114,timber)
   box(0,hDoor/2,offset+.094,w,hDoor,.072,oak)
   box(0,.3,offset+.144,.26,.60,.036,0x362631)
   box(0,.29,offset+.17,.24,.58,.035,0x67403a)
   entrySteps(metrics.猫冬城,land,1.22,box)
  }))
  const m=new T.Matrix4().makeRotationY(h.a).scale(new T.Vector3(h.w/7,sy,h.d/5.6)).setPosition(h.x,h.floor,h.z)
  if(h.lit<.061){
   const p=new T.Vector3(style%2?1.99:-1.73,(h.wall+h.rise)/sy+.5,-.58).applyMatrix4(m)
   chimneys.push(world(p.x,p.y,p.z))
  }
  tiles.get(id).push({m,h})
 }
 const sections=[]
 for(const [id,rows] of tiles){
  const [x,z,n,style]=id.split('/').map(Number)
  const far=new T.InstancedMesh(shell(n,style,false),mat,rows.length)
  rows.forEach(({h,m},i)=>{
   far.setMatrixAt(i,m)
   far.setColorAt(i,new T.Color(.62+.76*h.tone,h.lit,h.variant*.17))
  })
  far.computeBoundingSphere()
  far.receiveShadow=far.castShadow=true
  const near=new T.InstancedMesh(shell(n,style,true),mat,rows.length)
  near.instanceMatrix=far.instanceMatrix;near.instanceColor=far.instanceColor
  near.boundingSphere=far.boundingSphere;near.castShadow=near.receiveShadow=true
  scene.add(far,near)
  sections.push({x:(x+.5)*102,z:(z+.5)*102,far,near})
 }
 return eye=>{
  for(const s of sections){
   const d=Math.hypot(s.x-eye.x,s.z-eye.z,eye.y-33)
   s.near.visible=d<(s.near.visible?128:115)
   s.far.visible=!s.near.visible
   s.far.castShadow=d<480||eye.y>250
  }
 }
}
