import * as T from 'three'
const {sin,cos,PI,hypot}=Math
const unit=p=>{const d=hypot(...p)||1;return p.map(x=>x/d)}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const diff=(a,b)=>a.map((x,i)=>x-b[i])
export function builder(scene,paint){
 const bags=new Map()
 const colors=new Map()
 function quad(a,b,c,d,col,type=0){
  const k=Math.floor((a[1]+c[1])/13)*100+Math.floor((a[0]+c[0])/14)+(type===3?10000:0)
  if(!bags.has(k))bags.set(k,{p:[],nor:[],color:[],kind:[],idx:[],street:type===3})
  const {p,nor,color,kind,idx}=bags.get(k)
  const N=unit(cross(diff(c,a),diff(d,b)))
  if(!colors.has(col))colors.set(col,paint.rgb(col))
  const rgb=colors.get(col)
  const i=kind.length
  for(const v of [a,b,c,d]){
   p.push(v[0],v[2],-v[1]);nor.push(N[0],N[2],-N[1]);color.push(...rgb);kind.push(type)
  }
  idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 function box(x,n,h,w,d,r,color,type=0,yaw=0){
  const c=cos(yaw),s=sin(yaw)
  const P=(a,b,t)=>[x+(c*a*w-s*b*d)/2,n+(s*a*w+c*b*d)/2,h+t*r/2]
  const a=P(-1,-1,-1),b=P(1,-1,-1),e=P(1,1,-1),f=P(-1,1,-1),
   A=P(-1,-1,1),B=P(1,-1,1),E=P(1,1,1),F=P(-1,1,1)
  quad(a,b,B,A,color,type);quad(b,e,E,B,color,type);quad(e,f,F,E,color,type)
  quad(f,a,A,F,color,type);quad(A,B,E,F,color,type);quad(a,f,e,b,color,type)
 }
 function rod(a,b,width,col,m=6,type=1){
  const z=unit(diff(b,a)),x=unit(cross(z,Math.abs(z[2])>.96?[0,1,0]:[0,0,1])),y=cross(z,x)
  const P=(p,i)=>{const t=(i+.5)*2*PI/m;return p.map((v,j)=>v+(x[j]*cos(t)+y[j]*sin(t))*width*.5)}
  let u=P(a,0),v=P(b,0)
  for(let i=1;i<=m;i++){
   const U=P(a,i),V=P(b,i)
   quad(u,U,V,v,col,type);u=U;v=V
  }
 }
 function lathe(x,n,h,rows,col,m=14,type=0,ratio=1){
  const P=(i,[y,r])=>[x+r*cos(i*PI*2/m),n+r*ratio*sin(i*PI*2/m),h+y]
  for(let j=1;j<rows.length;j++)for(let i=0;i<m;i++)
   quad(P(i,rows[j-1]),P(i+1,rows[j-1]),P(i+1,rows[j]),P(i,rows[j]),col,type)
 }
 function finish(){
  for(const {p,nor,color,kind,idx,street} of bags.values()){
   const g=new T.BufferGeometry()
   for(const [attr,v,size] of [['position',p,3],['normal',nor,3],['color',color,3],['kind',kind,1]]){
    g.setAttribute(attr,new T.Float32BufferAttribute(v,size))
   }
   g.setIndex(idx);g.computeBoundingSphere()
   const m=new T.Mesh(g,paint.main)
   if(street)m.layers.set(2)
   scene.add(m)
  }
  bags.clear()
 }
 return {quad,box,rod,lathe,finish}
}
