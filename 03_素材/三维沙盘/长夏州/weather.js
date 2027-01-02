import * as T from 'three'
import {random,height,river,shore} from './map.js'
import {PI,sin,cos,abs,max,min} from './craft.js'

// A seamless, sunlit bank of cumulus. Draw its billows only once.
function summerSky(){
 const c=document.createElement('canvas'),g=c.getContext('2d'),r=random(544)
 const W=c.width=3072,H=c.height=768
 const pixels=g.createImageData(W,H),buf=pixels.data
 const values=Float32Array.from({length:256*256},()=>r()-.5)
 function noise(x,y){
  const X=Math.floor(x),Y=Math.floor(y),i=X&255,j=(X+1)&255,a=(Y&255)*256,b=((Y+1)&255)*256
  let u=x-X,v=y-Y;u=u*u*(3-2*u);v=v*v*(3-2*v)
  return (1-v)*(values[a+i]*(1-u)+values[a+j]*u)+v*(values[b+i]*(1-u)+values[b+j]*u)
 }
 // Keep open blue between towers. Lower billows cast blue-grey folds on their neighbours.
 for(const [cx,top,width] of [[0,122,214],[363,75,120],[667,166,125],[925,63,82],[1124,125,180],[1470,182,126],[1683,94,123],[1921,52,83],[2230,153,156],[2568,92,107],[2815,186,122]]){
  for(let level=0;level<3;level++){
   const lobes=[]
   for(let j=-6;j<=6;j++){
    const q=j/6,R=width*(.18+.16*r())*(1-.32*abs(q))
    lobes.push([cx+width*q,400-top*(1-q*q)*(.70-level*.22+r()*.2),R])
   }
   const start=Math.floor(cx-width*1.5),end=Math.ceil(cx+width*1.5)
   for(let y=max(0,Math.floor(375-top-width*.4));y<388;y++)for(let x=start;x<=end;x++){
    let best=-1
    for(const [u,v,radius] of lobes){
     const dx=(x-u)/radius,dy=(y-v)/radius
     best=max(best,1-dx*dx-dy*dy)
    }
    if(best<-.68)continue
    const n=noise(x/24,y/22)*.58+noise(x/12,y/11)*.26+noise(x/6,y/6)*.13+noise(x/3,y/3)*.06
    const dist=best+n
    if(dist<0)continue
    const i=((x+W)%W+y*W)*4
    const depth=min(1,(y-155)/211)
    const shade=max(0,min(1,depth*.41+level*.13+.32*dist-.26*n-.3))
    buf[i]=255-shade*94;buf[i+1]=255-shade*63;buf[i+2]=255-shade*27;buf[i+3]=255
   }
  }
 }
 g.putImageData(pixels,0,0)
 const tex=new T.CanvasTexture(c)
 tex.wrapS=T.RepeatWrapping
 return tex
}
const palettes=[
 [0x75b7dc,0xffefc9,0xffecd4,0xa0dbe7,0x478389,0xffda99,0xd0e4fd,1.96,1.68],
 [0x1877ce,0xd6f2fa,0xffffff,0x5cd0c2,0x107e83,0xfff0ce,0xc5e6ff,2.46,1.54],
 [0x487ac0,0xffbe84,0xffcca6,0xe5a879,0x506877,0xffae60,0xe0ccfc,2.7,1.34],
 [0x071938,0x567da2,0x34456a,0x376692,0x103359,0xabcaff,0x83a7e0,.68,.57]
]
export function weather(scene,camera,renderer){
 const sun=new T.DirectionalLight(),air=new T.HemisphereLight(0xffffff,0xffdfb6)
 scene.add(air,sun,sun.target)
 scene.background=new T.Color();scene.fog=new T.FogExp2(0xc5e3ee,.0063)
 const soft=renderer.soft
 if(!soft){
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
  sun.shadow.normalBias=.009;sun.shadow.bias=-.00013
 }
 const texture=summerSky()
 if(soft){
  const c=texture.image
  scene.userData.skyMap=c.getContext('2d').getImageData(0,0,c.width,c.height)
 }
 const params={time:{value:0},cloud:{value:texture}}
 for(const k of ['topSky','lowSky','cloudColor','shine','deep'])params[k]={value:new T.Color()}
 const sky=new T.Mesh(new T.SphereGeometry(510,40,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:params,
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 dir; uniform float time;uniform sampler2D cloud;uniform vec3 topSky,lowSky,cloudColor;
  void main(){
   vec3 n=normalize(dir);float v=max(0.,n.y);
   vec4 c=texture2D(cloud,vec2(.5+atan(n.x,n.z)/6.283185+time*.00056,.5+asin(v)*.58),-12.);
   vec3 base=mix(lowSky,topSky,1.-exp(-v*4.));
   gl_FragColor=vec4(mix(base,c.rgb*c.rgb*cloudColor,c.a*smoothstep(.015,.15,v)),1.);
   #include <colorspace_fragment>
  }`
 }))
 sky.renderOrder=5
 const sea=new T.MeshPhongMaterial({shininess:55,specular:0x98adad})
 sea.onBeforeCompile=s=>{
  Object.assign(s.uniforms,params)
  s.fragmentShader='uniform float time;uniform vec3 shine,deep;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
    vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    float a=sin(p.z*17.+p.x*2.+time*2.+2.*sin(p.x*2.))+sin(p.z*8.-p.x*3.4+time*1.4)+sin(p.z*27.+p.x-time*.5+1.7*cos(5.*p.x+p.z));
    float b=sin(p.x*.27+p.z*.6+a*.13)+sin(p.z*.9-p.x*.51+time*.25);
    normal=normalize(mat3(viewMatrix)*vec3(.015*b,1.,.026*a));
    diffuseColor.rgb=mix(deep,shine,.32+.11*b+.09*a);
  `).replace('#include <opaque_fragment>',`
    float horizon=pow(1.-abs(normalize(vViewPosition).y*viewMatrix[1].y+normalize(vViewPosition).x*viewMatrix[1].x+normalize(vViewPosition).z*viewMatrix[1].z),4.);
    outgoingLight+=shine*(.65*horizon+.9*smoothstep(2.57,2.99,a));
    #include <opaque_fragment>`)
 }
 const water=new T.Mesh(new T.PlaneGeometry(650,650).rotateX(-PI/2),sea)
 water.receiveShadow=true
 if(!soft)scene.add(water,sky)
 // Broad moving shade on the dry banks. Fixed sun direction still governs cast shadows.
 const shadeMaterials=new Set()
 function shadows(){
  if(soft)return
  scene.traverse(o=>{
   const mat=o.material
   if(!mat?.isMeshLambertMaterial||shadeMaterials.has(mat))return
   shadeMaterials.add(mat)
   const beam=mat.name==='梁上水光'
   mat.customProgramCacheKey=()=>beam?'ripple':'shade'
   mat.onBeforeCompile=s=>{
    s.uniforms.time=params.time
    s.vertexShader='varying float passing;varying vec2 groundUV;uniform float time;\n'+s.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     vec2 ground=(vec4(mvPosition.xyz,0.)*viewMatrix).xz+cameraPosition.xz;
     groundUV=ground;
     float u=ground.x*.103-time*.136;
     float v=ground.y*.116-time*.056;
     passing=smoothstep(.39,1.13,sin(u+.45*sin(v*1.73))+cos(v-.3*sin(u*2.2))+.2*sin(3.*u+v));
    `)
    s.fragmentShader='varying float passing;varying vec2 groundUV;uniform float time;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     outgoingLight*=mix(vec3(1.),vec3(.47,.62,.82),passing);
     ${beam?'float p=dot(groundUV,vec2(11.,8.9));outgoingLight+=vec3(.062,.151,.106)*pow(abs(sin(p*.55+time*.82+sin(1.44*p-time*.65))),7.);':''}
     #include <opaque_fragment>
    `)
   }
  })
 }
 const stars=[]
 for(let i=0,r=random(3499);i<2700;i++){
  const a=r()*2*PI,v=r(),d=490*Math.sqrt(1-v*v)
  stars.push(d*cos(a),v*490,d*sin(a))
 }
 const night=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),
  new T.PointsMaterial({color:0xfffcef,fog:false,size:1.4,sizeAttenuation:false,opacity:.86,transparent:true,depthWrite:false}))
 if(!soft)scene.add(night)
 const dir=new T.Vector3(),last=new T.Vector3(999,999,999)
 function clock(hour){
  const p=palettes[hour];night.visible=hour===3
  ;['topSky','lowSky','cloudColor','shine','deep'].forEach((k,i)=>params[k].value.set(p[i]))
  scene.background.set(p[1]);scene.fog.color.copy(scene.background)
  sun.color.set(p[5]);air.color.set(p[6]);sun.intensity=p[7];air.intensity=p[8]
  air.groundColor.set(hour===3?0x777399:0xe8c998)
  dir.set(...[[84,41,-25],[-49,77,39],[-83,31,-16],[24,70,-40]][hour])
  last.x=999
 }
 function update(t){
  params.time.value=t;night.position.copy(camera.position)
  scene.fog.density=.0063/(1+max(0,camera.position.y-12)*.012)
  sky.position.copy(camera.position)
  if(soft){
   sun.position.copy(dir)
   scene.userData.shadowDirection=dir
   scene.userData.skyMap.phase=t*.00056
   return
  }
  const reach=min(135,max(14,camera.position.y*1.75))
  const at=camera.getWorldDirection(new T.Vector3()).multiplyScalar(min(reach*.55,32)).add(camera.position)
  at.y=0
  if(last.distanceTo(at)>reach*.24||abs(sun.shadow.camera.right-reach)>reach*.29){
   last.copy(at);sun.position.copy(at).add(dir);sun.target.position.copy(at)
   Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,near:.1,far:280})
   sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true
  }
 }
 return {clock,update,shadows}
}

