import * as T from 'three'
import {ground,islands,radius} from './basin.js'
import {box,detail} from './model.js'
const {abs,sin,hypot}=Math

// 港汊在商埠西岸，止于岛内。不移动江盆和岛岸的控制点。
export const inlets=[{start:-675,end:-579,z:90,half:6},{start:-671,end:-616,z:124,half:4.6},{start:-663,end:-554,z:173,half:14,basin:true}]
export const inWater=(x,z,margin=0)=>inlets.some(p=>x<=p.end+margin&&abs(z-p.z)<p.half+margin)
export const wharf=(x,z)=>x< -568&&z>72&&z<140||x< -540&&z>=140&&z<205
// 在地形自身的 UV 上铺路，坡面和路面共用所有三角形。石阶另建踏面。
export function streets(mesh,i,lots){
  const canvas=document.createElement('canvas')
  const {x,z,w,d}=islands[i],scale=2.5
  const left=x-w-215,north=z-d-145
  canvas.width=(w+215)*2*scale;canvas.height=(d+145)*2*scale
  const ctx=canvas.getContext('2d')
  ctx.scale(scale,scale)
  ctx.translate(-left,-north)
  ctx.fillStyle=i?'#a5985f':'#72834b'
  ctx.fillRect(left,north,canvas.width/scale,canvas.height/scale)
  const line=(path,color,width)=>{
    ctx.strokeStyle=color;ctx.lineWidth=width
    ctx.stroke(path)
  }
  // 树林与院子连续成片，没盖屋的地块不再逐格刷成矩形。
  for(const [u,v] of lots.groves){
    ctx.fillStyle=sin(u+v)>.1?'#496330':'#647a3a'
    ctx.beginPath();ctx.arc(u,v,8,0,2*Math.PI);ctx.fill()
  }
  for(const site of lots.homes){
    ctx.save()
    ctx.translate(site.x,site.z)
    ctx.rotate(-site.angle)
    ctx.fillStyle=i?'#c5a47c':'#ae956e'
    ctx.fillRect(-site.w/2-.42,-3.08,site.w+.84,6.4)
    ctx.fillRect(-1.1,3,2.2,2.55)
    ctx.restore()
  }
  ctx.lineCap='round'
  for(const {a,b,w} of lots.paths){
    const path=new Path2D()
    path.moveTo(...a);path.lineTo(...b)
    line(path,i?'#987855':'#817861',w+.64)
    line(path,w>3?(i?'#ebc794':'#d0b896'):(i?'#d1b28b':'#b4a184'),w)
  }
  for(const site of lots.homes){
    ctx.save()
    ctx.translate(site.x,site.z);ctx.rotate(-site.angle)
    const shadow=ctx.createRadialGradient(0,0,1,0,0,5)
    shadow.addColorStop(0,'#38200cdb');shadow.addColorStop(1,'#38200c00')
    ctx.fillStyle=shadow
    ctx.scale(site.w/6,1)
    ctx.fillRect(-5,-5,10,10)
    ctx.restore()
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
export function flights(i,lots){
  if(i!==0)return
  for(const {a:[x,z],b:[u,v],w,steps} of lots.paths){
    if(!steps)continue
    const length=hypot(u-x,v-z),yaw=-Math.atan2(v-z,u-x)
    const n=Math.ceil(length/.294)
    const width=w>3?1.95:1.17
    const dx=(u-x)/length,dz=(v-z)/length
    for(let m=0;m<n;m++){
      const t=(m+.5)/n,X=x+(u-x)*t,Z=z+(v-z)*t
      if(radius(i,X,Z)>.973)continue
      const rise=abs(ground(i,X+dx,Z+dz)-ground(i,X-dx,Z-dz))
      if(rise<.32||rise>1.48)continue
      const h=ground(i,X,Z)
      detail(()=>box(X,h-.042,Z,length/n+.005,.36,width,m%5?0xb5a287:0x9c8c79,yaw))
    }
  }
}
