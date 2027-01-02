// Local survey coordinates. The southern tip meets the old pass road.
import * as T from 'three'
import {metrics} from '../共同营造/世界.js'
export const trailX=z=>-244-5*Math.cos((z+24)*.12)
export const row=[-39,-30.5,-25.7,-18.45,-13.8]
export function grade(x,z,y){
 if(z< -41||z> -10||x< -260||x> -236)return y
 const s=T.MathUtils.smoothstep
 const weight=(1-s(Math.abs(x-trailX(z)),2.3,8))*s(z,-41,-36)*(1-s(z,-13,-10))
 return T.MathUtils.lerp(y,24.7+.29*(z+21),weight)
}
export function trace(g,winter){
 g.save()
 g.lineCap='round'
 g.beginPath()
 for(let z=-36;z<=-11;z+=.25)g.lineTo(trailX(z),z)
 for(const [w,c] of [[3.4,'#66789950'],[2.8,'#afbed2'],[2.1,'#d3dde7']]){
  g.strokeStyle=winter?c:'#b3956660';g.lineWidth=w;g.stroke()
 }
 g.restore()
}
// Fluted buttress, long vertical grooves, gently tapering upper stem.
export function trunk(){
 const geo=new T.CylinderGeometry(1,1,1,64,16)
 const p=geo.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),a=Math.atan2(x,z),t=p.getY(i)+.5
  const r=1-.65*t+.07*Math.cos(23*a+2*t)+.043*Math.sin(11*a-4*t)+
   Math.exp(-25*t)*(.72+.32*Math.sin(7*a))
  p.setXYZ(i,x*r,t-.5,z*r)
 }
 geo.computeVertexNormals()
 return geo
}
export function grove({put,only,beam,pine,ground,detail}){
 const {sin,cos}=Math
 function tree(x,z,i){
  const y=ground(x,z),r=.93+.15*sin(7*i),h=39+6*cos(8*i)
  put('cedar',x,y+h/2-1.45,z,r,h,r,[0x674337,0x503631,0x765142][i%3],i)
  pine(x,z,h*.66,false,()=>y+h*.39)
  detail(()=>{
   for(let j=0;j<32;j++){
    const u=i+2.4*j,dx=cos(u),dz=sin(u),l=2.1+2.4*sin(j*31)**2
    const a=x+dx*l,b=z+dz*l,v=y+h*(.37+j*.016)+sin(i+j)
    beam([x,v+.75,z],[a,v,b],.145,0x43302b)
    put('lump',a,v,b,1.52,.46,1.1,0x193831,-u)
    only('snow',()=>put('lump',a,v+.32,b,1.6,.35,1.12,0xeaf3ff,-u))
   }
   for(let j=0;j<12;j++){
    const u=i+j*2.4,a=x+cos(u)*r*1.12,b=z+sin(u)*r*1.12
    only('snow',()=>put('lump',a,ground(a,b)-.04,b,.68,.24+.22*cos(u)**2,.55,0xe1edff,-u))
   }
  })
 }
 row.forEach((z,i)=>tree(trailX(z)+4+.32*sin(i*5),z,i))
 ;[-40,-35,-30,-26.5,-16.9,-14.6].forEach((z,i)=>tree(trailX(z)-4+.42*cos(i),z,i+6))
 for(let i=0;i<15;i++){
  const z=-41+i*1.8
  if(z>-25&&z< -15)continue
  tree(trailX(z)-10-(i%3)*4+sin(i),z,i+12)
 }
}
export function walker(t,ground){
 const z=-36+t*15,x=trailX(z)
 return [x,ground(x,z),z]
}
export function forestView(i,t,ground,room){
 const [x,y,z]=walker(i===60?t*22/15:t,ground)
 const eye=[x,y+.32/metrics.猫冬城,z]
 if(i===60)return [eye,[trailX(z+8),y+5,z+8]]
 if(i===61)return [eye,[room.x-4,room.y+1.28,room.z]]
 return [[room.x-3.5,room.y+1.17,room.z+.42],[x,y+.43,z]]
}

// Fine snow in world space so near and distant flakes separate as the eye moves.
export function flurries(){
 const points=[],rand=T.MathUtils.seededRandom
 let seed=91
 const sample=()=>rand(seed++)
 for(let n=0;n<6600;n++){
  const x=-264+40*sample(),z=-43+34*sample()
  points.push(x,23+.29*(z+21)+sample()*19,z)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 return new T.Points(geo,new T.PointsMaterial({color:0xf2f6ff,size:.038,transparent:true,opacity:.63,depthWrite:false}))
}
