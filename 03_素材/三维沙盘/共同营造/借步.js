// 室内坐标：u 横向，q 沿进深，窗的外缘为零。可见木坡与足下采样取同一截面。
export function windowRun({rise,run,depth,inset,thick=.026}) {
 if(![rise,run,depth,inset,thick].every(n=>n>0&&isFinite(n))||inset>=depth)throw RangeError('窗面尺寸')
 const start=-depth-run,angle=Math.atan2(rise,run)
 function point(t){return [rise*t,start+run*t]}
 return {
  start,angle,
  sample(q){
   if(q> -inset)return NaN
   return rise*Math.min(1,Math.max(0,(q-start)/run))
  },
  plank:{y:rise/2-thick/2*Math.cos(angle),q:start+run/2+thick/2*Math.sin(angle),length:Math.hypot(run,rise),thick},
  point
 }
}
// 交互只读生活时钟。相机离开再回到近处也不重播开场，不补发已错过的声音。
export function interval(t,start,end){
 const x=Math.min(1,Math.max(0,(t-start)/(end-start)))
 return x*x*(3-2*x)
}
export const hold=(t,a,b,c,d)=>interval(t,a,b)-interval(t,c,d)
export function crossed(prev,t,period,at){
 return t>prev&&t-prev<Math.min(period,1.25)&&Math.floor((t-at)/period)>Math.floor((prev-at)/period)
}

// 以未变形的前臂为基准。肩侧不动，掌心整体移动，腕部连续承接。
export function reachPaw(mesh){
 const p=mesh.geometry.attributes.position,base=p.array.slice()
 const weights=Float32Array.from({length:p.count},(_,i)=>interval(base[3*i+2],-.025,.059))
 mesh.frustumCulled=false
 return (u,y,v)=>{
  for(let i=0;i<weights.length;i++){
   const w=weights[i],j=i*3
   p.setXYZ(i,base[j]+u*w,base[j+1]+y*w,base[j+2]+v*w)
  }
  p.needsUpdate=true
  mesh.geometry.computeVertexNormals()
  mesh.geometry.computeBoundingSphere()
 }
}
