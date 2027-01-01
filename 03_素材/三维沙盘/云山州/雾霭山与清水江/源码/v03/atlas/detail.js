import * as T from 'three'

// Soft contact under the paws and the woven bases, also in diffuse night light.
const size=64, pixels=new Uint8Array(size*size*4)
for(let i=0;i<size*size;i++){
 const r=Math.hypot(i%size-31.5,Math.floor(i/size)-31.5)/32
 pixels.set([255,255,255,Math.round(203*Math.max(0,1-r*r)**2)],4*i)
}
const shadow=new T.DataTexture(pixels,size,size)
shadow.magFilter=T.LinearFilter
shadow.needsUpdate=true
const shadeMaterial=new T.MeshBasicMaterial({map:shadow,color:0x241711,transparent:true,depthWrite:false})
const plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
export function contact(parent,x,y,z,w,d){
 const o=new T.Mesh(plane,shadeMaterial)
 o.position.set(x,y+.002,z)
 o.scale.set(w*2.5,1,d*2.5)
 parent.add(o)
}

// Fine, deterministic grain for the small timber surfaces, no asset downloads.
export function grain(){
 const n=256, data=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){
  const x=i%n,y=Math.floor(i/n)
  const warp=y+.9*Math.sin(x*.049+y*.17)+1.8*Math.sin(x*.02454)
  const v=224+11*Math.sin(warp*.34)+10*Math.sin(warp*2)+10*Math.cos(x*18+y*7)
  data.set([v,v-3,v-8,255],4*i)
 }
 const tex=new T.DataTexture(data,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true
 tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.needsUpdate=true
 return tex
}

// Local x follows the sloping board. The axle sits just off the centre of
// each wheel. The board's normal and the contact radius stay fixed as it rolls.
export function woodenFish(stop){
 const incline=new T.Group()
 incline.position.y=.105
 incline.rotation.z=-.198
 stop.root.add(incline)
 const cart=new T.Group()
 incline.add(cart)
 const paint=new Map()
 function piece(parent,g,x,y,z,c){
  if(!paint.has(c))paint.set(c,new T.MeshLambertMaterial({color:c}))
  const mesh=new T.Mesh(g,paint.get(c))
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
 }
 const sphere=new T.SphereGeometry(1,24,16)
 function oval(x,y,z,w,h,d,c){
  const o=piece(cart,sphere,x,y,z,c)
  o.scale.set(w,h,d)
  return o
 }
 const red=0xec6434, gold=0xffcc71, wood=0x844829
 const radius=.037, run=.46, base=.0135+radius
 const wheels=[]
 for(const side of [-1,1]){
  const wheel=new T.Group()
  incline.add(wheel)
  piece(wheel,new T.CylinderGeometry(radius,radius,.116,32),0,0,0,wood).rotation.x=Math.PI/2
  for(const z of [-.059,.059]){
   piece(wheel,new T.TorusGeometry(.028,.002,6,24),0,0,z,gold)
   piece(wheel,new T.CylinderGeometry(.007,.007,.006,16),0,.005,z,gold).rotation.x=Math.PI/2
  }
  wheels.push(wheel)
  oval(.076,.066,side*.035,.013,.014,.006,0x30201b)
  oval(.08,.07,side*.04,.003,.003,.002,0xfff9dd)
  oval(-.135,.056+side*.018,0,.049,.017,.014,red).rotation.z=-side*.5
  oval(-.008,.045,side*.046,.041,.015,.008,gold).rotation.z=.38
 }
 oval(0,.058,0,.123,.054,.053,red)
 oval(-.033,.105,0,.043,.018,.009,gold).rotation.z=-.28
 oval(.008,.028,0,.098,.027,.043,gold)
 piece(incline,new T.BoxGeometry(.021,.063,.176),.38,.037,0,wood)
 function set(u){
  const theta=run*u/radius, x=run*(u-.5)
  wheels.forEach((wheel,i)=>{
   wheel.position.set(x+(i-.5)*.114,base,0)
   wheel.rotation.z=-theta+i*Math.PI
  })
  cart.position.set(x,base,0)
  cart.rotation.z=-.083*Math.cos(theta)
 }
 set(0)
 stop.interact=ray=>{
  if(ray && !ray.intersectObject(incline).length)return
  return t=>{
   const f=Math.min(1,t/1.25)
   set(f*f*(2-f))
   return f<1
  }
 }
}

// Crop expanding rings to the stone trough, even at oblique view angles.
export function basin(stop,x,y,z,w,d,sourceX,sourceZ){
 const water=new T.Mesh(new T.PlaneGeometry(w,d),new T.ShaderMaterial({
  uniforms:{center:{value:new T.Vector2(sourceX,sourceZ-z)},age:{value:2}},
  vertexShader:`varying vec2 p;void main(){
   p=vec2(position.x,-position.y);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`varying vec2 p;uniform vec2 center;uniform float age;
  void main(){
   float r=length(p-center)-age*.35;
   float light=smoothstep(.0,.9,p.x+.5);
   vec3 water=mix(vec3(.043,.21,.19),vec3(.24,.53,.51),light);
   water+=vec3(.32,.54,.51)*cos(109.*r)*exp(-abs(r)*15.)*(1.-smoothstep(.4,1.65,age));
   gl_FragColor=vec4(water,1.);
   #include <colorspace_fragment>
  }`
 }))
 water.rotation.x=-Math.PI/2
 water.position.set(x,y,z)
 stop.root.add(water)
 stop.interact=(ray,_seconds,foley)=>{
  const hit=ray?.intersectObject(water)[0]
  if(ray&&!hit)return
  const p=hit?stop.root.worldToLocal(hit.point):new T.Vector3(sourceX,0,sourceZ)
  const {center,age}=water.material.uniforms
  center.value.set(p.x-x,p.z-z)
  foley?.('water',stop.root.localToWorld(p.clone().setY(y)))
  return t=>{age.value=t;return t<1.7}
 }
}
