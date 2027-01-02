export function winterSky(T,keyLight,afterglow){return new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{direction:keyLight,mode:{value:0},afterglow},
 vertexShader:`varying vec3 d;
 void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:`varying vec3 d;uniform vec3 direction;uniform float mode,afterglow;
 float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float clouds(vec2 p){float a=0.,w=.53;for(int i=0;i<6;i++){a+=noise(p)*w;w*=.49;p=mat2(1.6,-1.2,1.2,1.6)*p+7.9;}return a;}
 void main(){
 vec3 v=normalize(d);float t=max(0.,v.y),r=length(v-direction);
 vec2 p=3.*v.xz/(t+.18);
 float s=clouds(p),edge=clouds(p+direction.xz*.09)-s;
 float amount=smoothstep(.395,.65,s)*smoothstep(.05,.28,t);
 vec3 c=mix(vec3(1.,.885,.733),vec3(.08,.278,.538),smoothstep(-.12,.62,t));
 vec3 bank=mix(vec3(.388,.485,.625),vec3(1.,.974,.905),smoothstep(-.108,.047,edge));
 if(mode>0.5){c=mix(vec3(1.,.649,.395),vec3(.113,.193,.373),smoothstep(.015,.43,t));
 bank*=vec3(1.,.78,.69);}
 c=mix(c,bank,amount);
 c+=vec3(1.,.75,.34)*(.69*exp(-r*5.)+1.1*exp(-r*30.)+.69*(1.-smoothstep(.02,.021,r)));
 if(afterglow>.5){
  float west=max(0.,dot(v.xz,normalize(direction.xz)));
  float slit=smoothstep(.08,.185,t+.105*(s-.52)+.023*sin(v.z*12.));
  vec3 band=mix(vec3(.74,.49,.51),vec3(1.,.824,.552),west);
  vec3 upper=mix(vec3(.562,.406,.486),vec3(.122,.218,.391),smoothstep(.06,.51,t));
  upper=mix(upper,vec3(.11,.169,.29)+vec3(.398,.31,.312)*smoothstep(-.12,.103,edge),smoothstep(.205,.584,s));
  c=mix(band,upper,slit)+vec3(1.,.44,.12)*exp(-r*8.)*.48;
  c+=vec3(.59,.284,.11)*west*west*(1.-slit)*exp(-35.*abs(t-.112));
 }
 if(mode>1.5){
 c=mix(vec3(.219,.335,.517),vec3(.016,.031,.105),smoothstep(.01,.77,t));
 c+=.098*amount+smoothstep(.9982,1.,hash(floor(v.xy*573.+v.z*131.)))*(1.-amount)*.72;
 c+=vec3(.61,.71,1.)*(exp(-r*12.)*.37+1.-smoothstep(.027,.029,r));}
 gl_FragColor=vec4(pow(max(c,vec3(.001)),vec3(2.2)),1.);
 #include <colorspace_fragment>
 }`
})
}
