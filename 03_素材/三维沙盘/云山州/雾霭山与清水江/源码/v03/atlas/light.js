import * as T from 'three'

// Noise follows the stone instead of the camera. A wet top face reflects a
// narrow strip of sky; dry patches, chipped edges and vertical faces stay dull.
export function wetStone(field,night){
 const mat=new T.MeshPhongMaterial({shininess:24,specular:0x433c34})
 mat.onBeforeCompile=s=>{
  s.uniforms.speckle={value:field}
  s.uniforms.dusk=night
  s.vertexShader='varying vec3 blockPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   blockPos=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
  `)
  s.fragmentShader='varying vec3 blockPos; uniform sampler2D speckle;uniform float dusk;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 p=blockPos.xz+blockPos.y*vec2(.41,.88);
   float a=texture2D(speckle,p*.015).r;
   float b=texture2D(speckle,p*.067).r;
   float c=texture2D(speckle,p*.7).r;
   vec3 v=normalize(cameraPosition-blockPos);
   float sky=exp(-9.*abs(v.x+.17*(b-.5)));
   float water=smoothstep(.33,.72,a*.61+b*.31+c*.12);
   float upward=abs(normalize(cross(dFdx(blockPos),dFdy(blockPos))).y);
   outgoingLight*=.36+.32*a+.28*b+.28*c;
   outgoingLight+=mix(vec3(.79,.72,.63),vec3(.16,.23,.31),dusk)
    *water*(.056+sky*.57)*upward*upward;
   #include <opaque_fragment>
  `)
 }
 return mat
}

// Resolve the perspective camera's depth in metres. Mist hugs the river and
// sits in bands across the valley. No photographic plates are loaded here.
export function valleyLight(renderer,field){
 const target=new T.WebGLRenderTarget(1,1,{samples:2,depthTexture:new T.DepthTexture(1,1),colorSpace:T.SRGBColorSpace})
 const pass=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={
  image:{value:target.texture},depth:{value:target.depthTexture},noiseField:{value:field},
  res:{value:new T.Vector2()},clip:{value:new T.Vector2()},inv:{value:new T.Matrix4()},
  eye:{value:new T.Vector3()},dusk:{value:0},shot:{value:0},mountain:{value:false}
 }
 const mat=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   varying vec2 at;
   uniform sampler2D image,depth,noiseField;
   uniform vec2 res,clip;
   uniform vec3 eye;
   uniform mat4 inv;
   uniform float dusk,shot;
   uniform bool mountain;
   float n(vec2 p){return texture2D(noiseField,p/256.).r;}
   float cloud(vec2 p){return .53*n(p)+.28*n(p*2.13)+.13*n(p*4.24)+.06*n(p*9.3);}
   float dist(float d){return clip.x*clip.y/(clip.y-d*(clip.y-clip.x));}
   void main(){
    float z=texture2D(depth,at).r;
    float d=dist(z);
    vec4 wp=inv*vec4(at*2.-1.,2.*z-1.,1.);
    vec3 dir=normalize(wp.xyz/wp.w-eye);
    vec3 rgb=texture2D(image,at).rgb;
    vec2 px=1./res;
    // Soft contact and lamp bloom, sampled in linear light.
    float ao=0.;
    vec3 glow=vec3(0.);
    for(int i=0;i<12;i++){
     float a=float(i)*2.39996;
     vec2 v=vec2(sin(a),cos(a));
     float dz=d-dist(texture2D(depth,at+v*px*(2.+float(i)*.69)).r);
     ao+=smoothstep(.005,.055,dz/d)*(1.-smoothstep(.07,.39,dz/d));
     vec3 near=texture2D(image,at+v*px*(2.+float(i)*1.76)).rgb;
     glow+=near*smoothstep(.34,.9,max(near.r,near.b));
    }
    rgb*=1.-ao*.052;
    rgb+=glow*.011;
    vec2 p=dir.xy*vec2(6.,19.)+vec2(dir.z*4.,0.);
    float fog=cloud(p)+.28*cloud(p*4.);
    float halo=exp(-abs(dir.x-.18+dir.y*.43)*5.);
    float farBank=1.-exp(-d*.029);
    float stream=exp(-abs(dir.y+.062)*7.);
    if(dusk<.5){
     float shaft=(shot==6.?.32:.91)*halo*(.55+.49*cloud(vec2(dir.x*18.+dir.y*6.,dir.y*.9)));
     // Keep the upper ridge clear of the near-street light shaft.
     if(mountain)shaft*=1.-.68*smoothstep(.28,.58,dir.y);
     float hill=smoothstep(26.,82.,d)*(1.-smoothstep(.22,.55,dir.y+fog*.12));
     float air=(.15+shaft*.35+hill*.22)*farBank*(.15+fog);
     air+=.15*stream*smoothstep(2.,18.,d)*fog;
     if(shot==6.)air+=.024*smoothstep(2.,13.,d);
     vec3 fogColor=mix(vec3(.26,.31,.37),vec3(1.,.95,.84),shaft);
     rgb=mix(rgb*vec3(.95,.95,1.04),fogColor,clamp(air,0.,.78));
     rgb+=shaft*shaft*.044*smoothstep(1.8,11.,d);
    }else{
     rgb*=vec3(.88,.95,1.05);
     rgb+=vec3(.036,.074,.128)*stream*farBank*fog;
    }
    float edge=smoothstep(.24,.84,length((at-.5)*vec2(1.,.94)));
    rgb*=1.0-edge*.56;
    vec3 toned=rgb*(1.21+.32*rgb)/(1.+rgb*.72);
    gl_FragColor=vec4(toned,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=.016*(n(gl_FragCoord.xy)-.5);
   }
  `})
 pass.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
 return (scene,camera,dark,index,mountain=false)=>{
  const size=renderer.getDrawingBufferSize(uniforms.res.value)
  target.setSize(size.x,size.y)
  renderer.setRenderTarget(target)
  renderer.render(scene,camera)
  uniforms.clip.value.set(camera.near,camera.far)
  uniforms.inv.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
  uniforms.eye.value.copy(camera.position)
  uniforms.dusk.value=+dark
  uniforms.shot.value=index
  uniforms.mountain.value=mountain
  renderer.setRenderTarget(null)
  renderer.render(pass,ortho)
 }
}
