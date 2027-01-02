export function mountainSky(T,dusk,weather,slant,noiseGL){return new T.Mesh(new T.SphereGeometry(2200,36,18),new T.ShaderMaterial({
 uniforms:{dusk,weather,slant},side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:noiseGL+`
 varying vec3 d;uniform float dusk,weather,slant;void main(){
 vec3 v=normalize(d);float t=max(0.,v.y);
 vec2 p=v.xz/(t+.17)*2.3;
 p+=vec2(.72,-.81);
 float g=fb(p),b=fb(p+vec2(-.13,.04));
 float c=smoothstep(.33,.58,g);
 vec3 color=mix(vec3(1.,.957,.84),vec3(.09,.34,.59),smoothstep(.0,.54,t));
 color=mix(color,mix(vec3(1.,.988,.9),vec3(.28,.43,.62),smoothstep(.41,.75,b)),c);
 color+=.23*smoothstep(.025,.12,g-b);
 float gap=length(v-normalize(vec3(-.51,.31,-1.)));
 color=mix(color,vec3(.21,.33,.495),smoothstep(.43,.81,g)*.49);
 color+=vec3(1.,.78,.49)*(.99*exp(-gap*7.)+.167*exp(-gap*2.));
 color=mix(vec3(.84,.905,.92),color,smoothstep(.0,.085,t));
 vec3 midnight=mix(vec3(.195,.30,.46),vec3(.013,.039,.126),t*1.8)-c*.036;
 midnight+=smoothstep(.9982,1.,hash(floor(v.xy*482.)))*.68*(1.-c);
 // A single moon, fixed in the sky for every eye and for the river mirror.
 float moon=length(v-normalize(vec3(.245,.30,-1.)));
 midnight+=vec3(.38,.55,.74)*(.39*exp(-8.*moon)+.63*exp(-44.*moon));
 midnight+=vec3(1.,.94,.79)*(1.-smoothstep(.022,.0238,moon))*(1.-.25*c);
 // A sunlit bank swelling above the far shore. Model the scalloped edge
 // in angular coordinates so that it stays put in the river reflection.
 if(v.z>.0&&t<.68){
  vec2 q=vec2(atan(v.x,v.z),t);
  float crag=fb(q*18.+4.);
  float lobes=fb(q*6.8+2.);
  float cloud=length((q-vec2(-.45,.194))*vec2(.81,1.))-.21;
  cloud=min(cloud,length(q-vec2(-.24,.138))-.127);
  cloud=min(cloud,length(q-vec2(-.71,.119))-.13);
  cloud=min(cloud,length((q-vec2(.14,.066))*vec2(.39,1.))-.104);
  cloud+=.119*(lobes-.5)+.047*(crag-.51);
  float rim=1.-smoothstep(.0,.012,-cloud);
  float roll=smoothstep(.15,.87,.53+.72*cloud+1.1*(t-.18)+.74*(crag-.5)+.51*(lobes-.45));
  vec3 bank=mix(vec3(.37,.52,.71),vec3(1.,.987,.92),roll);
  bank+=vec3(.26,.22,.18)*rim;
  color=mix(color,bank,(1.-smoothstep(-.004,.006,cloud))*smoothstep(.0,.07,t));
 }
 float west=weather*smoothstep(.42,.94,-v.x);
 float rain=west*(1.-smoothstep(.05,.44,t));
 color=mix(color,mix(vec3(.39,.52,.64),vec3(.19,.26,.38),c),rain*.89*smoothstep(.0,.1,t));
 float edge=pow(1.-clamp(t,0.,1.),3.);
 vec3 glow=mix(vec3(1.,.79,.51),vec3(1.,.42,.185),step(0.,slant));
 color=mix(color,color*vec3(.91,.67,.71)+glow*edge*.34,abs(slant)*.75);
 color+=glow*pow(max(0.,dot(v,normalize(vec3(-slant,.28,.42)))),18.)*abs(slant)*.79;
 gl_FragColor=vec4(mix(color,midnight,dusk),1.);
 }`
}))
}
