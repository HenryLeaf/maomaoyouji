import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {scene,world,river,winter,summer,feast,illumination,lanterns} from './model.js'
import {waters} from './map.js'
import {boatNearby} from './fleet.js'
const sun=new T.DirectionalLight(),skyLight=new T.HemisphereLight()
const vec=(...n)=>new T.Vector3(...n)
sun.castShadow=true
sun.shadow.mapSize.setScalar(2048)
sun.shadow.bias=-.000006
sun.shadow.normalBias=.045
scene.add(sun,sun.target,skyLight)
// 灯笼本身在远处也可见，只有近身的灯照亮身边的木板、衣襟和猫毛。
export const poolsOfLight=Array.from({length:3},()=>new T.PointLight(0xffac55,0,3,1.55))
scene.add(...poolsOfLight)
let lastLit=-1
export function lightLanterns(eye,time,changed){
  if(!night.value||(!changed&&time-lastLit<.08))return
  lastLit=time
  const near=[]
  if(eye.y<190){
    river.updateWorldMatrix(true,false)
    const pos=vec()
    for(const {parent,point,radius} of lanterns){
      if(!parent.visible||!parent.parent.visible)continue
      if(parent!==world&&parent!==river)parent.updateWorldMatrix(true,false)
      pos.copy(point).applyMatrix4(parent.matrixWorld)
      const d=pos.distanceToSquared(eye)
      if(d<100)near.push({p:pos.clone(),d,radius})
    }
    near.sort((a,b)=>a.d-b.d)
  }
  poolsOfLight.forEach((light,i)=>{
    if(i>=near.length){light.intensity=0;return}
    const {p,d,radius}=near[i]
    light.position.copy(p)
    light.distance=1.9+radius*10
    light.intensity=radius*13*Math.min(1,(100-d)/64)
  })
}
const uniform=value=>({value})
const altitude=uniform(0),clock=uniform(0),dir=uniform(vec()),night=uniform(0)
const sky=new T.Mesh(new T.SphereGeometry(15400,32,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{clock,dir,night,zenith:uniform(new T.Color()),horizon:uniform(new T.Color())},
  vertexShader:`
    varying vec3 pos;
    void main(){
      pos=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec3 pos;
    uniform vec3 zenith,horizon,dir;
    uniform float clock,night;
    float hash(vec2 p){return fract(sin(dot(p,vec2(41.,289.)))*43758.5453);}
    float noise(vec2 p){
      vec2 a=floor(p),b=fract(p);
      b=b*b*(3.-2.*b);
      return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
    }
    void main(){
      vec3 d=normalize(pos-cameraPosition);
      float h=max(d.y,0.);
      vec2 p=d.xz/(h+.065)*1.9;
      p.x+=clock*.004;
      float n=noise(p)*.58+noise(p*2.4)*.25+noise(p*6.)*.12+noise(p*13.)*.05;
      vec3 col=mix(horizon,zenith,pow(min(h*1.8,1.),.63));
      col=mix(col,mix(vec3(1.24,1.15,1.),vec3(.089,.128,.223),night),smoothstep(.46,.76,n)*smoothstep(.0,.15,h));
      float s=max(dot(dir,d),0.);
      col+=vec3(1.,.79,.5)*(pow(s,12.)*.65+pow(s,180.)*.79+smoothstep(.9988,.9992,s)*2.7);
      col+=step(.998,hash(floor(p*42.)))*night*.65*h;
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
}))
scene.add(sky)
const water=new Reflector(new T.PlaneGeometry(23000,23000),{textureWidth:640,textureHeight:400,multisample:0})
water.rotation.x=-Math.PI/2
const mat=water.material
Object.assign(mat.uniforms,{clock,night,dir,altitude,waterTint:uniform(new T.Color()),fogTint:uniform(new T.Color())})
mat.vertexShader=`
  uniform mat4 textureMatrix;
  varying vec4 vUv;
  varying vec3 pos;
  void main(){
    vUv=textureMatrix*vec4(position,1.);
    pos=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
mat.fragmentShader=`
  uniform sampler2D tDiffuse;
  uniform vec3 waterTint,fogTint,dir;
  uniform float clock,night,altitude;
  varying vec4 vUv;
  varying vec3 pos;
  void main(){
    vec2 p=pos.xz;
    vec3 V=normalize(cameraPosition-pos);
    float dist=distance(cameraPosition,pos);
    float t=clock*.68;
    float farWave=sin(p.y*.84+p.x*.26+t)+sin(p.y*1.47-p.x*.28-t*1.24);
    float fine=sin(p.y*4.5+p.x*.83+t*1.6)+sin(p.y*5.2-p.x*.76-t*2.);
    float footprint=max(length(dFdx(p)),length(dFdy(p)));
    float shoreWave=farWave+fine*.52*(1.-smoothstep(.08,.83,footprint));
    float wide=sin(.062*p.x+.091*p.y+t*.2)+cos(.071*p.y-.046*p.x-t*.17);
    float k=mix(shoreWave,.61*wide,smoothstep(.57,2.3,footprint));
    float jitter=sin(p.x*.78+p.y*.32+t)+sin(p.x*.36-p.y*.23-t*.61);
    jitter=mix(jitter,wide*.48,smoothstep(.8,3.2,footprint));
    vec2 uv=vUv.xy/vUv.w;
    vec2 delta=vec2(jitter*.0024,k*.005)*(.64+smoothstep(18.,140.,dist));
    vec3 refl=texture2D(tDiffuse,uv+delta).rgb;
    float fresnel=(.24+.5*pow(1.-abs(V.y),3.))*(1.-.58*smoothstep(640.,2150.,dist));
    float depth=.87+.053*sin(p.x*.009+p.y*.006+sin(p.y*.04))+.026*sin(.053*p.y)+k*.019;
    float a=-p.x-540.,b=490.+.22*p.x+96.*sin(p.x*.003);
    float front=.5*(a+b+length(vec2(a-b,510.)))+12.*sin(.039*p.x)+7.*sin(.11*p.y);
    float melt=smoothstep(-1400.,3400.,p.x);
    float blend=smoothstep(-140.-135.*melt,120.+200.*melt,p.y-front)*(1.-.86*melt);
    vec3 tint=waterTint*mix(vec3(.85,.76,1.18),vec3(.68,1.22,.82),blend);
    vec3 col=mix(tint*depth,refl,fresnel);
    col*=.65+.35*smoothstep(.0,.33,dot(refl,vec3(.4)));
    float glints=smoothstep(1.85,2.32,k+jitter*.49)*(1.-smoothstep(320.,860.,dist));
    float flash=(1.-smoothstep(350.,890.,dist))*pow(max(dot(normalize(vec3(jitter*.105,1.,k*.14)),normalize(V+dir)),0.),80.);
    col+=vec3(1.,.87,.64)*(.19*glints+flash*1.24)*(1.-smoothstep(.94,2.6,footprint))*(1.-night*.89);
    col=mix(col,fogTint,smoothstep(1400.,5150.,dist-altitude)*.94);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }`
scene.add(water)
// 静止时复用倒影。相机移动才需要新的投影矩阵。
const reflect=water.onBeforeRender
let dirty=true,lightChanged=true,refreshed=-1
water.onBeforeRender=function(...args){
  if(dirty||clock.value-refreshed>.29){
    reflect.apply(this,args)
    dirty=false
    refreshed=clock.value
  }
}
const times=[
  [0xffebc7,2.64,0xdbf5ff,0xffcaa7,1.41,0x56bcea,0xc5e6e4,0x15979a,[-.72,.86,.46]],
  [0xffb969,2.52,0xffe2c9,0xe49187,1.21,0x7184b2,0xffcd92,0x457e86,[-.92,.32,-.36]],
  [0xc4dcff,1.08,0x779fe1,0xb87d95,.9,0x061632,0x576995,0x123455,[-.64,.55,-.73]]
]
export function setLight(w,l) {
  const [sunColor,power,skyColor,ground,bounce,zenith,horizon,tint,position]=times[l]
  const y=waters[w].y
  water.position.y=river.position.y=y
  winter.visible=w===1;feast.visible=w===1&&l===2;summer.visible=w===0
  illumination(l===2,w===1)
  night.value=l===2?1:0
  for(const light of poolsOfLight)light.visible=l===2
  dir.value.set(...position).normalize()
  sky.material.uniforms.zenith.value.set(zenith)
  sky.material.uniforms.horizon.value.set(horizon)
  mat.uniforms.waterTint.value.set(tint)
  mat.uniforms.fogTint.value.set(horizon)
  scene.fog=new T.Fog(horizon,115,935)
  sun.color.set(sunColor);sun.intensity=power
  skyLight.color.set(skyColor);skyLight.groundColor.set(ground);skyLight.intensity=bounce
  dirty=lightChanged=true
}
let lastShadow=-1,hadBoat=false
export function frameLight(renderer,cam,target,time,changed) {
  clock.value=time
  altitude.value=Math.max(0,cam.position.y-150)
  scene.fog.near=335+altitude.value
  scene.fog.far=4300+altitude.value
  // 离船后相机可能静止。船驶远后的第一帧也要清掉上一张阴影和倒影。
  const nearBoat=boatNearby(cam.position)
  const bay=Math.abs(cam.position.x+611)<105&&Math.abs(cam.position.z-173)<65&&cam.position.y<64
  if(nearBoat||hadBoat||bay&&time-lastShadow>.12){
    lastShadow=time
    dirty=true
    renderer.shadowMap.needsUpdate=true
  }
  hadBoat=nearBoat
  if(!changed)return
  dirty=true
  const r=Math.min(2400,Math.max(14,target.distanceTo(cam.position)*1.04))
  if(!lightChanged && target.distanceTo(sun.target.position)<r*.18 && Math.abs(r-sun.shadow.camera.right)<r*.15)return
  lightChanged=false
  sun.target.position.copy(target)
  sun.position.copy(target).addScaledVector(dir.value,r+165)
  Object.assign(sun.shadow.camera,{near:1,far:r*2+330,left:-r,right:r,bottom:-r,top:r})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=r*.00091
  renderer.shadowMap.needsUpdate=true
}