export function plains(scene,soft){
 const r=random(212)
 function patch(x,z,w,d,n,m){
  const mesh=new T.PlaneGeometry(w,d,n,m).rotateX(-PI/2),pos=mesh.attributes.position,colors=[]
  for(let i=0;i<pos.count;i++){
   const X=pos.getX(i)+x,Z=pos.getZ(i)+z,Y=height(X,Z)
   pos.setXYZ(i,X,Y,Z)
   const field=sin(.18*X+.3*cos(.33*Z))+.56*sin(.3*Z)
   const sand=Y<.33||X<-71&&X>-111&&abs(Z+23)<7
   const c=new T.Color(sand?0xedd293:field>.9?0xb9cb62:field<-.85?0x66a354:0x89b956)
   if(Y<0)c.set(0x83bea1)
   if(abs(X)>112||abs(Z)>100)c.set(0x629762)
   c.multiplyScalar(.89+r()*.13)
   colors.push(c.r,c.g,c.b)
  }
  mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3));mesh.computeVertexNormals()
  const land=new T.Mesh(mesh,new T.MeshLambertMaterial({vertexColors:true,flatShading:true}))
  land.receiveShadow=true;scene.add(land)
 }
 // Split the river banks into tiles for frustum culling.
 for(let i=-5;i<5;i++)for(let j=-5;j<5;j++){
  const X=i*26+13,Z=j*21+10.5
  patch(X,Z,26,21,40,32)
 }
 for(const k of [-1,1]){
  patch(k*215,0,170,210,20,70)
  patch(0,k*202.5,600,195,72,15)
 }
 // Distant low ridges leave most of the sky open.
 for(let j=0;j<3;j++){
  const strip=[]
  for(let i=0;i<=320;i++){
   const a=PI*2*i/320,d=158+47*j,h=(9+j*9+5*sin(a*13+j)+4*cos(a*7)+2*r())*(1-.92*max(0,-cos(a-.5))**6)
   for(const y of [-4,h])strip.push(sin(a)*d,y,cos(a)*d)
  }
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(strip,3)),idx=[]
  for(let k=0;k<640;k+=2)idx.push(k,k+1,k+2,k+1,k+3,k+2)
  g.setIndex(idx);g.computeVertexNormals()
  scene.add(new T.Mesh(g,new T.MeshLambertMaterial({color:0x548787,side:T.DoubleSide})))
 }
}

