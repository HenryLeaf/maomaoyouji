import * as T from 'three'
import {part,local,register,surface,detail} from './model.js'
import {standardCat} from './vessels.js'

const white=0xffefd2,ink=0x312b2a,orange=0xf29a46
const coats=[
  // 底毛，斑纹，足尖，左耳，右耳
  [orange,0xb7491d,white,orange,orange],
  [0x998472,0x483833,white,0x604f42,0x604f42],
  [white,ink,white,ink,ink],
  [white,orange,white,ink,orange],
  [0xfff4dc,0xfff4dc,0xfff4dc,white,white],
  [0x363037,0x363037,0x363037,ink,ink],
  [0xadb5bc,0x526175,white,0x526175,0x526175],
  [white,0xce6c2d,white,0xce6c2d,white]
]
const scarves=[0x2c8486,0xa33428,0x365883,0xedab3a,0xb45738,0x507358,0xb26c81,0xe8ce8b,0x44778d]
const {PI,sin,cos,abs}=Math
export function furColor(i,region,x,y,z) {
  const [base,mark]=coats[i]
  if(i===4||i===5)return base
  if(region==='tail')return z>.91?base:sin(z*29)>.09?mark:(i===3?ink:base)
  const wave=.07*sin(8*x+3*z)+.038*cos(11*y-2*z)
  if(i===0||i===1||i===6){
    if(region==='head'){
      if(y<-.4+z*.23)return white
      if(y>.28&&abs(x)<.54&&cos(x*22+sin(y*7)*.52)>.17+(1-y)*.38)return mark
      if(abs(x)>.54&&y<.33&&cos(17*y+2*z)> .42)return mark
    }else{
      if(y<-.4||z>.62)return white
      if(y>.78||cos(17*z+3*abs(x)+wave)>.31-y*.23&&y>-.18+.16*sin(7*z))return mark
    }
  }else if(region==='head'){
    if(y>.22-abs(x)*.84+wave&&Math.abs(x)>.08-.29*y)return i===3&&x<0?ink:mark
    if(z<-.2&&y>-.41+wave)return mark
  }else{
    if((z+.37)**2+(y-.66)**2<.48+wave)return i===3?ink:mark
    if((z-.54)**2+(y-.38)**2<.37-wave)return mark
    if(i===3&&z<-.42&&y<.18+wave)return orange
  }
  return base
}
// UV 取自球面和弯曲的尾巴。同一套网格按实例选取纹样，换景、变光不会换猫。
function coatMap(region) {
  const w=384,h=192,n=coats.length,data=new Uint8Array(w*h*n*4)
  for(let i=0;i<n;i++)for(let v=0;v<h;v++)for(let u=0;u<w;u++){
    const a=2*PI*(u+.5)/w,b=PI*(v+.5)/h
    const c=furColor(i,region,-cos(a)*sin(b),-cos(b),region==='tail'?u/w:sin(a)*sin(b))
    const k=4*((i*h+v)*w+u)
    data[k]=c>>16;data[k+1]=c>>8;data[k+2]=c;data[k+3]=255
  }
  const map=new T.DataTexture(data,w,h*n)
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
  const mat=new T.MeshLambertMaterial({map})
  mat.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`
      vMapUv.y=(.012+.976*vMapUv.y+instanceColor.r)/${n}.;
      vColor=vec3(1.);
    `)
  }
  return mat
}
function shawl(){
  const p=[],ix=[]
  for(let j=0;j<=3;j++)for(let k=0;k<=12;k++){
    const a=(k-6)*.253,t=j/3
    p.push(.36*sin(a),.322*cos(a)-t*.045,.08-.37*t-.135*t*cos(a))
    if(j&&k){
      const l=p.length/3-1
      ix.push(l-14,l-13,l,l-14,l,l-1)
    }
  }
  return surface(p,ix)
}
const curve=new T.CatmullRomCurve3([[.02,.2,-.48],[.22,.09,-.55],[.39,.074,-.34],[.43,.073,-.06],[.39,.073,.21],[.25,.072,.34]].map(v=>new T.Vector3(...v)))
register('tail',new T.TubeGeometry(curve,22,.079,9),coatMap('tail'))
register('head',new T.SphereGeometry(1,16,10),coatMap('head'))
register('coat',new T.SphereGeometry(1,14,9),coatMap('body'))
register('shawl',shawl(),new T.MeshLambertMaterial({side:T.DoubleSide}))
register('scarf',new T.TorusGeometry(.264,.045,5,18))
const order=[0,2,1,3,4,6,7,0,5,3,1,4,2,7,6,1,0,3,2]
let serial=0
export function cat(x,y,z,yaw,s=1,style,rest=false) {
  const j=serial++,i=style??order[j%order.length]
  const cloth=scarves[(j*5+Math.floor(j/6))%scarves.length]
  const [base,mark,paw,left,right]=coats[i]
  const tex=new T.Color(i,0,0)
  // 旧短埠局部 1 单位折合 0.4 米。统一以成年坐猫的头顶（不含耳）校准全身。
  const width=.95+.1*cos(5.4*j),kitten=(s>.55?s*.4:s)<.344,neck=rest?.35:.599
  s*=standardCat.seated/(.4*(.881+.277))
  const pose=rest?.28:.4
  detail(()=>local(x,y,z,yaw,()=>{
    const piece=(type,x,y,z,w,h,d,c,ry=0,rx=0,rz=0)=>part(type,x*s,y*s,z*s,w*s,h*s,d*s,c,ry,rx,rz)
    const oval=(...p)=>piece('dot',...p)
    if(rest)oval(0,.26,.236,.243,.211,.27,i===5?base:white)
    piece('coat',0,pose,-.123,.337*width,pose,.485,tex)
    if(!rest)oval(0,.51,.113,.273*width,.361,.267,i===5?base:white,0,.31)
    for(const k of [-1,1]){
      if(rest)oval(k*.136,.149,.306,.108,.116,.258,base,0,.235)
      else oval(k*.134,.251,.182,.103,.251,.118,base)
      oval(k*.134,.079,rest?.485:.247,.104,.08,.155,paw)
    }
    piece('tail',0,0,0,width,1,rest?1.1:1,tex)
    oval(.25*width,.072,rest?.374:.34,.073,.071,.075,base)
    // 一片弧形短披巾随肩背落下，前足处敞开。
    const fold=rest?.45:.65
    piece('shawl',0,rest?.36:.54,rest?.13:.1,width*1.04,rest?.92:1,.98+.22*sin(j*2),cloth,0,-.05,.12*cos(j))
    piece('scarf',0,neck,rest?.213:.12,width*1.08,1.05,1,cloth,0,rest?1.1:1.31)
    const side=j%2?1:-1
    oval(side*.201,fold-.08,rest?.32:.31,.064,.072,.066,j%3?0xfabc56:cloth)
    const scale=kitten?1.09:1,chin=rest?.475:.881
    local(0,chin*s,(rest?.426:.228)*s,.26*sin(j*3.61),()=>{
      piece('head',0,0,0,.325*scale,.277*scale,.283*scale,tex)
      for(const k of [-1,1]){
        const ear=k<0?left:right
        piece('tip',k*.202,.259*scale,0,.141,.301,.12,ear,0,0,-.18*k)
        piece('tip',k*.202,.273*scale,.046,.085,.195,.079,0xe4927a,0,0,-.18*k)
        const shut=rest&&(j%3!==1||style===0)
        oval(k*.126,.019,.259*scale,.049,shut?.009:.052,.022,shut?0x201711:0xb3bd72)
        if(!shut){
          oval(k*.126,.019,.276*scale,.028,.044,.014,0x151313)
          oval(k*.126-.009,.04,.289*scale,.009,.011,.005,0xfffbe6)
        }
        oval(k*.057,-.072,.26*scale,.075,.06,.049,i===5?0x554749:white)
      }
      oval(0,-.045,.307*scale,.035,.023,.017,0xc16a61)
    })
  }))
}
