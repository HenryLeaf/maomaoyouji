// 米制局部坐标。东 +X，南 +Z，江面 Y=0。沿江两翼与河口各随本岸转折。
const {sin,cos,abs,min,max,exp}=Math
export const clamp=x=>min(1,max(0,x))
export function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
export const bank=x=>clamp((abs(x)-18)/40)*(8*sin(x*.054)+11*cos(x*.043)-3)
export const snow=z=>141+10*sin(z*.047)
export const creek=d=>21+3*sin(d*.124)+d*.047
export const south=x=>101+8*cos(x*.04)+6*sin(x*.076)
export const ridge=x=>90+cos(x*.047)*12+sin(x*.028)*6
export const delta=(x,z)=>1.24*(1-((x-153)/36)**2-((z-33+.2*(x-153))/12)**2)
export function raw(x,z){
 const d=bank(x)-z,q=max(0,d-10),r=ridge(x),f=min(q,max(0,2*r-10-d))
 const shade=clamp((abs(x)-15)/16)
 const slope=.316+.039*cos(.064*x)+.021*sin(.083*x+.035*d)
 const y=1.1+.014*shade*d+f*slope+.183*sin(f*.58)*clamp(f/5)+shade*min(1,d/12)*(.91+.91*sin(x*.196+.083*d))
 // West of the creek, harder rock forms a high shoulder. Behind it a second
 // inhabited trough rises slowly to the forest. Leave the central lane unchanged.
 const west=clamp((-x-39)/43)*clamp((x+212)/38)
 const spine=west*(.34+.056*cos(x*.075))*min(d*.93,65)*clamp((167-d)/68)
 const trough=clamp((d-115)/45)*(3+2*cos(x*.056)+.074*max(0,d-172))
 return spine+trough+min(y,1.1+max(0,d-10)*.29+max(0,abs(x)-14)*.89)
}
export function ground(x,z){
 const d=bank(x)-z,side=abs(x-snow(z))-17,ds=z-south(x)
 const hill=(2+sin(.074*x+.05*z)+.49*cos(z*.092-x*.052))
 const terrace=clamp((17-abs(x))/2)
 let cut=0
 for(const a of [26,36,44]){
  cut+=clamp((4-Math.abs(d-a))/2)*(raw(x,-a)-raw(x,z))*terrace
 }
 const valley=clamp((2.3-abs(x-creek(-z)))/1.25)*clamp(d/2)*clamp((86-d)/8)
 const north=min(raw(x,z)+cut-valley*.53+max(0,d-202)*hill*.18,d*.91+.04,side*.5)
 const far=ds<0?ds*.38:ds*(.11+hill*.082)
 return max(-3,far,min(north+(x>snow(z)?max(0,side)*.115:0),side*.49),delta(x,z))
}
// 坡上的横巷和屋基共用一条起伏的线。越过山脊前，取屋前高差较小的那一面。
export function contour(x,row){
 return bank(x)-5.45*row-5.98-sin(x*.06+row*.1)*1.55-.44
  -(row>21?2.7*sin(x*.107+row*.21)+1.25*sin(x*.18-row*.19):0)
}
export function parcels(){
 const list=[],r=random(1457)
 // 沿弯曲等高带逐块选址。先让溪沟、穿坡的巷子、石坪与脊上草地留空。
 for(let row=0;row<37;row++){
  for(let x=-191+r()*8;x<113;){
   const narrow=x< -44&&row>1&&row<16
   const w=narrow?2.5+1.24*r():2.9+2.1*r(),depth=narrow?1.79+.38*r():2.1+r()*.7,mid=x+w/2
   x+=w+.93+r()*.91
   const lane=contour(mid,row),d=bank(mid)-lane-2.78,z=bank(mid)-d
   const court=r()
   const k=mid-creek(-z)
   if(abs(mid)<17&&d<14||abs(k)<5||abs(mid)<3.9||abs(mid+40)<3.25||abs(mid-65)<3.25||
      mid>snow(z)-24||abs(d-ridge(mid))<6||abs(mid)<17&&d>21&&d<47||
      d>140&&abs(mid+65+12*sin(d*.05))<6||d>125&&r()<.21||r()<.034)continue
   const along=Math.atan((contour(mid-2,row)-contour(mid+2,row))/4)
   const cross=ground(mid+1,z)-ground(mid-1,z),fall=ground(mid,z+1)-ground(mid,z-1)
   const slope=Math.atan2(cross*Math.sign(fall),Math.max(.35,abs(fall)))
   const yaw=(d>ridge(mid)?Math.PI:0)+.55*along+.32*Math.max(-.75,Math.min(.75,slope))
   const levels=mid< -45&&d<84?(r()<.46?3:r()<.82?2:1):r()<.24?3:r()<.58?2:1
   const half=[abs(cos(yaw))*w*.5+abs(sin(yaw))*depth*.5,abs(sin(yaw))*w*.5+abs(cos(yaw))*depth*.5]
   let best=null,cost=Infinity
   const target=.45*sin(mid*.19+row)+(court-.5)*.52
   for(const shift of [0,.32,-.32,.58,-.58]){
    const q=z+shift
    if(ground(mid,q)<.65||abs(mid-creek(-q))<5)continue
    if(list.some(a=>abs(mid-a.x)<half[0]+a.half[0]+.65&&abs(q-a.z)<half[1]+a.half[1]+.78))continue
    const sample=(u,v)=>ground(mid+u*cos(yaw)+v*sin(yaw),q-u*sin(yaw)+v*cos(yaw))
    const heights=[]
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)heights.push(sample(w*i/4,depth*j/4))
    const hi=max(...heights),rise=hi-min(...heights)
    if(rise>2.06)continue
    if(mid< -29&&mid> -42&&q+half[1]>-3.9)continue
    const score=rise*.38+abs(hi-sample(0,depth/2+.32))+.38*abs(shift-target)
    if(score<cost){best={id:'w'+list.length,x:mid,z:q,w,depth,yaw,levels,half};cost=score}
   }
   if(best)list.push(best)
  }
 }
 return list
}
