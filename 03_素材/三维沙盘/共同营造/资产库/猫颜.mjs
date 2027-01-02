// 颈点沿用躯干坐标。先抵消身体的三个轴比，再转动整个头骨和附着物。
export function rigidHead(T,head,root,width){
 const inverse=new T.Matrix4()
 head.scale.setScalar(width/.216)
 head.updateMatrix=function(){
  const {x,y,z}=root.scale
  inverse.makeScale(1/x,1/y,1/z)
  this.matrix.makeRotationFromQuaternion(this.quaternion).scale(this.scale)
   .premultiply(inverse).setPosition(this.position)
  this.matrixWorldNeedsUpdate=true
 }
}

// 眼球沿颊面的切线铺开，开合以眼线为中心，眼神光与瞳孔同动。
export function eyes(T,head,{sphere,bead,iris,ball,finish,cord,ink}){
 const open=new T.Group(),closed=new T.Group()
 head.add(open,closed)
 open.position.y=.002
 for(const a of [-1,1]){
  const socket=new T.Group()
  socket.position.set(.043*a,0,.084)
  socket.rotation.y=a*.35
  open.add(socket)
  ball(0,0,0,.022,.019,.007,0x362728)
  ball(0,-.001,.002,.020,.0175,.007,iris)
  ball(-.001*a,.001,.005,.013,.016,.006,0x192128)
  cord([[-.021*a,0,.002],[-.004*a,.017,.004],[.012*a,.015,.004],[.024*a,.005,0]],.0018,ink,10)
  socket.add(finish())
  for(const [x,y,r] of [[-.006,.008,.0041],[.007,-.006,.0017]]){
   const glint=new T.Mesh(sphere,bead)
   glint.scale.setScalar(r);glint.position.set(x,y,.011);socket.add(glint)
  }
  cord([[a*.021,.001,.094],[a*.042,.005,.088],[a*.065,.001,.076]],.0021,ink,9)
  closed.add(finish())
 }
 return value=>{
  open.visible=value>.16
  closed.visible=!open.visible
  open.scale.y=Math.max(.01,value)
  open.children.forEach(eye=>eye.children.slice(1).forEach(g=>g.visible=value>.55))
 }
}

// 旧城的实例网格沿用各自的毛色与颈点。以眼眶半宽为单位，沿颊面法线叠放。
// emit 接收本地坐标、三个半径、颜色和偏航，眨眼仍由原城的眼睑组驱动。
export function insetEye(emit,side,x,y,z,r,iris,ink=0x29242a){
 const yaw=side*.36,c=Math.cos(yaw),s=Math.sin(yaw)
 function layer(u,v,t,w,h,d,color){
  emit(side*x+r*(u*c+t*s),y+r*v,z+r*(t*c-u*s),r*w,r*h,r*d,color,yaw)
 }
 layer(0,0,0,1,.86,.36,ink)
 layer(0,-.04,.08,.91,.79,.34,iris)
 layer(-side*.04,-.02,.24,.57,.71,.23,0x172126)
 layer(-.27,.31,.44,.175,.175,.108,0xfffbe8)
 layer(.27,-.28,.44,.077,.077,.062,0xf5e8ca)
}

export function blinkAt(t,phase){
 const p=(t+Math.abs(phase)*3.71)%(4.2+Math.abs(Math.sin(phase))*2)
 return Math.min(1,Math.abs(p-1.5)/.14)
}
