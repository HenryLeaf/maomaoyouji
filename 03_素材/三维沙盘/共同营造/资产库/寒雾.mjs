// Sample a single low bank of cloud in world space, in front of the western
// ridge. The window, the quay and the opposite bank therefore see the same
// gap from different angles. The slider advances the cloud, not the camera.
export const mistGLSL=`
uniform float passage;
float fleck(vec3 p){
 vec3 v=fract(p*.1031);
 v+=dot(v,v.yzx+31.32);
 return fract((v.x+v.y)*v.z);
}
float bankNoise(vec3 p){
 vec3 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 vec3 x=vec3(1.,0.,0.),y=x.yxz,z=x.yzx;
 return mix(
  mix(mix(fleck(i),fleck(i+x),f.x),mix(fleck(i+y),fleck(i+y+x),f.x),f.y),
  mix(mix(fleck(i+z),fleck(i+z+x),f.x),mix(fleck(i+z+y),fleck(i+z+y+x),f.x),f.y),f.z);
}
vec3 passCloud(vec3 color,vec3 eye,vec3 point,float clockLight,float dusk){
 if(passage<=.0 || point.x> -486.)return color;
 vec3 ray=point-eye;
 if(ray.x>=-.1)return color;
 float zOffset=1090.*passage-340.;
 vec3 warm=mix(vec3(.986,.938,.849),vec3(1.,.686,.413),step(.5,clockLight));
 vec3 cool=mix(vec3(.407,.545,.718),vec3(.318,.35,.577),step(.5,clockLight));
 if(clockLight>1.5){warm=vec3(.61,.731,.931);cool=vec3(.125,.18,.329);}
 float wind=(point.z-zOffset+.088*point.x)*.012;
 float shade=smoothstep(.0,.78,sin(wind)*.5+.5);
 color*=1.-.21*shade*smoothstep(.0,.24,passage)*(1.-smoothstep(.72,1.,passage));
 for(int i=0;i<7;i++){
  float t=(-725.+float(i)*36.-eye.x)/ray.x;
  if(t<=.0||t>=1.)continue;
  vec3 p=eye+ray*t;
  p.z-=zOffset;
  float layer=102.+33.*cos(p.z*.012)+15.*sin(p.z*.029+p.x*.034);
  vec3 offset=vec3((p.x+617.)/155.,(p.y-layer)/51.,p.z/211.);
  float shell=1.-dot(offset,offset);
  if(shell<-.23)continue;
  vec3 q=p*vec3(.027,.062,.019);
  float fine=bankNoise(q)*.56+bankNoise(q*2.52)*.29+bankNoise(q*6.05)*.15;
  float depth=shell+(fine-.53)*1.24;
  float sun=smoothstep(-.85,1.1,offset.y+.41*offset.z+fine*.67);
  float edge=smoothstep(.53,.94,sun);
  vec3 tint=mix(cool,warm,edge*(.54+.29*dusk)+.087)*(1.+.094*(fine-.5));
  color=mix(color,tint,smoothstep(-.06,.78,depth)*.535*smoothstep(.0,.15,passage));
 }
 return color;
}
`
