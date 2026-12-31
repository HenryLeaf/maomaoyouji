// 同一平面内的街区。商埠岛取岸顶面积，迟城取街坊、巷道、庭院与树地的总范围。
// 先横后纵两次错动，均为剪切，保持面积。保留城南旧渡一带的原坐标。
import {ground,poolEdge,shore,PI,sin,cos,hypot,abs,smooth,min,max} from './atlas.js'

export const district={cx:211,cz:-206,rx:399,area:329044.4556872,homes:1862}
district.rz=district.area/(PI*district.rx)
const {cx,cz,rx,rz}=district
const dx=v=>smooth(abs(v)/110)*(12*sin(v*.019)+5*sin(v*.042))
const dz=x=>smooth(abs(x)/108)*(8*sin(x*.014)+3*cos(x*.047))
export function bend(u,v){
 const x=u+dx(v)
 return [x,v+dz(x)]
}
export function boundary(a){return bend(cx+rx*cos(a),cz+rz*sin(a))}
export function radius(x,z){
 const v=z-dz(x)
 return hypot((x-dx(v)-cx)/rx,(v-cz)/rz)
}
export function layout(original){
 let seed=71063
 function roll(){return (seed=seed*16807%2147483647)/2147483647}
 const candidates=[],roads=[],courts=[],yards=[]
 // 纵路与横巷围合大小不同的街坊，半街宽度留给树与铺前的空场。
 const X=i=>1.5+i*48+4*sin(i*1.82), Z=j=>-9+j*40+3*sin(j*1.38)
 for(let j=-13;j<2;j++)for(let i=-5;i<=13;i++){
  const left=X(i),top=Z(j),w=X(i+1)-left,d=Z(j+1)-top
  const across=roll()<.35
  // 整个街坊合留一座深院，回廊、庭树和堂屋另算，不计入住家。
  if([[4,-5],[1,-3],[8,-4],[2,-8],[9,-7],[-2,-6],[6,-9]].some(([u,v])=>i===u&&j===v)){
   const [x,z]=bend(left+w/2,top+d/2)
   const [,vz]=bend(left+w/2+1,top+d/2)
   yards.push({x,z,y:ground(x,z),angle:-Math.atan(vz-z),tall:j===-5||j===-8})
   continue
  }
  const density=.17*(roll()-.5)+.095*cos(i+j*.54)
  for(let a=0;a<4;a++)for(let b=0;b<4;b++){
   const u=left+w*((a+.5)/4+.037*(roll()-.5)),v=top+d*((b+.5)/4+.037*(roll()-.5))
   const [x,z]=bend(u,v),r=radius(x,z)
   if(r>.98||shore(x)-z<13||poolEdge(x,z)<11||z>-36&&x>-24&&x<59)continue
   const [x1,z1]=bend(u+1,v),[x2,z2]=bend(u,v+1)
   const angle=across?Math.atan2(x2-x,z2-z)+PI/2+(a%2?0:PI):-Math.atan2(z1-z,x1-x)+(b%2?0:PI)
   const width=(across?d:w)/4*(.53+.19*roll()),depth=3.68+roll()*.86
   const radial=smooth((r-.45)/.58)
   const n=roll()<.18+.55*radial?1:roll()<.49?2:roll()<.84?3:4
   const score=roll()+density+.14*radial
   candidates.push({x,z,y:ground(x,z),w:width,d:depth,angle,n,score,across})
  }
 }
 // 连续跨街的南北路、东西路。沿途的支巷留在各街坊里。
 function street(get,start,end,width){
  let points=[]
  function flush(){if(points.length>1)roads.push({points,width});points=[]}
  for(let u=start;u<=end;u+=2){
   const [x,z]=get(u)
   if(radius(x,z)>(width>4?1.14:1.008)||poolEdge(x,z)<8||z>shore(x)-6||z>-26&&x>-20&&x<48){flush();continue}
   points.push([x,z])
  }
  flush()
 }
 for(let i=-4;i<=12;i++)street(v=>bend(X(i),v),-490,78,i%4===0?4.4:2.36)
 for(let j=-12;j<=1;j++)street(u=>bend(u,Z(j)),-214,632,j%3===0?4.25:2.36)
 candidates.sort((a,b)=>a.score-b.score)
 const count=district.homes-original
 if(candidates.length<count)throw Error('可用街坊不够')
 const homes=candidates.slice(0,count)
 for(const c of candidates.slice(count))courts.push([c.x,c.z,8+5.7*roll()])
 return {homes,roads,courts,yards}
}
