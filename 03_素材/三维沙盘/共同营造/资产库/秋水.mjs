import {winterSky} from './雪夜与月色.mjs'
import {rain} from './rain.mjs'
export function autumn(T,scene,p,clock,soft){
 const direction={value:new T.Vector3()},wet={value:0},mode={value:0}
 const sky=winterSky(T,direction,{value:0})
 const dome=new T.Mesh(new T.SphereGeometry(175,36,18),sky)
 dome.frustumCulled=false
 const water=new T.MeshStandardMaterial({color:0x608582,roughness:.36})
 water.onBeforeCompile=s=>{
  s.uniforms.age=clock
  s.vertexShader='varying vec3 riverPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nriverPoint=position;')
  s.fragmentShader='varying vec3 riverPoint; uniform float age;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   vec2 p=riverPoint.xz;
   float ripples=sin(17.*p.x+age+sin(p.y*4.))+sin(p.x*25.-age*1.4+sin(p.y*9.));
   float light=pow(max(0.,ripples*.5),9.);
   diffuseColor.rgb*=1.+.084*ripples;
   diffuseColor.rgb+=light*vec3(.31,.27,.17);`)
 }
 const river=new T.Mesh(new T.PlaneGeometry(300,300).rotateX(-Math.PI/2),water)
 river.receiveShadow=true
 const storm=new T.Group()
 if(!soft){
  scene.add(dome,river,storm)
  rain(T,storm,{clock,wet,mode},{bounds:[-26,42,-44,44],density:2,layer:0,
   cover:p.houses.map(h=>[h.x-h.d/2-.6,h.x+h.d/2+.6,-h.z-h.w/2-.2,-h.z+h.w/2+.2,h.floor+h.storey+h.pitch*h.d/2]),
   drops:[],floor:(n,x)=>Math.max(0,p.height(x,-n))})
 }
 const sun=new T.DirectionalLight(),air=new T.HemisphereLight(0xfff4da,0xa49880)
 scene.add(sun,air)
 sun.castShadow=true;sun.shadow.mapSize.set(1536,1536)
 Object.assign(sun.shadow.camera,{left:-33,right:33,bottom:-33,top:33,near:.1,far:175})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.012
 return (i,rainy)=>{
  const night=i===3
  direction.value.set(...[[1,.17,-.34],[.3,1,.4],[1,.13,.35],[1,.19,-.23]][i]).normalize()
  sun.position.copy(direction.value).multiplyScalar(85)
  sky.uniforms.mode.value=mode.value=[0,0,1,2][i]
  wet.value=Number(rainy);storm.visible=rainy;dome.visible=!rainy
  scene.userData.overcast=rainy
  scene.background=new T.Color(night?0x384f76:rainy?0xaebfc3:[0xffebce,0xd3e5e9,0xfdb784][i])
  scene.fog=new T.FogExp2(scene.background,rainy?.018:i===0?.016:.012)
  sun.intensity=rainy?.27:night?.62:i===1?2.45:2.04
  sun.color.set([0xffd198,0xfff6e7,0xffac61,0xb7d1ff][i])
  air.intensity=night?.47:1.51
  air.color.set(night?0x90b3ff:0xfff7ea)
  water.color.set([0x89aba9,0x558787,0xab8470,0x345581][i])
 }
}
