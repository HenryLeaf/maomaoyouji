import * as T from 'three'
import {ground,islands,radius} from './basin.js'
import {box,detail} from './model.js'
const {abs,sin,cos,floor,hypot,PI}=Math

// 两条港汊在商埠西岸，止于岛内。不移动江盆和岛岸的控制点。
export const inlets=[{start:-675,end:-579,z:90,half:6},{start:-671,end:-616,z:124,half:4.6}]
export const inWater=(x,z,margin=0)=>inlets.some(p=>x<=p.end+margin&&abs(z-p.z)<p.half+margin)
export const wharf=(x,z)=>x< -568&&z>72&&z<140
export function grid(i,j,k){
  const {x,z}=islands[i]
  const wave=i===0?1:.52
  return [x+k*10.6+4*floor(k/8)+2*sin(j*.11)+1.7*sin(j*.38)+wave*(6*sin((j-8)*.14)+3*sin(j*.28)),
    z+j*9.26+3*floor(j/9)+2.7*sin(k*.13)+.6*cos(k*.4)+wave*(6*sin((k+4)*.21)+3*sin((k+4)*.39))]
}
export function lane(i,j,k,across=false){
  const a=grid(i,j,k),b=grid(i,j+(across?0:1),k+(across?1:0))
  return [(a[0]+b[0])/2,(a[1]+b[1])/2]
}
const streetSide=(i,j,k)=>(j+1)%9===0?0:j%9===0?PI:(j+floor(k/8)+i)%2===0?0:PI
export function heading(i,j,k){
  const [u,v]=grid(i,j,k-1),[x,z]=grid(i,j,k+1)
  return streetSide(i,j,k)-Math.atan2(z-v,x-u)
}

// 在地形自身的 UV 上铺路，坡面和路面共用所有三角形。石阶另建踏面。
export function streets(mesh,i,lots){
  const canvas=document.createElement('canvas')
  const {x,z,w,d}=islands[i],scale=2.5
  const left=x-w-215,north=z-d-145
  canvas.width=(w+215)*2*scale;canvas.height=(d+145)*2*scale
  const ctx=canvas.getContext('2d')
  ctx.scale(scale,scale)
  ctx.translate(-left,-north)
  ctx.fillStyle=i?'#b99669':'#70834d'
  ctx.fillRect(left,north,canvas.width/scale,canvas.height/scale)
  const line=(path,color,width)=>{
    ctx.strokeStyle=color;ctx.lineWidth=width
    ctx.stroke(path)
  }
  for(const site of [...lots.gardens,...lots.homes]){
    ctx.save()
    ctx.translate(site.x,site.z)
    ctx.rotate(-site.angle)
    ctx.fillStyle=site.garden?(i?'#879058':'#7f914f'):(i?'#c5a47c':'#ae956e')
    ctx.fillRect(-site.w/2-.42,-3.08,site.w+.84,6.4)
    if(!site.garden)ctx.fillRect(-1.1,3,2.2,2.55)
    ctx.restore()
  }
  const rows=Math.ceil(d*.13),cols=Math.ceil(w*.15)
  for(const across of [true,false]){
    const outer=across?cols:rows,inner=across?rows:cols
    for(let a=-outer;a<=outer;a++){
      const path=new Path2D(),major=(a+1)%(across?8:9)===0
      const width=major?(across?3.58:4.52):across?1.08:2.12
      let pen=false
      for(let b=-inner;b<=inner;b++){
        const [u,v]=across?lane(i,b,a,true):lane(i,a,b)
        if(radius(i,u,v)>.995||(!major&&across&&cos(a*.52+b*.26)>.74)){
          pen=false;continue
        }
        if(pen)path.lineTo(u,v)
        else path.moveTo(u,v)
        pen=true
      }
      line(path,i?'#987855':'#817861',width+.82)
      line(path,major?(i?'#ebc794':'#d0b896'):(i?'#d1b28b':'#b4a184'),width)
    }
  }
  const uv=[],positions=mesh.geometry.attributes.position
  for(let j=0;j<positions.count;j++){
    uv.push((positions.getX(j)-left)*scale/canvas.width,1-(positions.getZ(j)-north)*scale/canvas.height)
  }
  mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  mesh.material.map=map
  // 接近街面时可读出错缝石板，远处退回路幅本身。
  mesh.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 paving;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npaving=position;')
    shader.fragmentShader='varying vec3 paving;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      diffuseColor.rgb=mix(vec3(.24,.17,.12),diffuseColor.rgb,smoothstep(1.43,2.14,paving.y));
      vec2 p=paving.xz/vec2(.75,.41);
      p.x+=.5*mod(floor(p.y),2.);
      vec2 margin=abs(fract(p)-.5);
      float near=1.-smoothstep(12.,44.,distance(cameraPosition,paving));
      float joint=smoothstep(.465,.5,max(margin.x,margin.y));
      float tone=fract(sin(dot(floor(p),vec2(27.19,53.51)))*4285.46);
      diffuseColor.rgb*=1.+near*smoothstep(.0,.13,diffuseColor.r-diffuseColor.g)*(.13*(tone-.5)-.21*joint);
    `)
  }
}
export function flights(i){
  if(i!==0)return
  // 沿主要横街分段铺阶，陡坡把长跑道折成短段，旁侧保留坡路。
  for(let j=-64;j<65;j++)for(let k=-49;k<49;k++){
    if((j+1)%9!==0&&j%5!==3)continue
    const [x,z]=lane(i,j,k),[u,v]=lane(i,j,k+1)
    if(radius(i,x,z)>.965||radius(i,u,v)>.965)continue
    const rise=ground(i,u,v)-ground(i,x,z)
    if(abs(rise)<.9||abs(rise)>6.9)continue
    const length=hypot(u-x,v-z),yaw=-Math.atan2(v-z,u-x)
    const n=Math.ceil(Math.max(length/.31,abs(rise)/.13))
    const width=(j+1)%9===0?1.78:1.16
    detail(()=>{
      for(let m=0;m<n;m++){
        const t=(m+.5)/n,X=x+(u-x)*t,Z=z+(v-z)*t
        const h=ground(i,X,Z)
        box(X,h-.042,Z,length/n+.005,.36,width,m%5?0xb5a287:0x9c8c79,yaw)
      }
    })
  }
}
