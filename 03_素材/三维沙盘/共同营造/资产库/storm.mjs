// sRGB palette, coordinates in metres. mode 0 pearl rain, 1 blue hour,
// 2 amber afterglow. Geometry tags 1 wood, 2 glazed tile, 3 flagstone,
// 4 lit paper, 5 red silk, 6 stone riser, 7 pottery. Lighting is intentionally local.
export const atmosphere=`
uniform float clock,mode,wet;
uniform sampler2D grain;
float noise(vec2 p){return texture2D(grain,p/256.).r;}
float fb(vec2 p){return noise(p)*.58+noise(p*2.2+4.5)*.27+noise(p*5.5)*.15;}
vec3 tone(vec3 a,vec3 b,vec3 c){return mode<.5?a:(mode<1.5?b:c);}
vec3 air(vec3 v){
 float h=smoothstep(-.22,.83,v.y);
 vec2 c=v.xz/max(.18,.18+v.y);
 float roll=fb(c*1.44+vec2(clock*.027,3.2))-.5;
 return mix(tone(vec3(.877,.884,.936),vec3(.368,.406,.564),vec3(.998,.741,.59)),
   tone(vec3(.686,.696,.777),vec3(.053,.088,.187),vec3(.43,.412,.537)),h)+roll*.28;
}
vec3 mist(vec3 p,vec3 eye,vec3 base){
 vec3 v=p-eye;float dist=length(v);v/=dist;
 float fog=1.-exp(-min(dist,20.+max(0.,dist-20.)*.363)*(.029+.022*wet)*smoothstep(0.,9.,dist));
 float veil=fb(vec2(p.x*.111+p.z*.092+clock*.037,p.y*.26-clock*.017));
 fog=clamp(fog*(.867+veil*.25),0.,.989);
 vec3 shade=air(v)-tone(vec3(.057,.058,.054),vec3(.045,.04,.035),vec3(.098,.097,.064))*(1.-smoothstep(3.,23.,p.y));
 return mix(base,shade,fog);
}
`
export const vertex=`
attribute float kind;
varying vec3 hue,at,N;
varying float tag;
varying vec4 proj;
uniform mat4 mirror;
// Translate world space and convert authoring units to local metres.
// A zero-initialised frame keeps unscaled consumers working.
uniform vec4 localFrame;
void main(){
 vec4 w=modelMatrix*vec4(position,1.);
 at=localFrame.w>0.?(w.xyz-localFrame.xyz)*localFrame.w:w.xyz;N=mat3(modelMatrix)*normal;hue=color;tag=kind;
 #ifdef CAT
 hue=pow(max(color,vec3(.000001)),vec3(.455));tag=8.;
 #endif
 proj=mirror*w;
 gl_Position=projectionMatrix*viewMatrix*w;
}`
export const fragment=atmosphere+`
uniform vec4 lamps[10];
uniform sampler2D pool;
uniform sampler2D exposureMap;
uniform vec4 exposureBounds;
uniform vec4 localFrame;
uniform float surface;
varying vec3 hue,at,N;
varying float tag;
varying vec4 proj;
float edge(float u){return min(fract(u),1.-fract(u));}
vec2 circles(vec2 p,float t){
 vec2 cell=floor(p),q=fract(p)-.5;
 vec2 delta=q-.61*(texture2D(grain,(cell+.5)/256.).gb-.5);
 float phase=fract(t+noise(cell+.5)*27.);
 float r=length(delta);
 float a=r-.25*phase;
 return delta/(r+.003)*cos(138.*a)*(1.-smoothstep(.0,.095,abs(a)))*(1.-phase)*smoothstep(.0,.107,phase);
}
void main(){
 vec3 eye=localFrame.w>0.?(cameraPosition-localFrame.xyz)*localFrame.w:cameraPosition;
 vec3 p=at,v=normalize(eye-p);
 float d=distance(eye,p);

 vec3 n=normalize(N);if(dot(n,v)<0.)n=-n;
 float sky=max(n.y,0.);
 vec2 g=vec2(p.x+p.z,p.y+p.x*.03);
 vec3 tint=tone(vec3(.71,.724,.906),vec3(.343,.408,.633),vec3(1.,.768,.68));
 float occlusion=.55+.45*smoothstep(.0,1.,p.y);

 float light=(.42+.62*sky+.104*n.x+.081*n.z)*occlusion;
 vec3 base=hue*tint*light;
 vec2 uv=mix(g,p.xz,abs(n.y));
 float dust=noise(uv*26.);
 float pattern=fb(uv*2.8);
 if(tag>.5&&tag<1.5){
  vec2 axis=abs(n.y)>.61?p.xz:g;
  pattern=.64*pattern+.36*noise(axis*vec2(82.,2.3));
 }
 base*=.69+.54*pattern+.105*dust;
 base+=vec3(.021,.018,.035);
 vec3 warmth=vec3(0.);
 float spec=0.;
 for(int i=0;i<10;i++){
   vec3 q=lamps[i].xyz-p;
   float l=dot(q,q);
   float a=lamps[i].w/(.128+l)*(1.-smoothstep(.0,6.,l));
   float diff=max(0.,dot(n,normalize(q)));
   warmth+=a*(.17+diff*.83)*vec3(.136,.04,.018);
   spec+=a*pow(max(0.,dot(normalize(v+normalize(q)),n)),31.);
 }
 base+=warmth*(.18+hue*1.4);
 base+=vec3(.22,.105,.046)*min(1.,spec);
 if(tag>1.5&&tag<2.5){
  base+=tint*sky*(.035+.165*wet)*(.48+pattern)*pow(1.-max(0.,dot(n,v)),1.6);
 }
 if(tag>3.5&&tag<4.5){
  float strength=(.72+.26*pattern+.081*dust)*(.63+.26*sin(floor(p.z*1.4)+floor(p.x)*5.+floor(p.y)*2.9));
  base=hue*strength+vec3(.083,.035,.012);
 }
 if(tag>4.5&&tag<5.5){
  float rib=pow(.5+.5*cos(p.y*325.),5.);
  float seam=pow(.5+.5*sin(15.*atan(n.x,n.z)),4.);
  float glow=pow(max(0.,dot(n,v)),.98);
  base=vec3(.956,.104,.087)*(.737+glow*.36)+vec3(.204,.207,.101)*glow*glow;
  base*=.96+.106*dust-.098*rib-.095*seam;
 }
 if(tag>7.5){
  float rim=pow(1.-max(0.,dot(n,v)),3.);
  base=hue*(.46+.43*sky)*tint+vec3(.022,.018,.034)+hue*warmth*1.53;
  base+=rim*tint*.21+warmth*.202;
 }
 if(tag>2.5&&tag<3.5){
   vec2 grid=p.xz*vec2(1.56,2.63);
   float row=floor(grid.y);
   grid.x+=row*.47+noise(vec2(row,.5))*1.84;
   float seed=noise(floor(grid)+.5);
   float crack=min(edge(grid.x),edge(grid.y)*.59);
   float seam=smoothstep(.002,.011+.01*dust,crack);
   float stone=fb(p.xz*8.)+.13*noise(p.xz*123.);
   float puddle=smoothstep(.21,.59,pattern*.63+stone*.242+.17*seed);
   float exposed=texture2D(exposureMap,(vec2(p.x,-p.z)-exposureBounds.xy)/exposureBounds.zw).r;
   base=hue*(.251+stone*.244+.19*seed)*tint*(.44+.56*seam)*(.67+.33*sky);
   base+=warmth*.245;
   if(sky>.5){
    vec2 coords=proj.xy/proj.w*.5+.5;
    float t=clock*1.11;
    vec2 rings=circles(p.xz*2.13,t)+.59*circles(p.xz*3.42+1.75,t*1.17);
    rings*=wet*exposed*(1.-smoothstep(2.,8.,d));
    vec2 drift=texture2D(grain,p.xz*vec2(.165,.291)).gb-.5;
    vec2 ripple=(texture2D(grain,p.xz*vec2(.041,.268)).gb-.5)*.41;
    vec2 offset=vec2(.015,.065)*(drift*.48+ripple+rings*1.6+(seed-.5)*.26);
    float gloss=(.36+.46*puddle)*(.5+.5*wet)*(.39+.61*exposed)*(.58+.42*seam);
    vec3 refl=texture2D(pool,clamp(coords+offset,.001,.999)).rgb;
    if(abs(p.y-surface)>.032)refl=mix(vec3(.306,.34,.43),refl,.32);
    base=mix(base,refl,gloss*wet*max(0.,1.-v.y*.68));
    base+=tint*(.17*length(rings)+.16*(1.-seam)*puddle+.22*max(0.,stone-.5));
    base+=tint*(1.-smoothstep(.008,.014,abs(crack-.014)))*(.035+.078*dust);
   }
 }
 if(tag>5.5&&tag<6.5){
   float joint=edge(1.57*p.x+floor(-p.z*9.)*.39);
   float pits=fb(p.xy*vec2(19.,48.));
   base*=mix(.43,1.,smoothstep(.001,.014,joint))*(.73+.51*pits);
   base+=tint*wet*(.042*pits+.066*pattern*pattern)+wet*warmth*.29;
 }
 vec3 col=mist(p,eye,base);
 col+=.027*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5);
 gl_FragColor=vec4(col,1.);
}`
