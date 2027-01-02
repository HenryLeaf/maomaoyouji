export function snowfall(T,parent,[X,Y,Z],floor='home.y',dry='false'){
 const clock={value:0},gust={value:0},snow={value:0},home={value:new T.Vector3(X,Y,Z)}
 let seed=514
 const points=new Float32Array(14000*3)
 for(let i=0;i<points.length;i++)points[i]=(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.BufferAttribute(points,3))
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock,gust,snow,home},
 vertexShader:`uniform float clock,gust,snow;uniform vec3 home;
 varying float alpha;
 void main(){
  vec3 r=position;
  float t=clock,phase=r.z*91.,wind=gust*(5.+2.*sin(1.8*t));
  vec3 span=vec3(32.,18.,32.);
  vec3 p=r*span+vec3(.27*sin(t+phase)+.32*t+gust*(5.*t-1.1*cos(1.8*t)), -t*(.56+r.x*.76),.28*cos(phase+t*.6));
  p=mod(p-cameraPosition+.5*span,span)-.5*span+cameraPosition;
  if(gust>.5&&r.y<.29)p.y=(${floor})+.031+.55*r.y*(1.+sin(phase+4.*t))+.012*wind;
  vec3 q=p-home;
  bool dry=${dry};
  alpha=dry?0.:snow*(1.-smoothstep(10.,16.,distance(p,cameraPosition)))*(.48+r.z*.5);
  vec4 eye=viewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp((8.+15.*r.x)/max(.6,-eye.z),1.,9.);
 }`,
 fragmentShader:`varying float alpha;uniform float gust;
 void main(){
  vec2 d=gl_PointCoord-.5;d.y=(d.y-.16*d.x*gust)*(1.+gust);
  gl_FragColor=vec4(.88,.94,1.,alpha*(1.-smoothstep(.13,.5,length(d))));
 }`})
 const flakes=new T.Points(geom,mat)
 flakes.frustumCulled=false;parent.add(flakes)
 return {clock,gust,snow,flakes}
}
