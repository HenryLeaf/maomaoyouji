import * as T from 'three'
import {ground,shore,pier,PI,sin,cos,abs,min,smooth,cross,approach} from './atlas.js'
import {veteran,bank} from './oldElms.js'
import {radius} from './districts.js'
import {seasonal,scene,geo,C,rnd,rand,pick,tint,beam,box,shadow,put} from './parts.js'
export const grassMaterial=new T.MeshLambertMaterial({vertexColors:true})
const pathMaterial=new T.MeshLambertMaterial({vertexColors:true})
function axis(north=false){
 const a=[]
 for(let x=-2450;x<2450;){
  a.push(x)
  x+=north&&x>88&&x<134?(x>116?.24:.87):abs(x)>850?42:abs(x)>142?6:abs(x)>56?2:abs(x)>23?.59:.28
 }
 return a
}
function terrain(){
 const a=axis(),n=a.length,p=[],colors=[],ids=[]
 for(const z of axis(true))for(const x of a){
  const h=ground(x,z),f=p.length/3
  const broad=.24*sin(.042*x+.4*sin(z*.063))*cos(z*.055)+.23*sin(x*.029-z*.028)+.42*sin(z*.017+x*.012)
  const wave=Math.hypot(x,z)>80?broad:.26*sin(.47*x+sin(z*1.74)*.43)*cos(z*.38)+.19*sin(x*.17-z*.48)+.45*sin(z*.059+x*.085)
  let c=C(0x758a51).lerp(C(0xb6b574),smooth(.5+wave+rand(-.13,.13)))
  const r=radius(x,z)
  if(r<1.06)c.lerp(C(0xab9e69),.55*(1-smooth((r-.91)/.15))*smooth((Math.hypot(x,z)-30)/55))
  else if(abs(x)<1300&&abs(z)<1200){
   const field=sin(.015*x+.01*z+cos(x*.006))+.5*sin(.06*z+.002*x)
   c.lerp(C(field>.25?0xbccc7c:0x7b9959),.3*smooth((r-1.06)/.23))
  }
  if(abs(x-3)<30 && abs(z)<26)c.lerp(C(0xb09a71),.36*smooth((30-abs(x-3))/5)*smooth((26-abs(z))/5))
  c.lerp(C(0xcbad7b),1-smooth((h-.1)/.45))
  // 合水口以下的两岸露出褐黑色江土。城西浅泽边仍留浅草。
  if(z>shore(x)-13){
   const exposed=1-smooth((h-.14)/1.32)
   c.lerp(C(0x43372f),exposed*.86)
  }
  if(h<0)c.lerp(C(0x497469),smooth(-h/.42))
  colors.push(...c.toArray());p.push(x,h,z)
  if(f>=n&&f%n)ids.push(f-n-1,f-1,f,f,f-n,f-n-1)
 }
 const mesh=new T.Mesh(geo(p,ids,colors),grassMaterial)
 mesh.receiveShadow=true;scene.add(mesh)
}
// Sample both edges on the heightfield. A raised, gently crowned strip ties the paving together.
function road(get,start,stop,width,slabs=true){
 const p=[],ids=[],colors=[]
 const n=Math.ceil((stop-start)/.23)
 for(let i=0;i<=n;i++){
  const u=start+(stop-start)*i/n,[x,z]=get(u),[x2,z2]=get(u+.002),a=Math.atan2(x2-x,z2-z)
  for(const sign of [-1,0,1]){
   const w=sign*(width*.5+rand(-.05,.05)),X=x+w*cos(a),Z=z-w*sin(a)
   p.push(X,ground(X,Z)+.014+(sign?0:.004),Z)
   colors.push(...tint(sign?0xb49e7e:0xcfb88c,.91,1.09).toArray())
  }
  if(i)for(let j=i*3;j<i*3+2;j++)ids.push(j-3,j,j+1,j+1,j-2,j-3)
  if(slabs && i%2===0 && abs(z)<23&&abs(x)<21){
   const count=width>2?5:3
   for(let j=0;j<count;j++){
    const d=((j+.5)/count-.5)*(width-.07),X=x+d*cos(a),Z=z-d*sin(a)
    if(min(abs(cross(X,1)-Z),abs(cross(X,-1)-Z))<.98&&width>2)continue
    if(ground(X,Z)<1.45)continue
    box(X,ground(X,Z)+.009,Z,(width-.08)/count-.014,rand(.032,.043),rand(.425,.446),tint(pick([0xb8aa94,0xb7ac98,0xb4a68f,0xc5b69f]),.9,1.1),a)
   }
  }
 }
 const m=new T.Mesh(geo(p,ids,colors),pathMaterial);m.receiveShadow=true;scene.add(m)
}
function grove(x,z,h){
 const y=ground(x,z)
 put('limb',x,y+h*.26,z,h*.026,h*.6,h*.026,0x65523e)
 const k=rnd()
 for(let i=0;i<4;i++){
  const r=h*rand(.255,.402),a=i*2.4+k*5
  const X=x+h*.26*cos(a),Z=z+h*.26*sin(a),Y=y+h*rand(.56,.81)
  beam([x,y+h*.41,z],[X,Y,Z],h*.012,0x594333,h*.011,true)
  seasonal(3,()=>put('crown',X,Y,Z,r*1.26,r*.71,r,C(0).setRGB(rand(.6,.93),k,rnd())))
 }
}
export function elm(x,z,h,hero=false,y=ground(x,z)){
 const bark=0x523b2c,key=rnd(),dir=rand(0,PI*2)
 const a=[x,y-.09,z],b=[x+.042*h*cos(dir),y+h*.215,z+.042*h*sin(dir)],c=[x-.019*h,y+.407*h,z+.024*h]
 if(hero)veteran(x,z,h,y)
 beam(a,b,h*.033,bark,h*.031,hero?'stock':true)
 beam(b,c,h*.029,0x614636,h*.026,hero?'crook':true)
 put('pebble',...b,h*.029,h*.031,h*.027,bark,dir)
 shadow(x,y,z,2.2,2)
 for(let i=0;i<7;i++){
  let u=i*2.4
  beam([x,y+.31,z],[x+.56*cos(u),y-.04,z+.56*sin(u)],h*.0087,0x574037,.048,true)
 }
 const branches=hero?9:7
 for(let i=0;i<branches;i++){
  const u=dir+i*2.4,r=h*rand(.253,.482),dx=cos(u),dz=sin(u)
  const mid=[x+dx*r*.55,y+h*rand(.37,.57),z+dz*r*.55]
  const end=[x+dx*r,y+h*(.54+.246*i/branches+rand(-.08,.1)),z+dz*r]
  beam(i%3===0?b:c,mid,h*.013,bark,h*.013,hero?'crook':true)
  beam(mid,end,h*.008,0x76523a,h*.008,hero?'crook':true)
  for(let j=0;j<(hero?4:2);j++){
   const q=u+j*2.4,xx=end[0]+h*.124*sin(q),zz=end[2]+h*.124*cos(q),yy=end[1]+h*rand(-.015,.138)
   beam(j===0?mid:end,[xx,yy,zz],h*.0049,bark,h*.0048,true)
   const s=h*rand(.13,.205),k=T.MathUtils.clamp(key+rand(-.055,.055),.001,.999),v=rand(.74,1.27),bud=rnd(),twig=[xx,yy,zz]
   seasonal(1,()=>{
    put(hero?'topiary':'crown',xx,yy,zz,s*.665,s*.478,s*.631,C(0).setRGB(v*.88,k,bud),q,.2,.35)
    for(let l=0;l<(hero?8:4);l++){
     const a=q+2.4*l
     put('leaf',xx+s*.7*cos(a),yy+rand(-.55,.75)*s,zz+s*.7*sin(a),s*1.78,s*1.68,1,C(0).setRGB(v,k,bud),a+1.57,rand(-1.9,-.42),a*.34,twig)
    }
   })
   if(hero||j===0){
    seasonal(5,()=>{
     for(let l=0;l<2;l++)
      beam([xx,yy,zz],[xx+.49*s*sin(q+l*2),yy+.45*s,zz+.52*s*cos(q+l*2)],.009,bark,.007,true)
    })
   }
  }
 }
}
export function leaves(x,y,z,n,r){
 seasonal(4,()=>{for(let i=0;i<n;i++){
  const a=rnd()*PI*2,d=r*Math.sqrt(rnd()),xx=x+d*sin(a),zz=z+d*cos(a)
  put('pebble',xx,(y??ground(xx,zz))+.006,zz,rand(.016,.03),.004,rand(.023,.05),pick([0xc16c2c,0xd59836,0xf3bb46,0x9f5221,0xbb8a34]),rnd()*PI)
 }})
}
export function land(){
 terrain()
 bank()
 road(z=>[approach(z),z],-29,pier-1,2.46)
 for(const j of [-1,1])road(x=>[x,cross(x,j)], -12.7,51,1.84)
 road(x=>[x,9+12*smooth((x-23)/14)-12*smooth((x-43)/6)],22,49,.96,false)
 road(z=>[42+.15*sin(z),z],0,20,.86,false)
 road(z=>[-12.4-.15*sin(z),z],-10,10,.87,false)
 road(x=>[x,2],-12.74,-11.91,1.12,false)
 road(x=>[x,shore(x)-3.1],-32,46,1.06,false)
 // 树丛沿田埂断续生长。渡口至坡脚之间留一片远望的空地。
 for(let i=0;i<196;i++){
  const u=rand(-995,1160),v=rand(-907,775),a=rand(0,PI),n=rand(2,10)
  for(let j=0;j<n;j++){
   const x=u+cos(a)*j*7+rand(-5,5),z=v+sin(a)*j*7+rand(-6,6)
   if(ground(x,z)<.65||radius(x,z)<1.05||abs(x)<63&&abs(z)<148)continue
   grove(x,z,rand(4.2,14.8))
  }
 }
 for(const [x,z,h] of [[-36,39,8],[-40,41,5],[32,53,7],[29,52,5],[-24,72,9.8],[29,119,5.4]])grove(x,z,h)
 for(let i=0;i<4350;i++){
  const z=rand(24,pier-4.6),d=1.63+rnd()**2*18
  const x=approach(z)+(i%2?1:-1)*d,y=ground(x,z)
  if(y<.12||z>shore(x)-4||abs(x-9.8)<1.1&&abs(z-58)<1.5)continue
  const h=rand(.06,.22)
  put('tuft',x,y+h*.38,z,.32,h,1,pick([0xb8ae57,0x889644,0xa2a248,0xccbe79]),rand(0,PI))
  if(i%19===0)put('pebble',x,y+h*.8,z,.024,.02,.024,0xfff8d7)
 }
 for(let i=0;i<2300;i++){
  const a=rand(0,PI*2),x=i<1150?-48+29*rand(.97,1.12)*cos(a):rand(-47,53)
  const z=i<1150?-3+24*rand(.97,1.09)*sin(a):shore(x)+rand(-2,1)
  const y=ground(x,z)
  if(y<-.16||y>.44||abs(x-4)<3.6||(abs(z-2)<1.35&&x<-9))continue
  if(i%3)put('pebble',x,y-.025,z,rand(.07,.34),rand(.07,.21),rand(.1,.33),pick([0x938877,0x847864,0x787565]),a)
  else put('tuft',x,y+.073,z,.38,.19,1,pick([0xafa740,0x799236,0x9da04a]),a)
 }
 // Fine meadow grass, seed heads and small daisies, never a wall of reeds.
 for(let i=0;i<4000;i++){
  const x=rand(-24,52),z=rand(-24,28),y=ground(x,z)
  if(y<.06||abs(z-9)<1.6||abs(z+9)<1.6||abs(x-42)<2.6||abs(z-2)<1.1&&x<0||abs(x-4)<2||x>-13&&x<23)continue
  const h=rand(.05,.24)
  put('tuft',x,y+h*.44,z,.37,h,1,pick([0xa1a62f,0xc9af48,0x849738]),rnd()*PI)
  if(i%13===0)put('pebble',x,y+h*.85,z,.03,.023,.03,0xffefc4)
 }
}
