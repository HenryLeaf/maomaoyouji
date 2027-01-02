// Outdoor rain, eave threads, and diamond-bright drops share scene depth.
// Each cover rectangle is [x0,x1,n0,n1,top]; its edges may be reversed.
export const inside=(x,n,[a,b,c,d])=>(x-a)*(x-b)<=0&&(n-c)*(n-d)<=0
export function rain(T,scene,{clock,wet,mode},{bounds,cover,drops,floor,layer=2,metres=1,seed=3298,density=137}){
 const [west,east,south,north]=bounds
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const line=[],glints=[]
 for(let i=0;i<(east-west)*(north-south)*density;i++){
  const x=west+(east-west)*random(),n=south+(north-south)*random()
  const h=floor(n,x)
  let stop=h
  for(const box of cover){
   const home=box[5]
   if(!home){if(inside(x,n,box))stop=Math.max(stop,box[4]);continue}
   const a=x-home.x,b=-n-home.z,c=Math.cos(home.yaw),s=Math.sin(home.yaw)
   if(inside(a*c-b*s,a*s+b*c,box))stop=Math.max(stop,box[4])
  }
  const length=7+random()*3
  line.push([x,stop,-n,random(),length,random(),0])
  if(i%7===0)glints.push([x,stop,-n,random(),length*.46,random(),0])
  if(i%16===0&&stop===h)glints.push([x,h,-n,random(),.031+random()*.032,random(),2])
 }
 for(const [x,n,y] of drops){
  const h=floor(n,x)
  if(y<=h)continue
  const v=[x,h,-n,random(),y-h,random(),1]
  glints.push(v)
  if(random()<.74)line.push(v)
 }
 for(const points of [false,true]){
  const position=[],params=[],end=[]
  for(const [x,y,z,delay,span,rate,type] of points?glints:line){
   for(let j=0;j<(points?1:2);j++){
    position.push(x,y,z);params.push(delay,span,rate,type);end.push(j)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geo.setAttribute('data',new T.Float32BufferAttribute(params,4))
  geo.setAttribute('top',new T.Float32BufferAttribute(end,1))
  const mat=new T.ShaderMaterial({
   uniforms:{clock,wet,mode,metres:{value:metres}},defines:points?{BEAD:1}:{},transparent:true,
   depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
   uniform float clock,wet,metres;
   attribute vec4 data;
   attribute float top;
   varying float opacity;
   void main(){
    vec3 p=position;
    float r=data.z;
    bool drip=data.w>.5;
    float cycle=fract(clock*(drip?1.31+r*.54:(3.2+2.5*r)/data.y)+data.x);
    float fall=drip?cycle*cycle:cycle;
    float dy=(1.-fall)*data.y;
    float high=dy+top*(drip?.077+r*.21:.114+r*.257);
    p.y+=min(data.y,high);
    if(!drip)p.x+=high*(.032+.017*sin(clock*1.46+p.z*.23)+r*.013);
    if(data.w>1.5)p.y=position.y+sin(cycle*3.14159)*data.y;
    vec4 v=modelViewMatrix*vec4(p,1.);
    float l=-v.z*metres;
    opacity=mix(.017,.129,r*r)*mix(1.,.17,top)*(drip?.83:1.);
    #ifdef BEAD
    opacity=(.22+.58*r)*(drip?1.:.717);
    gl_PointSize=clamp((drip?5.5:3.45)*(.58+r)/max(.1,l),1.,8.);
    if(data.w>1.5){
      opacity*=1.-smoothstep(.17,.62,cycle);
      gl_PointSize=clamp(1.6/l,1.,3.);
    }
    #endif
    opacity*=smoothstep(.13,.61,l)*(1.-smoothstep(6.,18.,l))*wet;
    gl_Position=projectionMatrix*v;
   }`,
   fragmentShader:`
   uniform float mode;
   varying float opacity;
   void main(){
    float a=opacity;
    #ifdef BEAD
    float r=length(gl_PointCoord-.5);
    a*=1.-smoothstep(.07,.5,r);
    #endif
    vec3 c=mode>1.5?vec3(1.,.789,.724):vec3(.8,.855,1.);
    gl_FragColor=vec4(c,a);
   }`
  })
  const field=points?new T.Points(geo,mat):new T.LineSegments(geo,mat)
  field.renderOrder=3;field.frustumCulled=false;field.layers.set(layer)
  scene.add(field)
 }
}