// 只令身旁最近的几扇亮窗漏光。窗口和框沿同处一面墙，灯不跟随相机。
export function spill(scene,homes){
 const points=[new T.Vector3(18.22,1.53,29.12),new T.Vector3(16.56,1.11,30.03),new T.Vector3(24,1.48,-39.97)]
 for(const {x,z,yaw,d,studio,w} of homes){
  if(studio)continue
  for(const side of [-1,1])for(const a of [-1,1]){
   const u=a*w*.29,v=side*(d/2+.19)
   points.push(new T.Vector3(x+u*cos(yaw)+v*sin(yaw),1.07,z-u*sin(yaw)+v*cos(yaw)))
  }
 }
 const lights=Array.from({length:4},()=>{
  const o=new T.PointLight(0xffaa59,0,1.39,1.67);scene.add(o);return o
 })
 const last=new T.Vector3(Infinity,0,0)
 let previous
 return (p,hour)=>{
  if(hour===previous&&last.distanceToSquared(p)<.075)return
  last.copy(p);previous=hour
  if(hour===3||hour===2)points.sort((a,b)=>a.distanceToSquared(p)-b.distanceToSquared(p))
  lights.forEach((l,i)=>{
   const q=points[i]
   l.position.copy(q)
   l.intensity=(hour===3?.54:hour===2?.134:0)*min(1,max(0,4.7-q.distanceTo(p)))
  })
 }
}
