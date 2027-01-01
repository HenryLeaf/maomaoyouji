// 兼容模式只为近处建立一小张平行光深度图。沿街移动几米以内可以复用。
import {Matrix4,Vector3} from 'three'
import {river,world} from './model.js'
import {movingFleet} from './fleet.js'
const {min,max,floor,ceil,abs}=Math
const size=768,scale=32,half=size/2
export function localShadows(){
  const map=new Float32Array(size*size),center=new Vector3(Infinity,0,0)
  const light=new Matrix4(),view=new Matrix4(),cast=new Matrix4(),instance=new Matrix4()
  const sun=new Vector3(),right=new Vector3(),up=new Vector3()
  const shore=new Float32Array(map.length)
  let prev,level
  function stationary(m){
    if(!m.visible||movingFleet.has(m))return
    if(m.isMesh)caster(m)
    for(const child of m.children)stationary(child)
  }
  // 每个顶点三个量，横纵位置及沿光线方向的深度。只需要投影，不必取材质。
  let pts=new Float32Array(2400)
  function raster(a,b,c){
    if(pts[a+1]>pts[b+1]){const t=a;a=b;b=t}
    if(pts[b+1]>pts[c+1]){const t=b;b=c;c=t}
    if(pts[a+1]>pts[b+1]){const t=a;a=b;b=t}
    const ax=pts[a],ay=pts[a+1],bx=pts[b],by=pts[b+1],cx=pts[c],cy=pts[c+1]
    const first=max(0,ceil(ay)),end=min(size,ceil(cy))
    if(first>=end||max(ax,bx,cx)<0||min(ax,bx,cx)>=size)return
    const area=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay)
    if(abs(area)<.015)return
    const ab=(bx-ax)/(by-ay),bc=(cx-bx)/(cy-by),ac=(cx-ax)/(cy-ay)
    const az=pts[a+2],bz=pts[b+2]-az,cz=pts[c+2]-az
    const dx=(bz*(cy-ay)-cz*(by-ay))/area,dy=((bx-ax)*cz-(cx-ax)*bz)/area
    // 一格阴影贴图在斜面上跨过的深度比平面大。按实际斜率修正，避免薄帆背面自遮挡。
    const bias=min(.121,.036+abs(dx)+abs(dy))
    for(let y=first;y<end;y++){
      const l=ax+ac*(y-ay),r=y<by?ax+ab*(y-ay):bx+bc*(y-by)
      const x0=max(0,ceil(min(l,r))),x1=min(size,ceil(max(l,r)))
      let d=az+(x0-ax)*dx+(y-ay)*dy-bias
      for(let i=y*size+x0;i<y*size+x1;i++,d+=dx)if(d>map[i])map[i]=d
    }
  }
  function caster(m){
    if(!m.isInstancedMesh||!m.castShadow)return
    const geom=m.geometry,xyz=geom.attributes.position.array,idx=geom.index?.array
    if(!geom.boundingSphere)geom.computeBoundingSphere()
    const bound=geom.boundingSphere.radius+geom.boundingSphere.center.length()
    if(pts.length<xyz.length)pts=new Float32Array(xyz.length)
    view.multiplyMatrices(light,m.matrixWorld)
    for(let j=0;j<m.count;j++){
      m.getMatrixAt(j,instance)
      const e=cast.multiplyMatrices(view,instance).elements
      const r=bound*instance.getMaxScaleOnAxis()
      if(e[14]+r< -15||e[14]-r>42||abs(e[12]-half)>half+scale*r||abs(e[13]-half)>half+scale*r)continue
      for(let k=0;k<xyz.length;k+=3){
        const x=xyz[k],y=xyz[k+1],z=xyz[k+2]
        pts[k]=e[0]*x+e[4]*y+e[8]*z+e[12]
        pts[k+1]=e[1]*x+e[5]*y+e[9]*z+e[13]
        pts[k+2]=e[2]*x+e[6]*y+e[10]*z+e[14]
      }
      if(idx)for(let k=0;k<idx.length;k+=3)raster(3*idx[k],3*idx[k+1],3*idx[k+2])
      else for(let k=0;k<xyz.length;k+=9)raster(k,k+3,k+6)
    }
  }
  return (camera,direction,depth,image,f)=>{
    if(camera.near>.09||camera.position.y>190)return
    if(center.distanceToSquared(camera.position)>9||prev!==direction||level!==river.position.y){
      center.copy(camera.position);prev=direction;level=river.position.y
      sun.fromArray(direction).normalize()
      right.set(sun.z,0,-sun.x).normalize()
      up.crossVectors(sun,right)
      light.makeBasis(right,up,sun).transpose().multiply(new Matrix4().makeTranslation(-center.x,-center.y,-center.z))
      light.premultiply(new Matrix4().makeScale(scale,scale,1).setPosition(half,half,0))
      map.fill(-Infinity)
      stationary(world)
      shore.set(map)
    }else map.set(shore)
    // 原地望着江时相机不动，旧船影也必须消失。每次从静态深度重画移动组。
    for(const group of movingFleet)group.traverseVisible(caster)
    // 从已经光栅化的逆深度还原三维坐标，比较周围四点，边缘渐淡。
    const e=view.multiplyMatrices(light,camera.matrixWorld).elements
    const {width:w,height:h,data}=image
    for(let j=0;j<h;j++){
      const y=(h*.5-j-.5)/f,x=(.5-w*.5)/f
      let a=e[0]*x+e[4]*y-e[8],b=e[1]*x+e[5]*y-e[9],c=e[2]*x+e[6]*y-e[10]
      for(let i=j*w;i<j*w+w;i++,a+=e[0]/f,b+=e[1]/f,c+=e[2]/f){
        if(depth[i]<.085)continue
        const d=1/depth[i],u=e[12]+a*d,v=e[13]+b*d
        if(u<1||u>size-2||v<1||v>size-2)continue
        const s=floor(u),t=floor(v),k=s+t*size,z=e[14]+c*d+(direction[1]<.5?.117:.062)
        const l=(map[k]>z)*(1-u+s)+(map[k+1]>z)*(u-s)
        const r=(map[k+size]>z)*(1-u+s)+(map[k+size+1]>z)*(u-s)
        const shade=(l*(1-v+t)+r*(v-t))*min(1,(12-d)*.25,u/60,v/60,(size-u)/60,(size-v)/60)
        data[4*i]*=1-.315*shade;data[4*i+1]*=1-.26*shade;data[4*i+2]*=1-.158*shade
      }
    }
  }
}
