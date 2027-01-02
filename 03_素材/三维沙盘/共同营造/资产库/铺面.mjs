import {support} from '../引擎/物理.mjs'
import {body} from '../世界.js'
// 局部 +Z 朝街，原点在门槛，案、篓、灯也可单取。
export function shop(T,parent){
 const oak=0x84492e,cane=0xc38a47,iron=0x452c29
 function add(g,color,x,y,z){
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide}))
  m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m
 }
 const box=(x,y,z,w,h,d,c)=>add(new T.BoxGeometry(w,h,d),c,x,y,z)
 const turn=(x,y,z,profile,c)=>add(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),32),c,x,y,z)
 function bowl(x,y,z){
  return turn(x,y,z,[[0,0],[.0285,0],[.029,.006],[.046,.021],[.052,.037],[.051,.039],[.0475,.039],[.043,.023],[.024,.008],[0,.007]],0x8abcb5)
 }
 function table(x,y,z){
  box(x,y+.118,z,.51,.024,.29,oak)
  for(const i of [-1,1])for(const j of [-1,1])box(x+i*.2,y+.053,z+j*.107,.034,.106,.034,oak)
  for(const u of [-.12,.12]){
   support([.51,.29,.13],[u,0,.0285,.13]);bowl(x+u,y+.13,z)
  }
 }
 function basket(x,y,z){
  turn(x,y,z,[[0,0],[.05,0],[.078,.14],[.073,.14],[.046,.006],[0,.006]],cane).scale.z=.83
  for(let i=0;i<=10;i++)add(new T.TorusGeometry(.05+i*.0028,.003,5,24),i%3?0xe3b26c:oak,x,y+.003+i*.0135,z).rotateX(Math.PI/2).scale.y=.83
  for(const s of [-1,1])add(new T.TorusGeometry(.041,.005,5,24),iron,x+s*.034,y+.067,z+.043).rotateY(Math.PI/2)
 }
 function lantern(x,y,z){
  box(x,y+.015,z/2,.032,.03,z,oak)
  box(x,y-.04,z,.009,.082,.009,iron)
  const lamp=turn(x,y-.32,z,[[0,0],[.052,0],[.079,.053],[.079,.184],[.052,.24],[0,.24]],0xe48947)
  for(let j=0;j<=6;j++)add(new T.TorusGeometry(j===0||j===6?.053:.079,.003,5,24),iron,x,y-.318+.039*j,z).rotateX(Math.PI/2)
  return night=>lamp.material.emissive.set(night?0xff802b:0x351408)
 }
 function sign(x,y){
  box(x,y,.046,.20,.1,.024,oak)
  for(const s of [-1,1])box(x+s*.078,y,.02,.014,.027,.04,iron)
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=192
  const c=canvas.getContext('2d')
  c.fillStyle='#613122';c.fillRect(0,0,384,192);c.strokeStyle=c.fillStyle='#f7d79f'
  c.lineWidth=5;c.strokeRect(10,10,364,172);c.font='bold 122px serif';c.textAlign='center';c.fillText('芦席',192,136)
  const mat=add(new T.PlaneGeometry(.195,.095),0xffffff,x,y,.059).material
  mat.map=new T.CanvasTexture(canvas);mat.map.colorSpace=T.SRGBColorSpace
 }
 function furnish(h){
  const x=h.side*h.w*.307
  for(let i=0;i<33;i++)box(x-.32+i*.02,.006,.29,.019,.012,.52,i%2?0xc8a46a:0xe1c188)
  for(let i=0;i<14;i++)box(-x,.96-i*.022,.119,.74,.019,.018,i%2?cane:0xdca964)
  for(const s of [-1,1])box(-x+s*.29,.81,.119,.012,.33,.024,iron)
  box(-x,.982,.06,.79,.033,.16,oak)
  table(x,.012,.28);basket(x-.28*h.side,.012,.16)
  sign(-.38,.53)
  const door=body.door
  for(const s of [-1,1]){
   box(s*door.w2/4,door.h2/2,.04,door.w2/2-.005,door.h2,.016,oak)
   for(let i=0;i<4;i++)box(s*(i+.5)*door.w2/8,.4,.054,.012,.29,.012,iron)
  }
  return lantern(.39,.95,.31)
 }
 return {table,bowl,basket,lantern,sign,furnish}
}
