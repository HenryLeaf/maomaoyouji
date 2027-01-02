// 与 three.js misc_controls_orbit 同向。屏幕向右、向下为正。
// 定点转头量是视线向右、向上转过的弧度；不要再给 OrbitControls 取反。
export function lookDelta(dx,dy,horizontal,vertical=horizontal){
 return {right:dx*horizontal,up:-dy*vertical}
}

// 定点观察时，画面中心的一个像素对应的视角。横竖共用 CSS 高度，
// 避免在高 DPI 或旋转手机时变成两套灵敏度。
export function eyeDelta(dx,dy,camera,canvas){
 const height=canvas.clientHeight
 if(!(height>0))return {right:0,up:0}
 const half=camera.getEffectiveFOV()*Math.PI/360
 return lookDelta(dx,dy,2*Math.tan(half)/height)
}

const pending=new WeakMap()
export function stopOrbit(o){
 pending.get(o)?.()
}
// 换景、按键接管与沿路行进使用绝对机位，不能再加上次拖动的余量。
export function syncView(o){
 stopOrbit(o)
 return o.update()
}

// 官方示例用持续的动画循环。沙盘可暂停，阻尼只在有余量时续帧。
// https://threejs.org/examples/misc_controls_orbit.html
export function orbitView(o){
 const canvas=o.domElement
 o.rotateSpeed=1
 o.enableDamping=true
 o.dampingFactor=.05
 o.screenSpacePanning=false
 let frame=0,last=0,held=false,limit=null,cap=null
 // r180 没有公开的取消惯性接口。版本相关的两处状态只在这里使用。
 const angular=o._sphericalDelta,pan=o._panOffset
 const moving=()=>Math.abs(angular.theta)+Math.abs(angular.phi)>1e-5||pan.lengthSq()>1e-10
 function stop(){
  if(frame)cancelAnimationFrame(frame)
  frame=last=0
  angular.set(0,0,0)
  pan.set(0,0,0)
  if(limit!==null){
   if(o.maxPolarAngle===cap)o.maxPolarAngle=limit
   limit=cap=null
  }
 }
 function tick(now){
  frame=0
  if(!o.enabled)return stop()
  if(!moving()){if(!held)stop();return}
  // 低帧率下按经过的时间衰减，60 Hz 时每帧仍为 0.05。
  const elapsed=Math.min(100,Math.max(1,now-last))
  last=now
  o.dampingFactor=1-Math.pow(.95,elapsed*.06)
  o.update()
  o.dampingFactor=.05
  if(moving())schedule()
  else if(!held)stop()
 }
 function schedule(){
  if(!frame)frame=requestAnimationFrame(tick)
 }
 function start(){
  held=true
  last=performance.now()
  o.screenSpacePanning=o.object.isOrthographicCamera===true
  if(o.enableRotate&&o.object.isPerspectiveCamera&&o.getPolarAngle()<=Math.PI/2+1e-6){
   // 从上方环绕，到水平面为止。仰拍起点已在目标下方，保留本景的上限。
   limit??=o.maxPolarAngle
   cap=o.maxPolarAngle=Math.min(limit,Math.PI/2)
  }
  canvas.style.cursor='grabbing'
 }
 function change(){
  // 抵达上、下限就丢掉朝限位方向的余量，折返不用先抵消旧惯性。
  const phi=o.getPolarAngle()
  if((phi>=o.maxPolarAngle-1e-6&&angular.phi>0)||
     (phi<=o.minPolarAngle+1e-6&&angular.phi<0))angular.phi=0
  if(held&&moving())schedule()
 }
 function end(){
  held=false
  canvas.style.cursor='grab'
  if(moving())schedule()
  else stop()
 }
 canvas.style.cursor='grab'
 pending.set(o,stop)
 o.addEventListener('start',start)
 o.addEventListener('change',change)
 o.addEventListener('end',end)
 return o
}

// 固定眼点转头。OrbitControls 量的是从目标到眼点的极角。
// 如果保留俯瞰的上限，update 会反过来抬高眼睛，造成脚下漂移。
export function turnEye(o,dx,dy){
 stopOrbit(o)
 const {right,up}=eyeDelta(dx,dy,o.object,o.domElement)
 o.maxPolarAngle=Math.PI-.02
 const phi=Math.min(o.maxPolarAngle,Math.max(.02,o.getPolarAngle()+up))
 o.target.setFromSphericalCoords(o.getDistance(),phi,o.getAzimuthalAngle()-right)
  .negate().add(o.object.position)
 o.update()
}
