// 光栅化和近面裁剪沿用同仓库的两江城/software.js。这里按衔蝉城的实例材质、窗纸和四时光照绘制。
// 不具备 WebGL 2 时，沿用同一场景、相机和实例矩阵，在 Canvas 2D 上光栅化。
// 只在移动或切景时绘图，按投影大小剔除细小物件。
import {Matrix4,Vector3,Frustum,DoubleSide,BackSide} from 'three'


const {abs,min,max,sqrt,ceil,floor,sin}=Math
const clamp=x=>min(1,max(0,x))
const tones=[
  [0x6184ba,0xfde7c9,0x397984,0xe69776,1.12,.93,.82,[.84,.46,.4]],
  [0x5fa8ce,0xfff6e0,0x347784,0x5799aa,1,.99,.95,[-.55,.86,.56]],
  [0x646a99,0xf9b88c,0x405d7d,0xdf8a58,1.14,.77,.57,[-.92,.32,.36]],
  [0x0c142b,0x35537d,0x10213e,0x304e6f,.33,.41,.56,[-.64,.55,-.73]]
]
const rgb=c=>[c>>16,c>>8&255,c&255]
const pack=(r,g,b)=>0xff000000|min(255,b)<<16|min(255,g)<<8|min(255,r)
const mix=(a,b,t)=>pack(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t)
const srgb=Array.from({length:4096},(_,i)=>255*(i<13?12.92*i/4095:1.055*(i/4095)**(1/2.4)-.055))
const byte=x=>srgb[min(4095,x*4095|0)]
const waves=Array.from({length:1024},(_,i)=>sin(i*Math.PI/512))

// 天空及水平江面也参与深度测试。
function background(camera,light,image,depth,f,tide){
  const {width:w,height:h,data}=image,colors=new Uint32Array(data.buffer)
  const [top,fog,riverA,riverB]=tones[light].slice(0,4).map(rgb)
  const m=camera.matrixWorld.elements,eye=camera.position,level=eye.y-tide
  const heading=m[8]*.65-m[10]*.35
  for(let j=0;j<h;j++){
    const y=(h*.5-j-.5)/f,dy=m[5]*y-m[9]
    const start=j*w,end=start+w
    if(dy>=0){
      colors.fill(mix(fog,top,clamp(dy*1.6)**.62),start,end)
      depth.fill(0,start,end)
      continue
    }
    const z=-level/dy,across=z/f,far=clamp((z-eye.y-350)/4700)
    depth.fill(1/z,start,end)
    const baseX=eye.x+(m[4]*y-m[8])*z,baseZ=eye.z+(m[6]*y-m[10])*z
    let x=baseX-(w*.5-.5)*across*m[0],v=baseZ-(w*.5-.5)*across*m[2]
    const sky=clamp(.55+dy)*.72+far*.46
    for(let i=start;i<end;i++,x+=across*m[0],v+=across*m[2]){
      const broad=waves[(v*5+x*.63)&1023]+waves[(v*3-x*1.52)&1023]
      const fine=waves[(v*768+x*177)&1023]+waves[(v*595-x*92)&1023]
      const glint=max(0,fine-1.63)*(.31+heading*.15)*clamp(1-across)
      const t=clamp(.35+broad*.084+.32*clamp((v-290-x*.23)/420)+fine*.037*clamp(1-across))
      const l=clamp(sky+glint)
      const a=(1-l)*(1-t),b=(1-l)*t
      colors[i]=pack(riverA[0]*a+riverB[0]*b+fog[0]*l,riverA[1]*a+riverB[1]*b+fog[1]*l,riverA[2]*a+riverB[2]*b+fog[2]*l)
    }
  }
}

