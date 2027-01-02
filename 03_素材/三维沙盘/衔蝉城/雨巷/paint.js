import * as T from 'three'
import {atmosphere,fragment,vertex} from '../../../../skill/m3d/05_技术实践/可复用代码与测试/雨巷/storm.mjs'
import {softwareRenderer} from '../software.js'
import {inside} from '../../../../skill/m3d/05_技术实践/可复用代码与测试/雨巷/rain.mjs'
function texture(){
 const data=new Uint8Array(256*256*4)
 let seed=8713
 for(let i=0;i<data.length;i++)data[i]=(seed=seed*16807%2147483647)%256
 const tex=new T.DataTexture(data,256,256)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
function silk({x,n,h,w,r,text,c,background},soft){
 const surface=document.createElement('canvas');surface.width=256;surface.height=512
 const g=surface.getContext('2d'),hex=v=>'#'+v.toString(16).padStart(6,'0')
 g.fillStyle=hex(background);g.fillRect(0,0,256,512)
 g.strokeStyle=g.fillStyle=hex(c);g.lineWidth=4;g.strokeRect(12,14,232,484)
 g.lineWidth=1;g.strokeRect(21,22,214,468)
 g.font='bold 161px KaiTi, STKaiti, "Noto Serif CJK SC",serif'
 g.textAlign='center';g.textBaseline='middle'
 Array.from(text).forEach((ch,i)=>g.fillText(ch,128,236+(i-(text.length-1)*.5)*193,189))
 g.fillRect(110,438,36,5)
 const tex=new T.CanvasTexture(surface);tex.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshBasicMaterial({map:tex,color:soft?0xffffff:0x997982,side:T.DoubleSide})
 const m=new T.Mesh(new T.PlaneGeometry(w,r,8,16),mat)
 m.position.set(x,h-r/2,-n)
 return m
}
function halo(){
 const cv=document.createElement('canvas');cv.width=cv.height=128
 const ctx=cv.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [t,a] of [[0,1],[.119,.655],[.26,.235],[.5,.069],[.75,.018],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 return new T.CanvasTexture(cv)
}
export function painting(scene){
 const canvas=document.createElement('canvas')
 let renderer
 try{
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})
  if(gl)renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
 }catch{}
 const soft=!renderer
 if(soft)renderer=softwareRenderer()
  else renderer.setOpaqueSort((a,b)=>a.renderOrder-b.renderOrder||a.z-b.z||a.id-b.id)
 const rt=new T.WebGLRenderTarget(640,360,{depthBuffer:true})
 const virtual=new T.PerspectiveCamera()
 const uni={}
 const lamps=Array.from({length:10},()=>new T.Vector4(0,0,0,0))
 for(const [key,value] of Object.entries({clock:0,mode:0,grain:texture(),wet:1,lamps,
   pool:rt.texture,silver:false,surface:0,mirror:new T.Matrix4()}))uni[key]={value}
 const mat=(defines={})=>new T.ShaderMaterial({uniforms:uni,vertexColors:true,side:T.DoubleSide,vertexShader:vertex,fragmentShader:fragment,defines})
 const main=soft?new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}):mat()
 const hair=mat({CAT:1})
 const rgb=v=>new T.Color(v)[soft?'clone':'convertLinearToSRGB']().toArray()
 const fur=m=>{if(!soft)m.material=hair}
 const sky=new T.Mesh(new T.SphereGeometry(118,32,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:uni,
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}',
  fragmentShader:atmosphere+'varying vec3 dir;void main(){gl_FragColor=vec4(air(normalize(dir)),1.);}'
 }))
 sky.frustumCulled=false;sky.renderOrder=-3;scene.add(sky)
 let tick=-1
 const shades=[]
 function shade(x,n,h,size){shades.push([x,n,h,size])}
 function prepare(world){
  const glow=halo()
  const mask=new Uint8Array(60*260)
  for(let j=0;j<mask.length;j++){
   const x=j%60*.1-2.95,n=Math.floor(j/60)*.16-7.92
   mask[j]=world.cover.some(a=>inside(x,n,a))?0:255
  }
  const exp=new T.DataTexture(mask,60,260,T.RedFormat)
  exp.minFilter=exp.magFilter=T.LinearFilter;exp.needsUpdate=true
  uni.exposureMap={value:exp}
  uni.exposureBounds={value:new T.Vector4(-3,-8,6,41.6)}
  if(!soft){
   for(const [x,n,h,r] of world.lights){
    const m=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff421d,blending:T.AdditiveBlending,transparent:true,opacity:.49,depthWrite:false}))
    m.position.set(x,h,-n);m.scale.setScalar(r*1.32)
    scene.add(m)
    m.onBeforeRender=(ren,sc,cam)=>{m.material.opacity=.55*Math.max(0,1-m.position.distanceTo(cam.position)/16)}
   }
   for(const [x,n,h,size] of shades){
    const shadow=new T.Mesh(new T.PlaneGeometry(.99*size,.86*size),new T.MeshBasicMaterial({map:glow,color:0x0a0609,transparent:true,opacity:.9,depthWrite:false}))
    shadow.position.set(x,h+.002,-n);shadow.rotation.x=-Math.PI/2;shadow.layers.set(2);scene.add(shadow)
   }
  }
  const banners=world.signs.map(s=>silk(s,soft))
  scene.add(...banners)
  function render(cam,t,mode,wet,level,changed){
   uni.clock.value=t;uni.mode.value=mode;uni.wet.value=wet
   for(const b of banners){
    b.rotation.y=cam.position.z<b.position.z?Math.PI:0
    const p=b.geometry.attributes.position
    for(let i=0;i<p.count;i++){
     const x=p.getX(i),u=1-b.geometry.attributes.uv.getY(i)
     p.setZ(i,u*(.025*Math.sin(t*1.73+x*9+u*3)+.015*Math.sin(u*7+x*20))+.005*Math.sin(x*60))
    }
    p.needsUpdate=true
   }
   if(soft){cam.updateMatrixWorld();renderer.render(scene,cam,[0,3,2][mode],-18,wet);return}
   const eye=cam.position
   const dist=([x,n,y])=>(eye.x-x)**2+(eye.y-y)**2+(eye.z+n)**2
   const near=world.lights.slice().sort((a,b)=>dist(a)-dist(b))
   for(let i=0;i<10;i++){
    const [x,n,y,r]=near[i]
    lamps[i].set(x,y,-n,r)
   }
   cam.updateMatrixWorld()
   if(changed||tick<0||t-tick>.55){
    virtual.copy(cam)
    virtual.layers.set(0);virtual.layers.enable(1)
    virtual.position.y=2*level-eye.y
    virtual.rotation.set(-cam.rotation.x,cam.rotation.y,0,'YXZ')
    virtual.updateMatrixWorld()
    // Clip reflections at the current landing using the oblique near plane.
    const plane=new T.Plane(new T.Vector3(0,1,0),.012-level).applyMatrix4(virtual.matrixWorldInverse)
    const clip=new T.Vector4(...plane.normal.toArray(),plane.constant)
    const mat=virtual.projectionMatrix.elements
    const q=new T.Vector4(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(virtual.projectionMatrixInverse)
    if(clip.dot(q)>.001){
     clip.multiplyScalar(2/clip.dot(q))
     mat[2]=clip.x;mat[6]=clip.y;mat[10]=clip.z+1;mat[14]=clip.w
     virtual.projectionMatrixInverse.copy(virtual.projectionMatrix).invert()
    }
    uni.mirror.value.multiplyMatrices(virtual.projectionMatrix,virtual.matrixWorldInverse)
    uni.surface.value=level;uni.silver.value=true;uni.pool.value=null
    renderer.setRenderTarget(rt);renderer.render(scene,virtual);renderer.setRenderTarget(null)
    uni.pool.value=rt.texture;uni.silver.value=false;tick=t
   }
   renderer.render(scene,cam)
  }
  return render
 }
 function size(w,h,budget=1820000){
  if(!soft)renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(budget/(w*h))))
  renderer.setSize(w,h)
  const k=Math.min(.65,Math.sqrt(Math.min(410000,budget*.38)/(w*h)))
  rt.setSize(Math.round(k*w),Math.round(k*h));tick=-1
 }
 return {renderer,uni,main,soft,rgb,fur,shade,prepare,size}
}
