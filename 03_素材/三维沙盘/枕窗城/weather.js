import * as T from 'three'
// 从花狸渡的离线积云与水面出发，改为按天候资产取色，加入山城的局地雨和雨影。
import {random,ground} from './land.js'
import {shelters} from './craft.js'
import skies from './资产/天候.json'
const {PI,sin,cos,abs,max,min}=Math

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
 const params={wet:{value:0},time:{value:0},cloud:{value:texture}}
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
 const water=new T.Mesh(new T.PlaneGeometry(12400,12400).rotateX(-PI/2),sea)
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
    s.uniforms.time=params.time;s.uniforms.wet=params.wet
    s.vertexShader='varying float passing;varying vec2 groundUV;uniform float time;\n'+s.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     vec2 ground=(vec4(mvPosition.xyz,0.)*viewMatrix).xz+cameraPosition.xz;
     groundUV=ground;
     float u=ground.x*.103-time*.136;
     float v=ground.y*.116-time*.056;
     passing=smoothstep(.39,1.13,sin(u+.45*sin(v*1.73))+cos(v-.3*sin(u*2.2))+.2*sin(3.*u+v));
    `)
    s.fragmentShader='uniform float wet; varying float passing;varying vec2 groundUV;uniform float time;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     float skyWet=wet*max(0.,(vec4(normal,0.)*viewMatrix).y)*smoothstep(1.,1.6,length(groundUV));
     outgoingLight=mix(outgoingLight,outgoingLight*vec3(.68,.78,.88)+vec3(.04,.062,.08)*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.),skyWet);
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
 let climate=skies[1]
 const drops=new Float32Array(6*1150),geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(drops,3))
 const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xe0f6ff,opacity:.33,transparent:true,depthWrite:false}))
 rain.frustumCulled=false;scene.add(rain)
 const weatherAt=x=>climate.id==='break'&&x>0?0:climate.rain
 function shower(t){
  rain.visible=weatherAt(camera.position.x)>0
  if(!rain.visible)return
  const count=Math.round(weatherAt(camera.position.x)*1150),rng=random(432)
  for(let i=0;i<count;i++){
   const x=Math.floor(camera.position.x)+rng()*14-7,z=Math.floor(camera.position.z)+rng()*14-7
   const y=Math.floor(camera.position.y)+((rng()*11-t*6%11+11)%11)-4
   const covered=shelters.some(([a,b,w,d,h])=>y<h&&abs(x-a)<w&&abs(z-b)<d)
   const j=i*6
   drops[j]=x;drops[j+1]=y;drops[j+2]=z
   drops[j+3]=x;drops[j+4]=covered?y:y+.13;drops[j+5]=z
  }
  geo.setDrawRange(0,2*count);geo.attributes.position.needsUpdate=true
 }
 const dir=new T.Vector3(),last=new T.Vector3(999,999,999)
 function clock(hour){
  climate=skies[hour];params.wet.value=climate.wet;const p=climate.colors;night.visible=hour===3;scene.userData.overcast=climate.rain>.7
  ;['topSky','lowSky','cloudColor','shine','deep'].forEach((k,i)=>params[k].value.set(p[i]))
  scene.background.set(p[1]);scene.fog.color.copy(scene.background)
  sun.color.set(p[5]);air.color.set(p[6]);sun.intensity=climate.direct;air.intensity=climate.sky
  air.groundColor.set(hour===3?0x777399:0xe8c998)
  dir.set(...climate.sun)
  last.x=999
 }
 function update(t){
  shower(t);params.time.value=t*climate.drift;night.position.copy(camera.position)
  sky.scale.setScalar(Math.min(13,Math.max(1,camera.position.y/160)));night.scale.copy(sky.scale)
  scene.fog.density=climate.fog/(1+max(0,camera.position.y-12)*.022)
  sky.position.copy(camera.position)
  if(soft){
   sun.position.copy(dir)
   scene.userData.shadowDirection=dir
   scene.userData.skyMap.phase=t*.00056
   return
  }
  const overhead=camera.position.y>148
  sun.castShadow=!overhead
  if(overhead){sun.target.position.set(0,0,0);sun.position.copy(dir);last.x=Infinity;return}
  const reach=min(135,max(14,camera.position.y*1.75))
  const at=camera.getWorldDirection(new T.Vector3()).multiplyScalar(min(reach*.55,32)).add(camera.position)
  at.y=max(0,ground(at.x,at.z))
  if(last.distanceTo(at)>reach*.24||abs(sun.shadow.camera.right-reach)>reach*.29){
   last.copy(at);sun.position.copy(at).add(dir);sun.target.position.copy(at)
   Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,near:.1,far:280})
   sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true
  }
 }
 function after(){
  if(!soft||!rain.visible)return
  const canvas=renderer.domElement,g=canvas.getContext('2d'),p=new T.Vector3()
  g.save();g.strokeStyle='rgba(229,247,255,.55)';g.lineWidth=1;g.beginPath()
  for(let i=0;i<geo.drawRange.count*3;i+=6){
   if(drops[i+1]===drops[i+4])continue
   p.fromArray(drops,i).project(camera)
   if(p.z<0||p.z>1||abs(p.x)>1||abs(p.y)>1)continue
   const u=(p.x+1)*canvas.width/2,v=(1-p.y)*canvas.height/2
   g.moveTo(u,v);g.lineTo(u-.5,v+6)
  }
  g.stroke();g.restore()
 }
 return {clock,update,shadows,weatherAt,after}
}
