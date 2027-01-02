import * as T from 'three'
import {shoreAt,clearRiver,approach,lake} from './waterways.js'
import {random} from './map.js'
const {sin,cos,abs,max,min,hypot}=Math

// 远望保留河道。近水只细分取景点所在的岸段，移出更远的一圈后归还网格。
export function terrain(scene){
 const mat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true})
 const tones=[0xcea971,0x84ae56,0x6e9957,0xa7bd61,0x639464,0x8bb662,0x789d43,0x779851].map(c=>new T.Color(c))
 // 舆图边界接回远处的陆地，不能让远裁面把内陆截成了海岛。
 const remote=new T.MeshLambertMaterial({color:0x779458})
 // 外缘只有平原底色，不能把江面盖掉。
 for(const [x,z,width,height] of [[950,-4588,4110,7000],[950,6188,4110,7000],[-4588,800,7000,16000],[6572,800,7000,16000]]){
  const land=new T.Mesh(new T.PlaneGeometry(width,height).rotateX(-Math.PI/2),remote)
  land.position.set(x,.028,z);scene.add(land)
 }
 const size=64,tiles=[]
 function patch(tile,n){
  const {x,z}=tile,mesh=new T.PlaneGeometry(size,size,n,n).rotateX(-Math.PI/2)
  const pos=mesh.attributes.position,colors=new Float32Array(pos.count*3),r=random(tile.key)
  for(let i=0;i<pos.count;i++){
   const X=pos.getX(i)+x,Z=pos.getZ(i)+z,d=tile.wet?shoreAt(X,Z):80
   const distance=max(0,abs(X-950)-1630,abs(Z-750)-1550)
   const y=max(-2.6,min(.55,d*.69))+distance*(.045+.026*cos(Z/120)+.022*sin(X/98))
   pos.setXYZ(i,X,y,Z)
   const a=sin(.03*X+.76*sin(Z/11))+cos(.041*Z+.94*cos(X/14)),field=sin(.14*X+.65*cos(.19*Z))+.61*sin(.17*Z)
   const c=tones[d<.57?0:d<2.15?2:field+a*.46>1.1?3:a<-1.4?4:a>.66?6:field<-.35?7:1]
   const l=.932+.046*r()+.027*sin(.25*X+.12*Z)
   colors.set([c.r*l,c.g*l,c.b*l],i*3)
  }
  // 草色顺着坡面缓慢过渡，保留贴水的滩线。
  const src=colors.slice(),stride=n+1
  for(let j=1;j<n;j++)for(let i=1;i<n;i++){
   const k=j*stride+i
   if(pos.getY(k)<.54)continue
   for(let b=0;b<3;b++){
    const a=k*3+b
    colors[a]=.36*src[a]+.16*(src[a-3]+src[a+3]+src[a-3*stride]+src[a+3*stride])
   }
  }
  mesh.setAttribute('color',new T.BufferAttribute(colors,3))
  mesh.computeVertexNormals()
  const land=new T.Mesh(mesh,mat);land.receiveShadow=true;scene.add(land)
  return land
 }
 for(let a=-17;a<48;a++)for(let b=-17;b<42;b++){
  const x=(a+.5)*size,z=(b+.5)*size
  const wet=abs(z-clearRiver(x))<105||abs(x)<520&&abs(z)<259||
    (abs(x-lake[0]-40)<170&&z<lake[1]+174&&z>-110)
  const tile={x,z,key:(a+137)*1537+b,wet}
  tile.base=patch(tile,wet?12:2)
  tiles.push(tile)
 }
 return camera=>{
  const {x,y,z}=camera.position
  for(const q of tiles){
   const d=hypot(x-q.x,z-q.z,y)
   const visible=d<490+y*3.25
   if(q.wet&&d<(q.fine?139:108)){
    if(!q.fine)q.fine=patch(q,96)
    q.base.visible=false
   }else{
    if(q.fine){scene.remove(q.fine);q.fine.geometry.dispose();q.fine=null}
    q.base.visible=visible
   }
  }
 }
}
