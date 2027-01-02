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
