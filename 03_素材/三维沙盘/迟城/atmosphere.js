import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {V,scene,C,lamp} from './parts.js'
import {grassMaterial} from './land.js'
// 天光与层云沿用猫冬城的天空程序，调为江南水汽的色调。
const skyShader=new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{direction:{value:new V()},mode:{value:0}},
 vertexShader:`varying vec3 d;
 void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:`varying vec3 d;uniform vec3 direction;uniform float mode;
 float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float clouds(vec2 p){float a=0.,w=.53;for(int i=0;i<6;i++){a+=noise(p)*w;w*=.49;p=mat2(1.6,-1.2,1.2,1.6)*p+7.9;}return a;}
 void main(){
 vec3 v=normalize(d);float t=max(0.,v.y),r=length(v-direction);
 vec2 p=3.*v.xz/(t+.18);
 float s=clouds(p),edge=clouds(p+direction.xz*.09)-s;
 float amount=smoothstep(.395,.65,s)*smoothstep(.05,.28,t);
 vec3 c=mix(vec3(1.,.927,.793),vec3(.201,.464,.639),smoothstep(-.12,.62,t));
 vec3 bank=mix(vec3(.388,.485,.625),vec3(1.,.974,.905),smoothstep(-.108,.047,edge));
 if(mode>0.5){c=mix(vec3(1.,.649,.395),vec3(.113,.193,.373),smoothstep(.015,.43,t));
 bank*=vec3(1.,.78,.69);}
 c=mix(c,bank,amount);
 c+=vec3(1.,.75,.34)*(.69*exp(-r*5.)+1.1*exp(-r*30.)+.69*(1.-smoothstep(.02,.021,r)));
 if(mode>2.5){
 c=mix(vec3(.99,.886,.736),vec3(.49,.651,.73),smoothstep(.0,.44,t));
 c=mix(c,vec3(.965,.916,.852),amount*.63);
 c+=vec3(1.,.752,.398)*(.49*exp(-r*6.)+.94*(1.-smoothstep(.022,.023,r)));
 }else if(mode>1.5){
 c=mix(vec3(.219,.335,.517),vec3(.016,.031,.105),smoothstep(.01,.77,t));
 c+=.098*amount+smoothstep(.9982,1.,hash(floor(v.xy*573.+v.z*131.)))*(1.-amount)*.72;
 c+=vec3(.61,.71,1.)*(exp(-r*12.)*.37+1.-smoothstep(.027,.029,r));}
 gl_FragColor=vec4(pow(max(c,vec3(.001)),vec3(2.2)),1.);
 #include <colorspace_fragment>
 }`
})
const dome=new T.Mesh(new T.SphereGeometry(3870,40,20),skyShader)
dome.frustumCulled=false;dome.renderOrder=4;scene.add(dome)
const fill=new T.HemisphereLight(),sun=new T.DirectionalLight()
sun.castShadow=true
sun.shadow.mapSize.setScalar(2048)
sun.shadow.camera.near=1;sun.shadow.camera.far=184
sun.shadow.radius=2.4
scene.add(fill,sun,sun.target)
const base=Reflector.ReflectorShader
const water=new Reflector(new T.PlaneGeometry(5400,5400),{
 textureWidth:640,textureHeight:384,multisample:0,clipBias:0,
 shader:{...base,
 vertexShader:'varying vec3 wp;\n'+base.vertexShader.replace('vUv =','wp=(modelMatrix*vec4(position,1.)).xyz;vUv ='),
 fragmentShader:'varying vec3 wp; uniform float hour;\n'+base.fragmentShader
 .replace(/vec4 base =[^;]+;\s*gl_FragColor =[^;]+;/,`
   vec2 p=wp.xz;
   vec3 look=normalize(cameraPosition-wp);
   float dist=length(cameraPosition-wp);
   float a=sin(29.*p.y+sin(p.x*9.+p.y*1.4)+cos(p.x*2.-p.y*1.7)*1.7);
   float b=sin(53.*p.y+sin(p.x*11.+p.y*6.)+cos(p.x*3.9-p.y*1.9)*3.1);
   float w=(a+.6*b)*.55;
   vec2 uv=vUv.xy/vUv.w+vec2(.34*sin(p.x*7.+w),w)*.0036;
   vec3 ref=texture2D(tDiffuse,uv).rgb;
   float reflection=smoothstep(32.,95.,cameraPosition.y);
   vec3 sky=hour>1.5?vec3(.035,.074,.162):hour>.5?vec3(.91,.52,.29):vec3(.55,.762,.809);
   ref=mix(ref,sky*(.94+.08*sin(p.y*.056+sin(p.x*.043))),reflection);
   float f=pow(1.-abs(look.y),3.);
   vec3 deep=hour>1.5?vec3(.009,.028,.045):hour>.5?vec3(.102,.177,.182):vec3(.077,.239,.235);
   vec3 c=mix(deep,ref,.29+.65*f)+(.014*w+.022*smoothstep(.73,.88,w))*(hour>1.5?.14:1.);
   vec3 air=hour>1.5?vec3(.038,.078,.169):hour>.5?vec3(.96,.53,.28):vec3(.83,.857,.761);
   float swell=sin(p.y*.31+sin(p.x*.052)+cos(.09*p.y))*sin(p.y*.07+.045*p.x);
   c=mix(c,mix(deep,sky,.19+.038*swell+.049*sin(p.y*.055+sin(p.x*.032)))+.012*w,reflection*.93);
   c=mix(c,air,smoothstep(96.,2460.,dist)*.76);
   gl_FragColor=vec4(c,1.);
 `)}})
water.material.uniforms.hour={value:0}
water.rotation.x=-Math.PI/2;water.position.y=0
water.renderOrder=2
scene.add(water)
const dawn={value:0}
export function lighting(t,season,focus,wide,renderer,distance){
 const [hi,low,ambient,clr,power,air,vec]=[
  [0xe5f2ff,0xb69e8d,1.76,0xffe3ac,2.08,0xdce9e9,[-.83,1.06,.48]],
  [0xe2e7ff,0xb08179,1.32,0xffbb73,2.93,0xffd5a2,[-1,.376,.29]],
  [0x91b5ff,0x998695,.86,0xb7dfff,.62,0x384f76,[-.45,.73,-.65]],
  [0xc7e0f1,0xaa997d,1.36,0xffce84,3.22,0xdfdfcf,[.86,.276,-.49]]
 ][t]
 const dir=new V(...vec).normalize()
 skyShader.uniforms.direction.value.copy(dir);skyShader.uniforms.mode.value=t
 fill.color.set(hi);fill.groundColor.set(low);fill.intensity=ambient
 sun.color.set(clr);sun.intensity=power
 const span=wide?Math.min(615,Math.max(50,distance*.68)):14
 const range=Math.max(90,span*2.2)
 sun.position.copy(focus).addScaledVector(dir,range);sun.target.position.copy(focus)
 sun.shadow.camera.far=range*2+5
 Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.000035;sun.shadow.normalBias=wide?Math.max(.037,span*.00072):.012
 lamp.emissiveIntensity=[0,.19,1.27,.085][t]
 grassMaterial.color.set([0xb5e6bd,0xfffdea,0xf4e4c6,0xcfedbc][season])
 water.material.uniforms.hour.value=t===3?0:t
 dawn.value=t===3?1:0
 scene.fog=new T.FogExp2(air,Math.min(1,76/Math.max(1,distance)) * [.0042,.0051,.0043,.0071][t])
 renderer.shadowMap.needsUpdate=true
}
// Keep the last reflection during a gesture. Recompute it once the camera settles.
const updateReflection=water.onBeforeRender
export function reflect(enabled){water.onBeforeRender=enabled?updateReflection:()=>{}}

// 猫冬城的接触暗部和细粒调色。近裁面跟着猫眼和全城镜头切换。
export function develop(renderer){
// A single depth-aware contact pass. Static views redraw on demand.
const plate=new T.WebGLRenderTarget(8,8,{samples:renderer.capabilities.maxSamples>=4?4:0,colorSpace:T.SRGBColorSpace})
plate.depthTexture=new T.DepthTexture(8,8)
const screen=new T.Scene(), lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
const grading=new T.ShaderMaterial({
 depthTest:false,depthWrite:false,
 uniforms:{dawn,unproject:{value:new T.Matrix4()},eye:{value:new V()},photo:{value:plate.texture},depths:{value:plate.depthTexture},size:{value:new T.Vector2()},near:{value:.012}},
 vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 st;uniform sampler2D photo,depths;uniform vec2 size;uniform float near, dawn;uniform mat4 unproject;uniform vec3 eye;
 float z(vec2 p){return near/max(near/4200.,1.-texture2D(depths,p).x*(1.-near/4200.));}
 float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
 void main(){
  float noise=grain(gl_FragCoord.xy),angle=noise*6.28318,depth=z(st);
  vec2 axis=vec2(cos(angle),sin(angle));
  float occ=0.;vec3 glow=vec3(0.);
  for(int i=0;i<10;i++){
   float j=(float(i)+.7)/10.;
   axis=mat2(-.737,.676,-.676,-.737)*axis;
   vec2 offset=axis*(1.+j*j*min(16.,192./depth))/size;
   float f=z(st+offset)/depth,b=z(st-offset)/depth;
   float delta=clamp(1.-min(f,b)-.002,0.,1.);
   occ+=smoothstep(.001,.022,delta)*(1.-smoothstep(.051,.24,delta))*smoothstep(.001,.021,2.-b-f);
   vec3 light=texture2D(photo,st+axis*j*j*.024).rgb;
   glow+=max(light-.58,vec3(0.));
  }
  vec3 col=texture2D(photo,st).rgb;
  col*=1.-.057*occ*(1.-smoothstep(16.,62.,depth));
  col+=glow*.026;
  if(dawn>.5&&depth<1800.){
   vec4 h=unproject*vec4(st*2.-1.,1.,1.);
   vec3 p=eye+depth*h.xyz;
   float eddy=sin(.129*p.x+.104*p.z)+.67*sin(.24*p.z-.093*p.x)+.27*sin(.27*p.x+.42*p.z);
   float low=1.-smoothstep(1.,7.4,p.y+eddy*.86);
   float veil=(1.-exp(-depth*.038))*(.142+.59*low);
   vec3 mist=mix(vec3(.603,.72,.741),vec3(.994,.828,.583),smoothstep(-.45,.65,h.x));
   col=mix(col,mist,veil);
  }
  col=pow(max(col,vec3(0.)),vec3(.461));
  col=col*1.058-.031+.009*vec3(.5,.55,1.);
  col*=1.-.24*dot(st-.5,st-.5);
  col+=.018*(noise-.5);
  gl_FragColor=vec4(col,1.);
 }`
})
screen.add(new T.Mesh(new T.PlaneGeometry(2,2),grading))
return function(camera,fast){
 if(fast||camera.isOrthographicCamera){
  renderer.render(scene,camera)
  return
 }
 const dim=grading.uniforms.size.value
 grading.uniforms.near.value=camera.near
 grading.uniforms.eye.value.copy(camera.position)
 // 从深度恢复世界坐标。雾积在低处，树梢仍能接到晨光。
 const basis=grading.uniforms.unproject.value
 basis.extractRotation(camera.matrixWorld).multiply(camera.projectionMatrixInverse)
 renderer.getDrawingBufferSize(dim)
 plate.setSize(dim.x,dim.y)
 renderer.setRenderTarget(plate)
 renderer.render(scene,camera)
 renderer.setRenderTarget(null)
 renderer.render(screen,lens)
}
}