export function softwareRenderer(){
  const domElement=document.createElement('canvas')
  const ctx=domElement.getContext('2d',{alpha:false})
  const view=new Matrix4(),mv=new Matrix4(),instance=new Matrix4(),frustum=new Frustum()
  const sun=new Vector3(),up=new Vector3(),moon=new Vector3()
  const scratch=new Map()
  let w,h,f,near,image,depth,pixels
  let wall,night,seed,r,g,blue,veilR,veilG,veilB,fabric
  const swatches=new WeakMap()
  function setSize(width,height){
    const scale=min(1.5,sqrt(790000/(width*height)))
    w=domElement.width=max(1,Math.round(width*scale))
    h=domElement.height=max(1,Math.round(height*scale))
    domElement.style.width=width+'px'
    domElement.style.height=height+'px'
    image=ctx.createImageData(w,h)
    depth=new Float32Array(w*h)
    pixels=new Uint32Array(image.data.buffer)
  }

  // 顶点连续存放相机坐标、纹理坐标、屏幕坐标、逆深度以及裁剪标记。
  function project(p,i){
    const q=1/p[i+2]
    p[i+5]=w*.5+p[i]*f*q
    p[i+6]=h*.5-p[i+1]*f*q
    p[i+7]=q
  }
  function intersect(p,o,a,b){
    const t=(near-p[a+2])/(p[b+2]-p[a+2])
    for(let k=0;k<5;k++)p[o+k]=p[a+k]+(p[b+k]-p[a+k])*t
    p[o+2]=near
    project(p,o)
  }
  // 以像素中心取样，插值 1/z、u/z 和 v/z。薄板和窗格不会因绘制次序而翻面。
  function triangle(p,a,b,c){
    if(p[a+6]>p[b+6]){const t=a;a=b;b=t}
    if(p[b+6]>p[c+6]){const t=b;b=c;c=t}
    if(p[a+6]>p[b+6]){const t=a;a=b;b=t}
    const ax=p[a+5],ay=p[a+6],bx=p[b+5],by=p[b+6],cx=p[c+5],cy=p[c+6]
    const y0=max(0,ceil(ay-.5)),y1=min(h,ceil(cy-.5))
    if(y0>=y1||max(ax,bx,cx)<.5||min(ax,bx,cx)>=w)return
    const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay)
    if(abs(det)<.025)return
    const iz=p[a+7],jz=p[b+7],kz=p[c+7]
    const dx1=(cy-ay)/det,dx2=(ay-by)/det,dy1=(ax-cx)/det,dy2=(bx-ax)/det
    const zx=(jz-iz)*dx1+(kz-iz)*dx2,zy=(jz-iz)*dy1+(kz-iz)*dy2
    const u0=p[a+3]*iz,v0=p[a+4]*iz
    const u1=p[b+3]*jz-u0,v1=p[b+4]*jz-v0,u2=p[c+3]*kz-u0,v2=p[c+4]*kz-v0
    const ux=u1*dx1+u2*dx2,uy=u1*dy1+u2*dy2,vx=v1*dx1+v2*dx2,vy=v1*dy1+v2*dy2
    const ab=(bx-ax)/(by-ay),ac=(cx-ax)/(cy-ay),bc=(cx-bx)/(cy-by)
    const color=pack(r+veilR,g+veilG,blue+veilB)
    for(let y=y0;y<y1;y++){
      const t=y+.5-ay,e=ax+ac*t,l=y+.5<by?ax+ab*t:bx+bc*(y+.5-by)
      const first=max(0,ceil(min(l,e)-.5)),last=min(w,ceil(max(l,e)-.5))
      const s=first+.5-ax
      let z=iz+zx*s+zy*t
      for(let i=y*w+first,end=y*w+last;i<end;i++,z+=zx){
        if(z<=depth[i])continue
        depth[i]=z
        pixels[i]=color
        if(!wall&&!fabric)continue
        const u=(u0+ux*s+uy*t+ux*(i-y*w-first))/z
        const v=(v0+vx*s+vy*t+vx*(i-y*w-first))/z
        if(fabric){
          const j=(min(fabric.height-1,max(0,v|0))*fabric.width+min(fabric.width-1,max(0,u|0)))*4
          const buf=fabric.data
          pixels[i]=pack(r*buf[j]/255+veilR,g*buf[j+1]/255+veilG,blue*buf[j+2]/255+veilB)
          continue
        }
        if(abs(u-floor(u)-.5)>.32||abs(v-floor(v)-.5)>.218)continue
        const lit=sin(seed+floor(v)*15+floor(u)*7)>.02
        pixels[i]=night&&lit?0xff62b6ff:night?0xff252123:lit?0xff708595:0xff484441
      }
    }
  }
  // 跨过近裁剪面的三角形裁成三角形或四边形。贴近地面、屋檐时不能整片消失。
  function clipped(p,a,b,c,n){
    const A=p[a+2]<near,B=p[b+2]<near,C=p[c+2]<near
    if(A&&B&&C)return
    if(A===B){const t=c;c=b;b=a;a=t}
    else if(A===C){const t=a;a=b;b=c;c=t}
    intersect(p,n,a,b)
    intersect(p,n+9,a,c)
    if(p[a+2]>=near)triangle(p,a,n,n+9)
    else{triangle(p,n,b,c);triangle(p,n,c,n+9)}
  }

  function render(world,camera,light,tide,wet,shower=0,exposure=0){
    night=light===3
    camera.updateMatrixWorld()
    world.updateMatrixWorld()
    f=h*.5*camera.projectionMatrix.elements[5]
    near=camera.near
    const tone=tones[light],fog=rgb(tone[1])
    const altitude=camera.position.y,range=610+max(0,altitude-20)*5
    sun.fromArray(tone[7]).transformDirection(camera.matrixWorldInverse)
    up.set(0,1,0).transformDirection(camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const fires=[]
    world.traverseVisible(m=>{
      if(m.isPointLight&&m.intensity>0){
        const source=m.position.clone().applyMatrix4(camera.matrixWorldInverse)
        source.power=Math.min(1,m.intensity/10)
        fires.push(source)
      }
    })
    background(camera,light,image,depth,f,tide)
    if(night){
      moon.set(.245,.30,-1).transformDirection(camera.matrixWorldInverse)
      if(moon.z<-.22){
        const cx=w*.5-moon.x*f/moon.z,cy=h*.5+moon.y*f/moon.z,radius=-f*.023/moon.z
        for(let j=max(0,floor(cy-radius));j<min(h,cy+radius);j++){
          for(let i=max(0,floor(cx-radius));i<min(w,cx+radius);i++){
            if((i-cx)**2+(j-cy)**2<radius*radius)pixels[j*w+i]=0xfffff4ec
          }
        }
      }
    }
    world.traverseVisible(m=>{
      if(!m.isMesh||!m.material.visible||m.material.isShaderMaterial||m.material.transparent||!frustum.intersectsObject(m))return
      const geom=m.geometry,attr=geom.attributes,position=attr.position.array
      const uv=attr.uv?.array,colors=attr.color?.array,index=geom.index?.array
      const vertices=attr.position.count,n=vertices*9
      if(!scratch.has(n))scratch.set(n,new Float64Array(n+18))
      const p=scratch.get(n),count=index?index.length:vertices
      const inst=m.isInstancedMesh,mat=m.material,doubled=mat.side===DoubleSide
      const lit=mat.isMeshBasicMaterial,post=geom.type==='CylinderGeometry'
      if(mat.map?.isCanvasTexture&&!swatches.has(mat.map)){
        const cloth=mat.map.image
        swatches.set(mat.map,cloth.getContext('2d').getImageData(0,0,cloth.width,cloth.height))
      }
      fabric=swatches.get(mat.map)
      const windows=mat.defines?.PAPER_WINDOWS,tiles=mat.defines?.WET_TILE
      const tint=m.instanceColor?.array
      if(!geom.boundingSphere)geom.computeBoundingSphere()
      const radius=geom.boundingSphere.radius+geom.boundingSphere.center.length()
      view.multiplyMatrices(camera.matrixWorldInverse,m.matrixWorld)
      for(let id=0;id<(inst?m.count:1);id++){
        if(inst){
          m.getMatrixAt(id,instance)
          mv.multiplyMatrices(view,instance)
        }else mv.copy(view)
        const e=mv.elements,z=-e[14]
        let size=Infinity
        if(inst){
          const bound=radius*instance.getMaxScaleOnAxis()
          if(z+bound<near||z-bound>range||abs(e[12])>w*.5*z/f+bound*2.6||abs(e[13])>h*.5*z/f+bound*2)continue
          size=bound*f/max(near,z)
          if(size<(lit?.795:tiles?2.4:1.28)||post&&Math.hypot(e[0],e[1],e[2])*f/z<.23&&z>bound)continue
        }
        wall=windows&&size>5
        if(wall)seed=instance.elements[12]*.49+instance.elements[14]*.78
        const cr=tint?byte(tint[id*3]):byte(mat.color.r),cg=tint?byte(tint[id*3+1]):byte(mat.color.g),cb=tint?byte(tint[id*3+2]):byte(mat.color.b)
        const shade=wet&&inst&&instance.elements[12]<-135?.69:1
        for(let k=0,i=0;k<vertices;k++,i+=9){
          const x=position[k*3],y=position[k*3+1],v=position[k*3+2]
          const X=p[i]=e[0]*x+e[4]*y+e[8]*v+e[12]
          const Y=p[i+1]=e[1]*x+e[5]*y+e[9]*v+e[13]
          const Z=p[i+2]=-(e[2]*x+e[6]*y+e[10]*v+e[14])
          p[i+8]=(Z<near?1:0)|(X*f< -w*.5*Z?2:0)|(X*f>w*.5*Z?4:0)|(Y*f< -h*.5*Z?8:0)|(Y*f>h*.5*Z?16:0)
          if(Z>=near)project(p,i)
          if(fabric){
            p[i+3]=uv[k*2]*(fabric.width-1)
            p[i+4]=(1-uv[k*2+1])*(fabric.height-1)
          }else if(wall){
            p[i+3]=uv[k*2]*5
            p[i+4]=(1-uv[k*2+1])*instance.elements[5]/2.68
          }
        }
        for(let k=0;k<count;k+=3){
          const a=9*(index?index[k]:k),b=9*(index?index[k+1]:k+1),c=9*(index?index[k+2]:k+2)
          if(p[a+8]&p[b+8]&p[c+8])continue
          const dx=p[b]-p[a],dy=p[b+1]-p[a+1],dz=p[a+2]-p[b+2]
          const ex=p[c]-p[a],ey=p[c+1]-p[a+1],ez=p[a+2]-p[c+2]
          let nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex
          if(nx*p[a]+ny*p[a+1]-nz*p[a+2]>=0){
            if(!doubled&&mat.side!==BackSide)continue
            nx=-nx;ny=-ny;nz=-nz
          }else if(mat.side===BackSide)continue
          const norm=sqrt(nx*nx+ny*ny+nz*nz)
          if(norm<1e-12)continue
          const sky=(nx*up.x+ny*up.y+nz*up.z)/norm
          const direct=max(0,(nx*sun.x+ny*sun.y+nz*sun.z)/norm)
          const dist=(p[a+2]+p[b+2]+p[c+2])/3
          const haze=clamp((dist-max(75,altitude*1.44))/(inst?range*1.67:4600))
          const value=(.68+.14*sky+.4*direct)*(1-haze)*shade
          veilR=fog[0]*haze;veilG=fog[1]*haze;veilB=fog[2]*haze
          r=cr;g=cg;blue=cb
          if(colors){
            const q=a/3
            r=byte(colors[q]);g=byte(colors[q+1]);blue=byte(colors[q+2])
          }
          if(lit&&inst){r=255;g=night?177:128;blue=night?69:48}
          if(!lit){
            let fire=0
            if(fires.length&&dist<55){
              const x=(p[a]+p[b]+p[c])/3,y=(p[a+1]+p[b+1]+p[c+1])/3
              for(const source of fires){
                const d2=(source.x-x)**2+(source.y-y)**2+(source.z+dist)**2
                if(d2<36)fire+=source.power*(2.6/(1.1+d2)-.07)
              }
            }
            fire=fire/(1+fire*(night?.36:1.65))
            r*=value*(tone[4]+fire)
            g*=value*(tone[5]+fire*.38)
            blue*=value*(tone[6]+fire*.09)
          }
          if((p[a+8]|p[b+8]|p[c+8])&1)clipped(p,a,b,c,n)
          else triangle(p,a,b,c)
        }
      }
    })
    // Keep the compatibility view static between inputs. Fade distant roofs
    // first and use the same shelters as the ambient track.
    if(shower>0){
      const [red,green,blue]=rgb(night?0x354565:0xbac0d6)
      for(let j=0;j<depth.length;j++){
        const haze=shower*(.105+.81/(1+460*depth[j]*depth[j]))
        const k=j*4,d=image.data
        d[k]+=(red-d[k])*haze
        d[k+1]+=(green-d[k+1])*haze
        d[k+2]+=(blue-d[k+2])*haze
      }
    }
    ctx.putImageData(image,0,0)
    if(shower*exposure>0){
      ctx.save()
      ctx.strokeStyle='rgba(220,228,255,'+.28*shower*exposure+')'
      ctx.beginPath()
      for(let i=1;i<w*h/580;i++){
        const x=w*((i*.75487766)%1),y=h*((i*.56984029)%1),r=3+i%12
        ctx.moveTo(x,y);ctx.lineTo(x-.083*r,y+r)
      }
      ctx.stroke()
      ctx.restore()
    }
  }
  return {domElement,setSize,render,shadowMap:{}}
}
