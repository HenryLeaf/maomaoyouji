// All points are [east, north, height]. No engine or scale table required.
// kit supplies quad(a,b,c,d,colour,kind), rod(a,b,diameter,colour,sides),
// and optionally scallop(point,radius,colour). Kind 2 is wet ceramic.
const {abs,max,min,pow}=Math
export function profile(u,v,span,depth,rise,hip=.64,curl=.23){
 const t=max(abs(v),max(0,(abs(u)-hip)/(1-hip)))
 return [u*span,v*depth,rise*(pow(max(0,1-t),1.78)+curl*pow(abs(u),4)*abs(v)**1.65)]
}
export function roof(kit,{origin,span,depth,rise,hip=.64,curl=.23,angle=0,
 tile=0x43485b,lip=0x717482,wood=0x241c27,detail=1,spacing=.112}){
 const {quad,rod}=kit,[x,n,y]=origin,c=Math.cos(angle),s=Math.sin(angle)
 const point=(u,v,h=0)=>{
  const [a,b,z]=profile(u,v,span,depth,rise,hip,curl)
  return [x+c*a-s*b,n+s*a+c*b,y+z+h]
 }
 const count=detail>1?7:detail?5:3
 const rim=min(rise*.087,.074)
 for(const sign of [-1,1]){
  // Adjacent quarter faces share their hip curves exactly.
  for(const end of [0,1]){
   const P=(q,t,h=0)=>end?point(sign*(hip+(1-hip)*t),q*t,h):point(q*(hip+(1-hip)*t),sign*t,h)
   const steps=end?count*2:count*4
   for(let j=0;j<steps;j++){
    const a=j*2/steps-1,b=(j+1)*2/steps-1
    for(let k=0;k<count;k++){
     const t=k/count,r=(k+1)/count
     quad(P(a,t),P(b,t),P(b,r),P(a,r),tile,2)
    }
    quad(P(a,1),P(b,1),P(b,1,-rim),P(a,1,-rim),wood,1)
    if(detail)quad(P(a,1,-rim),P(b,1,-rim),P(b,.65,-rim*2.2),P(a,.65,-rim*2.2),wood,1)
   }
   if(detail){
    const ribs=Math.ceil((end?depth:span)*2/(spacing*(detail>1?1:1.68)))
    for(let j=0;j<ribs;j++){
     const a=(j+.5)*2/ribs-1
     const top=P(a,1,.01)
     if(detail>1){
      for(let k=1;k<=4;k++)rod(P(a,(k-1)/4,.011),P(a,k/4,.011),.043,lip,5)
      if(kit.scallop)kit.scallop(P(a,1,-.013),.031,lip)
      if(j%2===0)rod(P(a,.73,-rim*2.25),P(a,1,-rim*1.45),.046,wood,4)
     }else rod(P(a,.68,.006),top,.039,lip,4)
    }
   }
  }
  for(const other of [-1,1]){
   let last=point(sign*hip,0,.037)
   for(let j=1;j<=count;j++){
    const t=j/count,p=point(sign*(hip+(1-hip)*t),other*t,.044+.095*t**7)
    rod(last,p,rim*1.67,lip,6);last=p
   }
   const tip=point(sign,other,.131)
   const h=min(.27,rise*.19)
   rod(tip,[tip[0]+sign*c*h*.72,tip[1]+sign*s*h*.72,tip[2]+h],rim*.94,wood,5)
  }
  const high=point(hip*sign,0,.051)
  rod(high,point(hip*sign*1.06,0,.05+rise*.18),rim*2.1,lip,6)
 }
 rod(point(-hip,0,.05),point(hip,0,.05),rim*2.54,lip,7)
 return point
}
