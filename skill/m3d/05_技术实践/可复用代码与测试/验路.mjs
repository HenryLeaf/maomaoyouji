// 只读实物或外部测量，不提供任何城、船、猫的默认尺寸。单位米，角度弧度，+Z 为零朝向。
function requireFinite(...values){
 if(!values.every(Number.isFinite))throw Error('缺测或坐标无效')
}
function positive(...values){
 requireFinite(...values)
 if(values.some(n=>n<=0))throw Error('长度、步长必须是正数')
}

// 量直角等距、带索引的网格三角面。调用方先把位置坐标变到同一个世界参照。
// 支持两种剖分对角线。洞、变形网格、错序索引不予兜底。复杂地形另用实物射线。
export function surveyedGrid(geometry,cols,rows){
 positive(cols,rows)
 const p=geometry.attributes.position,ids=geometry.index?.array
 if(!Number.isInteger(cols)||!Number.isInteger(rows)||p.count!==(cols+1)*(rows+1)||ids?.length!==cols*rows*6)throw Error('网格不符')
 const x0=p.getX(0),z0=p.getZ(0),sx=(p.getX(cols)-x0)/cols,sz=(p.getZ(rows*(cols+1))-z0)/rows
 positive(Math.abs(sx),Math.abs(sz))
 return (x,z)=>{
  const u=(x-x0)/sx,v=(z-z0)/sz
  requireFinite(u,v)
  if(u<0||u>cols||v<0||v>rows)throw Error('测点在地块外')
  // 沿实际顶点分格。相距几千米后 Float32 的格线可能落在理论格线另一侧。
  let i=Math.min(cols-1,Math.floor(u)),j=Math.min(rows-1,Math.floor(v))
  if(i>0&&(p.getX(i)-x)*sx>0)i--
  if(i<cols-1&&(p.getX(i+1)-x)*sx<0)i++
  if(j>0&&(p.getZ(j*(cols+1))-z)*sz>0)j--
  if(j<rows-1&&(p.getZ((j+1)*(cols+1))-z)*sz<0)j++
  for(let k=0;k<2;k++){
   const a=6*(i+cols*j)+3*k,A=ids[a],B=ids[a+1],C=ids[a+2]
   const ax=p.getX(A),az=p.getZ(A),bx=p.getX(B)-ax,bz=p.getZ(B)-az,cx=p.getX(C)-ax,cz=p.getZ(C)-az
   const det=bx*cz-bz*cx
   if(!det)continue
   const b=((x-ax)*cz-(z-az)*cx)/det,c=((z-az)*bx-(x-ax)*bz)/det
   if(b< -1e-7||c< -1e-7||b+c>1+1e-7)continue
   const y=(1-b-c)*p.getY(A)+b*p.getY(B)+c*p.getY(C)
   requireFinite(y)
   return y
  }
  throw Error('脚下没有连续的三角面 '+x+','+z)
 }
}

// 以船腹、横梁或其他刚体为参照，扫给定断面。量不到水底不能算无限深。
// marks 是实测的 [横向, 纵向] 偏移。收桨、转头等动作可逐站返回不同断面。
export function sweep({length,at,marks,step,margin}){
 positive(length,step)
 const n=Math.ceil(length/step)
 let tightest
 for(let i=0;i<=n;i++){
  const s=i*length/n,pose=at(s),{x,z,yaw}=pose
  requireFinite(x,z,yaw)
  const points=typeof marks==='function'?marks(s,pose):marks
  if(!points?.length)throw Error('缺断面')
  const a=Math.sin(yaw),b=Math.cos(yaw)
  for(const [across,along] of points){
   const X=x+across*b+along*a,Z=z-across*a+along*b
   requireFinite(X,Z)
   const clearance=margin(X,Z,s,pose)
   requireFinite(clearance)
   if(!tightest||clearance<tightest.clearance)tightest={clearance,s,x:X,z:Z,across,along}
  }
 }
 return tightest
}

// 不把飞行、端点或换景当成行走。从真实停脚点倒走一次。
export function trace(points,step,canMove){
 positive(step)
 if(points.length<2)throw Error('缺起终点')
 let length=0
 let [x,z]=points[0]
 requireFinite(x,z)
 for(const [u,v] of points.slice(1)){
  requireFinite(u,v)
  const fromX=x,fromZ=z,d=Math.hypot(u-x,v-z),n=Math.ceil(d/step)
  for(let i=1;i<=n;i++){
   const X=fromX+(u-fromX)*i/n,Z=fromZ+(v-fromZ)*i/n
   if(canMove(x,z,X,Z)!==true)return {ok:false,x,z,X,Z,length}
   x=X;z=Z;length+=d/n
  }
 }
 if(!length)throw Error('起终点重合且没有行程')
 return {ok:true,length,x,z}
}
