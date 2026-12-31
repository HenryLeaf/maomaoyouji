// 纹理锁在木料、旧石与灰墙本身的坐标上。远处自动滤去细纹。
import * as T from 'three'
function grain(){
 let n=1949
 const random=()=>((n=n*16807%2147483647)/2147483647)
 const w=256,field=new Float32Array(w*w)
 for(let size=4;size<=w;size*=2){
  const corners=Float32Array.from({length:size*size},()=>random()-.5)
  function sample(x,y){return corners[(x%size)+(y%size)*size]}
  const ease=t=>t*t*(3-2*t)
  for(let i=0;i<w*w;i++){
   const u=(i%w)*size/w,v=Math.floor(i/w)*size/w
   const x=Math.floor(u),y=Math.floor(v),a=ease(u-x),b=ease(v-y)
   const lerp=r=>sample(x,r)*(1-a)+sample(x+1,r)*a
   field[i]+=(lerp(y)*(1-b)+lerp(y+1)*b)*Math.pow(4/size,.35)
  }
 }
 const tex=new T.DataTexture(Uint8Array.from(field,x=>Math.min(255,Math.max(0,128+124*x))),w,w,T.RedFormat)
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true
 return tex
}
const texture=grain()
export function weather(material,kind){
 material.customProgramCacheKey=()=>kind
 material.onBeforeCompile=shader=>{
  shader.uniforms.grit={value:texture}
  shader.vertexShader='varying vec3 spot; varying vec3 grainPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   spot=transformed;grainPos=transformed;
   #ifdef USE_INSTANCING
    spot=(instanceMatrix*vec4(transformed,1.)).xyz;
    grainPos*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   #endif
  `)
  shader.fragmentShader='uniform sampler2D grit; varying vec3 spot; varying vec3 grainPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 plane=vec2(grainPos.x+.66*grainPos.z,grainPos.y+.73*grainPos.z);
   float damp=texture2D(grit,plane*.69+.13*spot.xz).r;
   float dust=texture2D(grit,plane*6.28).r;
   float wood=texture2D(grit,vec2(plane.x*3.5+.036*damp,plane.y*.42)).r;
   float fade=1.-smoothstep(12.,96.,length(cameraPosition-spot));
   float age=.33*(damp-.53)+.16*(dust-.54);
   #if defined(WOOD)
    age+=.49*(wood-.5);
   #elif defined(TILE)
    age+=.38*(wood-.48);
   #elif defined(WALL)
    float timber=smoothstep(.04,.16,diffuseColor.r-diffuseColor.b)*(1.-smoothstep(.25,.58,diffuseColor.g));
    age+=timber*.34*(wood-.54)-.32*smoothstep(.65,.98,damp)*smoothstep(.27,.64,diffuseColor.g);
   #endif
   diffuseColor.rgb*=max(.35,1.+age*fade);
  `)
 }
 material.defines={...material.defines,[kind]:1}
 return material
}
