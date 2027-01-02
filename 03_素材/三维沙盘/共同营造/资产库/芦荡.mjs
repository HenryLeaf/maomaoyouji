import {sample} from '../河岸.js'
// 同一阵风沿汀线传播，根部固定，穗端随弯曲摆动。
export function reeds(T,scene,p,clock,soft){
 const {sin,cos,abs}=Math
 const patches=[[],[]]
 let seed=5781
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<2600;i++){
  const x=random()*51-12,z=random()*78-39,r=p.shore(x,z)
  if(r<-.36||r>3.55||abs(z)<1.6||p.inside(x,z,.8)||sin(x*1.1+z*.53)+cos(z*.7-x)<-.95)continue
  for(let j=0;j<(soft?4:25);j++){
   const a=6.28*random(),X=x+sin(a)*random()*.68,Z=z+cos(a)*random()*.68,y=p.height(X,Z)
   if(y<-.24||abs(Z)<1.18||p.inside(X,Z,.76)||p.road(X,Z,.32))continue
   patches[Number(r<2.5&&Math.floor(Z+40)%4!==3)].push([X,y-.035,Z,.71+.53*random()+.25*sin(x*.65+z*.52)])
  }
 }
 const pos=[],color=[]
 function tri(a,b,c,hex){
  pos.push(...a,...b,...c)
  const tone=new T.Color(hex)
  for(let i=0;i<3;i++)tone.toArray(color,color.length)
 }
 for(const side of [-1,1]){
  tri([-.012,0,0],[.012,0,0],[.065,1.08,.013*side],0xb29c55)
  for(let i=0;i<3;i++){
   const h=.24+.21*i
   tri([.035*h,h,0],[side*.18,h+.24,.056],[side*.31,h+.22,0],i===1?0x9b9853:0x837e42)
  }
 }
 for(let i=0;i<16;i++){
  const t=i/16,u=sin(i*2.4)*(.068-.04*t),z=cos(i*2.4)*.049,y=.92+t*.25,x=.052+.08*t
  tri([x-.012,y,-.008],[x+.013,y,.008],[x+.07+u,y+.126,z],i%2?0xffefd2:0xeee1cc)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,emissive:0x1f190e})
 mat.onBeforeCompile=s=>{
  s.uniforms.age=clock
  s.vertexShader='uniform float age;\n'+s.vertexShader.replace('#include <project_vertex>',`
   vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
   float phase=mvPosition.x*.65+mvPosition.z*.8-age*1.7;
   float bend=.12+.12*sin(phase)+.09*sin(phase*.43);
   mvPosition.x+=bend*position.y*position.y;
   mvPosition.y-=bend*bend*.6*position.y*position.y;
   mvPosition=modelViewMatrix*mvPosition;
   gl_Position=projectionMatrix*mvPosition;`)
 }
 const batches=patches.map(points=>{
  const mesh=new T.InstancedMesh(g,mat,points.length),o=new T.Object3D()
  points.forEach(([x,y,z,h],i)=>{
   o.position.set(x,y,z);o.rotation.y=sample(String(i))*6.28;o.scale.set(1,h,1);o.updateMatrix()
   mesh.setMatrixAt(i,o.matrix)
  })
  mesh.receiveShadow=true;scene.add(mesh);return mesh
 })
 return (cut,frost,night)=>{
  batches[1].visible=!cut
  mat.color.set(frost?0xf1fcff:0xf8c581)
  mat.emissive.set(night?0x070910:frost?0x494541:0x312310)
 }
}
