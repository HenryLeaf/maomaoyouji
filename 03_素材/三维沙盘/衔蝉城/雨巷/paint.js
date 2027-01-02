import * as T from 'three'
import {atmosphere,fragment,vertex} from '../../../../skill/m3d/05_技术实践/可复用代码与测试/雨巷/storm.mjs'
import {m} from './anchor.js'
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
 const glyphs=Array.from(text),step=Math.min(193,390/glyphs.length)
 g.font='bold '+Math.floor(step*.84)+'px KaiTi, STKaiti, "Noto Serif CJK SC",serif'
 g.textAlign='center';g.textBaseline='middle'
 glyphs.forEach((ch,i)=>g.fillText(ch,128,232+(i-(glyphs.length-1)*.5)*step,189))
 if(text.includes('盞')){
  // The paw on a blue flag identifies the shop even when the writing folds away.
  for(const [a,b,u,v] of [[128,457,17,10],[108,442,5,7],[121,434,5,7],[135,434,5,7],[148,442,5,7]]){
   g.beginPath();g.ellipse(a,b,u,v,0,0,2*Math.PI);g.fill()
  }
 }else g.fillRect(110,444,36,5)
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
export function painting(scene,renderer,soft){
 const {x,y,z}=scene.position
 const localFrame=new T.Vector4(x,y,z,m)
 const rt=new T.WebGLRenderTarget(640,360,{depthBuffer:true})
 const virtual=new T.PerspectiveCamera()
 const uni={}
 const lamps=Array.from({length:10},()=>new T.Vector4(0,0,0,0))
 for(const [key,value] of Object.entries({localFrame,clock:0,mode:0,grain:texture(),wet:1,lamps,
   pool:rt.texture,surface:0,mirror:new T.Matrix4()}))uni[key]={value}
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
 const lastView=new T.Matrix4()
 const shades=[]
 function shade(x,n,h,size){shades.push([x,n,h,size])}
 const eye=new T.Vector3()
 function prepare(world){
  const glow=halo()
  const mask=new Uint8Array(60*320)
  for(let j=0;j<mask.length;j++){
   const x=j%60*.1-2.95,n=Math.floor(j/60)*.16-2.92
   mask[j]=world.cover.some(a=>inside(x,n,a))?0:255
  }
  const exp=new T.DataTexture(mask,60,320,T.RedFormat)
  exp.minFilter=exp.magFilter=T.LinearFilter;exp.needsUpdate=true
  uni.exposureMap={value:exp}
  uni.exposureBounds={value:new T.Vector4(-3,-3,6,51.2)}
  if(!soft){
   for(const [x,n,h,r] of world.lights){
    const m=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff421d,blending:T.AdditiveBlending,transparent:true,opacity:.49,depthWrite:false}))
    m.position.set(x,h,-n);m.scale.setScalar(r*1.32)
    scene.add(m)
    m.onBeforeRender=(ren,sc,cam)=>{m.material.opacity=.55*Math.max(0,1-m.position.distanceTo(eye)/16)}
   }
   for(const [x,n,h,size] of shades){
    const shadow=new T.Mesh(new T.PlaneGeometry(.99*size,.86*size),new T.MeshBasicMaterial({map:glow,color:0x0a0609,transparent:true,opacity:.9,depthWrite:false}))
    shadow.position.set(x,h+.002,-n);shadow.rotation.x=-Math.PI/2;shadow.layers.set(2);scene.add(shadow)
   }
  }
  const banners=world.signs.map(s=>silk(s,soft))
  scene.add(...banners)
  function render(cam,t,mode,wet,level,changed){
   eye.copy(cam.position).sub(scene.position).multiplyScalar(m)
   sky.visible=wet>0
   uni.clock.value=t;uni.mode.value=mode;uni.wet.value=wet
   for(const b of banners){
    b.rotation.y=eye.z<b.position.z?Math.PI:0
    const p=b.geometry.attributes.position
    for(let i=0;i<p.count;i++){
     const x=p.getX(i),u=1-b.geometry.attributes.uv.getY(i)
     p.setZ(i,u*(.025*Math.sin(t*1.73+x*9+u*3)+.015*Math.sin(u*7+x*20))+.005*Math.sin(x*60))
    }
    p.needsUpdate=true
   }
   if(soft)return
   const dist=([x,n,y])=>(eye.x-x)**2+(eye.y-y)**2+(eye.z+n)**2
   const near=world.lights.slice().sort((a,b)=>dist(a)-dist(b))
   for(let i=0;i<10;i++){
    const [x,n,y,r]=near[i]
    lamps[i].set(x,y,-n,r)
   }
   cam.updateMatrixWorld()
   if(wet>0&&(changed||!lastView.equals(cam.matrixWorld)||tick<0||t-tick>.55)){
    lastView.copy(cam.matrixWorld)
    const surface=level/m+scene.position.y
    virtual.copy(cam)
    virtual.layers.set(0);virtual.layers.enable(1)
    virtual.position.y=2*surface-cam.position.y
    const angles=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
    virtual.rotation.set(-angles.x,angles.y,0,'YXZ')
    virtual.updateMatrixWorld()
    // Clip reflections at the current landing using the oblique near plane.
    const plane=new T.Plane(new T.Vector3(0,1,0),.012-surface).applyMatrix4(virtual.matrixWorldInverse)
    const clip=new T.Vector4(...plane.normal.toArray(),plane.constant)
    const mat=virtual.projectionMatrix.elements
    const q=new T.Vector4(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(virtual.projectionMatrixInverse)
    if(clip.dot(q)>.001){
     clip.multiplyScalar(2/clip.dot(q))
     mat[2]=clip.x;mat[6]=clip.y;mat[10]=clip.z+1;mat[14]=clip.w
     virtual.projectionMatrixInverse.copy(virtual.projectionMatrix).invert()
    }
    uni.mirror.value.multiplyMatrices(virtual.projectionMatrix,virtual.matrixWorldInverse)
    uni.surface.value=level;uni.pool.value=null
    renderer.setRenderTarget(rt);renderer.render(scene,virtual);renderer.setRenderTarget(null)
    uni.pool.value=rt.texture;tick=t
   }
  }
  return render
 }
 function size(w,h){
  const k=Math.min(.57,Math.sqrt(310000/(w*h)))
  rt.setSize(Math.round(k*w),Math.round(k*h));tick=-1
 }
 return {main,soft,rgb,fur,shade,prepare,size,uni}
}
